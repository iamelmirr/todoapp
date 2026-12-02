// End-to-end test of the real app (web build) in an iPhone-sized browser.
// Usage: npm run export:web && npm run test:e2e   (SHOTS=1 saves screenshots to docs/screenshots)
import { createRequire } from 'node:module';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

// Playwright is resolved like `require` so a globally installed copy works too
const { chromium } = createRequire(import.meta.url)('playwright');
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const dist = path.join(root, 'dist');
const shotsDir = path.join(root, 'docs/screenshots');
const SHOTS = process.env.SHOTS === '1';
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.ttf': 'font/ttf', '.ico': 'image/x-icon' };

const server = http.createServer((req, res) => {
  const url = decodeURIComponent(req.url.split('?')[0]);
  let file = path.join(dist, url);
  if (!file.startsWith(dist) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) file = path.join(dist, 'index.html');
  res.writeHead(200, { 'Content-Type': types[path.extname(file)] ?? 'application/octet-stream' });
  fs.createReadStream(file).pipe(res);
});
await new Promise((r) => server.listen(0, r));
const base = `http://127.0.0.1:${server.address().port}`;

let failures = 0;
const results = [];
async function step(name, fn) {
  try {
    await fn();
    results.push(`  ✓ ${name}`);
  } catch (e) {
    failures++;
    try { fs.mkdirSync(shotsDir, { recursive: true }); await globalThis.__page?.screenshot({ path: path.join(shotsDir, `fail-${failures}.png`) }); } catch {}
    results.push(`  ✗ ${name}\n      ${String(e.message ?? e).split('\n')[0]}`);
  }
}
const expect = (cond, msg) => {
  if (!cond) throw new Error(msg);
};

const browser = await chromium.launch();
async function newPage(colorScheme = 'light') {
  const ctx = await browser.newContext({
    viewport: { width: 390, height: 844 },
    deviceScaleFactor: SHOTS ? 2 : 1,
    isMobile: true,
    hasTouch: true,
    timezoneId: 'Europe/Sarajevo',
    locale: 'bs-BA',
    colorScheme,
  });
  const page = await ctx.newPage();
  // fixed "now": Wednesday 2 Dec 2026, 12:30 in Sarajevo → podne vakat
  await page.clock.install({ time: new Date('2026-12-02T12:30:00+01:00') });
  // offline from vaktija.ba so the deterministic fallback is used
  await page.route('**/api.vaktija.ba/**', (r) => r.abort());
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  return { ctx, page, errors };
}
const shot = async (page, name) => {
  if (!SHOTS) return;
  fs.mkdirSync(shotsDir, { recursive: true });
  await page.waitForTimeout(450); // let entrance animations settle
  await page.screenshot({ path: path.join(shotsDir, `${name}.png`) });
};
const id = (page, testId) => page.getByTestId(testId).first();

const { ctx, page, errors } = await newPage();
globalThis.__page = page;

await step('loads onboarding welcome', async () => {
  await page.goto(base);
  await id(page, 'welcome-start').waitFor({ timeout: 20000 });
  await shot(page, '01-welcome');
});

await step('onboarding: who → city → connect → notifications', async () => {
  await id(page, 'welcome-start').click();
  await id(page, 'who-elmo').click();
  await id(page, 'city-search').waitFor();
  await shot(page, '03-city');
  await id(page, 'city-search').fill('tuz');
  await id(page, 'city-tuzla').click();
  await id(page, 'city-search').fill('');
  await id(page, 'city-sarajevo').click();
  await id(page, 'city-next').click();
  await id(page, 'connect-next').click();
  await id(page, 'notify-finish').click();
  await id(page, 'today').waitFor({ timeout: 10000 });
});

await step('today: hero shows podne as current and ikindija next', async () => {
  const hero = await id(page, 'hero').innerText();
  expect(/Ikindija/.test(hero), `hero: ${hero}`);
  expect(/Sada: Podne/.test(hero), `hero: ${hero}`);
  expect(/približno/.test(hero), 'should flag calculated times as approximate');
  await shot(page, '04-today');
});

await step('today: future prayer (ikindija) cannot be marked', async () => {
  const disabled = await id(page, 'prayer-ikindija').getAttribute('aria-disabled');
  expect(disabled === 'true', `aria-disabled=${disabled}`);
});

await step('mark sabah on time', async () => {
  await id(page, 'prayer-sabah').click();
  await id(page, 'status-on_time').waitFor();
  await shot(page, '05-sheet');
  await id(page, 'status-on_time').click();
  await page.waitForTimeout(500);
  const label = await id(page, 'prayer-sabah').getAttribute('aria-label');
  expect(/Ti: U vaktu/.test(label), label);
  await id(page, 'toast').waitFor({ timeout: 3000 });
});

await step('mark podne on time in džemat', async () => {
  await id(page, 'prayer-podne').click();
  await id(page, 'jamaah-toggle').click();
  await id(page, 'status-on_time').click();
  await page.waitForTimeout(500);
  const label = await id(page, 'prayer-podne').getAttribute('aria-label');
  expect(/Ti: U vaktu/.test(label), label);
  const text = await id(page, 'prayer-podne').innerText();
  expect(/džematu/.test(text), text);
});

await step('change and clear a status', async () => {
  await id(page, 'prayer-sabah').click();
  await id(page, 'status-late').click();
  await page.waitForTimeout(400);
  expect(/Ti: Kasnije/.test(await id(page, 'prayer-sabah').getAttribute('aria-label')), 'late');
  await id(page, 'prayer-sabah').click();
  await id(page, 'clear-status').click();
  await page.waitForTimeout(400);
  expect(/Nije označeno/.test(await id(page, 'prayer-sabah').getAttribute('aria-label')), 'cleared');
  await id(page, 'prayer-sabah').click();
  await id(page, 'status-on_time').click();
  await page.waitForTimeout(400);
});

await step('nudge in local mode explains it needs the cloud', async () => {
  // demo partner skips some of today’s prayers; only offered when partner hasn’t prayed the current one
  await id(page, 'prayer-podne').click();
  await page.waitForTimeout(300);
  const nudge = page.getByTestId('nudge');
  if (await nudge.count()) {
    await nudge.first().click();
    await page.getByTestId('toast').filter({ hasText: 'oblak' }).first().waitFor({ timeout: 3000 });
  } else {
    await page.mouse.click(195, 80); // tap backdrop to close
  }
  await page.waitForTimeout(400);
});

await step('activity feed shows my prayer and demo partner events', async () => {
  await id(page, 'activity-feed').scrollIntoViewIfNeeded();
  const t = await id(page, 'activity-feed').innerText();
  expect(/Klanjao si podne/.test(t), t.slice(0, 200));
  await id(page, 'daily-inspiration').waitFor();
  await shot(page, '04b-today-bottom');
  await page.evaluate(() => window.scrollTo(0, 0));
});

await step('tespih: tap 33 times reaches the goal and team total updates', async () => {
  await id(page, 'tespih-card').scrollIntoViewIfNeeded();
  await id(page, 'tespih-card').click();
  await id(page, 'tespih-screen').waitFor();
  await id(page, 'tespih-kind-subhanallah').click();
  for (let i = 0; i < 33; i++) await id(page, 'tespih-tap').click({ delay: 5 });
  await page.waitForTimeout(600);
  const n = (await id(page, 'tespih-count').innerText()).trim();
  expect(n.startsWith('33'), `count=${n}`);
  const team = await id(page, 'tespih-team').innerText();
  expect(/33/.test(team), team);
  await shot(page, '11-tespih');
  await id(page, 'tespih-undo').click();
  expect((await id(page, 'tespih-count').innerText()).trim().startsWith('32'), 'undo');
  await id(page, 'tespih-close').click();
  await id(page, 'today').waitFor();
});

await step('yesterday: can navigate back and mark a missed prayer (adds kaza)', async () => {
  await id(page, 'day-prev').click();
  await page.waitForTimeout(300);
  await id(page, 'prayer-jacija').click();
  await id(page, 'status-missed').click();
  await page.waitForTimeout(400);
  expect(/Propušteno/.test(await id(page, 'prayer-jacija').getAttribute('aria-label')), 'missed');
  await id(page, 'day-today').click();
});

await step('zajedno: team ring, challenges, score = 3 (sabah) + 4 (podne+džemat)', async () => {
  await id(page, 'tab-zajedno').click();
  await id(page, 'team-ring').waitFor();
  const ring = await id(page, 'team-prayed').innerText();
  expect(Number(ring.trim()) >= 2, `team prayed=${ring}`);
  expect((await page.getByTestId(/^challenge-/).count()) === 3, 'three challenges');
  await id(page, 'score-elmo').waitFor();
  const s = await id(page, 'score-elmo').innerText();
  expect(s.trim() === '7', `score-elmo=${s}`);
  await shot(page, '06-zajedno');
  await page.getByText('Šetnja i kafa ☕').first().click();
  await page.waitForTimeout(300);
  expect((await id(page, 'wager-input').inputValue()).includes('kafa'), 'reward saved');
  await id(page, 'details-toggle').click();
  await id(page, 'details').waitFor();
  await page.evaluate(() => window.scrollTo(0, 0));
});

await step('zajedno: month view', async () => {
  await id(page, 'period-month').click();
  await page.waitForTimeout(400);
  expect((await id(page, 'score-elmo').innerText()).trim() === '7', 'month includes this week');
});

await step('stats: kaza counter reflects the missed prayer and steps', async () => {
  await id(page, 'tab-statistika').click();
  await id(page, 'qada-count').waitFor();
  expect((await id(page, 'qada-count').innerText()).trim() === '1', 'kaza=1 after missed');
  await id(page, 'qada-plus').click();
  expect((await id(page, 'qada-count').innerText()).trim() === '2', 'kaza=2');
  await id(page, 'qada-minus').click();
  await id(page, 'qada-minus').click();
  expect((await id(page, 'qada-count').innerText()).trim() === '0', 'kaza=0');
  await shot(page, '07-stats');
});

await step('stats: partner (demo) view renders heatmap', async () => {
  await id(page, 'who-azra').click();
  await page.waitForTimeout(400);
  await id(page, 'heatmap').waitFor();
});

await step('settings: reminder, theme, city', async () => {
  await id(page, 'tab-postavke').click();
  await id(page, 'settings').waitFor();
  await shot(page, '08-settings');
  await id(page, 'reminder-15').click();
  await id(page, 'city-row').click();
  await id(page, 'city-search').fill('mos');
  await shot(page, '08b-city-sheet');
  await id(page, 'city-mostar').click();
  await page.waitForTimeout(500);
  expect((await id(page, 'city-row').innerText()).includes('Mostar'), 'city changed');
  await id(page, 'theme-dark').click();
  await page.waitForTimeout(300);
  await id(page, 'tab-index').click();
  await shot(page, '09-today-dark');
});

await step('data persists across reload', async () => {
  await page.goto(base);
  await id(page, 'today').waitFor({ timeout: 20000 });
  expect(/Ti: U vaktu/.test(await id(page, 'prayer-podne').getAttribute('aria-label')), 'podne kept');
  const bg = await page.evaluate(() => getComputedStyle(document.body).backgroundColor);
  void bg;
  await id(page, 'tab-postavke').click();
  expect((await id(page, 'city-row').innerText()).includes('Mostar'), 'city kept');
});

await step('reset returns to onboarding', async () => {
  page.once('dialog', (d) => d.accept());
  await id(page, 'reset').click();
  await id(page, 'welcome-start').waitFor({ timeout: 10000 });
});

await step('no runtime errors in console', async () => {
  const relevant = errors.filter((e) => !/vaktija|ERR_FAILED|Failed to load resource/.test(e));
  expect(relevant.length === 0, relevant.join(' | '));
});
await ctx.close();

// small-screen & dark-mode smoke test (iPhone SE size)
await step('small screen (375×667) dark: onboarding + today render without overflow', async () => {
  const { ctx: c2, page: p2 } = await newPage('dark');
  await p2.setViewportSize({ width: 375, height: 667 });
  await p2.goto(base);
  await id(p2, 'welcome-start').click();
  await id(p2, 'who-azra').click();
  await id(p2, 'city-next').click();
  await id(p2, 'connect-next').click();
  await id(p2, 'notify-finish').click();
  await id(p2, 'today').waitFor();
  const overflow = await p2.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
  expect(!overflow, 'horizontal overflow');
  await shot(p2, '10-today-azra-dark-small');
  await c2.close();
});

await browser.close();
server.close();
console.log(results.join('\n'));
console.log(failures ? `\n${failures} failed` : `\nAll ${results.length} e2e steps passed`);
process.exit(failures ? 1 : 0);
