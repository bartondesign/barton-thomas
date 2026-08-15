import * as esbuild from 'esbuild';
import { mkdir } from 'node:fs/promises';

await mkdir(new URL('./dist/', import.meta.url), { recursive: true });

const options = {
  entryPoints: [new URL('./src/code.ts', import.meta.url).pathname],
  bundle: true,
  outfile: new URL('./dist/code.js', import.meta.url).pathname,
  platform: 'browser',
  target: 'es2019',
  format: 'iife',
  sourcemap: true,
};

if (process.argv.includes('--watch')) {
  const context = await esbuild.context(options);
  await context.watch();
  console.log('Watching Figma plugin source...');
} else {
  await esbuild.build(options);
}
