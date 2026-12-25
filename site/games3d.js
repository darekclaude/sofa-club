/* The two 3D games (Tennis and Mini Golf). Loaded by the big screen only; phones never download this. */
import * as T from './vendor/three.min.js';

const INK = 0x24103f;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * t;
const num = v => Number.isFinite(+v) ? +v : 0;
const mat = (color, o) => new T.MeshLambertMaterial({ color, ...o });
const mesh = (geo, m, x = 0, y = 0, z = 0, shadow = true) => { const o = new T.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = shadow; return o; };
/* same "random" numbers every time, so scenery does not jump around */
const seeded = s => () => (s = (s * 16807) % 2147483647) / 2147483647;

/* api: things the big screen lends to the games (see the call in index.html) */
export default function make(api) {
  let scene;
  const { canvas, c, text, pop, beep, send, live, players, finish, opt, tr, xmas, views, size } = api;
  const gl = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  gl.shadowMap.enabled = true;
  /* slow graphics chip: step the picture down (fewer pixels, then no shadows) until it runs smoothly */
  const LEVELS = [1.5, 1, .75, .5]; let level = 0, from = 0, count = 0;
  const quality = () => { gl.setPixelRatio(Math.min(devicePixelRatio || 1, LEVELS[level])); if (scene) scene.sun.castShadow = level < 2; };
  function watch(t, gap) { if (gap > 1500 || !from) { from = t + (from ? 0 : 700); count = 0; return; } if (t < from) return; count++;
    if (t - from < 1500) return; const fps = count / (t - from) * 1000; from = t; count = 0; if (fps < 38 && level < LEVELS.length - 1) { level++; quality(); from = 0; } }
  const fit = () => gl.setSize(innerWidth, innerHeight, false);
  addEventListener('resize', fit); fit();

  function newScene(sky, near, far, span) {
    if (scene) scene.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.material) { o.material.map?.dispose(); o.material.dispose(); } if (o.isInstancedMesh || o.isLight) o.dispose?.(); });
    scene = new T.Scene(); scene.background = new T.Color(sky); scene.fog = new T.Fog(sky, near, far);
    scene.add(new T.HemisphereLight(0xffffff, xmas() ? 0x8fa3d8 : 0x8a9a5b, xmas() ? 1.7 : 2.1));
    const sun = new T.DirectionalLight(xmas() ? 0xcfe0ff : 0xfff1d0, 2.2); sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -.0006;
    Object.assign(sun.shadow.camera, { left: -span, right: span, top: span, bottom: -span, near: 1, far: 120 });
    sun.place = (x, z) => { sun.position.set(x + 18, 40, z + 14); sun.target.position.set(x, 0, z); };
    sun.place(0, 0); scene.add(sun, sun.target);
    scene.sun = sun; from = 0; quality(); return scene;
  }
  /* flat ground layers: painted in order, never written to the depth buffer, so they cannot flicker */
  let layer = 0;
  function flat(geo, color, x = 0, z = 0) {
    const m = new T.Mesh(geo, mat(color, { depthWrite: false }));
    m.rotation.x = -Math.PI / 2; m.position.set(x, 0, z); m.receiveShadow = true; m.renderOrder = -1000 + layer++; scene.add(m); return m;
  }
  function trees(spots) {
    const n = spots.length, x = xmas(), M = new T.Matrix4(), Q = new T.Quaternion();
    const inst = (geo, color, y, k = 1) => { const m = new T.InstancedMesh(geo, mat(color), n); m.castShadow = true;
      spots.forEach(([a, b, s, up = 0], i) => m.setMatrixAt(i, M.compose(new T.Vector3(a, up + y * s, b), Q, new T.Vector3(s * k, s * k, s * k)))); m.frustumCulled = false; scene.add(m); };
    inst(new T.CylinderGeometry(.25, .35, 1.6, 7), 0x7a4a2b, .8);
    inst(new T.ConeGeometry(1.9, 2.6, 9), x ? 0x1f7a4d : 0x2f9e58, 2.6);
    inst(new T.ConeGeometry(1.45, 2.2, 9), x ? 0x238a57 : 0x37b065, 4);
    inst(new T.ConeGeometry(1, 1.9, 9), x ? 0xf4f9ff : 0x43c274, 5.3);
    if (!x) return;
    const r = seeded(77), balls = [0xff4d4d, 0xffd23f, 0x4cc9f0];
    balls.forEach((color, k) => { const m = new T.InstancedMesh(new T.SphereGeometry(.17, 8, 6), new T.MeshBasicMaterial({ color }), n * 5);
      for (let i = 0; i < n * 5; i++) { const [a, b, s, up = 0] = spots[i % n], h = 1.6 + r() * 3, w = 1.75 - (h - 1.6) * .42, t = r() * 6.3; m.setMatrixAt(i, M.compose(new T.Vector3(a + Math.cos(t) * w * s, up + h * s, b + Math.sin(t) * w * s), Q, new T.Vector3(s, s, s))); }
      m.frustumCulled = false; scene.add(m); });
    const star = new T.InstancedMesh(new T.OctahedronGeometry(.45), new T.MeshBasicMaterial({ color: 0xffd23f }), n);
    spots.forEach(([a, b, s, up = 0], i) => star.setMatrixAt(i, M.compose(new T.Vector3(a, up + 6.4 * s, b), Q, new T.Vector3(s, s, s)))); star.frustumCulled = false; scene.add(star);
  }
  function gift(x, z, s, color, ribbon) {
    const g = new T.Group(); g.position.set(x, 0, z); g.rotation.y = x;
    g.add(mesh(new T.BoxGeometry(s, s, s), mat(color), 0, s / 2, 0), mesh(new T.BoxGeometry(s * 1.03, s * 1.03, s * .2), mat(ribbon), 0, s / 2, 0), mesh(new T.BoxGeometry(s * .2, s * 1.03, s * 1.03), mat(ribbon), 0, s / 2, 0));
    scene.add(g);
  }
  /* smoothing that looks the same on fast and slow screens; tick() once per picture */
  let fdt = .016, ft = 0; const tick = () => { const t = performance.now(); watch(t, t - ft); fdt = Math.min(.1, (t - ft) / 1000); ft = t; }, ease = r => 1 - Math.exp(-fdt * r);
  /* a round character that looks towards -z */
  function person(color) {
    const g = new T.Group(), body = new T.Group(), skin = mat(color), dark = mat(INK);
    g.legs = [-1, 1].map(s => { const l = new T.Group(); l.position.set(s * .2, .5, 0); l.add(mesh(new T.CapsuleGeometry(.11, .3, 4, 8), dark, 0, -.25, 0)); g.add(l); return l; });
    body.add(mesh(new T.CapsuleGeometry(.44, .55, 8, 20), skin, 0, 1.12, 0));
    for (const s of [-1, 1]) body.add(mesh(new T.SphereGeometry(.12, 12, 10), mat(0xffffff), s * .16, 1.42, -.36), mesh(new T.SphereGeometry(.06, 10, 8), dark, s * .16, 1.42, -.46));
    if (xmas()) { const h = new T.Group(); h.position.set(0, 1.74, 0); h.rotation.x = .12;
      const tor = mesh(new T.TorusGeometry(.32, .1, 8, 18), mat(0xffffff)); tor.rotation.x = Math.PI / 2;
      h.add(tor, mesh(new T.ConeGeometry(.33, .62, 14), mat(0xd6263a), 0, .32, 0), mesh(new T.SphereGeometry(.12, 10, 8), mat(0xffffff), 0, .68, 0)); body.add(h); }
    else { const cap = mesh(new T.CylinderGeometry(.445, .445, .12, 20), mat(0xfffaf2), 0, 1.6, 0); body.add(cap); }
    g.body = body; g.add(body); scene.add(g); return g;
  }
  const run = (g, dist, speed) => { g.stride = (g.stride || 0) + dist * 3.2; const a = Math.min(1, speed / 3) * .9; g.legs.forEach((l, i) => l.rotation.x = Math.sin(g.stride + i * Math.PI) * a); g.body.position.y = Math.abs(Math.sin(g.stride)) * .06 * Math.min(1, speed); };
  function render(cam, x, w) {
    const h = innerHeight, W = innerWidth; cam.aspect = w * W / h; cam.updateProjectionMatrix();
    gl.setScissorTest(true); gl.setViewport(x * W, 0, w * W, h); gl.setScissor(x * W, 0, w * W, h); gl.render(scene, cam);
  }
  const chip = (t, x, y, s, color, al = 'center') => {           // readable label on top of the 3D picture
    c.font = `800 ${s}px "Baloo 2",ui-rounded,"Trebuchet MS",sans-serif`; const w = c.measureText(t).width + s * .9, l = al === 'left' ? x : al === 'right' ? x - w : x - w / 2;
    c.fillStyle = color || '#fffaf2'; c.beginPath(); c.roundRect(l, y - s * .72, w, s * 1.4, s * .6); c.fill(); text(t, l + w / 2, y + s * .04, s); };

  /* =====================================================================
     TENNIS for two, split screen. Characters run by themselves; the player swings.
     The direction of the swing decides where the ball goes, its speed decides how hard. Timing only decides whether
     you reach the ball and how clean the hit is, so a slow connection never changes the direction.
     A swing that comes a little early is kept and played when the ball arrives.
     ===================================================================== */
  const BASE = 12.1, HALF = 4.1, AIM = 3.6;        // AIM: metres from the middle for a full swing to the side
  const EARLY = .3, LATE = .08;                     // seconds around the perfect moment in which a swing counts; .08 s late = the ball is less than a metre past the player
  const LAG = .15;                                  // a swing may arrive this much later because of the connection, never more
  const tennis = {
    start() {
      const x = xmas(), s = newScene(x ? 0x27407a : 0x8fdcff, 45, 130, 22); layer = 0;
      flat(new T.PlaneGeometry(400, 400), x ? 0xeef5ff : 0x7ccf6b);
      flat(new T.PlaneGeometry(17, 34), x ? 0xa9344a : 0x2f9e6e); flat(new T.PlaneGeometry(HALF * 2, 23.8), x ? 0x2c7a5a : 0xff7a4d);
      const line = (w, h, a, b) => flat(new T.PlaneGeometry(w, h), 0xffffff, a, b);
      for (const k of [-1, 1]) { line(.09, 23.8, k * HALF, 0); line(HALF * 2 + .09, .12, 0, k * 11.9); line(HALF * 2, .08, 0, k * 6.4); } line(.08, 12.8, 0, 0);
      const net = mesh(new T.PlaneGeometry(10, .95, 40, 5), new T.MeshBasicMaterial({ color: 0xffffff, wireframe: true, transparent: true, opacity: .55 }), 0, .47, 0, false);
      s.add(net, mesh(new T.BoxGeometry(10, .1, .06), mat(0xffffff), 0, .97, 0), mesh(new T.CylinderGeometry(.07, .07, 1.1), mat(INK), -5, .55, 0), mesh(new T.CylinderGeometry(.07, .07, 1.1), mat(INK), 5, .55, 0));
      /* crowd */
      const r = seeded(5), cols = [0xffd23f, 0x4cc9f0, 0xff8fd0, 0x9be564, 0xb79bff, 0xffa94d], n = 132, crowd = new T.InstancedMesh(new T.SphereGeometry(.42, 10, 8), mat(0xffffff), n), M = new T.Matrix4();
      for (const k of [-1, 1]) for (let i = 0; i < 3; i++) s.add(mesh(new T.BoxGeometry(1.4, .8 + i * .8, 24), mat(x ? 0x3a5aa0 : 0xfffaf2), k * (11 + i * 1.4), .4 + i * .4, 0));
      for (let i = 0; i < n; i++) { const row = i % 3, k = i % 2 ? 1 : -1; M.makeTranslation(k * (11 + row * 1.4), 1.15 + row * .8, -11.3 + (i / 6 | 0) * 1.07 + r() * .3); crowd.setMatrixAt(i, M); crowd.setColorAt(i, new T.Color(cols[r() * 6 | 0])); }
      s.add(crowd); this.crowd = crowd;
      const spots = []; for (let i = 0; i < 46; i++) { const a = i / 46 * 6.283, d = 27 + r() * 14; spots.push([Math.cos(a) * d, Math.sin(a) * d * 1.15, 1 + r() * .8]); } trees(spots);
      if (x) for (const [a, b, z, col, rib] of [[7, 1, 1, 0xd6263a, 0xffd23f], [-7, -1, 1.2, 0x2f9e6e, 0xffffff], [7.4, -2.6, .8, 0x4cc9f0, 0xffffff], [-7.3, 3, .8, 0xffd23f, 0xd6263a]]) gift(a, b, z, col, rib);
      this.ball = mesh(new T.SphereGeometry(.17, 16, 12), new T.MeshBasicMaterial({ color: 0xe4ff3a })); s.add(this.ball);
      this.trail = [...Array(9)].map((_, i) => { const m = mesh(new T.SphereGeometry(.14 - i * .012, 8, 6), new T.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: .5 - i * .05 }), 0, -9, 0, false); s.add(m); return m; });
      this.ring = new T.Mesh(new T.RingGeometry(.85, 1, 40), new T.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: .9, side: T.DoubleSide })); s.add(this.ring);
      this.mark = flat(new T.RingGeometry(.42, .62, 32), 0xffffff); this.mark.receiveShadow = false; this.mark.material.transparent = true; this.mark.visible = false;
      this.cam = [0, 1].map(() => new T.PerspectiveCamera(50, 1, .2, 220));
      /* whoever has played least goes first */
      const two = live().sort((a, b) => (a.rallies || 0) - (b.rallies || 0) || a.n - b.n).slice(0, 2); two.forEach(p => p.rallies = (p.rallies || 0) + 1);
      this.need = opt('tennis', 'pts'); this.side = [0, 1].map(i => this.seat(two[i], i ? -1 : 1)); this.server = this.side[0]; this.toss();
    },
    seat(p, s) {
      const o = { p: p || null, s, x: 0, tx: 0, pts: 0, sw: 0, hand: 1, yaw: -.5, pitch: .2, name: p ? p.name : '', color: p ? p.color : '#d8d4e6' };
      const g = o.g = person(o.color); g.rotation.y = s > 0 ? 0 : Math.PI;
      const arm = o.arm = new T.Group(); arm.rotation.order = 'YXZ'; arm.position.set(0, 1.15, 0);
      const stick = mesh(new T.CapsuleGeometry(.09, .5, 4, 8), mat(o.color), 0, 0, -.6); stick.rotation.x = Math.PI / 2;
      const grip = mesh(new T.CylinderGeometry(.045, .045, .5), mat(INK), 0, 0, -1.05); grip.rotation.x = Math.PI / 2;
      const hoop = mesh(new T.TorusGeometry(.3, .045, 8, 24), mat(0xd6263a), 0, 0, -1.58); hoop.rotation.y = Math.PI / 2; hoop.scale.y = 1; 
      const web = mesh(new T.CircleGeometry(.29, 20), new T.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: .6, side: T.DoubleSide }), 0, 0, -1.58, false); web.rotation.y = Math.PI / 2;
      arm.add(stick, grip, hoop, web); g.body.add(arm); return o;
    },
    toss() { this.phase = 'serve'; this.t = 0; this.shot = null; this.rec = null; this.n = 0; for (const o of this.side) { o.tx = 0; o.queued = null; } this.server.tx = .6 * this.server.s; views(); },
    nm(o) { return o.name || tr('Computer'); },
    of(p) { return this.side.find(o => o.p === p); },
    other(o) { return this.side[o === this.side[0] ? 1 : 0]; },
    view(p) {
      const o = this.of(p); if (!o) return { v: 'wait', chat: 1, text: tr('{0} against {1}', this.nm(this.side[0]), this.nm(this.side[1])), sub: tr('You play in the next match.') };
      const mine = this.phase === 'serve' ? this.server === o : this.phase === 'fly' && this.rec === o;
      return { v: 'swing', on: mine, say: tr(this.phase === 'serve' && mine ? 'Your serve!\nSwing' : mine ? 'Your ball!\nSwing' : 'Get ready') };
    },
    leave(p) { const o = this.of(p); if (o) { o.p = null; o.name = ''; o.queued = null; if (this.rec === o) this.think(o); } if (!this.side.some(q => q.p)) this.idle = true; },
    join(p) { this.idle = false; const o = this.side.find(q => q.was === p.id); if (o) { o.p = p; o.name = p.name; } },
    msg(p, m) {
      const o = this.of(p); if (!o) return; o.was = p.id;
      if (m.t === 'pose') { o.yaw = clamp(num(m.y), -2, 2); o.pitch = clamp(num(m.e), -1.2, 1.4); }
      if (m.t === 'swing') this.swing(o, clamp(num(m.p), 0, 1), clamp(num(m.d), -1, 1), clamp(num(m.l) / 1000, 0, LAG));
    },
    /* p = how hard (0 to 1), d = where to (-1 left to 1 right, as the player sees it), lag = how old the swing is */
    swing(o, p, d, lag = 0) {
      if (this.phase === 'serve') { o.sw = 1; if (o === this.server && this.t > .5) { o.hand = 1; this.hit(o, p, d, 0); } return; }
      if (this.phase !== 'fly' || this.rec !== o) { o.sw = 1; return; }
      const q = this.shot, off = this.t - lag - q.T2;
      if (off < -EARLY) { o.sw = 1; if (off > -.8) this.say(o, 'Too early'); return; }
      if (off > LATE) { o.sw = 1; if (!q.late) { q.late = 1; this.say(o, 'Too late'); } return; }
      /* swinging to the left starts from the right side of the body, so the player steps to that side of the ball */
      if (Math.abs(d) > .35) { o.hand = d < 0 ? 1 : -1; o.tx = q.cx - .85 * o.s * o.hand; }
      o.queued = { p, d, off };                               // a newer swing replaces an older one: the backswing never counts
      if (this.t > q.T2 - .1) this.play(o);
    },
    play(o) { const k = o.queued; o.queued = null; if (Math.abs(o.x - this.shot.cx) > 2.4) { o.sw = 1; this.say(o, 'Out of reach'); return; } this.t = Math.min(this.t, Math.max(this.shot.T2 - .1, this.shot.T2 + k.off)); /* the ball leaves from where it was met, also when the swing arrived late */ this.hit(o, k.p, k.d, k.off); },
    think(r) { const far = Math.abs(this.shot.cx - r.x); r.plan = { off: -Math.random() * .2, miss: Math.random() < .04 + this.n * .012 + .4 * this.shot.p * Math.min(1, far / 5), p: .15 + Math.random() * .5 }; },
    at() { return this.shot ? this.pos(this.t) : [this.server.x + .75 * this.server.s, 1.25 + Math.abs(Math.sin(this.t * 3)) * .5, (BASE - .5) * this.server.s]; },
    pos(t) {
      const q = this.shot; if (t < q.T1) return [q.x + q.vx * t, Math.max(.17, q.y + q.vy * t - q.G / 2 * t * t), q.z + q.vz * t];
      const u = t - q.T1; return [q.lx + q.vx * .8 * u, Math.max(.17, q.vb * u - q.G / 2 * u * u), q.lz + q.vz * .72 * u];
    },
    hit(o, p, d, off) {
      const [x, y0, z] = this.at(), y = Math.max(.5, y0), good = off > -.13 && off < .07, serve = !this.shot;
      const lx = d * o.s * (serve ? 3 : AIM), lz = -o.s * (serve ? 6 + p * 2.5 : 6.3 + p * 4.2);
      const G = 11 + Math.min(16, this.n * .5);                // a long rally gets faster and faster
      let T1 = 1.35 - p * .5 - Math.min(.45, this.n * .018) - (serve ? 0 : good ? .08 : -.1), vy;
      for (; ; T1 += .04) { vy = (.17 - y + G / 2 * T1 * T1) / T1; const tn = T1 * z / (z - lz); if (y + vy * tn - G / 2 * tn * tn > 1.2 || T1 > 2.6) break; }
      const q = this.shot = { x, y, z, lx, lz, G, vx: (lx - x) / T1, vz: (lz - z) / T1, vy, T1, p }; q.vb = Math.abs(vy - G * T1) * .72;
      q.T2 = T1 + Math.max(.12, (-o.s * BASE - lz) / (q.vz * .72));
      this.t = 0; this.phase = 'fly'; this.n++; q.cx = this.pos(q.T2)[0];
      const r = this.rec = this.other(o); r.queued = o.queued = null; r.hand = Math.abs(q.cx - .85 * r.s - r.x) < Math.abs(q.cx + .85 * r.s - r.x) ? 1 : -1;
      if (!r.p) this.think(r);
      r.tx = q.cx - .85 * r.s * r.hand; o.tx = 0; o.sw = 1;
      this.mark.position.set(lx, 0, lz); this.mark.material.color.set(o.color);
      beep(good ? 880 : 560, .12, 'square', .1); if (o.p) { send(o.p, { t: 'buzz', ms: good ? 60 : 30 }); if (!serve) this.say(o, good ? 'Perfect!' : off < 0 ? 'A bit early' : 'A bit late'); }
      views();
    },
    say(o, t) { const { W } = size(); pop(this.solo() ? W / 2 : o === this.side[0] ? W / 4 : W * .75, 190, tr(t), '#fffaf2'); },
    solo() { return this.side.filter(o => o.p).length < 2; },
    point(o, why) {
      o.pts++; if (o.p) o.p.score = o.pts; this.phase = 'point'; this.wait = 1.9; this.why = why; this.last = o; this.party = 1; beep(o.p ? 700 : 220, .35);
      if (o.p) send(o.p, { t: 'buzz', ms: 120 }); this.server = this.other(this.server); views();
    },
    step(dt) {
      if (this.idle) return;
      this.t += dt; this.party = Math.max(0, (this.party || 0) - dt * .5);
      for (const o of this.side) {
        o.sw = Math.max(0, o.sw - dt * 2.7);
        const go = clamp(o.tx - o.x, -7.6 * dt, 7.6 * dt); o.x += go; run(o.g, Math.abs(go), Math.abs(go) / dt);
      }
      if (this.phase === 'serve') { const o = this.server; if (!o.p && this.t > 1.3) this.swing(o, .3, Math.random() - .5); else if (o.p && this.t > 15) this.swing(o, .2, 0); return; }
      if (this.phase === 'point') { this.wait -= dt; if (this.wait > 0) return; const w = this.side.find(o => o.pts >= this.need);
        if (w) return finish(() => [tr('{0} wins!', this.nm(w)), this.side.map(o => o.pts).join(' : '), this.side.map(o => ({ name: this.nm(o), v: o.pts }))]); return this.toss(); }
      const q = this.shot, r = this.rec; if (this.t > q.T1 && !q.b) { q.b = 1; beep(260, .06); }
      if (r.queued && this.t > q.T2 - .1) { this.play(r); if (this.rec !== r) return; }
      if (!r.p) { const k = r.plan; if (this.t > q.T2 + k.off && !k.done) { k.done = 1; if (!k.miss) this.swing(r, k.p, Math.random() * 1.6 - .8); else r.sw = 1; if (this.phase !== 'fly' || this.rec !== r) return; } }
      if (this.t > q.T2 + LATE + LAG) { const o = this.other(r); this.point(o, this.n === 1 ? 'Ace!' : 'Missed!'); }
    },
    draw() {
      tick(); const { W, H } = size(), b = this.at(), k17 = ease(17); this.ball.position.set(...b);
      for (let i = this.trail.length - 1; i > 0; i--) this.trail[i].position.copy(this.trail[i - 1].position); this.trail[0].position.set(...b);
      const near = this.phase === 'fly'; this.mark.visible = near && this.t < this.shot.T1 + .3; this.ring.visible = near;
      if (near) { const q = this.shot, e = this.pos(q.T2), k = clamp((q.T2 - this.t) / 1.2, 0, 1); this.ring.position.set(...e); this.ring.lookAt(e[0], e[1], e[2] + this.rec.s * 9); this.ring.scale.setScalar(.35 + k * 1.7); this.ring.material.color.set(q.T2 - this.t < .16 ? 0x9bff4d : 0xffffff); }
      for (const o of this.side) {
        o.g.position.set(o.x, 0, BASE * o.s + .35 * o.s); const q = 1 - o.sw;
        if (o.sw > 0) { const e = Math.min(1, q * 1.7); o.arm.rotation.y = o.hand * lerp(-1.9, 1.5, e * e * (3 - 2 * e)); o.arm.rotation.x = -.1 + e * .5; }
        else if (o.queued) { o.arm.rotation.y += (o.hand * -1.9 - o.arm.rotation.y) * k17; }     // arm back, waiting for the ball
        else { o.arm.rotation.y += (clamp(o.yaw, -1.9, 1.9) - .3 - o.arm.rotation.y) * k17; o.arm.rotation.x += (clamp(o.pitch, -.5, 1.2) - o.arm.rotation.x) * k17; }
      }
      this.crowd.position.y = Math.abs(Math.sin(performance.now() / 90)) * .35 * (this.party || 0);
      const solo = this.solo(), list = solo ? [this.side.find(o => o.p) || this.side[0]] : this.side;
      list.forEach((o, i) => { const m = this.cam[i]; m.fov = solo ? 42 : 52; m.position.set(o.x * .5, 4.7, o.s * 19.6); m.lookAt(o.x * .3, 1, -o.s * 3); render(m, i * .5, solo ? 1 : .5); });
      if (!solo) { c.fillStyle = '#24103f'; c.fillRect(W / 2 - 4, 0, 8, H); }
      if (solo) { const [a, z] = list[0] === this.side[0] ? this.side : [this.side[1], this.side[0]]; chip(this.nm(a) + '  ' + a.pts, W / 2 - 16, 54, 44, a.color, 'right'); chip(z.pts + '  ' + this.nm(z), W / 2 + 16, 54, 44, z.color, 'left'); }
      else this.side.forEach((o, i) => chip(this.nm(o) + '  ' + o.pts, W * (i ? .66 : .25), 54, 44, o.color));
      if (this.phase === 'point') { chip(tr(this.why), W / 2, H * .3, 84, '#ffd23f'); chip(tr('Point for {0}', this.nm(this.last)), W / 2, H * .3 + 105, 44, this.last.color); }
      if (this.phase === 'serve') chip(tr('{0} serves', this.nm(this.server)), W / 2, H * .3, 40);
      if (this.phase === 'fly' && this.n > 3) chip(tr('Rally: {0}', this.n), W / 2, H - 50, 34);
    }
  };

  /* =====================================================================
     GOLF: one shot each, in turns. The club follows the phone while the button is held.
     ===================================================================== */
  /* hole at x, len metres ahead; bend = how far the fairway curves; sand [x, ahead, radius]; water [x, ahead, half width, half length] */
  const HOLES = [
    { par: 3, len: 95, x: 0, bend: 0, sand: [[-13, 88, 5], [12, 100, 4]], water: [] },
    { par: 3, len: 120, x: 10, bend: 0, sand: [[24, 118, 5]], water: [[2, 68, 26, 13]] },
    { par: 4, len: 215, x: 32, bend: -30, sand: [[-22, 125, 7], [18, 208, 5]], water: [] },
    { par: 3, len: 75, x: -12, bend: 0, sand: [[-24, 72, 5], [0, 78, 4]], water: [[-34, 60, 12, 24]] },
    { par: 4, len: 250, x: -26, bend: 34, sand: [[-12, 236, 5], [30, 165, 6]], water: [[-22, 150, 22, 15]] }
  ];
  const CLUBS = [{ name: 'Wedge', max: 60, loft: 52 }, { name: 'Iron', max: 130, loft: 42 }, { name: 'Driver', max: 200, loft: 34 }], PUTT = { name: 'Putter', max: 24, loft: 0 };
  const g = 14, GREEN = 11, DRAG = { green: 2.2, fairway: 5, rough: 9, sand: 30 };
  const par = n => n > 0 ? '+' + n : n < 0 ? '−' + -n : tr('par');
  const WIND = .18, KICK = .5, TILT = .7;         // how much wind pushes the ball, and slopes turn a bounce and a roll
  const golf = {
    start() { this.no = -1; this.total = opt('golf', 'holes'); this.turnId = 0; for (const p of players.values()) p.golf = { sum: 0, st: 0, done: false }; this.order = live().sort(() => Math.random() - .5); this.hole(); },
    path(i) { const h = this.h, u = 1 - i; return [2 * u * i * h.bend + i * i * h.x, 2 * u * i * h.len * .55 + i * i * h.len]; },   // [x, metres ahead]
    hole() {
      this.no++; if (this.no >= this.total) {
        const rows = this.order.filter(p => players.has(p.id)).sort((a, b) => a.golf.sum - b.golf.sum), sum = HOLES.slice(0, this.total).reduce((a, h) => a + h.par, 0);
        for (const p of rows) p.score = p.golf.sum; const w = rows.filter(p => p.golf.sum === rows[0].golf.sum);
        return finish(() => [w.length > 1 ? tr('It is a draw!') : rows.length > 1 ? tr('{0} wins!', w[0].name) : tr('Round finished'), tr('Course par is {0}', sum), rows.map(p => ({ name: p.name, v: tr('Shots: {0}', p.golf.sum) + ' (' + par(p.golf.sum - sum) + ')' }))]); }
      const h = this.h = HOLES[this.no], x = xmas(), s = newScene(x ? 0x34508f : 0x9be0ff, 120, 420, 26); layer = 0; this.hx = h.x; this.hz = -h.len;
      this.line = [...Array(41)].map((_, i) => this.path(i / 40));
      this.makeHills(); const a0 = Math.random() * 6.283, w0 = 1 + Math.random() * 6; this.wind = [Math.sin(a0) * w0, Math.cos(a0) * w0]; this.gust = w0;
      flat(new T.PlaneGeometry(1200, 1200), x ? 0xf2f7ff : 0x4fae54, 0, -100); this.terrain(x);
      const over = (...a) => { const m = flat(...a); Object.assign(m.material, { polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -8 }); return m; };   // lies flat on the terrain without flickering
      over(new T.CircleGeometry(GREEN + 1.2, 60), x ? 0xffffff : 0x8be27a, this.hx, this.hz); over(new T.CircleGeometry(GREEN, 60), x ? 0x9ed3f5 : 0xa9f08f, this.hx, this.hz); over(new T.CircleGeometry(.3, 30), INK, this.hx, this.hz);
      this.flag = new T.Group(); this.flag.position.set(this.hx, 0, this.hz); const cloth = mesh(new T.PlaneGeometry(1.5, .9), mat(0xff3b3b, { side: T.DoubleSide }), .75, 4.3, 0); this.flag.add(mesh(new T.CylinderGeometry(.05, .05, 4.8), mat(0xffffff), 0, 2.4, 0), cloth); s.add(this.flag);
      const tee = over(new T.PlaneGeometry(5, 5), x ? 0xd6263a : 0x3f9b49); tee.position.z = 0;
      /* trees stay off the fairway, sand and water */
      const r = seeded(31 + this.no * 7); this.trees = []; for (let i = 0; i < 600 && this.trees.length < 130; i++) { const a = -95 + r() * 190, b = -25 + r() * (h.len + 90), k = 1.1 + r() * 1.1;
        if (this.off(a, b) < 19 + r() * 9 || Math.hypot(a - h.x, b - h.len) < 25 || h.sand.some(q => Math.hypot(a - q[0], b - q[1]) < q[2] + 3) || h.water.some(q => Math.hypot((a - q[0]) / (q[2] + 4), (b - q[1]) / (q[3] + 4)) < 1)) continue; this.trees.push([a, -b, k, this.high(a, -b)]); } trees(this.trees);
      for (let i = 0; i < 16; i++) { const a = -1.9 + i / 15 * 3.8, m = mesh(new T.SphereGeometry(60, 20, 12), mat(x ? 0xd5e3fa : 0x5fae6b), Math.sin(a) * 330, -28 - r() * 14, -110 - Math.cos(a) * 330, false); m.material.depthWrite = false; m.renderOrder = -2000; s.add(m); }   // painted before the ground, which then covers their lower half
      if (x) { gift(-3.6, -3, .9, 0xd6263a, 0xffd23f); gift(3.8, -2, .7, 0x4cc9f0, 0xffffff); gift(this.hx + 13.5, this.hz - 3, 1.4, 0xffd23f, 0xd6263a); gift(this.hx - 13.4, this.hz - 4, 1.2, 0xd6263a, 0xffffff); }
      this.dots = [...Array(16)].map(() => { const m = mesh(new T.SphereGeometry(.13, 8, 6), new T.MeshBasicMaterial({ color: 0xffffff }), 0, -9, 0, false); s.add(m); return m; });
      this.cam = this.cam || new T.PerspectiveCamera(48, 1, .2, 900);
      this.order = this.order.filter(p => players.has(p.id)); for (const p of this.order) { this.ready(p); }
      this.cur = -1; this.next();
    },
    /* gentle bumps and dips, new every time, never on the green, the tee or water: [x, ahead, radius, height] */
    makeHills() {
      const h = this.h, R = Math.random, out = this.hills = [];
      for (let i = 0; i < 300 && out.length < 4 + h.len / 30; i++) {
        const r = 12 + R() * 12, [m, n] = this.path(R()), x = m + (R() - .5) * 46, b = n + (R() - .5) * 12;
        if (Math.hypot(x, b) < r + 6 || Math.hypot(x - h.x, b - h.len) < r + GREEN + 2 || h.water.some(q => Math.hypot((x - q[0]) / (q[2] + r), (b - q[1]) / (q[3] + r)) < 1) || out.some(q => Math.hypot(x - q[0], b - q[1]) < (r + q[2]) * .7)) continue;
        out.push([x, b, r, (R() < .7 ? 1 : -1) * (.8 + R()) * r / 16]);
      }
    },
    high(x, z) { let y = 0; for (const [a, b, r, h] of this.hills) { const u = ((x - a) ** 2 + (z + b) ** 2) / (r * r); if (u < 1) y += h * (1 - u) ** 2; } return y; },
    slope(x, z) { return [this.high(x + .5, z) - this.high(x - .5, z), this.high(x, z + .5) - this.high(x, z - .5)]; },
    /* the ground near the hole: one bent sheet with the course painted on it */
    terrain(x) {
      const h = this.h, from = -45, L = h.len + 135, w = 220, k = document.createElement('canvas'), q = k.getContext('2d'); k.width = k.height = 2048;
      q.fillStyle = x ? '#f2f7ff' : '#4fae54'; q.fillRect(0, 0, 2048, 2048); q.setTransform(2048 / w, 0, 0, -2048 / L, 1024, 2048 * (L + from) / L);      // now in metres: x, ahead
      const way = (wide, col, dash = []) => { q.strokeStyle = col; q.lineWidth = wide; q.lineJoin = 'round'; q.setLineDash(dash); q.beginPath(); q.moveTo(0, -8); for (const [a, b] of this.line) q.lineTo(a, b); q.stroke(); };
      const oval = (a, b, u, v, col) => { q.fillStyle = col; q.beginPath(); q.ellipse(a, b, u, v, 0, 0, 7); q.fill(); };
      way(26, x ? '#c3d5ee' : '#63c25f'); way(23, x ? '#dbe8f8' : '#7fd873'); way(23, x ? '#cfdff3' : '#74cf69', [9, 9]);
      for (const [a, b, r] of h.sand) { oval(a, b, r + .5, r + .5, x ? '#8ea6cf' : '#d8b56a'); oval(a, b, r, r, x ? '#b3c5e6' : '#f5dc9a'); }
      for (const [a, b, u, v] of h.water) { oval(a, b, u * 1.04, v * 1.04, x ? '#ffffff' : '#e9d79c'); oval(a, b, u, v, x ? '#3f8fce' : '#2f9fe0'); }
      /* light and dark sides of the slopes, stronger than in real life so they can be read from the sofa */
      const n = 220, m = Math.round(L), t = document.createElement('canvas'), o = t.getContext('2d'); t.width = n; t.height = m; const px = o.createImageData(n, m);
      for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) { const [a, b] = this.slope(i + .5 - n / 2, -(from + L - j - .5)), v = -(a * .8 + b * .6) * 2.6, e = (j * n + i) * 4; px.data[e] = px.data[e + 1] = v > 0 ? 255 : 10; px.data[e + 2] = v > 0 ? 255 : 60; px.data[e + 3] = Math.min(150, Math.abs(v) * 255); }
      o.putImageData(px, 0, 0); q.setTransform(1, 0, 0, 1, 0, 0); q.drawImage(t, 0, 0, 2048, 2048);
      const map = new T.CanvasTexture(k); map.colorSpace = T.SRGBColorSpace; map.anisotropy = 8;
      const geo = new T.PlaneGeometry(w, L, 110, Math.round(L / 2)), pos = geo.attributes.position, cz = -(from + L / 2);
      for (let i = 0; i < pos.count; i++) pos.setZ(i, this.high(pos.getX(i), cz - pos.getY(i))); geo.computeVertexNormals();
      const g = new T.Mesh(geo, new T.MeshLambertMaterial({ map })); g.rotation.x = -Math.PI / 2; g.position.z = cz; g.receiveShadow = true; g.renderOrder = -950; scene.add(g); layer = 100;   // the green comes after this
    },
    ready(p) { const q = p.golf; q.x = q.z = 0; q.st = 0; q.done = false; q.ball = mesh(new T.SphereGeometry(.14, 14, 10), mat(0xffffff, { emissive: new T.Color(p.color), emissiveIntensity: .35 }), 0, .14, 0); scene.add(q.ball); },
    off(x, ahead) { let m = 1e9; for (const [a, b] of this.line) m = Math.min(m, Math.hypot(x - a, ahead - b)); return m; },
    lie(x, z) {
      const h = this.h, b = -z; if (Math.hypot(x - h.x, b - h.len) < GREEN) return 'green';
      if (h.water.some(q => Math.hypot((x - q[0]) / q[2], (b - q[1]) / q[3]) < 1)) return 'water';
      if (h.sand.some(q => Math.hypot(x - q[0], b - q[1]) < q[2])) return 'sand';
      return this.off(x, b) < 11.6 || Math.hypot(x, b) < 4 ? 'fairway' : 'rough';
    },
    next() {
      const n = this.order.length; let k = 0; do { this.cur = (this.cur + 1) % Math.max(1, n); k++; } while (k <= n && (!this.order[this.cur] || !this.order[this.cur].on || this.order[this.cur].golf.done));
      if (k > n) { if (this.order.some(p => p.on)) { this.phase = 'table'; this.wait = 5; for (const p of this.order) { if (!p.golf.done) p.golf.st = this.h.par + 4; p.golf.sum += p.golf.st; } } else this.phase = 'idle'; views(); return; }
      const p = this.p = this.order[this.cur], q = p.golf; this.phase = 'aim'; this.idleT = 0; this.turnId++; this.turn = 0; this.a = this.aT = 0; this.hold = false; this.used = null; this.pull = 0;
      if (this.man) scene.remove(this.man); this.man = this.golfer(p.color);
      this.surf = this.lie(q.x, q.z); this.d = Math.hypot(this.hx - q.x, this.hz - q.z); this.aim = this.aim0 = Math.atan2(this.hx - q.x, -(this.hz - q.z));
      const f = this.f = this.surf === 'sand' ? .7 : this.surf === 'rough' ? .85 : 1; this.putt = this.surf === 'green';
      this.club = this.putt ? PUTT : CLUBS.find(k => k.max * f > this.d * 1.05) || CLUBS[2];
      this.want = clamp((this.d + (this.putt ? .7 : 0)) / (this.club.max * f), .04, 1); this.snap = true; views();
    },
    golfer(color) {
      const m = person(color), tilt = new T.Group(), sw = m.swing = new T.Group(); tilt.position.set(0, 1.2, -.3); tilt.rotation.x = .62;
      for (const s of [-1, 1]) { const a = mesh(new T.CapsuleGeometry(.075, .5, 4, 8), mat(color), s * .15, -.28, 0); a.rotation.z = s * -.42; sw.add(a); }
      const iron = mat(0xe8eaf2); sw.add(mesh(new T.CylinderGeometry(.035, .03, 1, 8), iron, 0, -.95, 0), mesh(new T.CylinderGeometry(.05, .05, .3, 8), mat(INK), 0, -.55, 0), mesh(new T.BoxGeometry(.1, .16, .34), this.putt ? iron : mat(INK), 0, -1.42, -.08));
      tilt.add(sw); m.body.add(tilt); return m;
    },
    view(p) {
      if (this.phase === 'aim' && p === this.p) return { v: 'golf', r: this.turnId, putt: this.putt, club: tr(this.club.name), dist: Math.round(this.d * 10) / 10, need: Math.round(this.want * 100) };
      const who = this.p && this.phase !== 'table' ? (p === this.p ? tr('Watch your ball') : tr('{0} is playing', this.p.name)) : tr('Hole finished');
      return { v: 'wait', chat: 1, text: who, sub: p.golf && p.golf.done ? tr('Shots on this hole: {0}', p.golf.st) : tr('Your turn comes soon.') };
    },
    join(p) { if (!p.golf || !this.order.includes(p)) { const o = this.order.filter(q => q.golf); p.golf = { sum: o.length ? Math.max(...o.map(q => q.golf.sum)) : 0 }; this.order.push(p); this.ready(p); if (this.phase === 'table') { p.golf.done = true; p.golf.st = 0; } } if (this.phase === 'idle') this.next(); },
    leave(p) { if (this.phase === 'aim' && p === this.p) this.next(); },
    msg(p, m) {
      if (p !== this.p || this.phase !== 'aim') return; this.idleT = 0;
      if (m.t === 'aim') { this.turn = Math.sign(num(m.d)); this.turnT = 5; }
      if (m.t === 'club') { this.hold = !!m.on; this.aT = m.on ? clamp(num(m.a), -200, 260) : 0; this.pull = m.on ? clamp(num(m.p), 0, 1) : 0; }
      if (m.t === 'hit') this.hit(clamp(num(m.p), .02, 1), clamp(num(m.d), -1, 1));
    },
    hit(pw, dev) {
      const p = this.p, q = p.golf, D = pw * this.club.max * this.f, dir = this.aim + dev * (this.putt ? .04 : .16), dx = Math.sin(dir), dz = -Math.cos(dir);
      q.st++; this.used = pw; this.from = [q.x, q.z]; this.phase = 'fly'; this.t = 0;
      if (this.putt) { const v = Math.sqrt(2 * DRAG.green * D); this.b = { x: q.x, y: 0, z: q.z, vx: dx * v, vy: 0, vz: dz * v, roll: true }; }
      else { const L = this.club.loft * Math.PI / 180, v = Math.sqrt(D * .87 * g / Math.sin(2 * L)); this.b = { x: q.x, y: this.high(q.x, q.z) + .05, z: q.z, vx: dx * v * Math.cos(L), vy: v * Math.sin(L), vz: dz * v * Math.cos(L) }; }
      beep(this.putt ? 420 : 300 + pw * 260, .12, 'square', .14); send(p, { t: 'buzz', ms: 70 }); views();
    },
    fly(dt) {
      const b = this.b; if (b.stop) return;
      if (b.roll) {
        const s = this.lie(b.x, b.z); if (s === 'water') return this.splash(); const [sx, sz] = this.slope(b.x, b.z); b.vx -= g * TILT * sx * dt; b.vz -= g * TILT * sz * dt; const v = Math.hypot(b.vx, b.vz), nv = Math.max(0, v - DRAG[s] * dt), k = v ? nv / v : 0; b.vx *= k; b.vz *= k;
        const d = Math.hypot(b.x - this.hx, b.z - this.hz); if (d < .42 && nv < 5) return this.sunk(); if (nv < .05) { b.stop = 1; return; }
      } else {
        const y = b.y - this.high(b.x, b.z); b.vy -= g * dt; b.vx += this.wind[0] * WIND * dt; b.vz -= this.wind[1] * WIND * dt;
        for (const [x, z, k] of this.trees) if (y < 5.6 * k && Math.hypot(b.x - x, b.z - z) < (y < 1.3 * k ? .4 : 1.5 * (1 - y / (7 * k))) * k && !b.tree) { b.tree = 1; b.vx *= -.15; b.vz *= -.15; b.vy *= .2; beep(180, .15); }
        if (y <= 0 && b.vy < 0) { const s = this.lie(b.x, b.z); if (s === 'water') return this.splash(); const hard = -b.vy, [sx, sz] = this.slope(b.x, b.z); beep(200, .05); b.vy *= s === 'sand' ? 0 : -.27; const k = s === 'sand' ? .15 : .42; b.vx = b.vx * k - sx * hard * KICK; b.vz = b.vz * k - sz * hard * KICK; if (b.vy < 1.1) { b.vy = 0; b.roll = true; } }
      }
      b.x += b.vx * dt; b.z += b.vz * dt; const low = this.high(b.x, b.z); b.y = b.roll ? low : Math.max(low, b.y + b.vy * dt);
      if (this.t > 22) b.stop = 1; if (Math.abs(b.x) > 110 || b.z > 45 || -b.z > this.h.len + 90) { this.penalty(tr('Out of bounds')); }
    },
    splash() { beep(150, .5, 'sine', .2); this.penalty(tr('Splash!')); },
    penalty(t) { this.p.golf.st++; this.b.x = this.from[0]; this.b.z = this.from[1]; this.b.y = this.high(...this.from); this.b.stop = 1; this.note = t + ' ' + tr('+1 shot'); },
    sunk() { const q = this.p.golf, d = q.st - this.h.par; q.done = true; this.b.stop = 1; this.b.in = 1; this.note = q.st === 1 ? tr('Hole in one!!') : d <= -2 ? 'Eagle!' : d === -1 ? 'Birdie!' : d === 0 ? 'Par!' : tr('In the hole! Shots: {0}', q.st); beep(660, .15); setTimeout(() => beep(880, .15), 130); setTimeout(() => beep(1320, .4), 260); send(this.p, { t: 'buzz', ms: 250 }); },
    step(dt) {
      if (this.phase === 'idle') return;
      if (this.phase === 'table') { this.wait -= dt; if (this.wait < 0) this.hole(); return; }
      if (this.phase === 'aim') { this.idleT += dt; if (this.turn) { this.turnT -= dt; if (this.turnT < 0) this.turn = 0; this.aim = clamp(this.aim + this.turn * dt * (this.putt ? .18 : .32), this.aim0 - 1.3, this.aim0 + 1.3); }
        if (this.idleT > 60) this.next(); return; }
      this.t += dt; const b = this.b; if (!b.stop) { for (let i = 0; i < 6 && !b.stop; i++) this.fly(dt / 6); if (b.stop) { this.rest = 0; } return; }
      this.rest += dt; if (this.rest < (this.note ? 2.4 : 1.5)) return;
      const q = this.p.golf; q.x = b.x; q.z = b.z; this.note = ''; if (!q.done && q.st >= this.h.par + 4) { q.done = true; q.st = this.h.par + 4; } this.next();
    },
    draw() {
      tick(); const { W, H } = size(), t = performance.now(); this.flag.rotation.y = Math.atan2(this.wind[1], this.wind[0]) + Math.sin(t / 1100 * (1 + this.gust * .4)) * .22;
      if (this.phase === 'idle' || !this.p) { render(this.cam, 0, 1); return text(tr('Waiting for players'), W / 2, H / 2, 60, '#fff'); }
      const q = this.p.golf, fly = this.phase === 'fly', b = fly ? this.b : { x: q.x, y: this.high(q.x, q.z), z: q.z }, dx = Math.sin(this.aim), dz = -Math.cos(this.aim), rx = -dz, rz = dx, m = this.man;
      for (const p of this.order) { const o = p.golf; o.ball.visible = !o.done && (o.st > 0 || p === this.p); if (p !== this.p) o.ball.position.set(o.x, this.high(o.x, o.z) + .14, o.z); }
      const px = fly ? this.from[0] : q.x, pz = fly ? this.from[1] : q.z;
      /* the character: club angle follows the phone, then a follow-through */
      m.position.set(px - rx * 1.13, this.high(px, pz), pz - rz * 1.13); m.rotation.y = Math.atan2(-rx, -rz);
      if (fly) { this.a += (-165 - this.a) * ease(10); } else this.a += (this.aT - this.a) * ease(34);
      m.swing.rotation.z = this.a * Math.PI / 180; m.body.rotation.y = clamp(this.a, -120, 120) * -.004;
      this.scale = 1; const cam = this.cam, far = fly ? cam.position.distanceTo(new T.Vector3(b.x, b.y, b.z)) : 1; q.ball.scale.setScalar(clamp(far / 16, 1, 5)); q.ball.position.set(b.x, b.y + .14 * q.ball.scale.x, b.z); if (b.in) q.ball.visible = false;
      let to, look, k = ease(4.4);
      if (!fly) { const back = this.putt ? 6 : 8; to = [q.x - dx * back + rx * 1.5, b.y + (this.putt ? 3 : 3.2), q.z - dz * back + rz * 1.5]; const L = Math.min(16, this.d); look = [q.x + dx * L, b.y + (this.putt ? -1.2 - L * .06 : -1.4), q.z + dz * L]; if (this.snap) k = 1; this.snap = false; }
      else { const far = this.putt ? 6 : 12, ux = this.hx - b.x, uz = this.hz - b.z, d = Math.hypot(ux, uz) || 1, near = d < 25; to = this.t < .55 ? [...cam.position] : [b.x - (near ? ux / d : dx) * far, this.putt ? 3 : 4.5 + b.y * .75, b.z - (near ? uz / d : dz) * far]; look = [b.x, b.y, b.z]; k = this.t < .55 ? 0 : ease(3); }
      cam.position.lerp(new T.Vector3(...to), k); cam.position.y = Math.max(cam.position.y, this.high(cam.position.x, cam.position.z) + 1.4); this.look = this.look || new T.Vector3(); this.look.lerp(new T.Vector3(...look), k === 1 ? 1 : ease(fly ? 13 : 6)); cam.lookAt(this.look);
      /* aim preview: where a swing at the marked power would go */
      const D = this.want * this.club.max * this.f, tan = Math.tan(this.club.loft * Math.PI / 180);
      this.dots.forEach((o, i) => { const u = (i + 1) / 16; o.visible = this.phase === 'aim'; const all = this.putt ? D : D * .87, s = all * u, up = lerp(b.y, this.high(q.x + dx * all, q.z + dz * all), u); o.position.set(q.x + dx * s, up + .1 + (this.putt ? 0 : s * tan * (1 - u)), q.z + dz * s); o.scale.setScalar(this.putt ? .6 : 1 + s * .035); });
      scene.sun.place(b.x, b.z); render(cam, 0, 1);
      /* labels */
      chip(tr('Hole {0} of {1}', Math.min(this.total, this.no + 1), this.total) + '   Par ' + this.h.par, 30, 50, 36, '', 'left'); chip(this.p.name + '   ' + tr('shot {0}', q.st + (fly ? 0 : 1)), 30, 110, 36, this.p.color, 'left');
      const left = Math.hypot(this.hx - b.x, this.hz - b.z); chip(tr(this.club.name) + '   ' + tr('{0} m to the hole', left < 10 ? left.toFixed(1) : Math.round(left)) + (this.surf === 'sand' || this.surf === 'rough' ? '   ' + tr((xmas() ? 'snow ' : '') + this.surf) : ''), 30, 170, 30, '', 'left');
      /* wind arrow as seen from behind the player: up = with you */
      c.fillStyle = '#24103fd9'; c.beginPath(); c.roundRect(30, 208, 250, 92, 28); c.fill(); c.save(); c.translate(78, 254); c.rotate(Math.atan2(this.wind[0] * rx - this.wind[1] * rz, this.wind[0] * dx - this.wind[1] * dz)); c.strokeStyle = '#ffd23f'; c.lineWidth = 9; c.lineCap = c.lineJoin = 'round'; const al = 14 + this.gust * 2.4; c.beginPath(); c.moveTo(0, al); c.lineTo(0, -al); c.moveTo(-13, -al + 14); c.lineTo(0, -al); c.lineTo(13, -al + 14); c.stroke(); c.restore();
      text(tr('Wind'), 124, 236, 26, '#fff', 'left'); text(this.gust.toFixed(0) + ' m/s', 124, 270, 34, '#fff', 'left');
      const bw = 620, bx = W / 2 - bw / 2, by = H - 74; c.fillStyle = '#24103fd9'; c.beginPath(); c.roundRect(bx - 16, by - 52, bw + 32, 108, 26); c.fill();
      text(tr('Swing power'), bx, by - 26, 26, '#fff', 'left'); const gr = c.createLinearGradient(bx, 0, bx + bw, 0); gr.addColorStop(0, '#9be564'); gr.addColorStop(.6, '#ffd23f'); gr.addColorStop(1, '#ff5b3d');
      c.fillStyle = '#ffffff33'; c.fillRect(bx, by, bw, 34); { const u = this.used ?? this.pull; if (u) { c.fillStyle = gr; c.fillRect(bx, by, bw * u, 34); } } c.fillStyle = '#fff'; c.fillRect(bx + bw * this.want - 4, by - 10, 8, 54); text(tr('aim for {0}%', Math.round(this.want * 100)), bx + bw, by - 26, 26, '#fff', 'right');
      if (this.phase === 'aim' && !this.hold) chip(tr('{0}, hold the button and swing', this.p.name), W / 2, 50, 34); if (this.phase === 'aim' && this.idleT > 45) chip(tr('Skipping in {0}', Math.ceil(60 - this.idleT)), W / 2, H * .3, 40);
      if (this.note) chip(this.note, W / 2, H * .3, 84, '#ffd23f');
      this.map(W - 190, 100, b);
      if (this.phase === 'table') { const r = [...this.order].sort((a, z) => a.golf.sum - z.golf.sum), h = 130 + r.length * 56; c.fillStyle = '#24103fe6'; c.beginPath(); c.roundRect(W / 2 - 340, H / 2 - h / 2, 680, h, 36); c.fill(); text(tr('Hole {0} done', this.no + 1), W / 2, H / 2 - h / 2 + 56, 50, '#ffd23f'); r.forEach((p, i) => { const y = H / 2 - h / 2 + 128 + i * 56; text(p.name, W / 2 - 300, y, 36, p.color, 'left'); text(tr('{0} here, {1} in total', p.golf.st, p.golf.sum), W / 2 + 300, y, 36, '#fff', 'right'); }); }
    },
    map(x, y, b) {
      const h = this.h, k = 300 / (h.len + 30), X = a => x + 80 + a * k, Y = a => y + 300 - (a + 8) * k; c.save(); c.fillStyle = xmas() ? '#a9bfe0e6' : '#3f9b49e6'; c.beginPath(); c.roundRect(x, y - 12, 160, 324, 24); c.fill(); c.clip();
      c.lineCap = c.lineJoin = 'round'; c.strokeStyle = xmas() ? '#eef5ff' : '#7fd873'; c.lineWidth = 22 * k; c.beginPath(); this.line.forEach(([a, z], i) => i ? c.lineTo(X(a), Y(z)) : c.moveTo(X(a), Y(z))); c.stroke();
      const el = (a, z, w, l, col) => { c.fillStyle = col; c.beginPath(); c.ellipse(X(a), Y(z), w * k, l * k, 0, 0, 7); c.fill(); }; for (const [a, z, r] of h.sand) el(a, z, r, r, xmas() ? '#8ea6cf' : '#f5dc9a'); for (const [a, z, w, l] of h.water) el(a, z, w, l, xmas() ? '#3f8fce' : '#2f9fe0'); for (const [a, z, r, up] of this.hills) el(a, z, r * .7, r * .7, up > 0 ? '#ffffff38' : '#10305038'); el(h.x, h.len, GREEN, GREEN, xmas() ? '#9ed3f5' : '#a9f08f');
      if (this.phase === 'aim') { c.strokeStyle = '#fff'; c.lineWidth = 3; c.beginPath(); c.moveTo(X(b.x), Y(-b.z)); c.lineTo(X(b.x + Math.sin(this.aim) * this.want * this.club.max * this.f), Y(-b.z + Math.cos(this.aim) * this.want * this.club.max * this.f)); c.stroke(); }
      el(h.x, h.len, 5 / k, 5 / k, '#ff3b3b'); for (const p of this.order) if (!p.golf.done && p !== this.p) el(p.golf.x, -p.golf.z, 6 / k, 6 / k, p.color); el(b.x, -b.z, 9 / k, 9 / k, '#24103f'); el(b.x, -b.z, 7 / k, 7 / k, this.p.color); c.restore();
    }
  };
  return { tennis, golf };
}
