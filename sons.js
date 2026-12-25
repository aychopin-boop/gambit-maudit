// Bruitages fabriqués : jouer(nom). Chaque son a un délai minimal pour ne pas saturer.
const Sons = (() => {
  let ac, sortie, echo, mouille = false, muet = false, bruit; const dernier = {};
  const lance = autre => {
    if (ac) { if (ac.state === 'suspended') ac.resume(); return; }
    ac = autre || new (window.AudioContext || window.webkitAudioContext)(); sortie = ac.createDynamicsCompressor(); const g = ac.createGain(); g.gain.value = .5; sortie.connect(g).connect(ac.destination);
    const n = Math.floor(ac.sampleRate * 1.5), ri = ac.createBuffer(2, n, ac.sampleRate); for (let c = 0; c < 2; c++) { const d = ri.getChannelData(c); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.exp(-i / n * 6.5); } const salle = ac.createConvolver(), gs = ac.createGain(); salle.buffer = ri; gs.gain.value = .3; echo = ac.createGain(); echo.connect(salle).connect(gs).connect(g); // l'écho de la taverne, pour la magie
    bruit = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const d = bruit.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  };
  const env = (v, d, t) => { const g = ac.createGain(); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.0008, t + d); g.connect(sortie); if (mouille) g.connect(echo); return g; };
  const ton = (type, f, f2, v, d, q = 0) => { const t = ac.currentTime + q, o = ac.createOscillator(); o.type = type; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(f2, t + d); o.connect(env(v, d, t)); o.start(t); o.stop(t + d); };
  const souffle = (f, v, d, q = 0, type = 'bandpass') => { const t = ac.currentTime + q, s = ac.createBufferSource(), b = ac.createBiquadFilter(); s.buffer = bruit; b.type = type; b.frequency.value = f; s.connect(b).connect(env(v, d, t)); s.start(t, Math.random() * .4, d); };
  // Souffle dont la hauteur glisse, montée douce ; cloche aux partiels inégaux ; `loin` ajoute l'écho
  const vent = (f, f2, v, d, q = 0, Q = 1.2) => { const t = ac.currentTime + q, s = ac.createBufferSource(), b = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = bruit; s.loop = true; b.type = 'bandpass'; b.Q.value = Q; b.frequency.setValueAtTime(f, t); b.frequency.exponentialRampToValueAtTime(f2, t + d); g.gain.setValueAtTime(.0008, t); g.gain.exponentialRampToValueAtTime(v * 2.6, t + d * .4); g.gain.exponentialRampToValueAtTime(.0008, t + d); s.connect(b).connect(g).connect(sortie); if (mouille) g.connect(echo); s.start(t, Math.random() * .5); s.stop(t + d); };
  const cloche = (f, v, d, q = 0) => [[1, 1], [2.76, .45], [5.4, .22]].forEach(([k, a]) => ton('sine', f * k, f * k * .998, v * a, d / Math.sqrt(k), q)), loin = f => () => { mouille = true; f(); mouille = false; }, H = (a, b) => a + Math.random() * (b - a);
  const S = {
    // Un son par effet de magie.js ; game.js les déclenche tout seul
    tuile: [.03, () => { ton('triangle', H(260, 500), 130, .55, .09); souffle(1800, .3, .04); }],
    sceau: [.3, loin(() => { [98, 147, 196].forEach((f, i) => ton('sine', f, f * 1.5, .16, 1, i * .05)); vent(300, 1800, .14, .9, 0, 4); cloche(588, .09, 1.1, .12); })],
    rayon: [.25, loin(() => { vent(700, 5200, .16, .8, 0, 3); [523, 784, 1047, 1568].forEach((f, i) => cloche(f, .06, .8, i * .07)); })],
    tourbillon: [.25, loin(() => { for (let i = 0; i < 3; i++) vent(420 + i * 160, 1700 + i * 500, .22, .24, i * .13, 2.2); })],
    etincelles: [.12, loin(() => { for (let i = 0; i < 7; i++) ton('sine', H(2200, 5200), H(1800, 4200), .1, .09, i * .035 + H(0, .02)); souffle(6200, .3, .18); })],
    impact: [.12, loin(() => { ton('sine', 130, 38, .55, .32); souffle(260, .4, .2, 0, 'lowpass'); vent(2400, 300, .16, .3, .02); })],
    runes: [.6, loin(() => { [73, 110, 165].forEach(f => ton('sawtooth', f, f * 1.01, .1, 1.1)); vent(200, 900, .1, 1, 0, 5); })],
    pics: [.15, loin(() => { for (let i = 0; i < 6; i++) { cloche(H(1500, 3200), .05, .35, i * .035); souffle(4500, .16, .03, i * .035); } vent(5200, 1500, .12, .35); })],
    bulles: [.15, () => { for (let i = 0; i < 9; i++) { const f = H(180, 520); ton('sine', f, f * 2.3, .13, .07, i * .06 + H(0, .04)); } souffle(300, .15, .4, 0, 'lowpass'); }],
    dome: [.15, loin(() => { cloche(330, .2, 1); cloche(495, .12, .9, .03); vent(500, 2600, .12, .35); })],
    confettis: [.2, loin(() => { souffle(1100, .4, .07); ton('triangle', 330, 90, .25, .09); for (let i = 0; i < 9; i++) souffle(H(2500, 5000), .06, .03, .08 + i * .05 + H(0, .03)); [784, 988, 1175].forEach((f, i) => cloche(f, .05, .5, .05 + i * .06)); })],
    comete: [.09, loin(() => { vent(3200, 700, .15, .34, 0, 2.5); ton('sine', 1500, 420, .05, .32); })],
    canon: [.2, loin(() => { ton('sine', 95, 30, .8, .5); souffle(700, .7, .08); souffle(220, .8, .7, .02, 'lowpass'); })],
    tambour: [.1, loin(() => { for (const [q, v] of [[0, .6], [.2, .45], [.32, .45], [.46, .7]]) { ton('sine', 120, 62, v, .22, q); souffle(500, v * .35, .05, q); } })],
    balai: [.2, () => { for (let i = 0; i < 3; i++) vent(1500, 3600, .3, .22, i * .2, .8); }],
    bourrasque: [.2, loin(() => { vent(260, 1300, .5, .5, 0, 1.6); vent(900, 380, .4, .55, .3, 1.4); })],
    miroir: [.2, loin(() => { [1319, 1047, 1319, 1568].forEach((f, i) => cloche(f, .09, .7, i * .09)); })],
    croa: [.2, loin(() => { for (const q of [0, .2]) for (let i = 0; i < 7; i++) ton('square', 165 - i * 5, 120, .13, .025, q + i * .022); })],
    sous: [.12, loin(() => { for (let i = 0; i < 6; i++) cloche(H(1900, 3100), .07, .25, i * .05); })],
    ronces: [.12, () => { for (let i = 0; i < 9; i++) souffle(H(900, 3200), .3, .025, i * .035); ton('sawtooth', 90, 180, .08, .3); }],
    poing: [.12, () => { ton('sine', 120, 34, .9, .32); souffle(260, .9, .3, 0, 'lowpass'); souffle(1500, .4, .06); for (let i = 0; i < 5; i++) ton('triangle', H(300, 620), 150, .1, .06, .16 + i * .05); }],
    bravo: [.05, () => { souffle(H(1100, 1700), .6, .045); souffle(520, .3, .06); }],
    rireS: [.3, () => { for (let i = 0; i < 5; i++) { ton('sawtooth', 132 - i * 9, 88 - i * 6, .16, .13, i * .19); souffle(620, .16, .1, i * .19); } }],
    rireB: [.3, () => { for (let i = 0; i < 7; i++) { ton('square', 250 - (i % 2) * 30 - i * 6, 170, .06, .07, i * .12); souffle(1500, .12, .05, i * .12); } }],
    lancer: [.08, () => vent(700, 2600, .4, .2, 0, 2)],
    plante: [.05, () => { ton('triangle', 700, 240, .25, .1); souffle(2400, .35, .04); for (let i = 0; i < 4; i++) ton('sine', 420, 400, .06, .04, .05 + i * .05); }],
    envol: [.15, () => vent(380, 1500, .32, .46, 0, 1.4)],
    pose: [.05, () => { ton('triangle', 230, 95, .4, .09); souffle(1100, .22, .05); }],
    choix: [.05, () => ton('triangle', 420, 520, .13, .07)],
    survol: [.05, () => { souffle(2600, .07, .05); ton('triangle', 640, 760, .035, .05); }],
    enseigne: [.3, () => { ton('sine', 120, 38, .7, .3); souffle(420, .5, .2, 0, 'lowpass'); [0, .05, .11, .19, .3, .44].forEach((d, i) => { ton('triangle', 1900 + i % 3 * 430, 1500, .16 - i * .02, .09, d); souffle(3600, .13 - i * .015, .05, d); }); }], // les chaînes se tendent, le bois claque
    claque: [.06, () => { ton('sine', 150, 42, .65, .22); souffle(1300, .5, .06); souffle(380, .5, .16, 0, 'lowpass'); ton('triangle', 90, 50, .35, .2, .03); }],
    glisse: [.08, () => { souffle(420, .3, .3, 0, 'lowpass'); ton('sawtooth', 70, 100, .08, .25); }],
    prise: [.05, () => { ton('triangle', 180, 60, .5, .16); souffle(700, .4, .12); ton('square', 900, 300, .04, .08, .03); }],
    bloque: [.1, () => { ton('square', 1250, 1100, .09, .3); ton('triangle', 1870, 1700, .14, .4); souffle(3000, .15, .05); }],
    carte: [.05, () => { souffle(2400, .28, .1); souffle(1400, .2, .09, .05); }],
    magie: [.1, () => [523, 659, 784, 1047].forEach((f, i) => ton('triangle', f, f * 1.01, .13, .3, i * .06))],
    ennemi: [.1, () => [392, 311, 262].forEach((f, i) => { ton('triangle', f, f * .98, .2, .35, i * .09); ton('sawtooth', f / 2, f / 2, .05, .3, i * .09); })],
    pus: [.08, () => { for (let i = 0; i < 3; i++) ton('sine', 170 + i * 60, 420 + i * 50, .22, .09, i * .07); souffle(420, .2, .2, 0, 'lowpass'); }],
    glace: [.1, () => { [2100, 2700, 3300].forEach((f, i) => ton('triangle', f, f * .97, .07, .3, i * .04)); souffle(5200, .1, .2); }],
    pouf: [.06, () => { souffle(420, 1.1, .3, 0, 'lowpass'); souffle(900, .45, .18); ton('sine', 190, 80, .25, .12); }],
    crepite: [.12, () => { for (let i = 0; i < 9; i++) { const q = i * .045 + Math.random() * .03; souffle(3200 + Math.random() * 2600, .22, .025, q); ton('square', 900 + Math.random() * 1400, 200, .035, .03, q); } }],
    foudre: [.15, loin(() => { souffle(3400, .55, .05); for (let i = 0; i < 5; i++) souffle(H(1500, 4500), .3, .04, .02 + i * .035); ton('sawtooth', 1500, 50, .1, .14); ton('sine', 70, 32, .5, .9, .04); souffle(170, .7, 1, .05, 'lowpass'); })],
    boum: [.1, () => { ton('sine', 110, 30, .7, .5); souffle(500, .6, .35, 0, 'lowpass'); souffle(1900, .25, .12); }],
    seisme: [.1, () => { for (let i = 0; i < 6; i++) souffle(180 + i * 40, .5, .12, i * .09, 'lowpass'); ton('sine', 55, 38, .5, .6); }],
    rouleau: [.1, () => { ton('sawtooth', 62, 95, .25, .7); souffle(260, .5, .7, 0, 'lowpass'); }],
    mur: [.05, () => { for (let i = 0; i < 3; i++) { ton('triangle', 140 - i * 15, 60, .4, .1, i * .08); souffle(600, .25, .07, i * .08); } }],
    echec: [.2, () => [330, 311].forEach((f, i) => { ton('sawtooth', f, f, .11, .3, i * .16); ton('triangle', f / 2, f / 2, .25, .3, i * .16); })],
    non: [.15, () => ton('square', 150, 110, .1, .13)],
    gagne: [.5, () => [392, 494, 587, 784, 988].forEach((f, i) => { ton('triangle', f, f, .24, .7, i * .13); ton('sawtooth', f / 2, f / 2, .05, .5, i * .13); })],
    perdu: [.5, () => [294, 277, 262, 196].forEach((f, i) => { ton('triangle', f, f * .97, .25, .7, i * .24); ton('sawtooth', f / 2, f / 2.1, .07, .7, i * .24); })],
  };
  return { lance, get ac() { return ac; }, noms: Object.keys(S), jouer(n) { if (!ac || muet) return; const s = S[n], t = ac.currentTime; if (t - (dernier[n] || -9) < s[0]) return; dernier[n] = t; s[1](); },
    get muet() { return muet; }, set muet(v) { muet = v; } };
})();
