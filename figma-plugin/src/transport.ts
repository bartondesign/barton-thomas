import type { ProjectDocument, PublishAsset } from './types';

const BASE_URL = 'http://localhost:3847';

export async function health() {
  const response = await fetch(`${BASE_URL}/health`);
  if (!response.ok) throw new Error(`Publisher bridge health check failed: ${response.status}`);
  return response.json();
}

export async function publish(project: ProjectDocument, assets: PublishAsset[]) {
  const response = await fetch(`${BASE_URL}/publish`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ project, assets }),
  });
  const payload = await response.json();
  if (!response.ok || !payload.ok) throw new Error(payload.error || `Publish failed: ${response.status}`);
  return payload;
}
