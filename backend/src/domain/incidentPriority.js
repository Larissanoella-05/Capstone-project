/** How serious one report of each category is on its own. These reproduce the starting priorities in `DEFAULT_PRIORITY`. */
const SEVERITY = Object.freeze({
  DAMAGED_CONNECTION: 70,
  POWER_OUTAGE: 45,
  LOW_VOLTAGE: 25,
  OTHER: 25,
  METER_ISSUE: 5,
});

const POINTS_PER_EXTRA_CUSTOMER = 6;
const MAX_EXTRA_CUSTOMERS = 10;
const POINTS_PER_HALF_HOUR_WAITING = 2;
const MAX_WAITING_STEPS = 6;

const THRESHOLDS = /** @type {const} */ ([
  [70, 'CRITICAL'],
  [45, 'HIGH'],
  [20, 'MEDIUM'],
]);

export const PRIORITY_ORDER = Object.freeze({ LOW: 0, MEDIUM: 1, HIGH: 2, CRITICAL: 3 });

/**
 * Priority of an incident from three things: how serious the fault is, how many customers are affected and how
 * long it has waited. Pure and deterministic, so the coordinator can be shown why a number came out as it did.
 * @param {{ category: string, reportCount: number, waitingMinutes: number }} incident
 * @returns {{ score: number, priority: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL' }}
 */
export function scoreIncident({ category, reportCount, waitingMinutes }) {
  const extraCustomers = Math.min(Math.max(reportCount - 1, 0), MAX_EXTRA_CUSTOMERS);
  const waitingSteps = Math.min(Math.floor(Math.max(waitingMinutes, 0) / 30), MAX_WAITING_STEPS);
  const score =
    (SEVERITY[category] ?? SEVERITY.OTHER) +
    extraCustomers * POINTS_PER_EXTRA_CUSTOMER +
    waitingSteps * POINTS_PER_HALF_HOUR_WAITING;
  const priority = THRESHOLDS.find(([minimum]) => score >= minimum)?.[1] ?? 'LOW';
  return { score, priority };
}

/** The higher of two priorities: an incident can raise a report's priority, never lower what a coordinator set. */
export function higherPriority(a, b) {
  return PRIORITY_ORDER[a] >= PRIORITY_ORDER[b] ? a : b;
}
