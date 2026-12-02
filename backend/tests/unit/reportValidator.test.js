import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  assessReport,
  dispatchBlock,
  FLAG,
  inServiceArea,
} from '../../src/domain/ReportValidator.js';

const ndera = { latitude: -1.9532, longitude: 30.1668 };
const guest = (overrides = {}) => ({
  category: 'POWER_OUTAGE',
  description: 'No power since 6 pm',
  isGuest: true,
  point: ndera,
  accuracyM: 20,
  openReportsFromSamePhone: 0,
  ...overrides,
});

describe('assessReport', () => {
  it('raises no flag for an ordinary report', () => {
    assert.deepEqual(assessReport(guest()), []);
  });

  it('flags a guest who gave only a written place', () => {
    assert.deepEqual(assessReport(guest({ point: null })), [FLAG.NO_POINT]);
  });

  it('flags an imprecise phone location for a guest only', () => {
    assert.deepEqual(assessReport(guest({ accuracyM: 900 })), [FLAG.LOW_ACCURACY]);
    assert.deepEqual(assessReport(guest({ accuracyM: 900, isGuest: false })), []);
  });

  it('flags a point outside the service area', () => {
    const kampala = { latitude: 0.3476, longitude: 32.5825 };
    assert.deepEqual(assessReport(guest({ point: kampala })), [FLAG.OUTSIDE_AREA]);
  });

  it('flags the same phone with open reports already', () => {
    assert.deepEqual(assessReport(guest({ openReportsFromSamePhone: 2 })), [FLAG.REPEAT_REPORTER]);
    assert.deepEqual(assessReport(guest({ openReportsFromSamePhone: 1 })), []);
  });

  it('flags category Other with no description, including a blank one', () => {
    assert.deepEqual(assessReport(guest({ category: 'OTHER', description: '  ' })), [
      FLAG.NO_DETAIL,
    ]);
    assert.deepEqual(assessReport(guest({ category: 'OTHER', description: 'Sparks' })), []);
  });

  it('reports every reason at once', () => {
    const flags = assessReport(
      guest({ category: 'OTHER', description: null, point: null, openReportsFromSamePhone: 3 })
    );
    assert.deepEqual(flags, [FLAG.NO_POINT, FLAG.REPEAT_REPORTER, FLAG.NO_DETAIL]);
  });
});

describe('inServiceArea', () => {
  it('accepts Ndera and rejects a point far away', () => {
    assert.equal(inServiceArea(ndera), true);
    assert.equal(inServiceArea({ latitude: -1.5, longitude: 29.6 }), false);
  });
});

describe('dispatchBlock', () => {
  it('lets an unflagged report be dispatched without any human step', () => {
    assert.equal(dispatchBlock({ verification: 'UNVERIFIED', flags: [] }), null);
  });

  it('holds a flagged report until a coordinator verifies it', () => {
    assert.match(dispatchBlock({ verification: 'UNVERIFIED', flags: [FLAG.NO_POINT] }), /flagged/);
    assert.equal(dispatchBlock({ verification: 'VERIFIED', flags: [FLAG.NO_POINT] }), null);
  });

  it('never dispatches a rejected report, and holds one that needs information', () => {
    assert.match(dispatchBlock({ verification: 'REJECTED', flags: [] }), /rejected/);
    assert.match(dispatchBlock({ verification: 'NEEDS_INFO', flags: [] }), /more information/);
  });
});
