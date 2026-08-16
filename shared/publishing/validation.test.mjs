import assert from 'node:assert/strict';
import test from 'node:test';
import {
  canPublish,
  nextAccessibilityReviewState,
  userFacingIssueSummary,
  validationIssue,
} from './validation.mjs';

test('non-blocking Structure error still permits Publish', () => {
  const issues = [validationIssue({ severity: 'error', category: 'structure', message: 'Section heading missing.' })];
  assert.equal(canPublish({ project: {}, bridgeOk: true, issues }), true);
});

test('non-blocking Metadata error still permits Publish', () => {
  const issues = [validationIssue({ severity: 'error', category: 'metadata', message: 'Project year missing.' })];
  assert.equal(canPublish({ project: {}, bridgeOk: true, issues }), true);
});

test('unresolved Accessibility still permits Publish', () => {
  const issues = [validationIssue({ severity: 'warning', category: 'accessibility', message: 'Image needs treatment.' })];
  assert.equal(canPublish({ project: {}, bridgeOk: true, issues }), true);
});

test('true output-path failure blocks Publish', () => {
  const issues = [validationIssue({
    severity: 'error',
    publishBlocking: true,
    category: 'system',
    message: 'Cannot determine output path.',
  })];
  assert.equal(canPublish({ project: {}, bridgeOk: true, issues }), false);
});

test('publisher bridge unavailable blocks Publish', () => {
  assert.equal(canPublish({ project: {}, bridgeOk: false, issues: [] }), false);
});

test('zero-issue categories are omitted from user-facing summary', () => {
  const summary = userFacingIssueSummary([
    validationIssue({ category: 'structure', message: 'Section heading missing.' }),
  ]);
  assert.deepEqual(summary.map((item) => item.category), ['structure']);
});

test('Review complete state changes correctly', () => {
  assert.equal(nextAccessibilityReviewState('needs-review', 'review'), 'reviewing');
  assert.equal(nextAccessibilityReviewState('reviewing', 'confirm'), 'review-complete');
});

test('relevant content mutation resets Review complete', () => {
  assert.equal(nextAccessibilityReviewState('review-complete', 'content-change', true), 'needs-review');
  assert.equal(nextAccessibilityReviewState('review-complete', 'content-change', false), 'review-complete');
});
