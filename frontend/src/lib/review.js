// What the coordinator sees about a report's automatic checks and its incident.

export const FLAG_LABEL = {
  NO_POINT: 'No map point: only a written place was given',
  LOW_ACCURACY: 'The phone location is imprecise (over 500 m)',
  OUTSIDE_AREA: 'The point is outside the service area',
  NO_DETAIL: 'Category "Other" with no description',
  REPEAT_REPORTER: 'The same phone already has open reports',
};

export const VERIFICATION_LABEL = {
  UNVERIFIED: 'Not verified',
  VERIFIED: 'Verified',
  NEEDS_INFO: 'More information needed',
  REJECTED: 'Rejected',
};

/** The same rule as the API's `dispatchBlock`: why a technician cannot be sent yet, or null. */
export function dispatchBlock({ verification, flags = [] }) {
  if (verification === 'REJECTED') return 'This report was rejected, so no technician can be sent.';
  if (verification === 'NEEDS_INFO') return 'More information is needed. Verify the report first.';
  if (flags.length > 0 && verification !== 'VERIFIED') {
    return 'The automatic checks flagged this report. Verify it before assigning a technician.';
  }
  return null;
}

/** True while a coordinator still has something to decide about a report that is waiting for a technician. */
export function needsReview(fault) {
  if (fault.status !== 'REPORTED') return false;
  return Boolean(fault.suggestedIncident) || dispatchBlock(fault) !== null;
}

/** The chip text for a report, or null when nothing needs a coordinator. */
export function reviewLabel(fault) {
  if (fault.status !== 'REPORTED') return null;
  if (fault.verification === 'NEEDS_INFO') return 'Info needed';
  if (dispatchBlock(fault)) return 'Verify';
  if (fault.suggestedIncident) return 'Check grouping';
  return null;
}

/** "3 customers affected" for an incident; a single report reads as one customer. */
export function affectedText(count) {
  return `${count} ${count === 1 ? 'customer' : 'customers'} affected`;
}
