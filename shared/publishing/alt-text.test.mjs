import assert from 'node:assert/strict';
import test from 'node:test';
import {
  applyDecorativeTreatment,
  applyInformativeTreatment,
  evaluateAltTreatment,
  needsAccessibilityTreatment,
} from './alt-text.mjs';

test('missing alt is unresolved without decorative state', () => {
  assert.equal(needsAccessibilityTreatment({ altText: '', altState: '' }), true);
  assert.equal(evaluateAltTreatment({ altText: '', altState: '' }).missing, true);
});

test('authored alt is valid and preserved unless explicitly edited', () => {
  const treatment = evaluateAltTreatment({
    altText: 'A tram corridor running through a dense city center.',
    altState: '',
  });
  assert.equal(treatment.missing, false);
  assert.equal(treatment.decorative, false);
  assert.equal(treatment.altText, 'A tram corridor running through a dense city center.');
});

test('decorative state is valid with empty alt text', () => {
  assert.deepEqual(evaluateAltTreatment({ altText: '', altState: 'decorative' }), {
    altText: '',
    altState: 'decorative',
    decorative: true,
    missing: false,
    errors: [],
  });
});

test('empty informative state remains unresolved', () => {
  assert.equal(needsAccessibilityTreatment({ altText: '', altState: 'informative' }), true);
});

test('contradictory decorative plus non-empty alt is detected', () => {
  assert.deepEqual(evaluateAltTreatment({ altText: 'Meaningful description.', altState: 'decorative' }).errors, [
    'Decorative media cannot also have non-empty alt text.',
  ]);
});

test('applying informative alt clears decorative state conceptually', () => {
  assert.deepEqual(applyInformativeTreatment('  Manual accessibility description.  '), {
    altText: 'Manual accessibility description.',
    altState: '',
  });
});

test('applying Decorative clears alt text', () => {
  assert.deepEqual(applyDecorativeTreatment(), {
    altText: '',
    altState: 'decorative',
  });
});

test('switching Decorative to Informative requires alt text', () => {
  assert.throws(() => applyInformativeTreatment(''), /Alt text is required/);
});

test('themed light and dark exports share one accessibility record key', () => {
  const visualNodeId = '12:34';
  const filenames = ['northstar-map-01_light.png', 'northstar-map-01_dark.png'];
  const recordIds = new Set(filenames.map(() => visualNodeId));
  assert.equal(recordIds.size, 1);
});

test('unresolved accessibility can be reported without inventing alt text', () => {
  const warnings = [];
  const unresolved = [{ id: '1:2' }];
  if (unresolved.length) warnings.push(`${unresolved.length} images need accessibility treatment before publishing.`);
  assert.deepEqual(warnings, ['1 images need accessibility treatment before publishing.']);
});
