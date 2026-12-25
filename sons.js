// Bruitages : jouer(nom). Sons enregistrés (`pris`, tirés de bruits.bin, fait par outils/bruits.py) et sons fabriqués, souvent mêlés. Magie de taverne : grave, souffle, braise ; ni cloche ni sifflement aigu, l'utilisateur entendait un oiseau. Chaque son a un délai minimal pour ne pas saturer.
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
  // `loin` ajoute l'écho
  const loin = f => () => { mouille = true; f(); mouille = false; }, H = (a, b) => a + Math.random() * (b - a);
  // Sons enregistrés : ADPCM 4 bits, décodé au premier usage. Hauteur légèrement différente à chaque fois
  let index = null, corps = null; const prets = {}, PAS = [7, 8, 9, 10, 11, 12, 13, 14, 16, 17, 19, 21, 23, 25, 28, 31, 34, 37, 41, 45, 50, 55, 60, 66, 73, 80, 88, 97, 107, 118, 130, 143, 157, 173, 190, 209, 230, 253, 279, 307, 337, 371, 408, 449, 494, 544, 598, 658, 724, 796, 876, 963, 1060, 1166, 1282, 1411, 1552, 1707, 1878, 2066, 2272, 2499, 2749, 3024, 3327, 3660, 4026, 4428, 4871, 5358, 5894, 6484, 7132, 7845, 8630, 9493, 10442, 11487, 12635, 13899, 15289, 16818, 18500, 20350, 22385, 24623, 27086, 29794, 32767];
  const charge = fetch('bruits.bin?v=2').then(r => { if (!r.ok) throw 0; return r.arrayBuffer(); }).then(b => { const n = new DataView(b).getUint32(0, true); index = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 4, n))); corps = new Uint8Array(b, 4 + n); }).catch(() => {}); // sans ce fichier, il reste les sons fabriqués
  const decode = nom => { const [a, n] = index[nom], t = ac.createBuffer(1, n, 32000), d = t.getChannelData(0); let p = 0, i = 0; for (let k = 0; k < n; k++) { const o = corps[(a + k) >> 1], q = k & 1 ? o >> 4 : o & 15, s = PAS[i]; let e = s >> 3; if (q & 4) e += s; if (q & 2) e += s >> 1; if (q & 1) e += s >> 2; p = Math.max(-32768, Math.min(32767, q & 8 ? p - e : p + e)); i = Math.max(0, Math.min(88, i + [-1, -1, -1, -1, 2, 4, 6, 8][q & 7])); d[k] = p / 32768; } return t; };
  const pris = (nom, v = 1, vit = 1, q = 0) => { if (!index || !index[nom]) return; const s = ac.createBufferSource(), g = ac.createGain(); s.buffer = prets[nom] || (prets[nom] = decode(nom)); s.playbackRate.value = vit * (.95 + Math.random() * .1); g.gain.value = v * .62; s.connect(g).connect(sortie); if (mouille) g.connect(echo); s.start(ac.currentTime + q); };
  let tourP = 0; const un = (nom, n) => nom + (1 + Math.floor(Math.random() * n)); // une prise au hasard : deux pions posés ne font jamais tout à fait le même bruit
  const S = {
    // Un son par effet de magie.js ; game.js les déclenche tout seul
    // Une magie par famille, quand la carte claque sur la table
    fassaut: [.2, loin(() => pris('brasier', 1))],
    fsort: [.2, loin(() => pris('maudit', .9))],
    fgarde: [.2, loin(() => pris('souffle', .8, .8))],
    ftroupe: [.2, loin(() => pris('peau', 1.9))],
    fpoison: [.2, loin(() => pris('necro', .75, .85))],
    tuile: [.03, () => pris(un('tuile', 3), .6)],
    sceau: [.3, loin(() => pris('sombre', 1))],
    rayon: [.25, loin(() => pris('jet', .9))],
    tourbillon: [.25, loin(() => pris('passe', .9))],
    etincelles: [.12, () => { pris('feu', .5, 1.2); pris('brindille', .3, 1.6, .04); }],
    impact: [.12, loin(() => { pris('choc', .7); ton('sine', 120, 38, .45, .3); })],
    runes: [.6, loin(() => pris('grave', .9))],
    pics: [.15, loin(() => { pris('givre', .8); for (let i = 0; i < 5; i++) souffle(H(1800, 3200), .14, .03, i * .04); })],
    bulles: [.15, () => pris('marmite', .8)],
    dome: [.15, loin(() => pris('souffle', .9, .9))],
    confettis: [.2, () => pris('petard', .9)],
    comete: [.09, () => pris('boule', .5, 1.1)],
    canon: [.2, loin(() => { pris('canon', 1.2); ton('sine', 95, 30, .5, .5); })],
    tambour: [.1, loin(() => pris('peaux', 1.7))],
    balai: [.2, () => { pris('balai1', .8); pris('balai2', .8, 1, .3); }],
    bourrasque: [.2, () => pris('rafale', 1)],
    miroir: [.2, loin(() => pris('sombre2', .8))],
    croa: [.2, loin(() => { pris('croa', .9); pris('croa', .7, .9, .5); })],
    sous: [.12, () => pris('sous', .7)],
    ronces: [.12, () => pris('brindille', .9, .85)],
    poing: [.12, () => { pris('poing', 1.2); ton('sine', 120, 34, .5, .3); }],
    bravo: [.05, () => pris('main', .8)],
    rireS: [.3, loin(() => pris('rireS', 1))],
    rireB: [.3, () => pris('rireB', 1)],
    lancer: [.08, () => pris('vole', .9, 1.15)],
    plante: [.05, () => { pris('lame', 1); pris('toc', .6, .8); }],
    envol: [.15, () => pris('vole', .9, .75)],
    pose: [.05, () => pris(un('bois', 4), .8)],
    choix: [.05, () => pris('toc', .6)],
    survol: [.06, () => { tourP = (tourP + 1 + Math.floor(Math.random() * 2)) % 3; pris('prend' + (tourP + 1), .36); }],
    enseigne: [.3, () => { pris('poing', .8, .8); pris('chaine', .8); }], // les chaînes se tendent, le bois claque
    claque: [.06, () => { pris('pose', 1.1); ton('sine', 140, 42, .5, .2); souffle(380, .35, .14, 0, 'lowpass'); }],
    glisse: [.08, () => pris('pierre', .6, 1.2)],
    prise: [.05, () => { pris(un('bois', 4), 1.2, .8); pris(un('tuile', 3), .7, .9, .05); }],
    bloque: [.1, () => { pris('ecu', 1); pris('bois2', .8, .7); }],
    pioche: [.08, () => { pris('prend2', .7); }],
    tourne: [.08, () => pris('tourne', .9)],
    melange: [.3, () => pris('bat', .9)],
    range: [.05, () => pris('tape', .8)],
    carte: [.05, () => pris('prend1', .9)],
    magie: [.15, loin(() => pris('maudit2', .8))],
    ennemi: [.3, loin(() => pris('necro', 1))],
    pus: [.08, () => pris('marmite', .8, .75)],
    glace: [.1, () => { pris('givre', .6, 1.12); for (let i = 0; i < 4; i++) souffle(H(1500, 3000), .2, .025, i * .05); }],
    pouf: [.06, () => { pris('vole', .7, .6); souffle(420, .8, .3, 0, 'lowpass'); }],
    crepite: [.12, () => pris('brindille', .55, 1.7)],
    foudre: [.15, loin(() => { pris('orage', 1.1); ton('sine', 70, 32, .35, .9, .04); })],
    boum: [.1, () => { pris('canon', .8, .85); pris('feu', .8); ton('sine', 110, 30, .5, .5); }],
    seisme: [.1, () => pris('terre', 1)],
    mur: [.05, () => { pris('pierre', .9); pris('poing', .6, .8); }],
    echec: [.2, loin(() => { pris('peau', .8); pris('cor', .4, .75); })],
    non: [.15, () => { pris('bois2', .5, .6); pris('bois2', .4, .55, .1); }],
    gagne: [.5, loin(() => { pris('fanfare', .9); pris('peau', .7); })],
    trouve: [.5, loin(() => pris('cor', .7))],
    perdu: [.5, loin(() => { pris('peau', 1, .8); pris('cor', .7, .7, .1); pris('cor', .7, .56, 1.3); pris('peau', 1, .7, 1.3); })],
  };
  return { lance, charge, get ac() { return ac; }, noms: Object.keys(S), jouer(n) { if (!ac || muet) return; const s = S[n], t = ac.currentTime; if (t - (dernier[n] || -9) < s[0]) return; dernier[n] = t; s[1](); },
    get muet() { return muet; }, set muet(v) { muet = v; } };
})();
