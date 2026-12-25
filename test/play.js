// Plays all three games with one simulated big screen and three simulated phones,
// over a private relay on this machine. Needs Playwright with Chromium.
// Run: cd test && npm install && npm test
const http = require('http'), fs = require('fs'), path = require('path');
const { WebSocketServer, createWebSocketStream } = require('ws');
const aedes = require('aedes')();
const { chromium } = require('playwright');

const page0 = fs.readFileSync(path.join(__dirname, '../site/index.html'));
const errors = [];
const check = (ok, what) => { console.log((ok ? 'ok   ' : 'FAIL ') + what); if (!ok) errors.push(what); };

(async () => {
  const web = http.createServer((q, r) => { r.setHeader('content-type', 'text/html'); r.end(page0); });
  await new Promise(r => web.listen(0, '127.0.0.1', r));
  const mq = http.createServer();
  new WebSocketServer({ server: mq, handleProtocols: () => 'mqtt' })
    .on('connection', s => aedes.handle(createWebSocketStream(s)));
  await new Promise(r => mq.listen(0, '127.0.0.1', r));
  const base = `http://127.0.0.1:${web.address().port}/`;
  const relay = `ws://127.0.0.1:${mq.address().port}`;

  const browser = await chromium.launch();
  const open = async (url, opts) => {
    const ctx = await browser.newContext(opts);
    await ctx.route(u => !u.href.startsWith(base), r => r.abort()); // no fonts from the internet
    await ctx.addInitScript(b => { window.__BROKERS = [b]; }, relay);
    const p = await ctx.newPage();
    p.on('pageerror', e => { console.log('page error', e.message); errors.push(e.message); });
    await p.goto(url);
    return p;
  };
  try {
    const tv = await open(base, { viewport: { width: 1280, height: 720 } });
    await tv.waitForFunction(() => /#[A-Z]{12}$/.test(document.getElementById('url').textContent));
    const url = await tv.textContent('#url');
    const phones = [];
    for (const name of ['Ana', 'Bartek', 'Celia']) {
      const p = await open(url, { viewport: { width: 412, height: 915 }, hasTouch: true, isMobile: true });
      await p.fill('#nm', name); await p.click('#phone button');
      await p.waitForSelector('text=Say hi'); phones.push(p);
    }
    await tv.waitForFunction(() => document.querySelectorAll('#who i').length === 3);
    check(true, 'three phones joined from the link in the QR code');

    // Coin Rush, started from the first phone, steered by dragging
    await phones[0].click('text=Coin Rush');
    await Promise.all(phones.map(p => p.waitForSelector('.pad', { timeout: 15000 })));
    await tv.waitForTimeout(5000);
    for (let i = 0; i < 24; i++) await Promise.all(phones.map(async (p, k) => {
      const b = await p.locator('.pad').boundingBox(), a = i * 0.9 + k * 2;
      await p.mouse.move(b.x + b.width / 2 + Math.cos(a) * 130, b.y + b.height / 2 + Math.sin(a) * 130);
      if (!i) await p.mouse.down();
      await p.waitForTimeout(500);
    }));
    for (const p of phones) await p.mouse.up();
    await tv.waitForSelector('#end:not([hidden])', { timeout: 90000 });
    const coins = await tv.textContent('#endT');
    check(/Team total: [1-9]/.test(coins), 'Coin Rush: ' + coins);

    // Rally, tapping when told to
    await tv.click('#back'); await tv.click('[data-g=rally]');
    let hits = 0; const stop = Date.now() + 25000;
    const tap = phones.map(async p => {
      while (Date.now() < stop) {
        const on = await p.$('#swing.on');
        if (on) { await p.waitForTimeout(2500 - 55 * hits++); await p.locator('#swing').dispatchEvent('pointerdown').catch(() => {}); }
        await p.waitForTimeout(40);
      }
    });
    await Promise.all(tap);
    await tv.waitForSelector('#end:not([hidden])', { timeout: 60000 });
    const rally = await tv.textContent('#endT');
    check(/Best effort: [1-9]/.test(rally), 'Rally: ' + rally);

    // Sketchy: each phone draws once, the others guess the word
    await tv.click('#back'); await tv.click('[data-g=draw]');
    await tv.waitForTimeout(6000); // the game ignores phones during the intro countdown
    for (let r = 0; r < 3; r++) {
      let artist;
      for (let i = 0; !artist && i < 400; i++) {
        for (const p of phones) if (await p.$('#ink')) artist = p;
        if (!artist) await tv.waitForTimeout(100);
      }
      const word = (await artist.textContent('#phone h1')).split(' / ')[0];
      const b = await artist.locator('#ink').boundingBox();
      await artist.mouse.move(b.x + 40, b.y + 40); await artist.mouse.down();
      await artist.mouse.move(b.x + 200, b.y + 150, { steps: 8 }); await artist.mouse.up();
      for (const p of phones) if (p !== artist) { await p.fill('#g', word); await p.click('text="Guess"'); }
      await artist.waitForSelector('text=It was');
      check(true, 'Sketchy round ' + (r + 1) + ' drawn and guessed');
      await artist.waitForSelector('#ink', { state: 'detached' });
      await tv.waitForTimeout(5200);
    }
    await tv.waitForSelector('#end:not([hidden])', { timeout: 20000 });
    check(/Everyone/.test(await tv.textContent('#endT')), 'Sketchy finished');

    // Reloading the big screen: phones come back by themselves
    tv.on('dialog', d => d.accept());
    await tv.reload();
    await tv.waitForFunction(() => document.querySelectorAll('#who i').length === 3, null, { timeout: 30000 });
    check(true, 'phones rejoined after the big screen was reloaded');
  } catch (e) { errors.push(e.message); console.log('FAIL', e.message); }
  await browser.close();
  console.log(errors.length ? 'FAILED' : 'ALL PASSED');
  process.exit(errors.length ? 1 : 0);
})();
