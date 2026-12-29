// Bruitages : jouer(nom). Sons enregistrés (`pris`, tirés de bruits.bin, fait par outils/bruits.py) et sons fabriqués, souvent mêlés. Magie de taverne : grave, souffle, braise ; ni cloche ni sifflement aigu, l'utilisateur entendait un oiseau. Chaque son a un délai minimal pour ne pas saturer.
const Sons = (() => {
  let ac, sortie, echo, voie, muet = false, allure = 1, bruit, maitre, forceB = 1, forceM = 1; const dernier = {};
  const lance = autre => {
    if (ac) { if (ac.state !== 'running') ac.resume(); tourne(); return; }
    ac = autre || new (window.AudioContext || window.webkitAudioContext)(); sortie = ac.createDynamicsCompressor(); const g = ac.createGain(); g.gain.value = .5 * forceB; maitre = g; sortie.connect(g).connect(ac.destination);
    const n = Math.floor(ac.sampleRate * 1.5), ri = ac.createBuffer(2, n, ac.sampleRate); for (let c = 0; c < 2; c++) { const d = ri.getChannelData(c); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.exp(-i / n * 6.5); } const salle = ac.createConvolver(), gs = ac.createGain(); salle.buffer = ri; gs.gain.value = .3; echo = ac.createGain(); echo.connect(salle).connect(gs).connect(g); // l'écho de la taverne, pour la magie
    bruit = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const d = bruit.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    if (!autre) tourne();
  };
  const env = (v, d, t) => { const g = ac.createGain(); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.0008, t + d); g.connect(voie); voie.fin = Math.max(voie.fin, t + d); return g; };
  const souffle = (f, v, d, q = 0, type = 'bandpass') => { const t = ac.currentTime + q, s = ac.createBufferSource(), b = ac.createBiquadFilter(); s.buffer = bruit; b.type = type; b.frequency.value = f; s.connect(b).connect(env(v, d, t)); s.start(t, Math.random() * .4, d); };
  // Un disque de métal qui sonne : ses vraies vibrations (rapports d'une plaque ronde libre), doublées à quelques hertz près car aucune pièce n'est parfaitement ronde. `tour` : tours par seconde, le son bat quand elle tourne
  const tinte = (f, v, d, q = 0, tour = 0) => { const t = ac.currentTime + q; for (const [r, a, k] of [[1, 1, 1], [1.73, .55, .7], [2.33, .5, .55], [3.02, .2, .3]]) for (const e of [-1, 1]) { const o = ac.createOscillator(), g = env(v * a * .6, d * k, t); o.frequency.value = f * r + e * 5 * r; if (tour) { const l = ac.createOscillator(), p = ac.createGain(), m = ac.createGain(); l.frequency.value = tour * 2; p.gain.value = .32; m.gain.value = .68; l.connect(p).connect(m.gain); l.start(t); l.stop(t + d); o.connect(m).connect(g); } else o.connect(g); o.start(t); o.stop(t + d * k + .02); } };
  // `loin` ajoute l'écho
  const loin = f => () => { voie.connect(echo); f(); }, H = (a, b) => a + Math.random() * (b - a);
  // Sons enregistrés : ADPCM 4 bits, décodé au premier usage. Hauteur légèrement différente à chaque fois
  let index = null, corps = null; const prets = {}, PAS = [7, 8, 9, 10, 11, 12, 13, 14, 16, 17, 19, 21, 23, 25, 28, 31, 34, 37, 41, 45, 50, 55, 60, 66, 73, 80, 88, 97, 107, 118, 130, 143, 157, 173, 190, 209, 230, 253, 279, 307, 337, 371, 408, 449, 494, 544, 598, 658, 724, 796, 876, 963, 1060, 1166, 1282, 1411, 1552, 1707, 1878, 2066, 2272, 2499, 2749, 3024, 3327, 3660, 4026, 4428, 4871, 5358, 5894, 6484, 7132, 7845, 8630, 9493, 10442, 11487, 12635, 13899, 15289, 16818, 18500, 20350, 22385, 24623, 27086, 29794, 32767];
  const charge = fetch('bruits.bin?v=7').then(r => { if (!r.ok) throw 0; return r.arrayBuffer(); }).then(b => { const n = new DataView(b).getUint32(0, true); index = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 4, n))); corps = new Uint8Array(b, 4 + n); }).catch(() => {}); // sans ce fichier, il reste les sons fabriqués
  const decode = nom => { const [a, n] = index[nom], t = ac.createBuffer(1, n, 32000), d = t.getChannelData(0); let p = 0, i = 0; for (let k = 0; k < n; k++) { const o = corps[(a + k) >> 1], q = k & 1 ? o >> 4 : o & 15, s = PAS[i]; let e = s >> 3; if (q & 4) e += s; if (q & 2) e += s >> 1; if (q & 1) e += s >> 2; p = Math.max(-32768, Math.min(32767, q & 8 ? p - e : p + e)); i = Math.max(0, Math.min(88, i + [-1, -1, -1, -1, 2, 4, 6, 8][q & 7])); d[k] = p / 32768; } return t; };
  const pris = (nom, v = 1, vit = 1, q = 0) => { if (!index || !index[nom]) return; const s = ac.createBufferSource(), g = ac.createGain(); s.buffer = prets[nom] || (prets[nom] = decode(nom)); vit *= .5 + .5 * allure; s.playbackRate.value = vit * (.95 + Math.random() * .1); g.gain.value = v * .62; s.connect(g).connect(voie); s.start(ac.currentTime + q); if (voie.duree) s.stop(voie.t + voie.duree + .15); voie.fin = Math.max(voie.fin, ac.currentTime + q + s.buffer.duration / vit); };
  let tourP = 0; const un = (nom, n) => nom + (1 + Math.floor(Math.random() * n)); // une prise au hasard : deux pions posés ne font jamais tout à fait le même bruit
  const S = {
    // Un son par effet de magie.js ; game.js les déclenche tout seul
    // Une magie par famille, quand la carte claque sur la table : discrète, c'est l'effet qui suit qu'on doit entendre
    fassaut: [.2, loin(() => pris('brasier', .42))],
    fsort: [.2, loin(() => pris('maudit', .38))],
    fgarde: [.2, loin(() => pris('souffle', .36, .8))],
    ftroupe: [.2, loin(() => pris('peau', .85))],
    fpoison: [.2, loin(() => pris('necro', .34, .85))],
    tuile: [.03, () => pris(un('tuile', 3), .6)],
    sceau: [.3, loin(() => { pris('sourd', .9, .9); pris('fer', .8, .9, .03); pris('grave', .35, .9); })], // un fer rouge qu'on applique sur le bois
    rayon: [.25, loin(() => pris('jet', .9))],
    tourbillon: [.25, loin(() => pris('passe', .9))],
    etincelles: [.12, () => { pris('feu', .5, 1.2); pris('brindille', .3, 1.6, .04); }],
    impact: [.12, loin(() => { pris('choc', .7); pris('sourd', .6); })],
    runes: [.6, loin(() => pris('grave', .9))],
    pics: [.15, loin(() => { pris('givre', .8); for (let i = 0; i < 5; i++) souffle(H(1800, 3200), .14, .03, i * .04); })],
    bulles: [.15, () => pris('marmite', .8)],
    dome: [.15, loin(() => pris('souffle', .9, .9))],
    confettis: [.2, () => pris('petard', .9)],
    comete: [.09, () => pris('boule', .5, 1.1)],
    canon: [.2, loin(() => { pris('canon', 1.2); pris('sourd', .8, .8); })],
    tambour: [.1, loin(() => pris('peaux', 1.7))],
    balai: [.2, () => { pris('balai1', .8); pris('balai2', .8, 1, .3); }],
    bourrasque: [.2, () => pris('rafale', 1)],
    miroir: [.2, loin(() => pris('sombre2', .8))],
    croa: [.2, loin(() => { pris('croa', .9); pris('croa', .7, .9, .5); })],
    sous: [.12, () => pris('sous', .7)],
    ronces: [.12, () => pris('brindille', .9, .85)],
    meche: [.2, () => { pris('feu', .6, 1.1); pris('brindille', .8, 1.5, .08); }], // la bombe s'allume
    poing: [.12, () => { pris(un('coup', 3), 1.3); pris('toc', .25, 1.1, .1); pris('toc', .15, 1.3, .17); }],
    // Une pièce d'or lancée du pouce : l'ongle, le tintement, et son battement pendant qu'elle tourne ; puis la paume l'étouffe
    pile: [.3, loin(() => { const f = H(3650, 3850); souffle(5200, .1, .018, 0, 'highpass'); tinte(f, .19, 1.15, 0, 13); })],
    rattrape: [.12, () => { pris('main', .45, .8); tinte(H(3300, 3500), .07, .09, .012); }],
    bravo: [.05, () => pris('main', .8)],
    rireS: [.3, loin(() => pris('rireS', 1))],
    rireB: [.3, () => pris('rireB', 1)],
    rireP: [.3, () => pris('rireB', .9, .82)], // le Fermier : le même rire, plus lent et plus grave
    rireF: [.3, loin(() => pris('rireF', 1))], // le Fou : un ricanement pincé, « hé hé hé »
    rireM: [.3, loin(() => pris('rireS', 1, .8))], // les héros : les mêmes voix, à une autre hauteur
    rireD: [.3, () => pris('rireB', .8, 1.12)],
    rireV: [.3, loin(() => pris('rireS', .9, 1.24))],
    lancer: [.12, () => pris('toile1', .5, 1.15)],
    plante: [.05, () => { pris('lame', 1); pris('toc', .6, .8); }],
    envol: [.3, () => pris('toile2', .5, .85)],
    pose: [.05, () => pris(un('bois', 4), .8)],
    choix: [.05, () => pris('toc', .6)],
    survol: [.06, () => { tourP = (tourP + 1 + Math.floor(Math.random() * 2)) % 3; pris('prend' + (tourP + 1), .36); }],
    frole: [.14, () => { tourP = (tourP + 1 + Math.floor(Math.random() * 2)) % 3; pris('prend' + (tourP + 1), .12); }], // survol dans l'écran du paquet, où la souris passe sur beaucoup de cartes
    enseigne: [.3, () => { pris('coup1', .8, .8); pris('chaine', .8); }], // les chaînes se tendent, le bois claque
    claque: [.06, () => { pris('pose', 1.1); pris('sourd', .6, 1.1); }],
    glisse: [.08, () => pris('racle', .34, 1.1)], // s'arrête avec la pièce : jouer('glisse', durée)
    rouleau: [.2, () => { pris('terre', .8, .9); pris('pierre', .6, .7); }],
    prise: [.05, () => { pris(un('bois', 4), 1.2, .8); pris(un('tuile', 3), .7, .9, .05); }],
    bloque: [.1, () => { pris('ecu', 1); pris('bois2', .8, .7); }],
    pioche: [.08, () => { pris('prend2', .7); }],
    tourne: [.08, () => pris('tourne', .9)],
    melange: [.3, () => pris('bat', .9)],
    range: [.05, () => pris('tape', .8)],
    bouchon: [.2, () => pris('bouchon', .9)],
    carte: [.05, () => pris('prend1', .9)],
    magie: [.15, loin(() => pris('maudit2', .8))],
    ennemi: [.3, loin(() => pris('necro', 1))],
    pus: [.08, () => pris('marmite', .8, .75)],
    glace: [.1, () => { pris('cristal', .8, 1.05); pris('givre', .35, 1.12); }],
    pouf: [.06, () => { pris('fumee', .8); }],
    crepite: [.12, () => pris('brindille', .55, 1.7)],
    foudre: [.15, () => { pris('eclair', .9); pris('sourd', .5, .9); }],
    suspens: [.5, loin(() => { pris('sourd', 1, .55); pris('souffle', .5, .5); pris('peau', .5, .5, .55); })], // le temps se retient avant le mat
    boum: [.1, () => { pris('canon', .8, .85); pris('feu', .8); pris('sourd', .8, .75); }],
    seisme: [.1, () => pris('terre', 1)],
    mur: [.05, () => { pris('pierre', .9); pris('coup2', .6, .8); }],
    echec: [.2, () => { pris('bois2', 1, .85); pris('peau', .7, .85); }],
    non: [.15, () => { pris('bois2', .5, .6); pris('bois2', .4, .55, .1); }],
    gagne: [.5, loin(() => { pris('fanfare', .9); pris('peau', .7); })],
    trouve: [.5, loin(() => pris('cor', .7))],
    perdu: [.5, loin(() => { pris('peau', 1, .8); pris('cor', .7, .7, .1); pris('cor', .7, .56, 1.3); pris('peau', 1, .7, 1.3); })],
  };
  // Mélange : 2 = effet principal, 0 = accompagnement, 1 = le reste. Un effet principal fait baisser ce qui l'est moins ; un accompagnement se tait sous un effet principal ou juste après un autre son ; quatre sons à la fois au plus
  const RANG = {}; 'sceau rayon tourbillon pics bulles dome canon suspens tambour balai bourrasque miroir croa sous ronces meche rouleau poing bravo rireS rireB rireP rireF prise bloque ennemi pus glace foudre boum seisme mur echec enseigne gagne trouve perdu'.split(' ').forEach(n => { RANG[n] = 2; }); 'pouf crepite etincelles impact runes comete lancer envol'.split(' ').forEach(n => { RANG[n] = 0; });
  let voix = []; const baisse = (v, k, t) => { if (v.vol <= k) return; v.vol = k; v.gain.cancelScheduledValues(t); v.gain.setTargetAtTime(k, t, .05); };
  const joue = (n, s, t, duree) => {
    const r = RANG[n] ?? 1; voix = voix.filter(v => v.fin > t && v.vol > .1); const autres = voix.filter(v => v.nom !== n);
    if (!r && (autres.some(v => v.rang === 2 || v.rang && t - v.t < .3) || autres.length - autres.filter(v => v.rang).length > 1)) return;
    const k = autres.some(v => v.rang > r && t - v.t < .6) ? .45 : r === 2 && autres.some(v => v.rang === 2 && t - v.t < .2) ? .55 : 1;
    if (r === 2 && lecteur && !repos) { const g = volM.gain; g.cancelScheduledValues(t); g.setTargetAtTime(niv() * .5, t, .06); g.setTargetAtTime(niv(), t + 1.3, .7); } // la musique s'efface sous un effet
    if (r === 2) for (const v of voix) if (v.rang < 2) baisse(v, .3, t);
    if (voix.length > 3) baisse(voix.reduce((a, b) => b.rang < a.rang ? b : a), .05, t);
    const g = ac.createGain(); g.gain.value = k; g.connect(sortie); voie = Object.assign(g, { nom: n, rang: r, t, vol: k, fin: t, duree }); if (duree) g.gain.setTargetAtTime(0, t + duree - .04, .04); s[1](); if (duree) g.fin = Math.min(g.fin, t + duree); voix.push(g);
  };
  // La fiole de chargement : un filet de liquide en boucle, de plus en plus aigu à mesure qu'elle se remplit. verse(part, secondes pour y arriver), verse(null) : pleine, on remet le bouchon
  let filet = null; const verse = (p, d = .3) => {
    if (!ac || !index || muet && p != null) return; const t = ac.currentTime;
    if (p == null) { if (!filet) return; filet.g.gain.cancelScheduledValues(t); filet.g.gain.setTargetAtTime(0, t, .05); filet.s.stop(t + .4); filet = null; const S0 = S.bouchon; if (!muet) joue('bouchon', S0, t); return; }
    if (!filet) { const s = ac.createBufferSource(), g = ac.createGain(); s.buffer = prets.filet || (prets.filet = decode('filet')); s.loop = true; s.playbackRate.value = .8; g.gain.value = 0; g.gain.setTargetAtTime(.5, t, .06); s.connect(g).connect(sortie); s.start(); filet = { s, g }; }
    const r = filet.s.playbackRate; r.cancelScheduledValues(t); r.setValueAtTime(r.value, t); r.linearRampToValueAtTime(.8 + .65 * p, t + d);
  };
  // Musique : un seul lecteur, qui lit les fichiers au fil de l'eau. Une liste par ambiance, mélangée, avec un silence entre deux morceaux. Elle ne passe pas par `sortie` : son compresseur la ferait pomper
  const LISTES = { menu: ['auberge', 'fete'], duel: ['barde', 'marche', 'chemin', 'moisson', 'menestrel', 'festin'] }, NIVEAU = { menu: .335, duel: .24 }, SILENCE = 5, niv = () => NIVEAU[liste] * forceM;
  let lecteur = null, volM = null, liste = 'menu', reste = [], veut = false, repos = 0, des = 0;
  const monte = d => { const t = ac.currentTime; volM.gain.cancelScheduledValues(t); volM.gain.setTargetAtTime(niv(), t, d); };
  const suivant = () => { clearTimeout(repos); repos = 0; if (!reste.length) { const l = LISTES[liste], fin = lecteur.nom; reste = l.map(n => [Math.random(), n]).sort((a, b) => a[0] - b[0]).map(q => q[1]); if (reste[0] === fin && l.length > 1) reste.push(reste.shift()); if (liste === 'menu' && !fin) reste = l.slice(); } lecteur.nom = reste.shift(); lecteur.src = 'musique/' + lecteur.nom + '.mp3'; volM.gain.cancelScheduledValues(ac.currentTime); volM.gain.value = 0; monte(lecteur.nom === BATAILLE ? .3 : 1.2); tourne(); };
  const plusTard = s => { clearTimeout(repos); repos = setTimeout(suivant, s * 1000); };
  function tourne() { // appelé à chaque geste : si le navigateur a refusé ou coupé la musique, elle repart
    if (!ac || !veut || document.hidden) return; if (!lecteur) { lecteur = new Audio(); lecteur.preload = 'none'; volM = ac.createGain(); volM.gain.value = 0; ac.createMediaElementSource(lecteur).connect(volM).connect(ac.destination); lecteur.onended = () => plusTard(SILENCE); lecteur.onerror = () => plusTard(20); return suivant(); }
    if (!repos && lecteur.paused) lecteur.play().catch(() => {});
  }
  const fondu = s => { const t = ac.currentTime; volM.gain.cancelScheduledValues(t); volM.gain.setTargetAtTime(0, t, s / 4); plusTard(s); };
  const ambiance = n => { des = performance.now() + 60e3; if (n === liste) return; liste = n; reste = []; if (lecteur) fondu(1); };
  // La bataille : un roi en échec la lance, jamais dans la première minute d'un duel, puis pas avant quatre minutes de calme. Elle se joue une fois en entier, ou s'éteint à la fin du duel
  const BATAILLE = 'assaut', tension = () => { if (!lecteur || !veut || liste !== 'duel' || performance.now() < des) return; des = performance.now() + (95 + 240) * 1e3; reste.unshift(BATAILLE); fondu(.8); };
  const calme = () => { if (!lecteur) return; const l = reste.length; reste = reste.filter(n => n !== BATAILLE); if (reste.length < l || lecteur.nom === BATAILLE && !repos) fondu(2); };
  document.addEventListener('visibilitychange', () => { if (!lecteur) return; if (document.hidden) lecteur.pause(); else tourne(); });
  return { lance, charge, verse, ambiance, tension, calme, get lecteur() { return lecteur; }, set allure(v) { allure = v; }, get musique() { return veut; }, set musique(v) { veut = v; if (v) tourne(); else if (lecteur) lecteur.pause(); }, get ac() { return ac; }, noms: Object.keys(S),
    regle(m, b) { forceM = m; if (lecteur && !repos) monte(.08); forceB = b; if (maitre) maitre.gain.setTargetAtTime(.5 * b, ac.currentTime, .03); }, // volumes choisis par le joueur, 1 = le mélange d'origine
    jouer(n, duree) { const s = S[n]; if (!s) return console.error('son inconnu : ' + n); if (!ac || muet) return; const t = ac.currentTime; if (t - (dernier[n] || -9) < s[0]) return; dernier[n] = t; joue(n, s, t, duree && duree / allure); },
    sans(f) { const m = muet; muet = true; f(); muet = m; }, // des effets sans leurs bruits
    get muet() { return muet; }, set muet(v) { muet = v; } };
})();
