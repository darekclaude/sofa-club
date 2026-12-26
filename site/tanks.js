/* Crumb Patrol: toy tanks guard the cookie jar from robot vacuums. Loaded by the big screen only.
   An original game: own maps, rules, look and sounds. The floor is 26 × 13 tiles of 60 px; walls are kept in cells of half a tile. */
const INK = '#24103f', CELL = 30, COLS = 52, ROWS = 26, FW = COLS * CELL, FH = ROWS * CELL;
const R = 26, DX = [0, 0, 1, 0, -1], DY = [0, -1, 0, 1, 0];        // R: half a tank; directions: 1 up, 2 right, 3 down, 4 left
const TILE = CELL * 2, mid = v => Math.round((v - CELL) / TILE) * TILE + CELL;                       // middle of the nearest full tile
const EMPTY = 0, BISCUIT = 1, BOOK = 2, MILK = 3, RUG = 4;          // biscuits break, books do not, shots fly over milk, rugs hide you
const SPEED = 175, SHOT = 560, COOKIES = 3, LAST = { shield: 9, twin: 14 };
const JAR = { x: FW / 2, y: FH - CELL };
/* left halves of the maps, mirrored to the right: b biscuit, k book, m milk, r rug */
const MAPS = [
  ['.............', '..bb....bb..b', '..b..rr..b..b', '.....rr......', 'bb..bbbb..k..', '...........bb', '.k..rr..bb..b', '.b..rr..b....', '.b......b..bb', '....kk.....b.', '.bb.....bb...', '.b...b...b...', '.............'],
  ['.............', '.b.b.bb.b.b..', '.b.b....b.b.k', '.b...mm...b..', '...b.mm.b...b', 'kk.b....b.b.b', '......rr..b..', '.bbb..rr....m', '...b.....bb.m', '.k.bbb.k.....', '.b.......b.b.', '.b..bb...b...', '.............'],
  ['.............', '.rrr..b..bb..', '.rrr..b..b..k', '..k...b.....b', '......mmmm...', '.bbb......b..', '...b..bb..b.k', '.k....bb.....', '.bbbb....rr.b', '......k..rr.b', '.b.bb.b......', '.b....b..b...', '.............'],
  ['.............', '..k..bb..k..b', '.bb......bb..', '.b..mm.....rr', '....mm..b..rr', '.b......b....', '.bb..k..bb.bb', '..b.....b....', 'r....bb....k.', 'rr.b.bb.bb...', '.r.b......b..', '...b..b......', '.............'],
  ['.............', '.b.k.b.k.b.k.', '.b...b...b...', '...b...b...bb', '.m.b.r.b.m...', '.m...r...m..b', '.b.b.r.b.b...', '...b...b...k.', '.k...b...b...', '.b.k.b.k.b.b.', '...b.........', '.b...b.b.b...', '.............']
];
const KINDS = {                                                     // speed, hits it takes, points, seconds between shots
  plain: { v: 85, hp: 1, pts: 1, gun: 1.5, col: '#8b93a7' }, quick: { v: 160, hp: 1, pts: 2, gun: 1.7, col: '#2fb7e8' }, tough: { v: 65, hp: 3, pts: 3, gun: 1.1, col: '#8a4fd6' }
};
const GIFTS = { shield: ['Shield!', '#1d7afc'], twin: ['Double shot!', '#ff5b3d'], fort: ['Book fort!', '#16a34a'], cut: ['Power cut!', '#7c3aed'], more: ['+2 tanks', '#e0368c'] };
const any = a => a[Math.random() * a.length | 0], near = (a, b, d) => Math.abs(a.x - b.x) < d && Math.abs(a.y - b.y) < d;

export default function make(api) {
  const { c, text, circle, pop, beep, send, live, players, finish, record, opt, tr, xmas, views, view, size } = api;
  const tanks = {
    start() { this.no = 0; this.total = opt('tanks', 'levels'); this.spare = 3 + live().length * 2; for (const p of players.values()) p.tank = null; this.level(); },
    level() {
      const n = live().length || 1; this.no++; this.phase = 'ready'; this.t = 2.2; this.shots = []; this.bits = []; this.gifts = []; this.foes = []; this.cookies = COOKIES; this.cut = this.fort = 0;
      const map = MAPS[this.no - 1], code = { b: BISCUIT, k: BOOK, m: MILK, r: RUG }; this.cells = new Uint8Array(COLS * ROWS);
      map.forEach((l, y) => [...l].forEach((k, x) => { for (const tx of [x, 25 - x]) for (let i = 0; i < 4; i++) this.cells[(y * 2 + (i >> 1)) * COLS + tx * 2 + (i & 1)] = code[k] || EMPTY; }));
      this.wall(BISCUIT);
      this.left = 5 + this.no * 3 + (n - 1) * 3; this.made = 0; this.most = Math.min(12, 3 + n + (this.no > 2 ? 1 : 0)); this.next = 0;
      for (const p of live()) this.put(p, true); this.dirty = true; views();
    },
    /* the little wall around the jar */
    wall(k) { for (let y = ROWS - 3; y < ROWS; y++) for (let x = COLS / 2 - 2; x < COLS / 2 + 2; x++) if (y === ROWS - 3 || x === COLS / 2 - 2 || x === COLS / 2 + 1) this.cells[y * COLS + x] = k; this.dirty = true; },
    put(p, fresh) {
      const i = live().indexOf(p), col = [9, 16, 7, 18, 5, 20, 3, 22][Math.max(0, i) % 8], old = p.tank;
      p.tank = { p, x: col * 60 + 30, y: FH - 30, d: 1, go: fresh || !old ? 0 : old.go, fire: fresh || !old ? 0 : old.fire, tap: 0, cool: 0, dead: 0, out: false, fx: { shield: 3 }, roll: 0, kick: 0 };
    },
    join(p) { if (!p.tank) this.put(p, true); }, leave(p) { if (p.tank) p.tank.go = p.tank.fire = 0; },
    view(p) { const t = p.tank; return { v: 'tank', text: !t ? '' : t.out ? tr('Out of tanks') : t.dead > 0 ? tr('Back in {0}', Math.ceil(t.dead)) : tr('Spare tanks: {0}', this.spare) }; },
    msg(p, m) { const t = p.tank; if (!t || m.t !== 'drive') return; const d = +m.d; t.go = d >= 1 && d <= 4 ? d | 0 : 0; if (m.f && !t.fire) t.tap = .3; t.fire = m.f ? 1 : 0; },

    cell(x, y) { return x < 0 || y < 0 || x >= FW || y >= FH ? BOOK : this.cells[(y / CELL | 0) * COLS + (x / CELL | 0)]; },
    atJar(x, y, r) { return Math.abs(x - JAR.x) < CELL + r && Math.abs(y - JAR.y) < CELL + r; },
    all() { return [...live().map(p => p.tank).filter(t => t && !t.dead && !t.out), ...this.foes]; },
    free(t, x, y) {
      if (x < R || y < R || x > FW - R || y > FH - R || this.atJar(x, y, R)) return false;
      for (let j = (y - R) / CELL | 0; j <= ((y + R - .01) / CELL | 0); j++) for (let i = (x - R) / CELL | 0; i <= ((x + R - .01) / CELL | 0); i++) { const k = this.cells[j * COLS + i]; if (k && k !== RUG) return false; }
      /* tanks block each other, but two that already overlap may drive apart */
      return !this.all().some(o => o !== t && Math.abs(o.x - x) < R * 2 && Math.abs(o.y - y) < R * 2 && Math.hypot(o.x - x, o.y - y) < Math.hypot(o.x - t.x, o.y - t.y));
    },
    /* drive in direction d; while turning, slide to the middle of the tile, so everybody stays in the same lanes */
    drive(t, d, dist) {
      t.d = d; const side = DX[d] ? 'y' : 'x', lane = mid(t[side]), off = lane - t[side]; let moved = false;
      if (off) { const o = Math.sign(off) * Math.min(Math.abs(off), dist), x = side === 'x' ? t.x + o : t.x, y = side === 'y' ? t.y + o : t.y; if (this.free(t, x, y)) { t.x = x; t.y = y; moved = true; } }
      for (let s = dist; s > .5; s /= 2) if (this.free(t, t.x + DX[d] * s, t.y + DY[d] * s)) { t.x += DX[d] * s; t.y += DY[d] * s; moved = true; break; }
      if (moved) t.roll += dist; return moved;
    },
    /* thumb off the joystick: roll on to the middle of a full tile. Just past one, or with something in the way: back to it */
    settle(t, dist) {
      const s = DX[t.d] ? 'x' : 'y', o = DX[t.d] ? 'y' : 'x', way = DX[t.d] + DY[t.d], go = (k, to) => { const v = t[k] + Math.sign(to - t[k]) * Math.min(Math.abs(to - t[k]), dist), x = k === 'x' ? v : t.x, y = k === 'y' ? v : t.y; if (!this.free(t, x, y)) return false; t.x = x; t.y = y; t.roll += dist; return true; };
      if (t[o] !== mid(t[o])) go(o, mid(t[o])); if (t[s] === mid(t[s])) { t.goal = null; return; }
      if (t.goal == null) { const back = way * Math.floor((t[s] * way - CELL * way) / TILE) * TILE + CELL, past = Math.abs(t[s] - back); t.goal = past < 9 ? back : back + way * TILE; t.home = back; }
      if (!go(s, t.goal)) t.goal = t.goal === t.home ? t.home + way * TILE : t.home;
    },
    shoot(t, foe) { this.shots.push({ x: t.x + DX[t.d] * 30, y: t.y + DY[t.d] * 30, d: t.d, by: t, foe, col: foe ? '#6b6478' : t.p.color }); t.kick = 1; if (!foe) beep(330, .07, 'square', .07); },
    burst(x, y, col, n = 10) { for (let i = 0; i < n; i++) { const a = Math.random() * 6.3, v = 40 + Math.random() * 190; this.bits.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, r: 4 + Math.random() * 8, a: 1, col }); } },
    on(x, y) { const k = this.k(), { W } = size(); return [(W - FW * k) / 2 + x * k, 104 + y * k]; },
    note(x, y, t, col = '#fff') { pop(...this.on(x, y - 40), t, col); },

    foe() {
      const spots = [30, 8 * 60 + 30, 17 * 60 + 30, FW - 30].filter(x => !this.all().some(o => near(o, { x, y: 30 }, R * 2 + 6))); if (!spots.length) return;
      const r = Math.random(), h = this.no * .09, k = r < h ? 'tough' : r < h + .28 ? 'quick' : 'plain', q = KINDS[k];
      this.made++; this.foes.push({ k, x: any(spots), y: 30, d: 3, hp: q.hp, think: .5, gun: 1 + Math.random(), gift: this.made % 4 === 0, roll: 0, kick: 0, born: .7 });
    },
    /* a vacuum mostly heads for the jar, sometimes wanders, and shoots at whatever is in its way */
    plan(f) {
      const dx = JAR.x - f.x, dy = JAR.y - f.y, r = Math.random(); f.think = .7 + Math.random() * 1.8;
      f.d = r < .4 + this.no * .04 ? (Math.abs(dx) > Math.abs(dy) * (.5 + Math.random()) ? (dx > 0 ? 2 : 4) : dy > 20 ? 3 : dx > 0 ? 2 : 4) : 1 + (Math.random() * 4 | 0);
    },
    hurt(p) {
      const t = p.tank; if (t.fx.shield) return; this.burst(t.x, t.y, p.color, 18); beep(120, .5, 'sawtooth', .16); send(p, { t: 'buzz', ms: 250 }); t.fx = {};
      if (this.spare > 0) { this.spare--; t.dead = 3; } else { t.dead = 0; t.out = true; } views();
    },
    use(p, k) {
      const t = p.tank, [say, col] = GIFTS[k]; this.note(t.x, t.y, tr(say)); beep(820, .3); send(p, { t: 'buzz', ms: 60 });
      if (LAST[k]) t.fx[k] = LAST[k]; if (k === 'cut') this.cut = 6; if (k === 'fort') { this.fort = 14; this.wall(BOOK); } if (k === 'more') { this.spare += 2; for (const q of live()) if (q.tank && q.tank.out) { q.tank.out = false; q.tank.dead = 1; this.spare--; if (this.spare <= 0) break; } views(); }
    },
    fly(s, dt) {
      for (let left = SHOT * (s.foe ? .72 : 1) * dt; left > 0; left -= 8) {
        const m = Math.min(8, left); s.x += DX[s.d] * m; s.y += DY[s.d] * m;
        if (s.x < 0 || s.y < 0 || s.x > FW || s.y > FH) return true;
        if ([-14, 14].some(o => this.atJar(s.x + (DX[s.d] ? 0 : o), s.y + (DX[s.d] ? o : 0), 0))) { if (s.foe && this.phase === 'play') { this.cookies--; this.burst(JAR.x, JAR.y - 10, '#c98a2b', 16); this.note(JAR.x, JAR.y - 40, tr('Cookie stolen!'), '#ffd23f'); beep(160, .5, 'sawtooth', .2); for (const p of live()) send(p, { t: 'buzz', ms: 200 }); if (this.cookies <= 0) this.stop('lost', 'The jar is empty!'); } return true; }
        /* two feelers, one at each side, so a shot clears a gap as wide as a tank */
        let hit = false; for (const o of [-14, 14]) { const x = s.x + (DX[s.d] ? 0 : o), y = s.y + (DY[s.d] ? 0 : o), k = this.cell(x, y); if (k === BISCUIT) { this.cells[(y / CELL | 0) * COLS + (x / CELL | 0)] = EMPTY; this.dirty = true; this.burst(x, y, '#e2ad62', 4); hit = true; } else if (k === BOOK) hit = true; }
        if (hit) { if (!s.foe) beep(200, .05, 'square', .06); return true; }
        if (s.foe) { const p = live().find(p => p.tank && !p.tank.dead && !p.tank.out && near(p.tank, s, R)); if (p) { this.hurt(p); return true; } }
        else { const f = this.foes.find(f => near(f, s, R)); if (f) {
          f.hp--; beep(f.hp ? 240 : 150, .16, 'square', .1); if (f.hp > 0) { this.burst(s.x, s.y, '#fff', 5); return true; }
          const pts = KINDS[f.k].pts, p = s.by.p; p.score += pts; this.foes.splice(this.foes.indexOf(f), 1); this.burst(f.x, f.y, KINDS[f.k].col, 16); this.note(f.x, f.y, '+' + pts); send(p, { t: 'buzz', ms: 40 });
          if (f.gift) this.gifts.push({ k: any(Object.keys(GIFTS)), x: f.x, y: f.y, t: 12 }); return true; } }
      }
      return false;
    },
    stop(phase, why) { this.phase = phase; this.t = 3; this.why = why; beep(phase === 'lost' ? 140 : 780, .6); },
    step(dt) {
      if (!live().length) return; this.t -= dt;
      for (const b of this.bits) { b.x += b.vx * dt; b.y += b.vy * dt; b.a -= dt * 1.9; } this.bits = this.bits.filter(b => b.a > 0);
      if (this.phase === 'ready') { if (this.t <= 0) this.phase = 'play'; return; }
      if (this.phase === 'clear' && this.t <= 0) return this.no < this.total ? this.level() : this.over(true);
      if (this.phase === 'lost') { if (this.t <= 0) this.over(false); return; }
      this.cut = Math.max(0, this.cut - dt); if (this.fort && (this.fort -= dt) <= 0) { this.fort = 0; this.wall(BISCUIT); }
      for (const p of live()) {
        const t = p.tank; if (!t) { this.put(p, true); continue; } if (t.out) continue;
        if (t.dead) { const b = Math.ceil(t.dead); t.dead -= dt; if (t.dead <= 0) { this.put(p); view(p); } else if (Math.ceil(t.dead) < b) view(p); continue; }
        for (const k in t.fx) if ((t.fx[k] -= dt) <= 0) delete t.fx[k];
        t.cool -= dt; t.tap -= dt; t.kick = Math.max(0, t.kick - dt * 6); if (t.go) { t.goal = null; this.drive(t, t.go, SPEED * dt); } else this.settle(t, SPEED * dt);
        if ((t.fire || t.tap > 0) && t.cool <= 0 && this.shots.filter(s => s.by === t).length < (t.fx.twin ? 3 : 1)) { this.shoot(t); t.cool = t.fx.twin ? .16 : .24; t.tap = 0; }
        this.gifts = this.gifts.filter(g => { if (!near(g, t, R + 24)) return true; this.use(p, g.k); return false; });
      }
      for (const g of this.gifts) g.t -= dt; this.gifts = this.gifts.filter(g => g.t > 0);
      if (this.phase === 'play' && this.made < this.left && this.foes.length < this.most && (this.next -= dt) <= 0) { this.next = Math.max(.9, 2.6 - this.no * .25); this.foe(); }
      for (const f of this.foes) {
        f.kick = Math.max(0, f.kick - dt * 6); if (f.born > 0) { f.born -= dt; continue; } if (this.cut) continue;
        const q = KINDS[f.k]; f.think -= dt; f.gun -= dt; if (f.think <= 0) this.plan(f);
        if (!this.drive(f, f.d, q.v * dt)) { const k = this.cell(f.x + DX[f.d] * (R + 10), f.y + DY[f.d] * (R + 10)); if (k === BISCUIT) f.gun = Math.min(f.gun, .35); else f.think = Math.min(f.think, .12); }
        if (f.gun <= 0) { f.gun = q.gun * (.7 + Math.random() * .8); this.shoot(f, true); }
      }
      this.shots = this.shots.filter(s => !this.fly(s, dt));
      const own = this.shots.filter(s => !s.foe); for (const a of own) { const b = this.shots.find(s => s.foe && near(s, a, 17)); if (b) { this.burst(a.x, a.y, '#fff', 5); this.shots = this.shots.filter(s => s !== a && s !== b); } }
      if (this.phase !== 'play') return;
      if (this.made >= this.left && !this.foes.length) { this.shots = []; this.stop('clear', 'Level cleared!'); }
      else if (live().every(p => p.tank && p.tank.out)) this.stop('lost', 'No tanks left!');
    },
    over(won) {
      const sum = [...players.values()].reduce((a, p) => a + p.score, 0), no = this.no, total = this.total, best = record('tanks-' + total, sum);
      finish(() => [won ? tr('The cookies are safe!') : tr('The vacuums won'), tr('Level {0} of {1}', no, total) + '. ' + tr('Team total: {0}', sum) + '. ' + best()]);
    },

    /* ---- picture ---- */
    k() { const { W, H } = size(); return Math.min((W - 24) / FW, (H - 116) / FH); },
    /* floor and walls change rarely, so they are painted once and kept */
    paint() {
      if (!this.art) { this.art = document.createElement('canvas'); this.rug = document.createElement('canvas'); this.art.width = this.rug.width = FW; this.art.height = this.rug.height = FH; }
      const x = xmas(), g = this.art.getContext('2d'), u = this.rug.getContext('2d'), rnd = (i, j) => { const q = Math.sin(i * 91.7 + j * 37.3) * 9999; return q - Math.floor(q); }; this.look = x; this.dirty = false; u.clearRect(0, 0, FW, FH);
      for (let j = 0; j < 13; j++) for (let i = -1; i < 14; i++) { g.fillStyle = (x ? ['#dfeaf8', '#d3e1f3', '#e8f0fb'] : ['#5d7f78', '#58786f', '#638781'])[rnd(i, j) * 3 | 0]; g.fillRect(i * 120 + (j % 2) * 60, j * 60, 118, 58); g.fillStyle = x ? '#c3d5ec' : '#4a6760'; g.fillRect(i * 120 + (j % 2) * 60 + 118, j * 60, 2, 60); g.fillRect(i * 120 + (j % 2) * 60, j * 60 + 58, 120, 2); }
      const at = (i, j) => i < 0 || j < 0 || i >= COLS || j >= ROWS ? -1 : this.cells[j * COLS + i], box = (q, a, b, w, h, r, col) => { q.fillStyle = col; q.beginPath(); q.roundRect(a, b, w, h, r); q.fill(); };
      for (let j = 0; j < ROWS; j++) for (let i = 0; i < COLS; i++) {
        const k = at(i, j), a = i * CELL, b = j * CELL;
        if (k === BISCUIT) { box(g, a + 1, b + 2, 28, 28, 7, '#8f5f22'); box(g, a + 1, b, 28, 27, 7, '#e2ad62'); g.fillStyle = '#b97f38'; for (const [m, n] of [[9, 8], [20, 8], [9, 18], [20, 18]]) { g.beginPath(); g.arc(a + m, b + n, 2.2, 0, 7); g.fill(); } }
        if (k === BOOK) { const col = ['#c0392b', '#2c5aa0', '#7b3fa0', '#1e7d5a'][rnd(i >> 1, j >> 1) * 4 | 0], left = i % 2 === 0; g.fillStyle = INK; g.fillRect(a, b, 30, 30); g.fillStyle = col; g.fillRect(a + (left ? 2 : 0), b + (j % 2 ? 0 : 2), left ? 28 : 28, 28); g.fillStyle = '#fffaf2'; if (left) g.fillRect(a + 7, b + (j % 2 ? 0 : 2), 4, 28); else if (j % 2 === 0) g.fillRect(a + 2, b + 10, 18, 7); }
        if (k === MILK) { g.fillStyle = x ? '#8fc4ee' : '#f4f7ff'; g.beginPath(); g.roundRect(a, b, 30, 30, [[0, -1, -1, 0], [0, -1, 1, 0], [0, 1, 1, 0], [0, 1, -1, 0]].map(([p, q, m, n]) => at(i + p, j + q) !== MILK && at(i + m, j + n) !== MILK ? 16 : 0)); g.fill(); g.fillStyle = x ? '#b5daf6' : '#dbe4f8'; if (rnd(i, j) > .5) { g.beginPath(); g.ellipse(a + 14, b + 16, 9, 4, 0, 0, 7); g.fill(); } }
        if (k === RUG) for (let n = 0; n < 7; n++) { u.fillStyle = (x ? ['#d6263a', '#b81d30', '#e8505f'] : ['#e889b5', '#d873a3', '#f2a5c8'])[rnd(i + n, j * 3 + n) * 3 | 0]; u.beginPath(); u.arc(a + rnd(i * 7 + n, j) * 30, b + rnd(i, j * 7 + n) * 30, 9 + rnd(n, i) * 4, 0, 7); u.fill(); }
      }
    },
    /* a cardboard toy tank with eyes on its lid */
    tank(t, col) {
      c.save(); c.translate(t.x, t.y); c.rotate((t.d - 1) * Math.PI / 2); const w = t.roll % 12;
      for (const s of [-1, 1]) { c.fillStyle = INK; c.beginPath(); c.roundRect(s * 20 - 7, -26, 14, 52, 6); c.fill(); c.fillStyle = '#6d5a86'; for (let i = -26; i < 24; i += 12) { const y = i + 12 - w; if (y > -25 && y < 22) c.fillRect(s * 20 - 5, y, 10, 4); } }
      c.fillStyle = INK; c.beginPath(); c.roundRect(-17, -22, 34, 45, 8); c.fill(); c.fillStyle = col; c.beginPath(); c.roundRect(-14, -19, 28, 39, 6); c.fill();
      c.fillStyle = INK; c.beginPath(); c.roundRect(-6, -34 + t.kick * 6, 12, 30, 4); c.fill(); c.fillStyle = '#fffaf2'; c.fillRect(-3, -31 + t.kick * 6, 6, 22);
      circle(0, 3, 15, INK); circle(0, 3, 12, col); for (const s of [-1, 1]) { circle(s * 5, 0, 4.4, '#fff'); circle(s * 5, -1.6, 2.2, INK); }
      if (xmas()) { circle(0, 11, 7, '#fff'); circle(0, 11, 5, '#d6263a'); } c.restore();
    },
    vacuum(f) {
      const q = KINDS[f.k], n = performance.now(), off = this.cut > 0; c.save(); c.translate(f.x, f.y); if (f.born > 0) c.scale(1 - f.born / .7, 1 - f.born / .7); c.rotate((f.d - 1) * Math.PI / 2);
      c.strokeStyle = INK; c.lineWidth = 3; c.lineCap = 'round'; const a = off ? 0 : n / 70; for (const s of [-1, 1]) for (let i = 0; i < 3; i++) { const b = a * s + i * 2.1; c.beginPath(); c.moveTo(s * 17, -17); c.lineTo(s * 17 + Math.cos(b) * 10, -17 + Math.sin(b) * 10); c.stroke(); }
      c.fillStyle = INK; c.fillRect(-7, -31 + f.kick * 5, 14, 16); circle(0, 0, 25, INK); circle(0, 0, 22, f.gift && n % 400 < 200 ? '#ffd23f' : q.col); circle(0, 2, 15, '#ffffff30'); c.fillStyle = INK; c.beginPath(); c.roundRect(-13, -14, 26, 9, 4); c.fill();
      for (const s of [-1, 1]) circle(s * 6, -9.5, 2.8, off ? '#777' : '#ff5b5b'); for (let i = 0; i < f.hp - 1; i++) circle((i - (f.hp - 2) / 2) * 11, 8, 4, '#fff'); c.restore();
    },
    jar() {
      const { x, y } = JAR; c.fillStyle = INK; c.beginPath(); c.roundRect(x - 27, y - 24, 54, 53, 13); c.fill(); c.fillStyle = '#c9ecf5'; c.beginPath(); c.roundRect(x - 23, y - 20, 46, 45, 10); c.fill();
      for (let i = 0; i < this.cookies; i++) { const a = x + [-10, 10, 0][i], b = y + [13, 13, -2][i]; circle(a, b, 10, '#8f5f22'); circle(a, b, 8.5, '#d99a4a'); for (const [m, n] of [[-3, -2], [3, 1], [-1, 4]]) circle(a + m, b + n, 1.7, INK); }
      c.fillStyle = INK; c.beginPath(); c.roundRect(x - 25, y - 30, 50, 13, 5); c.fill(); c.fillStyle = '#e5383b'; c.beginPath(); c.roundRect(x - 22, y - 28, 44, 8, 3); c.fill();
    },
    gift(g) {
      if (g.t < 3 && performance.now() % 300 < 130) return; const [, col] = GIFTS[g.k]; circle(g.x, g.y, 25, INK); circle(g.x, g.y, 22, col); c.save(); c.translate(g.x, g.y); c.strokeStyle = c.fillStyle = '#fff'; c.lineWidth = 4; c.lineCap = c.lineJoin = 'round'; c.beginPath();
      if (g.k === 'shield') { c.moveTo(0, -13); c.lineTo(11, -8); c.quadraticCurveTo(10, 8, 0, 14); c.quadraticCurveTo(-10, 8, -11, -8); c.closePath(); c.fill(); }
      if (g.k === 'twin') { for (const s of [-6, 6]) { circle(s, -4, 4.5, '#fff'); c.fillRect(s - 3, 1, 6, 9); } }
      if (g.k === 'fort') { c.fillRect(-12, -9, 24, 6); c.fillRect(-10, -1, 22, 6); c.fillRect(-13, 7, 24, 6); }
      if (g.k === 'cut') { c.moveTo(4, -14); c.lineTo(-8, 3); c.lineTo(0, 3); c.lineTo(-4, 14); c.lineTo(9, -4); c.lineTo(1, -4); c.closePath(); c.fill(); }
      c.restore(); if (g.k === 'more') text('+2', g.x, g.y + 2, 26, '#fff');
    },
    draw() {
      const { W, H } = size(), k = this.k(); if (this.dirty || !this.art || this.look !== xmas()) this.paint();
      document.getElementById('mini').style.visibility = this.phase === 'ready' ? '' : 'hidden';                // the small QR code would cover a corner of the floor
      c.fillStyle = xmas() ? '#14365f' : INK; c.fillRect(0, 0, W, H); const [ox, oy] = this.on(0, 0); c.save(); c.translate(ox, oy); c.scale(k, k); c.save(); c.beginPath(); c.roundRect(0, 0, FW, FH, 14); c.clip();
      c.drawImage(this.art, 0, 0); this.jar(); const ps = live().filter(p => p.tank && !p.tank.out && !p.tank.dead);
      for (const f of this.foes) this.vacuum(f); for (const p of ps) this.tank(p.tank, p.color);
      for (const s of this.shots) { circle(s.x, s.y, 10, INK); circle(s.x, s.y, 7, s.col); if (s.foe) for (let i = 0; i < 4; i++) circle(s.x + Math.cos(i * 1.6 + s.x / 20) * 8, s.y + Math.sin(i * 1.6 + s.x / 20) * 8, 3.5, '#a9a2b5'); }
      c.drawImage(this.rug, 0, 0);
      for (const p of ps) { const t = p.tank; if (t.fx.shield) { c.strokeStyle = '#fff'; c.lineWidth = 4; c.globalAlpha = .55 + Math.sin(performance.now() / 90) * .35; c.beginPath(); c.arc(t.x, t.y, 38, 0, 7); c.stroke(); c.globalAlpha = 1; } }
      for (const g of this.gifts) this.gift(g); for (const b of this.bits) { c.globalAlpha = Math.max(0, b.a); circle(b.x, b.y, b.r, b.col); } c.globalAlpha = 1;
      for (const p of ps) text(p.name, p.tank.x, p.tank.y + (p.tank.y > FH - 60 ? -46 : 44), 22, xmas() ? INK : '#fff'); c.restore(); c.restore();
      text(tr('Level {0} of {1}', this.no, this.total), 30, 54, 40, '#fff', 'left'); text(tr('Vacuums left: {0}', Math.max(0, this.left - this.made) + this.foes.length), W * .42, 54, 36, '#ffd23f'); text(tr('Spare tanks: {0}', this.spare), W * .7, 54, 36, '#9be564');
      if (this.phase !== 'play') { const a = this.phase === 'ready' ? tr('Level {0} of {1}', this.no, this.total) : tr(this.why); c.fillStyle = '#24103fe0'; c.beginPath(); c.roundRect(W / 2 - 430, H / 2 - 105, 860, 210, 40); c.fill(); text(a, W / 2, H / 2 - (this.phase === 'ready' ? 26 : 0), 88, '#ffd23f'); if (this.phase === 'ready') text(tr('Protect the cookies!'), W / 2, H / 2 + 52, 42, '#fff'); }
    }
  };
  return { tanks };
}
