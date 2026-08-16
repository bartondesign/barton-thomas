import assert from 'node:assert/strict';
import test from 'node:test';
import {
  assertSafeProjectPath,
  deriveAssetFilename,
  deriveProjectPath,
  normalizeAssetMode,
  normalizeMedia,
  normalizeWidth,
  parseFramePath,
  slugify,
} from './contract.mjs';

test('slugify follows the publishing contract examples', () => {
  assert.equal(slugify('Gravity'), 'gravity');
  assert.equal(slugify('iOS Documentation'), 'ios-documentation');
  assert.equal(slugify('AI + Design Systems'), 'ai-design-systems');
  assert.equal(slugify("What's New?"), 'whats-new');
  assert.equal(slugify('Motion / Animation'), 'motion-animation');
  assert.equal(slugify('UI & Accessibility'), 'ui-accessibility');
});

test('parseFramePath derives project IA from Projects path', () => {
  const parsed = parseFramePath('Projects / Design systems / Gravity');
  assert.deepEqual(parsed.segments, ['Projects', 'Design systems', 'Gravity']);
  assert.equal(parsed.projectSlug, 'gravity');
  assert.deepEqual(parsed.categorySlugs, ['design-systems']);
  assert.equal(parsed.projectPath, 'design-systems/gravity');
});

test('deriveProjectPath preserves non-Projects hierarchy under projects collection', () => {
  assert.equal(deriveProjectPath('Demo / Northstar'), 'demo/northstar');
});

test('deriveAssetFilename supports two-digit Shared and Themed naming', () => {
  assert.equal(
    deriveAssetFilename({ pageSlug: 'gravity', sectionSlug: 'ios-documentation', index: 1 }),
    'gravity-ios-documentation-01.png',
  );
  assert.equal(
    deriveAssetFilename({ pageSlug: 'gravity', sectionSlug: 'ios-documentation', index: 2, mode: 'Themed', theme: 'light' }),
    'gravity-ios-documentation-02_light.png',
  );
  assert.equal(
    deriveAssetFilename({ pageSlug: 'gravity', sectionSlug: 'ios-documentation', index: 2, mode: 'Themed', theme: 'dark' }),
    'gravity-ios-documentation-02_dark.png',
  );
});

test('path traversal is rejected', () => {
  assert.throws(() => assertSafeProjectPath('../outside'), /Unsafe|relative/);
  assert.throws(() => assertSafeProjectPath('/tmp/outside'), /relative/);
  assert.throws(() => assertSafeProjectPath('demo/../outside'), /Unsafe/);
});

test('media property values are validated', () => {
  assert.equal(normalizeWidth('Wide'), 'wide');
  assert.equal(normalizeMedia('Full Bleed'), 'full-bleed');
  assert.equal(normalizeAssetMode('Themed'), 'Themed');
  assert.throws(() => normalizeAssetMode('Whatever'), /Invalid Asset Mode/);
});
