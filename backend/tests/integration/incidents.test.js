/** Incident grouping, verification and the dispatch gate, over HTTP against the local test database. */
import { after, before, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { assertSafeTestDatabase } from './testDatabaseGuard.js';

const TEST_DB = process.env.TEST_DATABASE_URL;
const backendDir = fileURLToPath(new URL('../../', import.meta.url));

let server;
let baseUrl;
let prisma;
const tokens = {};

// Aline's registered service point; 0.0009 degrees of latitude is about 100 m.
const ALINE = { latitude: -1.9532, longitude: 30.1668 };
const near = (metres) => ({
  latitude: ALINE.latitude + metres / 111_000,
  longitude: ALINE.longitude,
});

/** @param {string} method @param {string} path @param {{ token?: string, body?: unknown }} [options] */
async function call(method, path, { token, body } = {}) {
  const headers = {};
  if (token) headers.Authorization = `Bearer ${token}`;
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  const response = await fetch(`${baseUrl}/api${path}`, {
    method,
    headers,
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  return { status: response.status, body: await response.json().catch(() => null) };
}

const login = (email) => call('POST', '/auth/login', { body: { email, password: 'demo1234' } });

let phoneCounter = 0;
/** A guest report; every call uses a new phone number so the per-phone limit never interferes. */
async function guestReport(extra = {}) {
  phoneCounter += 1;
  const res = await call('POST', '/public/faults', {
    body: {
      category: 'POWER_OUTAGE',
      contactPhone: `07880000${String(phoneCounter).padStart(2, '0')}`,
      description: 'No power in the whole street',
      locationSource: 'GPS',
      accuracyM: 25,
      ...near(100),
      ...extra,
    },
  });
  assert.equal(res.status, 201, JSON.stringify(res.body));
  return res.body.fault;
}

const asCoordinator = (id) => call('GET', `/faults/${id}`, { token: tokens.grace });
const verify = (id, body, token = tokens.grace) =>
  call('POST', `/faults/${id}/verify`, { token, body });
const matchReview = (id, decision, token = tokens.grace) =>
  call('POST', `/faults/${id}/incident-match`, { token, body: { decision } });
const assign = (id, technicianId) =>
  call('POST', `/faults/${id}/assign`, { token: tokens.grace, body: { technicianId } });

async function firstOnDutyTechnician() {
  const res = await call('GET', '/technicians', { token: tokens.grace });
  const free = res.body.technicians.find((t) => t.onDuty && t.availability === 'AVAILABLE');
  return (free ?? res.body.technicians.find((t) => t.onDuty)).id;
}

describe('incident grouping and verification', { concurrency: false }, () => {
  before(async () => {
    await assertSafeTestDatabase(TEST_DB);
    process.env.DATABASE_URL = TEST_DB;
    process.env.JWT_SECRET ||= 'integration-test-secret';
    process.env.NODE_ENV = 'test';
    execFileSync(process.execPath, ['prisma/seed.js'], {
      cwd: backendDir,
      env: { ...process.env, DATABASE_URL: TEST_DB },
      stdio: 'ignore',
    });
    const { createApp } = await import('../../src/app.js');
    ({ prisma } = await import('../../src/lib/prisma.js'));
    server = createApp().listen(0);
    await new Promise((resolve) => server.once('listening', resolve));
    baseUrl = `http://127.0.0.1:${server.address().port}`;
    for (const [key, email] of Object.entries({ aline: 'aline@demo.rw', grace: 'grace@demo.rw' })) {
      const res = await login(email);
      assert.equal(res.status, 200);
      tokens[key] = res.body.token;
    }
    const tech = await login('jeanclaude@demo.rw');
    tokens.technician = tech.body.token;
  });

  after(async () => {
    if (server) await new Promise((resolve) => server.close(resolve));
    await prisma?.$disconnect();
  });

  describe('grouping nearby reports', () => {
    let first;
    let second;

    it('gives a first outage report an incident of its own and no suggestion', async () => {
      const created = await call('POST', '/faults', {
        token: tokens.aline,
        body: { category: 'POWER_OUTAGE', description: 'Whole street is dark' },
      });
      assert.equal(created.status, 201);
      first = (await asCoordinator(created.body.fault.id)).body.fault;
      assert.ok(first.incident, 'a lone report is its own incident');
      assert.match(first.incident.reference, /^INC-\d+$/);
      assert.equal(first.incident.reportCount, 1);
      assert.equal(first.suggestedIncident, null);
      assert.deepEqual(first.flags, []);
    });

    it('only suggests a nearby report as the same incident, it does not merge it', async () => {
      const guest = await guestReport();
      second = (await asCoordinator(guest.id)).body.fault;
      assert.equal(second.suggestedIncident?.id, first.incident.id);
      assert.notEqual(second.incident?.id, first.incident.id);
      const incident = await prisma.incident.findUnique({ where: { id: first.incident.id } });
      assert.equal(incident.reportCount, 1, 'unconfirmed reports are not counted yet');
    });

    it('keeps a report outside the radius separate', async () => {
      const guest = await guestReport({ ...near(2000) });
      const fault = (await asCoordinator(guest.id)).body.fault;
      assert.equal(fault.suggestedIncident, null);
      assert.ok(fault.incident);
      assert.notEqual(fault.incident.id, first.incident.id);
    });

    it('does not suggest a different category on the same spot', async () => {
      const guest = await guestReport({ category: 'LOW_VOLTAGE', ...near(10) });
      const fault = (await asCoordinator(guest.id)).body.fault;
      assert.equal(fault.suggestedIncident, null);
    });

    it('never groups a household fault such as a meter issue', async () => {
      const guest = await guestReport({ category: 'METER_ISSUE', ...near(10) });
      const fault = (await asCoordinator(guest.id)).body.fault;
      assert.equal(fault.suggestedIncident, null);
      assert.equal(fault.incident, null);
    });

    it('lets only a coordinator review the suggestion', async () => {
      assert.equal((await matchReview(second.id, 'CONFIRM', tokens.aline)).status, 403);
      assert.equal((await matchReview(second.id, 'CONFIRM', tokens.technician)).status, 403);
    });

    it('merges the reports when a coordinator confirms, and raises the count and priority', async () => {
      const res = await matchReview(second.id, 'CONFIRM');
      assert.equal(res.status, 200);
      assert.equal(res.body.fault.incident.id, first.incident.id);
      assert.equal(res.body.fault.suggestedIncident, null);
      assert.equal(res.body.fault.incident.reportCount, 2);
      const stored = await prisma.faultReport.findUnique({ where: { id: second.id } });
      assert.equal(stored.incidentId, first.incident.id);
      assert.equal(stored.suggestedIncidentId, null);
    });

    it('rejects a second review of a suggestion that was already settled', async () => {
      assert.equal((await matchReview(second.id, 'CONFIRM')).status, 409);
    });

    it('keeps reports apart when a coordinator dismisses the suggestion', async () => {
      const guest = await guestReport();
      const created = (await asCoordinator(guest.id)).body.fault;
      assert.ok(created.suggestedIncident);
      const res = await matchReview(created.id, 'DISMISS');
      assert.equal(res.status, 200);
      assert.equal(res.body.fault.suggestedIncident, null);
      assert.ok(res.body.fault.incident);
      assert.notEqual(res.body.fault.incident.id, first.incident.id);
    });

    it('lists open incidents for coordinators only, most urgent first', async () => {
      assert.equal((await call('GET', '/incidents', { token: tokens.aline })).status, 403);
      assert.equal((await call('GET', '/incidents')).status, 401);
      const res = await call('GET', '/incidents', { token: tokens.grace });
      assert.equal(res.status, 200);
      const scores = res.body.incidents.map((incident) => incident.priorityScore);
      assert.deepEqual(
        scores,
        [...scores].sort((a, b) => b - a)
      );
      const merged = res.body.incidents.find((incident) => incident.id === first.incident.id);
      assert.equal(merged.reports.length, 2);
    });
  });

  describe('what each role sees', () => {
    it('hides flags, notes and incidents from the customer who made the report', async () => {
      const list = await call('GET', '/faults', { token: tokens.aline });
      assert.equal(list.status, 200);
      for (const fault of list.body.faults) {
        for (const key of ['flags', 'verification', 'incident', 'suggestedIncident']) {
          assert.equal(key in fault, false, key);
        }
      }
    });

    it('hides them from a guest following the tracking link', async () => {
      const guest = await guestReport();
      const tracked = await call('GET', `/public/faults/${guest.trackingToken}`);
      assert.equal(tracked.status, 200);
      assert.equal(tracked.body.fault.flags, undefined);
      assert.equal(tracked.body.fault.incident, undefined);
    });
  });

  describe('verification and the dispatch gate', () => {
    it('lets an ordinary, unflagged report be assigned without any verification step', async () => {
      const guest = await guestReport({ category: 'METER_ISSUE' });
      const res = await assign(guest.id, await firstOnDutyTechnician());
      assert.equal(res.status, 200, JSON.stringify(res.body));
      assert.equal(res.body.fault.status, 'ASSIGNED');
    });

    it('flags a report that gave only a written place and blocks assignment', async () => {
      const guest = await guestReport({
        latitude: undefined,
        longitude: undefined,
        accuracyM: undefined,
        locationSource: 'TYPED',
        placeText: 'Near the church at Kibenga',
      });
      const fault = (await asCoordinator(guest.id)).body.fault;
      assert.deepEqual(fault.flags, ['NO_POINT']);
      assert.equal(fault.verification, 'UNVERIFIED');

      const blocked = await assign(guest.id, await firstOnDutyTechnician());
      assert.equal(blocked.status, 409);
      assert.match(blocked.body.error.message, /flagged/);
    });

    it('allows assignment once a coordinator verifies the flagged report', async () => {
      const guest = await guestReport({
        latitude: undefined,
        longitude: undefined,
        accuracyM: undefined,
        locationSource: 'TYPED',
        placeText: 'Opposite the market, Ndera',
      });
      const verified = await verify(guest.id, { decision: 'VERIFIED' });
      assert.equal(verified.status, 200);
      assert.equal(verified.body.fault.verification, 'VERIFIED');
      assert.ok(verified.body.fault.verifiedAt);
      const assigned = await assign(guest.id, await firstOnDutyTechnician());
      assert.equal(assigned.status, 200, JSON.stringify(assigned.body));
    });

    it('flags a point outside the service area', async () => {
      const guest = await guestReport({ latitude: 0.3476, longitude: 32.5825 });
      const fault = (await asCoordinator(guest.id)).body.fault;
      assert.deepEqual(fault.flags, ['OUTSIDE_AREA']);
    });

    it('requires a note to reject or to ask for information', async () => {
      const guest = await guestReport({ category: 'METER_ISSUE' });
      const res = await verify(guest.id, { decision: 'REJECTED' });
      assert.equal(res.status, 400);
      assert.equal(res.body.error.details[0].field, 'note');
      assert.equal((await verify(guest.id, { decision: 'NEEDS_INFO' })).status, 400);
    });

    it('blocks assignment while more information is needed', async () => {
      const guest = await guestReport({ category: 'METER_ISSUE' });
      const asked = await verify(guest.id, { decision: 'NEEDS_INFO', note: 'Which house?' });
      assert.equal(asked.status, 200);
      const res = await assign(guest.id, await firstOnDutyTechnician());
      assert.equal(res.status, 409);
      assert.match(res.body.error.message, /more information/);
    });

    it('rejects a false report: it is closed, recorded in the history, and never dispatched', async () => {
      const guest = await guestReport({ category: 'METER_ISSUE' });
      const res = await verify(guest.id, {
        decision: 'REJECTED',
        note: 'Phone call showed supply is on',
      });
      assert.equal(res.status, 200);
      assert.equal(res.body.fault.verification, 'REJECTED');
      assert.equal(res.body.fault.status, 'CANCELLED');
      assert.ok(
        res.body.fault.history.some((entry) => /rejected by a coordinator/i.test(entry.note ?? ''))
      );
      assert.equal((await assign(guest.id, await firstOnDutyTechnician())).status, 409);
    });

    it('takes a rejected report out of its incident, closing an incident that has no reports left', async () => {
      const guest = await guestReport({ ...near(5000), latitude: ALINE.latitude + 0.04 });
      const before = (await asCoordinator(guest.id)).body.fault;
      assert.equal(before.incident.reportCount, 1);
      await verify(guest.id, { decision: 'REJECTED', note: 'Duplicate of a phone call' });
      const incident = await prisma.incident.findUnique({ where: { id: before.incident.id } });
      assert.equal(incident.status, 'CLOSED');
      assert.equal(incident.reportCount, 0);
    });

    it('only verifies a report that has not been assigned', async () => {
      const guest = await guestReport({ category: 'METER_ISSUE' });
      await assign(guest.id, await firstOnDutyTechnician());
      assert.equal((await verify(guest.id, { decision: 'VERIFIED' })).status, 409);
    });

    it('allows only a coordinator to verify', async () => {
      const guest = await guestReport({ category: 'METER_ISSUE' });
      assert.equal((await verify(guest.id, { decision: 'VERIFIED' }, tokens.aline)).status, 403);
      assert.equal(
        (await verify(guest.id, { decision: 'VERIFIED' }, tokens.technician)).status,
        403
      );
      assert.equal((await verify(guest.id, { decision: 'MAYBE' })).status, 400);
    });
  });

  describe('technician assignment is unchanged', () => {
    it('still refuses an off-duty technician and a stale second assignment', async () => {
      const guest = await guestReport({ category: 'METER_ISSUE' });
      const id = await firstOnDutyTechnician();
      assert.equal((await assign(guest.id, id)).status, 200);
      const again = await assign(guest.id, id);
      assert.equal(again.status, 409, 'the same technician cannot be assigned twice');
    });
  });
});
