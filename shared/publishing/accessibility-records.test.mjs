import assert from 'node:assert/strict';
import test from 'node:test';
import { accessibilityRecordState, assertCanApplyAccessibility } from './accessibility-records.mjs';

test('#export with valid #alt target can save informative alt', () => {
  assert.equal(assertCanApplyAccessibility({
    hasAltTarget: true,
    decorative: false,
    draftAlt: 'Manual route-planning screen description.',
  }), true);
});

test('#export with missing visible #alt target remains editable through plugin data', () => {
  const state = accessibilityRecordState({ altText: '', altState: '', hasAltTarget: false });
  assert.equal(state.editable, true);
  assert.equal(state.resolved, false);
  assert.equal(assertCanApplyAccessibility({
    hasAltTarget: false,
    decorative: false,
    draftAlt: 'An old city street somewhere in Europe.',
  }), true);
});

test('decorative state with valid target can apply', () => {
  assert.equal(assertCanApplyAccessibility({
    hasAltTarget: true,
    decorative: true,
    draftAlt: '',
  }), true);
});

test('decorative state without visible writable target persists through plugin data', () => {
  const state = accessibilityRecordState({ altText: '', altState: 'decorative', hasAltTarget: false });
  assert.equal(state.decorative, true);
  assert.equal(state.resolved, true);
  assert.deepEqual(state.errors, []);
});
