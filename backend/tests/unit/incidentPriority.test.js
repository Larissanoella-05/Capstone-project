import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { higherPriority, scoreIncident } from '../../src/domain/incidentPriority.js';
import { DEFAULT_PRIORITY } from '../../src/utils/constants.js';

const score = (category, reportCount = 1, waitingMinutes = 0) =>
  scoreIncident({ category, reportCount, waitingMinutes });

describe('scoreIncident', () => {
  it('gives a single report the same starting priority as its category default', () => {
    for (const [category, priority] of Object.entries(DEFAULT_PRIORITY)) {
      assert.equal(score(category).priority, priority, category);
    }
  });

  it('raises an outage as more customers report it', () => {
    assert.equal(score('POWER_OUTAGE', 1).priority, 'HIGH');
    assert.equal(score('POWER_OUTAGE', 6).priority, 'CRITICAL');
    assert.ok(score('POWER_OUTAGE', 4).score > score('POWER_OUTAGE', 2).score);
  });

  it('raises low voltage to high once several customers are affected', () => {
    assert.equal(score('LOW_VOLTAGE', 1).priority, 'MEDIUM');
    assert.equal(score('LOW_VOLTAGE', 5).priority, 'HIGH');
  });

  it('raises the score the longer an incident waits, up to a limit', () => {
    assert.ok(score('LOW_VOLTAGE', 1, 120).score > score('LOW_VOLTAGE', 1, 0).score);
    assert.equal(score('LOW_VOLTAGE', 1, 600).score, score('LOW_VOLTAGE', 1, 6000).score);
  });

  it('caps the number of extra customers and ignores negative waiting', () => {
    assert.equal(score('POWER_OUTAGE', 11).score, score('POWER_OUTAGE', 500).score);
    assert.equal(score('POWER_OUTAGE', 1, -50).score, score('POWER_OUTAGE', 1, 0).score);
  });

  it('treats an unknown category like Other', () => {
    assert.equal(score('SOMETHING_NEW').score, score('OTHER').score);
  });
});

describe('higherPriority', () => {
  it('keeps the higher of two priorities, so a coordinator-set value is never lowered', () => {
    assert.equal(higherPriority('CRITICAL', 'HIGH'), 'CRITICAL');
    assert.equal(higherPriority('LOW', 'HIGH'), 'HIGH');
    assert.equal(higherPriority('MEDIUM', 'MEDIUM'), 'MEDIUM');
  });
});
