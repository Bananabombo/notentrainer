// Modus: Tonleitern & Hanon – auf Basis des Quintenzirkels, Ton für Ton geführt; rechts, links oder beide Hände
import { h, icon, burst, toast, segmented, toggle, field, setNum } from '../core/ui.js';
import { input } from '../core/input.js';
import { audio } from '../core/audio.js';
import { Keyboard } from '../core/keyboard.js';
import { drawStaff, COLORS } from '../core/staff.js';
import { SCALES, CIRCLE, transpose, pcOf, midiOf, noteName, majorSignature, keyLabel, pc } from '../core/music.js';
import { persisted, bumpProgress } from '../core/store.js';
import { record } from '../core/stats.js';
import { SCALE_TIPS, SCALE_FINGER } from '../core/tips.js';

const GROUPS = [
  ['Grundlagen', ['major', 'minor', 'harmonic', 'melodic']],
  ['Kirchentonarten', ['dorian', 'phrygian', 'lydian', 'mixolydian', 'locrian']],
  ['Pentatonik & Blues', ['pentMajor', 'pentMinor', 'blues']],
  ['Jazz', ['phrygDom', 'lydDom', 'altered']]
];
const CIRCLE_ORDER = CIRCLE.map(k => k.major);

// Hanon (Der Klaviervirtuose, 1873): Fünffinger-Muster, die Stufe für Stufe durch die Tonleiter wandern.
// Offsets in Tonleiterstufen; abwärts wird das Muster gespiegelt. Fingersatz ergibt sich aus der Stufe im Muster.
const HANON = {
  hanon1: { name: 'Hanon Nr. 1', up: [0, 2, 3, 4, 5, 4, 3, 2], desc: 'C-E-F-G-A-G-F-E – der Klassiker für unabhängige Finger 3, 4 und 5.' },
  hanon2: { name: 'Hanon Nr. 2', up: [0, 2, 5, 4, 3, 4, 3, 2], desc: 'C-E-A-G-F-G-F-E – Streckung zwischen 1 und 5, Kräftigung von 3 und 4.' },
  hanon3: { name: 'Hanon Nr. 3', up: [0, 2, 5, 4, 3, 2, 3, 4], desc: 'C-E-A-G-F-E-F-G – Beweglichkeit von 3, 4 und 5.' }
};
const FING = { 0: 1, 2: 2, 3: 3, 4: 4, 5: 5 };
const HANDS = [['r', 'Rechts'], ['l', 'Links'], ['both', 'Beide'], ['contrary', 'Gegenbewegung']];

export default {
  mount(root, ctx) {
    const q = ctx.route.query;
    const set = persisted('scales.settings', { l: 0, a: 0, type: 'major', dir: 'updown', octaves: 1, hint: true, ex: 'scale', hands: 'r' });
    if (q.l != null) { set.l = +q.l; set.a = +q.a || 0; }
    if (q.t) set.type = q.t;
    if (q.ex) set.ex = q.ex;
    set.ex ||= 'scale'; set.hands ||= 'r';

    // seq: Schritte; jeder Schritt hat parts [{ hand: 'R'|'L', s, octave, rel, finger }]
    let seq = [], step = 0, base = null, errors = 0, t0 = 0, done = false, timers = [], got = [], times = [];
    const tonic = () => ({ l: set.l, a: set.a });
    const isHanon = () => set.ex in HANON;
    const twoHands = () => set.hands === 'both' || set.hands === 'contrary';

    const title = h('div', { style: { fontFamily: 'var(--serif)', fontSize: '30px', letterSpacing: '-.01em' } });
    const sub = h('div', { style: { color: 'var(--muted)', fontSize: '14px' } });
    const staffEl = h('div.staff', { style: { maxWidth: '100%' } });
    const paper = h('div.paper', staffEl);
    const dots = h('div.progress-dots');
    const msg = h('div.msg.muted');
    const kb = new Keyboard({ from: 36, to: 84 });
    const keyChips = h('div.key-chips');
    const tipBox = h('details.tip-box', h('summary', '💡 Tipp'), h('p.tip-txt'), h('p.tip-txt.muted.tip-fing', SCALE_FINGER));
    const typeSel = h('select', { onchange: () => { set.type = typeSel.value; build(); } },
      GROUPS.map(([g, list]) => h('optgroup', { label: g }, list.map(t => h('option', { value: t }, SCALES[t].name)))));
    typeSel.value = set.type;
    const exSeg = segmented([['scale', 'Tonleiter'], ['hanon1', 'Hanon 1'], ['hanon2', 'Hanon 2'], ['hanon3', 'Hanon 3']], set.ex, v => { set.ex = v; syncControls(); build(); });
    const handSeg = segmented(HANDS, set.hands, v => { set.hands = v; build(); });
    const dirSeg = segmented([['up', 'Aufwärts'], ['updown', 'Auf & ab']], set.dir, v => { set.dir = v; build(); });
    const octSeg = segmented([['1', '1 Oktave'], ['2', '2 Oktaven']], String(set.octaves), v => { set.octaves = +v; build(); });
    function syncControls() {
      // Hanon: nur parallel (Gegenbewegung ist dort unüblich), Auf & ab gehört zur Übung
      const contraryBtn = handSeg.querySelector('[data-v="contrary"]') || [...handSeg.children].find(b => b.textContent === 'Gegenbewegung');
      if (contraryBtn) contraryBtn.hidden = isHanon();
      if (isHanon() && set.hands === 'contrary') { set.hands = 'both'; [...handSeg.children].forEach(b => b.classList.toggle('active', b.textContent === 'Beide')); }
      dirSeg.hidden = isHanon();
    }

    root.append(
      h('section.stage',
        h('div.row', keyChips),
        h('div.row', exSeg, typeSel, handSeg, dirSeg, octSeg)),
      h('section.stage.grow',
        h('div.row', h('div', title, sub), h('span.spacer'),
          h('button.btn.ghost', { onclick: listen }, icon('play'), 'Anhören'),
          h('button.btn', { onclick: build }, 'Neu starten'),
          h('button.btn.primary', { onclick: nextKey }, 'Nächste Tonart', icon('skip'))),
        paper, dots, h('div.feedback', msg), tipBox, kb.el));

    ctx.setSettings(() => [
      toggle('Nächste Taste auf der Klaviatur zeigen', set.hint, v => { set.hint = v; mark(); }),
      h('div.field-hint', 'Einhändig: Starte in einer beliebigen Oktave mit dem Grundton. Beidhändig: die linke Hand eine Oktave tiefer (parallel) bzw. vom selben Grundton aus gespiegelt (Gegenbewegung) – die Oktave ist frei. Melodisch Moll wird abwärts wie natürliches Moll gespielt.')
    ]);

    function renderChips() {
      keyChips.innerHTML = '';
      for (const r of CIRCLE_ORDER.concat([{ l: 4, a: -1 }])) {
        if (r.l === 4 && r.a === -1 && set.type !== 'major') continue;
        const active = r.l === set.l && r.a === set.a;
        keyChips.append(h('button' + (active ? '.active' : ''), { onclick: () => { set.l = r.l; set.a = r.a; build(); } }, noteName(r)));
      }
    }

    // Ton auf Stufe k (auch < 0 oder ≥ Stufenzahl) relativ zum Grundton
    function degree(ton, type, k) {
      const iv = SCALES[type].iv, n = iv.length;
      const o = Math.floor(k / n), i = ((k % n) + n) % n;
      const s = transpose(ton, iv[i]);
      return { s, rel: iv[i][0] + 12 * o, octOff: o + Math.floor((ton.l + iv[i][1]) / 7) };
    }
    function line() {
      const ton = tonic();
      const type = isHanon() && SCALES[set.type].iv.length !== 7 ? 'major' : set.type;
      const n = SCALES[type].iv.length;
      const out = []; // { k, type, fR, fL }
      if (isHanon()) {
        const pat = HANON[set.ex].up, top = n * set.octaves;
        for (let s = 0; s < top; s++) pat.forEach(o => out.push({ k: s + o, type, fR: FING[o], fL: 6 - FING[o] }));
        for (let s = top + 4; s > 4; s--) pat.forEach(o => out.push({ k: s - o, type, fR: 6 - FING[o], fL: FING[o] }));
        out.push({ k: 0, type, fR: 1, fL: 5 });
      } else {
        for (let k = 0; k <= n * set.octaves; k++) out.push({ k, type });
        if (set.dir === 'updown') { const down = set.type === 'melodic' ? 'minor' : set.type; for (let k = n * set.octaves - 1; k >= 0; k--) out.push({ k, type: down }); }
      }
      return { ton, type, out };
    }
    function build() {
      timers.forEach(clearTimeout); timers = [];
      renderChips(); syncControls();
      const { ton, type, out } = line();
      const def = SCALES[type];
      const startOct = set.octaves === 2 || isHanon() ? (ton.l <= 1 ? 4 : 3) : 4;
      seq = out.map(({ k, type: tp, fR, fL }) => {
        const r = degree(ton, tp, k), parts = [];
        if (set.hands !== 'l') parts.push({ hand: 'R', s: r.s, octave: startOct + r.octOff, rel: r.rel, finger: fR });
        if (set.hands === 'l' || set.hands === 'both') parts.push({ hand: 'L', s: r.s, octave: startOct - 1 + r.octOff, rel: r.rel - 12, finger: fL });
        // Gegenbewegung: links vom selben Grundton aus gespiegelt, eine Oktave tiefer (Hände kreuzen sich nicht)
        if (set.hands === 'contrary') { const m = degree(ton, tp, -k); parts.push({ hand: 'L', s: m.s, octave: startOct - 1 + m.octOff, rel: m.rel - 12, finger: null }); }
        return { parts };
      });
      step = 0; base = null; errors = 0; done = false; t0 = 0; got = []; times = [];
      const parent = def.parent ? transpose(ton, def.parent) : null;
      let sig = parent ? majorSignature(parent) : 0;
      if (Math.abs(sig) > 7) sig = 0;
      seq.sig = sig; seq.startOct = startOct;
      title.textContent = noteName(ton) + ' ' + (isHanon() ? `${def.name} · ${HANON[set.ex].name}` : def.name);
      tipBox.querySelector('summary').textContent = isHanon() ? '💡 Tipp: so übst du Hanon' : '💡 Tipp: so ist die Tonleiter aufgebaut';
      tipBox.querySelector('.tip-txt').textContent = isHanon()
        ? `${HANON[set.ex].desc} Spiel langsam und gleichmäßig, jeden Finger gleich laut – erst dann schneller. Rechts aufwärts 1-2-3-4-5, links 5-4-3-2-1 (Ziffern unter den Noten). Die App misst, wie gleichmäßig du spielst.`
        : (SCALE_TIPS[set.type] || '') + (twoHands() ? ' Beidhändig: Daumen und Finger 3/4 setzen in beiden Händen an unterschiedlichen Stellen über – erst langsam, Hände einzeln sicher, dann zusammen.' : '');
      tipBox.querySelector('.tip-fing').hidden = isHanon();
      const hd = { r: 'rechte Hand', l: 'linke Hand', both: 'beide Hände parallel', contrary: 'beide Hände in Gegenbewegung' }[set.hands];
      sub.textContent = (parent && sig ? `Vorzeichen wie ${keyLabel(parent)} (${Math.abs(sig)}${sig > 0 ? '♯' : '♭'})` : parent ? 'Keine Vorzeichen' : 'Mit Versetzungszeichen') + ' · ' + hd;
      dots.innerHTML = '';
      dots.hidden = seq.length > 40;
      if (!dots.hidden) seq.forEach(() => dots.append(h('span')));
      const startMidi = midiOf(ton, startOct);
      const lo = twoHands() || set.hands === 'l' ? startMidi - 24 : startMidi - 12;
      kb.setRange(Math.max(21, Math.min(lo, 48)), Math.min(108, Math.max(startMidi + 12 * set.octaves + 12, 84)));
      setMsg(twoHands() ? `Beide Hände: ${noteName(ton)} rechts und links gleichzeitig.` : 'Spiel den Grundton ' + noteName(ton) + ' – in beliebiger Oktave.', 'muted');
      render(true);
      mark();
    }
    function render(animate) {
      // lange Übungen (Hanon): nur einen Ausschnitt um die aktuelle Stelle zeigen
      const W = 16, from = seq.length > 32 ? Math.max(0, Math.min(seq.length - W, Math.floor(step / 8) * 8)) : 0;
      const win = seq.length > 32 ? seq.slice(from, from + W) : seq;
      const color = i => i < step ? COLORS.ok : i === step && !done ? COLORS.accent : COLORS.ink;
      const grand = twoHands();
      const clef = grand ? 'grand' : set.hands === 'l' ? 'bass' : 'treble';
      const notes = [];
      win.forEach((st, j) => {
        const i = from + j;
        for (const p of st.parts) notes.push({ clef: p.hand === 'L' ? 'bass' : 'treble', keys: [{ s: p.s, octave: p.octave }], color: color(i), dur: isHanon() ? 'q' : 'w',
          text: isHanon() && p.finger ? String(p.finger) : undefined, cls: animate ? 'enter' : i === step - 1 ? 'pulse' : '' });
      });
      const r = drawStaff(staffEl, { clef, keySig: seq.sig, notes, maxHeight: grand ? '36vh' : '26vh', width: Math.max(320, 90 + win.length * (isHanon() ? 34 : 44)) });
      if (animate && r.vfNotes) r.vfNotes.forEach((n, i) => { if (n._el) n._el.style.animationDelay = i * 20 + 'ms'; });
      [...dots.children].forEach((d, i) => d.className = i < step ? 'done' : i === step && !done ? 'cur' : '');
      if (seq.length > 40 && !done) sub.dataset.prog = `${step} / ${seq.length}`;
    }
    const startMidiOf = () => midiOf(tonic(), seq.startOct || 4);
    function mark() {
      kb.clear(); kb.clearLabels();
      const pcs = new Set(seq.flatMap(st => st.parts.map(p => pcOf(p.s))));
      for (let m = kb.from; m <= kb.to; m++) if (pcs.has(pc(m))) kb.mark(m, 'scale');
      if (!set.hint || done) return;
      const st = seq[step];
      for (const p of st.parts) {
        if (twoHands()) {
          const m = startMidiOf() + p.rel;
          if (got.some(g => pc(g) === pcOf(p.s) && (p.hand === 'L' ? g < m + 6 : g > m - 6))) continue;
          kb.mark(m, 'target'); kb.label(m, p.finger ? String(p.finger) : noteName(p.s));
        } else if (base == null) {
          for (let m = kb.from; m <= kb.to; m++) if (pc(m) === pcOf(p.s)) { kb.mark(m, 'target'); kb.label(m, p.finger ? String(p.finger) : '1'); }
        } else { const m = base + p.rel; kb.mark(m, 'target'); kb.label(m, p.finger ? String(p.finger) : noteName(p.s)); }
      }
    }
    function setMsg(t, cls) { msg.textContent = t; msg.className = 'msg ' + cls + (cls !== 'muted' ? ' pop' : ''); }
    function listen() {
      const b = base ?? startMidiOf();
      const dt = isHanon() ? 0.16 : 0.28;
      audio.unlock();
      seq.forEach((st, i) => timers.push(setTimeout(() => audio.playNotes(st.parts.map(p => b + p.rel), { dur: dt * 1.1, vel: 0.6 }), i * dt * 1000)));
    }
    function nextKey() {
      const i = CIRCLE_ORDER.findIndex(r => r.l === set.l && r.a === set.a);
      const n = CIRCLE_ORDER[(i + 1) % 12];
      set.l = n.l; set.a = n.a; build();
    }

    function wrong(midi, text) {
      errors++;
      kb.flash(midi, 'bad', 600);
      paper.className = 'paper'; void paper.offsetWidth; paper.className = 'paper bad';
      setMsg(text, 'bad');
      timers.push(setTimeout(() => { paper.className = 'paper'; }, 450));
    }
    function advance(midis) {
      midis.forEach(m => kb.flash(m, 'ok', 350));
      times.push(performance.now());
      step++; got = [];
      if (step >= seq.length) return finish();
      setMsg(`${step} / ${seq.length}`, 'muted');
      render(false); mark();
    }
    function onNote({ midi, src }) {
      if (done || !seq.length) return;
      const st = seq[step];
      if (!t0) t0 = performance.now();
      if (twoHands()) {
        // beide Hände: je Schritt zwei Töne (Reihenfolge egal, Oktave frei) – der tiefere gehört zur linken Hand
        if (got.includes(midi)) return;
        const need = st.parts.map(p => pcOf(p.s));
        const open = [...need]; for (const g of got) { const i = open.indexOf(pc(g)); if (i >= 0) open.splice(i, 1); }
        if (!open.includes(pc(midi))) return wrong(midi, `Erwartet: ${st.parts.map(p => (p.hand === 'R' ? 'rechts ' : 'links ') + noteName(p.s)).join(' · ')}`);
        got.push(midi);
        if (got.length < st.parts.length) { kb.flash(midi, 'ok', 300); mark(); return; }
        const sorted = [...got].sort((a, b) => a - b), L = st.parts.find(p => p.hand === 'L'), R = st.parts.find(p => p.hand === 'R');
        if (sorted[0] === sorted[1] || (pcOf(L.s) !== pcOf(R.s) && pc(sorted[0]) !== pcOf(L.s))) { got = []; return wrong(midi, 'Links tiefer, rechts höher – nochmal.'); }
        return advance(got);
      }
      const p = st.parts[0];
      if (base == null) {
        if (pc(midi) === pcOf(p.s)) base = midi - p.rel;
        else { kb.flash(midi, 'bad', 500); setMsg('Beginne mit dem Grundton ' + noteName(p.s) + '.', 'bad'); return; }
      }
      const expected = base + p.rel;
      const ok = midi === expected || (src === 'mic' && Math.abs(midi - expected) === 12);
      if (!ok) return wrong(midi, `Erwartet: ${noteName(p.s)}`);
      advance([midi]);
    }
    function finish() {
      done = true;
      const secs = (performance.now() - t0) / 1000;
      render(false); mark();
      paper.className = 'paper ok';
      burst(paper, { count: 28, spread: 160 });
      const clean = errors === 0;
      // Gleichmäßigkeit: wie stark schwanken die Abstände zwischen den Tönen?
      const iv = times.slice(1).map((t, i) => t - times[i]).filter(x => x > 0 && x < 3000);
      let even = null;
      if (iv.length >= 6) {
        const s = [...iv].sort((a, b) => a - b), med = s[s.length >> 1];
        const dev = iv.map(x => Math.abs(x - med)).sort((a, b) => a - b)[iv.length >> 1];
        even = Math.max(0, Math.round(100 * (1 - Math.min(1, 2 * dev / med))));
      }
      const per = iv.length ? iv.reduce((a, b) => a + b, 0) / iv.length : 0;
      const nps = per ? (1000 / per).toFixed(1) : null;
      bumpProgress('scales', { correct: clean ? 1 : 0, total: 1 });
      record('scales', `${set.l}:${set.a}:${set.type}:${set.ex}:${set.hands}`, { ok: clean, ms: secs * 1000, xp: (clean ? 15 : 6) + Math.round(seq.length / (isHanon() ? 3 : 1)) + (twoHands() ? 8 : 0), label: title.textContent + (twoHands() ? ' (beidhändig)' : set.hands === 'l' ? ' (links)' : '') });
      const evenTxt = even != null ? ` · Gleichmäßigkeit ${even} %${nps ? ` · ${nps} Töne/s` : ''}` : '';
      setMsg((clean ? `Fehlerfrei in ${secs.toFixed(1)} s! 🎉` : `Geschafft in ${secs.toFixed(1)} s · ${errors} Fehler`) + evenTxt, 'ok');
      if (even != null && even < 70) toast('Tipp: langsamer und gleichmäßiger spielen – Metronom im Kopf, jeder Ton gleich lang.');
      else if (clean) toast(isHanon() ? 'Sauber! Nächste Tonart – Hanon in allen Tonarten trainiert beide Hände gleich.' : 'Sauber gespielt – weiter im Quintenzirkel?');
    }

    const off = input.on('noteon', onNote);
    build();
    return () => { off(); kb.destroy(); timers.forEach(clearTimeout); };
  }
};
