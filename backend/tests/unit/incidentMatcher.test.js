import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { IncidentMatcher } from '../../src/domain/IncidentMatcher.js';

const NOW = new Date('2026-12-01T10:00:00Z');
const minutesAgo = (minutes) => new Date(NOW.getTime() - minutes * 60_000);

// About 0.0009 degrees of latitude is 100 m.
const centre = { latitude: -1.9532, longitude: 30.1668 };
const metresNorth = (m) => ({
  latitude: centre.latitude + m / 111_000,
  longitude: centre.longitude,
});

const incident = (overrides = {}) => ({
  id: 1,
  category: 'POWER_OUTAGE',
  status: 'OPEN',
  ...centre,
  lastActivityAt: minutesAgo(10),
  ...overrides,
});
const report = (overrides = {}) => ({
  category: 'POWER_OUTAGE',
  point: metresNorth(100),
  ...overrides,
});

describe('IncidentMatcher.findCandidate', () => {
  const matcher = new IncidentMatcher({ radiusM: 300, windowMinutes: 240 });

  it('suggests an open incident of the same category that is close and recent', () => {
    const match = matcher.findCandidate(report(), [incident()], NOW);
    assert.equal(match?.incident.id, 1);
    assert.ok(match.distanceM > 90 && match.distanceM < 110);
  });

  it('does not group a report that is outside the radius', () => {
    assert.equal(
      matcher.findCandidate(report({ point: metresNorth(450) }), [incident()], NOW),
      null
    );
  });

  it('does not group reports of different categories, even on the same spot', () => {
    const lowVoltage = report({ category: 'LOW_VOLTAGE', point: centre });
    assert.equal(matcher.findCandidate(lowVoltage, [incident()], NOW), null);
  });

  it('never groups household faults such as a meter issue or a damaged connection', () => {
    for (const category of ['METER_ISSUE', 'DAMAGED_CONNECTION', 'OTHER']) {
      const match = matcher.findCandidate(
        report({ category, point: centre }),
        [incident({ category })],
        NOW
      );
      assert.equal(match, null, category);
    }
  });

  it('ignores a closed incident and one with no recent activity', () => {
    assert.equal(matcher.findCandidate(report(), [incident({ status: 'CLOSED' })], NOW), null);
    assert.equal(
      matcher.findCandidate(report(), [incident({ lastActivityAt: minutesAgo(241) })], NOW),
      null
    );
  });

  it('cannot match a report with no map point', () => {
    assert.equal(matcher.findCandidate(report({ point: null }), [incident()], NOW), null);
  });

  it('picks the nearest of several candidates', () => {
    const far = incident({ id: 2, ...metresNorth(250) });
    const near = incident({ id: 3, ...metresNorth(80) });
    assert.equal(matcher.findCandidate(report(), [far, near], NOW)?.incident.id, 3);
  });

  it('honours a different radius', () => {
    const tight = new IncidentMatcher({ radiusM: 50 });
    assert.equal(tight.findCandidate(report(), [incident()], NOW), null);
  });
});

describe('IncidentMatcher.centre', () => {
  const matcher = new IncidentMatcher();

  it('averages the points of an incident', () => {
    const middle = matcher.centre([
      { latitude: -1.95, longitude: 30.16 },
      { latitude: -1.97, longitude: 30.18 },
    ]);
    assert.ok(Math.abs(middle.latitude - -1.96) < 1e-9);
    assert.ok(Math.abs(middle.longitude - 30.17) < 1e-9);
  });

  it('returns null for no points', () => {
    assert.equal(matcher.centre([]), null);
  });
});
