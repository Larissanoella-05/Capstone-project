import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { affectedText, dispatchBlock, needsReview, reviewLabel } from './review.js';

const fault = (extra = {}) => ({
  status: 'REPORTED',
  verification: 'UNVERIFIED',
  flags: [],
  suggestedIncident: null,
  ...extra,
});

describe('dispatchBlock', () => {
  it('allows an unflagged report', () => {
    assert.equal(dispatchBlock(fault()), null);
  });

  it('holds a flagged report until it is verified', () => {
    assert.match(dispatchBlock(fault({ flags: ['NO_POINT'] })), /Verify it/);
    assert.equal(dispatchBlock(fault({ flags: ['NO_POINT'], verification: 'VERIFIED' })), null);
  });

  it('blocks a rejected report and one that needs information', () => {
    assert.match(dispatchBlock(fault({ verification: 'REJECTED' })), /rejected/);
    assert.match(dispatchBlock(fault({ verification: 'NEEDS_INFO' })), /More information/);
  });
});

describe('needsReview and reviewLabel', () => {
  it('has nothing to review on an ordinary report', () => {
    assert.equal(needsReview(fault()), false);
    assert.equal(reviewLabel(fault()), null);
  });

  it('asks for verification of a flagged report', () => {
    const flagged = fault({ flags: ['OUTSIDE_AREA'] });
    assert.equal(needsReview(flagged), true);
    assert.equal(reviewLabel(flagged), 'Verify');
  });

  it('asks for a grouping decision when an incident is suggested', () => {
    const suggested = fault({ suggestedIncident: { id: 4 } });
    assert.equal(needsReview(suggested), true);
    assert.equal(reviewLabel(suggested), 'Check grouping');
  });

  it('shows "Info needed" once more information was requested', () => {
    assert.equal(reviewLabel(fault({ verification: 'NEEDS_INFO' })), 'Info needed');
  });

  it('stops asking once the report is assigned', () => {
    const assigned = fault({ status: 'ASSIGNED', flags: ['NO_POINT'] });
    assert.equal(needsReview(assigned), false);
    assert.equal(reviewLabel(assigned), null);
  });
});

describe('affectedText', () => {
  it('uses the singular for one customer', () => {
    assert.equal(affectedText(1), '1 customer affected');
    assert.equal(affectedText(4), '4 customers affected');
  });
});
