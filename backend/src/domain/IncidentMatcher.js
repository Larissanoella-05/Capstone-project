import { distanceMetres } from '../utils/geo.js';

/** Only faults on the shared network can have one cause for many customers; a meter or a connection is one household's. */
export const GROUPABLE_CATEGORIES = Object.freeze(['POWER_OUTAGE', 'LOW_VOLTAGE']);

export const DEFAULT_MATCH_RADIUS_M = 300;
export const DEFAULT_MATCH_WINDOW_MINUTES = 240;

/**
 * Decides whether a new report may describe an incident that is already open. Nearness alone does not prove a
 * shared cause, so the result is only a candidate: a coordinator confirms it before the reports are merged.
 * Pure: no database and no clock of its own.
 */
export class IncidentMatcher {
  /** @param {{ radiusM?: number, windowMinutes?: number }} [options] */
  constructor({
    radiusM = DEFAULT_MATCH_RADIUS_M,
    windowMinutes = DEFAULT_MATCH_WINDOW_MINUTES,
  } = {}) {
    this.radiusM = radiusM;
    this.windowMinutes = windowMinutes;
  }

  /** @param {string} category */
  isGroupable(category) {
    return GROUPABLE_CATEGORIES.includes(category);
  }

  /**
   * The nearest open incident of the same category, close enough in place and in time; otherwise null.
   * @param {{ category: string, point: { latitude: number, longitude: number } | null }} report
   * @param {{ id: number, category: string, status: string, latitude: number, longitude: number, lastActivityAt: Date }[]} incidents
   * @param {Date} [now]
   * @returns {{ incident: (typeof incidents)[number], distanceM: number } | null}
   */
  findCandidate(report, incidents, now = new Date()) {
    if (!report.point || !this.isGroupable(report.category)) return null;
    let best = null;
    for (const incident of incidents) {
      if (incident.status !== 'OPEN' || incident.category !== report.category) continue;
      const ageMinutes = (now.getTime() - incident.lastActivityAt.getTime()) / 60_000;
      if (ageMinutes > this.windowMinutes) continue;
      const distanceM = distanceMetres(report.point, incident);
      if (distanceM === null || distanceM > this.radiusM) continue;
      if (!best || distanceM < best.distanceM) best = { incident, distanceM };
    }
    return best;
  }

  /**
   * The middle of a set of points, used as the incident's position (a plain average is exact enough over a few hundred metres).
   * @param {{ latitude: number, longitude: number }[]} points
   */
  centre(points) {
    if (!points.length) return null;
    const sum = points.reduce(
      (total, p) => ({
        latitude: total.latitude + p.latitude,
        longitude: total.longitude + p.longitude,
      }),
      { latitude: 0, longitude: 0 }
    );
    return { latitude: sum.latitude / points.length, longitude: sum.longitude / points.length };
  }
}

export const incidentMatcher = new IncidentMatcher();
