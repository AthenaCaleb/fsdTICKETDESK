/**
 * Items 1-14 (Frontend) from TicketDesk_Student_TODO_Worksheet.md.
 *
 * Technique, per the build spec: Playwright (headless Chromium) driving the
 * running frontend for behavioral items, plain source-file scanning for
 * structural items (1, 5, 11 - these don't need a live app at all).
 *
 * Auth for Playwright checks is seeded directly into localStorage using a
 * REAL access/refresh token pair obtained from the real backend login
 * endpoint (never a hand-built token) - this is just a faster stand-in for
 * typing into the login form on every single check; item 13 (socket
 * lifecycle) deliberately drives the real login form instead, since that's
 * the exact code path it's testing.
 */
import fs from 'fs';
import os from 'os';
import path from 'path';
import axios from 'axios';
import { chromium } from 'playwright';
import * as config from '../config.js';
import { getAuth } from '../auth.js';
import { stripComments } from '../sourceUtils.js';

const TEST_PNG_BASE64 =
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=';

class PrereqError extends Error {}

/** Pre-seeds a real session into localStorage, faster and more reliable
 * than typing into the login form on every single Playwright check. */
async function seedAuth(page, auth) {
  await page.goto(`${config.FRONTEND_URL}/login`);
  await page.evaluate((session) => {
    localStorage.setItem('ticketdesk_access_token', session.accessToken);
    localStorage.setItem('ticketdesk_refresh_token', session.refreshToken);
    localStorage.setItem('ticketdesk_user', JSON.stringify(session.user));
  }, auth);
}

async function ensureTicketVolume(adminApi, categoryId, minCount) {
  const res = await adminApi.get('/tickets', { params: { limit: 1 } });
  const total = res.data?.data?.pagination?.total ?? 0;
  const needed = minCount - total;
  const created = [];
  for (let i = 0; i < needed; i += 1) {
    // eslint-disable-next-line no-await-in-loop
    const ticketRes = await adminApi.post(
      '/tickets',
      {
        title: `frontend-grading-volume-${Date.now()}-${i}`,
        description: 'Fixture ticket ensuring enough tickets exist for pagination/list UI checks.',
        category: categoryId,
      },
      { headers: { 'x-request-id': `frontend-grading-volume-${i}` } }
    );
    if (ticketRes.status === 201) created.push(ticketRes.data.data._id);
  }
  return created;
}

async function setup() {
  const [adminAuth, agentAuth, requesterAuth] = await Promise.all([
    getAuth('Admin'),
    getAuth('Agent'),
    getAuth('Requester'),
  ]);

  if (!adminAuth || !agentAuth || !requesterAuth) {
    throw new PrereqError(
      'Could not log in as the seeded Admin/Agent/Requester accounts. Run `cd backend && npm run seed` and re-run `npm run self-check`.'
    );
  }

  const adminApi = axios.create({
    baseURL: config.API_BASE_URL,
    timeout: 8000,
    validateStatus: () => true,
    headers: { Authorization: `Bearer ${adminAuth.accessToken}` },
  });

  const categoriesRes = await adminApi.get('/categories');
  const categories = categoriesRes.data?.data;
  if (!Array.isArray(categories) || categories.length === 0) {
    throw new PrereqError('No ticket categories found. Run `cd backend && npm run seed` and re-run `npm run self-check`.');
  }
  const categoryId = categories[0]._id;

  const fixtureTicketIds = await ensureTicketVolume(adminApi, categoryId, 15);

  const mainTicketRes = await adminApi.post(
    '/tickets',
    {
      title: 'Frontend Grading Ticket',
      description: 'Fixture ticket used by the frontend chat/attachment/layout checks.',
      category: categoryId,
    },
    { headers: { 'x-request-id': 'frontend-grading-main-ticket' } }
  );
  const mainTicketId = mainTicketRes.data.data._id;
  fixtureTicketIds.push(mainTicketId);

  return { adminAuth, agentAuth, requesterAuth, adminApi, categoryId, mainTicketId, fixtureTicketIds };
}

// --- Structural checks (no live app required) --------------------------

function checkItem1(frontendDir) {
  const ctxSrc = stripComments(fs.readFileSync(path.join(frontendDir, 'src/context/TicketContext.jsx'), 'utf8'));
  const listSrc = fs.readFileSync(path.join(frontendDir, 'src/pages/TicketList.jsx'), 'utf8');

  const usesContextInList = listSrc.includes('useTicketContext');

  const start = ctxSrc.indexOf('const fetchTickets');
  const end = ctxSrc.indexOf('const value = useMemo');
  const section = start !== -1 && end !== -1 ? ctxSrc.slice(start, end) : '';
  const hasRealImpl = /ticketService\.listTickets/.test(section) && /setTickets\(/.test(section) && /setPagination\(/.test(section);

  return usesContextInList && hasRealImpl;
}

function checkItem5(frontendDir) {
  const src = stripComments(fs.readFileSync(path.join(frontendDir, 'src/pages/TicketDetail.jsx'), 'utf8'));
  const effectStart = src.indexOf('useEffect(() => {', src.indexOf('const loadAll'));
  const effectEnd = src.indexOf('}, [loadAll]);');
  const section = effectStart !== -1 && effectEnd !== -1 ? src.slice(effectStart, effectEnd) : '';
  return /AbortController/.test(section) && /signal\.aborted/.test(src) && /\.abort\(\)/.test(section);
}

function checkItem11(frontendDir) {
  const hookSrc = stripComments(fs.readFileSync(path.join(frontendDir, 'src/hooks/useSocketSubscription.js'), 'utf8'));
  const bellSrc = fs.readFileSync(path.join(frontendDir, 'src/components/NotificationBell.jsx'), 'utf8');

  const hookImplemented = /useEffect/.test(hookSrc);
  const usedInBell = /useSocketSubscription\(/.test(bellSrc);

  return hookImplemented && usedInBell;
}

// --- Behavioral (Playwright) checks -------------------------------------

async function checkItem2(browser, ctx) {
  const page = await browser.newPage();
  try {
    await seedAuth(page, ctx.adminAuth);
    await page.goto(`${config.FRONTEND_URL}/tickets`);
    await page.waitForSelector('.filter-search', { timeout: 5000 });

    const reqPromise = page
      .waitForRequest((req) => req.url().includes('/tickets') && req.url().includes('search='), { timeout: 3000 })
      .catch(() => null);
    await page.fill('.filter-search', 'zzzfrontendgradingfilter');
    return Boolean(await reqPromise);
  } finally {
    await page.close();
  }
}

async function checkItem3(browser, ctx) {
  const page = await browser.newPage();
  try {
    await seedAuth(page, ctx.adminAuth);
    await page.goto(`${config.FRONTEND_URL}/tickets`);
    const nextBtn = page.locator('.pagination button:has-text("Next")');
    await nextBtn.waitFor({ timeout: 5000 });
    if (await nextBtn.isDisabled()) return false;

    const [req] = await Promise.all([
      page.waitForRequest((r) => r.url().includes('page=2'), { timeout: 3000 }).catch(() => null),
      nextBtn.click(),
    ]);
    return Boolean(req);
  } finally {
    await page.close();
  }
}

async function checkItem4(browser, ctx) {
  const page = await browser.newPage();
  try {
    await seedAuth(page, ctx.adminAuth);
    const [req] = await Promise.all([
      page
        .waitForRequest((r) => r.method() === 'GET' && /\/api\/tickets(\?|$)/.test(r.url()), { timeout: 5000 })
        .catch(() => null),
      page.goto(`${config.FRONTEND_URL}/tickets`),
    ]);
    return Boolean(req);
  } finally {
    await page.close();
  }
}

async function checkItem6(browser, ctx) {
  const page = await browser.newPage();
  try {
    await seedAuth(page, ctx.adminAuth);
    await page.goto(`${config.FRONTEND_URL}/tickets`);
    const bellButton = page.locator('.bell-button');
    await bellButton.waitFor({ timeout: 5000 });

    await bellButton.click();
    const openedVisible = await page.locator('.bell-dropdown').isVisible().catch(() => false);

    await page.locator('h1').first().click({ timeout: 3000 }).catch(() => page.mouse.click(5, 5));
    await page.waitForTimeout(200);
    const closedVisible = await page.locator('.bell-dropdown').isVisible().catch(() => false);

    return openedVisible && !closedVisible;
  } finally {
    await page.close();
  }
}

async function checkItem7(browser, ctx) {
  const page = await browser.newPage();
  try {
    await seedAuth(page, ctx.adminAuth);
    await page.goto(`${config.FRONTEND_URL}/tickets/${ctx.mainTicketId}`);
    const input = page.locator('.chat-input-row input[type="text"]');
    await input.waitFor({ timeout: 8000 });

    const message = `frontend-grading-chat-${Date.now()}`;
    await input.fill(message);
    await page.locator('.chat-input-row button[type="submit"]').click();
    await page.waitForSelector(`.chat-message:has-text("${message}")`, { timeout: 5000 }).catch(() => null);

    const appeared = await page.locator(`.chat-message:has-text("${message}")`).count();
    const clearedAfter = await input.inputValue();
    return appeared > 0 && clearedAfter === '';
  } finally {
    await page.close();
  }
}

async function checkItem8(browser, ctx) {
  const tmpFile = path.join(os.tmpdir(), `ticketdesk-grading-upload-${Date.now()}.png`);
  fs.writeFileSync(tmpFile, Buffer.from(TEST_PNG_BASE64, 'base64'));
  const page = await browser.newPage();
  try {
    await seedAuth(page, ctx.adminAuth);
    await page.goto(`${config.FRONTEND_URL}/tickets/${ctx.mainTicketId}`);
    const fileInput = page.locator('.attachment-uploader input[type="file"]');
    await fileInput.waitFor({ timeout: 8000 });

    const [uploadReq] = await Promise.all([
      page.waitForRequest((r) => r.method() === 'POST' && r.url().includes('/attachments'), { timeout: 5000 }).catch(() => null),
      fileInput.setInputFiles(tmpFile),
    ]);

    await page.waitForSelector('.attachment-list a', { timeout: 5000 }).catch(() => null);
    const hasAttachment = await page.locator('.attachment-list a').count();

    return Boolean(uploadReq) && hasAttachment > 0;
  } finally {
    await page.close();
    fs.unlinkSync(tmpFile);
  }
}

async function checkItem9(browser, ctx) {
  const page = await browser.newPage();
  try {
    await seedAuth(page, ctx.adminAuth);
    await page.goto(`${config.FRONTEND_URL}/tickets/${ctx.mainTicketId}`);
    const sidebarOnDetail = await page.locator('.sidebar-nav').count();

    await page.goto(`${config.FRONTEND_URL}/dashboard`);
    const sidebarOnDashboard = await page.locator('.sidebar-nav').count();

    return sidebarOnDetail > 0 && sidebarOnDashboard > 0;
  } finally {
    await page.close();
  }
}

async function checkItem10(browser, ctx) {
  const page = await browser.newPage();
  try {
    await seedAuth(page, ctx.adminAuth);

    let resolveDelay;
    const delayGate = new Promise((resolve) => {
      resolveDelay = resolve;
    });
    await page.route('**/dashboard/summary*', async (route) => {
      await delayGate;
      route.continue();
    });

    await page.goto(`${config.FRONTEND_URL}/dashboard`);
    await page.waitForTimeout(300);
    const midLoad = await page.evaluate(() => ({
      text: document.body.innerText || '',
      html: document.body.innerHTML || '',
    }));
    resolveDelay();
    await page.waitForTimeout(200);

    return /loading/i.test(midLoad.text) || /skeleton|spinner/i.test(midLoad.html);
  } finally {
    await page.close();
  }
}

async function checkItem12(browser, ctx) {
  const page = await browser.newPage();
  try {
    await seedAuth(page, ctx.requesterAuth);
    await page.goto(`${config.FRONTEND_URL}/tickets`);
    await page.locator('button:has-text("+ New Ticket")').click();

    await page.waitForSelector('.modal-panel select', { timeout: 5000 }); // categories loaded
    await page.locator('.modal-panel input').first().fill('ab'); // 2-char title, deliberately too short
    await page.locator('.modal-panel textarea').fill('This description is long enough on its own.');

    const [req] = await Promise.all([
      page.waitForRequest((r) => r.method() === 'POST' && r.url().endsWith('/tickets'), { timeout: 2500 }).catch(() => null),
      page.locator('.modal-panel button[type="submit"]').click(),
    ]);

    return !req; // the request must NOT have been sent for an invalid title
  } finally {
    await page.close();
  }
}

async function checkItem13(browser) {
  const page = await browser.newPage();
  try {
    await page.goto(`${config.FRONTEND_URL}/login`);
    const wsPromise = page.waitForEvent('websocket', { timeout: 8000 }).catch(() => null);

    await page.fill('input[type="email"]', config.SEEDED_USERS.Requester.email);
    await page.fill('input[type="password"]', config.SEEDED_USERS.Requester.password);
    await page.click('button[type="submit"]');

    const ws = await wsPromise;
    if (!ws) return false;

    let closed = false;
    ws.on('close', () => {
      closed = true;
    });

    await page.waitForSelector('.topbar button:has-text("Logout")', { timeout: 8000 });
    await page.locator('.topbar button:has-text("Logout")').click();
    await page.waitForTimeout(500);

    return closed;
  } finally {
    await page.close();
  }
}

async function checkItem14(browser, ctx) {
  const page = await browser.newPage();
  try {
    await seedAuth(page, ctx.adminAuth);
    await page.goto(`${config.FRONTEND_URL}/tickets`);
    await page.waitForSelector('.filter-search', { timeout: 5000 });

    const nonsense = `nonexistent-search-term-${Date.now()}`;
    await Promise.all([
      page.waitForResponse((r) => r.url().includes('/api/tickets') && r.url().includes('search='), { timeout: 3000 }).catch(() => null),
      page.fill('.filter-search', nonsense),
    ]);
    await page.waitForTimeout(300);

    const gridChildren = await page.locator('.ticket-grid > *').count();
    const pageText = (await page.locator('.ticket-list-page').innerText()).toLowerCase();

    return gridChildren === 0 && pageText.includes('no ticket');
  } finally {
    await page.close();
  }
}

async function safe(fn) {
  try {
    return await fn();
  } catch {
    return false;
  }
}

/**
 * Playwright's own bundled Chromium (downloaded via the root package.json's
 * `postinstall`) is the default. Some classroom WiFi blocks the download
 * CDN, so if that bundled browser isn't available we fall back to the
 * student's already-installed Google Chrome instead of failing outright.
 */
async function launchBrowser() {
  try {
    return await chromium.launch();
  } catch (err) {
    console.log(`  Bundled Chromium unavailable (${err.message.split('\n')[0]}) - falling back to system Chrome...`);
    return chromium.launch({ channel: 'chrome' });
  }
}

/**
 * Runs all 14 frontend checks. Structural checks (1, 5, 11) only need the
 * source tree and always run. Behavioral checks need a reachable backend
 * (to log in and create fixture data) as well as the frontend itself - if
 * `backendReady` is false, those items are left untested rather than
 * guessed at, matching the "not tested, never guessed" rule.
 */
export default async function runFrontendChecks({ frontendDir, backendReady }) {
  const results = [];
  const record = (itemNumber, passed) => {
    results.push({ category: 'frontend', itemNumber, passed });
    console.log(`  frontend item ${String(itemNumber).padStart(2, '0')}: ${passed ? 'PASS' : 'FAIL'}`);
  };

  record(1, await safe(() => checkItem1(frontendDir)));
  record(5, await safe(() => checkItem5(frontendDir)));
  record(11, await safe(() => checkItem11(frontendDir)));

  if (!backendReady) {
    console.log('  frontend items 2,3,4,6,7,8,9,10,12,13,14: not tested (backend is not reachable)');
    return { results, notTestedReason: null };
  }

  let ctx;
  try {
    ctx = await setup();
  } catch (err) {
    console.log(`  frontend behavioral checks skipped: ${err.message}`);
    return { results, notTestedReason: null };
  }

  let browser;
  try {
    browser = await launchBrowser();
  } catch (err) {
    console.log(`  Could not launch any browser for frontend behavioral checks: ${err.message}`);
    return { results, notTestedReason: null };
  }

  try {
    record(2, await safe(() => checkItem2(browser, ctx)));
    record(3, await safe(() => checkItem3(browser, ctx)));
    record(4, await safe(() => checkItem4(browser, ctx)));
    record(6, await safe(() => checkItem6(browser, ctx)));
    record(7, await safe(() => checkItem7(browser, ctx)));
    record(8, await safe(() => checkItem8(browser, ctx)));
    record(9, await safe(() => checkItem9(browser, ctx)));
    record(10, await safe(() => checkItem10(browser, ctx)));
    record(12, await safe(() => checkItem12(browser, ctx)));
    record(13, await safe(() => checkItem13(browser, ctx)));
    record(14, await safe(() => checkItem14(browser, ctx)));
  } finally {
    await browser.close();
    await Promise.all(ctx.fixtureTicketIds.map((id) => ctx.adminApi.delete(`/tickets/${id}`).catch(() => {})));
  }

  return { results, notTestedReason: null };
};
