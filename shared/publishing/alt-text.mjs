export const ALT_STATES = ['informative', 'decorative'];

export function normalizeAltState(value) {
  const state = String(value ?? '').trim().toLowerCase();
  return ALT_STATES.includes(state) ? state : '';
}

export function evaluateAltTreatment({ altText, altState }) {
  const text = String(altText ?? '').trim();
  const state = normalizeAltState(altState);
  const errors = [];

  if (state === 'decorative' && text) {
    errors.push('Decorative media cannot also have non-empty alt text.');
  }

  return {
    altText: text,
    altState: state,
    decorative: state === 'decorative',
    missing: state !== 'decorative' && !text,
    errors,
  };
}

export function needsAccessibilityTreatment(input) {
  return evaluateAltTreatment(input).missing;
}

export function applyInformativeTreatment(altText) {
  const text = String(altText ?? '').trim();
  if (!text) throw new Error('Alt text is required unless the visual is marked decorative.');
  return { altText: text, altState: '' };
}

export function applyDecorativeTreatment() {
  return { altText: '', altState: 'decorative' };
}
