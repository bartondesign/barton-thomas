import { applyDecorativeTreatment, applyInformativeTreatment } from '../../shared/publishing/alt-text.mjs';
import { canPublish } from '../../shared/publishing/validation.mjs';
import { exportAnalysisPreview, exportAssets } from './exporter';
import { ALT_STATE_KEY, ALT_TEXT_KEY, LEGACY_ALT_STATE_KEY, LEGACY_ALT_TEXT_KEY, parseSelection, PLUGIN_DATA_NAMESPACE } from './parser';
import { health, publish } from './transport';
import type { AccessibilityItem, AccessibilityReviewItem, AccessibilitySummaryItem } from './types';

figma.showUI(__html__, { width: 420, height: 640 });

let lastResult: Awaited<ReturnType<typeof parseSelection>> | null = null;
let busy = false;

function postStatus(operation: 'publish' | 'accessibility', state: string, message: string, detail?: unknown) {
  figma.ui.postMessage({ type: 'status', operation, state, message, detail });
}

function summarizeAccessibilityItems(items: AccessibilityItem[]): AccessibilitySummaryItem[] {
  return items.map(({ node: _node, altNode: _altNode, ...item }) => item);
}

async function accessibilityItemsWithThumbnails(items: AccessibilityItem[]): Promise<AccessibilityReviewItem[]> {
  const result: AccessibilityReviewItem[] = [];
  for (const item of items) {
    const { node: _node, altNode: _altNode, ...summary } = item;
    try {
      const preview = await exportAnalysisPreview(item.node);
      result.push({ ...summary, thumbnail: `data:${preview.mimeType};base64,${preview.base64}` });
    } catch (error) {
      result.push({ ...summary, errors: [...summary.errors, (error as Error).message] });
    }
  }
  return result;
}

async function loadTextFonts(node: TextNode) {
  if (node.fontName !== figma.mixed) {
    await figma.loadFontAsync(node.fontName as FontName);
    return;
  }
  const fonts = node.characters.length ? node.getRangeAllFontNames(0, node.characters.length) : [];
  for (const font of fonts) await figma.loadFontAsync(font);
}

function findAccessibilityItem(id: string) {
  const item = lastResult?.accessibilityItems.find((candidate) => candidate.id === id);
  if (!item) throw new Error('Re-validate before applying this accessibility treatment.');
  return item;
}

async function writeAccessibilityTreatment(id: string, mode: 'informative' | 'decorative', altText = '') {
  const item = findAccessibilityItem(id);

  if (mode === 'decorative') {
    const treatment = applyDecorativeTreatment();
    item.node.setSharedPluginData(PLUGIN_DATA_NAMESPACE, ALT_TEXT_KEY, treatment.altText);
    item.node.setSharedPluginData(PLUGIN_DATA_NAMESPACE, ALT_STATE_KEY, treatment.altState);
    item.node.setSharedPluginData(PLUGIN_DATA_NAMESPACE, LEGACY_ALT_TEXT_KEY, treatment.altText);
    item.node.setSharedPluginData(PLUGIN_DATA_NAMESPACE, LEGACY_ALT_STATE_KEY, treatment.altState);
    if (item.altNode) {
      try {
        await loadTextFonts(item.altNode);
        item.altNode.characters = treatment.altText;
      } catch {}
    }
    return item;
  }

  const treatment = applyInformativeTreatment(altText);
  item.node.setSharedPluginData(PLUGIN_DATA_NAMESPACE, ALT_TEXT_KEY, treatment.altText);
  item.node.setSharedPluginData(PLUGIN_DATA_NAMESPACE, ALT_STATE_KEY, 'informative');
  item.node.setSharedPluginData(PLUGIN_DATA_NAMESPACE, LEGACY_ALT_TEXT_KEY, treatment.altText);
  item.node.setSharedPluginData(PLUGIN_DATA_NAMESPACE, LEGACY_ALT_STATE_KEY, 'informative');
  if (item.altNode) {
    try {
      await loadTextFonts(item.altNode);
      item.altNode.characters = treatment.altText;
    } catch {}
  }
  return item;
}

async function validate(operation: 'validation' | 'publish' = 'validation') {
  const bridge = await health().catch((error) => ({ ok: false, error: error.message }));
  const result = await parseSelection();
  lastResult = result;
  figma.ui.postMessage({
    type: 'validation',
    operation,
    bridge,
    selected: figma.currentPage.selection[0]?.name || null,
    project: result.project,
    assetFilenames: result.exportPlan.map((item) => item.filename),
    accessibilityItems: summarizeAccessibilityItems(result.accessibilityItems),
    accessibilityReviewItems: await accessibilityItemsWithThumbnails(result.accessibilityItems),
    accessibilitySummary: result.accessibilitySummary,
    issues: result.issues,
    publishBlockingIssues: result.issues.filter((issue) => issue.publishBlocking),
    warnings: result.warnings,
    errors: result.errors,
  });
  return { result, bridge };
}

figma.ui.onmessage = async (message) => {
  if (busy && message.type !== 'confirm-review') {
    figma.ui.postMessage({ type: 'error', error: 'An operation is already running. Please wait for it to finish.' });
    return;
  }
  busy = true;
  try {
    if (message.type === 'refresh-validation' || message.type === 'confirm-review') {
      await validate('validation');
      return;
    }
    if (message.type === 'publish') {
      postStatus('publish', 'running', 'Running fresh validation...');
      const validation = await validate('publish');
      if (!canPublish({ project: lastResult?.project, bridgeOk: validation.bridge.ok, issues: lastResult?.issues || [] })) {
        throw new Error('Publishing is blocked by a technical issue. Check the validation details.');
      }
      const selection = figma.currentPage.selection[0];
      if (!selection || selection.type !== 'FRAME') throw new Error('Select one project frame before publishing.');
      postStatus('publish', 'running', 'Exporting assets...');
      const exported = await exportAssets(selection, lastResult.exportPlan, (current, total, filename) => {
        postStatus('publish', 'running', `Exporting assets ${current} / ${total}`, filename);
      });
      postStatus('publish', 'running', 'Writing MDX and assets...');
      const published = await publish(lastResult.project, exported.assets);
      postStatus('publish', 'success', 'Published successfully', published.mdxPath);
      figma.ui.postMessage({ type: 'published', published, restoredMode: exported.restoredMode });
      return;
    }
    if (message.type === 'apply-accessibility') {
      const mode = message.decorative ? 'decorative' : 'informative';
      const item = await writeAccessibilityTreatment(message.id, mode, String(message.altText || ''));
      figma.ui.postMessage({
        type: 'accessibility-saved',
        id: message.id,
        altText: message.decorative ? '' : String(message.altText || '').trim(),
        decorative: Boolean(message.decorative),
      });
      postStatus('accessibility', 'success', 'Saved', item.contextLabel);
      await validate('validation');
      return;
    }
  } catch (error) {
    postStatus(message.type === 'apply-accessibility' ? 'accessibility' : 'publish', 'error', (error as Error).message);
    figma.ui.postMessage({ type: 'error', error: (error as Error).message });
  } finally {
    busy = false;
    figma.ui.postMessage({ type: 'ready' });
  }
};

validate();
figma.on('selectionchange', () => {
  validate();
});
