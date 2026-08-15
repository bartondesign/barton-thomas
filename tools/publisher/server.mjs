import { createServer } from 'node:http';
import { mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  assertSafeAssetFilename,
  assertSafeProjectPath,
} from '../../shared/publishing/contract.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(__dirname, '../..');
const publishRoot = path.join(repoRoot, 'src/content/projects');
const port = Number(process.env.PORT || 3847);

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET,POST,OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type',
};

function send(res, status, payload) {
  res.writeHead(status, { ...corsHeaders, 'Content-Type': 'application/json; charset=utf-8' });
  res.end(JSON.stringify(payload, null, 2));
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    let body = '';
    req.setEncoding('utf8');
    req.on('data', (chunk) => {
      body += chunk;
      if (body.length > 60 * 1024 * 1024) reject(new Error('Publish payload is too large.'));
    });
    req.on('end', () => resolve(body));
    req.on('error', reject);
  });
}

function resolveInside(root, relativePath) {
  const resolved = path.resolve(root, relativePath);
  if (resolved !== root && !resolved.startsWith(root + path.sep)) {
    throw new Error(`Resolved path escapes publishing root: ${relativePath}`);
  }
  return resolved;
}

function frontmatterValue(value) {
  return JSON.stringify(value ?? '');
}

function yamlArray(values) {
  return Array.isArray(values) && values.length
    ? values.map((value) => `  - ${String(value).replace(/\n/g, ' ')}`).join('\n')
    : '  - Design Systems';
}

function mdxString(value) {
  return String(value ?? '').replace(/\\/g, '\\\\').replace(/"/g, '\\"').replace(/\n/g, '\\n');
}

function mediaItemToExpression(item, importNames) {
  const parts = [`alt: "${mdxString(item.alt)}"`];
  if (item.asset?.shared) parts.push(`src: ${importNames[item.asset.shared]}`);
  if (item.asset?.light) parts.push(`lightSrc: ${importNames[item.asset.light]}`);
  if (item.asset?.dark) parts.push(`darkSrc: ${importNames[item.asset.dark]}`);
  return `{ ${parts.join(', ')} }`;
}

function blockToMdx(block, importNames) {
  switch (block.type) {
    case 'text':
      return `<TextBlock size="${block.size || 'body'}">\n${block.content || ''}\n</TextBlock>`;
    case 'list': {
      const marker = block.ordered ? '1.' : '-';
      return `<TextBlock>\n${(block.items || []).map((item) => `${marker} ${item}`).join('\n')}\n</TextBlock>`;
    }
    case 'image': {
      const shared = block.asset?.shared ? `src={${importNames[block.asset.shared]}}` : '';
      const themed = block.asset?.light && block.asset?.dark
        ? `lightSrc={${importNames[block.asset.light]}} darkSrc={${importNames[block.asset.dark]}}`
        : '';
      return `<ImageBlock width="${block.width}" media="${block.media}" ${shared || themed} alt="${mdxString(block.alt)}" />`;
    }
    case 'image-pair':
      return `<ImagePair\n  left={${mediaItemToExpression(block.items?.[0] || {}, importNames)}}\n  right={${mediaItemToExpression(block.items?.[1] || {}, importNames)}}\n/>`;
    case 'gallery':
      return `<Gallery images={[${(block.items || []).map((item) => mediaItemToExpression(item, importNames)).join(', ')}]} />`;
    case 'video': {
      const shared = block.asset?.shared ? `poster={${importNames[block.asset.shared]}}` : '';
      const themed = block.asset?.light && block.asset?.dark
        ? `lightPoster={${importNames[block.asset.light]}} darkPoster={${importNames[block.asset.dark]}}`
        : '';
      return `<VideoBlock title="${mdxString(block.title || 'Video')}" ${shared || themed} />`;
    }
    case 'quote':
      return `<QuoteBlock quote="${mdxString(block.quote)}" cite="${mdxString(block.cite)}" />`;
    case 'spacer':
      return `<Spacer size="${block.size || 'medium'}" />`;
    default:
      throw new Error(`Unsupported block type: ${block.type}`);
  }
}

function createMdx(project, assetFilenames) {
  const imports = [
    "import ProjectHero from '../../../../components/cms/ProjectHero.astro';",
    "import SectionBlock from '../../../../components/cms/SectionBlock.astro';",
    "import TextBlock from '../../../../components/cms/TextBlock.astro';",
    "import ImageBlock from '../../../../components/cms/ImageBlock.astro';",
    "import ImagePair from '../../../../components/cms/ImagePair.astro';",
    "import Gallery from '../../../../components/cms/Gallery.astro';",
    "import VideoBlock from '../../../../components/cms/VideoBlock.astro';",
    "import QuoteBlock from '../../../../components/cms/QuoteBlock.astro';",
    "import Spacer from '../../../../components/cms/Spacer.astro';",
  ];
  const importNames = {};
  assetFilenames.forEach((filename, index) => {
    const name = `asset${index + 1}`;
    importNames[filename] = name;
    imports.push(`import ${name} from './assets/${filename}?url';`);
  });

  const metadata = project.metadata || {};
  const sections = (project.sections || []).map((section) => {
    const blocks = (section.blocks || []).map((block) => blockToMdx(block, importNames)).join('\n\n');
    return `<SectionBlock title="${mdxString(section.title)}">\n${blocks}\n</SectionBlock>`;
  }).join('\n\n');

  return `---\n` +
    `title: ${frontmatterValue(metadata.title)}\n` +
    `company: ${frontmatterValue(metadata.company)}\n` +
    `summary: ${frontmatterValue(metadata.summary)}\n` +
    `year: ${frontmatterValue(metadata.year)}\n` +
    `role: ${frontmatterValue(metadata.role)}\n` +
    `disciplines:\n${yamlArray(metadata.disciplines)}\n` +
    `featured: ${Boolean(metadata.featured)}\n` +
    (metadata.featuredOrder === undefined ? '' : `featuredOrder: ${Number(metadata.featuredOrder)}\n`) +
    `theme: ${metadata.theme === 'dark' ? 'dark' : 'light'}\n` +
    `accent: ${frontmatterValue(metadata.accent || '#E34234')}\n` +
    `---\n\n` +
    `{/* Generated by Portfolio Publisher. Changes may be overwritten. */}\n\n` +
    imports.join('\n') +
    `\n\n<ProjectHero\n` +
    `  title={frontmatter.title}\n` +
    `  company={frontmatter.company}\n` +
    `  summary={frontmatter.summary}\n` +
    `  year={frontmatter.year}\n` +
    `  role={frontmatter.role}\n` +
    `  disciplines={frontmatter.disciplines}\n` +
    `/>\n\n` +
    sections +
    `\n`;
}

async function publish(payload) {
  const project = payload.project;
  if (!project || typeof project !== 'object') throw new Error('Missing project document.');
  const projectPath = assertSafeProjectPath(project.path);
  const projectDir = resolveInside(publishRoot, projectPath);
  const assetsDir = resolveInside(projectDir, 'assets');
  const assets = Array.isArray(payload.assets) ? payload.assets : [];
  const assetFilenames = assets.map((asset) => assertSafeAssetFilename(asset.filename));
  const generatedFiles = ['index.mdx', '.portfolio-publish.json', ...assetFilenames.map((filename) => `assets/${filename}`)];
  const manifestPath = path.join(projectDir, '.portfolio-publish.json');

  let oldManifest = { generatedFiles: [] };
  try {
    oldManifest = JSON.parse(await readFile(manifestPath, 'utf8'));
  } catch {}

  await mkdir(assetsDir, { recursive: true });
  for (const asset of assets) {
    if (asset.mimeType !== 'image/png') throw new Error(`Unsupported asset MIME type: ${asset.mimeType}`);
    const filename = assertSafeAssetFilename(asset.filename);
    await writeFile(path.join(assetsDir, filename), Buffer.from(asset.base64, 'base64'));
  }
  await writeFile(path.join(projectDir, 'index.mdx'), createMdx(project, assetFilenames));

  for (const oldFile of oldManifest.generatedFiles || []) {
    if (!generatedFiles.includes(oldFile)) {
      await rm(resolveInside(projectDir, oldFile), { force: true });
    }
  }

  const manifest = {
    version: 1,
    generatedAt: new Date().toISOString(),
    source: project.source || {},
    projectPath,
    generatedFiles,
  };
  await writeFile(manifestPath, JSON.stringify(manifest, null, 2) + '\n');

  return {
    ok: true,
    projectPath,
    mdxPath: path.relative(repoRoot, path.join(projectDir, 'index.mdx')),
    assetFilenames,
    generatedFiles,
  };
}

const server = createServer(async (req, res) => {
  try {
    if (req.method === 'OPTIONS') {
      res.writeHead(204, corsHeaders);
      res.end();
      return;
    }
    const url = new URL(req.url || '/', `http://${req.headers.host || '127.0.0.1'}`);
    if (req.method === 'GET' && url.pathname === '/health') {
      send(res, 200, { ok: true, name: 'Portfolio Publisher V0', publishRoot });
      return;
    }
    if (req.method === 'POST' && url.pathname === '/publish') {
      const body = await readBody(req);
      send(res, 200, await publish(JSON.parse(body)));
      return;
    }
    send(res, 404, { ok: false, error: 'Not found' });
  } catch (error) {
    send(res, 400, { ok: false, error: error.message });
  }
});

server.listen(port, 'localhost', () => {
  console.log(`Portfolio Publisher V0 listening on http://localhost:${port}`);
});
