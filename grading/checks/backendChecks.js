/**
 * Items 1-16 (Backend + Database) from TicketDesk_Student_TODO_Worksheet.md.
 *
 * Technique, per the build spec: real HTTP calls (axios) against the
 * running backend using genuine login tokens for each seeded role (never
 * a hand-signed JWT - if auth itself is broken, every check should fail
 * honestly, not be worked around), a direct Mongoose connection for the
 * index check, a Socket.io client for the chat bridge check, and a
 * child-process `npm test` run for the "new unit test exists" check.
 *
 * Design note on cross-item independence: most items are isolated from
 * each other's completion state by construction (e.g. driving workflow
 * transitions with the Admin token, whose own permission branch is never a
 * TODO, so item 3's graph check doesn't accidentally depend on item 1's
 * Agent-branch fix). A few items are *inherently* layered the same way the
 * real app is layered (e.g. an Agent's role-restricted-transition rejection
 * is enforced by both the permission gate and the state-machine gate) -
 * that mirrors the real system, not a flaw in the check.
 */
import fs from 'fs';
import os from 'os';
import path from 'path';
import axios from 'axios';
import mongoose from 'mongoose';
import { spawnSync } from 'child_process';
import { io } from 'socket.io-client';
import * as config from '../config.js';
import { getAuth } from '../auth.js';
import { stripComments } from '../sourceUtils.js';

const RUN_TAG = `grading-${Date.now()}`;

class PrereqError extends Error {}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function makeClient(token) {
  return axios.create({
    baseURL: config.API_BASE_URL,
    timeout: 8000,
    // We inspect status codes ourselves throughout - a 403/404/429 is
    // often the PASSING outcome of a check, not an axios-level error.
    validateStatus: () => true,
    headers: token ? { Authorization: `Bearer ${token}` } : {},
  });
}

function requestId(suffix) {
  return `${RUN_TAG}-${suffix}-${Math.random().toString(36).slice(2, 8)}`;
}

async function createTicket(client, { title, description, categoryId, priority }) {
  return client.post(
    '/tickets',
    { title, description, category: categoryId, ...(priority ? { priority } : {}) },
    { headers: { 'x-request-id': requestId('create') } }
  );
}

function readBackendMongoUri(backendDir) {
  try {
    const envPath = path.join(backendDir, '.env');
    const raw = fs.readFileSync(envPath, 'utf8');
    const match = raw.match(/^MONGO_URI=(.+)$/m);
    return match ? match[1].trim() : null;
  } catch {
    return null;
  }
}

async function setup() {
  const [adminAuth, agentAuth, requesterAuth] = await Promise.all([
    getAuth('Admin'),
    getAuth('Agent'),
    getAuth('Requester'),
  ]);

  if (!adminAuth || !agentAuth || !requesterAuth) {
    throw new PrereqError(
      'Could not log in as the seeded Admin/Agent/Requester accounts ' +
        '(admin@ticketdesk.local / agent@ticketdesk.local / requester@ticketdesk.local). ' +
        'Run `cd backend && npm run seed` against the database your backend is using, then re-run `npm run self-check`.'
    );
  }

  const admin = makeClient(adminAuth.accessToken);
  const agent = makeClient(agentAuth.accessToken);
  const requester = makeClient(requesterAuth.accessToken);
  const anon = makeClient(null);

  const categoriesRes = await admin.get('/categories');
  const categories = categoriesRes.data?.data;
  if (!Array.isArray(categories) || categories.length === 0) {
    throw new PrereqError(
      'No ticket categories found. Run `cd backend && npm run seed` and re-run `npm run self-check`.'
    );
  }

  return {
    admin,
    agent,
    requester,
    anon,
    adminAuth,
    agentAuth,
    requesterAuth,
    categoryId: categories[0]._id,
    fixtureTicketIds: [],
  };
}

// --- Item checks ------------------------------------------------------

async function checkItem1(ctx) {
  const createRes = await createTicket(ctx.admin, {
    title: `${RUN_TAG} Agent Permission`,
    description: 'Fixture ticket for grading item 1 (Agent permission branch).',
    categoryId: ctx.categoryId,
  });
  if (createRes.status !== 201) return false;
  const ticketId = createRes.data.data._id;
  ctx.fixtureTicketIds.push(ticketId);

  const assignRes = await ctx.admin.post(`/tickets/${ticketId}/assign`, { agentId: ctx.agentAuth.user.id });
  if (assignRes.status !== 200) return false;

  // Negative control: a Requester who neither owns nor is assigned to this
  // ticket is always forbidden here, regardless of whether the Agent
  // branch has been fixed - isolates the signal to the Agent branch itself.
  const requesterRes = await ctx.requester.patch(`/tickets/${ticketId}/status`, { status: 'InProgress' });

  // Assigned -> InProgress has no role restriction and is wired into
  // TRANSITIONS from the start, so a 200 here can only be explained by the
  // Agent branch of canChangeStatus() having been implemented (item 3's
  // workflow-graph work is not in play for this specific edge).
  const agentRes = await ctx.agent.patch(`/tickets/${ticketId}/status`, { status: 'InProgress' });

  return agentRes.status === 200 && requesterRes.status === 403;
}

async function checkItem2(ctx) {
  const createRes = await createTicket(ctx.requester, {
    title: `${RUN_TAG} Requester Permission`,
    description: 'Fixture ticket for grading item 2 (Requester permission branch).',
    categoryId: ctx.categoryId,
  });
  if (createRes.status !== 201) return false;
  const ticketId = createRes.data.data._id;
  ctx.fixtureTicketIds.push(ticketId);

  const commentRes = await ctx.requester.post(
    `/tickets/${ticketId}/comments`,
    { message: 'Grading comment for item 2' },
    { headers: { 'x-request-id': requestId('comment') } }
  );
  // Stable negative control: deleting a ticket is Admin-only, unconditionally.
  const deleteRes = await ctx.requester.delete(`/tickets/${ticketId}`);

  return commentRes.status === 201 && deleteRes.status === 403;
}

async function checkItem3(ctx) {
  const chainTicket = await createTicket(ctx.admin, {
    title: `${RUN_TAG} Workflow Chain`,
    description: 'Fixture ticket for grading item 3 (remaining workflow transitions).',
    categoryId: ctx.categoryId,
  });
  if (chainTicket.status !== 201) return false;
  const ticketId = chainTicket.data.data._id;
  ctx.fixtureTicketIds.push(ticketId);

  if ((await ctx.admin.post(`/tickets/${ticketId}/assign`, { agentId: ctx.agentAuth.user.id })).status !== 200) {
    return false;
  }

  // Driven entirely by Admin: Admin's own permission branch is not a TODO,
  // so this isolates the state-machine graph (TRANSITIONS +
  // ROLE_RESTRICTED_TRANSITIONS) from item 1's Agent-branch fix.
  const chain = ['InProgress', 'Resolved', 'Closed', 'Reopened', 'Assigned'];
  for (const status of chain) {
    // eslint-disable-next-line no-await-in-loop
    const res = await ctx.admin.patch(`/tickets/${ticketId}/status`, { status });
    if (res.status !== 200) return false;
  }

  // Role guard that holds regardless of item 1's completion: a Requester
  // can never move InProgress -> Resolved (their canChangeStatus branch is
  // unconditionally false outside the Closed -> Reopened carve-out).
  const guardTicket = await createTicket(ctx.admin, {
    title: `${RUN_TAG} Workflow RoleGuard`,
    description: 'Fixture ticket for grading item 3 role guards.',
    categoryId: ctx.categoryId,
  });
  if (guardTicket.status !== 201) return false;
  const guardTicketId = guardTicket.data.data._id;
  ctx.fixtureTicketIds.push(guardTicketId);

  await ctx.admin.post(`/tickets/${guardTicketId}/assign`, { agentId: ctx.agentAuth.user.id });
  await ctx.admin.patch(`/tickets/${guardTicketId}/status`, { status: 'InProgress' });
  const requesterForbidden = await ctx.requester.patch(`/tickets/${guardTicketId}/status`, { status: 'Resolved' });

  return requesterForbidden.status === 403;
}

async function checkItem4(ctx) {
  const categoriesRes = await ctx.admin.get('/categories');
  const envelopeOk = categoriesRes.status === 200 && categoriesRes.data?.success === true;

  const madeUpButValidId = '000000000000000000000000';
  let notifRes;
  try {
    notifRes = await ctx.admin.patch(`/notifications/${madeUpButValidId}/read`, {}, { timeout: 4000 });
  } catch {
    notifRes = { status: 0, data: null }; // timed out -> the old "hangs forever" bug
  }
  const notFoundOk = notifRes.status === 404 && notifRes.data?.success === false;

  return envelopeOk && notFoundOk;
}

async function checkItem5(ctx) {
  const res = await createTicket(ctx.requester, {
    title: 'ab',
    description: 'This description is long enough to pass on its own.',
    categoryId: ctx.categoryId,
  });
  return res.status === 400;
}

async function checkItem6(ctx) {
  const attempts = 30;
  const responses = await Promise.all(
    Array.from({ length: attempts }, (_, i) =>
      createTicket(ctx.requester, {
        title: `${RUN_TAG} RateLimit ${i}`,
        description: 'Fixture ticket for grading item 6 (rate limiting on ticket creation).',
        categoryId: ctx.categoryId,
      })
    )
  );
  responses.forEach((res) => {
    if (res.status === 201) ctx.fixtureTicketIds.push(res.data.data._id);
  });
  return responses.some((res) => res.status === 429);
}

async function checkItem7(ctx) {
  const createRes = await createTicket(ctx.requester, {
    title: `${RUN_TAG} Chat Bridge`,
    description: 'Fixture ticket for grading item 7 (chat -> notification bridge).',
    categoryId: ctx.categoryId,
  });
  if (createRes.status !== 201) return false;
  const ticketId = createRes.data.data._id;
  ctx.fixtureTicketIds.push(ticketId);

  if ((await ctx.admin.post(`/tickets/${ticketId}/assign`, { agentId: ctx.agentAuth.user.id })).status !== 200) {
    return false;
  }

  const markTimestamp = new Date().toISOString();

  // The Agent connects a real socket and sends the message; the Requester
  // (the ticket's creator, and the notification's expected recipient)
  // deliberately never connects one at all in this check, so they are
  // "offline" for the room by construction - exactly the case the bridge
  // is supposed to cover.
  const socket = io(config.BACKEND_URL, {
    auth: { token: ctx.agentAuth.accessToken },
    reconnection: false,
    timeout: 5000,
    transports: ['websocket'],
  });

  const sendOk = await new Promise((resolve) => {
    const timer = setTimeout(() => resolve(false), 5000);
    socket.on('connect', () => {
      socket.emit('chat:send', { ticketId, message: 'Grading bridge message' }, (ack) => {
        clearTimeout(timer);
        resolve(Boolean(ack?.ok));
      });
    });
    socket.on('connect_error', () => {
      clearTimeout(timer);
      resolve(false);
    });
  });
  socket.disconnect();

  if (!sendOk) return false;

  await sleep(500); // give the server a beat to persist the Notification row

  const notifRes = await ctx.requester.get('/notifications', { params: { limit: 50 } });
  const items = notifRes.data?.data?.items || [];
  return items.some(
    (n) =>
      n.type === 'new_chat_message' &&
      (n.ticket?._id === ticketId || n.ticket === ticketId) &&
      new Date(n.createdAt).getTime() >= new Date(markTimestamp).getTime()
  );
}

async function checkItem8(ctx) {
  const res = await ctx.anon.get('/health');
  const data = res.data?.data;
  return Boolean(
    res.status === 200 &&
      data &&
      typeof data.uptimeSeconds === 'number' &&
      data.database === 'connected' &&
      !Number.isNaN(Date.parse(data.timestamp))
  );
}

// The count of test cases already shipped in this branch's
// tests/unit/ticketStateMachine.test.js (12 legal-transition cases + 11
// illegal-transition cases + 5 role-restricted cases + 2 misc cases = 30),
// before the student adds the missing Open -> Reopened illegal-transition
// case the TODO comment asks for. A strictly-greater count is the signal
// that a genuinely new test was added, not that the suite merely still runs.
const BASELINE_TEST_COUNT = 30;

async function checkItem9(backendDir) {
  const outFile = path.join(os.tmpdir(), `ticketdesk-grading-jest-${Date.now()}.json`);
  spawnSync(process.platform === 'win32' ? 'npm.cmd' : 'npm', ['test', '--', '--testPathPattern=ticketStateMachine', '--json', `--outputFile=${outFile}`], {
    cwd: backendDir,
    encoding: 'utf8',
    timeout: 60000,
  });

  try {
    const report = JSON.parse(fs.readFileSync(outFile, 'utf8'));
    fs.unlinkSync(outFile);
    return (report.numTotalTests || 0) > BASELINE_TEST_COUNT;
  } catch {
    return false;
  }
}

async function checkItem10(ctx) {
  const createRes = await createTicket(ctx.admin, {
    title: `${RUN_TAG} Header Check`,
    description: 'Fixture ticket for grading item 10 (custom header check on comments).',
    categoryId: ctx.categoryId,
  });
  if (createRes.status !== 201) return false;
  const ticketId = createRes.data.data._id;
  ctx.fixtureTicketIds.push(ticketId);

  const noHeaderRes = await ctx.admin.post(`/tickets/${ticketId}/comments`, { message: 'no header' });
  const withHeaderRes = await ctx.admin.post(
    `/tickets/${ticketId}/comments`,
    { message: 'with header' },
    { headers: { 'x-request-id': requestId('header') } }
  );

  return noHeaderRes.status === 400 && withHeaderRes.status === 201;
}

async function checkItem11(ctx) {
  const createRes = await createTicket(ctx.admin, {
    title: `${RUN_TAG} Populate Check`,
    description: 'Fixture ticket for grading item 11 (.populate() on comments).',
    categoryId: ctx.categoryId,
  });
  if (createRes.status !== 201) return false;
  const ticketId = createRes.data.data._id;
  ctx.fixtureTicketIds.push(ticketId);

  await ctx.admin.post(
    `/tickets/${ticketId}/comments`,
    { message: 'populate check' },
    { headers: { 'x-request-id': requestId('populate') } }
  );

  const listRes = await ctx.admin.get(`/tickets/${ticketId}/comments`);
  const first = (listRes.data?.data || [])[0];
  return Boolean(first) && typeof first.author === 'object' && first.author !== null && typeof first.author.name === 'string';
}

async function checkItem12(backendDir) {
  // A live getIndexes() check alone is not reliable here: the worksheet's
  // own "Before You Start" step has students run the finished `main`
  // branch first, against the SAME database name as student-start - so
  // the compound index this item asks the student to add may already
  // exist in their database from that demo run, before they've written a
  // line of code. Requiring the model source to declare it too closes
  // that false-positive.
  const modelSrc = stripComments(fs.readFileSync(path.join(backendDir, 'src/models/Ticket.js'), 'utf8'));
  const declaredIndexBodies = [...modelSrc.matchAll(/ticketSchema\.index\(\s*\{([^}]*)\}/g)].map((m) => m[1]);
  const declaresCompoundIndex = declaredIndexBodies.some((body) => /status\s*:/.test(body) && /assignedTo\s*:/.test(body));
  if (!declaresCompoundIndex) return false;

  const mongoUri = process.env.GRADING_MONGO_URI || readBackendMongoUri(backendDir) || 'mongodb://localhost:27017/ticketdesk';
  const conn = await mongoose.createConnection(mongoUri).asPromise();
  try {
    const indexes = await conn.db.collection('tickets').indexes();
    return indexes.some((idx) => 'status' in idx.key && 'assignedTo' in idx.key && Object.keys(idx.key).length >= 2);
  } finally {
    await conn.close();
  }
}

async function checkItem13(ctx) {
  const res1 = await createTicket(ctx.admin, {
    title: `${RUN_TAG} Dashboard Priority`,
    description: 'Fixture ticket for grading item 13 (dashboard aggregation).',
    categoryId: ctx.categoryId,
    priority: 'High',
  });
  if (res1.status === 201) ctx.fixtureTicketIds.push(res1.data.data._id);

  const res = await ctx.admin.get('/dashboard/summary');
  const byPriority = res.data?.data?.byPriority;
  return Boolean(
    res.status === 200 &&
      byPriority &&
      typeof byPriority === 'object' &&
      Object.keys(byPriority).length > 0 &&
      Object.values(byPriority).every((v) => typeof v === 'number')
  );
}

async function checkItem14(ctx) {
  const keyword = `zzgrading${Date.now()}zz`;
  const matchRes = await createTicket(ctx.admin, {
    title: `${RUN_TAG} Search Match`,
    description: `This ticket mentions ${keyword} for grading item 14.`,
    categoryId: ctx.categoryId,
  });
  const otherRes = await createTicket(ctx.admin, {
    title: `${RUN_TAG} Search NonMatch`,
    description: 'This ticket has nothing special in it.',
    categoryId: ctx.categoryId,
  });
  if (matchRes.status !== 201 || otherRes.status !== 201) return false;
  ctx.fixtureTicketIds.push(matchRes.data.data._id, otherRes.data.data._id);

  const searchRes = await ctx.admin.get('/tickets', { params: { search: keyword, limit: 100 } });
  const items = searchRes.data?.data?.items || [];
  if (items.length === 0) return false;

  const allMatch = items.every((t) => `${t.title} ${t.description}`.toLowerCase().includes(keyword.toLowerCase()));
  const excludesOther = !items.some((t) => t._id === otherRes.data.data._id);
  return allMatch && excludesOther;
}

async function checkItem15(ctx) {
  const tag = `${RUN_TAG}-sort-${Date.now()}`;
  // Deliberately NOT created in priority order, so a broken sort (which
  // falls back to newest-first) can't accidentally produce the expected
  // order by coincidence.
  const plan = [
    { key: 'low', priority: 'Low' },
    { key: 'high', priority: 'High' },
    { key: 'medium', priority: 'Medium' },
  ];

  const ids = {};
  for (const { key, priority } of plan) {
    // eslint-disable-next-line no-await-in-loop
    const res = await createTicket(ctx.admin, {
      title: `${tag}-${key}`,
      description: `Fixture ticket for grading item 15 (sort), priority ${priority}.`,
      categoryId: ctx.categoryId,
      priority,
    });
    if (res.status !== 201) return false;
    ids[key] = res.data.data._id;
    ctx.fixtureTicketIds.push(res.data.data._id);
  }

  const res = await ctx.admin.get('/tickets', { params: { sort: '-priority', limit: 200 } });
  const resultIds = (res.data?.data?.items || []).map((t) => t._id);
  const pos = { high: resultIds.indexOf(ids.high), medium: resultIds.indexOf(ids.medium), low: resultIds.indexOf(ids.low) };

  if (pos.high === -1 || pos.medium === -1 || pos.low === -1) return false;
  return pos.high < pos.medium && pos.medium < pos.low;
}

async function checkItem16(ctx) {
  const tag = `${RUN_TAG}-page-${Date.now()}`;
  for (let i = 0; i < 12; i += 1) {
    // eslint-disable-next-line no-await-in-loop
    const res = await createTicket(ctx.admin, {
      title: `${tag}-${i}`,
      description: 'Fixture ticket for grading item 16 (pagination).',
      categoryId: ctx.categoryId,
    });
    if (res.status !== 201) return false;
    ctx.fixtureTicketIds.push(res.data.data._id);
  }

  // Pure default sort (no `sort` param) so this check never depends on
  // item 15's completion - our 12 tickets are simply the newest 12 in the
  // whole database at this moment.
  const page1Res = await ctx.admin.get('/tickets', { params: { page: 1, limit: 5 } });
  const page2Res = await ctx.admin.get('/tickets', { params: { page: 2, limit: 5 } });
  const page1Ids = (page1Res.data?.data?.items || []).map((t) => t._id);
  const page2Ids = (page2Res.data?.data?.items || []).map((t) => t._id);

  if (page1Ids.length === 0 || page2Ids.length === 0) return false;
  return page1Ids.every((id) => !page2Ids.includes(id));
}

async function safe(fn) {
  try {
    return await fn();
  } catch {
    return false;
  }
}

/**
 * Runs all 16 backend checks. Returns `{ results, notTestedReason }`:
 * `results` only contains entries for items that were actually evaluated
 * (see self-check.js for why omission, not a tri-state field, represents
 * "not tested"); `notTestedReason` is set when a prerequisite (login,
 * seeded categories) couldn't be met, in which case `results` is empty and
 * every item is left for the caller to report as not tested.
 */
export default async function runBackendChecks({ backendDir }) {
  const results = [];
  const record = (itemNumber, passed) => {
    results.push({ category: 'backend', itemNumber, passed });
    console.log(`  backend item ${String(itemNumber).padStart(2, '0')}: ${passed ? 'PASS' : 'FAIL'}`);
  };

  let ctx;
  try {
    ctx = await setup();
  } catch (err) {
    if (err instanceof PrereqError) {
      return { results: [], notTestedReason: err.message };
    }
    return { results: [], notTestedReason: `Unexpected error preparing backend checks: ${err.message}` };
  }

  try {
    record(1, await safe(() => checkItem1(ctx)));
    record(2, await safe(() => checkItem2(ctx)));
    record(3, await safe(() => checkItem3(ctx)));
    record(4, await safe(() => checkItem4(ctx)));
    record(5, await safe(() => checkItem5(ctx)));
    record(6, await safe(() => checkItem6(ctx)));
    record(7, await safe(() => checkItem7(ctx)));
    record(8, await safe(() => checkItem8(ctx)));
    record(9, await safe(() => checkItem9(backendDir)));
    record(10, await safe(() => checkItem10(ctx)));
    record(11, await safe(() => checkItem11(ctx)));
    record(12, await safe(() => checkItem12(backendDir)));
    record(13, await safe(() => checkItem13(ctx)));
    record(14, await safe(() => checkItem14(ctx)));
    record(15, await safe(() => checkItem15(ctx)));
    record(16, await safe(() => checkItem16(ctx)));
  } finally {
    // Best-effort cleanup of every fixture ticket this run created, as
    // Admin (who can always delete, independent of item completion state).
    await Promise.all(
      ctx.fixtureTicketIds.map((id) => ctx.admin.delete(`/tickets/${id}`).catch(() => {}))
    );
  }

  return { results, notTestedReason: null };
};
