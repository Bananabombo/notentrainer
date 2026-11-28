// Modus: Theorie – Lektionen mit Herleitungen, Hörbeispielen und Aufgaben am Instrument
import { h, icon, burst, toast } from '../core/ui.js';
import { input } from '../core/input.js';
import { audio } from '../core/audio.js';
import { Keyboard } from '../core/keyboard.js';
import { drawStaff, COLORS } from '../core/staff.js';
import { noteName, pc } from '../core/music.js';
import { persisted, bumpProgress } from '../core/store.js';
import { addXP } from '../core/stats.js';
import { LESSONS } from '../core/lessons.js';
import { go } from '../app.js';

const done = persisted('theory.done', {});      // { lessonId: { tasks: {i: ts}, at: ts } }
const LET = { C: 0, D: 1, E: 2, F: 3, G: 4, A: 5, B: 6 }, SEMI = [0, 2, 4, 5, 7, 9, 11];
/** 'F#4' → { s: {l, a}, octave, midi }; ohne Oktave nur Tonklasse */
function parse(str) {
  const m = /^([A-G])(##|#|bb|b)?(-?\d)?$/.exec(str);
  const l = LET[m[1]], a = { '#': 1, '##': 2, b: -1, bb: -2 }[m[2]] || 0, octave = m[3] != null ? +m[3] : 4;
  return { s: { l, a }, octave, midi: 12 * (octave + 1) + SEMI[l] + a, pc: ((SEMI[l] + a) % 12 + 12) % 12 };
}
const rich = text => text.split(/\*\*/).map((t, i) => i % 2 ? h('b', t) : t);
const lessonState = id => done[id] || { tasks: {} };
const taskCount = l => l.blocks.filter(b => b.task).length;

export default {
  mount(root, ctx) {
    const id = ctx.route.params[0];
    const lesson = LESSONS.find(l => l.id === id);
    return lesson ? mountLesson(root, ctx, lesson) : mountList(root, ctx);
  }
};

function mountList(root) {
  root.append(
    h('p.th-intro', 'Musiktheorie Schritt für Schritt: jede Lektion leitet her, warum etwas so ist, mit Hörbeispielen und kleinen Aufgaben zum Mitspielen am Piano.'),
    h('div.th-list', LESSONS.map((l, i) => {
      const st = lessonState(l.id), n = taskCount(l), k = Object.keys(st.tasks || {}).length;
      const t = h('h3', l.title);
      return h('button.th-card' + (st.at ? '.done' : ''), { style: { '--i': i }, onclick: () => go('#/theory/' + l.id, t) },
        h('span.th-num', st.at ? '✓' : String(i + 1)), h('div', t, h('p', l.sub), n ? h('div.th-prog', h('i', { style: { width: (100 * k / n) + '%' } })) : ''));
    })));
}

function mountLesson(root, ctx, lesson) {
  ctx.setTitle(lesson.title, lesson.sub);
  const idx = LESSONS.indexOf(lesson);
  const st = lessonState(lesson.id);
  const kb = new Keyboard({ from: 48, to: 84 });
  const tasks = [];
  let active = null, seqPos = 0, timers = [], evalT = 0;

  const later = (fn, ms) => { const t = setTimeout(fn, ms); timers.push(t); return t; };
  function showOnKb(midis, cls = 'hint', ms = 1600) {
    kb.clear(cls); kb.clearLabels();
    midis.forEach(m => { kb.mark(m, cls); kb.label(m, noteName(spellOf(m, midis)).replace(/\d/g, '')); });
    if (ms) later(() => { kb.clear(cls); kb.clearLabels(); }, ms);
  }
  const spellCache = new Map();
  const spellOf = m => spellCache.get(m) || { l: 0, a: 0 };

  // ---------- Blöcke ----------
  const body = h('article.th-body');
  lesson.blocks.forEach((b, bi) => {
    if (b.p) body.append(h('p', rich(b.p)));
    else if (b.tip) body.append(h('div.th-tip', h('span', '💡'), h('div', rich(b.tip))));
    else if (b.table) body.append(h('div.res-table-wrap', h('table.th-table', b.table.map((r, i) => h('tr', r.map(c => h(i ? 'td' : 'th', c)))))));
    else if (b.link) body.append(h('button.btn.ghost.th-link', { onclick: () => go(b.link.to) }, icon('sparkle'), b.link.label, ' →'));
    else if (b.ex) body.append(example(b.ex));
    else if (b.task) body.append(task(b.task, bi));
  });

  function example(ex) {
    const groups = ex.notes.map(n => (Array.isArray(n) ? n : [n]).map(parse));
    groups.flat().forEach(n => spellCache.set(n.midi, n.s));
    const clef = ex.clef || (groups.flat().every(n => n.midi < 60) ? 'bass' : 'treble');
    const staffEl = h('div.staff');
    const card = h('figure.th-ex', h('div.paper.th-paper', staffEl), h('figcaption', h('span', ex.caption || ''),
      h('button.btn.ghost.small', { onclick: play }, icon('play'), 'Anhören')));
    const W = Math.max(220, 90 + groups.length * 56);
    staffEl.style.maxWidth = Math.round(W * 1.25) + 'px';
    const draw = (hi = -1) => drawStaff(staffEl, { clef, width: W, freeAcc: true, notes: groups.map((g, i) => ({ keys: g.map(n => ({ s: n.s, octave: n.octave })), dur: ex.durs ? ex.durs[i] : 'w', color: i === hi ? COLORS.accent : undefined })) });
    requestAnimationFrame(() => draw());
    function play() {
      audio.unlock();
      const chordMode = ex.chord || groups.some(g => g.length > 1);
      const beatSec = 0.5;
      let t = 0;
      groups.forEach((g, i) => {
        const dur = ex.beats ? ex.beats[i] * beatSec : chordMode ? 1.1 : 0.55;
        later(() => { audio.playNotes(g.map(n => n.midi), { dur: Math.max(0.3, dur * 0.95), vel: 0.6 }); showOnKb(g.map(n => n.midi), 'hint', dur * 1000); draw(i); }, t * 1000);
        t += dur + (chordMode ? 0.15 : 0);
      });
      later(() => draw(), t * 1000 + 200);
    }
    return card;
  }

  function task(tk, bi) {
    const want = tk.want.map(w => parse(w));
    want.forEach(n => spellCache.set(n.midi, n.s));
    const status = h('div.th-status');
    const solved = !!(st.tasks || {})[bi];
    const el = h('div.th-task' + (solved ? '.solved' : ''),
      h('div.th-task-head', h('span.th-badge', solved ? '✓' : '♪'), h('div.th-ask', rich(tk.ask))),
      status,
      h('div.row.th-task-btns',
        h('button.btn.ghost.small', { onclick: () => activate(t) }, icon('hand'), 'Los'),
        h('button.btn.ghost.small', { onclick: () => solution(t) }, icon('eye'), 'Lösung')));
    const t = { tk, bi, want, el, status, solved };
    el.addEventListener('click', e => { if (!e.target.closest('button') && active !== t) activate(t); });
    tasks.push(t);
    return el;
  }
  function activate(t) {
    if (active) active.el.classList.remove('active');
    active = t; seqPos = 0;
    t.el.classList.add('active');
    kb.clear('target'); kb.clear('ok');
    t.status.className = 'th-status muted';
    t.status.textContent = t.tk.kind === 'chord' ? 'Greif den Akkord – die App hört zu.' : t.tk.kind === 'seq' ? `Spiel die Töne nacheinander (0 / ${t.want.length}).` : 'Spiel den Ton – die App hört zu.';
  }
  function solution(t) {
    activate(t);
    // Töne ab C4 aufwärts stapeln; bei Umkehrungen den geforderten Basston zuerst
    let order = t.want;
    if (t.tk.bass) { const bp = parse(t.tk.bass).pc, i = order.findIndex(n => n.pc === bp); order = [...order.slice(i), ...order.slice(0, i)]; }
    let prev = 59;
    const midis = order.map(n => { let m = prev + 1; while (pc(m) !== n.pc) m++; if (t.tk.kind !== 'note') prev = m; return m; });
    const shown = order;
    shown.forEach((n, i) => spellCache.set(midis[i], n.s));
    if (t.tk.kind === 'seq') midis.forEach((m, i) => later(() => { audio.playNotes([m], { dur: 0.5 }); showOnKb([m], 'hint', 450); }, i * 420));
    else { audio.playNotes(midis, { dur: 1.2, arpeggio: t.tk.kind === 'chord' ? 0.03 : 0 }); showOnKb(midis, 'hint', 2500); }
    t.status.className = 'th-status hint';
    t.status.textContent = 'Lösung: ' + t.want.map(n => noteName(n.s)).join(' – ') + (t.tk.bass ? ` (${noteName(parse(t.tk.bass).s)} unten)` : '') + ' · jetzt du!';
    t.peeked = true;
  }
  function solve(t, midis) {
    midis.forEach(m => kb.flash(m, 'ok', 900));
    t.el.classList.add('solved', 'pop'); t.el.querySelector('.th-badge').textContent = '✓';
    t.status.className = 'th-status ok';
    t.status.textContent = ['Richtig!', 'Genau!', 'Super!', 'Sitzt!'][Math.floor(Math.random() * 4)];
    burst(t.el.querySelector('.th-badge'), { count: 14, spread: 80 });
    if (!t.solved) {
      t.solved = true;
      const s = lessonState(lesson.id); s.tasks = { ...(s.tasks || {}), [t.bi]: Date.now() };
      addXP('theory', t.peeked ? 2 : 5, { ok: t.peeked ? 0 : 1, total: 1 });
      if (tasks.every(x => x.solved) && !s.at) { s.at = Date.now(); later(() => { toast(`🎓 Lektion „${lesson.title}“ geschafft!`); addXP('theory', 15); }, 700); bumpProgress('theory', { correct: 1, total: 1 }); }
      done[lesson.id] = s;
    }
    active = null;
    t.el.classList.remove('active');
    // nächste offene Aufgabe vorbereiten
    const nxt = tasks.find(x => !x.solved && tasks.indexOf(x) > tasks.indexOf(t));
    if (nxt) later(() => { activate(nxt); nxt.el.scrollIntoView({ behavior: 'smooth', block: 'center' }); }, 1100);
  }
  function wrong(t, midi) {
    kb.flash(midi, 'bad', 600);
    t.status.className = 'th-status bad';
    t.status.textContent = `${midiLabel(midi)} – nicht ganz.` + (t.tk.kind === 'seq' ? ' Nochmal von vorn.' : '');
  }
  const midiLabel = m => { const s = spellCache.get(m); return s ? noteName(s) : ['C', 'Cis', 'D', 'Es', 'E', 'F', 'Fis', 'G', 'As', 'A', 'B', 'H'][pc(m)]; };

  function onNote({ midi }) {
    const t = active || tasks.find(x => !x.solved);
    if (!t) return;
    if (!active) activate(t);
    const k = t.tk.kind;
    if (k === 'note') {
      if (pc(midi) === t.want[0].pc) solve(t, [midi]); else wrong(t, midi);
    } else if (k === 'seq') {
      if (pc(midi) === t.want[seqPos].pc) {
        seqPos++; kb.flash(midi, 'ok', 400);
        t.status.className = 'th-status muted'; t.status.textContent = `Weiter so … (${seqPos} / ${t.want.length})`;
        if (seqPos >= t.want.length) solve(t, [midi]);
      } else { wrong(t, midi); seqPos = pc(midi) === t.want[0].pc ? 1 : 0; }
    } else if (k === 'chord') {
      clearTimeout(evalT);
      evalT = setTimeout(() => evalChord(t), 120);
    }
  }
  function evalChord(t) {
    const held = input.heldNotes();
    if (held.length < t.want.length) return;
    const pcs = new Set(held.map(pc)), need = new Set(t.want.map(n => n.pc));
    const ok = [...need].every(p => pcs.has(p)) && [...pcs].every(p => need.has(p));
    const bassOk = !t.tk.bass || pc(held[0]) === parse(t.tk.bass).pc;
    if (ok && bassOk) return solve(t, held);
    t.status.className = 'th-status bad';
    t.status.textContent = ok ? `Richtige Töne – aber ${noteName(parse(t.tk.bass).s)} muss ganz unten liegen.` : [...need].every(p => pcs.has(p)) ? 'Ein Ton zu viel.' : 'Noch nicht – ' + (pcs.size < need.size ? 'es fehlt noch ein Ton.' : 'ein Ton passt nicht.');
  }

  // ---------- Navigation ----------
  const prev = LESSONS[idx - 1], next = LESSONS[idx + 1];
  const nav = h('div.th-nav',
    prev ? h('button.btn.ghost', { onclick: () => go('#/theory/' + prev.id) }, icon('back'), prev.title) : h('span'),
    h('button.btn.ghost', { onclick: () => go('#/theory') }, 'Alle Lektionen'),
    next ? h('button.btn.primary', { onclick: () => go('#/theory/' + next.id) }, next.title, icon('skip')) : h('span'));
  root.append(h('div.th-wrap', body, nav), h('div.th-kb', kb.el));

  const off = input.on('noteon', onNote);
  return () => { off(); kb.destroy(); timers.forEach(clearTimeout); clearTimeout(evalT); };
}
