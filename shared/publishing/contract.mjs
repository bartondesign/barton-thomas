export const ASSET_MODES = ['Shared', 'Themed'];
export const IMAGE_WIDTHS = ['Contained', 'Wide', 'Full'];
export const IMAGE_MEDIA = ['Center', 'Bottom', 'Full Bleed'];

export function slugify(value) {
  return String(value ?? '')
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim()
    .toLowerCase()
    .replace(/[+\/&]/g, ' ')
    .replace(/[’']/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '');
}

export function parseFramePath(frameName) {
  const segments = String(frameName ?? '')
    .split('/')
    .map((segment) => segment.trim())
    .filter(Boolean);

  if (segments.length < 2) {
    throw new Error('Project frame name must contain a hierarchy such as "Demo / Northstar".');
  }

  const slugs = segments.map(slugify);
  if (slugs.some((slug) => !slug)) {
    throw new Error(`Project frame path contains an invalid segment: ${frameName}`);
  }

  const projectName = segments.at(-1);
  const projectSlug = slugs.at(-1);
  const startsWithProjects = slugs[0] === 'projects';
  const categorySegments = startsWithProjects ? segments.slice(1, -1) : segments.slice(0, -1);
  const categorySlugs = startsWithProjects ? slugs.slice(1, -1) : slugs.slice(0, -1);
  const projectPathSegments = [...categorySlugs, projectSlug];

  return {
    original: frameName,
    segments,
    slugs,
    projectName,
    projectSlug,
    categorySegments,
    categorySlugs,
    projectPathSegments,
    projectPath: projectPathSegments.join('/'),
  };
}

export function deriveProjectPath(frameName) {
  return parseFramePath(frameName).projectPath;
}

export function deriveAssetFilename({ pageSlug, sectionSlug, index, mode = 'Shared', theme }) {
  if (!pageSlug || !sectionSlug) {
    throw new Error('pageSlug and sectionSlug are required to derive an asset filename.');
  }
  if (!Number.isInteger(index) || index < 1) {
    throw new Error('Asset index must be a positive integer.');
  }
  const base = `${pageSlug}-${sectionSlug}-${String(index).padStart(2, '0')}`;
  if (mode === 'Themed') {
    if (theme !== 'light' && theme !== 'dark') {
      throw new Error('Themed asset filenames require theme="light" or theme="dark".');
    }
    return `${base}_${theme}.png`;
  }
  if (mode !== 'Shared') {
    throw new Error(`Unsupported asset mode: ${mode}`);
  }
  return `${base}.png`;
}

export function normalizeWidth(value) {
  const match = IMAGE_WIDTHS.find((item) => item.toLowerCase() === String(value ?? '').trim().toLowerCase());
  if (!match) throw new Error(`Invalid Width value: ${value}`);
  return match.toLowerCase();
}

export function normalizeMedia(value) {
  const match = IMAGE_MEDIA.find((item) => item.toLowerCase() === String(value ?? '').trim().toLowerCase());
  if (!match) throw new Error(`Invalid Media value: ${value}`);
  return match.toLowerCase().replace(/\s+/g, '-');
}

export function normalizeAssetMode(value) {
  const match = ASSET_MODES.find((item) => item.toLowerCase() === String(value ?? 'Shared').trim().toLowerCase());
  if (!match) throw new Error(`Invalid Asset Mode value: ${value}`);
  return match;
}

export function assertSafeProjectPath(projectPath) {
  if (!projectPath || typeof projectPath !== 'string') throw new Error('Project path is required.');
  if (projectPath.startsWith('/') || projectPath.includes('\\')) throw new Error('Project path must be relative.');
  const parts = projectPath.split('/').filter(Boolean);
  if (parts.length === 0 || parts.some((part) => part === '.' || part === '..' || !slugify(part))) {
    throw new Error(`Unsafe project path: ${projectPath}`);
  }
  return parts.join('/');
}

export function assertSafeAssetFilename(filename) {
  if (!/^[a-z0-9][a-z0-9-]*(?:_(?:light|dark))?\.png$/.test(String(filename ?? ''))) {
    throw new Error(`Unsafe generated asset filename: ${filename}`);
  }
  return filename;
}
