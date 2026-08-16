import type { ExportPlanItem, PublishAsset } from './types';

const EXPORT_SCALE = 1;
const ANALYSIS_EXPORT_SCALE = 0.5;

function bytesToBase64(bytes: Uint8Array): string {
  let binary = '';
  for (let i = 0; i < bytes.length; i += 0x8000) {
    binary += String.fromCharCode(...bytes.slice(i, i + 0x8000));
  }
  return btoa(binary);
}

async function findThemeModes() {
  const collections = await figma.variables.getLocalVariableCollectionsAsync();
  const collection = collections.find((item) => /theme/i.test(item.name));
  const light = collection?.modes.find((mode) => /^light$/i.test(mode.name));
  const dark = collection?.modes.find((mode) => /^dark$/i.test(mode.name));
  if (!collection || !light || !dark) {
    throw new Error('Could not identify Portfolio theme Light/Dark modes.');
  }
  return { collection, light, dark };
}

async function exportNode(node: SceneNode): Promise<string> {
  const bytes = await node.exportAsync({
    format: 'PNG',
    constraint: { type: 'SCALE', value: EXPORT_SCALE },
  });
  return bytesToBase64(bytes);
}

export async function exportAnalysisPreview(node: SceneNode): Promise<{ mimeType: 'image/png'; base64: string }> {
  const bytes = await node.exportAsync({
    format: 'PNG',
    constraint: { type: 'SCALE', value: ANALYSIS_EXPORT_SCALE },
  });
  return { mimeType: 'image/png', base64: bytesToBase64(bytes) };
}

export async function exportAssets(
  projectFrame: FrameNode,
  plan: ExportPlanItem[],
  onProgress?: (current: number, total: number, filename: string) => void,
): Promise<{ assets: PublishAsset[]; restoredMode: boolean }> {
  const assets: PublishAsset[] = [];
  const themed = plan.some((item) => item.mode === 'Themed');
  const theme = themed ? await findThemeModes() : null;
  const originalMode = theme ? projectFrame.explicitVariableModes[theme.collection.id] : undefined;

  try {
    for (const [index, item] of plan.entries()) {
      onProgress?.(index + 1, plan.length, item.filename);
      if (item.mode === 'Themed' && theme) {
        projectFrame.setExplicitVariableModeForCollection(theme.collection, item.theme === 'dark' ? theme.dark.modeId : theme.light.modeId);
      }
      assets.push({
        filename: item.filename,
        mimeType: 'image/png',
        base64: await exportNode(item.node),
      });
    }
  } finally {
    if (theme) {
      if (originalMode) projectFrame.setExplicitVariableModeForCollection(theme.collection, originalMode);
      else projectFrame.clearExplicitVariableModeForCollection(theme.collection);
    }
  }

  return { assets, restoredMode: true };
}
