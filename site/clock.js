/* On the Dot: stop a hidden clock as close as you can to the given time. Loaded by the big screen only.
   Each phone measures its own time from the moment its STOP button appears, so a slow connection does not change the result. */
const INK = '#24103f', PAPER = '#fffaf2', SUN = '#ffd23f', FONT = '"Baloo 2",ui-rounded,"Trebuchet MS",sans-serif';
const TIMES = [3, 4, 5, 6, 7, 8, 9, 10, 12, 3.5, 4.5, 6.5];
const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0;[a[i], a[j]] = [a[j], a[i]]; } return a; };

export default function make(api) {
  const { c, text, circle, beep, send, live, players, finish, opt, tr, lang, xmas, views, view, size } = api;
  const secs = (v, n) => { const s = n == null ? String(v) : v.toFixed(n); return lang() === 'pl' ? s.replace('.', ',') : s; };
  const box = (x, y, w, h, r, col) => { c.fillStyle = col; c.beginPath(); c.roundRect(x, y, w, h, r); c.fill(); };
  const fit = (t, x, y, w, s, col, al) => { c.font = `800 ${s}px ${FONT}`; text(t, x, y, Math.min(s, s * w / c.measureText(t).width), col, al); };
  const clock = {
    start() { this.no = 0; this.total = opt('clock', 'rounds'); this.bag = shuffle([...TIMES]); this.phase = 'wait'; this.turns = shuffle(live()); this.goal = 0; this.done = new Map; },
    round() { if (this.no >= this.total) return this.over(); this.no++; this.goal = this.bag.pop(); this.done = new Map; this.starter(); },
    /* everybody starts the clock in turn */
    starter() {
      for (const p of live()) if (!this.turns.includes(p)) this.turns.push(p);
      let n = this.turns.length; do { this.by = this.turns.shift(); this.turns.push(this.by); } while (!this.by.on && --n > 0);
      this.phase = 'set'; this.t = 0; views();
    },
    leave(p) { if (this.phase === 'set' && p === this.by && live().length) this.starter(); }, join() { },
    view(p) {
      const goal = tr('Target: {0} s', secs(this.goal)), r = this.no + '-' + this.phase;
      if (this.phase === 'set') return p === this.by ? { v: 'press', r, on: 1, head: goal, sub: tr('You start the clock for everyone. Then stop it at the right moment.'), say: 'START' } : { v: 'wait', text: goal, sub: tr('{0} starts the clock. Get your thumb ready!', this.by.name) };
      if (this.phase === 'run') return this.done.has(p) ? { v: 'wait', text: tr('Stopped!'), sub: tr('Waiting for the others.') } : { v: 'press', r, e: Math.round(this.t * 1000), head: goal, sub: tr('Count in your head. Tap when the time is right!'), say: 'STOP' };
      if (this.phase === 'show') { const q = this.list.find(q => q.p === p); return { v: 'wait', chat: 1, text: this.t < this.end ? tr('Look at the big screen') : q && q.ms != null ? tr('Your time: {0} s', secs(q.ms / 1000, 2)) : tr('You did not stop the clock'), sub: this.t < this.end ? '' : tr('Your points: {0}', p.score) }; }
      return { v: 'wait', text: tr('Look at the big screen') };
    },
    msg(p, m) {
      if (m.t !== 'press' || m.r !== this.no + '-' + this.phase) return;
      if (this.phase === 'set' && p === this.by) { this.phase = 'run'; this.t = 0; beep(880, .35); for (const q of live()) send(q, { t: 'buzz', ms: 120 }); return views(); }
      if (this.phase !== 'run' || this.done.has(p)) return;
      /* the phone's own time, as long as it is plausible: the message can only be later than the tap, not much earlier */
      const here = this.t * 1000, ms = Number.isFinite(+m.ms) ? Math.max(0, Math.min(here + 250, Math.max(here - 1500, +m.ms))) : here; this.done.set(p, Math.round(ms)); beep(300, .06); view(p);
    },
    reveal() {
      this.list = [...new Set([...live(), ...this.done.keys()])].map(p => { const ms = this.done.get(p) ?? null; return { p, ms, off: ms == null ? Infinity : Math.abs(ms - this.goal * 1000) }; }).sort((a, b) => a.off - b.off);
      for (const q of this.list) { const place = this.list.findIndex(o => o.off === q.off); q.place = place; q.pts = q.ms == null ? 0 : Math.max(0, 3 - place); }
      this.gap = Math.min(1.2, 7 / this.list.length); this.end = 1 + this.list.length * this.gap; this.phase = 'show'; this.t = 0; this.paid = false; views();
    },
    /* the furthest off comes first, the winner last */
    at(i) { return 1 + (this.list.length - 1 - i) * this.gap; },
    step(dt) {
      if (!live().length) return; const was = this.t || 0; this.t = was + dt;
      if (this.phase === 'wait') return this.round();
      if (this.phase === 'set') { if (this.t > 25) this.starter(); return; }
      if (this.phase === 'run') { if (live().every(p => this.done.has(p)) || this.t > this.goal * 2 + 3) this.reveal(); return; }
      this.list.forEach((q, i) => { if (was < this.at(i) && this.t >= this.at(i)) beep(i ? 420 + (this.list.length - i) * 40 : 880, i ? .12 : .45); });
      if (!this.paid && this.t >= this.end) { this.paid = true; for (const q of this.list) q.p.score += q.pts; views(); }
      if (this.t > this.end + 4.5) this.round();
    },
    over() { const r = [...players.values()].sort((a, b) => b.score - a.score); finish(() => [r.length > 1 && r[0].score === r[1].score ? tr('It is a draw!') : tr('{0} wins!', r[0].name), tr('Points'), r.map(p => ({ name: p.name, color: p.color, v: p.score }))]); },

    draw() {
      const { W, H } = size(), x = xmas(), ink = '#fff'; c.fillStyle = x ? '#14365f' : '#4b3a86'; c.fillRect(0, 0, W, H); c.fillStyle = x ? '#1b4374' : '#564494';
      for (let i = 0; i < 24; i += 2) { c.beginPath(); c.moveTo(W / 2, H / 2); c.arc(W / 2, H / 2, W, i * .2618, (i + 1) * .2618); c.fill(); }
      document.getElementById('mini').style.visibility = this.phase === 'show' ? 'hidden' : '';
      if (this.phase === 'wait') return; text(tr('Round {0} of {1}', this.no, this.total), 40, 54, 42, ink, 'left');
      if (this.phase === 'show') return this.table(W, H);
      /* the watch has no hands: nothing on it moves in time, so it cannot be used for counting */
      const X = W / 2, Y = H * .45, R = 215; box(X - 32, Y - R - 58, 64, 60, 12, INK); circle(X, Y, R + 16, INK); circle(X, Y, R, PAPER); for (let i = 0; i < 12; i++) circle(X + Math.sin(i * .5236) * (R - 24), Y - Math.cos(i * .5236) * (R - 24), i % 3 ? 5 : 10, INK);
      text(secs(this.goal) + ' s', X, Y + 8, 150, INK); const run = this.phase === 'run';
      box(X - 480, Y + R + 34, 960, 84, 42, run ? '#16a34a' : INK); fit(run ? tr('The clock is running! Stop it on your phone.') : tr('{0} starts the clock', this.by.name), X, Y + R + 78, 900, 46, '#fff');
      const ps = live(), w = Math.min(230, (W - 200) / Math.max(1, ps.length)); ps.forEach((p, i) => { const a = X + (i - (ps.length - 1) / 2) * w, ok = run && this.done.has(p); c.globalAlpha = run && !ok ? .6 : 1; box(a - w / 2 + 5, H - 86, w - 10, 54, 27, p.color); fit((ok ? '✓ ' : '') + p.name, a, H - 57, w - 34, 30, INK); c.globalAlpha = 1; });
    },
    table(W, H) {
      const n = this.list.length, cols = n > 8 ? 2 : 1, rows = Math.ceil(n / cols), h = Math.min(92, (H - 250) / rows), w = cols > 1 ? (W - 120) / 2 : Math.min(1180, W - 120), top = 200 + (H - 230 - rows * h) / 2, s = h * .46;
      box(W / 2 - 260, 92, 520, 84, 42, INK); text(tr('Target: {0} s', secs(this.goal)), W / 2, 136, 50, SUN);
      this.list.forEach((q, i) => {
        const col = i / rows | 0, x = W / 2 - (cols * w + (cols - 1) * 20) / 2 + col * (w + 20), y = top + (i % rows) * h, open = this.t >= this.at(i), win = open && q.place === 0 && q.ms != null; box(x, y, w, h - 12, 22, win ? SUN : PAPER);
        if (!open) return text('?', x + w / 2, y + h / 2 - 4, s, '#b9aeca'); const my = y + h / 2 - 4;
        box(x + 10, y + 9, w * .34, h - 30, 18, q.p.color); fit(q.p.name, x + 10 + w * .17, my, w * .3, s, INK);
        if (q.ms == null) return fit(tr('did not stop'), x + w * .6, my, w * .4, s * .85, INK); const d = (q.ms - this.goal * 1000) / 1000;
        text(secs(q.ms / 1000, 2) + ' s', x + w * .5, my, s, INK); text((d < 0 ? '−' : '+') + secs(Math.abs(d), 2) + ' s', x + w * .7, my, s * .85, Math.abs(d) < .3 ? '#0b7a35' : '#b3261e'); if (q.pts) text('+' + q.pts, x + w - 30, my, s, INK, 'right');
      });
    }
  };
  return { clock };
}
