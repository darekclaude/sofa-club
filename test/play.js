// Plays every game with one simulated big screen and three simulated phones,
// over a private relay on this machine. Needs Playwright with Chromium.
// Run: cd test && npm install && npm test        (all games)
//      npm test -- golf rally                     (only these: lobby coins paint rally golf draw reload edge)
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
      window.__BROKERS = [b];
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
      await shot(ana, 'phone-joystick');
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
        const s = await tv.evaluate(() => { const g = __sofa.GAMES.paint; return { it: g.items.map(q => [q.x, q.y]), ps: [...__sofa.players.values()].map(p => [p.x, p.y, p.fx && p.fx.k]) }; });
        for (const [i, p] of phones.entries()) {
          const [x, y, fx] = s.ps[i]; if (fx) got.add(fx);
          const t = s.it.sort((a, b) => Math.hypot(a[0] - x, a[1] - y) - Math.hypot(b[0] - x, b[1] - y))[0] || [800 + Math.random() * 900 - 450, 390]; const d = Math.hypot(t[0] - x, t[1] - y) || 1;
          await p.mouse.move(pads[i].x + 180 + (t[0] - x) / d * 60, pads[i].y + 200 + (t[1] - y) / d * 60).catch(() => {});
        }
        if (++snap === 40) await shot(tv, 'paint');
        await tv.waitForTimeout(60);
      }
      for (const p of phones) await p.mouse.up();
      const rows = await tv.$$eval('#endL li', l => l.map(x => x.textContent)), sum = rows.reduce((a, r) => a + parseFloat(r.match(/([\d.]+)%$/)[1]), 0);
      check(rows.length === 4 && Math.abs(sum - 100) < .3, 'Paint Party: ' + rows.join(', ') + ' (adds up to ' + sum.toFixed(1) + ')'); await shot(tv, 'paint-end');
      check(got.size > 0, 'brush power-ups picked up: ' + [...got].join(', '));
      // rules checked directly: brush sizes and painting over
      const rule = await tv.evaluate(() => { const g = __sofa.GAMES.paint, [a, b] = [...__sofa.players.values()]; g.start(); const n = r => { g.grid.fill(-1); g.cnt = []; g.dab(a, 800, 400, r); return g.cnt[a.n]; };
        const o = [n(36), n(72), n(18)]; n(72); const before = g.cnt[a.n]; g.dab(b, 800, 400, 36); return { o, over: before - g.cnt[a.n] === g.cnt[b.n] }; });
      check(rule.o[1] > rule.o[0] * 3.5 && rule.o[2] < rule.o[0] / 3 && rule.over, 'big and tiny brush sizes, painting over another colour');
      await goLobby();
    }

    if (want('rally')) {
      await ana.click('.menu button:has-text("Rally 3D")'); await ana.click('text="3"');
      await play('Rally 3D', ana);
      for (const p of [ana, bartek]) { await p.click('text="Swing phone"'); await p.evaluate(() => pose(0, 10)); }
      await tv.waitForFunction(() => __sofa.state === 'play');
      check(await celia.isVisible('text=You play in the next match'), 'third player waits with the chat open');
      // Ana turns the phone 60 degrees left: the racket should follow
      await ana.evaluate(async () => { pose(0, 10); await wait(200); pose(60, 10); await wait(200); }); await tv.waitForTimeout(250);
      const yaw = await tv.evaluate(() => __sofa.GAMES.rally.side[0].yaw); check(yaw > .8, 'racket follows the phone (' + yaw.toFixed(2) + ' rad)');
      const lands = {}; let n = 0, best = 0; const stop = Date.now() + 200000; let pic = 0;
      while (await state() === 'play' && Date.now() < stop) {
        const s = await tv.evaluate(async want => { const g = __sofa.GAMES.rally, t0 = performance.now(); // wait for the moment to swing
          while (performance.now() - t0 < 4000) { if (__sofa.state !== 'play') return null; if (g.phase === 'serve' && g.t > .9) return { who: g.server.p.name, serve: 1 };
            if (g.phase === 'fly' && !g.shot.out && g.t >= g.shot.T2 + want) return { who: g.rec.p.name, n: g.n }; await wait(8); } return null; }, [-.25, 0, .15][n % 3]);
        if (!s) continue; if (n > 26 && !s.serve) { await tv.waitForTimeout(300); continue; } best = Math.max(best, s.n || 0);
        await (s.who === 'Ana' ? ana : bartek).evaluate(async () => { push(28); await wait(25); push(38); await wait(35); push(30); });
        await tv.waitForTimeout(130); const g = await tv.evaluate(() => { const g = __sofa.GAMES.rally; return { ph: g.phase, side: g.rec ? g.shot.lx * -g.rec.s : 0, n: g.n }; });
        if (!s.serve && g.ph === 'fly' && g.n > s.n) (lands[n % 3] = lands[n % 3] || []).push(g.side); n++;
        if (n === 5) { await shot(tv, 'rally'); await shot(bartek, 'phone-rally'); }
      }
      const avg = k => (lands[k] || []).reduce((a, b) => a + b, 0) / (lands[k] || []).length;
      console.log('     where the ball went (- left, + right): early', avg(0).toFixed(1), ' on time', avg(1).toFixed(1), ' late', avg(2).toFixed(1), ' longest rally', best);
      check(avg(0) < avg(2) - 1.5, 'early swing goes left, late swing goes right');
      await tv.waitForSelector('#end:not([hidden])', { timeout: 60000 }); check(/wins!/.test(await tv.textContent('#endT')), 'Rally finished: ' + await tv.textContent('#endT') + ' ' + await tv.textContent('#endS'));
      await goLobby();
    }

    if (want('golf')) {
      await ana.click('.menu button:has-text("Mini Golf 3D")'); await ana.click('text="1"');
      await tv.click('#xmas'); await play('Mini Golf 3D', celia); await tv.waitForFunction(() => __sofa.state === 'play');
      let turns = 0, followed = false, seen = new Set; const stop = Date.now() + 400000;
      while (await state() === 'play' && Date.now() < stop) {
        const s = await tv.evaluate(async () => { const g = __sofa.GAMES.golf, t = performance.now(); while (performance.now() - t < 20000) { if (__sofa.state !== 'play') return null; if (g.phase === 'aim' && g.idleT > .3) return { who: g.p.name, want: g.want, putt: g.putt, d: g.d }; await wait(30); } return null; });
        if (!s) continue;
        const p = phones[['Ana', 'Bartek', 'Celia'].indexOf(s.who)], motion = s.who !== 'Celia';
        await p.waitForSelector('#swing'); if (motion) { await p.evaluate(() => pose(0, -80)); await p.click('text="Swing phone"'); } else await p.click('text="Swipe"');
        if (!turns) { await shot(tv, 'golf-aim'); const a = await tv.evaluate(() => __sofa.GAMES.golf.aim); const b = await p.locator('text=Aim ▶').boundingBox(); await p.mouse.move(b.x + 20, b.y + 20); await p.mouse.down(); const c = await tv.waitForFunction(a => __sofa.GAMES.golf.aim > a + .05, a, { timeout: 5000 }).catch(() => 0); await p.mouse.up(); check(c, 'aim button turns the player'); const q = await p.locator('text=◀ Aim').boundingBox(); await p.mouse.move(q.x + 20, q.y + 20); await p.mouse.down(); await tv.waitForFunction(a => __sofa.GAMES.golf.aim <= a + .01, a); await p.mouse.up(); }
        const b = await p.locator('#swing').boundingBox(); await p.mouse.move(b.x + 150, b.y + 80); await p.mouse.down();
        if (motion) {
          const w = s.putt ? 10 + s.want * 260 : 90 + s.want * 620, back = s.putt ? 40 : 110;
          await p.evaluate(async back => { for (let i = 0; i <= 20; i++) { pose(0, -80 + back * i / 20); await wait(20); } await wait(250); }, back);
          if (!followed) { const a = await tv.evaluate(() => __sofa.GAMES.golf.a); followed = true; check(a > 60, 'club follows the phone while the button is held (' + Math.round(a) + ' degrees)'); await shot(tv, 'golf-back'); await shot(p, 'phone-golf'); }
          await p.evaluate(async ([back, w]) => { const t = performance.now(); let a = back; while (a > -40 && document.getElementById('swing')) { a = back - (performance.now() - t) / 1000 * w; pose(0, -80 + a); await wait(12); } }, [back, w]);
        } else {
          const w = s.putt ? 10 + s.want * 420 : 90 + s.want * 900, px = s.putt ? 60 : 150;
          await p.mouse.move(b.x + 150, b.y + 80 + px, { steps: 6 });
          await p.evaluate(async ([x, y, px, w]) => { const e = document.getElementById('swing'), t = performance.now(); let a = px; while (a > -30 && e.isConnected) { a = px - (performance.now() - t) / 1000 * w / .7; e.dispatchEvent(new PointerEvent('pointermove', { clientX: x, clientY: y + a })); await wait(12); } }, [b.x + 150, b.y + 80, px, w]);
        }
        await p.mouse.up(); turns++;
        await tv.waitForTimeout(300); const g = await tv.evaluate(() => { const g = __sofa.GAMES.golf; return { ph: g.phase, used: g.used }; });
        if (g.ph === 'aim' && g.used == null) { console.log('     no hit from', s.who, JSON.stringify(s)); continue; }
        seen.add(s.who); console.log('     ' + s.who, s.putt ? 'putt' : 'shot', s.d.toFixed(1) + ' m, wanted', s.want.toFixed(2), 'got', (g.used || 0).toFixed(2));
        if (turns === 1) { await tv.waitForTimeout(900); await shot(tv, 'golf-fly'); } if (s.putt && !seen.has('putt')) { seen.add('putt'); await shot(tv, 'golf-putt'); }
      }
      check(seen.has('Ana') && seen.has('Bartek') && seen.has('Celia'), 'all three took turns, two by moving the phone and one by swiping');
      check(await state() === 'end', 'Golf finished: ' + await tv.textContent('#endT') + ' ' + (await tv.$$eval('#endL li', l => l.map(x => x.textContent))).join(', ')); await shot(tv, 'golf-end');
      await tv.click('#xmas'); await goLobby();
    }

    if (want('draw')) {
      await play('Sketchy');
      for (let r = 0; r < 3; r++) {
        let artist;
        for (let i = 0; !artist && i < 400; i++) { for (const p of phones) if (await p.$('#ink')) artist = p; if (!artist) await tv.waitForTimeout(100); }
        const word = (await artist.textContent('#phone h1')).split(' / ')[0];
        const b = await artist.locator('#ink').boundingBox();
        await artist.mouse.move(b.x + 40, b.y + 40); await artist.mouse.down();
        await artist.mouse.move(b.x + 200, b.y + 150, { steps: 8 }); await artist.mouse.up();
        if (!r) { await tv.waitForFunction(() => __sofa.GAMES.draw.lines.length, null, { timeout: 2000 }); check(true, 'drawing during the countdown reaches the big screen (' + await state() + ')'); await tv.waitForFunction(() => __sofa.state === 'play'); }
        for (const p of phones) if (p !== artist) { await p.fill('#g', word); await p.click('text="Guess"'); }
        await artist.waitForSelector('text=It was');
        check(true, 'Sketchy round ' + (r + 1) + ' drawn and guessed');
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
      const sums = await tv.evaluate(() => { const g = __sofa.GAMES.golf, out = []; let n = 0, seen = {};
        while (__sofa.state === 'play' && n++ < 200000) { if (g.phase === 'aim' && g.no === 1 && !seen.wet) { seen.wet = 1; g.hit(.5, 0); } else if (g.phase === 'aim') g.hit(Math.min(1, Math.max(.02, g.want * (1 + (Math.random() - .5) * .16))), (Math.random() - .5) * .5); if (g.note) seen[g.note] = 1; g.step(.03); }
        return { state: __sofa.state, holes: g.total, rows: [...document.querySelectorAll('#endL li')].map(x => x.textContent), notes: Object.keys(seen) }; });
      check(sums.notes.some(n => /Splash/.test(n)), 'golf: a weak shot on hole 2 lands in the water and costs a shot');
      check(sums.state === 'end' && sums.holes === 5, 'golf: five holes played to the end: ' + sums.rows.join(', ') + ' [' + sums.notes.join(', ') + ']');
      await goLobby();
      const left = phones.filter(p => p !== gone); await left[1].close();
      await tv.waitForFunction(() => document.querySelectorAll('#who button').length === 1, null, { timeout: 45000 });
      const solo = left[0]; await solo.click('.menu button:has-text("Rally 3D")'); await solo.click('.big:not(.go)'); await tv.click('#go');
      await tv.waitForFunction(() => __sofa.state === 'play', null, { timeout: 20000 }); await shot(tv, 'rally-solo');
      const r = await tv.evaluate(() => { const g = __sofa.GAMES.rally, me = g.side.find(o => o.p); let n = 0, best = 0, plan = 0;
        while (__sofa.state === 'play' && n++ < 200000) { best = Math.max(best, g.n);
          if (g.phase === 'serve' && g.server === me && g.t > 1) g.swing(me, .4, 0, 0);
          if (g.phase === 'fly' && g.rec === me) { if (plan !== g.shot) { plan = g.shot; plan.me = (Math.random() + Math.random() - 1) * .4; } if (g.t > plan.T2 + plan.me) g.swing(me, Math.random() * .7, Math.random() - .5, 0); }
          g.step(.016); } return { s: __sofa.state, t: document.getElementById('endT').textContent, p: document.getElementById('endS').textContent, best }; });
      check(r.s === 'end', 'alone in Rally: a match against the computer ends: ' + r.t + ' ' + r.p + ', longest rally ' + r.best);
    }
  } catch (e) { errors.push(e.message); console.log('FAIL', e.message, (e.stack.match(/play\.js:\d+/) || [''])[0]); }
  await browser.close();
  console.log(errors.length ? 'FAILED' : 'ALL PASSED');
  process.exit(errors.length ? 1 : 0);
})();
