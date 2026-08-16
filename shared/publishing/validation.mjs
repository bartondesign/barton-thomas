export function validationIssue({
  severity = 'warning',
  publishBlocking = false,
  category = 'structure',
  message,
  fix = '',
}) {
  if (!message) throw new Error('Validation issue message is required.');
  return {
    severity: String(severity).toUpperCase(),
    publishBlocking: Boolean(publishBlocking),
    category,
    message,
    fix,
  };
}

export function canPublish({ project, bridgeOk, issues = [] }) {
  return Boolean(project && bridgeOk && !issues.some((issue) => issue.publishBlocking));
}

export function issuesByCategory(issues = []) {
  return issues.reduce((groups, issue) => {
    groups[issue.category] = groups[issue.category] || [];
    groups[issue.category].push(issue);
    return groups;
  }, {});
}

export function userFacingIssueSummary(issues = []) {
  return Object.entries(issuesByCategory(issues))
    .filter(([, items]) => items.length > 0)
    .map(([category, items]) => ({ category, count: items.length, issues: items }));
}

export function nextAccessibilityReviewState(currentState, event, changed = false) {
  if (event === 'review') return 'reviewing';
  if (event === 'confirm') return 'review-complete';
  if (event === 'content-change' && changed) return 'needs-review';
  return currentState || 'needs-review';
}
