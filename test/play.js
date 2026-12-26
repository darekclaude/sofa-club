// Plays every game with one simulated big screen and three simulated phones,
// over a private relay on this machine. Needs Playwright with Chromium.
// Run: cd test && npm install && npm test        (all games)
//      npm test -- golf tennis                    (only these: lobby lang coins paint tanks clock tennis golf laugh fibs museum draw reload edge)
//      SHOTS=/some/folder npm test                (also saves screenshots there)
const http = require('http'), fs = require('fs'), path = require('path');
const { WebSocketServer, createWebSocketStream } = require('ws');
const aedes = require('aedes')();
const { chromium } = require('playwright');

const SITE = path.join(__dirname, '../site'), only = process.argv.slice(2), shots = process.env.SHOTS;
const errors = [];
const check = (ok, what) => { console.log((ok ? 'ok   ' : 'FAIL ') + what); if (!ok) errors.push(what); };
const want = k => !only.length || only.includes(k);

(async () => {
  const web = http.createServer((q, r) => {
    const f = path.join(SITE, path.normalize(q.url.split('?')[0]).replace(/\/$/, '/index.html'));
    if (!f.startsWith(SITE) || !fs.existsSync(f)) { r.statusCode = 404; return r.end(); }
    r.setHeader('content-type', f.endsWith('.js') ? 'text/javascript' : 'text/html'); r.end(fs.readFileSync(f));
  });
  await new Promise(r => web.listen(0, '127.0.0.1', r));
  const mq = http.createServer();
  new WebSocketServer({ server: mq, handleProtocols: () => 'mqtt' })
    .on('connection', s => aedes.handle(createWebSocketStream(s)));
  await new Promise(r => mq.listen(0, '127.0.0.1', r));
  const base = `http://127.0.0.1:${web.address().port}/`;
  const relay = `ws://127.0.0.1:${mq.address().port}`;

  const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const open = async (url, opts) => {
    const ctx = await browser.newContext(opts);
    await ctx.route(u => !u.href.startsWith(base), r => r.abort()); // no fonts from the internet
    await ctx.addInitScript(b => {
      window.__BROKERS = [b]; window.__miss = new Set;   // __miss collects texts without a Polish version
      // stand-ins for the motion sensors: alpha, beta, gamma in degrees; push in m/s²
      window.pose = (alpha, beta, gamma = 0) => dispatchEvent(new DeviceOrientationEvent('deviceorientation', { alpha, beta, gamma }));
      window.push = x => dispatchEvent(new DeviceMotionEvent('devicemotion', { acceleration: { x, y: 0, z: 0 } }));
      window.wait = ms => new Promise(r => setTimeout(r, ms));
    }, relay);
    const p = await ctx.newPage();
    p.on('pageerror', e => { console.log('page error', e.message); errors.push(e.message); });
    p.on('dialog', d => d.accept());
    await p.goto(url);
    return p;
  };
  const shot = async (p, n) => { if (shots) await p.screenshot({ path: `${shots}/${n}.png` }); };
  try {
    const tv = await open(base, { viewport: { width: 1280, height: 720 } });
    await tv.waitForFunction(() => /#[A-Z]{12}$/.test(document.getElementById('url').textContent));
    const url = await tv.textContent('#url');
    await shot(tv, 'lobby-empty');
    const phones = [];
    for (const name of ['Ana', 'Bartek', 'Celia']) {
      const p = await open(url, { viewport: { width: 412, height: 915 }, hasTouch: true, isMobile: true });
      await p.fill('#nm', name); await p.click('#phone button');
      await p.waitForSelector('text=I’m ready'); phones.push(p);
    }
    const [ana, bartek, celia] = phones;
    await tv.waitForFunction(() => document.querySelectorAll('#who button').length === 3);
    check(true, 'three phones joined from the link in the QR code');
    let briefed = false; const speak = l => tv.evaluate(l => __sofa.speak(l), l);
    const state = () => tv.evaluate(() => __sofa.state);
    const goLobby = async () => { if (await state() === 'end') await tv.click('#back'); };
    // whoever joined first picks the game; after a reload that can be any of them
    const picker = async () => {
      for (let i = 0; i < 100; i++) { for (const p of phones) if (!p.isClosed() && await p.$('.menu button:has-text("Mini Golf 3D")')) return p; await tv.waitForTimeout(100); }
      throw new Error('no phone can pick a game');
    };
    // the picker picks on the phone, everyone gets ready, Bartek presses Start
    const play = async (title, starter = bartek) => {
      await (await picker()).click(`.menu button:has-text("${title}")`);
      for (const p of phones) await p.click('.big:not(.go)');
      const t = Date.now(); await starter.click('.big.go');
      await tv.waitForFunction(() => __sofa.state === 'intro', null, { timeout: 30000 });
      // the explanation stays until a player taps the button; the first moment does not count
      await starter.waitForSelector('text="Got it, let’s play!"'); if (!briefed) { briefed = true; await tv.waitForTimeout(6000); check(await tv.evaluate(() => __sofa.state === 'intro' && __sofa.brief), 'the explanation is still there after 6 seconds'); await shot(tv, 'brief'); await shot(starter, 'phone-brief'); }
      else await tv.waitForTimeout(1300);
      await starter.click('text="Got it, let’s play!"'); await tv.waitForFunction(() => !__sofa.brief);
      return t;
    };

    if (want('lobby')) {
      check(await tv.isHidden('#go') && await ana.isHidden('.big.go'), 'no Start button before everyone is ready');
      await ana.click('.big:not(.go)'); await bartek.click('.big:not(.go)');
      await tv.waitForFunction(() => /Waiting for: Celia$/.test(document.getElementById('need').textContent));
      check(await bartek.isHidden('.big.go'), 'still no Start button while Celia is not ready');
      await celia.click('.big:not(.go)');
      await Promise.all([...phones.map(p => p.waitForSelector('.big.go:visible')), tv.waitForSelector('#go:visible')]);
      check(true, 'Start button on all three phones and the big screen');
      await shot(tv, 'lobby'); await shot(ana, 'phone-lobby'); await shot(bartek, 'phone-lobby2');
      await bartek.click('.big:not(.go)'); await tv.waitForSelector('#go', { state: 'hidden' });
      check(true, 'Start disappears when someone is no longer ready');
      for (const p of [ana, celia]) await p.click('.big:not(.go)');
      await ana.click('text=Haha'); await celia.fill('.say input', '<b>cześć</b>'); await celia.click('text=Send');
      await tv.waitForFunction(() => /Ana.*Haha.*Celia<b>cześć/s.test(document.getElementById('feed').textContent));
      check(true, 'quick reaction and typed message show on the big screen');
      await tv.click('#xmas'); await ana.waitForSelector('body.xmas'); await tv.waitForTimeout(400);
      check(await tv.isVisible('#snow') && await tv.isVisible('#xm'), 'Christmas mode: snow, tree, and phones change too');
      await shot(tv, 'lobby-xmas'); await shot(ana, 'phone-xmas'); await tv.click('#xmas');
    }

    if (want('lang')) {
      await celia.click('text="Polski"'); await tv.waitForSelector('text="Wszystkie gry"', { state: 'attached' }); await ana.waitForSelector('text="Gotowy"');
      check(await tv.isVisible('text="Gorączka monet"') && await bartek.isVisible('text="Gotowy"'), 'Polish from one phone switches the big screen and the other phones');
      await shot(tv, 'lobby-pl'); await shot(ana, 'phone-lobby-pl'); await tv.click('#xmas'); await tv.waitForTimeout(300); await shot(tv, 'lobby-pl-xmas'); await tv.click('#xmas');
      await tv.click('#lang'); await ana.waitForSelector('text="I’m ready"'); check(true, 'and back to English from the big screen');
      await play('Coin Rush'); check(await tv.isHidden('#lang') && await ana.isHidden('.foot button'), 'no language button during a game, on the big screen or a phone'); await tv.click('#quit'); await tv.waitForSelector('#lang:visible'); await ana.waitForSelector('.foot button:visible');
    }

    if (want('coins')) {
      await ana.click('.menu button:has-text("Coin Rush")'); await ana.click('text="30 s"');
      await tv.waitForFunction(() => document.querySelector('#opts .pick').textContent === '30 s');
      await play('Coin Rush');
      const t = await tv.evaluate(async () => { const a = performance.now(); while (__sofa.state !== 'play') await wait(20); return performance.now() - a; });
      check(t > 2300 && t < 5000, 'countdown takes about 3 seconds (' + (t / 1000).toFixed(1) + ')');
      check(await tv.evaluate(() => __sofa.GAMES.coins.t) <= 30, 'round is 30 seconds');
      // phones without a sensor switch to the joystick; Celia gets a sensor and tilts
      await celia.click('text="Tilt"'); await celia.evaluate(() => { pose(0, 20, 0); });
      await ana.waitForSelector('text=Put your thumb'); check(true, 'no motion sensor: joystick comes up by itself');
      const x0 = await tv.evaluate(() => [...__sofa.players.values()].map(p => p.x));
      for (const p of [ana, bartek]) { const b = await p.locator('.pad').boundingBox(); await p.mouse.move(b.x + 100, b.y + 200); await p.mouse.down(); await p.mouse.move(b.x + 100 + (p === ana ? 80 : -80), b.y + 200); }
      await celia.evaluate(() => pose(0, 20, 25)); await tv.waitForTimeout(600);
      const x1 = await tv.evaluate(() => [...__sofa.players.values()].map(p => p.x)), a = await tv.evaluate(() => [...__sofa.players.values()].map(p => p.ax));
      check(a[0] > .8 && a[1] < -.8, 'joystick steers right and left'); check(a[2] > .8, 'tilting the phone steers');
      const m = await tv.evaluate(async () => { const p = [...__sofa.players.values()][0]; let v = 0, back = 0; for (let i = 0; i < 60; i++) { v = Math.max(v, Math.hypot(p.vx, p.vy) / (p.pace || 1)); back = Math.max(back, -p.vx / (p.pace || 1)); await wait(30); } return { v, back }; });
      check(m.v > 200 && m.v < 270 && m.back < 60, 'top speed ' + Math.round(m.v) + ' (was 500), speed after bouncing off the edge ' + Math.round(m.back));
      const turn = await tv.evaluate(async () => { const g = __sofa.GAMES.coins, p = [...__sofa.players.values()][0], keep = g.step; g.step = () => {}; p.x = 800; p.y = 450; p.vx = 250; p.vy = 0; p.ax = -1; p.ay = 0; p.fx = {}; let n = 0; const t0 = g.t; while (p.vx > -225 && n < 200) { keep.call(g, 1 / 60); n++; } g.t = t0; g.step = keep; return n / 60; });
      check(turn < .3, 'from full speed one way to 90% the other way in ' + turn.toFixed(2) + ' s');
      await shot(ana, 'phone-joystick'); await tv.evaluate(() => { const g = __sofa.GAMES.coins, p = [...__sofa.players.values()]; g.items = ['fast', 'magnet', 'dbl'].map((k, i) => ({ k, x: 300 + i * 420, y: 300, a: 1 })); p[1].fx.magnet = 5; });
      for (let i = 0; i < 20; i++) await Promise.all([ana, bartek].map(async (p, k) => { const b = await p.locator('.pad').boundingBox(), q = i * .9 + k * 2; await p.mouse.move(b.x + 100 + Math.cos(q) * 85, b.y + 200 + Math.sin(q) * 85); await p.waitForTimeout(500); }));
      await shot(tv, 'coins');
      for (const p of [ana, bartek]) await p.mouse.up();
      await tv.waitForSelector('#end:not([hidden])', { timeout: 90000 });
      const r = await tv.textContent('#endT'); check(/Team total: [1-9]/.test(r), 'Coin Rush: ' + r); await shot(tv, 'end');
      await goLobby();
    }

    if (want('paint')) {
      await play('Paint Party', celia); await tv.waitForFunction(() => __sofa.state === 'play');
      for (const p of phones) if (await p.$('text="Joystick"')) await p.click('text="Joystick"');
      const got = new Set, sizes = {}; let snap = 0;
      await tv.evaluate(() => { __sofa.GAMES.paint.t = 25; });
      const pads = await Promise.all(phones.map(p => p.locator('.pad').boundingBox()));
      for (const [i, p] of phones.entries()) { await p.mouse.move(pads[i].x + 180, pads[i].y + 200); await p.mouse.down(); }
      while (await state() === 'play') {
        // each phone chases the nearest power-up
        const s = await tv.evaluate(() => { const g = __sofa.GAMES.paint; return { it: g.items.map(q => [q.x, q.y]), ps: [...__sofa.players.values()].map(p => [p.x, p.y, Object.keys(p.fx).join()]) }; });
        for (const [i, p] of phones.entries()) {
          const [x, y, fx] = s.ps[i]; if (fx) got.add(fx);
          const t = s.it.sort((a, b) => Math.hypot(a[0] - x, a[1] - y) - Math.hypot(b[0] - x, b[1] - y))[0] || [1200 + Math.random() * 1400 - 700, 585]; const d = Math.hypot(t[0] - x, t[1] - y) || 1;
          await p.mouse.move(pads[i].x + 180 + (t[0] - x) / d * 60, pads[i].y + 200 + (t[1] - y) / d * 60).catch(() => {});
        }
        if (++snap === 40) await tv.evaluate(() => { const g = __sofa.GAMES.paint; ['big', 'fast', 'bomb', 'rain', 'erase', 'ice', 'small', 'slow'].forEach((k, i) => g.items.push({ k, x: 250 + i * 270, y: 130, a: 1 })); }); if (snap === 42) await shot(tv, 'paint');
        await tv.waitForTimeout(60);
      }
      for (const p of phones) await p.mouse.up();
      const rows = await tv.$$eval('#endL li', l => l.map(x => x.textContent)), sum = rows.reduce((a, r) => a + parseFloat(r.match(/([\d.]+)%$/)[1]), 0);
      check(rows.length === 4 && Math.abs(sum - 100) < .3, 'Paint Party: ' + rows.join(', ') + ' (adds up to ' + sum.toFixed(1) + ')'); await shot(tv, 'paint-end');
      check(got.size > 0, 'brush power-ups picked up: ' + [...got].join(', '));
      // rules checked directly: brush sizes and painting over
      const rule = await tv.evaluate(() => { const g = __sofa.GAMES.paint, [a, b] = [...__sofa.players.values()]; g.start(); const n = r => { g.grid.fill(-1); g.cnt = []; g.dab(a, 800, 400, r); return g.cnt[a.n]; };
        const o = [n(36), n(72), n(18)]; n(72); const before = g.cnt[a.n]; g.dab(b, 800, 400, 36); return { o, over: before - g.cnt[a.n] === g.cnt[b.n] }; });
      const pw = await tv.evaluate(() => { const g = __sofa.GAMES.paint, ps = [...__sofa.players.values()], [a, b] = ps, o = {}; g.start(); g.use(a, 'big', ps); g.use(a, 'big', ps); o.x4 = a.size; g.use(a, 'small', ps); o.x2 = a.size; g.use(b, 'ice', ps); o.ice = a.fx.ice > 0 && !b.fx.ice; delete a.fx.ice; g.use(b, 'mud', ps); o.mud = a.fx.slow > 0 && !b.fx.slow; delete a.fx.slow; g.grid.fill(-1); g.cnt = []; g.use(b, 'bomb', ps); o.splash = Math.round(g.pct(b)); g.grid.fill(-1); g.cnt = [];
        g.dab(b, 800, 400, 60); const n = g.cnt[b.n]; g.dab(null, 800, 400, 40); o.erase = g.cnt[b.n] < n * .7; g.use(a, 'fast', ps); g.use(a, 'slow', ps); o.slow = !a.fx.fast && a.fx.slow > 0; return o; });
      check(pw.x4 === 4 && pw.x2 === 2 && pw.ice && pw.mud && pw.splash >= 5 && pw.erase && pw.slow, 'power-ups: ×2 and ×2 make ×4, freeze, eraser, slow ' + JSON.stringify(pw));
      check(rule.o[1] > rule.o[0] * 3.5 && rule.o[2] < rule.o[0] / 3 && rule.over, 'big and tiny brush sizes, painting over another colour');
      await goLobby();
    }

    if (want('tanks')) {
      await play('Crumb Patrol'); await ana.waitForSelector('#fire'); await tv.waitForFunction(() => __sofa.GAMES.tanks.phase === 'play', null, { timeout: 20000 });
      const box = async (p, q) => p.locator(q).boundingBox(), b = await box(ana, '.wide'); check(Math.round(b.width) === 412 && Math.round(b.height) === 915, 'upright phone: the sideways controller fills the screen');
      // the picture is turned a quarter to the right, so for the thumb "up" is the right side of the screen
      const pad = await box(ana, '.pad'), mid = [pad.x + pad.width / 2, pad.y + pad.height / 2], me = i => tv.evaluate(i => { const t = [...__sofa.players.values()][i].tank; return { x: t.x, y: t.y, d: t.d, go: t.go }; }, i);
      await ana.mouse.move(...mid); await ana.mouse.down(); const go = [];
      for (const [x, y] of [[50, 0], [0, 50], [-50, 0], [0, -50]]) { await ana.mouse.move(mid[0] + x, mid[1] + y, { steps: 3 }); await tv.waitForTimeout(150); go.push((await me(0)).go); }
      check(go.join() === '1,2,3,4', 'joystick on an upright phone: up, right, down, left (' + go + ')'); await shot(ana, 'phone-tank-upright'); await ana.mouse.up(); await tv.waitForTimeout(150); check((await me(0)).go === 0, 'letting go stops the tank'); await tv.waitForTimeout(600); { const q = await me(0); check((q.x - 30) % 60 === 0 && (q.y - 30) % 60 === 0, 'and it rolls to the middle of a full square (' + q.x + ', ' + q.y + ')'); }
      const stops = await tv.evaluate(() => { const g = __sofa.GAMES.tanks, p = [...__sofa.players.values()][0], keep = g.step; g.step = () => {}; const f = g.foes, sh = g.shots; let bad = 0, moved = 0; for (let i = 0; i < 300; i++) { g.foes = []; g.shots = []; g.phase = 'play'; g.next = 99; g.cookies = 3; const t = p.tank, x = t.x, y = t.y; t.fx.shield = 9; t.go = 1 + (Math.random() * 4 | 0); for (let k = Math.random() * 25 | 0; k >= 0; k--) keep.call(g, 1 / 60); t.go = 0; for (let k = 0; k < 45; k++) keep.call(g, 1 / 60); if ((t.x - 30) % 60 || (t.y - 30) % 60) bad++; if (t.x !== x || t.y !== y) moved++; } g.foes = f; g.shots = sh; g.next = 1; g.step = keep; return { bad, moved }; }); check(!stops.bad && stops.moved > 100, '300 random drives: every stop is on a full square ' + JSON.stringify(stops));
      await bartek.setViewportSize({ width: 915, height: 412 }); await bartek.waitForTimeout(200); const p2 = await box(bartek, '.pad'), m2 = [p2.x + p2.width / 2, p2.y + p2.height / 2];
      await bartek.mouse.move(...m2); await bartek.mouse.down(); await bartek.mouse.move(m2[0] + 50, m2[1], { steps: 3 }); await tv.waitForTimeout(150); check((await me(1)).go === 2, 'phone turned sideways: right is right'); await shot(bartek, 'phone-tank'); await bartek.mouse.up();
      const n0 = await tv.evaluate(() => __sofa.GAMES.tanks.cells.reduce((a, k) => a + (k === 1), 0)); const f = await box(ana, '#fire'); await ana.mouse.move(f.x + f.width / 2, f.y + f.height / 2); await ana.mouse.down(); await tv.waitForFunction(() => __sofa.GAMES.tanks.shots.some(s => !s.foe), null, { timeout: 3000 }); await tv.waitForTimeout(2500); await ana.mouse.up();
      check(await tv.evaluate(() => __sofa.GAMES.tanks.cells.reduce((a, k) => a + (k === 1), 0)) < n0, 'fire button shoots, biscuit walls break');
      await tv.waitForTimeout(3500); await tv.evaluate(() => { const g = __sofa.GAMES.tanks; ['shield', 'twin', 'fort', 'cut', 'more'].forEach((k, i) => g.gifts.push({ k, x: 390 + i * 180, y: 390, t: 12 })); }); await tv.waitForTimeout(80); await shot(tv, 'tanks');
      // whole games with simple robots in place of the players, faster than real time
      const r = await tv.evaluate(() => { const g = __sofa.GAMES.tanks, ps = [...__sofa.players.values()], out = { levels: 0, stuck: 0, wall: 0 }; const inWall = t => { for (const x of [-25, 0, 25]) for (const y of [-25, 0, 25]) { const k = g.cell(t.x + x, t.y + y); if (k && k !== 4) return true; } return false; };
        g.total = 5; g.spare = 60; let n = 0, last = 0; while (__sofa.state === 'play' && n++ < 200000) { if (g.no > out.levels) { out.levels = g.no; last = n; } if (n - last > 40000) { out.stuck = 1; break; }
          if (n % 12 === 0) for (const p of ps) { const t = p.tank; if (!t || t.dead) continue; const e = [...g.foes].sort((a, b) => Math.hypot(a.x - t.x, a.y - t.y) - Math.hypot(b.x - t.x, b.y - t.y))[0]; t.fire = 1; if (!e) { t.go = 0; continue; } const dx = e.x - t.x, dy = e.y - t.y; t.go = Math.random() < .2 ? 1 + (Math.random() * 4 | 0) : (Math.abs(dx) < 24 || (Math.abs(dy) > 24 && Math.abs(dy) < Math.abs(dx))) ? (dy > 0 ? 3 : 1) : (dx > 0 ? 2 : 4); }
          g.cookies = 3; g.step(1 / 30); if (n % 5 === 0) for (const t of g.all()) if (!(t.born > 0) && inWall(t) && !g.fort) out.wall++; }
        return { ...out, state: __sofa.state, title: document.getElementById('endT').textContent, sub: document.getElementById('endS').textContent, secs: n / 30 | 0 }; });
      check(r.state === 'end' && r.levels === 5 && !r.stuck && !r.wall, 'Crumb Patrol: all five levels can be played to the end, nobody inside a wall ' + JSON.stringify(r)); await tv.waitForTimeout(200); await shot(tv, 'tanks-end'); await goLobby();
      await bartek.setViewportSize({ width: 412, height: 915 }); await play('Crumb Patrol'); await tv.waitForFunction(() => __sofa.GAMES.tanks.phase === 'play', null, { timeout: 20000 });
      const alone = await tv.evaluate(() => { const g = __sofa.GAMES.tanks, over = g.over, out = []; for (let i = 0; i < 15; i++) { let end = false; g.over = () => { end = true; }; g.start(); let n = 0; while (!end && n++ < 60000) g.step(1 / 30); out.push(n / 30 | 0); } g.over = over; g.start(); return out.sort((a, b) => a - b); }); check(alone[7] > 25, 'an unguarded jar lasts about ' + alone[7] + ' s (' + alone[0] + ' to ' + alone[14] + ')');
      const l = await tv.evaluate(() => { const g = __sofa.GAMES.tanks; let n = 0; while (__sofa.state === 'play' && n++ < 60000) g.step(1 / 30); return [__sofa.state, g.cookies, n / 30 | 0]; }); check(l[0] === 'end', 'if nobody defends, the vacuums win after ' + l[2] + ' s of play'); await goLobby();
      const maps = await tv.evaluate(() => { const g = __sofa.GAMES.tanks, bad = []; for (let m = 0; m < 5; m++) { g.no = m; g.total = 5; g.level(); const c = g.cells, seen = new Set, q = [0], ok = (i, j) => i >= 0 && j >= 0 && i < 26 && j < 13 && ![2, 3].includes(c[j * 104 + i * 2]); while (q.length) { const v = q.pop(); if (seen.has(v)) continue; const i = v % 26, j = v / 26 | 0; if (!ok(i, j)) continue; seen.add(v); if (i < 25) q.push(v + 1); if (i) q.push(v - 1); q.push(v + 26, v - 26); } for (const x of [9, 16, 7, 18, 5, 20, 3, 22]) if (!seen.has(12 * 26 + x)) bad.push([m + 1, x]); } return bad; });
      check(!maps.length, 'every start place on every map can be reached ' + JSON.stringify(maps));
    }

    if (want('clock')) {
      await play('On the Dot');
      for (let r = 1; r <= 3; r++) {
        await tv.waitForFunction(r => { const g = __sofa.GAMES.clock; return g.no === r && g.phase === 'set'; }, r, { timeout: 40000 });
        const s = await tv.evaluate(() => { const g = __sofa.GAMES.clock; if (g.no === 1) { g.goal = 4; } else g.goal = 1.5; __sofa.speak('en'); return { by: g.by.name, goal: g.goal }; }), first = phones[['Ana', 'Bartek', 'Celia'].indexOf(s.by)];
        await first.waitForSelector('text="START"'); if (r === 1) { check((await Promise.all(phones.map(p => p.$('text="START"')))).filter(Boolean).length === 1, 'only one player can start the clock'); await shot(tv, 'clock-set'); await shot(first, 'phone-clock-start'); }
        // every phone taps by its own clock; the last player of round 2 never does
        const want = [0, .3, -.4], tap = phones.map((p, i) => r === 2 && i === 2 ? null : p.evaluate(async ms => { while (!document.querySelector('#swing') || document.querySelector('#swing').textContent !== 'STOP') await wait(2); const t = performance.now(); while (performance.now() - t < ms) await wait(2); document.querySelector('#swing').dispatchEvent(new PointerEvent('pointerdown', { bubbles: true })); }, (s.goal + want[i]) * 1000));
        await first.click('text="START"'); if (r === 1) { await tv.waitForTimeout(1000); await shot(tv, 'clock-run'); await shot(ana, 'phone-clock-stop'); check(!/\d[.,]\d/.test(await ana.textContent('#phone')) , 'the running time is not on the phone'); } await Promise.all(tap);
        await tv.waitForFunction(() => __sofa.GAMES.clock.paid && __sofa.GAMES.clock.phase === 'show', null, { timeout: 40000 });
        const res = await tv.evaluate(() => __sofa.GAMES.clock.list.map(q => [q.p.name, q.ms, q.pts])); check(res[0][0] === 'Ana' && res[0][2] === 3 && Math.abs(res[0][1] - s.goal * 1000) < 120 && res[1][0] === 'Bartek' && res[2][0] === 'Celia' && (r === 2 ? res[2][1] === null && res[2][2] === 0 : res[2][2] === 1), 'On the Dot round ' + r + ', target ' + s.goal + ' s: ' + JSON.stringify(res)); if (r === 1) await shot(tv, 'clock-show');
      }
      await tv.waitForSelector('#end:not([hidden])', { timeout: 30000 }); check(/Ana wins/.test(await tv.textContent('#endT')), 'On the Dot finished: ' + (await tv.$$eval('#endL li', l => l.map(x => x.textContent))).join(', ')); await goLobby();
    }

    if (want('tennis')) {
      await ana.click('.menu button:has-text("Tennis")'); await ana.click('text="3"');
      await play('Tennis', ana);
      await ana.click('text="Swing phone"'); await ana.evaluate(() => pose(0, 10)); await bartek.click('text="Swipe"');
      await tv.waitForFunction(() => __sofa.state === 'play');
      check(await celia.isVisible('text=You play in the next match'), 'third player waits with the chat open');
      await ana.evaluate(async () => { pose(0, 10); await wait(200); pose(60, 10); await wait(200); }); await tv.waitForTimeout(250);
      const yaw = await tv.evaluate(() => __sofa.GAMES.tennis.side[0].yaw); check(yaw > .8, 'racket follows the phone (' + yaw.toFixed(2) + ' rad)');
      /* a swing with a slow backswing the other way first; dir -1 left, 0 up, 1 right */
      const swing = dir => ana.evaluate(async dir => { const go = async (a0, b0, a1, b1, ms) => { const t = performance.now(); let k = 0; while (k < 1) { k = Math.min(1, (performance.now() - t) / ms); pose(a0 + (a1 - a0) * k, b0 + (b1 - b0) * k); await wait(10); } };
        const A = dir * 45, B = dir ? 10 : -35; await go(0, 10, A, B, 260); await go(A, B, -A, dir ? 25 : 60, 130); await wait(60); pose(0, 10); }, dir);
      const pad = await bartek.locator('#swing').boundingBox();
      const swipe = async dir => { const x = pad.x + pad.width / 2, y = pad.y + pad.height * .7; await bartek.mouse.move(x, y); await bartek.mouse.down(); await bartek.mouse.move(x + dir * 45, y - 45); await bartek.mouse.move(x + dir * 130, y - 130); await bartek.mouse.up(); };
      const seen = []; let n = 0, best = 0; const stop = Date.now() + 240000;
      while (await state() === 'play' && Date.now() < stop) {
        const early = [.42, .26, .34][n % 3], dir = [-1, 1, 0, 1, -1][n % 5];
        const s = await tv.evaluate(async early => { const g = __sofa.GAMES.tennis, t0 = performance.now();
          while (performance.now() - t0 < 4000) { if (__sofa.state !== 'play') return null; if (g.phase === 'serve' && g.t > .9) return { who: g.server.p.name, serve: 1, n: 0 };
            if (g.phase === 'fly' && !g.rec.queued && g.t >= g.shot.T2 - early && g.t < g.shot.T2) return { who: g.rec.p.name, n: g.n }; await wait(8); } return null; }, early);
        if (!s) continue; best = Math.max(best, s.n); if (n > 24 && !s.serve) { await tv.waitForTimeout(500); continue; }
        await (s.who === 'Ana' ? swing(dir) : swipe(dir));
        const g = await tv.evaluate(async n => { const g = __sofa.GAMES.tennis, t = performance.now(); while (g.n <= n && performance.now() - t < 700) await wait(8); return g.n > n && g.phase === 'fly' ? { side: g.shot.lx * -g.rec.s } : null; }, s.n);
        if (g) seen.push([s.who, dir, g.side]); n++;
        if (n === 5) { await shot(tv, 'tennis'); await shot(bartek, 'phone-tennis'); }
      }
      for (const who of ['Ana', 'Bartek']) { const avg = d => { const l = seen.filter(q => q[0] === who && q[1] === d).map(q => q[2]); return l.length ? { n: l.length, min: Math.min(...l), max: Math.max(...l) } : null; }, L = avg(-1), M = avg(0), R = avg(1);
        const f = q => q ? `${q.n} hits ${q.min.toFixed(1)} to ${q.max.toFixed(1)}` : 'none'; check(L && R && L.max < -1 && R.min > 1 && (!M || (M.min > -1.2 && M.max < 1.2)), `${who} ${who === 'Ana' ? 'swinging' : 'swiping'}: left ${f(L)}, up ${f(M)}, right ${f(R)} metres from the middle`); }
      console.log('     swings', n, 'hits', seen.length, 'longest rally', best);
      await tv.waitForSelector('#end:not([hidden])', { timeout: 60000 }); check(/wins!/.test(await tv.textContent('#endT')), 'Tennis finished: ' + await tv.textContent('#endT') + ' ' + await tv.textContent('#endS'));
      await goLobby();
    }

    /* the three party games: everybody answers; the language changes in the middle */
    const answer = async (p, x) => { await p.waitForSelector('#g'); await p.fill('#g', x); await p.click('#phone form button:has-text("Send")'); };
    const vote = async p => { await p.waitForSelector('.menu button:not([disabled])'); const b = p.locator('.menu button:not([disabled])'); await b.nth(Math.random() * await b.count() | 0).click(); };
    const phase = (k, ph) => tv.waitForFunction(([k, ph]) => __sofa.GAMES[k].phase === ph, [k, ph], { timeout: 60000 });
    if (want('laugh')) {
      await play('Punchline Panic'); await ana.waitForSelector('text=SKIP this question');
      const q1 = await tv.evaluate(() => __sofa.GAMES.laugh.q.en); await ana.click('text=SKIP this question'); await celia.waitForSelector('text=(1/2)'); check(await tv.evaluate(() => __sofa.GAMES.laugh.q.en) === q1, 'one of three asks to skip: the question stays, everyone sees 1/2'); await shot(celia, 'phone-skip'); await celia.click('text=SKIP this question');
      await tv.waitForFunction(q => __sofa.GAMES.laugh.q.en !== q, q1); check(await tv.evaluate(() => __sofa.GAMES.laugh.no) === 1, 'the second one skips it: a new question, still round 1'); await celia.waitForSelector('text=(0/2)'); await answer(ana, 'My cat did it'); check(true, 'an answer sent during the countdown counts');
      await bartek.waitForSelector('#g'); await bartek.fill('#g', 'half a jo'); await shot(bartek, 'phone-write'); await tv.waitForFunction(() => __sofa.state === 'play');
      const q0 = await bartek.textContent('#phone h1'); await shot(tv, 'laugh-write'); await speak('pl');
      await bartek.waitForFunction(q => document.querySelector('#phone h1').textContent !== q, q0); check(await bartek.inputValue('#g') === 'half a jo', 'language change mid-round: question changes, typed text stays (' + await bartek.textContent('#phone h1') + ')');
      await shot(tv, 'laugh-write-pl'); await shot(bartek, 'phone-write-pl'); await speak('en');
      await answer(celia, 'A very long answer that goes on and on until the limit of it'); await tv.evaluate(() => { __sofa.GAMES.laugh.t = .6; }); await phase('laugh', 'pick');
      check(await tv.evaluate(() => __sofa.GAMES.laugh.cards.some(k => k.x === 'half a jo')), 'time ran out: the half-typed answer still counts');
      await ana.waitForSelector('text=(yours)'); await shot(tv, 'laugh-pick'); await shot(ana, 'phone-choose'); for (const p of phones) await vote(p);
      await phase('laugh', 'show');
      const at = f => tv.waitForFunction(f => { const g = __sofa.GAMES.laugh; return g.T - g.t > g[f] - .4; }, f, { timeout: 30000 }), pts = () => tv.evaluate(() => [...__sofa.players.values()].reduce((a, p) => a + p.score, 0));
      await at('turn'); const r1 = await tv.evaluate(() => { const g = __sofa.GAMES.laugh, n = g.T - g.t; return g.cards.every(k => n > k.name) && g.cards.every(k => n < k.vote); }); check(r1 && await pts() === 0 && await ana.isVisible('text=Look at the big screen'), 'results: all authors shown first, no votes or points yet'); await shot(tv, 'laugh-who'); await speak('pl');
      await tv.waitForFunction(() => __sofa.GAMES.laugh.paid, null, { timeout: 30000 }); await tv.waitForTimeout(200); check(await pts() >= 4, 'then the votes, then the points'); await shot(tv, 'laugh-show'); await speak('en');
      for (let i = 0; i < 2; i++) { await tv.evaluate(() => { __sofa.GAMES.laugh.t = 0; }); await phase('laugh', 'write'); await Promise.all(phones.map((p, k) => answer(p, 'answer ' + k))); await phase('laugh', 'pick'); for (const p of phones) await vote(p); await phase('laugh', 'show'); }
      await tv.waitForSelector('#end:not([hidden])', { timeout: 30000 }); check(true, 'Punchline Panic finished: ' + (await tv.$$eval('#endL li', l => l.map(x => x.textContent))).join(', ')); await goLobby();
    }
    if (want('fibs')) {
      await play('Fib Factory'); await tv.waitForFunction(() => __sofa.state === 'play'); const t = await tv.evaluate(() => __sofa.GAMES.fibs.truth);
      await answer(ana, 'The ' + t.en.toUpperCase()); await ana.waitForSelector('text=too close'); check(true, 'typing the real answer is refused'); await answer(ana, 'A purple moose'); await answer(bartek, 'spaghetti'); await answer(celia, 'Spaghetti!');
      await phase('fibs', 'pick'); check(await tv.evaluate(() => __sofa.GAMES.fibs.cards.length === 4 && __sofa.GAMES.fibs.cards.some(k => k.by.length === 2)), 'two equal lies become one card; four cards in all');
      const i = await tv.evaluate(() => __sofa.GAMES.fibs.cards.findIndex(k => k.real)); await ana.waitForSelector('.menu button:not([disabled])'); await ana.locator('.menu button').nth(i).click(); const j = await tv.evaluate(() => __sofa.GAMES.fibs.cards.findIndex(k => /purple/.test(k.x))); await shot(tv, 'fibs-pick'); for (const p of [bartek, celia]) { await p.waitForSelector('.menu button:not([disabled])'); await p.locator('.menu button').nth(j).click(); }
      await phase('fibs', 'show'); check(await tv.evaluate(() => [...__sofa.players.values()].map(p => p.score).join()) === '7,0,0', 'points: 3 for the truth and 2 for each of two fooled players'); await tv.waitForTimeout(6500); await shot(tv, 'fibs-show'); await speak('pl'); await tv.waitForTimeout(200); await shot(tv, 'fibs-show-pl'); await speak('en');
      for (let i = 0; i < 2; i++) { await tv.evaluate(() => { __sofa.GAMES.fibs.t = 0; }); await phase('fibs', 'write'); await Promise.all(phones.map((p, k) => answer(p, 'zzz ' + k))); await phase('fibs', 'pick'); for (const p of phones) await vote(p); await phase('fibs', 'show'); }
      await tv.waitForSelector('#end:not([hidden])', { timeout: 30000 }); check(true, 'Fib Factory finished: ' + (await tv.$$eval('#endL li', l => l.map(x => x.textContent))).join(', ')); await goLobby();
    }
    if (want('museum')) {
      await play('Museum of Nonsense');
      const doodle = async p => { const b = await p.locator('#ink').boundingBox(), at = (x, y) => [b.x + b.width * x, b.y + b.height * y]; const oval = async (x, y, rx, ry) => { await p.mouse.move(...at(x + rx, y)); await p.mouse.down(); for (let i = 1; i <= 16; i++) await p.mouse.move(...at(x + rx * Math.cos(i * .4), y + ry * Math.sin(i * .4))); await p.mouse.up(); };
        await oval(.5, .6, .22, .28); await oval(.5, .25, .12, .13); await p.click('.cols button >> nth=1'); await oval(.45, .22, .02, .02); await oval(.55, .22, .02, .02); await p.click('.cols button >> nth=2'); await oval(.5, .3, .05, .02); };
      for (const p of phones) await p.waitForSelector('#ink'); await tv.waitForFunction(() => __sofa.state === 'play'); { const w = await celia.textContent('#phone h1'), o = await ana.textContent('#phone h1'); await celia.click('text="SKIP"'); await celia.waitForFunction(w => document.querySelector('#phone h1').textContent !== w, w); check(await ana.textContent('#phone h1') === o, 'SKIP while drawing gives a new idea to that player only'); } await Promise.all(phones.map(doodle));
      const cols = await tv.evaluate(() => [...new Set([...__sofa.GAMES.museum.art.values()].flatMap(a => a.lines.map(l => l.c)))]); check(cols.length === 3, 'colours reach the big screen: ' + cols.join(' ')); await speak('pl'); await ana.waitForSelector('text="Gotowe"');
      check(await ana.evaluate(() => { const c = document.getElementById('ink'); return c.getContext('2d').getImageData(0, 0, c.width, c.height).data.some(v => v); }), 'language change while drawing keeps the drawing'); await shot(ana, 'phone-draw-pl'); await speak('en');
      await ana.click('text="Done"'); await tv.waitForTimeout(300); await shot(tv, 'museum-draw'); for (const p of [bartek, celia]) await p.click('text="Done"');
      for (let e = 0; e < 3; e++) { await phase('museum', 'write'); const who = await tv.evaluate(() => __sofa.GAMES.museum.now.p.name), other = phones.filter((_, i) => ['Ana', 'Bartek', 'Celia'][i] !== who); if (!e) await shot(tv, 'museum-write'); for (const [i, p] of other.entries()) await answer(p, ['my boss on holiday', 'soup with legs'][i]); await phase('museum', 'pick'); if (!e) await shot(tv, 'museum-pick'); for (const p of other) await vote(p); await phase('museum', 'show'); if (!e) { await tv.waitForTimeout(6500); await shot(tv, 'museum-show'); } await tv.evaluate(() => { __sofa.GAMES.museum.t = 0; }); }
      await tv.waitForSelector('#end:not([hidden])', { timeout: 30000 }); check(true, 'Museum of Nonsense finished: ' + (await tv.$$eval('#endL li', l => l.map(x => x.textContent))).join(', ')); await goLobby();
    }

    if (want('golf')) {
      await ana.click('.menu button:has-text("Mini Golf 3D")'); await ana.click('text="1"');
      await tv.click('#xmas'); await play('Mini Golf 3D', celia); await tv.waitForFunction(() => __sofa.state === 'play');
      const wrong = []; let turns = 0, followed = false, seen = new Set; const stop = Date.now() + 400000;
      while (await state() === 'play' && Date.now() < stop) {
        const s = await tv.evaluate(async () => { const g = __sofa.GAMES.golf, t = performance.now(); while (performance.now() - t < 20000) { if (__sofa.state !== 'play') return null; if (g.phase === 'aim' && g.idleT > .3) return { who: g.p.name, want: g.want, putt: g.putt, d: g.d }; await wait(30); } return null; });
        if (!s) continue;
        const p = phones[['Ana', 'Bartek', 'Celia'].indexOf(s.who)], motion = s.who !== 'Celia';
        await p.waitForSelector('#swing'); if (motion) { await p.evaluate(() => pose(0, -80)); await p.click('text="Swing phone"'); } else await p.click('text="Swipe"');
        if (!turns) { await shot(tv, 'golf-aim'); const a = await tv.evaluate(() => __sofa.GAMES.golf.aim); const b = await p.locator('text=Aim ▶').boundingBox(); await p.mouse.move(b.x + 20, b.y + 20); await p.mouse.down(); const c = await tv.waitForFunction(a => __sofa.GAMES.golf.aim > a + .05, a, { timeout: 5000 }).catch(() => 0); await p.mouse.up(); check(c, 'aim button turns the player'); const q = await p.locator('text=◀ Aim').boundingBox(); await p.mouse.move(q.x + 20, q.y + 20); await p.mouse.down(); await tv.waitForFunction(a => __sofa.GAMES.golf.aim <= a + .01, a); await p.mouse.up(); }
        const b = await p.locator('#swing').boundingBox(); await p.mouse.move(b.x + 150, b.y + 80); await p.mouse.down();
        if (motion) {
          const back = s.putt ? 3 + 57 * s.want ** (1 / 1.6) : 14 + 96 * s.want ** (1 / 1.2), w = s.putt ? 60 + Math.random() * 60 : 250 + Math.random() * 450;
          await p.evaluate(async back => { for (let i = 0; i <= 20; i++) { pose(0, -80 + back * i / 20); await wait(20); } await wait(250); }, back); const pull = await tv.evaluate(() => __sofa.GAMES.golf.pull); if (Math.abs(pull - s.want) > .06) wrong.push('shown ' + pull + ' for ' + s.want.toFixed(2));
          if (!followed) { const a = await tv.evaluate(() => __sofa.GAMES.golf.a); followed = true; check(a > 20, 'club follows the phone while the button is held (' + Math.round(a) + ' degrees)'); await shot(tv, 'golf-back'); await shot(p, 'phone-golf'); }
          await p.evaluate(async ([back, w]) => { const t = performance.now(); let a = back; while (a > -40 && document.getElementById('swing')) { a = back - (performance.now() - t) / 1000 * w; pose(0, -80 + a); await wait(12); } }, [back, w]);
        } else {
          const px = (s.putt ? 3 + 90 * s.want ** (1 / 1.6) : 14 + 120 * s.want ** (1 / 1.2)) / .7, w = s.putt ? 90 : 500;
          await p.mouse.move(b.x + 150, b.y + 80 + px, { steps: 6 });
          await p.evaluate(async ([x, y, px, w]) => { const e = document.getElementById('swing'), t = performance.now(); let a = px; while (a > -30 && e.isConnected) { a = px - (performance.now() - t) / 1000 * w / .7; e.dispatchEvent(new PointerEvent('pointermove', { clientX: x, clientY: y + a })); await wait(12); } }, [b.x + 150, b.y + 80, px, w]);
        }
        await p.mouse.up(); turns++;
        await tv.waitForTimeout(300); const g = await tv.evaluate(() => { const g = __sofa.GAMES.golf; return { ph: g.phase, used: g.used }; });
        if (g.ph === 'aim' && g.used == null) { console.log('     no hit from', s.who, JSON.stringify(s)); continue; }
        seen.add(s.who); console.log('     ' + s.who, s.putt ? 'putt' : 'shot', s.d.toFixed(1) + ' m, wanted', s.want.toFixed(2), 'got', (g.used || 0).toFixed(2)); if (Math.abs((g.used || 0) - s.want) > .06) wrong.push(`${s.who} wanted ${s.want.toFixed(2)} got ${(g.used || 0).toFixed(2)}`);
        if (turns === 3) await shot(tv, 'golf-ground'); if (turns === 1) { await tv.waitForTimeout(900); await shot(tv, 'golf-fly'); } if (s.putt && !seen.has('putt')) { seen.add('putt'); await shot(tv, 'golf-putt'); }
      }
      check(!wrong.length, 'every shot has the power of its backswing, at any swing speed ' + wrong.join('; '));
      check(seen.has('Ana') && seen.has('Bartek') && seen.has('Celia'), 'all three took turns, two by moving the phone and one by swiping');
      check(await state() === 'end', 'Golf finished: ' + await tv.textContent('#endT') + ' ' + (await tv.$$eval('#endL li', l => l.map(x => x.textContent))).join(', ')); await shot(tv, 'golf-end');
      await tv.click('#xmas'); await goLobby();
    }

    if (want('draw')) {
      await play('Sketchy');
      for (let r = 0; r < 3; r++) {
        let artist;
        for (let i = 0; !artist && i < 400; i++) { for (const p of phones) if (await p.$('#ink')) artist = p; if (!artist) await tv.waitForTimeout(100); }
        if (!r) { const w = await artist.textContent('#phone h1'); await artist.click('text="SKIP"'); await artist.waitForFunction(w => document.querySelector('#phone h1').textContent !== w, w); check(true, 'Sketchy: SKIP gives another word'); await artist.click('.cols button >> nth=1'); }
        const word = (await artist.textContent('#phone h1')).split(' / ')[0];
        const b = await artist.locator('#ink').boundingBox();
        await artist.mouse.move(b.x + 40, b.y + 40); await artist.mouse.down();
        await artist.mouse.move(b.x + 200, b.y + 150, { steps: 8 }); await artist.mouse.up();
        if (!r) { await tv.waitForFunction(() => __sofa.GAMES.draw.lines.length, null, { timeout: 2000 }); check(await tv.evaluate(() => __sofa.GAMES.draw.lines[0].c) === '#e5383b', 'drawing during the countdown reaches the big screen in its colour (' + await state() + ')'); await tv.waitForFunction(() => __sofa.state === 'play'); }
        if (r === 1) await artist.click('.cols button >> nth=2'); const [first, other] = phones.filter(p => p !== artist); await other.fill('#g', 'zzz'); await other.click('text="Guess"'); await first.fill('#g', word); await first.click('text="Guess"'); await other.waitForSelector('text=guessed it!'); if (!r) await shot(tv, 'sketchy');
        await artist.waitForSelector('text=It was');
        check(true, 'Sketchy round ' + (r + 1) + ': the first right guess ends it for everyone');
        await artist.waitForSelector('#ink', { state: 'detached' });
        await tv.waitForTimeout(5200);
      }
      await tv.waitForSelector('#end:not([hidden])', { timeout: 20000 });
      check(/Everyone/.test(await tv.textContent('#endT')), 'Sketchy finished');
      for (const p of phones) await p.click('.big:not(.go)'); await tv.waitForSelector('#again:visible'); check(true, 'Play again appears once everyone is ready');
      await goLobby();
    }

    if (want('reload')) { // phones come back by themselves
      await tv.reload();
      await tv.waitForFunction(() => document.querySelectorAll('#who button').length === 3, null, { timeout: 30000 });
      check(true, 'phones rejoined after the big screen was reloaded');
    }
    if (want('edge')) { // must stay last: phones leave here
      const first = await picker(); console.log('     picks after reload: ' + await first.evaluate(() => localStorage.getItem('sofa-name')));
      await first.click('.menu button:has-text("Mini Golf 3D")'); await first.click('text="5"');
      await play('Mini Golf 3D'); await tv.waitForFunction(() => __sofa.state === 'play');
      await tv.waitForTimeout(500); await shot(tv, 'golf-summer');
      const who = await tv.evaluate(() => __sofa.GAMES.golf.p.name), gone = phones[['Ana', 'Bartek', 'Celia'].indexOf(who)];
      await gone.close(); await tv.waitForFunction(w => __sofa.GAMES.golf.p.name !== w, who, { timeout: 20000 });
      check(true, 'golf: ' + who + ' left during their turn, the next player goes on');
      // all five holes, with slightly wrong swings, run faster than real time
      const sums = await tv.evaluate(() => { const g = __sofa.GAMES.golf, out = []; let n = 0, seen = {}; const land = []; for (let i = 0; i < 40; i++) { g.makeHills(); for (let k = 0; k < 60; k++) { const a = k / 60 * 6.283, d = Math.random() * 11; land.push(Math.abs(g.high(g.hx + Math.cos(a) * d, g.hz + Math.sin(a) * d))); } } seen.flat = Math.max(...land) === 0;
        while (__sofa.state === 'play' && n++ < 200000) { if (g.phase === 'aim' && g.no === 1 && !seen.wet) { seen.wet = 1; g.hit(.5, 0); } else if (g.phase === 'aim') g.hit(Math.min(1, Math.max(.02, g.want * (1 + (Math.random() - .5) * .16))), (Math.random() - .5) * .5); if (g.note) seen[g.note] = 1; g.step(.03); }
        return { state: __sofa.state, holes: g.total, rows: [...document.querySelectorAll('#endL li')].map(x => x.textContent), flat: seen.flat, notes: Object.keys(seen) }; });
      check(sums.flat, 'golf: 40 random courses, the green is always flat');
      check(sums.notes.some(n => /Splash/.test(n)), 'golf: a weak shot on hole 2 lands in the water and costs a shot');
      check(sums.state === 'end' && sums.holes === 5, 'golf: five holes played to the end: ' + sums.rows.join(', ') + ' [' + sums.notes.join(', ') + ']');
      await goLobby();
      const left = phones.filter(p => p !== gone);
      await (await (async () => { for (; ;) { for (const p of left) if (await p.$('.menu button:has-text("Fib Factory")')) return p; await tv.waitForTimeout(100); } })()).click('.menu button:has-text("Fib Factory")'); for (const p of left) await p.click('.big:not(.go)'); await tv.waitForSelector('#go:visible'); await tv.click('#go'); await tv.waitForFunction(() => __sofa.brief); await tv.waitForTimeout(1300); await tv.click('#stage'); check(await tv.evaluate(() => !__sofa.brief), 'a click on the big screen also closes the explanation'); await tv.waitForFunction(() => __sofa.state === 'play');
      for (const [i, p] of left.entries()) await answer(p, 'lie ' + i); await phase('fibs', 'pick'); check(await tv.evaluate(() => __sofa.GAMES.fibs.cards.length) === 4, 'party games work with two players: the computer adds answers'); await tv.click('#quit'); await left[1].close();
      await tv.waitForFunction(() => document.querySelectorAll('#who button').length === 1, null, { timeout: 45000 });
      const solo = left[0]; await solo.click('.menu button:has-text("Tennis")'); await solo.click('.big:not(.go)'); await tv.click('#go'); await tv.waitForFunction(() => __sofa.brief); await tv.waitForTimeout(1300); await tv.keyboard.press('Enter');
      await tv.waitForFunction(() => __sofa.state === 'play', null, { timeout: 20000 }); await shot(tv, 'tennis-solo');
      const r = await tv.evaluate(() => { const g = __sofa.GAMES.tennis, me = g.side.find(o => o.p); let n = 0, best = 0, plan = 0;
        while (__sofa.state === 'play' && n++ < 200000) { best = Math.max(best, g.n);
          if (g.phase === 'serve' && g.server === me && g.t > 1) g.swing(me, .4, 0);
          if (g.phase === 'fly' && g.rec === me) { if (plan !== g.shot) { plan = g.shot; plan.me = (Math.random() + Math.random() - 1) * .45; } if (g.t > plan.T2 + plan.me) g.swing(me, Math.random() * .7, Math.random() * 2 - 1); }
          g.step(.016); } return { s: __sofa.state, t: document.getElementById('endT').textContent, p: document.getElementById('endS').textContent, best }; });
      const late = await tv.evaluate(() => { const g = __sofa.GAMES.tennis, me = g.side.find(o => o.p), out = {}; for (const [k, now, lag] of [['early', -.2, 0], ['onTime', 0, 0], ['slowNet', .12, .12], ['late', .15, 0], ['veryLate', .25, .45]]) {
          g.phase = 'serve'; g.server = g.other(me); g.shot = null; g.n = 0; me.x = 0; g.hit(g.server, .4, 0, 0); const n = g.n; me.x = me.tx; g.t = g.shot.T2 + now; g.swing(me, .5, 0, Math.min(.15, lag)); if (g.phase === 'fly' && g.n === n) for (let i = 0; i < 20 && g.n === n && g.phase === 'fly'; i++) g.step(.016); out[k] = g.n > n; } return out; });
      check(late.early && late.onTime && late.slowNet && !late.late && !late.veryLate, 'tennis: no hit once the ball is behind the player; a slow connection is forgiven a little ' + JSON.stringify(late));
      check(r.s === 'end', 'alone in Tennis: a match against the computer ends: ' + r.t + ' ' + r.p + ', longest rally ' + r.best);
    }
    for (const p of [tv, ...phones]) if (!p.isClosed()) for (const k of await p.evaluate(() => [...__miss])) { errors.push('no Polish for: ' + k); console.log('FAIL no Polish for: ' + k); }
  } catch (e) { errors.push(e.message); console.log('FAIL', e.message, (e.stack.match(/play\.js:\d+/) || [''])[0]); }
  await browser.close();
  console.log(errors.length ? 'FAILED' : 'ALL PASSED');
  process.exit(errors.length ? 1 : 0);
})();
