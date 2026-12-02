// Press-feedback + liquid-switch verification through a CDP Page API
// (ego-browser style: goto / evaluate / waitForFunction / cdp).
// Pointer sequences use real Input.dispatchMouseEvent / dispatchTouchEvent,
// so Pointer Events, capture and scroll takeover behave as in a browser.
export async function verify(p, base = 'http://127.0.0.1:8763') {
  const results = [];
  function check(name, pass, detail) { results.push({ name, pass: !!pass, ...(detail === undefined ? {} : { detail }) }); }
  const frames = async (n = 3) => p.evaluate(n => new Promise(resolve => { function step() { if (--n <= 0) resolve(); else requestAnimationFrame(step); } requestAnimationFrame(step); }), n);
  const wait = async (fn, arg) => p.waitForFunction(fn, arg, { timeout: 6000 });
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  async function center(sel) {
    await p.evaluate(sel => document.querySelector(sel).scrollIntoView({ block: 'center' }), sel);
    await frames(3);
    return p.evaluate(sel => { const r = document.querySelector(sel).getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2, left: r.left, top: r.top, width: r.width, height: r.height }; }, sel);
  }
  async function mouse(type, x, y) {
    await p.cdp('Input.dispatchMouseEvent', { type, x, y, button: 'left', buttons: type === 'mouseReleased' ? 0 : 1, clickCount: 1 });
  }
  async function touch(type, x, y) {
    await p.cdp('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' || type === 'touchCancel' ? [] : [{ x, y, id: 1 }] });
  }
  async function key(type, keyName, code, vk) {
    await p.cdp('Input.dispatchKeyEvent', { type, key: keyName, code, windowsVirtualKeyCode: vk });
  }
  const swState = id => p.evaluate(id => __press.switches[id].state, id);
  async function resetSwitch(id, value) {
    await p.evaluate(({ id, value }) => { __press.switches[id].setChecked(value, { animate: false }); __press.resetSamples(); __press.logs.switch = 0; }, { id, value });
    await frames(4);
  }
  async function waitSwitchIdle(id) {
    try {
      await p.waitForFunction(id => __press.switches[id].state.phase === 'idle', id, { timeout: 9000 });
    } catch {
      const st = await swState(id);
      check('Switch ' + id + ' reaches idle', false, st);
      await resetSwitch(id, st.value);
    }
    await frames(2);
  }

  await p.cdp('Emulation.setDeviceMetricsOverride', { width: 393, height: 852, deviceScaleFactor: 1, mobile: false });
  await p.cdp('Emulation.setEmulatedMedia', { features: [] });
  await p.goto(base + '/tests/press-feedback.html?theme=light');
  await wait(() => window.__press && __press.switches['sw-c']);
  await wait(() => document.querySelector('#sw-c').dataset.switchMaterial === 'webgl');
  check('Liquid switch mounts real WebGL glass', true);

  /* ---------- Rows ---------- */
  await p.evaluate(() => { __press.logs.row = 0; });
  let c = await center('#row-single');
  await mouse('mousePressed', c.x, c.y); await frames(2);
  check('Row press fill engages immediately', await p.evaluate(() => document.querySelector('#row-single').classList.contains('is-pressed')));
  check('Row never scales while pressed', await p.evaluate(() => getComputedStyle(document.querySelector('#row-single')).transform === 'none'));
  await sleep(450);
  check('Row press persists while held', await p.evaluate(() => document.querySelector('#row-single').classList.contains('is-pressed')));
  await mouse('mouseReleased', c.x, c.y); await frames(3);
  check('Row release commits exactly once', await p.evaluate(() => __press.logs.row === 1 && !document.querySelector('#row-single').classList.contains('is-pressed')));
  c = await center('#row-single');
  await mouse('mousePressed', c.x, c.y); await frames(2);
  await mouse('mouseMoved', c.x, c.y + 90); await frames(2);
  check('Row slide-out cancels press visual', await p.evaluate(() => !document.querySelector('#row-single').classList.contains('is-pressed')));
  await mouse('mouseMoved', c.x, c.y); await frames(2);
  check('Row slide-back re-engages press', await p.evaluate(() => document.querySelector('#row-single').classList.contains('is-pressed')));
  await mouse('mouseReleased', c.x, c.y + 90); await frames(3);
  check('Row release outside fires no click', await p.evaluate(() => __press.logs.row === 1));
  c = await center('#row-single');
  await touch('touchStart', c.x, c.y); await frames(2);
  await touch('touchMove', c.x, c.y + 34); await frames(3);
  check('Row vertical scroll cancels press', await p.evaluate(() => !document.querySelector('#row-single').classList.contains('is-pressed')));
  await touch('touchEnd', c.x, c.y + 34); await frames(3);
  check('Row scroll-cancel fires no click', await p.evaluate(() => __press.logs.row === 1));
  for (let i = 0; i < 5; i++) { c = await center('#row-single'); await mouse('mousePressed', c.x, c.y); await sleep(30); await mouse('mouseReleased', c.x, c.y); await sleep(40); }
  await frames(3);
  check('Row rapid clicks fire once each, no stuck state', await p.evaluate(() => __press.logs.row === 6 && !document.querySelector('#row-single').classList.contains('is-pressed')));

  /* ---------- Buttons ---------- */
  await p.evaluate(() => { __press.logs.btn = 0; });
  const restBg = await p.evaluate(() => getComputedStyle(document.querySelector('#btn-main')).backgroundColor);
  c = await center('#btn-main');
  await mouse('mousePressed', c.x, c.y); await sleep(200);
  const pressedBtn = await p.evaluate(() => { const el = document.querySelector('#btn-main'); const cs = getComputedStyle(el); return { bg: cs.backgroundColor, transform: cs.transform, pressed: el.classList.contains('is-pressed') }; });
  check('Prominent button changes fill on press, no scale', pressedBtn.pressed && pressedBtn.bg !== restBg && pressedBtn.transform === 'none', pressedBtn);
  await mouse('mouseReleased', c.x, c.y);
  try { await p.waitForFunction(restBg => getComputedStyle(document.querySelector('#btn-main')).backgroundColor === restBg, restBg, { timeout: 1200 }); } catch {}
  check('Button release commits once and fill restores', await p.evaluate(restBg => __press.logs.btn === 1 && getComputedStyle(document.querySelector('#btn-main')).backgroundColor === restBg, restBg));
  const softRest = await p.evaluate(() => getComputedStyle(document.querySelector('#btn-soft')).backgroundColor);
  c = await center('#btn-soft');
  await mouse('mousePressed', c.x, c.y); await sleep(200);
  check('Soft button deepens fill on press', await p.evaluate(softRest => getComputedStyle(document.querySelector('#btn-soft')).backgroundColor !== softRest, softRest));
  await mouse('mouseReleased', c.x, c.y); await frames(2);

  /* ---------- Segmented: press vs selection ---------- */
  await p.evaluate(() => { __press.logs.seg = 0; });
  c = await center('#seg .segmented__btn[data-seg-value="week"]');
  await mouse('mousePressed', c.x, c.y); await frames(2);
  check('Segmented press is transient, selection unmoved', await p.evaluate(() => {
    const btn = document.querySelector('#seg .segmented__btn[data-seg-value="week"]');
    return btn.classList.contains('is-pressed') && btn.getAttribute('aria-selected') === 'false'
      && document.querySelector('#seg').style.getPropertyValue('--seg-idx') === '0';
  }));
  await mouse('mouseReleased', c.x, c.y); await frames(3);
  check('Segmented release commits selection once', await p.evaluate(() => __press.logs.seg === 1
    && document.querySelector('#seg .segmented__btn[data-seg-value="week"]').getAttribute('aria-selected') === 'true'
    && document.querySelector('#seg').style.getPropertyValue('--seg-idx') === '1'));
  c = await center('#seg .segmented__btn[data-seg-value="week"]');
  await mouse('mousePressed', c.x, c.y); await sleep(260);
  check('Pressing selected segment deepens thumb only', await p.evaluate(() => getComputedStyle(document.querySelector('#seg .segmented__thumb')).filter.includes('brightness(0.94)')));
  await mouse('mouseReleased', c.x, c.y); await frames(2);

  /* ---------- Week calendar ---------- */
  c = await center('#week .week-cal__day[data-cal-col="3"]');
  await mouse('mousePressed', c.x, c.y); await frames(2);
  check('Week day press precedes selection change', await p.evaluate(() => {
    const d = document.querySelector('#week .week-cal__day[data-cal-col="3"]');
    return d.classList.contains('is-pressed') && d.getAttribute('aria-pressed') === 'false';
  }));
  await mouse('mouseReleased', c.x, c.y); await frames(3);
  check('Week day release selects the day', await p.evaluate(() => document.querySelector('#week .week-cal__day[data-cal-col="3"]').getAttribute('aria-pressed') === 'true'));

  /* ---------- Liquid switch ---------- */
  const offTrack = await p.evaluate(() => getComputedStyle(document.querySelector('#sw-c .ios-switch__track')).backgroundColor);
  // Tap: compact parallel accent; full expansion remains a hold/drag check.
  await resetSwitch('sw-c', false);
  c = await center('#sw-c');
  await mouse('mousePressed', c.x, c.y); await sleep(35); await mouse('mouseReleased', c.x, c.y);
  await waitSwitchIdle('sw-c');
  let st = await swState('sw-c');
  check('Switch tap presents compact glass accent without full hold expansion', await p.evaluate(() => __press.maxMorph['sw-c'] > 0.25 && __press.maxMorph['sw-c'] < 0.85), { maxMorph: await p.evaluate(() => __press.maxMorph['sw-c']) });
  check('Switch tap toggles on with one change event', st.value === true && await p.evaluate(() => __press.logs.switch === 1 && document.querySelector('#sw-c').getAttribute('aria-checked') === 'true'));
  check('Switch settles back to solid knob at idle', st.morph === 0 && st.phase === 'idle');
  // Hold: glass stays expanded beyond track height.
  await resetSwitch('sw-c', false);
  c = await center('#sw-c');
  await mouse('mousePressed', c.x, c.y);
  await p.waitForFunction(() => __press.switches['sw-c'].state.morph > 0.9, undefined, { timeout: 3000 });
  await sleep(250);
  st = await swState('sw-c');
  const glassBox = await p.evaluate(() => { const r = document.querySelector('#sw-c .ios-switch__glass').getBoundingClientRect(); return { h: r.height, w: r.width }; });
  check('Switch hold keeps glass expanded beyond track height', st.morph > 0.9 && glassBox.h > 31 && glassBox.w > 27, { st, glassBox });
  await mouse('mouseReleased', c.x, c.y); await waitSwitchIdle('sw-c');
  check('Switch hold release still toggles once', (await swState('sw-c')).value === true && await p.evaluate(() => __press.logs.switch === 1));
  // Slow drag to 40%, dwell, release returns off; track color intermediate.
  await resetSwitch('sw-c', false);
  c = await center('#sw-c');
  await mouse('mousePressed', c.x, c.y); await sleep(60);
  await mouse('mouseMoved', c.x + 8, c.y); await sleep(320);
  st = await swState('sw-c');
  const midTrack = await p.evaluate(() => getComputedStyle(document.querySelector('#sw-c .ios-switch__track')).backgroundColor);
  check('Switch drag tracks pointer continuously with live track color', st.x > 6.5 && st.x < 9.5 && midTrack !== offTrack, { st, midTrack, offTrack });
  await mouse('mouseReleased', c.x + 8, c.y); await waitSwitchIdle('sw-c');
  check('Switch drag released before midpoint returns off, no change', (await swState('sw-c')).value === false && await p.evaluate(() => __press.logs.switch === 0));
  // Flick: short travel, real velocity settles on.
  await resetSwitch('sw-c', false);
  c = await center('#sw-c');
  await mouse('mousePressed', c.x, c.y); await sleep(50);
  await Promise.all([mouse('mouseMoved', c.x + 2, c.y), mouse('mouseMoved', c.x + 4, c.y), mouse('mouseMoved', c.x + 6, c.y), mouse('mouseReleased', c.x + 6, c.y)]);
  await waitSwitchIdle('sw-c');
  check('Switch flick settles on by velocity projection', (await swState('sw-c')).value === true && await p.evaluate(() => __press.logs.switch === 1));
  // Reverse drag: go to 80%, come back to 10%, release off.
  await resetSwitch('sw-c', false);
  c = await center('#sw-c');
  await mouse('mousePressed', c.x, c.y); await sleep(50);
  await mouse('mouseMoved', c.x + 16, c.y); await sleep(120);
  await mouse('mouseMoved', c.x + 2, c.y); await sleep(200);
  await mouse('mouseReleased', c.x + 2, c.y); await waitSwitchIdle('sw-c');
  check('Switch reverse drag returns off', (await swState('sw-c')).value === false && await p.evaluate(() => __press.logs.switch === 0));
  // Cancel: drag to 70%, pointercancel returns to original.
  await resetSwitch('sw-c', false);
  c = await center('#sw-c');
  await mouse('mousePressed', c.x, c.y); await sleep(50);
  await mouse('mouseMoved', c.x + 14, c.y); await sleep(80);
  await p.evaluate(() => { const el = document.querySelector('#sw-c'); el.dispatchEvent(new PointerEvent('pointercancel', { pointerId: __press.lastPointerId['sw-c'], bubbles: true })); });
  await mouse('mouseReleased', c.x + 14, c.y); await waitSwitchIdle('sw-c');
  check('Switch pointercancel restores original state, no change', (await swState('sw-c')).value === false && await p.evaluate(() => __press.logs.switch === 0));
  // Mid-settle re-grab reverses the outcome.
  await resetSwitch('sw-c', false);
  c = await center('#sw-c');
  await mouse('mousePressed', c.x, c.y); await sleep(40); await mouse('mouseReleased', c.x, c.y);
  await wait(() => ['tapping','settling'].includes(__press.switches['sw-c'].state.phase));
  await mouse('mousePressed', c.x, c.y); await sleep(40);
  await mouse('mouseMoved', c.x - 14, c.y); await sleep(160);
  await mouse('mouseReleased', c.x - 14, c.y); await waitSwitchIdle('sw-c');
  check('Switch mid-settle re-grab reverses to off', (await swState('sw-c')).value === false);
  // Rapid toggles: six taps, each allowed to commit, end even and clean.
  await resetSwitch('sw-c', false);
  c = await center('#sw-c');
  for (let i = 0; i < 6; i++) {
    await mouse('mousePressed', c.x, c.y); await sleep(40); await mouse('mouseReleased', c.x, c.y);
    await wait(() => ['tapping', 'settling', 'restoring', 'idle'].includes(__press.switches['sw-c'].state.phase));
  }
  await waitSwitchIdle('sw-c');
  st = await swState('sw-c');
  check('Switch rapid toggles end consistent with no stuck morph', st.value === false && st.morph === 0 && await p.evaluate(() => __press.logs.switch === 6), { st, changes: await p.evaluate(() => __press.logs.switch) });
  // Keyboard: Space toggles with morph, ArrowLeft turns off.
  await resetSwitch('sw-c', false);
  await p.evaluate(() => document.querySelector('#sw-c').focus());
  await key('keyDown', ' ', 'Space', 32);
  try { await p.waitForFunction(() => __press.switches['sw-c'].state.morph > 0.5, undefined, { timeout: 1500 }); } catch {}
  check('Switch Space press raises glass morph', (await swState('sw-c')).morph > 0.5);
  await key('keyUp', ' ', 'Space', 32); await waitSwitchIdle('sw-c');
  check('Switch Space release toggles on', (await swState('sw-c')).value === true);
  await key('keyDown', 'ArrowLeft', 'ArrowLeft', 37); await waitSwitchIdle('sw-c');
  check('Switch ArrowLeft turns off', (await swState('sw-c')).value === false);

  /* ---------- Glass container deformation ---------- */
  await p.evaluate(() => __press.resetSamples());
  const orbBase = await center('#orbGlass');
  const orbFrames0 = await p.evaluate(() => __ORB_DIAG.frameCount);
  c = await center('#orbBtn');
  await mouse('mousePressed', c.x, c.y);
  await p.waitForFunction(w => document.querySelector('#orbGlass').getBoundingClientRect().width > w + 2, orbBase.width, { timeout: 3000 });
  await sleep(120);
  const orbHeld = await p.evaluate(() => {
    const lens = document.querySelector('#orbGlass');
    const r = lens.getBoundingClientRect();
    return { w: r.width, glow: parseFloat(getComputedStyle(lens.querySelector('.glass-press-glow')).opacity), frames: __ORB_DIAG.frameCount, active: lens.getAttribute('data-glass-press') };
  });
  check('Glass orb container itself expands and brightens inside', orbHeld.w > orbBase.width + 2 && orbHeld.glow > 0.1 && orbHeld.active === 'active', { orbBase, orbHeld });
  check('Glass orb refraction re-renders during expansion', orbHeld.frames > orbFrames0, { orbFrames0, frames: orbHeld.frames });
  await sleep(350);
  check('Glass orb holds expanded state while pressed', await p.evaluate(w => document.querySelector('#orbGlass').getBoundingClientRect().width > w + 2, orbBase.width));
  await mouse('mouseReleased', c.x, c.y); await sleep(700);
  const orbRest = await p.evaluate(() => document.querySelector('#orbGlass').getBoundingClientRect().width);
  check('Glass orb elastically returns to rest size', Math.abs(orbRest - orbBase.width) < 0.6 && await p.evaluate(() => __press.minExpand < -0.01), { orbRest, minExpand: await p.evaluate(() => __press.minExpand) });
  const pillBaseW = await p.evaluate(() => IOSShapes.get(document.querySelector('#pillGlass')).width);
  c = await center('#pillBtn');
  await mouse('mousePressed', c.x, c.y); await sleep(300);
  check('Glass pill geometry grows with shared shape field', await p.evaluate(w => IOSShapes.get(document.querySelector('#pillGlass')).width > w + 3, pillBaseW));
  await mouse('mouseReleased', c.x, c.y); await sleep(650);
  check('Glass pill geometry returns to rest', await p.evaluate(w => Math.abs(IOSShapes.get(document.querySelector('#pillGlass')).width - w) < 0.6, pillBaseW));

  /* ---------- Tab bar local activation ---------- */
  const tabBase = await p.evaluate(() => { const r = document.querySelector('#tabGlass').getBoundingClientRect(); return { w: r.width, h: r.height }; });
  c = await center('#tabGlass .tab-btn[data-nav="list"]');
  await mouse('mousePressed', c.x, c.y); await frames(3);
  check('Tab press activates locally, bar does not expand', await p.evaluate(({ w, h }) => {
    const bar = document.querySelector('#tabGlass').getBoundingClientRect();
    return Math.abs(bar.width - w) < 0.6 && Math.abs(bar.height - h) < 0.6
      && document.querySelector('#tabGlass .tab-btn[data-nav="list"]').classList.contains('is-pressed');
  }, tabBase));
  await mouse('mouseReleased', c.x, c.y); await frames(3);
  check('Tab release selects tab', await p.evaluate(() => document.querySelector('#tabGlass .tab-btn[data-nav="list"]').getAttribute('aria-selected') === 'true'));

  /* ---------- Shape language & sibling order ---------- */
  const shapeInfo = await p.evaluate(() => {
    const large = document.querySelector('#card-large');
    const inner = document.querySelector('#card-inner');
    const gL = IOSShapes.get(large); const gI = IOSShapes.get(inner);
    const widths = [...document.querySelectorAll('#action-row .ios-btn')].map(b => b.getBoundingClientRect().width);
    const heights = [...document.querySelectorAll('#action-row .ios-btn')].map(b => b.getBoundingClientRect().height);
    const chipWidths = [...document.querySelectorAll('#chip-row .ios-chip')].map(b => Math.round(b.getBoundingClientRect().width));
    return {
      largeKind: gL && gL.kind, largeRadius: gL && gL.radius, largeH: large.offsetHeight,
      innerRadius: gI && gI.radius, clip: getComputedStyle(large).clipPath,
      widths, heights, chipWidths
    };
  });
  check('Content card uses full continuous radius, not capsule or legacy small radius', shapeInfo.largeKind === 'continuous' && shapeInfo.largeRadius >= 24 && shapeInfo.largeRadius < shapeInfo.largeH / 2, shapeInfo);
  check('Nested card curvature converges below parent', shapeInfo.innerRadius > 0 && shapeInfo.innerRadius < shapeInfo.largeRadius, shapeInfo);
  check('Parallel actions are equal width and height', Math.max(...shapeInfo.widths) - Math.min(...shapeInfo.widths) <= 1 && Math.max(...shapeInfo.heights) - Math.min(...shapeInfo.heights) <= 1, shapeInfo);
  check('Chips keep content-width exception', new Set(shapeInfo.chipWidths).size > 1, shapeInfo);

  /* ---------- Reduced motion ---------- */
  await p.cdp('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] });
  await p.goto(base + '/tests/press-feedback.html?theme=dark');
  await wait(() => window.__press && __press.switches['sw-c']);
  await resetSwitch('sw-c', false);
  c = await center('#sw-c');
  await mouse('mousePressed', c.x, c.y); await sleep(40); await mouse('mouseReleased', c.x, c.y);
  await waitSwitchIdle('sw-c');
  check('Reduced motion switch toggles without overshoot', (await swState('sw-c')).value === true && await p.evaluate(() => __press.maxX['sw-c'] <= 21), { maxX: await p.evaluate(() => __press.maxX['sw-c']) });
  check('Reduced motion press transitions shorten to at most 140ms', await p.evaluate(() => parseFloat(getComputedStyle(document.querySelector('#row-single')).transitionDuration) <= 0.14));
  await p.cdp('Emulation.setEmulatedMedia', { features: [] });

  return results;
}
