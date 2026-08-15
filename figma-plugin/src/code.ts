import { exportAssets } from './exporter';
import { parseSelection } from './parser';
import { health, publish } from './transport';

figma.showUI(__html__, { width: 420, height: 640 });

let lastResult: Awaited<ReturnType<typeof parseSelection>> | null = null;

async function validate() {
  const bridge = await health().catch((error) => ({ ok: false, error: error.message }));
  const result = await parseSelection();
  lastResult = result;
  figma.ui.postMessage({
    type: 'validation',
    bridge,
    selected: figma.currentPage.selection[0]?.name || null,
    project: result.project,
    assetFilenames: result.exportPlan.map((item) => item.filename),
    warnings: result.warnings,
    errors: result.errors,
  });
}

figma.ui.onmessage = async (message) => {
  try {
    if (message.type === 'validate') {
      await validate();
      return;
    }
    if (message.type === 'publish') {
      if (!lastResult?.project || lastResult.errors.length) await validate();
      if (!lastResult?.project || lastResult.errors.length) throw new Error('Resolve validation errors before publishing.');
      const selection = figma.currentPage.selection[0];
      if (!selection || selection.type !== 'FRAME') throw new Error('Select one project frame before publishing.');
      const exported = await exportAssets(selection, lastResult.exportPlan);
      const published = await publish(lastResult.project, exported.assets);
      figma.ui.postMessage({ type: 'published', published, restoredMode: exported.restoredMode });
      return;
    }
  } catch (error) {
    figma.ui.postMessage({ type: 'error', error: (error as Error).message });
  }
};

validate();
