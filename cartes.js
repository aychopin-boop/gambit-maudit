// Les cartes : papier vieilli, filets à l'encre, picto de la famille, illustration gravée (illustrations.js), titre et règle.
// Le même dessin sert dans la main (deux couches HTML, pour le relief au survol) et sur la table (texture 3D).
const Cartes = (() => {
const L = 512, H = 744, { CARTES, RELIQUES } = Core, I = Illustrations, ENCRE = I.ENCRE;
const FAM = { // couleur du cadre, lumière des effets
  assaut: { c: '#a8371f', lum: '#ff8a3c' }, sort: { c: '#5b3d86', lum: '#c98bff' }, garde: { c: '#2c5f7d', lum: '#7fd0ff' }, troupe: { c: '#a26f14', lum: '#ffd45c' }, poison: { c: '#5a7322', lum: '#b8ee4a' }, relique: { c: '#7a4a24', lum: '#ffd45c' } };
const DE = { rouleau: 'assaut', elan: 'assaut', piege: 'assaut', seisme: 'assaut', conversion: 'sort', trahison: 'sort', trappe: 'sort', revenant: 'sort', infection: 'poison', bouclier: 'garde', mur: 'garde', gel: 'garde', recrue: 'troupe', bottes: 'troupe', couronne: 'troupe', brocante: 'troupe',
  canon: 'assaut', miroir: 'sort', echange: 'sort', bourrasque: 'garde', tambour: 'troupe', balai: 'garde', pacte: 'poison', vol: 'troupe',
  foudre: 'assaut', catapulte: 'assaut', duel: 'assaut', grappin: 'assaut', bombe: 'assaut', oubli: 'sort', metamorphose: 'sort', crapaud: 'sort', portail: 'sort', confusion: 'sort', perroquet: 'sort', palissade: 'garde', armure: 'garde', cafe: 'garde', verglas: 'garde', gouffre: 'poison', ronces: 'poison', nuage: 'poison',
  renfort: 'troupe', adoubement: 'troupe', mercenaire: 'troupe', donne: 'troupe', gourde: 'troupe', dime: 'troupe', sabotage: 'troupe', rappel: 'troupe' };
const MENU = { mHistoire: { nom: 'Mode histoire', texte: 'Compose ton paquet et défie les quatre rois.', f: 'troupe' }, mNouvelle: { nom: 'Nouvelle partie', texte: 'Compose ton paquet et défie les quatre rois.', f: 'troupe' }, mDuels: { nom: 'Duels', texte: 'Contre un ami ou un inconnu, ici ou en ligne.', f: 'assaut' }, mReprendre: { nom: 'Reprendre', texte: 'Retourne t’asseoir là où tu t’es arrêté.', f: 'relique' }, mDefi: { nom: 'Défi du jour', texte: 'Trois cartes, mat en deux tours. Le même pour tous.', f: 'poison' }, mRapide: { nom: 'Partie rapide', texte: 'Un inconnu de ton niveau, en ligne.', f: 'assaut' }, mDeux: { nom: 'Face à face', texte: 'À deux sur le même écran.', f: 'garde' }, mAmi: { nom: 'Inviter un ami', texte: 'Donne-lui ton code, en ligne.', f: 'sort' } };
Langue.suit(MENU); const genre = k => DE[k] || (MENU[k] || {}).f || 'relique', fam = k => FAM[genre(k)];
// Picto de la famille, sur un médaillon à sa couleur : épées, œil, bouclier, pion, crâne. Repère centré, de -30 à 30
const CLAIR = '#fff1cc', PICTO = {
  assaut: o => { for (const s of [1, -1]) o.a(0, 0, 1, s * .78, q => q.f('M-5.5 10V-24L0 -33L5.5 -24V10Z', CLAIR, 3, 0).f('M-14 9H14V16H-14Z', CLAIR, 3, 0).f('M-4 16H4V29H-4Z', CLAIR, 3, 0)); },
  sort: o => o.f('M-32 3C-18 -18 18 -18 32 3C18 23 -18 23 -32 3Z', CLAIR, 3, 0).f(I.cer(0, 3, 10.5), ENCRE, 0, 0).f(I.astre(0, 3, 7.5, .36, 4), CLAIR, 0, 0).t('M0 -20V-30M-17 -16L-23 -25M17 -16L23 -25', 5, CLAIR),
  garde: o => o.f('M0 -31C9 -24 18 -22 27 -22C28 4 20 22 0 33C-20 22 -28 4 -27 -22C-18 -22 -9 -24 0 -31Z', CLAIR, 3, 0).f('M0 -21C6 -17 12 -15 18 -14C18 4 13 15 0 23Z', FAM.garde.c, 0, 0),
  troupe: o => o.f('M-23 29V21C-13 16 -8 6 -7 -5H7C8 6 13 16 23 21V29Z', CLAIR, 3, 0).f('M-13 -10H13V-3H-13Z', CLAIR, 3, 0).f(I.cer(0, -20, 12), CLAIR, 3, 0),
  poison: o => o.f('M-14 29V18C-24 14 -28 6 -28 -5C-28 -21 -16 -31 0 -31C16 -31 28 -21 28 -5C28 6 24 14 14 18V29Z', CLAIR, 3, 0).f(I.cer(-11, -4, 7.5) + I.cer(11, -4, 7.5) + 'M0 6L4 13H-4Z', ENCRE, 0, 0).t('M-5 21V28M5 21V28', 3) };
const medaille = (g, f, x, y, k) => { g.save(); g.translate(x, y); g.scale(k, k); const o = I.outil(g); o.f(I.cer(0, 0, 47), '#f6e6bd', 5, 0).f(I.cer(0, 0, 40), FAM[f].c, 3, 8); PICTO[f](o); g.restore(); };
const toile = (w = L, h = H) => { const c = document.createElement('canvas'); c.width = w; c.height = h; c.getContext('2d', { willReadFrequently: true }); return c; }; // gardée en mémoire centrale : la relire depuis la carte graphique figeait le jeu
const coins = (x, y, w, h, k) => `M${x + k} ${y}H${x + w - k}L${x + w} ${y + k}V${y + h - k}L${x + w - k} ${y + h}H${x + k}L${x} ${y + h - k}V${y + k}Z`;
const CX = 256, CY = 252, VUE = [42, 58, 428, 386]; // fenêtre de l'illustration
let papier = null; function vieux() { // papier commun à toutes les cartes : fibres, taches, bords brunis
  if (papier) return papier; const t = papier = toile(), g = t.getContext('2d'), al = i => { const v = Math.sin(i * 91.7) * 43758.5; return v - Math.floor(v); }; g.fillStyle = '#efdcb0'; g.fillRect(0, 0, L, H);
  for (let i = 0; i < 900; i++) { g.fillStyle = al(i) < .5 ? '#a9793a' : '#fff6da'; g.globalAlpha = .05 + al(i + .3) * .12; const x = al(i + .1) * L, y = al(i + .2) * H; g.fillRect(x, y, 2 + al(i + .5) * 14, 1.4); } g.globalAlpha = 1;
  for (const [x, y, r] of [[90, 640, 120], [440, 90, 100], [420, 690, 90]]) { const q = g.createRadialGradient(x, y, r * .2, x, y, r); q.addColorStop(0, '#b27e3a30'); q.addColorStop(1, '#b27e3a00'); g.fillStyle = q; g.fillRect(0, 0, L, H); }
  const q = g.createRadialGradient(256, 372, 250, 256, 372, 470); q.addColorStop(0, '#8a551f00'); q.addColorStop(1, '#8a551f90'); g.fillStyle = q; g.fillRect(0, 0, L, H); return t;
}
function cachet(g, o, prix) { // prix sur un cachet de cire
    g.save(); g.translate(66, 70); let p = ''; for (let i = 0; i <= 14; i++) { const a = i / 14 * 6.283, r = 54 + (i % 14 ? Math.sin(i * 2.4) * 5 : 0); p += (i ? 'L' : 'M') + (Math.cos(a) * r).toFixed(1) + ' ' + (Math.sin(a) * r).toFixed(1); } o.f(p + 'Z', prix ? '#c02f22' : '#6f8f36', 6, 11).t(I.cer(0, 0, 39), 3); g.font = '800 72px Grenze, Georgia, serif'; g.lineWidth = 9; g.strokeStyle = ENCRE; g.strokeText(prix, 0, 5); g.fillStyle = '#ffe9b0'; g.fillText(prix, 0, 5); g.restore();
}
// Hauteur réelle d'un titre, et décalage qui le centre : les signes hindis et arabes dépassent en haut ou en bas
const encre = (g, t) => { const m = g.measureText(t), a = m.actualBoundingBoxAscent, b = m.actualBoundingBoxDescent; return [a + b, (a - b) / 2 - 1]; };
function dessine(k, prix, fond = true, sujet = true) {
  const D = CARTES[k] || RELIQUES[k] || MENU[k], F = fam(k), t = toile(), g = t.getContext('2d'), o = I.outil(g), carte = !!CARTES[k]; g.direction = Langue.dir; g.textAlign = 'center'; g.textBaseline = 'middle';
  const scene = f => { g.save(); g.translate(CX, CY); f(); g.restore(); };
  if (fond) {
    g.save(); g.clip(new Path2D(coins(2, 2, L - 4, H - 4, 22))); g.drawImage(vieux(), 0, 0); g.restore(); o.t(coins(4, 4, L - 8, H - 8, 21), 5).t(coins(19, 19, L - 38, H - 38, 14), 11, F.c).t(coins(13, 13, L - 26, H - 26, 17), 2).t(coins(26, 26, L - 52, H - 52, 11), 2.5);
    g.save(); g.beginPath(); g.rect(...VUE); g.clip(); scene(() => I.FONDS[genre(k)](o)); const v = g.createRadialGradient(CX, CY, 130, CX, CY, 320); v.addColorStop(0, '#2b171000'); v.addColorStop(1, '#2b171080'); g.fillStyle = v; g.fillRect(...VUE); g.restore(); o.t(`M${VUE[0]} ${VUE[1]}h${VUE[2]}v${VUE[3]}h${-VUE[2]}Z`, 5);
  }
  if (sujet) { g.save(); g.beginPath(); g.rect(VUE[0] + 3, VUE[1] - 16, VUE[2] - 6, VUE[3] + 12); g.clip(); scene(() => { g.scale(.94, .94); g.translate(0, 8); I.D[k](o); }); g.restore(); if (carte) medaille(g, genre(k), CX, 54, 1); }
  if (fond) {
    // Trois étoiles en haut des reliques et du menu ; les cartes ont leur médaillon, posé avec le sujet pour rester devant lui
    if (!carte) o.f('M196 36H316L330 54L316 74H196L182 54Z', '#f6e6bd', 4, 0).f(I.astre(CX, 55, 14), F.c, 0, 0).f(I.astre(CX - 34, 55, 8), F.c, 0, 0).f(I.astre(CX + 34, 55, 8), F.c, 0, 0);
    // Titre sur une banderole
    for (const s of [1, -1]) { g.save(); g.translate(CX, 0); g.scale(s, 1); o.f('M190 440H240L226 466L240 494H190Z', F.c, 4, 0); g.restore(); } o.f('M44 426C160 414 352 414 468 426V486C352 474 160 474 44 486Z', '#fbeecb', 5, 8);
    let s = 57; do g.font = `800 ${--s}px ${Langue.titre}`; while (g.measureText(D.nom).width > 392 || (Langue.haut && encre(g, D.nom)[0] > 56)); g.fillStyle = ENCRE; g.fillText(D.nom, CX, 451 + (Langue.haut ? encre(g, D.nom)[1] : 0));
    let l; const mots = Langue.coupe(D.texte); s = 46; do { g.font = `700 ${--s}px ${Langue.texte}`; l = ['']; for (const m of mots) { const e = l[l.length - 1], n = e ? e + (Langue.serre ? '' : ' ') + m : m; if (g.measureText(n).width > 408) l.push(m); else l[l.length - 1] = n; } } while (l.length * s * 1.04 > 196 || (s > 20 && l.some(x => g.measureText(x).width > 416)));
    l.forEach((x, i) => g.fillText(x, CX, 594 + (i - (l.length - 1) / 2) * s * 1.04)); for (const x of [-1, 1]) o.t(`M${CX + x * 22} 703H${CX + x * 150}`, 2.5); o.f(I.astre(CX, 703, 13, .35, 4), F.c, 0, 0);
  }
  if (fond && prix != null) cachet(g, o, prix);
  return t;
}
function dos() { // dos commun : œil dans un soleil
  const t = toile(), g = t.getContext('2d'), o = I.outil(g); g.drawImage(vieux(), 0, 0); o.f(coins(22, 22, L - 44, H - 44, 14), '#7e2219', 6, 0).t(coins(38, 38, L - 76, H - 76, 12), 4, '#eab23c'); g.save(); g.translate(256, 372);
  for (let i = 0; i < 40; i++) { const x = (i % 5 - 2) * 88, y = (Math.floor(i / 5) - 3.5) * 82; if (Math.hypot(x, y) > 150) o.f(I.astre(x, y, 13, .35, 4), '#eab23c', 0, 0); } o.f(I.astre(0, 0, 160, .62, 16), '#eab23c', 5, 12).f(I.cer(0, 0, 88), '#7e2219', 5, 0).f('M-74 0C-40 -48 40 -48 74 0C40 48 -40 48 -74 0Z', '#f6e6bd', 5, 8).f(I.cer(0, 0, 27), '#2f6791', 5, 6).f(I.cer(0, 0, 11), ENCRE, 0, 0); g.restore(); return t;
}
function dosMaudit() { // le dos gagné sous la première malédiction : un crâne couronné devant une lune de sang
  const t = toile(), g = t.getContext('2d'), o = I.outil(g), R = '#b8372f', N = '#1d1630', O = '#eab23c'; g.drawImage(vieux(), 0, 0); o.f(coins(22, 22, L - 44, H - 44, 14), N, 6, 0).t(coins(38, 38, L - 76, H - 76, 12), 4, R).t(coins(50, 50, L - 100, H - 100, 8), 2.5, O); g.save(); g.translate(256, 372);
  for (let i = 0; i < 40; i++) { const x = (i % 5 - 2) * 84, y = (Math.floor(i / 5) - 3.5) * 80; if (Math.hypot(x, y) > 185) o.f(I.astre(x, y, i % 2 ? 9 : 14, .3, 4), i % 2 ? '#8a5fb0' : R, 0, 0); }
  o.f(I.astre(0, 0, 186, .78, 24), '#6d1a26', 5, 0).f(I.cer(0, 0, 138), R, 5, 14); for (const [x, y, r] of [[-86, -56, 17], [92, 30, 21], [70, -84, 11], [-92, 50, 12]]) o.f(I.cer(x, y, r), '#8e2620', 0, 0);
  o.f('M-72 0C-80 -92 80 -92 72 0C72 26 52 38 46 48V88H-46V48C-52 38 -72 26 -72 0Z', '#f6e6bd', 6, 16).f(I.cer(-30, 4, 19, 23), N, 0, 0).f(I.cer(30, 4, 19, 23), N, 0, 0).f(I.cer(-28, 6, 6), '#ff8a3a', 0, 0).f(I.cer(32, 6, 6), '#ff8a3a', 0, 0).f('M0 26L11 46H-11Z', N, 0, 0).t('M-24 64V88M0 64V88M24 64V88', 5);
  o.f('M-66 -58L-80 -128L-40 -100L0 -146L40 -100L80 -128L66 -58C30 -72 -30 -72 -66 -58Z', O, 6, 12); for (const [x, y] of [[-80, -130], [0, -148], [80, -130]]) o.f(I.cer(x, y, 9), R, 4, 0); g.restore(); return t;
}
// Dans la main, une carte = trois images : fond, cachet du prix, figure. Elles sont fabriquées pendant le chargement (`prepare`) : en fabriquer une en pleine partie fige le jeu un dixième de seconde
const cache = {}, gardees = {}, textures = {}, peint = c => { const [k, s] = c.split('/'); if (s !== 'prix') return dessine(k, null, s === 'fond', s === 'fig'); const t = toile(), g = t.getContext('2d'); g.textAlign = 'center'; g.textBaseline = 'middle'; cachet(g, I.outil(g), +k); return t; }, url = c => cache[c] || (cache[c] = peint(c).toDataURL());
// Des aides en arrière-plan (graveur.js) dessinent et compressent : le jeu continue de tourner pendant ce temps. Sans elles, la page s'en charge
const aides = [], attente = new Map(); let tour = 0; if (typeof HTMLElement !== 'undefined' && window.OffscreenCanvas) try { for (let i = Math.max(1, Math.min(4, (navigator.hardwareConcurrency || 4) - 2)); i--;) { const w = new Worker('graveur.js'); w.onmessage = e => { const f = attente.get(e.data.n); attente.delete(e.data.n); if (f) f(e.data.b); }; w.onerror = () => { aides.length = 0; for (const f of attente.values()) f(null); attente.clear(); }; aides.push(w); } } catch { aides.length = 0; }
const grave = async c => (aides.length && await new Promise(ok => { const n = ++tour; attente.set(n, ok); aides[n % aides.length].postMessage({ n, c, css: document.querySelector('link[rel=stylesheet]').href, l: Langue.code }); })) || new Promise(ok => peint(c).toBlob(ok));
let edition = 0; // change avec la langue : une image commandée avant est jetée
const prepare = async c => { if (cache[c]) return; const e = edition, b = await grave(c); if (e !== edition) return prepare(c); if (!b || cache[c]) return; const u = cache[c] = URL.createObjectURL(b), m = gardees[c] = new Image(); m.src = u; try { await m.decode(); } catch {} };
const tex = c => { const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; t.anisotropy = 8; return t; };
return { FAM, DE, MENU, fam, peint, L, H, aPreparer: () => [...[0, 1, 2, 3, 4, 5, 6].map(p => p + '/prix'), ...[...Object.keys(CARTES), ...Object.keys(RELIQUES)].flatMap(k => [k + '/fond', k + '/fig'])], prepare,
  oublie() { edition++; for (const c in cache) if (!c.endsWith('/prix')) { URL.revokeObjectURL(cache[c]); delete cache[c]; delete gardees[c]; } for (const k in textures) if (!k.startsWith('dos')) { textures[k].dispose(); delete textures[k]; } }, // nouvelle langue
  garde(l) { for (const k in textures) if (!k.startsWith('dos') && !l.includes(k)) { textures[k].dispose(); delete textures[k]; } }, a: k => !!textures[k],
  html(k, prix) { const p = prix ?? (CARTES[k] || {}).prix, im = (c, s) => `<img class="${c}" src="${url(s)}" alt="" draggable="false" decoding="sync">`; return `<span class="corps">${im('fond', k + '/fond')}${p == null ? '' : im('prix', p + '/prix')}${im('fig', k + '/fig')}<i class="reflet"></i></span>`; },
  picto(f) { const c = toile(96, 96); medaille(c.getContext('2d'), f, 48, 48, .98); return c.toDataURL(); },
  dosUrl() { const c = toile(320, 320), g = c.getContext('2d'), d = dosMaudit(); for (const [x, a] of [[128, -.2], [188, .13]]) { g.save(); g.translate(x, 162); g.rotate(a); g.shadowColor = '#0008'; g.shadowBlur = 12; g.drawImage(d, -92, -134, 184, 268); g.restore(); } return c.toDataURL(); }, planche: k => dessine(k, (CARTES[k] || {}).prix), icone(k) { const c = toile(160, 160), g = c.getContext('2d'); g.translate(80, 80); g.scale(.4, .4); I.D[k](I.outil(g)); return c.toDataURL(); },
  texture(k) { return textures[k] || (textures[k] = tex(k === 'dos' ? dos() : k === 'dosM' ? dosMaudit() : dessine(k, (CARTES[k] || {}).prix))); },
  incline(el) { // la carte penche vers la souris et accroche la lumière
    el.onpointermove = e => { const r = el.getBoundingClientRect(), x = Math.max(0, Math.min(1, (e.clientX - r.left) / r.width)), y = Math.max(0, Math.min(1, (e.clientY - r.top) / r.height)); el.style.setProperty('--ry', (x - .5) * 18 + 'deg'); el.style.setProperty('--rx', (.5 - y) * 13 + 'deg'); el.style.setProperty('--gx', x * 100 + '%'); el.style.setProperty('--gy', y * 100 + '%'); }; } };
})();
