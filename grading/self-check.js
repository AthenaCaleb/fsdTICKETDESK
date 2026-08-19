#!/usr/bin/env node
/**
 * Entry point for `npm run self-check` (run from the repo ROOT - see
 * README.md). Orchestrates:
 *   1. Detect whether the backend/frontend are already running (a student
 *      typically has `npm run dev` open in another terminal) - use them as-is
 *      if so, only starting a temporary instance of whichever one isn't
 *      already up, and only ever stopping instances THIS script started.
 *   2. Run the 16 backend checks and 14 frontend checks, fully independently
 *      of each other's success/failure.
 *   3. Print a local pass/fail/not-tested summary immediately.
 *   4. Report the same results to the Progress Tracker's POST /api/verify,
 *      retrying a few times before telling the student to re-run once it's
 *      reachable - a run's results are never silently dropped.
 */
import net from 'net';
import path from 'path';
import { spawn } from 'child_process';
import { fileURLToPath } from 'url';
import axios from 'axios';
import * as config from './config.js';
import runBackendChecks from './checks/backendChecks.js';
import runFrontendChecks from './checks/frontendChecks.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

const REPO_ROOT = path.join(__dirname, '..');
const BACKEND_DIR = path.join(REPO_ROOT, 'backend');
const FRONTEND_DIR = path.join(REPO_ROOT, 'frontend');

const BACKEND_ITEM_COUNT = 16;
const FRONTEND_ITEM_COUNT = 14;

const ownedProcesses = [];

// Deliberately 'localhost', not a hardcoded '127.0.0.1': Vite's dev server
// binds to whatever address 'localhost' resolves to on the host machine,
// which is IPv6 (::1)-only on plenty of real student laptops (notably
// macOS, and increasingly Linux with systemd-resolved). A hardcoded IPv4
// address then never sees the frontend as up, permanently timing out all
// 14 frontend items for anyone in that situation. Node's own resolver
// picks the same address family here that Vite bound to, so this always
// matches regardless of which family the OS prefers.
function isPortOpen(port, host = 'localhost', timeoutMs = 800) {
  return new Promise((resolve) => {
    const socket = new net.Socket();
    const finish = (result) => {
      socket.destroy();
      resolve(result);
    };
    socket.setTimeout(timeoutMs);
    socket.once('connect', () => finish(true));
    socket.once('timeout', () => finish(false));
    socket.once('error', () => finish(false));
    socket.connect(port, host);
  });
}

async function waitUntil(checkFn, { timeoutMs = 30000, intervalMs = 500 } = {}) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    // eslint-disable-next-line no-await-in-loop
    if (await checkFn()) return true;
    // eslint-disable-next-line no-await-in-loop
    await new Promise((resolve) => setTimeout(resolve, intervalMs));
  }
  return false;
}

function npmCmd() {
  return process.platform === 'win32' ? 'npm.cmd' : 'npm';
}

function spawnDevServer(cwd) {
  const child = spawn(npmCmd(), ['run', 'dev'], {
    cwd,
    env: { ...process.env, NODE_ENV: process.env.NODE_ENV || 'development' },
    stdio: ['ignore', 'pipe', 'pipe'],
    // Detached so we can kill the whole process group later (npm run dev
    // spawns nodemon/vite as a child of npm itself; killing just the npm
    // process can leave that child running behind).
    detached: process.platform !== 'win32',
  });

  const outputTail = [];
  const capture = (chunk) => {
    outputTail.push(chunk.toString());
    if (outputTail.length > 200) outputTail.shift();
  };
  child.stdout.on('data', capture);
  child.stderr.on('data', capture);

  const handle = { child, getOutputTail: () => outputTail.join('') };
  ownedProcesses.push(handle);
  return handle;
}

function killOwnedProcess(handle) {
  const idx = ownedProcesses.indexOf(handle);
  if (idx !== -1) ownedProcesses.splice(idx, 1);
  try {
    if (process.platform === 'win32') {
      handle.child.kill('SIGTERM');
    } else {
      process.kill(-handle.child.pid, 'SIGTERM');
    }
  } catch {
    try {
      handle.child.kill('SIGTERM');
    } catch {
      // already gone
    }
  }
}

function killAllOwnedProcesses() {
  [...ownedProcesses].forEach(killOwnedProcess);
}

async function ensureServerReady({ label, port, cwd }) {
  const alreadyRunning = await isPortOpen(port);
  if (alreadyRunning) {
    console.log(`${label}: already running on port ${port} - using it.`);
    return { ready: true, owned: null };
  }

  console.log(`${label}: nothing listening on port ${port} yet - starting a temporary instance...`);
  const handle = spawnDevServer(cwd);
  const ready = await waitUntil(() => isPortOpen(port));

  if (!ready) {
    console.log(`${label}: did not become ready in time. Last output:\n${handle.getOutputTail().slice(-2000)}`);
    killOwnedProcess(handle);
    return { ready: false, owned: null };
  }

  console.log(`${label}: ready.`);
  return { ready: true, owned: handle };
}

function printCategory(label, category, total, results) {
  console.log(`\n${label}:`);
  for (let i = 1; i <= total; i += 1) {
    const found = results.find((r) => r.category === category && r.itemNumber === i);
    const status = !found ? 'NOT TESTED' : found.passed ? 'PASS' : 'FAIL';
    console.log(`  ${String(i).padStart(2, '0')}. ${status}`);
  }
}

function printSummary(results) {
  console.log('\n===== Self-Check Summary =====');
  printCategory('Backend + Database', 'backend', BACKEND_ITEM_COUNT, results);
  printCategory('Frontend', 'frontend', FRONTEND_ITEM_COUNT, results);

  const totalItems = BACKEND_ITEM_COUNT + FRONTEND_ITEM_COUNT;
  const tested = results.length;
  const passed = results.filter((r) => r.passed).length;
  console.log(
    `\n${passed}/${tested} tested items passed. ` +
      `${totalItems - tested} of ${totalItems} items were not tested this run.`
  );
  console.log('===============================\n');
}

async function reportToProgressTracker(registrationNumber, results) {
  const payload = { registrationNumber, results, timestamp: new Date().toISOString() };
  const maxAttempts = 3;

  for (let attempt = 1; attempt <= maxAttempts; attempt += 1) {
    try {
      // eslint-disable-next-line no-await-in-loop
      const res = await axios.post(`${config.PROGRESS_TRACKER_URL}/api/verify`, payload, {
        headers: { 'x-grading-key': config.GRADING_KEY },
        timeout: 8000,
        validateStatus: () => true,
      });

      if (res.status === 200) {
        console.log(`Results reported to the Progress Tracker (${config.PROGRESS_TRACKER_URL}).`);
        return;
      }

      console.log(
        `Progress Tracker rejected the report (HTTP ${res.status}): ${res.data?.error || res.data?.message || 'unknown error'}`
      );
      return; // a real error response, not a connectivity issue - retrying won't help
    } catch (err) {
      if (attempt < maxAttempts) {
        console.log(`Could not reach the Progress Tracker (attempt ${attempt}/${maxAttempts}) - retrying...`);
        // eslint-disable-next-line no-await-in-loop
        await new Promise((resolve) => setTimeout(resolve, 2000));
      } else {
        console.log(
          `\nCould not reach the Progress Tracker at ${config.PROGRESS_TRACKER_URL} after ${maxAttempts} attempts.\n` +
            'Your local results above are still accurate - once the trainer\'s Progress Tracker is running, ' +
            'just run `npm run self-check` again to report them.'
        );
      }
    }
  }
}

async function main() {
  console.log('TicketDesk self-check\n');

  const registrationNumber = await config.getRegistrationNumber();
  console.log(`\nRegistration number: ${registrationNumber}`);

  const backendState = await ensureServerReady({ label: 'Backend', port: config.BACKEND_PORT, cwd: BACKEND_DIR });
  const frontendState = await ensureServerReady({ label: 'Frontend', port: config.FRONTEND_PORT, cwd: FRONTEND_DIR });

  const results = [];

  if (backendState.ready) {
    console.log('\nRunning backend checks (items 1-16)...');
    const outcome = await runBackendChecks({ backendDir: BACKEND_DIR });
    if (outcome.notTestedReason) {
      console.log(`Backend checks could not run: ${outcome.notTestedReason}`);
    }
    results.push(...outcome.results);
  } else {
    console.log('\nBackend did not start - all 16 backend items are not tested this run.');
  }

  if (frontendState.ready) {
    console.log('\nRunning frontend checks (items 1-14)...');
    const outcome = await runFrontendChecks({ frontendDir: FRONTEND_DIR, backendReady: backendState.ready });
    results.push(...outcome.results);
  } else {
    console.log('\nFrontend did not start - all 14 frontend items are not tested this run.');
  }

  printSummary(results);
  await reportToProgressTracker(registrationNumber, results);

  if (backendState.owned) killOwnedProcess(backendState.owned);
  if (frontendState.owned) killOwnedProcess(frontendState.owned);
}

process.on('SIGINT', () => {
  killAllOwnedProcesses();
  process.exit(130);
});

main()
  .catch((err) => {
    console.error('\nself-check crashed unexpectedly:', err);
    process.exitCode = 1;
  })
  .finally(killAllOwnedProcesses);
