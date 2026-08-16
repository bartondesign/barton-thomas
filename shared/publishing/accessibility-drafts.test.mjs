import assert from 'node:assert/strict';
import test from 'node:test';
import {
  markAccessibilityDraftError,
  markAccessibilityDraftSaved,
  mergeAccessibilityDrafts,
  updateAccessibilityDraft,
} from './accessibility-drafts.mjs';

const records = [
  { id: 'one', altText: '', decorative: false },
  { id: 'two', altText: 'Persisted second alt.', decorative: false },
];

test('user types alt and Apply fails, draft remains', () => {
  let drafts = updateAccessibilityDraft({}, 'one', { draftAlt: 'Typed but not saved.' });
  drafts = markAccessibilityDraftError(drafts, 'one', 'Temporary persistence failure.');
  const merged = mergeAccessibilityDrafts(records, drafts);
  assert.equal(merged[0].draftAlt, 'Typed but not saved.');
  assert.equal(merged[0].saveStatus, 'error');
  assert.equal(merged[0].dirty, true);
});

test('user types alt and Validate runs, draft remains', () => {
  const drafts = updateAccessibilityDraft({}, 'one', { draftAlt: 'Draft survives validation.' });
  const refreshed = [{ id: 'one', altText: '', decorative: false }];
  assert.equal(mergeAccessibilityDrafts(refreshed, drafts)[0].draftAlt, 'Draft survives validation.');
});

test('user types alt and Publish validation runs, draft remains', () => {
  const drafts = updateAccessibilityDraft({}, 'one', { draftAlt: 'Draft survives publish validation.' });
  const publishRefresh = [{ id: 'one', altText: '', decorative: false }];
  assert.equal(mergeAccessibilityDrafts(publishRefresh, drafts)[0].draftAlt, 'Draft survives publish validation.');
});

test('one Apply succeeds while other unsaved cards retain their drafts', () => {
  let drafts = updateAccessibilityDraft({}, 'one', { draftAlt: 'Saved alt.' });
  drafts = updateAccessibilityDraft(drafts, 'two', { draftAlt: 'Still unsaved.' });
  drafts = markAccessibilityDraftSaved(drafts, 'one', 'Saved alt.');
  const merged = mergeAccessibilityDrafts(records, drafts);
  assert.equal(merged[0].draftAlt, 'Saved alt.');
  assert.equal(merged[0].dirty, false);
  assert.equal(merged[1].draftAlt, 'Still unsaved.');
  assert.equal(merged[1].dirty, true);
});

test('parser refresh does not overwrite dirty draft values', () => {
  const drafts = updateAccessibilityDraft({}, 'one', { draftAlt: 'Designer draft.' });
  const refreshed = [{ id: 'one', altText: 'Older persisted alt.', decorative: false }];
  assert.equal(mergeAccessibilityDrafts(refreshed, drafts)[0].draftAlt, 'Designer draft.');
});

test('Confirm changes preserves unsaved drafts', () => {
  const drafts = updateAccessibilityDraft({}, 'one', { draftAlt: 'Unsaved but reviewed.' });
  const afterConfirmRefresh = mergeAccessibilityDrafts(records, drafts);
  assert.equal(afterConfirmRefresh[0].draftAlt, 'Unsaved but reviewed.');
  assert.equal(afterConfirmRefresh[0].dirty, true);
});

test('automatic validation does not mark drafts as persisted', () => {
  const drafts = updateAccessibilityDraft({}, 'one', { draftAlt: 'Still local only.' });
  const afterValidation = mergeAccessibilityDrafts([{ id: 'one', altText: '', decorative: false }], drafts)[0];
  assert.equal(afterValidation.persistedAlt, '');
  assert.equal(afterValidation.draftAlt, 'Still local only.');
  assert.equal(afterValidation.dirty, true);
});
