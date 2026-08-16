import { evaluateAltTreatment } from './alt-text.mjs';

export function accessibilityRecordState({ altText = '', altState = '', hasAltTarget = true }) {
  const treatment = evaluateAltTreatment({ altText, altState });
  const errors = [...treatment.errors];
  return {
    hasAltTarget: Boolean(hasAltTarget),
    persistedAlt: treatment.decorative ? '' : treatment.altText,
    decorative: treatment.decorative,
    resolved: !treatment.missing && treatment.errors.length === 0,
    editable: true,
    errors,
  };
}

export function assertCanApplyAccessibility({ hasAltTarget, decorative = false, draftAlt = '' }) {
  if (!decorative && !String(draftAlt).trim()) {
    throw new Error('Alt text is required unless the visual is marked decorative.');
  }
  return true;
}
