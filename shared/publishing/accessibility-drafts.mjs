export function mergeAccessibilityDrafts(records, drafts = {}) {
  return records.map((record) => {
    const draft = drafts[record.id];
    if (!draft) {
      return {
        ...record,
        persistedAlt: record.altText || '',
        draftAlt: record.altText || '',
        dirty: false,
        saveStatus: 'idle',
      };
    }
    return {
      ...record,
      persistedAlt: record.altText || '',
      draftAlt: draft.dirty || draft.saveStatus === 'saved' ? draft.draftAlt || '' : record.altText || '',
      decorativeDraft: draft.dirty || draft.saveStatus === 'saved' ? draft.decorativeDraft : record.decorative,
      dirty: Boolean(draft.dirty),
      saveStatus: draft.saveStatus || 'idle',
      error: draft.error || '',
    };
  });
}

export function updateAccessibilityDraft(drafts, id, patch) {
  return {
    ...drafts,
    [id]: {
      ...(drafts[id] || {}),
      ...patch,
      dirty: true,
      saveStatus: 'idle',
    },
  };
}

export function markAccessibilityDraftSaved(drafts, id, persistedAlt, decorative = false) {
  return {
    ...drafts,
    [id]: {
      draftAlt: persistedAlt || '',
      decorativeDraft: Boolean(decorative),
      dirty: false,
      saveStatus: 'saved',
      error: '',
    },
  };
}

export function markAccessibilityDraftError(drafts, id, error) {
  return {
    ...drafts,
    [id]: {
      ...(drafts[id] || {}),
      dirty: true,
      saveStatus: 'error',
      error: error || 'Could not save to Figma.',
    },
  };
}
