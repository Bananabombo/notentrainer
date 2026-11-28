// Lernhilfen: Herleitungen, Eselsbrücken und Merkhilfen für Akkorde, Noten und Tonleitern.
// Allgemeine Tipps verraten die Lösung nicht; die konkreten Herleitungen werden erst nach einem Fehler oder „Zeigen“ eingeblendet.
import { CHORDS, IV, ROOTS, transpose, pcOf, noteName, chordSymbol } from './music.js';

export const IV_NAME = {
  P1: ['Grundton', 0], m2: ['kleine Sekunde', 1], M2: ['große Sekunde', 2], A2: ['übermäßige Sekunde', 3], m3: ['kleine Terz', 3], M3: ['große Terz', 4],
  P4: ['reine Quarte', 5], A4: ['übermäßige Quarte', 6], d5: ['verminderte Quinte', 6], P5: ['reine Quinte', 7], A5: ['übermäßige Quinte', 8],
  m6: ['kleine Sexte', 8], M6: ['große Sexte', 9], d7: ['verminderte Septime', 9], m7: ['kleine Septime', 10], M7: ['große Septime', 11],
  m9: ['kleine None', 13], M9: ['große None', 14], A9: ['übermäßige None', 15], P11: ['Undezime', 17], A11: ['übermäßige Undezime', 18], m13: ['kleine Tredezime', 20], M13: ['große Tredezime', 21]
};

// Aufbau je Akkordtyp – ohne konkrete Tonnamen (verrät die Lösung nicht)
const TYPE_TIP = {
  maj: 'Dur-Dreiklang: unten eine große Terz (4 Halbtöne), darauf eine kleine Terz (3). Grundton – 4 – 3.',
  min: 'Moll-Dreiklang: unten eine kleine Terz (3 Halbtöne), darauf eine große (4). Trick: Dur-Akkord greifen und die mittlere Taste einen Halbton tiefer.',
  dim: 'Vermindert: zwei kleine Terzen übereinander (3 + 3). Wie Moll, nur die Quinte einen Halbton tiefer.',
  aug: 'Übermäßig: zwei große Terzen (4 + 4). Wie Dur, nur die Quinte einen Halbton höher – symmetrisch, darum klingt er „schwebend“.',
  sus2: 'sus2: die Terz wird durch die große Sekunde ersetzt (2 Halbtöne über dem Grundton) – weder Dur noch Moll.',
  sus4: 'sus4: statt der Terz die Quarte (5 Halbtöne über dem Grundton). Löst sich gern in den Dur-Akkord auf.',
  maj7: 'maj7: Dur-Dreiklang plus große Septime – die liegt einen Halbton unter dem nächsten Grundton.',
  dom7: 'Dominantseptakkord (7): Dur-Dreiklang plus kleine Septime – einen Ganzton unter dem nächsten Grundton. Will sich eine Quinte tiefer auflösen (G7 → C).',
  m7: 'm7: Moll-Dreiklang plus kleine Septime (Ganzton unter dem Grundton).',
  m7b5: 'Halbvermindert (m7♭5): verminderter Dreiklang plus kleine Septime – also 3 + 3 + 4 Halbtöne.',
  dim7: 'Vermindert-Sept (°7): nur kleine Terzen übereinander (3 + 3 + 3). Symmetrisch – es gibt nur drei verschiedene!',
  maj6: 'Sextakkord (6): Dur-Dreiklang plus große Sexte (ein Ganzton über der Quinte). Gleiche Töne wie der m7-Akkord eine kleine Terz tiefer.',
  m6: 'm6: Moll-Dreiklang plus große Sexte (ein Ganzton über der Quinte).',
  mMaj7: 'm(maj7): Moll-Dreiklang plus große Septime (Halbton unter dem Grundton) – der „Krimi-Akkord“.',
  maj9: 'maj9: maj7 plus große None (= Sekunde eine Oktave höher). Grundton oder Quinte dürfen fehlen.',
  dom9: '9: Dominantseptakkord plus große None (Sekunde eine Oktave höher). Quinte darf fehlen.',
  m9: 'm9: m7 plus große None (Sekunde eine Oktave höher). Quinte darf fehlen.',
  dom13: '13: Dominantseptakkord plus große Tredezime (= Sexte eine Oktave höher). Meist ohne Quinte und None gegriffen: 1 – 3 – ♭7 – 13.',
  b9: '7♭9: Dominantseptakkord plus kleine None – ein Halbton über dem Grundton (eine Oktave höher). Klingt dunkel, typisch vor Moll.',
  s9: '7♯9: Dominantseptakkord plus übermäßige None – klingt wie kleine und große Terz zugleich („Hendrix-Akkord“).',
  six9: '6/9: Dur-Dreiklang plus Sexte und None – offen und hell, ohne Septime.'
};
export const chordTypeTip = type => TYPE_TIP[type] || '';

const isBlack = pc => [1, 3, 6, 8, 10].includes(pc);
function pattern(root, type) {
  return CHORDS[type].iv.map(k => isBlack(pcOf(transpose(root, IV[k]))) ? 'schwarz' : 'weiß');
}

/** Konkrete Herleitung eines Akkords (zeigt die Töne) */
export function chordDerivation(root, type) {
  const ivs = CHORDS[type].iv;
  const parts = ivs.map(k => {
    const s = transpose(root, IV[k]);
    const [nm, semi] = IV_NAME[k];
    return k === 'P1' ? `${noteName(s)} (Grundton)` : `${noteName(s)} (${nm}, ${semi} Halbtöne)`;
  });
  const out = [`${chordSymbol(root, type)} = ${parts.join(' + ')}`];
  // Tastenmuster bei Dreiklängen: welche anderen Akkorde greifen sich genauso?
  if (ivs.length === 3) {
    const pat = pattern(root, type).join('–');
    const same = ROOTS.filter(r => pcOf(r) !== pcOf(root) && pattern(r, type).join('–') === pat).map(r => chordSymbol(r, type));
    out.push(`Tastenmuster ${pat}` + (same.length ? ` – genauso wie ${same.join(', ')}.` : ' – das gibt es nur bei diesem Akkord.'));
  }
  if (type === 'min') out.push(`Vom Dur-Akkord ${chordSymbol(root, 'maj')} aus: nur die Terz einen Halbton tiefer.`);
  if (type === 'dom7' || type === 'maj7' || type === 'm7') out.push(`Erst den Dreiklang ${chordSymbol(root, type === 'm7' ? 'min' : 'maj')} greifen, dann die Septime dazunehmen.`);
  if (type === 'maj6') { const rel = transpose(root, [9, 5]); out.push(`Gleiche Töne wie ${chordSymbol(rel, 'm7')}.`); }
  if (type === 'm7b5') { const rel = transpose(root, [3, 2]); out.push(`Gleiche Töne wie ${chordSymbol(rel, 'm6')}.`); }
  return out;
}

export function chordFingering(n, voicing) {
  if (voicing && voicing.startsWith('rootless')) return 'Linke Hand eng um das mittlere C – den Grundton spielt in der Band der Bass.';
  if (voicing === 'shell') return 'Shell links: kleiner Finger auf den Grundton, dann Terz/Septime mit 2 und 1 (oder 3 und 1).';
  return n <= 3 ? 'Fingersatz: rechts 1–3–5, links 5–3–1.' : n === 4 ? 'Fingersatz: rechts 1–2–3–5, links 5–3–2–1.' : 'Großer Akkord: auf beide Hände verteilen – links Grundton (+ Septime), rechts der Rest.';
}

// ---------------------------------------------------------------- Notenlesen
const CLEF_TIP = {
  treble: 'Violinschlüssel: Linien von unten E – G – H – D – F („Es Geht Hurtig Durch Fleiß“), Zwischenräume F – A – C – E. Der Schlüssel kringelt sich um die G-Linie.',
  bass: 'Bassschlüssel: Linien von unten G – H – D – F – A („Geh Hin, Du Faule Anna“), Zwischenräume A – C – E – G („Alle Clowns Essen Gern“). Die zwei Punkte umrahmen die F-Linie.'
};
export const clefTip = clef => CLEF_TIP[clef] || CLEF_TIP.treble;

const BOTTOM = { treble: 4 * 7 + 2, bass: 2 * 7 + 4 }; // E4 bzw. G2 (Diatonik-Index)
const ORD = ['1.', '2.', '3.', '4.', '5.'];
/** Wo liegt die Note und wie kommt man darauf? d = Diatonik-Index (Oktave·7 + Buchstabe) */
export function noteTip(clef, d, a = 0, name = noteName({ l: d % 7, a })) {
  const p = d - BOTTOM[clef];
  const acc = a > 0 ? ' Das ♯ macht daraus die Taste einen Halbton höher (meist die schwarze rechts daneben).' : a < 0 ? ' Das ♭ macht daraus die Taste einen Halbton tiefer (meist die schwarze links daneben).' : '';
  let where;
  if (p >= 0 && p <= 8) where = p % 2 === 0 ? `auf der ${ORD[p / 2]} Linie von unten` : `im ${ORD[(p - 1) / 2]} Zwischenraum von unten`;
  else if (p < 0) { const n = Math.ceil(-p / 2); where = (-p) % 2 === 0 ? `auf der ${n}. Hilfslinie unter dem System` : n === 1 && p === -1 ? 'direkt unter der untersten Linie' : `unter der ${n - 1}. Hilfslinie`; }
  else { const q = p - 8, n = Math.ceil(q / 2); where = q % 2 === 0 ? `auf der ${n}. Hilfslinie über dem System` : q === 1 ? 'direkt über der obersten Linie' : `über der ${n - 1}. Hilfslinie`; }
  // Orientierungspunkte
  const marks = clef === 'treble' ? [[28, 'das mittlere C (1. Hilfslinie unten)'], [32, 'das G (2. Linie)'], [35, 'das C im 3. Zwischenraum'], [42, 'das hohe C (2. Hilfslinie oben)']]
    : [[28, 'das mittlere C (1. Hilfslinie oben)'], [24, 'das F (4. Linie)'], [21, 'das C im 2. Zwischenraum'], [14, 'das tiefe C (2. Hilfslinie unten)']];
  const [md, ml] = marks.reduce((b, m) => Math.abs(m[0] - d) < Math.abs(b[0] - d) ? m : b);
  const steps = d - md;
  const rel = steps === 0 ? `Das ist ${ml}.` : `Von ${ml} aus ${Math.abs(steps)} ${Math.abs(steps) === 1 ? 'Stufe' : 'Stufen'} ${steps > 0 ? 'nach oben' : 'nach unten'} (Linie → Zwischenraum → Linie …).`;
  return `${name}: liegt ${where}. ${rel}${acc}`;
}

// ---------------------------------------------------------------- Tonleitern
export const SCALE_TIPS = {
  major: 'Dur: Ganzton – Ganzton – Halbton – Ganzton – Ganzton – Ganzton – Halbton. Die Halbtöne liegen zwischen 3–4 und 7–8.',
  minor: 'Natürliches Moll: Ganz – Halb – Ganz – Ganz – Halb – Ganz – Ganz. Gleiche Töne wie die Dur-Tonleiter eine kleine Terz höher (a-Moll ↔ C-Dur).',
  harmonic: 'Harmonisches Moll: natürliches Moll mit erhöhter 7. Stufe – dadurch der typische Eineinhalbton-Schritt zwischen 6 und 7.',
  melodic: 'Melodisches Moll (aufwärts): Moll mit erhöhter 6. und 7. Stufe – wie Dur, nur mit kleiner Terz.',
  dorian: 'Dorisch: natürliches Moll mit großer Sexte – Dur-Tonleiter von der 2. Stufe aus (D-dorisch = weiße Tasten ab D).',
  phrygian: 'Phrygisch: Moll mit kleiner Sekunde – Dur-Tonleiter von der 3. Stufe (E-phrygisch = weiße Tasten ab E).',
  lydian: 'Lydisch: Dur mit übermäßiger Quarte – Dur-Tonleiter von der 4. Stufe (F-lydisch = weiße Tasten ab F).',
  mixolydian: 'Mixolydisch: Dur mit kleiner Septime – Dur-Tonleiter von der 5. Stufe (G-mixolydisch = weiße Tasten ab G).',
  locrian: 'Lokrisch: Dur-Tonleiter von der 7. Stufe (H-lokrisch = weiße Tasten ab H) – mit ♭2 und ♭5.',
  pentMajor: 'Dur-Pentatonik: Dur ohne 4. und 7. Stufe – keine Halbtöne, darum klingt fast alles gut. Auf den schwarzen Tasten ab Fis/Ges!',
  pentMinor: 'Moll-Pentatonik: 1 – ♭3 – 4 – 5 – ♭7. Grundlage für Blues und Rock.',
  blues: 'Blues-Tonleiter: Moll-Pentatonik plus „Blue Note“ ♭5 zwischen 4 und 5.',
  phrygDom: 'Phrygisch-Dominant: 5. Modus von harmonisch Moll – über dem Dominantakkord in Moll (E7 in a-Moll), klingt „spanisch“.',
  altered: 'Alteriert: 7. Modus von melodisch Moll – alle Spannungen (♭9, ♯9, ♯11, ♭13) über einem Dominantakkord. Trick: melodisch Moll einen Halbton über dem Grundton.',
  lydDom: 'Lydisch-Dominant: Mixolydisch mit ♯4 – 4. Modus von melodisch Moll, passt auf 7♯11-Akkorde.'
};
export const SCALE_FINGER = 'Fingersatz (rechts, z. B. C-Dur): 1-2-3, Daumen unter, 1-2-3-4-5. Links abwärts genauso: 1-2-3, Daumen unter, 1-2-3-4-5. Der Daumen landet nie auf einer schwarzen Taste.';
