import {
  deriveAssetFilename,
  deriveProjectPath,
  normalizeAssetMode,
  normalizeMedia,
  normalizeWidth,
  parseFramePath,
  slugify,
} from '../../shared/publishing/contract.mjs';
import type { AssetRefs, ExportPlanItem, MediaItem, ParseResult, ProjectBlock, ProjectDocument } from './types';

const TEXT_TAGS = ['#h1', '#h2', '#h3', '#body', '#ul', '#ol', '#quote', '#caption', '#label'];

function taggedText(root: BaseNode & ChildrenMixin, tag: string): string {
  const node = root.findAll((child) => child.type === 'TEXT' && child.name === tag)[0] as TextNode | undefined;
  return node?.characters?.trim() || '';
}

function allTaggedText(root: BaseNode & ChildrenMixin, tag: string): string[] {
  return root.findAll((child) => child.type === 'TEXT' && child.name === tag)
    .map((node) => (node as TextNode).characters.trim())
    .filter(Boolean);
}

async function mainComponentName(node: SceneNode): Promise<string> {
  if (node.type !== 'INSTANCE') return node.name;
  const main = await node.getMainComponentAsync();
  return main?.parent?.type === 'COMPONENT_SET' ? main.parent.name : main?.name || node.name;
}

function componentProp(instance: InstanceNode, prefix: string): string | undefined {
  const key = Object.keys(instance.componentProperties || {}).find((item) => item.startsWith(prefix));
  const value = key ? instance.componentProperties[key]?.value : undefined;
  return typeof value === 'string' ? value : undefined;
}

function exportSlots(instance: InstanceNode): SlotNode[] {
  return instance.findAll((node) => node.type === 'SLOT' && node.name === '#export') as SlotNode[];
}

function visualForSlot(slot: SlotNode, errors: string[], context: string): SceneNode | undefined {
  if (slot.children.length === 0) {
    errors.push(`${context} has an empty #export Slot.`);
    return undefined;
  }
  if (slot.children.length > 1) {
    errors.push(`${context} has multiple children in one #export Slot.`);
    return undefined;
  }
  return slot.children[0] as SceneNode;
}

function assetRefsFor(mode: string, base: string): AssetRefs {
  if (mode === 'Themed') {
    return {
      light: `${base}_light.png`,
      dark: `${base}_dark.png`,
    };
  }
  return { shared: `${base}.png` };
}

function pushExport(plan: ExportPlanItem[], mode: string, base: string, node: SceneNode) {
  if (mode === 'Themed') {
    plan.push({ filename: `${base}_light.png`, mode: 'Themed', theme: 'light', node });
    plan.push({ filename: `${base}_dark.png`, mode: 'Themed', theme: 'dark', node });
  } else {
    plan.push({ filename: `${base}.png`, mode: 'Shared', node });
  }
}

function mediaItemFromSlot(
  block: InstanceNode,
  slot: SlotNode,
  assetMode: string,
  base: string,
  plan: ExportPlanItem[],
  warnings: string[],
  errors: string[],
  context: string,
): MediaItem {
  const visual = visualForSlot(slot, errors, context);
  const alt = taggedText(block, '#alt');
  if (!alt) warnings.push(`${context} is missing #alt text.`);
  if (visual) pushExport(plan, assetMode, base, visual);
  return { alt, asset: assetRefsFor(assetMode, base) };
}

function parseTextBlock(block: InstanceNode): ProjectBlock {
  const large = block.componentProperties?.Size?.value === 'Large';
  const ul = taggedText(block, '#ul');
  const ol = taggedText(block, '#ol');
  if (ul || ol) {
    return {
      type: 'list',
      ordered: Boolean(ol),
      items: (ol || ul).split(/\n+/).map((item) => item.trim()).filter(Boolean),
    };
  }
  return {
    type: 'text',
    size: large ? 'large' : 'body',
    content: allTaggedText(block, '#body').join('\n\n'),
  };
}

function parseMetadata(frame: FrameNode, hero: InstanceNode | undefined) {
  const meta: Record<string, string> = {};
  for (const node of frame.findAll((child) => child.type === 'TEXT' && child.name.startsWith('#meta:')) as TextNode[]) {
    meta[node.name.replace('#meta:', '')] = node.characters.trim();
  }
  const summary = hero ? taggedText(hero, '#body') : '';
  return {
    title: hero ? taggedText(hero, '#h1') : meta.title || frame.name,
    company: meta.company || (hero ? taggedText(hero, '#label') : '') || 'Fictional demo project',
    summary: meta.summary || summary || 'Generated portfolio project.',
    year: meta.year || '2026',
    role: meta.role || 'Product Design',
    disciplines: meta.disciplines ? meta.disciplines.split(',').map((item) => item.trim()).filter(Boolean) : ['Product Design', 'Design Systems'],
    featured: meta.featured === 'true',
    featuredOrder: meta.featuredOrder ? Number(meta.featuredOrder) : undefined,
    theme: meta.theme === 'dark' ? 'dark' as const : 'light' as const,
    accent: meta.accent || '#E34234',
  };
}

export async function parseSelection(): Promise<ParseResult> {
  const warnings: string[] = [];
  const errors: string[] = [];
  const selection = figma.currentPage.selection;
  if (selection.length !== 1) {
    return { exportPlan: [], warnings, errors: ['Select exactly one top-level case-study frame.'] };
  }
  const frame = selection[0];
  if (frame.type !== 'FRAME') {
    return { exportPlan: [], warnings, errors: ['Selected node must be a project frame.'] };
  }

  let parsedPath;
  try {
    parsedPath = parseFramePath(frame.name);
  } catch (error) {
    errors.push((error as Error).message);
  }

  const hero = frame.children.find((node) => node.type === 'INSTANCE' && node.name === 'CMS / Project Hero') as InstanceNode | undefined;
  if (!hero) errors.push('Project is missing CMS / Project Hero.');

  const exportPlan: ExportPlanItem[] = [];
  const sections = [];
  for (const child of frame.children) {
    if (child.type !== 'INSTANCE' || child.name !== 'CMS / Section') continue;
    const sectionTitle = taggedText(child, '#h2');
    let sectionSlug = slugify(sectionTitle);
    if (!sectionSlug) {
      warnings.push('A media-bearing section is missing #h2; fallback section slug will be used.');
      sectionSlug = `section-${String(sections.length + 1).padStart(2, '0')}`;
    }
    const contentSlot = child.findAll((node) => node.type === 'SLOT' && node.name === 'Content Slot')[0] as SlotNode | undefined;
    if (!contentSlot) {
      errors.push(`Section "${sectionTitle || child.id}" is missing Content Slot.`);
      continue;
    }
    const blocks: ProjectBlock[] = [];
    let assetIndex = 1;
    for (const block of contentSlot.children) {
      if (block.type !== 'INSTANCE') {
        errors.push(`Section "${sectionTitle}" contains a non-instance authored block.`);
        continue;
      }
      const componentName = await mainComponentName(block);
      if (componentName === 'CMS / Text') {
        blocks.push(parseTextBlock(block));
      } else if (componentName === 'CMS / Image') {
        const mode = normalizeAssetMode(componentProp(block, 'Asset Mode#') || 'Shared');
        const base = `${parsedPath?.projectSlug}-${sectionSlug}-${String(assetIndex).padStart(2, '0')}`;
        const slot = exportSlots(block)[0];
        const visual = slot ? visualForSlot(slot, errors, `Image in ${sectionTitle}`) : undefined;
        const alt = taggedText(block, '#alt');
        if (!alt) warnings.push(`Image ${base} is missing #alt text.`);
        if (visual) pushExport(exportPlan, mode, base, visual);
        blocks.push({
          type: 'image',
          width: normalizeWidth(componentProp(block, 'Width') || 'Contained'),
          media: normalizeMedia(componentProp(block, 'Media') || 'Center'),
          alt,
          asset: assetRefsFor(mode, base),
        });
        assetIndex++;
      } else if (componentName === 'CMS / Image Pair') {
        const slots = exportSlots(block);
        const items = slots.map((slot, slotIndex) => {
          const mode = normalizeAssetMode(componentProp(block, `Asset Mode ${slotIndex + 1}#`) || 'Shared');
          const base = `${parsedPath?.projectSlug}-${sectionSlug}-${String(assetIndex++).padStart(2, '0')}`;
          return mediaItemFromSlot(block, slot, mode, base, exportPlan, warnings, errors, `Image Pair item ${slotIndex + 1} in ${sectionTitle}`);
        });
        blocks.push({ type: 'image-pair', items });
      } else if (componentName === 'CMS / Gallery') {
        const mode = normalizeAssetMode(componentProp(block, 'Asset Mode#') || 'Shared');
        const items = exportSlots(block).map((slot, slotIndex) => {
          const base = `${parsedPath?.projectSlug}-${sectionSlug}-${String(assetIndex++).padStart(2, '0')}`;
          return mediaItemFromSlot(block, slot, mode, base, exportPlan, warnings, errors, `Gallery item ${slotIndex + 1} in ${sectionTitle}`);
        });
        blocks.push({ type: 'gallery', items });
      } else if (componentName === 'CMS / Video') {
        const mode = normalizeAssetMode(componentProp(block, 'Asset Mode#') || 'Shared');
        const base = `${parsedPath?.projectSlug}-${sectionSlug}-${String(assetIndex).padStart(2, '0')}`;
        const slot = exportSlots(block)[0];
        const visual = slot ? visualForSlot(slot, errors, `Video in ${sectionTitle}`) : undefined;
        if (visual) pushExport(exportPlan, mode, base, visual);
        blocks.push({ type: 'video', title: taggedText(block, '#caption') || 'Video', alt: taggedText(block, '#alt'), asset: assetRefsFor(mode, base) });
        assetIndex++;
      } else if (componentName === 'CMS / Quote') {
        blocks.push({ type: 'quote', quote: taggedText(block, '#quote'), cite: taggedText(block, '#label') });
      } else if (componentName === 'CMS / Spacer') {
        blocks.push({ type: 'spacer', size: String(block.componentProperties?.Size?.value || 'Medium').toLowerCase() as 'small' | 'medium' | 'large' });
      } else {
        errors.push(`Unsupported CMS block: ${componentName}`);
      }
    }
    sections.push({ title: sectionTitle, slug: sectionSlug, blocks });
  }
  if (sections.length === 0) errors.push('Project has no CMS / Section instances.');

  const project: ProjectDocument | undefined = parsedPath && hero ? {
    path: deriveProjectPath(frame.name),
    slug: parsedPath.projectSlug,
    metadata: parseMetadata(frame, hero),
    sections,
    source: { figmaFileKey: figma.fileKey, frameId: frame.id, frameName: frame.name },
  } : undefined;

  return { project, exportPlan, warnings, errors };
}
