import {
  deriveAssetFilename,
  deriveProjectPath,
  normalizeAssetMode,
  normalizeMedia,
  normalizeWidth,
  parseFramePath,
  slugify,
} from '../../shared/publishing/contract.mjs';
import { evaluateAltTreatment } from '../../shared/publishing/alt-text.mjs';
import { validationIssue } from '../../shared/publishing/validation.mjs';
import type {
  AccessibilityContext,
  AccessibilityItem,
  AssetRefs,
  ExportPlanItem,
  MediaItem,
  ParseResult,
  ProjectBlock,
  ProjectDocument,
  ValidationIssue,
} from './types';

const TEXT_TAGS = ['#h1', '#h2', '#h3', '#body', '#ul', '#ol', '#quote', '#caption', '#label'];
export const PLUGIN_DATA_NAMESPACE = 'portfolioPublisher';
export const ALT_TEXT_KEY = 'portfolioAltText';
export const ALT_STATE_KEY = 'portfolioAltState';
export const LEGACY_ALT_TEXT_KEY = 'altText';
export const LEGACY_ALT_STATE_KEY = 'altState';

function taggedText(root: BaseNode & ChildrenMixin, tag: string): string {
  const node = root.findAll((child) => child.type === 'TEXT' && child.name === tag)[0] as TextNode | undefined;
  return node?.characters?.trim() || '';
}

function taggedTextNodes(root: BaseNode & ChildrenMixin, tag: string): TextNode[] {
  return root.findAll((child) => child.type === 'TEXT' && child.name === tag) as TextNode[];
}

function altTextNodes(root: BaseNode & ChildrenMixin): TextNode[] {
  return root.findAll((child) => {
    if (child.type !== 'TEXT') return false;
    const name = child.name.trim().toLowerCase();
    return name === '#alt' || /^#alt(?:[\s_-]|\d)/.test(name);
  }) as TextNode[];
}

function allTaggedText(root: BaseNode & ChildrenMixin, tag: string): string[] {
  return taggedTextNodes(root, tag)
    .map((node) => node.characters.trim())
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

function validatedAssetMode(value: string | undefined, errors: string[], context: string) {
  try {
    return normalizeAssetMode(value || 'Shared');
  } catch {
    errors.push(`${context} has invalid Asset Mode "${value}". Supported values are Shared or Themed.`);
    return 'Shared';
  }
}

function validatedWidth(value: string | undefined, errors: string[], context: string) {
  try {
    return normalizeWidth(value || 'Contained');
  } catch {
    errors.push(`${context} has invalid Width "${value}". Supported values are Contained, Wide, or Full.`);
    return 'contained';
  }
}

function validatedMedia(value: string | undefined, errors: string[], context: string) {
  try {
    return normalizeMedia(value || 'Center');
  } catch {
    errors.push(`${context} has invalid Media "${value}". Supported values are Center, Bottom, or Full Bleed.`);
    return 'center';
  }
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

function pluginAltState(node: SceneNode | undefined): string {
  return node?.getSharedPluginData(PLUGIN_DATA_NAMESPACE, ALT_STATE_KEY).trim()
    || node?.getSharedPluginData(PLUGIN_DATA_NAMESPACE, LEGACY_ALT_STATE_KEY).trim()
    || '';
}

function pluginAltText(node: SceneNode | undefined): string {
  return node?.getSharedPluginData(PLUGIN_DATA_NAMESPACE, ALT_TEXT_KEY).trim()
    || node?.getSharedPluginData(PLUGIN_DATA_NAMESPACE, LEGACY_ALT_TEXT_KEY).trim()
    || '';
}

function readableComponentType(componentName: string): string {
  return componentName.replace(/^CMS\s*\/\s*/, '');
}

function nearbyBodyForSection(section: InstanceNode): string {
  return allTaggedText(section, '#body').slice(0, 2).join('\n\n').slice(0, 700);
}

function makeAccessibilityItem(
  node: SceneNode,
  altNode: TextNode | undefined,
  authoredAlt: string,
  context: AccessibilityContext,
): AccessibilityItem {
  const storedAlt = pluginAltText(node);
  const storedState = pluginAltState(node);
  const treatment = evaluateAltTreatment({
    altText: storedState === 'decorative' ? storedAlt : storedAlt || authoredAlt,
    altState: storedState,
  });
  return {
    id: node.id,
    label: `${context.componentType} ${context.imagePosition.padStart(2, '0')}`,
    contextLabel: `${context.sectionHeading || 'Untitled section'} · ${context.componentType} ${context.imagePosition.padStart(2, '0')}`,
    filenameBase: context.filenameBase,
    node,
    altNode,
    altText: treatment.decorative ? '' : treatment.altText,
    altState: treatment.altState,
    hasAltTarget: Boolean(altNode),
    altTargetNodeId: altNode?.id,
    decorative: treatment.decorative,
    resolved: !treatment.missing && treatment.errors.length === 0,
    errors: treatment.errors,
    context,
  };
}

function resolveAlt(
  visual: SceneNode | undefined,
  altNode: TextNode | undefined,
  context: AccessibilityContext,
  accessibilityItems: AccessibilityItem[],
  warnings: string[],
  errors: string[],
  issues: ValidationIssue[],
) {
  const authoredAlt = altNode?.characters.trim() || '';
  if (!visual) return authoredAlt;
  const item = makeAccessibilityItem(visual, altNode, authoredAlt, context);
  accessibilityItems.push(item);
  for (const error of item.errors) errors.push(`${item.contextLabel}: ${error}`);
  if (!item.resolved) {
    const message = `${item.contextLabel} needs accessibility treatment.`;
    warnings.push(message);
    issues.push(validationIssue({
      severity: 'warning',
      category: 'accessibility',
      message,
      fix: 'Enter alt text for informative media or mark the visual Decorative.',
    }) as ValidationIssue);
  }
  return item.decorative ? '' : item.altText;
}

function mediaItemFromSlot(
  block: InstanceNode,
  slot: SlotNode,
  assetMode: string,
  base: string,
  section: InstanceNode,
  parsedFramePath: string,
  projectTitle: string,
  componentType: string,
  plan: ExportPlanItem[],
  accessibilityItems: AccessibilityItem[],
  warnings: string[],
  errors: string[],
  issues: ValidationIssue[],
  context: string,
  itemIndex: number,
): MediaItem {
  const visual = visualForSlot(slot, errors, context);
  const altNodes = altTextNodes(block);
  const alt = resolveAlt(visual, altNodes[itemIndex], {
    projectTitle,
    framePath: parsedFramePath,
    sectionHeading: taggedText(section, '#h2'),
    caption: taggedText(block, '#caption'),
    nearbyBody: nearbyBodyForSection(section),
    imagePosition: String(itemIndex + 1),
    componentType,
    filenameBase: base,
  }, accessibilityItems, warnings, errors, issues);
  if (visual) pushExport(plan, assetMode, base, visual);
  return { alt, asset: assetRefsFor(assetMode, base) };
}

function accessibilitySummary(items: AccessibilityItem[]) {
  return {
    total: items.length,
    withAlt: items.filter((item) => item.altText && !item.decorative && item.errors.length === 0).length,
    decorative: items.filter((item) => item.decorative && item.errors.length === 0).length,
    unresolved: items.filter((item) => !item.resolved).length,
  };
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
  const issues: ValidationIssue[] = [];
  const accessibilityItems: AccessibilityItem[] = [];
  const selection = figma.currentPage.selection;
  if (selection.length !== 1) {
    issues.push(validationIssue({
      severity: 'error',
      publishBlocking: true,
      category: 'system',
      message: 'Select exactly one top-level case-study frame.',
      fix: 'Select the Figma project frame you want to publish, then validate again.',
    }) as ValidationIssue);
    return { exportPlan: [], accessibilityItems, accessibilitySummary: accessibilitySummary(accessibilityItems), issues, warnings, errors: ['Select exactly one top-level case-study frame.'] };
  }
  const frame = selection[0];
  if (frame.type !== 'FRAME') {
    issues.push(validationIssue({
      severity: 'error',
      publishBlocking: true,
      category: 'system',
      message: 'Selected node must be a project frame.',
      fix: 'Select the top-level project frame, not an inner component or layer.',
    }) as ValidationIssue);
    return { exportPlan: [], accessibilityItems, accessibilitySummary: accessibilitySummary(accessibilityItems), issues, warnings, errors: ['Selected node must be a project frame.'] };
  }

  let parsedPath;
  try {
    parsedPath = parseFramePath(frame.name);
  } catch (error) {
    const message = (error as Error).message;
    errors.push(message);
    issues.push(validationIssue({
      severity: 'error',
      publishBlocking: true,
      category: 'system',
      message,
      fix: 'Rename the project frame to a hierarchy such as "Demo / Northstar".',
    }) as ValidationIssue);
  }

  const hero = frame.children.find((node) => node.type === 'INSTANCE' && node.name === 'CMS / Project Hero') as InstanceNode | undefined;
  if (!hero) {
    const message = 'Project is missing CMS / Project Hero.';
    warnings.push(message);
    issues.push(validationIssue({
      severity: 'warning',
      category: 'structure',
      message,
      fix: 'Add or restore the CMS / Project Hero instance so metadata can be authored directly.',
    }) as ValidationIssue);
  }
  const projectTitle = hero ? taggedText(hero, '#h1') : frame.name;

  const exportPlan: ExportPlanItem[] = [];
  const sections = [];
  for (const child of frame.children) {
    if (child.type !== 'INSTANCE' || child.name !== 'CMS / Section') continue;
    const sectionTitle = taggedText(child, '#h2');
    let sectionSlug = slugify(sectionTitle);
    if (!sectionSlug) {
      const message = 'A media-bearing section is missing #h2; fallback section slug will be used.';
      warnings.push(message);
      issues.push(validationIssue({
        severity: 'warning',
        category: 'structure',
        message,
        fix: 'Add or restore the #h2 text layer inside CMS / Section.',
      }) as ValidationIssue);
      sectionSlug = `section-${String(sections.length + 1).padStart(2, '0')}`;
    }
    const contentSlot = child.findAll((node) => node.type === 'SLOT' && node.name === 'Content Slot')[0] as SlotNode | undefined;
    if (!contentSlot) {
      const message = `Section "${sectionTitle || child.id}" is missing Content Slot.`;
      warnings.push(message);
      issues.push(validationIssue({
        severity: 'error',
        category: 'structure',
        message,
        fix: 'Repair this CMS / Section instance so it contains the canonical Content Slot.',
      }) as ValidationIssue);
      continue;
    }
    const blocks: ProjectBlock[] = [];
    let assetIndex = 1;
    for (const block of contentSlot.children) {
      if (block.type !== 'INSTANCE') {
        const message = `Section "${sectionTitle}" contains a non-instance authored block.`;
        warnings.push(message);
        issues.push(validationIssue({
          severity: 'warning',
          category: 'structure',
          message,
          fix: 'Replace the loose layer with a supported CMS component instance.',
        }) as ValidationIssue);
        continue;
      }
      const componentName = await mainComponentName(block);
      if (componentName === 'CMS / Text') {
        blocks.push(parseTextBlock(block));
      } else if (componentName === 'CMS / Image') {
        const mode = validatedAssetMode(componentProp(block, 'Asset Mode#'), errors, `Image in ${sectionTitle}`);
        const base = `${parsedPath?.projectSlug}-${sectionSlug}-${String(assetIndex).padStart(2, '0')}`;
        const slot = exportSlots(block)[0];
        const visual = slot ? visualForSlot(slot, errors, `Image in ${sectionTitle}`) : undefined;
        const alt = resolveAlt(visual, altTextNodes(block)[0], {
          projectTitle,
          framePath: frame.name,
          sectionHeading: sectionTitle,
          caption: taggedText(block, '#caption'),
          nearbyBody: nearbyBodyForSection(child),
          imagePosition: String(assetIndex),
          componentType: readableComponentType(componentName),
          filenameBase: base,
        }, accessibilityItems, warnings, errors, issues);
        if (visual) pushExport(exportPlan, mode, base, visual);
        blocks.push({
          type: 'image',
          width: validatedWidth(componentProp(block, 'Width'), errors, `Image ${base}`),
          media: validatedMedia(componentProp(block, 'Media'), errors, `Image ${base}`),
          alt,
          asset: assetRefsFor(mode, base),
        });
        assetIndex++;
      } else if (componentName === 'CMS / Image Pair') {
        const slots = exportSlots(block);
        const items = slots.map((slot, slotIndex) => {
          const mode = validatedAssetMode(componentProp(block, `Asset Mode ${slotIndex + 1}#`), errors, `Image Pair item ${slotIndex + 1} in ${sectionTitle}`);
          const base = `${parsedPath?.projectSlug}-${sectionSlug}-${String(assetIndex++).padStart(2, '0')}`;
          return mediaItemFromSlot(block, slot, mode, base, child, frame.name, projectTitle, readableComponentType(componentName), exportPlan, accessibilityItems, warnings, errors, issues, `Image Pair item ${slotIndex + 1} in ${sectionTitle}`, slotIndex);
        });
        blocks.push({ type: 'image-pair', items });
      } else if (componentName === 'CMS / Gallery') {
        const mode = validatedAssetMode(componentProp(block, 'Asset Mode#'), errors, `Gallery in ${sectionTitle}`);
        const items = exportSlots(block).map((slot, slotIndex) => {
          const base = `${parsedPath?.projectSlug}-${sectionSlug}-${String(assetIndex++).padStart(2, '0')}`;
          return mediaItemFromSlot(block, slot, mode, base, child, frame.name, projectTitle, readableComponentType(componentName), exportPlan, accessibilityItems, warnings, errors, issues, `Gallery item ${slotIndex + 1} in ${sectionTitle}`, slotIndex);
        });
        blocks.push({ type: 'gallery', items });
      } else if (componentName === 'CMS / Video') {
        const mode = validatedAssetMode(componentProp(block, 'Asset Mode#'), errors, `Video in ${sectionTitle}`);
        const base = `${parsedPath?.projectSlug}-${sectionSlug}-${String(assetIndex).padStart(2, '0')}`;
        const slot = exportSlots(block)[0];
        const visual = slot ? visualForSlot(slot, errors, `Video in ${sectionTitle}`) : undefined;
        const alt = resolveAlt(visual, altTextNodes(block)[0], {
          projectTitle,
          framePath: frame.name,
          sectionHeading: sectionTitle,
          caption: taggedText(block, '#caption'),
          nearbyBody: nearbyBodyForSection(child),
          imagePosition: String(assetIndex),
          componentType: readableComponentType(componentName),
          filenameBase: base,
        }, accessibilityItems, warnings, errors, issues);
        if (visual) pushExport(exportPlan, mode, base, visual);
        blocks.push({ type: 'video', title: taggedText(block, '#caption') || 'Video', alt, asset: assetRefsFor(mode, base) });
        assetIndex++;
      } else if (componentName === 'CMS / Quote') {
        blocks.push({ type: 'quote', quote: taggedText(block, '#quote'), cite: taggedText(block, '#label') });
      } else if (componentName === 'CMS / Spacer') {
        blocks.push({ type: 'spacer', size: String(block.componentProperties?.Size?.value || 'Medium').toLowerCase() as 'small' | 'medium' | 'large' });
      } else {
        const message = `Unsupported CMS block skipped: ${componentName}`;
        warnings.push(message);
        issues.push(validationIssue({
          severity: 'warning',
          category: 'structure',
          message,
          fix: 'Use a supported CMS component or add parser support for this block.',
        }) as ValidationIssue);
      }
    }
    sections.push({ title: sectionTitle, slug: sectionSlug, blocks });
  }
  if (sections.length === 0) {
    const message = 'Project has no CMS / Section instances.';
    warnings.push(message);
    issues.push(validationIssue({
      severity: 'warning',
      category: 'structure',
      message,
      fix: 'Add at least one CMS / Section instance for case-study content.',
    }) as ValidationIssue);
  }

  const project: ProjectDocument | undefined = parsedPath ? {
    path: deriveProjectPath(frame.name),
    slug: parsedPath.projectSlug,
    metadata: parseMetadata(frame, hero),
    sections,
    source: { figmaFileKey: figma.fileKey, frameId: frame.id, frameName: frame.name },
  } : undefined;

  const summary = accessibilitySummary(accessibilityItems);
  if (summary.unresolved > 0) {
    warnings.push(`${summary.unresolved} images need accessibility treatment before publishing.`);
  }

  return { project, exportPlan, accessibilityItems, accessibilitySummary: summary, issues, warnings, errors };
}
