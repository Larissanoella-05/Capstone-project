/** The reasons the automatic checks give for asking a coordinator to look at a report first. */
export const FLAG = Object.freeze({
  NO_POINT: 'NO_POINT',
  LOW_ACCURACY: 'LOW_ACCURACY',
  OUTSIDE_AREA: 'OUTSIDE_AREA',
  NO_DETAIL: 'NO_DETAIL',
  REPEAT_REPORTER: 'REPEAT_REPORTER',
});

/** A generous box around Ndera Sector and its neighbours; a point outside it is probably a wrong location. */
export const SERVICE_AREA = Object.freeze({
  minLatitude: -2.0,
  maxLatitude: -1.85,
  minLongitude: 30.05,
  maxLongitude: 30.25,
});

export const MAX_ACCURACY_M = 500;
export const MAX_OPEN_REPORTS_PER_PHONE = 2;

/** Short, plain wording for each flag, shown to the coordinator. */
export const FLAG_LABEL = Object.freeze({
  NO_POINT: 'No map point: only a written place was given',
  LOW_ACCURACY: 'The phone location is imprecise (over 500 m)',
  OUTSIDE_AREA: 'The point is outside the service area',
  NO_DETAIL: 'Category "Other" with no description',
  REPEAT_REPORTER: 'The same phone already has open reports',
});

/**
 * Automatic validation. It never rejects a report: a flag only means a human must verify it before a
 * technician is sent. A registered customer's service location is known, so only a guest report is checked
 * for place and repeat use.
 * @param {{
 *   category: string,
 *   description?: string | null,
 *   isGuest: boolean,
 *   point: { latitude: number, longitude: number } | null,
 *   accuracyM?: number | null,
 *   openReportsFromSamePhone?: number,
 * }} report
 * @returns {string[]}
 */
export function assessReport(report) {
  const flags = [];
  const { point } = report;

  if (!point) flags.push(FLAG.NO_POINT);
  else if (!inServiceArea(point)) flags.push(FLAG.OUTSIDE_AREA);

  if (report.isGuest) {
    if (point && (report.accuracyM ?? 0) > MAX_ACCURACY_M) flags.push(FLAG.LOW_ACCURACY);
    if ((report.openReportsFromSamePhone ?? 0) >= MAX_OPEN_REPORTS_PER_PHONE) {
      flags.push(FLAG.REPEAT_REPORTER);
    }
  }
  if (report.category === 'OTHER' && !report.description?.trim()) flags.push(FLAG.NO_DETAIL);
  return flags;
}

/**
 * Why a technician may not be sent yet, or null when dispatch is allowed. A report the automatic checks did
 * not flag is dispatchable at once, so an ordinary emergency is never held up; a flagged one waits for a
 * coordinator, and a rejected one never goes out.
 * @param {{ verification: string, flags?: string[] }} report
 * @returns {string | null}
 */
export function dispatchBlock({ verification, flags = [] }) {
  if (verification === 'REJECTED') return 'This report was rejected, so no technician can be sent.';
  if (verification === 'NEEDS_INFO') {
    return 'This report needs more information before a technician is sent. Verify it first.';
  }
  if (flags.length > 0 && verification !== 'VERIFIED') {
    return 'This report was flagged by the automatic checks. Verify it before assigning a technician.';
  }
  return null;
}

/** @param {{ latitude: number, longitude: number }} point */
export function inServiceArea({ latitude, longitude }) {
  return (
    latitude >= SERVICE_AREA.minLatitude &&
    latitude <= SERVICE_AREA.maxLatitude &&
    longitude >= SERVICE_AREA.minLongitude &&
    longitude <= SERVICE_AREA.maxLongitude
  );
}
