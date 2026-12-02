// Local verification runner for press-feedback-check.mjs (Playwright-core +
// a Chromium build). The shipped assets stay zero-dependency; this runner is
// test tooling only. Usage:
//   PLAYWRIGHT_CORE_PATH=/path/to/playwright-core node tests/press-feedback-runner.mjs [--regression] [--shots] [--video]
// CHROMIUM_PATH may point at a Chromium executable; otherwise the runner
// looks in the Playwright browser cache.
import { spawn, spawnSync } from 'node:child_process';
import { createRequire } from 'node:module';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);
let chromium;
if (process.env.PLAYWRIGHT_CORE_PATH) ({ chromium } = require(process.env.PLAYWRIGHT_CORE_PATH));
else ({ chromium } = await import('playwright-core'));

const skillRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const evidenceDir = path.join(skillRoot, 'tests', 'evidence');
const base = 'http://127.0.0.1:8763';
const flags = new Set(process.argv.slice(2));
const sleep = ms => new Promise(r => setTimeout(r, ms));

function findChromium() {
  if (process.env.CHROMIUM_PATH) return process.env.CHROMIUM_PATH;
  const cache = path.join(process.env.HOME || '', '.cache', 'ms-playwright');
  if (!fs.existsSync(cache)) return undefined;
  for (const entry of fs.readdirSync(cache).sort().reverse()) {
    for (const rel of ['chrome-linux64/chrome', 'chrome-linux/chrome', 'chrome-headless-shell-linux64/chrome-headless-shell']) {
      const candidate = path.join(cache, entry, rel);
      if (fs.existsSync(candidate)) return candidate;
    }
  }
  return undefined;
}

async function waitForServer() {
  for (let i = 0; i < 60; i++) {
    try { const r = await fetch(base + '/tests/press-feedback.html'); if (r.ok) return; } catch { /* retry */ }
    await sleep(250);
  }
  throw new Error('local test server did not start');
}

function makeAdapter(page, session) {
  return {
    goto: url => page.goto(url, { waitUntil: 'load' }),
    evaluate: (fn, arg) => page.evaluate(fn, arg),
    waitForFunction: (fn, arg, opts) => page.waitForFunction(fn, arg, opts),
    click: sel => page.click(sel),
    cdp: (method, params) => session.send(method, params)
  };
}

async function centerOf(page, sel) {
  await page.evaluate(sel => document.querySelector(sel).scrollIntoView({ block: 'center' }), sel);
  await page.evaluate(() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))));
  return page.evaluate(sel => { const r = document.querySelector(sel).getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2, left: r.left, top: r.top, width: r.width, height: r.height }; }, sel);
}

async function clipShot(page, sel, file, pad = 10) {
  const box = await page.evaluate(sel => { const r = document.querySelector(sel).getBoundingClientRect(); return { x: r.left, y: r.top, width: r.width, height: r.height }; }, sel);
  await page.screenshot({ path: path.join(evidenceDir, file), clip: { x: Math.max(0, box.x - pad), y: Math.max(0, box.y - pad), width: box.width + pad * 2, height: box.height + pad * 2 } });
  return file;
}

async function screenshots(browser) {
  const names = [];
  for (const theme of ['light', 'dark']) {
    const context = await browser.newContext({ viewport: { width: 393, height: 852 }, deviceScaleFactor: 2 });
    const page = await context.newPage();
    await page.goto(base + '/tests/press-feedback.html?theme=' + theme, { waitUntil: 'load' });
    await page.waitForFunction(() => window.__press && __press.switches['sw-c'] && document.querySelector('#sw-c').dataset.switchMaterial === 'webgl');
    await sleep(600);
    // Switch keyframes over the colorful stage.
    await centerOf(page, '#switch-stage');
    names.push(await clipShot(page, '#switch-stage', 'switch-' + theme + '-rest.png', 4));
    let c = await centerOf(page, '#sw-c');
    await page.mouse.move(c.x, c.y); await page.mouse.down(); await sleep(380);
    names.push(await clipShot(page, '#switch-stage', 'switch-' + theme + '-pressed.png', 4));
    await page.mouse.up(); await page.waitForFunction(() => __press.switches['sw-c'].state.phase === 'idle');
    await page.evaluate(() => __press.switches['sw-c'].setChecked(false, { animate: false }));
    await sleep(150);
    c = await centerOf(page, '#sw-c');
    await page.mouse.move(c.x, c.y); await page.mouse.down(); await page.mouse.move(c.x + 10, c.y, { steps: 8 }); await sleep(280);
    names.push(await clipShot(page, '#switch-stage', 'switch-' + theme + '-drag-mid.png', 4));
    await page.mouse.up(); await page.waitForFunction(() => __press.switches['sw-c'].state.phase === 'idle');
    await page.evaluate(() => __press.switches['sw-c'].setChecked(false, { animate: false }));
    await sleep(150);
    c = await centerOf(page, '#sw-c');
    await page.mouse.move(c.x, c.y); await page.mouse.down(); await sleep(45); await page.mouse.up(); await sleep(150);
    names.push(await clipShot(page, '#switch-stage', 'switch-' + theme + '-rebound.png', 4));
    await page.waitForFunction(() => __press.switches['sw-c'].state.phase === 'idle');
    // Rows, segmented, glass, shapes.
    c = await centerOf(page, '#row-multi');
    await page.mouse.move(c.x, c.y); await page.mouse.down(); await sleep(220);
    names.push(await clipShot(page, '#multi-row-group', 'rows-' + theme + '-pressed.png', 6));
    await page.mouse.up(); await sleep(150);
    c = await centerOf(page, '#seg .segmented__btn[data-seg-value="month"]');
    await page.mouse.move(c.x, c.y); await page.mouse.down(); await sleep(220);
    names.push(await clipShot(page, '#seg', 'segmented-' + theme + '-pressed.png', 6));
    await page.mouse.up(); await sleep(200);
    c = await centerOf(page, '#orbBtn');
    await page.mouse.move(c.x, c.y); await page.mouse.down(); await sleep(380);
    names.push(await clipShot(page, '#glass-stage', 'glass-' + theme + '-pressed.png', 4));
    await page.mouse.up(); await sleep(300);
    await centerOf(page, '#card-large');
    names.push(await clipShot(page, '#card-large', 'card-' + theme + '.png', 4));
    await centerOf(page, '#action-row');
    names.push(await clipShot(page, '#action-row', 'actions-' + theme + '.png', 6));
    await context.close();
  }
  return names;
}

async function video(browser) {
  const tmpDir = path.join(evidenceDir, '.video-tmp');
  fs.mkdirSync(tmpDir, { recursive: true });
  const context = await browser.newContext({ viewport: { width: 393, height: 852 }, deviceScaleFactor: 1, recordVideo: { dir: tmpDir, size: { width: 393, height: 852 } } });
  const page = await context.newPage();
  await page.goto(base + '/tests/press-feedback.html?theme=light', { waitUntil: 'load' });
  await page.waitForFunction(() => window.__press && __press.switches['sw-c']);
  await sleep(700);
  let c = await centerOf(page, '#sw-c');
  await page.mouse.move(c.x, c.y); await page.mouse.down(); await sleep(90); await page.mouse.up(); // tap
  await page.waitForFunction(() => __press.switches['sw-c'].state.phase === 'idle'); await sleep(350);
  c = await centerOf(page, '#sw-d');
  await page.mouse.move(c.x, c.y); await page.mouse.down(); await sleep(950); await page.mouse.up(); // hold
  await page.waitForFunction(() => __press.switches['sw-d'].state.phase === 'idle'); await sleep(350);
  await page.evaluate(() => __press.switches['sw-c'].setChecked(false, { animate: false }));
  c = await centerOf(page, '#sw-c');
  await page.mouse.move(c.x, c.y); await page.mouse.down();
  await page.mouse.move(c.x + 10, c.y, { steps: 24 }); await sleep(650); // slow drag, dwell mid
  await page.mouse.move(c.x + 17, c.y, { steps: 10 }); await sleep(200);
  await page.mouse.up();
  await page.waitForFunction(() => __press.switches['sw-c'].state.phase === 'idle'); await sleep(350);
  await page.evaluate(() => __press.switches['sw-c'].setChecked(false, { animate: false }));
  c = await centerOf(page, '#sw-c');
  await page.mouse.move(c.x, c.y); await page.mouse.down(); await sleep(60);
  await page.mouse.move(c.x + 6, c.y, { steps: 3 }); await page.mouse.up(); // flick
  await page.waitForFunction(() => __press.switches['sw-c'].state.phase === 'idle'); await sleep(350);
  await page.evaluate(() => __press.switches['sw-c'].setChecked(false, { animate: false }));
  c = await centerOf(page, '#sw-c');
  await page.mouse.move(c.x, c.y); await page.mouse.down(); await sleep(60);
  await page.mouse.move(c.x + 14, c.y, { steps: 8 }); await sleep(250);
  await page.evaluate(() => { const el = document.querySelector('#sw-c'); el.dispatchEvent(new PointerEvent('pointercancel', { pointerId: __press.lastPointerId['sw-c'], bubbles: true })); }); // cancel
  await page.mouse.up();
  await page.waitForFunction(() => __press.switches['sw-c'].state.phase === 'idle'); await sleep(350);
  c = await centerOf(page, '#orbBtn');
  await page.mouse.move(c.x, c.y); await page.mouse.down(); await sleep(850); await page.mouse.up(); // glass hold
  await sleep(650);
  c = await centerOf(page, '#row-multi');
  await page.mouse.move(c.x, c.y); await page.mouse.down(); await sleep(450); await page.mouse.up(); // row press
  await sleep(300);
  c = await centerOf(page, '#seg .segmented__btn[data-seg-value="month"]');
  await page.mouse.move(c.x, c.y); await page.mouse.down(); await sleep(350); await page.mouse.up();
  await sleep(700);
  const videoPath = await page.video().path();
  await context.close();
  const mp4 = path.join(evidenceDir, 'press-sequence.mp4');
  const conv = spawnSync('ffmpeg', ['-y', '-i', videoPath, '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '23', '-movflags', '+faststart', mp4], { encoding: 'utf8' });
  if (conv.status !== 0) throw new Error('ffmpeg conversion failed: ' + conv.stderr.slice(-400));
  fs.rmSync(tmpDir, { recursive: true, force: true });
  return 'press-sequence.mp4';
}

const server = spawn('python3', ['-m', 'http.server', '8763', '--bind', '127.0.0.1'], { cwd: skillRoot, stdio: 'ignore' });
let browser;
try {
  await waitForServer();
  browser = await chromium.launch({ executablePath: findChromium(), args: ['--use-gl=angle', '--use-angle=swiftshader', '--hide-scrollbars'] });
  const context = await browser.newContext({ viewport: { width: 393, height: 852 } });
  const page = await context.newPage();
  const session = await context.newCDPSession(page);
  const p = makeAdapter(page, session);
  const { verify } = await import('./press-feedback-check.mjs');
  const checks = await verify(p, base);
  const report = {
    generatedAt: new Date().toISOString(),
    browser: 'Chromium ' + browser.version() + ' (Playwright-core, SwiftShader WebGL)',
    viewport: [393, 852],
    method: 'CDP Input.dispatchMouseEvent / dispatchTouchEvent / dispatchKeyEvent against tests/press-feedback.html; simulated pointers in desktop Chromium, not physical iPhone Safari touch',
    checks,
    passed: checks.filter(c => c.pass).length,
    failed: checks.filter(c => !c.pass).length
  };
  if (flags.has('--regression')) {
    const { verifyListGroups } = await import('./list-groups-check.mjs');
    const lg = await verifyListGroups(p, base);
    const lgChecks = Array.isArray(lg) ? lg : lg.results;
    report.listGroups = { passed: lgChecks.filter(c => c.pass).length, failed: lgChecks.filter(c => !c.pass).length, checks: lgChecks };
    const browserCheck = await import('./browser-check.mjs');
    const bc = await browserCheck.verify(p, base);
    const bcChecks = Array.isArray(bc) ? bc : bc.results;
    report.browserCheck = { passed: bcChecks.filter(c => c.pass).length, failed: bcChecks.filter(c => !c.pass).length, checks: bcChecks };
  }
  if (flags.has('--shots')) report.screenshots = await screenshots(browser);
  if (flags.has('--video')) report.video = await video(browser);
  fs.writeFileSync(path.join(evidenceDir, 'press-results.json'), JSON.stringify(report, null, 2));
  console.log(JSON.stringify({ passed: report.passed, failed: report.failed, failures: checks.filter(c => !c.pass).map(c => c.name), listGroups: report.listGroups && { passed: report.listGroups.passed, failed: report.listGroups.failed }, browserCheck: report.browserCheck && { passed: report.browserCheck.passed, failed: report.browserCheck.failed }, screenshots: report.screenshots, video: report.video }, null, 2));
  const anyFail = report.failed > 0 || (report.listGroups && report.listGroups.failed > 0) || (report.browserCheck && report.browserCheck.failed > 0);
  process.exitCode = anyFail ? 1 : 0;
} finally {
  if (browser) await browser.close();
  server.kill();
}
