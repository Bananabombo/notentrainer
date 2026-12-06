// Modus: Stimmführung („Lazy Singers“) – Akkordfolgen so greifen, dass sich jede Stimme so wenig wie möglich bewegt.
// Gemeinsame Töne bleiben liegen, die anderen Stimmen gehen zum nächstgelegenen Akkordton (meist ein Sekundschritt).
import { h, icon, burst, toast, segmented, field, toggle } from '../core/ui.js';
import { input } from '../core/input.js';
import { audio } from '../core/audio.js';
import { Keyboard } from '../core/keyboard.js';
import { drawStaff, COLORS } from '../core/staff.js';
import { CHORDS, IV, CIRCLE, transpose, pcOf, noteName, chordSymbol, spellMidi, pc } from '../core/music.js';
import { persisted, bumpProgress } from '../core/store.js';
import { record, addXP } from '../core/stats.js';

const MAJOR = [[0, 0], [2, 1], [4, 2], [5, 3], [7, 4], [9, 5], [11, 6]];
// Stufe (0–6), Akkordtyp, römische Bezeichnung
const P = (deg, type, rn) => ({ deg, type, rn });
export const PROGRESSIONS = {
  cadence: { name: 'Kadenz I – IV – V – I', chords: [P(0, 'maj', 'I'), P(3, 'maj', 'IV'), P(4, 'maj', 'V'), P(0, 'maj', 'I')], tip: 'Bei I → IV bleibt der Grundton liegen; bei IV → V gibt es keinen gemeinsamen Ton – dann gehen alle Stimmen schrittweise, die oberen gegen den Bass.' },
  pop: { name: 'Pop I – V – vi – IV', chords: [P(0, 'maj', 'I'), P(4, 'maj', 'V'), P(5, 'min', 'vi'), P(3, 'maj', 'IV')], tip: 'Unzählige Popsongs. Zwischen allen Nachbarakkorden gibt es gemeinsame Töne – zwei Finger bleiben fast immer liegen.' },
  fifties: { name: '50er I – vi – IV – V', chords: [P(0, 'maj', 'I'), P(5, 'min', 'vi'), P(3, 'maj', 'IV'), P(4, 'maj', 'V')], tip: 'I → vi: zwei Töne bleiben, nur einer geht einen Ganzton nach oben.' },
  ii_v_i: { name: 'ii – V – I (Dreiklänge)', chords: [P(1, 'min', 'ii'), P(4, 'maj', 'V'), P(0, 'maj', 'I')], tip: 'ii → V: ein gemeinsamer Ton; V → I: der Leitton (7. Stufe) steigt zum Grundton.' },
  ii_v_i7: { name: 'ii7 – V7 – Imaj7 (Jazz)', chords: [P(1, 'm7', 'ii7'), P(4, 'dom7', 'V7'), P(0, 'maj7', 'Imaj7')], tip: 'Das Geheimnis der Jazz-Stimmführung: die Septime eines Akkords sinkt einen Halbton und wird zur Terz des nächsten. Grundstellung und 2. Umkehrung wechseln sich ab.' },
  circle: { name: 'Quintfall vi – ii – V – I', chords: [P(5, 'min', 'vi'), P(1, 'min', 'ii'), P(4, 'maj', 'V'), P(0, 'maj', 'I')], tip: 'Jeder Schritt eine Quinte abwärts: immer ein gemeinsamer Ton, die anderen beiden gehen einen Schritt nach unten.' },
  canon: { name: 'Kanon-Folge (8 Akkorde)', chords: [P(0, 'maj', 'I'), P(4, 'maj', 'V'), P(5, 'min', 'vi'), P(2, 'min', 'iii'), P(3, 'maj', 'IV'), P(0, 'maj', 'I'), P(3, 'maj', 'IV'), P(4, 'maj', 'V')], tip: 'Die bekannte Barock-Folge: die Oberstimme kann fast stufenweise abwärts singen.' }
};
const KEYS = CIRCLE.map(k => k.major).slice(0, 12);

/** Akkord einer Stufe in einer Dur-Tonart */
export function stepChord(key, c) {
  const root = transpose(key, MAJOR[c.deg]);
  return { root, type: c.type, pcs: CHORDS[c.type].iv.map(k => pcOf(transpose(root, IV[k]))), sym: chordSymbol(root, c.type), rn: c.rn };
}
/** alle engen Lagen (Umkehrungen) eines Akkords mit n Stimmen in einem Tonbereich */
function closeVoicings(pcs, lo, hi) {
  const out = [];
  for (let r = 0; r < pcs.length; r++) {
    const order = [...pcs.slice(r), ...pcs.slice(0, r)];
    for (let start = lo; start <= hi; start++) {
      if (pc(start) !== order[0]) continue;
      const v = [start];
      for (let i = 1; i < order.length; i++) { let m = v[i - 1] + 1; while (pc(m) !== order[i]) m++; v.push(m); }
      if (v[v.length - 1] <= hi + 12) out.push(v);
    }
  }
  return out;
}
const moveCost = (a, b) => a.reduce((s, m, i) => s + Math.abs(m - b[i]), 0);
/** Voicing mit der geringsten Gesamtbewegung (Stimmen von unten nach oben gepaart) */
export function laziest(prev, pcs) {
  const cands = closeVoicings(pcs, prev[0] - 12, prev[0] + 12);
  let best = null, cost = Infinity;
  for (const v of cands) { const c = moveCost(prev, v); if (c < cost || (c === cost && Math.abs(v[0] - prev[0]) < Math.abs(best[0] - prev[0]))) { best = v; cost = c; } }
  return { voicing: best, cost };
}

export default {
  mount(root, ctx) {
    const q = ctx.route.query;
    const set = persisted('voicelead.settings', { prog: 'cadence', key: 0, strict: true });
    if (q.prog && PROGRESSIONS[q.prog]) set.prog = q.prog;
    let chords = [], idx = 0, played = [], prevV = null, firstTry = true, evalT = 0, waitRelease = false, totals = { you: 0, best: 0, perfect: 0, miss: 0 }, lock = false;

    const chips = h('div.vl-chips');
    const staffEl = h('div.staff', { style: { maxWidth: '640px' } });
    const paper = h('div.paper', { style: { flexDirection: 'column', minHeight: '220px' } }, staffEl);
    const moves = h('div.vl-moves');
    const msg = h('div.msg.muted');
    const kb = new Keyboard({ from: 48, to: 84 });
    const tipP = h('p.tip-txt');
    const progSel = h('select', { onchange: () => { set.prog = progSel.value; start(); } }, Object.entries(PROGRESSIONS).map(([k, p]) => h('option', { value: k }, p.name)));
    progSel.value = set.prog;
    const keySel = h('select', { onchange: () => { set.key = +keySel.value; start(); } }, KEYS.map((k, i) => h('option', { value: i }, noteName(k) + '-Dur')));
    keySel.value = set.key;

    root.append(h('div.split',
      h('section.stage',
        h('div.row', progSel, keySel, h('span.spacer'),
          h('button.btn.ghost', { onclick: listen }, icon('play'), 'Anhören'),
          h('button.btn.ghost', { onclick: showHint }, icon('eye'), 'Zeigen'),
          h('button.btn', { onclick: start }, 'Neu starten')),
        chips, paper, moves, h('div.feedback', msg), kb.el),
      h('aside.side',
        h('div.card.tip-card', h('h4', '🎶 Faule Sänger'),
          h('p.tip-txt', 'Stell dir jeden Finger als Sänger vor, der so wenig wie möglich laufen will:'),
          h('ol.vl-rules', h('li', 'Gemeinsame Töne bleiben liegen.'), h('li', 'Die anderen Stimmen gehen zum nächstgelegenen Akkordton – meist ein Halb- oder Ganztonschritt.'), h('li', 'Keine Sprünge – dafür ist die Umkehrung da.')),
          tipP),
        h('div.card', h('h4', 'Diese Runde'), h('div.vl-score')))));

    ctx.setSettings(() => [
      toggle('Nur die kürzeste Bewegung zählt', set.strict, v => { set.strict = v; }),
      h('div.field-hint', 'Aus: auch eine Lösung mit bis zu 2 Halbtönen mehr Bewegung gilt als richtig. Gegriffen wird mit einer Hand (3 Töne, bei Septakkorden 4) – der Bass kommt automatisch dazu.')
    ]);

    function start() {
      const key = KEYS[set.key];
      chords = PROGRESSIONS[set.prog].chords.map(c => stepChord(key, c));
      idx = 0; played = []; prevV = null; firstTry = true; totals = { you: 0, best: 0, perfect: 0, miss: 0 }; lock = false;
      waitRelease = input.held.size > 0;
      tipP.textContent = PROGRESSIONS[set.prog].tip;
      kb.clear(); kb.clearLabels(); moves.innerHTML = '';
      setMsg(`Greif ${chords[0].sym} in einer beliebigen Lage (eine Hand, eng).`, 'muted');
      renderChips(); renderStaff(); score();
    }
    function renderChips() {
      chips.innerHTML = '';
      chords.forEach((c, i) => chips.append(h('span.vl-chip' + (i < idx ? '.done' : i === idx ? '.cur' : ''), h('b', c.sym), h('small', c.rn))));
    }
    function spelled(m, c) {
      // Tonname passend zum Akkord schreiben (Es statt Dis in Es-Dur …)
      const k = CHORDS[c.type].iv.find(k => pcOf(transpose(c.root, IV[k])) === pc(m));
      const s = k ? transpose(c.root, IV[k]) : spellMidi(m).s;
      return { s, octave: Math.round((m - s.a - [0, 2, 4, 5, 7, 9, 11][s.l]) / 12) - 1 };
    }
    function renderStaff(extra) {
      const notes = played.map((v, i) => ({ keys: v.map(m => spelled(m, chords[i])), color: COLORS.ok, text: chords[i].sym }));
      if (extra) notes.push({ keys: extra.v.map(m => spelled(m, chords[idx])), color: extra.color, text: chords[idx].sym });
      drawStaff(staffEl, { clef: 'treble', notes, freeAcc: true, width: Math.max(300, 90 + Math.max(notes.length, chords.length) * 70), maxHeight: '30vh' });
    }
    function setMsg(t, cls) { msg.textContent = t; msg.className = 'msg ' + cls + (cls !== 'muted' ? ' pop' : ''); }
    function score() {
      const el = root.querySelector('.vl-score');
      el.innerHTML = '';
      el.append(h('div.st-barrow', h('span', 'Bewegung (Halbtöne)'), h('b', `${totals.you}`), h('span.muted', `optimal ${totals.best}`)),
        h('div.st-barrow', h('span', 'Perfekt geführt'), h('b', `${totals.perfect} / ${Math.max(0, idx - 1)}`)));
    }
    function bass(c) { let m = 36; while (pc(m) !== pcOf(c.root)) m++; return m; }
    function listen() {
      audio.unlock();
      let v = prevV || closeVoicings(chords[0].pcs, 60, 66)[0];
      chords.forEach((c, i) => {
        if (i > 0) v = laziest(v, c.pcs).voicing;
        const vv = v;
        setTimeout(() => { audio.playNotes([bass(c), ...vv], { dur: 1.0, vel: 0.55 }); }, i * 1100);
      });
    }
    function showHint() {
      if (lock) return;
      firstTry = false;
      const c = chords[idx];
      const v = prevV ? laziest(prevV, c.pcs).voicing : closeVoicings(c.pcs, 60, 66)[0];
      kb.clear('hint'); kb.clearLabels();
      v.forEach(m => { kb.mark(m, 'hint'); kb.label(m, noteName(spelled(m, c).s)); });
      if (prevV) showMoves(prevV, v, c, true);
      setMsg(prevV ? 'So bewegt sich jede Stimme am wenigsten – jetzt du!' : 'Zum Beispiel so – jetzt du!', 'hint');
    }
    function showMoves(a, b, c, hint) {
      moves.innerHTML = '';
      const prevC = chords[idx - 1];
      [...a].map((m, i) => [m, b[i]]).reverse().forEach(([x, y], i) => {
        const d = y - x;
        const lab = d === 0 ? 'bleibt' : (d > 0 ? '↑ ' : '↓ ') + Math.abs(d) + (Math.abs(d) === 1 ? ' Halbton' : ' Halbtöne');
        moves.append(h('div.vl-move' + (d === 0 ? '.stay' : Math.abs(d) <= 2 ? '.step' : '.jump') + (hint ? '.hint' : ''), { style: { '--i': i } },
          h('b', noteName(spelled(x, prevC).s)), ' → ', h('b', noteName(spelled(y, c).s)), h('small', lab)));
      });
    }

    function evaluate() {
      if (lock) return;
      const held = input.heldNotes();
      if (waitRelease) { if (!held.length) waitRelease = false; return; }
      const c = chords[idx];
      // ein Basston der linken Hand (unter C3) darf mitklingen – gewertet werden die Töne darüber
      const use = held.filter(m => m >= 48);
      clearTimeout(evalT);
      if (use.length < c.pcs.length) return;
      if (use.length > c.pcs.length) {
        evalT = setTimeout(() => { if (input.heldNotes().join() === held.join()) setMsg(`Bitte genau ${c.pcs.length} Töne in einer Hand greifen (eng, ohne Verdopplung).`, 'bad'); }, 700);
        return;
      }
      const pcsHeld = new Set(use.map(pc));
      const isChord = c.pcs.every(p => pcsHeld.has(p)) && pcsHeld.size === c.pcs.length;
      if (!isChord) {
        evalT = setTimeout(() => {
          if (input.heldNotes().join() !== held.join()) return;
          use.forEach(m => kb.flash(m, 'bad', 700));
          setMsg(`Das ist nicht ${c.sym} – gesucht: ${c.pcs.map(p => noteName(spelled(p + 60, c).s)).join(' – ')}`, 'bad');
          firstTry = false;
        }, 600);
        return;
      }
      const v = [...use].sort((a, b) => a - b);
      if (!prevV) return accept(v, 0, 0);
      const best = laziest(prevV, c.pcs), you = moveCost(prevV, v);
      const ok = you <= best.cost + (set.strict ? 0 : 2);
      if (ok) return accept(v, you, best.cost);
      evalT = setTimeout(() => {
        if (input.heldNotes().join() !== held.join()) return;
        if (firstTry) totals.miss++;
        firstTry = false;
        showMoves(prevV, v, c, false);
        renderStaff({ v, color: COLORS.bad });
        setMsg(`Richtiger Akkord, aber ${you} Halbtöne Bewegung – es geht mit ${best.cost}. Welche Stimme kann liegen bleiben?`, 'bad');
      }, 500);
    }
    function accept(v, you, best) {
      lock = true;
      const c = chords[idx];
      if (prevV) { showMoves(prevV, v, c, false); totals.you += you; totals.best += best; if (you === best) totals.perfect++; }
      v.forEach(m => kb.flash(m, 'ok', 700));
      audio.playNotes([bass(c)], { dur: 1, vel: 0.45 });
      played.push(v); prevV = v; idx++;
      const perfect = you === best;
      if (idx > 1) {
        record('voicelead', `${set.prog}:${set.key}:${idx - 1}`, { ok: firstTry && perfect, base: 5, label: `${chords[idx - 2].sym} → ${c.sym}` });
        setMsg(perfect ? (you === 0 ? 'Perfekt – nichts bewegt!' : `Perfekt – nur ${you} ${you === 1 ? 'Halbton' : 'Halbtöne'} Bewegung. 🎶`) : `Gut – ${you} statt ${best} Halbtöne.`, 'ok');
      } else setMsg(`${c.sym} – jetzt ${chords[1].sym} mit möglichst wenig Bewegung.`, 'ok');
      renderChips(); renderStaff(); score();
      if (idx >= chords.length) return finish();
      // gemeinsame Töne dürfen liegen bleiben: gewertet wird erst, wenn sich der Griff ändert
      firstTry = true; lock = false; waitRelease = false;
      lastHeld = input.heldNotes().join();
    }
    let lastHeld = '';
    function finish() {
      lock = true;
      const all = totals.perfect === chords.length - 1 && !totals.miss;
      burst(paper, { count: 30, spread: 160 });
      bumpProgress('voicelead', { correct: all ? 1 : 0, total: 1 });
      addXP('voicelead', all ? 15 : 6);
      setMsg(all ? `Alles auf Anhieb perfekt geführt – ${totals.you} Halbtöne Bewegung insgesamt! 🎉` : `Geschafft: ${totals.you} Halbtöne Bewegung (optimal ${totals.best})` + (totals.miss ? ` · ${totals.miss}× erst im zweiten Anlauf` : '') + '.', 'ok');
      toast(all ? 'Faule Sänger, fleißiger Pianist 🎶' : 'Nochmal – oder nächste Tonart?');
      setTimeout(() => { if (!destroyed) { lock = false; idx = 0; played = []; prevV = null; totals = { you: 0, best: 0, perfect: 0, miss: 0 }; renderChips(); renderStaff(); score(); setMsg(`Nochmal: ${chords[0].sym} greifen – oder Tonart wechseln.`, 'muted'); } }, 3500);
    }
    let destroyed = false;
    const schedule = () => {
      const cur = input.heldNotes().join();
      if (cur === lastHeld) return; // unverändert gehaltener Akkord wird nicht erneut gewertet
      lastHeld = '';
      clearTimeout(evalT); evalT = setTimeout(evaluate, 110);
    };
    const offs = [input.on('noteon', schedule), input.on('noteoff', schedule)];
    start();
    return () => { destroyed = true; offs.forEach(f => f()); kb.destroy(); clearTimeout(evalT); };
  }
};
