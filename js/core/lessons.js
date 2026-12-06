// Theorie-Lektionen: Herleitungen mit Hörbeispielen und kleinen Aufgaben am Instrument.
// Blöcke: { p } Text (**fett**) · { ex } Notenbeispiel · { task } Aufgabe · { tip } Merkhilfe · { link } zur passenden Übung · { table }
// Noten als 'C4', 'F#4', 'Bb3' (englische Buchstaben, B = H). Aufgaben prüfen Tonklassen (Oktave egal).
// task.kind: 'note' (ein Ton) · 'chord' (alle Töne gleichzeitig, optional bass) · 'seq' (Töne nacheinander)

export const LESSONS = [
  {
    id: 'keys', title: 'Die Klaviatur', sub: 'Tastenmuster, Stammtöne, Oktaven',
    blocks: [
      { p: 'Die schwarzen Tasten kommen abwechselnd in **Zweier- und Dreiergruppen**. Daran orientierst du dich – nicht an den weißen Tasten.' },
      { p: 'Das **C** liegt immer direkt **links neben der Zweiergruppe**. Von dort aus heißen die weißen Tasten C – D – E – F – G – A – H, dann beginnt es wieder mit C. Der Abstand von einem C zum nächsten heißt **Oktave**.' },
      { ex: { notes: ['C4', 'D4', 'E4', 'F4', 'G4', 'A4', 'B4', 'C5'], caption: 'Die Stammtöne von C bis C' } },
      { tip: 'Das **F** liegt links neben der Dreiergruppe. Das C in der Mitte des Klaviers heißt „mittleres C“ (C4) – auf dem FP-30X unter dem Roland-Logo.' },
      { task: { ask: 'Spiel irgendein **C**.', kind: 'note', want: ['C'] } },
      { task: { ask: 'Spiel ein **F**.', kind: 'note', want: ['F'] } },
      { task: { ask: 'Spiel die Stammtöne von C aufwärts bis zum nächsten C.', kind: 'seq', want: ['C', 'D', 'E', 'F', 'G', 'A', 'B', 'C'] } }
    ]
  },
  {
    id: 'steps', title: 'Halbton & Ganzton', sub: '♯, ♭ und enharmonische Töne',
    blocks: [
      { p: 'Ein **Halbton** ist der kleinste Schritt: von einer Taste zur direkt benachbarten – egal ob weiß oder schwarz. Zwei Halbtöne ergeben einen **Ganzton**.' },
      { p: 'Zwischen **E–F** und **H–C** liegt keine schwarze Taste – das sind Halbtöne zwischen zwei weißen Tasten. Alle anderen benachbarten weißen Tasten sind einen Ganzton auseinander.' },
      { ex: { notes: ['C4', 'C#4'], caption: 'Halbton: C – Cis' } },
      { ex: { notes: ['C4', 'D4'], caption: 'Ganzton: C – D' } },
      { p: 'Ein **♯ (Kreuz)** erhöht um einen Halbton, die Silbe wird „-is“: Cis, Dis, Fis … Ein **♭ (b)** erniedrigt, die Silbe wird „-es“: Des, Es, As, Ges – und H wird zu **B**.' },
      { tip: 'Cis und Des sind dieselbe Taste – man nennt das **enharmonisch verwechselt**. Welcher Name richtig ist, hängt von der Tonart ab.' },
      { task: { ask: 'Spiel den Ton **einen Halbton über E**.', kind: 'note', want: ['F'] } },
      { task: { ask: 'Spiel den Ton **einen Ganzton über H**.', kind: 'note', want: ['C#'] } },
      { task: { ask: 'Spiel ein **Des**.', kind: 'note', want: ['Db'] } },
      { task: { ask: 'Spiel ein **B** (deutsches B = H mit ♭).', kind: 'note', want: ['Bb'] } }
    ]
  },
  {
    id: 'intervals', title: 'Intervalle', sub: 'Abstände hören und greifen',
    blocks: [
      { p: 'Ein **Intervall** ist der Abstand zweier Töne. Man zählt die Stammtöne (C bis E = 1, 2, 3 → **Terz**) und unterscheidet dann nach Halbtönen: große oder kleine Terz, reine oder verminderte Quinte …' },
      { table: [['Halbtöne', 'Intervall', 'Hörhilfe (Liedanfang)'],
        ['1', 'kleine Sekunde', '„Der weiße Hai“'], ['2', 'große Sekunde', '„Alle meine Entchen“'], ['3', 'kleine Terz', '„Kuckuck, Kuckuck“ (abwärts)'],
        ['4', 'große Terz', '„Oh When the Saints“'], ['5', 'reine Quarte', '„O Tannenbaum“'], ['6', 'Tritonus', '„Maria“ (West Side Story)'],
        ['7', 'reine Quinte', '„Morgen kommt der Weihnachtsmann“'], ['8', 'kleine Sexte', '„Love Story“'], ['9', 'große Sexte', '„Ein Prosit“'],
        ['10', 'kleine Septime', '„Star Trek“-Thema'], ['11', 'große Septime', '„Take On Me“ (Refrain)'], ['12', 'Oktave', '„Somewhere Over the Rainbow“']] },
      { ex: { notes: ['C4', 'E4'], caption: 'Große Terz (4 Halbtöne)' } },
      { ex: { notes: ['C4', 'Eb4'], caption: 'Kleine Terz (3 Halbtöne)' } },
      { ex: { notes: ['C4', 'G4'], caption: 'Reine Quinte (7 Halbtöne)' } },
      { tip: 'Auf dem Notenpapier: Linie → nächste Linie ist immer eine **Terz**, Linie → übernächste Linie eine **Quinte**.' },
      { task: { ask: 'Spiel den Ton eine **große Terz über D**.', kind: 'note', want: ['F#'] } },
      { task: { ask: 'Spiel den Ton eine **reine Quinte über A**.', kind: 'note', want: ['E'] } },
      { task: { ask: 'Spiel den Ton eine **kleine Terz über C**.', kind: 'note', want: ['Eb'] } },
      { task: { ask: 'Spiel den Ton eine **reine Quarte über G**.', kind: 'note', want: ['C'] } }
    ]
  },
  {
    id: 'major', title: 'Dur-Tonleiter herleiten', sub: 'Ganz – Ganz – Halb – Ganz – Ganz – Ganz – Halb',
    blocks: [
      { p: 'Jede Dur-Tonleiter folgt demselben Muster: **Ganzton – Ganzton – Halbton – Ganzton – Ganzton – Ganzton – Halbton**. Die Halbtöne liegen also zwischen der 3./4. und der 7./8. Stufe.' },
      { ex: { notes: ['C4', 'D4', 'E4', 'F4', 'G4', 'A4', 'B4', 'C5'], caption: 'C-Dur: das Muster passt genau auf die weißen Tasten' } },
      { p: 'Starte das Muster auf **G**: G–A (ganz), A–H (ganz), H–C (halb), C–D (ganz), D–E (ganz), E–**F** wäre nur ein Halbton – wir brauchen aber einen Ganzton. Also wird F zu **Fis**, und Fis–G ist der letzte Halbton. Darum hat G-Dur ein ♯.' },
      { ex: { notes: ['G4', 'A4', 'B4', 'C5', 'D5', 'E5', 'F#5', 'G5'], caption: 'G-Dur – das Fis ergibt sich aus dem Muster' } },
      { tip: 'Die 7. Stufe liegt immer einen Halbton unter dem Grundton – sie heißt **Leitton**, weil sie zum Grundton „hinzieht“.' },
      { task: { ask: 'Spiel **G-Dur** aufwärts (G bis G).', kind: 'seq', want: ['G', 'A', 'B', 'C', 'D', 'E', 'F#', 'G'] } },
      { task: { ask: 'Leite **F-Dur** selbst her und spiel es aufwärts. (Tipp: zwischen 3. und 4. Stufe muss ein Halbton liegen.)', kind: 'seq', want: ['F', 'G', 'A', 'Bb', 'C', 'D', 'E', 'F'] } },
      { link: { to: '#/scales?t=major', label: 'Dur-Tonleitern üben (auch beidhändig und als Hanon-Übung)' } }
    ]
  },
  {
    id: 'minor', title: 'Moll-Tonleitern', sub: 'natürlich, harmonisch, melodisch – und Paralleltonarten',
    blocks: [
      { p: 'Das **natürliche Moll** hat das Muster Ganz – Halb – Ganz – Ganz – Halb – Ganz – Ganz. Die kleine Terz (3 Halbtöne über dem Grundton) macht den „traurigen“ Klang.' },
      { p: 'Jede Dur-Tonart hat eine **parallele Moll-Tonart** mit denselben Vorzeichen: Sie beginnt auf der **6. Stufe** (oder eine kleine Terz unter dem Dur-Grundton). C-Dur ↔ a-Moll, G-Dur ↔ e-Moll, F-Dur ↔ d-Moll.' },
      { ex: { notes: ['A3', 'B3', 'C4', 'D4', 'E4', 'F4', 'G4', 'A4'], caption: 'a-Moll natürlich – nur weiße Tasten wie C-Dur' } },
      { p: 'Beim **harmonischen Moll** wird die 7. Stufe erhöht (G → Gis). So entsteht wieder ein Leitton zum Grundton – und zwischen 6. und 7. Stufe ein auffälliger Eineinhalbton-Schritt.' },
      { ex: { notes: ['A3', 'B3', 'C4', 'D4', 'E4', 'F4', 'G#4', 'A4'], caption: 'a-Moll harmonisch' } },
      { p: 'Das **melodische Moll** erhöht aufwärts die 6. **und** 7. Stufe (Fis, Gis) und klingt dadurch weicher; abwärts spielt man klassisch wieder natürliches Moll.' },
      { ex: { notes: ['A3', 'B3', 'C4', 'D4', 'E4', 'F#4', 'G#4', 'A4'], caption: 'a-Moll melodisch (aufwärts)' } },
      { task: { ask: 'Spiel **a-Moll harmonisch** aufwärts.', kind: 'seq', want: ['A', 'B', 'C', 'D', 'E', 'F', 'G#', 'A'] } },
      { task: { ask: 'Welche Moll-Tonart ist parallel zu **G-Dur**? Spiel ihren Grundton.', kind: 'note', want: ['E'] } },
      { link: { to: '#/scales?t=harmonic', label: 'Moll-Tonleitern üben' } }
    ]
  },
  {
    id: 'triads', title: 'Dreiklänge bauen', sub: 'Terzen schichten: Dur, Moll, vermindert, übermäßig',
    blocks: [
      { p: 'Ein **Dreiklang** besteht aus Grundton, Terz und Quinte – du nimmst aus der Tonleiter einfach **jeden zweiten Ton**: 1 – 3 – 5. Auf dem Notenpapier liegen die drei Töne wie ein Schneemann alle auf Linien oder alle in Zwischenräumen.' },
      { table: [['Typ', 'unten', 'oben', 'Beispiel'], ['Dur', 'große Terz (4)', 'kleine Terz (3)', 'C – E – G'], ['Moll', 'kleine Terz (3)', 'große Terz (4)', 'C – Es – G'], ['vermindert', 'kleine Terz (3)', 'kleine Terz (3)', 'C – Es – Ges'], ['übermäßig', 'große Terz (4)', 'große Terz (4)', 'C – E – Gis']] },
      { ex: { notes: [['C4', 'E4', 'G4'], ['C4', 'Eb4', 'G4'], ['C4', 'Eb4', 'Gb4'], ['C4', 'E4', 'G#4']], chord: true, caption: 'C · Cm · C° · C+' } },
      { tip: 'Von Dur nach Moll: nur die **mittlere Taste einen Halbton tiefer**. Der Rest bleibt.' },
      { task: { ask: 'Greif **D-Dur** (alle Töne gleichzeitig).', kind: 'chord', want: ['D', 'F#', 'A'] } },
      { task: { ask: 'Greif **e-Moll**.', kind: 'chord', want: ['E', 'G', 'B'] } },
      { task: { ask: 'Greif **H vermindert** (H°).', kind: 'chord', want: ['B', 'D', 'F'] } },
      { link: { to: '#/chords?level=2', label: 'Dur & Moll in allen Tonarten üben' } }
    ]
  },
  {
    id: 'inversions', title: 'Umkehrungen', sub: 'Gleiche Töne, andere Reihenfolge – kurze Wege',
    blocks: [
      { p: 'Liegt der Grundton unten, ist der Akkord in **Grundstellung**. Legt man den untersten Ton eine Oktave nach oben, entsteht die **1. Umkehrung** (Terz unten), noch einmal: die **2. Umkehrung** (Quinte unten).' },
      { ex: { notes: [['C4', 'E4', 'G4'], ['E4', 'G4', 'C5'], ['G4', 'C5', 'E5']], chord: true, caption: 'C-Dur: Grundstellung · 1. Umkehrung · 2. Umkehrung' } },
      { p: 'Wozu? Mit Umkehrungen springt die Hand beim Akkordwechsel kaum: Von C-Dur zu F-Dur bleibt das C liegen, nur zwei Finger rutschen eine Stufe weiter.' },
      { ex: { notes: [['C4', 'E4', 'G4'], ['C4', 'F4', 'A4'], ['B3', 'D4', 'G4'], ['C4', 'E4', 'G4']], chord: true, caption: 'C – F – G – C in enger Lage' } },
      { tip: 'Erkennen am Klang: In der Grundstellung klingt der Akkord „stabil“, Umkehrungen klingen offener und wollen weitergehen.' },
      { task: { ask: 'Greif **C-Dur in der 1. Umkehrung** (E ganz unten).', kind: 'chord', want: ['C', 'E', 'G'], bass: 'E' } },
      { task: { ask: 'Greif **F-Dur in der 2. Umkehrung** (C ganz unten).', kind: 'chord', want: ['F', 'A', 'C'], bass: 'C' } },
      { task: { ask: 'Greif **G-Dur** so, dass **H** der tiefste Ton ist.', kind: 'chord', want: ['G', 'B', 'D'], bass: 'B' } }
    ]
  },
  {
    id: 'voiceleading', title: 'Stimmführung', sub: 'Faule Sänger: Akkorde mit kleinsten Bewegungen verbinden',
    blocks: [
      { p: 'Stell dir vor, jeder Ton eines Akkords wird von einem eigenen Sänger gesungen – und alle Sänger sind **faul**. Beim Akkordwechsel will jeder so wenig wie möglich laufen. Daraus ergeben sich drei Regeln:' },
      { p: '**1.** Gemeinsame Töne bleiben liegen. **2.** Die übrigen Stimmen gehen zum **nächstgelegenen** Ton des neuen Akkords – meist ein Halb- oder Ganztonschritt. **3.** Sprünge vermeiden – dafür wählt man die passende Umkehrung.' },
      { ex: { notes: [['C4', 'E4', 'G4'], ['F4', 'A4', 'C5'], ['G4', 'B4', 'D5'], ['C4', 'E4', 'G4']], chord: true, caption: 'Unbequem: alle Akkorde in Grundstellung – die ganze Hand springt' } },
      { ex: { notes: [['C4', 'E4', 'G4'], ['C4', 'F4', 'A4'], ['B3', 'D4', 'G4'], ['C4', 'E4', 'G4']], chord: true, caption: 'Faule Sänger: C bleibt liegen, E→F und G→A sind kleine Schritte' } },
      { tip: 'So findest du die Umkehrung: Schau, welche Töne der neue Akkord mit dem alten gemeinsam hat – die bleiben. Für die anderen suchst du den nächsten Akkordton darüber oder darunter.' },
      { p: 'Im Jazz gilt dasselbe mit Septakkorden: Bei **ii7 – V7 – Imaj7** sinkt die Septime jedes Akkords einen Halbton und wird zur Terz des nächsten. Dm7 (F-A-C-D) → G7 (F-G-H-D) → Cmaj7 (E-G-H-C): das C (Septime von Dm7) sinkt zum H, der Terz von G7 – und das F (Septime von G7) sinkt zum E, der Terz von Cmaj7. Die Hand bleibt fast auf der Stelle.' },
      { ex: { notes: [['F4', 'A4', 'C5', 'D5'], ['F4', 'G4', 'B4', 'D5'], ['E4', 'G4', 'B4', 'C5']], chord: true, caption: 'Dm7 – G7 – Cmaj7 mit kleinsten Bewegungen' } },
      { task: { ask: 'Du hältst **C-E-G**. Greif jetzt **a-Moll** so, dass zwei Töne liegen bleiben.', kind: 'chord', want: ['C', 'E', 'A'], bass: 'C' } },
      { task: { ask: 'Du hältst **C-F-A** (F-Dur). Greif **G-Dur** mit kleinster Bewegung (tiefster Ton H).', kind: 'chord', want: ['G', 'B', 'D'], bass: 'B' } },
      { link: { to: '#/voicelead', label: 'Stimmführung mit Akkordfolgen üben' } }
    ]
  },
  {
    id: 'functions', title: 'Stufen & Kadenz', sub: 'Tonika, Subdominante, Dominante',
    blocks: [
      { p: 'Baut man auf **jeder Stufe der Dur-Tonleiter** einen Dreiklang (nur mit Tönen der Tonleiter), entstehen immer dieselben Typen: Dur auf I, IV, V – Moll auf ii, iii, vi – vermindert auf vii°.' },
      { table: [['Stufe', 'I', 'ii', 'iii', 'IV', 'V', 'vi', 'vii°'], ['C-Dur', 'C', 'Dm', 'Em', 'F', 'G', 'Am', 'H°']] },
      { p: 'Die drei Dur-Akkorde haben Namen: **Tonika** (I, Ruhepunkt), **Subdominante** (IV, entfernt sich) und **Dominante** (V, drängt zurück zur Tonika). Die **Kadenz** I – IV – V – I ist das Grundgerüst unzähliger Lieder.' },
      { ex: { notes: [['C4', 'E4', 'G4'], ['C4', 'F4', 'A4'], ['B3', 'D4', 'G4'], ['C4', 'E4', 'G4']], chord: true, caption: 'Kadenz in C-Dur: I – IV – V – I' } },
      { tip: 'Die Dominante liegt eine **Quinte über** der Tonika, die Subdominante eine **Quinte darunter** – im Quintenzirkel die beiden Nachbarn.' },
      { task: { ask: 'Greif die **Dominante von F-Dur**.', kind: 'chord', want: ['C', 'E', 'G'] } },
      { task: { ask: 'Greif die **Subdominante von G-Dur**.', kind: 'chord', want: ['C', 'E', 'G'] } },
      { task: { ask: 'Greif die **vi. Stufe von C-Dur** (Tonikaparallele).', kind: 'chord', want: ['A', 'C', 'E'] } },
      { link: { to: '#/improv', label: 'Über Akkordfolgen improvisieren' } }
    ]
  },
  {
    id: 'sevenths', title: 'Septakkorde', sub: 'Eine Terz mehr: maj7, 7, m7, ø7, °7',
    blocks: [
      { p: 'Setzt man auf einen Dreiklang **noch eine Terz**, entsteht ein Vierklang mit **Septime**. Ob die Septime groß (Halbton unter der Oktave) oder klein (Ganzton darunter) ist, bestimmt den Namen.' },
      { table: [['Symbol', 'Dreiklang', 'Septime', 'C-Beispiel'], ['Cmaj7', 'Dur', 'groß', 'C E G H'], ['C7', 'Dur', 'klein', 'C E G B'], ['Cm7', 'Moll', 'klein', 'C Es G B'], ['Cm7♭5 (ø)', 'vermindert', 'klein', 'C Es Ges B'], ['C°7', 'vermindert', 'vermindert', 'C Es Ges A']] },
      { ex: { notes: [['C4', 'E4', 'G4', 'B4'], ['C4', 'E4', 'G4', 'Bb4'], ['C4', 'Eb4', 'G4', 'Bb4']], chord: true, caption: 'Cmaj7 · C7 · Cm7' } },
      { p: 'Der **Dominantseptakkord** (V7) steht natürlich auf der 5. Stufe: in C-Dur ist das G7. Sein Tritonus H–F löst sich in C–E auf – darum zieht G7 so stark nach C.' },
      { ex: { notes: [['G3', 'B3', 'D4', 'F4'], ['G3', 'C4', 'E4']], chord: true, caption: 'G7 → C' } },
      { task: { ask: 'Greif **G7**.', kind: 'chord', want: ['G', 'B', 'D', 'F'] } },
      { task: { ask: 'Greif **Dm7**.', kind: 'chord', want: ['D', 'F', 'A', 'C'] } },
      { task: { ask: 'Greif **Fmaj7**.', kind: 'chord', want: ['F', 'A', 'C', 'E'] } },
      { link: { to: '#/chords?level=4', label: 'Septakkorde üben' } }
    ]
  },
  {
    id: 'circle', title: 'Der Quintenzirkel', sub: 'Warum jede Tonart ihre Vorzeichen hat',
    blocks: [
      { p: 'Leite G-Dur aus C-Dur her (Lektion „Dur-Tonleiter“): es kommt **ein ♯** dazu – das Fis, die 7. Stufe. Geht man von G wieder eine **Quinte höher** zu D, kommt das nächste ♯ dazu (Cis), dann A (Gis) … Jede Quinte aufwärts = **ein ♯ mehr**.' },
      { p: 'Abwärts in Quinten (C → F → B → Es …) kommt jedes Mal **ein ♭ dazu**. Ordnet man alle Tonarten so im Kreis an, trifft man sich bei Fis-Dur = Ges-Dur (6 Vorzeichen).' },
      { tip: 'Kreuz-Tonarten der Reihe nach: G – D – A – E – H – Fis („**G**eh **D**u **A**lter **E**sel, **H**ol **Fis**che“). B-Tonarten: F – B – Es – As – Des – Ges („**F**rische **B**rötchen **E**ssen **A**lle **D**icken **G**änse“).' },
      { p: 'Tonart aus den Vorzeichen bestimmen: Bei Kreuzen ist das **letzte ♯ + ein Halbton** der Grundton (letztes ♯ = Gis → A-Dur). Bei B-Tonarten ist das **vorletzte ♭** der Grundton (B, Es, As → Es-Dur); bei einem ♭ ist es F-Dur.' },
      { ex: { notes: ['C4', 'G4', 'D5', 'A4', 'E5'], caption: 'C – G – D – A – E: Quinten aufwärts (oktaviert)' } },
      { task: { ask: 'Eine Dur-Tonart hat **3 ♯**. Spiel ihren Grundton.', kind: 'note', want: ['A'] } },
      { task: { ask: 'Eine Dur-Tonart hat **2 ♭**. Spiel ihren Grundton.', kind: 'note', want: ['Bb'] } },
      { task: { ask: 'Welches ♯ kommt in **E-Dur** neu dazu (gegenüber A-Dur)? Spiel es.', kind: 'note', want: ['D#'] } },
      { link: { to: '#/circle', label: 'Quintenzirkel erkunden' } }
    ]
  },
  {
    id: 'rhythm', title: 'Notenwerte & Takt', sub: 'Ganze, Halbe, Viertel, Achtel – und Punkte',
    blocks: [
      { p: 'Die Notenform zeigt die **Dauer**: Eine **Ganze** dauert 4 Schläge, eine **Halbe** 2, eine **Viertel** 1, eine **Achtel** ½. Die Taktangabe am Anfang (z. B. 4/4) sagt, wie viele Viertel in einen Takt passen.' },
      { ex: { notes: ['C5', 'C5', 'C5'], durs: ['w', 'h', 'q'], beats: [4, 2, 1], caption: 'Ganze (4) · Halbe (2) · Viertel (1)' } },
      { ex: { notes: ['E4', 'E4', 'E4', 'E4', 'E4', 'E4', 'E4', 'E4'], durs: ['8', '8', '8', '8', '8', '8', '8', '8'], beats: [0.5, 0.5, 0.5, 0.5, 0.5, 0.5, 0.5, 0.5], caption: 'Acht Achtel = ein 4/4-Takt' } },
      { p: 'Ein **Punkt** hinter der Note verlängert sie um die Hälfte: punktierte Halbe = 3 Schläge, punktierte Viertel = 1½. Im **3/4-Takt** (Walzer) zählt man 1-2-3, im **6/8-Takt** zwei Gruppen zu je drei Achteln.' },
      { tip: 'Laut mitzählen hilft enorm: „1 und 2 und 3 und 4 und“ – Achtel fallen auf Zahl und „und“. Das Metronom in der Bibliothek zählt mit.' },
      { link: { to: '#/library', label: 'Stück mit Metronom üben' } }
    ]
  },
  {
    id: 'reading', title: 'Schneller Noten lesen', sub: 'Orientierungsnoten statt Abzählen',
    blocks: [
      { p: 'Statt jede Note von unten abzuzählen, merkst du dir ein paar **Orientierungsnoten** und liest von dort in Stufen weiter: Linie → Zwischenraum → Linie ist jeweils eine Stufe.' },
      { ex: { notes: ['C4', 'G4', 'C5', 'F5'], caption: 'Violinschlüssel: mittleres C (Hilfslinie) · G (2. Linie) · C (3. Zwischenraum) · F (oberste Linie)' } },
      { ex: { notes: ['G2', 'C3', 'F3', 'C4'], clef: 'bass', caption: 'Bassschlüssel: G (unterste Linie) · C (2. Zwischenraum) · F (4. Linie) · mittleres C (Hilfslinie)' } },
      { tip: 'Violinschlüssel-Linien: E – G – H – D – F („**E**s **G**eht **H**urtig **D**urch **F**leiß“), Zwischenräume F – A – C – E. Bassschlüssel-Linien: G – H – D – F – A („**G**eh **H**in, **D**u **F**aule **A**nna“).' },
      { p: 'Fortgeschritten: **in Intervallen lesen**. Zwei Noten auf benachbarten Linien sind eine Terz, Linie zu übernächster Linie eine Quinte – so findest du die nächste Taste, ohne den Namen zu denken.' },
      { task: { ask: 'Spiel die Note auf der **2. Linie im Violinschlüssel**.', kind: 'note', want: ['G'] } },
      { task: { ask: 'Spiel die Note auf der **4. Linie im Bassschlüssel**.', kind: 'note', want: ['F'] } },
      { task: { ask: 'Spiel die Noten im **Zwischenraum des Violinschlüssels** von unten nach oben (F-A-C-E).', kind: 'seq', want: ['F', 'A', 'C', 'E'] } },
      { link: { to: '#/notes', label: 'Noten lesen üben' } }
    ]
  }
];
