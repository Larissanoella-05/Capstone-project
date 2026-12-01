import { prisma } from '../lib/prisma.js';
import { conflict, notFound } from '../utils/httpError.js';
import { DEFAULT_PRIORITY, OPEN_STATUSES } from '../utils/constants.js';
import { faultPoint } from '../domain/faultPoint.js';
import { incidentMatcher } from '../domain/IncidentMatcher.js';
import { assessReport } from '../domain/ReportValidator.js';
import { higherPriority, scoreIncident } from '../domain/incidentPriority.js';

/** @typedef {import('@prisma/client').Prisma.TransactionClient} Tx */

/** What the clients need to show an incident next to a report. */
export const incidentSummary = /** @satisfies {import('@prisma/client').Prisma.IncidentSelect} */ ({
  id: true,
  reference: true,
  status: true,
  priority: true,
  priorityScore: true,
  reportCount: true,
});

/** A report counts toward an incident while it is open and has not been rejected by a coordinator. */
const COUNTED = /** @satisfies {import('@prisma/client').Prisma.FaultReportWhereInput} */ ({
  status: { in: OPEN_STATUSES },
  verification: { not: /** @type {const} */ ('REJECTED') },
});

/**
 * Recomputes an incident from the reports that belong to it: its centre, how many customers it affects, its
 * priority score, and whether it is still open. A member report's priority is raised to the incident's, never lowered.
 * @param {Tx} tx
 * @param {number} incidentId
 */
export async function refreshIncident(tx, incidentId, now = new Date()) {
  const incident = await tx.incident.findUnique({ where: { id: incidentId } });
  if (!incident) return;

  const members = await tx.faultReport.findMany({
    where: { incidentId, ...COUNTED },
    select: {
      id: true,
      priority: true,
      reportedAt: true,
      latitude: true,
      longitude: true,
      serviceLocation: { select: { latitude: true, longitude: true } },
    },
  });
  if (members.length === 0) {
    await tx.incident.update({
      where: { id: incidentId },
      data: { status: 'CLOSED', reportCount: 0 },
    });
    return;
  }

  const points = members.map(faultPoint).filter((point) => point !== null);
  const centre = incidentMatcher.centre(points) ?? incident;
  const oldest = Math.min(...members.map((member) => member.reportedAt.getTime()));
  const { score, priority } = scoreIncident({
    category: incident.category,
    reportCount: members.length,
    waitingMinutes: (now.getTime() - oldest) / 60_000,
  });

  await tx.incident.update({
    where: { id: incidentId },
    data: {
      status: 'OPEN',
      latitude: centre.latitude,
      longitude: centre.longitude,
      reportCount: members.length,
      priority,
      priorityScore: score,
    },
  });
  for (const member of members) {
    const raised = higherPriority(member.priority, priority);
    if (raised !== member.priority) {
      await tx.faultReport.update({ where: { id: member.id }, data: { priority: raised } });
    }
  }
}

/**
 * Starts a new incident whose only report so far is `fault`.
 * @param {Tx} tx
 * @param {{ id: number, category: import('@prisma/client').FaultCategory }} fault
 * @param {{ latitude: number, longitude: number }} point
 */
async function openIncidentFor(tx, fault, point) {
  const created = await tx.incident.create({
    data: {
      reference: `TMP-${fault.id}`,
      category: fault.category,
      latitude: point.latitude,
      longitude: point.longitude,
      priority: /** @type {import('@prisma/client').Priority} */ (
        DEFAULT_PRIORITY[fault.category] ?? 'MEDIUM'
      ),
      reportCount: 1,
    },
  });
  await tx.incident.update({
    where: { id: created.id },
    data: { reference: `INC-${1000 + created.id}` },
  });
  await tx.faultReport.update({ where: { id: fault.id }, data: { incidentId: created.id } });
  await refreshIncident(tx, created.id);
}

/**
 * Runs the automatic checks on a report that was just saved and finds where it belongs. It sets the report's
 * flags, then either suggests a nearby open incident (for a coordinator to confirm) or starts its own.
 * Call inside the transaction that created the report.
 * @param {Tx} tx
 * @param {{ id: number, category: import('@prisma/client').FaultCategory, description?: string | null,
 *   contactPhone?: string | null, accuracyM?: number | null, latitude?: number | null,
 *   longitude?: number | null, serviceLocation?: { latitude: number, longitude: number } | null }} fault
 * @param {{ isGuest: boolean }} options
 */
export async function placeReport(tx, fault, { isGuest }) {
  const point = faultPoint(fault);
  const openReportsFromSamePhone =
    isGuest && fault.contactPhone
      ? await tx.faultReport.count({
          where: {
            contactPhone: fault.contactPhone,
            id: { not: fault.id },
            status: { in: OPEN_STATUSES },
          },
        })
      : 0;
  const flags = assessReport({
    category: fault.category,
    description: fault.description,
    isGuest,
    point,
    accuracyM: fault.accuracyM,
    openReportsFromSamePhone,
  });

  /** @type {{ flags: string[], suggestedIncidentId?: number }} */
  const data = { flags };
  if (point && incidentMatcher.isGroupable(fault.category)) {
    const open = await tx.incident.findMany({
      where: { status: 'OPEN', category: fault.category },
    });
    const match = incidentMatcher.findCandidate(
      { category: fault.category, point },
      open.map((incident) => ({ ...incident, lastActivityAt: incident.updatedAt }))
    );
    if (match) data.suggestedIncidentId = match.incident.id;
    else await openIncidentFor(tx, fault, point);
  }
  await tx.faultReport.update({ where: { id: fault.id }, data });
}

/**
 * A coordinator's decision on a suggested incident: confirm that the report shares its cause, or dismiss the
 * suggestion so it stays a separate incident.
 * @param {{ id: number }} user
 * @param {number} faultId
 * @param {'CONFIRM' | 'DISMISS'} decision
 */
export async function reviewMatch(user, faultId, decision) {
  await prisma.$transaction(async (tx) => {
    const fault = await tx.faultReport.findUnique({
      where: { id: faultId },
      include: { serviceLocation: true, suggestedIncident: true },
    });
    if (!fault) throw notFound('That fault report does not exist.');
    if (!fault.suggestedIncidentId || !fault.suggestedIncident) {
      throw conflict('This report has no suggested incident to review.');
    }

    const previous = fault.incidentId;
    const target = fault.suggestedIncident;
    if (decision === 'CONFIRM') {
      await tx.faultReport.update({
        where: { id: faultId },
        data: { incidentId: target.id, suggestedIncidentId: null },
      });
      if (previous && previous !== target.id) await refreshIncident(tx, previous);
      await refreshIncident(tx, target.id);
    } else {
      await tx.faultReport.update({ where: { id: faultId }, data: { suggestedIncidentId: null } });
      const point = faultPoint(fault);
      if (!previous && point) await openIncidentFor(tx, fault, point);
    }
    await tx.faultStatusHistory.create({
      data: {
        faultId,
        status: fault.status,
        changedById: user.id,
        note:
          decision === 'CONFIRM'
            ? `Grouped into ${target.reference} by a coordinator`
            : `Kept separate from ${target.reference} by a coordinator`,
      },
    });
  });
}

/** Open incidents, most urgent first, with the reports under each and the ones waiting for a decision. */
export async function listIncidents() {
  const incidents = await prisma.incident.findMany({
    where: { status: 'OPEN' },
    orderBy: [{ priorityScore: 'desc' }, { id: 'asc' }],
    include: {
      reports: {
        where: COUNTED,
        select: { id: true, reference: true, status: true, verification: true, flags: true },
        orderBy: { id: 'asc' },
      },
      suggestions: { select: { id: true, reference: true }, orderBy: { id: 'asc' } },
    },
  });
  return incidents.map((incident) => ({
    id: incident.id,
    reference: incident.reference,
    category: incident.category,
    priority: incident.priority,
    priorityScore: incident.priorityScore,
    reportCount: incident.reportCount,
    latitude: incident.latitude,
    longitude: incident.longitude,
    createdAt: incident.createdAt,
    reports: incident.reports,
    suggestedReports: incident.suggestions,
  }));
}
