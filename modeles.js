// Figurines en facettes : chaque modèle est fondu en une seule géométrie colorée par sommet. Une case = 1, bas des pièces à y = 0.
// Une fonction de modèle reçoit une Forme `g` ; `g.dans(x, y, z, k, ry, f)` pose un modèle dans un autre (portrait des rois).
const Modeles = (() => {
const C = { bois: '#8A5A36', boisC: '#B27C4B', boisO: '#5C3A24', or: '#F0BC42', bronze: '#C98B3C', fer: '#6C7480', ferC: '#A9B3BF', rouge: '#B8372F', rougeO: '#8A2622', noir: '#2A2430', blanc: '#F7F1E6', creme: '#EAD9B8',
  pierre: '#A9A6A0', pierreO: '#7F7D7C', pus: '#A8C64A', pusO: '#6E8F2E', violet: '#7D5BA6', feu: '#FF8A2B', flamme: '#FFD98A', cire: '#F3E3BF', cireO: '#DCC292', paille: '#E0BE68', glace: '#BFE6F2', glaceO: '#8CC8DD', papier: '#FBF3DC', peau: '#E9B58C',
  clair: '#E9D3A4', sombre: '#A8623C', vert: '#4F8A4C', cuivre: '#4FA892', brique: '#B9654A' };
const CAMPS = [{ a: '#FFF8E8', b: '#E6D5B2', d: '#B8372F', e: '#F0BC42' }, { a: '#51477A', b: '#3A3158', d: '#4FB39A', e: '#C3CDD8' }];
const col = new THREE.Color(), m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), eu = new THREE.Euler();
class Forme {
  constructor() { this.p = []; this.teintes = []; this.rep = []; }
  dans(x, y, z, k, ry, f, rx = 0, rz = 0) { this.rep.push(new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new THREE.Vector3(k, k, k))); f(this); this.rep.pop(); return this; }
  pose(geo, coul, x, y, z, rot, sx = 1, sy = 1, sz = 1) {
    const g = geo.index ? geo.toNonIndexed() : geo; m4.compose(new THREE.Vector3(x, y, z), q.setFromEuler(eu.set(...(rot || [0, 0, 0]))), new THREE.Vector3(sx, sy, sz)); g.applyMatrix4(m4);
    for (let i = this.rep.length; i--;) g.applyMatrix4(this.rep[i]);
    const a = g.attributes.position.array;
    for (let i = 0; i < a.length; i += 9) {
      const n = Math.sin((a[i] + a[i + 4] * 2.3 + a[i + 8] * 3.7) * 57.3) * .5; col.set(C[coul] || coul).convertSRGBToLinear().multiplyScalar(1 + n * .15);
      for (let j = 0; j < 9; j++) this.p.push(a[i + j]); for (let j = 0; j < 3; j++) this.teintes.push(col.r, col.g, col.b);
    }
    return this;
  }
  b(c, x, y, z, w, h, d, r) { return this.pose(new THREE.BoxGeometry(w, h, d), c, x, y + h / 2, z, r); }
  t(c, x, y, z, w, h, d, tw, td, r) { const g = new THREE.BoxGeometry(1, h, 1), a = g.attributes.position; for (let i = 0; i < a.count; i++) { const s = a.getY(i) > 0; a.setX(i, a.getX(i) * (s ? tw : w)); a.setZ(i, a.getZ(i) * (s ? td : d)); } return this.pose(g, c, x, y + h / 2, z, r); }
  c(c, x, y, z, rb, rt, h, n = 8, r) { return this.pose(new THREE.CylinderGeometry(rt, rb, h, n), c, x, y + h / 2, z, r); }
  s(c, x, y, z, r, sx = 1, sy = 1, sz = 1, d = 0) { return this.pose(new THREE.IcosahedronGeometry(r, d), c, x, y, z, null, sx, sy, sz); }
  l(c, a, b, r0, r1 = r0, n = 7) { const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), d = B.clone().sub(A), h = d.length(), e = new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize())); A.add(B).multiplyScalar(.5); return this.pose(new THREE.CylinderGeometry(r1, r0, h, n), c, A.x, A.y, A.z, [e.x, e.y, e.z]); }
  // Peau tendue entre des anneaux de points : `coul` peut dépendre de la bande. À afficher avec une matière double face
  loft(coul, l) { for (let k = 0; k < l.length - 1; k++) { const p = [], a = l[k], b = l[k + 1], n = a.length; for (let i = 0; i < n; i++) { const j = (i + 1) % n; p.push(...a[i], ...b[i], ...b[j], ...a[i], ...b[j], ...a[j]); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); this.pose(g, typeof coul === 'function' ? coul(k) : coul, 0, 0, 0); } return this; }
  tube(coul, pts, rs, n = 10) { const T = new THREE.Vector3(), U = new THREE.Vector3(), W = new THREE.Vector3(), V = new THREE.Vector3(), P = pts.map(p => new THREE.Vector3(...p)); return this.loft(coul, P.map((p, k) => { T.copy(P[Math.min(P.length - 1, k + 1)]).sub(P[Math.max(0, k - 1)]).normalize(); if (k && T.dot(V) < 0) T.negate(); V.copy(T); U.set(0, 1, 0).cross(T); if (U.lengthSq() < .01) U.set(1, 0, 0); U.normalize(); W.copy(T).cross(U); return Array.from({ length: n }, (_, i) => { const a = i / n * 6.2832, c = Math.cos(a) * rs[k], s = Math.sin(a) * rs[k]; return [p.x + U.x * c + W.x * s, p.y + U.y * c + W.y * s, p.z + U.z * c + W.z * s]; }); })); }
  fin() { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(this.teintes, 3)); g.computeVertexNormals(); return g; }
}
const F = f => { const g = new Forme(); f(g); return g.fin(); };
const cercle = (n, r, f, d = 0) => { for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2 + d; f(Math.sin(a) * r, Math.cos(a) * r, a); } };

// --- Pièces. Le roi adverse a sa propre allure (0 paysan, 1 malade, 2 givré, 3 fou)
const socle = (g, k, r = .33) => g.c(k.b, 0, 0, 0, r, r * .96, .09, 9).c(k.d, 0, .09, 0, r * .86, r * .84, .035, 9).c(k.a, 0, .125, 0, r * .84, r * .6, .09, 9);
const PIECES = {
  P: (g, k) => { socle(g, k, .27); g.c(k.a, 0, .2, 0, .15, .09, .24, 8).c(k.d, 0, .42, 0, .15, .13, .05, 8).s(k.a, 0, .57, 0, .14, 1, 1, 1, 1).c(k.b, 0, .62, 0, .165, .02, .15, 7); },
  C: (g, k) => { socle(g, k, .32); g.t(k.a, 0, .2, -.03, .27, .34, .34, .2, .25, [.14, 0, 0]).t(k.a, 0, .48, .04, .2, .24, .27, .17, .22, [.35, 0, 0]).t(k.a, 0, .56, .22, .18, .16, .3, .13, .2, [.5, 0, 0]).b(k.b, 0, .5, .33, .14, .1, .1, [.5, 0, 0]);
    for (const s of [-1, 1]) g.t(k.a, s * .06, .72, .02, .06, .14, .06, .01, .02).b('noir', s * .088, .66, .17, .02, .045, .045); for (let i = 0; i < 4; i++) g.b(k.d, 0, .3 + i * .115, -.19 + i * .045, .08, .13, .1, [.3, 0, 0]); g.b(k.e, 0, .33, .13, .29, .05, .05, [.2, 0, 0]); },
  // Fou : évêque à grande mitre fendue, large et plate, et crosse. Vu du dessus : deux lames et un crochet, jamais un rond
  F: (g, k) => { socle(g, k, .31); g.c(k.a, 0, .2, 0, .25, .13, .42, 8).c(k.d, 0, .46, 0, .27, .13, .17, 8).c(k.e, 0, .61, 0, .14, .14, .04, 8).s(k.a, 0, .74, 0, .135, 1, 1, 1, 1).b(k.e, 0, .8, 0, .36, .075, .27);
    for (const s of [-1, 1]) { g.t(k.a, 0, .86, s * .1, .36, .16, .07, .5, .07).t(k.a, 0, 1.02, s * .1, .5, .3, .07, .03, .04); g.b(k.d, 0, .9, s * .145, .055, .27, .03).b(k.d, 0, 1, s * .145, .22, .055, .03); } g.b(k.d, 0, .86, 0, .3, .12, .1);
    g.l(k.e, [.3, .1, .06], [.3, 1.1, .06], .028, .028, 5); const q = [[.3, 1.1], [.33, 1.24], [.44, 1.28], [.51, 1.19], [.46, 1.09], [.39, 1.12]]; for (let i = 0; i < 5; i++) g.l(k.e, [q[i][0], q[i][1], .06], [q[i + 1][0], q[i + 1][1], .06], .032, .032, 5); },
  T: (g, k) => { socle(g, k, .34); g.c(k.a, 0, .2, 0, .24, .2, .42, 8).c(k.d, 0, .58, 0, .235, .235, .045, 8).c(k.a, 0, .62, 0, .23, .28, .1, 8).c(k.b, 0, .68, 0, .2, .2, .05, 8); cercle(6, .235, (x, z, a) => g.b(k.a, x, .7, z, .13, .13, .09, [0, a, 0])); g.b('noir', 0, .2, .21, .12, .2, .05).b('noir', 0, .46, .2, .05, .1, .04); },
  // Dame : silhouette en robe évasée, toute de la couleur du camp, bras ouverts, diadème de perles. Aucune croix.
  D: (g, k) => { g.c(k.b, 0, 0, 0, .35, .335, .08, 9).c(k.d, 0, .08, 0, .33, .13, .42, 10).c(k.a, 0, .08, 0, .34, .32, .05, 10); cercle(5, .235, (x, z, a) => g.b(k.a, x, .13, z, .05, .24, .03, [-.42, a, 0].map((v, i) => i ? v : v * Math.cos(a)))); g.c(k.e, 0, .49, 0, .135, .135, .045, 9).c(k.d, 0, .53, 0, .11, .17, .17, 8);
    for (const s of [-1, 1]) g.c(k.a, s * .2, .5, .05, .045, .035, .26, 6, [0, 0, s * .75]).s(k.e, s * .3, .73, .05, .055); g.c(k.a, 0, .69, 0, .06, .06, .08, 6).s(k.a, 0, .85, 0, .125, 1, 1, 1, 1).s(k.b, 0, .87, -.07, .14, 1, 1.05, .8); cercle(7, .125, (x, z) => g.c(k.e, x, .92, z, .035, .02, .1, 4).s(k.a, x, 1.05, z, .042)); g.s(k.d, 0, 1.03, 0, .075, 1, 1.3, 1); },
  // Roi : bloc massif et carré, le plus haut, manteau à col de fourrure, barbe, grande couronne à croix
  R: (g, k, v) => { g.t(k.b, 0, 0, 0, .74, .1, .74, .7, .7).t(k.e, 0, .1, 0, .66, .05, .66, .62, .62).t(k.a, 0, .15, 0, .58, .62, .5, .46, .34).t(k.e, 0, .15, -.13, .68, .64, .32, .54, .2).t(k.b, 0, .15, -.15, .7, .1, .34, .68, .32).t(k.d, 0, .2, .235, .13, .5, .04, .07, .04, [-.13, 0, 0]);
    for (const s of [-1, 1]) g.s(k.b, s * .24, .78, 0, .14, 1, .75, 1.25); g.s(k.b, 0, .76, .12, .13, 1.3, .7, .8).s(k.b, 0, .76, -.13, .15, 1.4, .8, .8).b(k.a, 0, .82, 0, .25, .25, .24).t(k.b, 0, .72, .13, .1, .2, .06, .24, .1).b('noir', -.06, .97, .12, .04, .04, .02).b('noir', .06, .97, .12, .04, .04, .02);
    if (v === 0) { g.c('paille', 0, 1.05, 0, .37, .34, .045, 9).c('paille', 0, 1.08, 0, .2, .13, .2, 8).c('rouge', 0, 1.08, 0, .21, .2, .055, 8).c('vert', .17, 1.12, .08, .01, .04, .2, 4, [0, 0, -.5]); return; }
    if (v === 3) { for (const s of [-1, 1]) g.c(s > 0 ? 'violet' : k.d, s * .19, 1.03, 0, .15, .02, .42, 6, [0, 0, -s * .95]).s('or', s * .43, 1.27, 0, .07); g.c(k.d, 0, 1.06, 0, .16, .02, .42, 6).s('or', 0, 1.5, 0, .075); return; }
    const c = v === 2 ? 'glace' : v === 1 ? 'pusO' : k.e; g.c(c, 0, 1.05, 0, .19, .24, .11, 8).s(k.d, 0, 1.15, 0, .17, 1, .75, 1); cercle(v === 2 ? 7 : 4, .21, (x, z, a) => g.t(c, x, 1.14, z, .13, v === 2 ? .3 : .17, .05, .03, .03, [0, a, 0]), v === 2 ? 0 : Math.PI / 4);
    if (v === 1) { for (const [x, y, z, r] of [[.14, .98, .1, .06], [-.13, .9, .13, .05], [.24, .55, .17, .07], [-.24, .38, .2, .06], [.1, .3, .26, .05], [-.2, 1.2, .1, .06]]) g.s('pus', x, y, z, r); }
    if (v !== 2) g.b(c, 0, 1.24, 0, .075, .34, .075).b(c, 0, 1.38, 0, .25, .075, .075); },
};
// c : couleur (0 blancs, 1 noirs). v : costume du roi adverse, absent pour le roi du joueur
const piece = (t, c, v) => g => PIECES[t](g, CAMPS[c], v);
const cachePieces = {}; const geoPiece = (t, c, v) => { if (t !== 'R') v = undefined; const k = t + c + v; return cachePieces[k] || (cachePieces[k] = F(piece(t, c, v))); };

// --- Attributs posés sur les pièces, et décor des cases
const O = {
  bombe: g => { g.s('noir', 0, .27, 0, .27, 1, 1, 1, 1).c('fer', 0, .5, 0, .09, .08, .08, 7).l('paille', [0, .56, 0], [.1, .72, .05], .025, .02, 5).s('feu', .1, .75, .05, .06).s('flamme', .1, .8, .05, .035).c('rouge', 0, .23, 0, .285, .285, .07, 9); },
  ronce: g => { const l = [[-.38, .02, .3], [-.2, .2, -.1], [.05, .04, .25], [.2, .24, -.05], [.4, .02, -.3]]; for (const s of [1, -1]) for (let i = 0; i < 4; i++) { const a = l[i], b = l[i + 1], P = q => s > 0 ? q : [q[2], q[1] + .02, -q[0]]; g.l('#4f6b2c', P(a), P(b), .04, .035, 5); const k = P(b), h = P(a), x = (k[0] + h[0]) / 2, y = (k[1] + h[1]) / 2, z = (k[2] + h[2]) / 2; g.c('creme', x, y, z, .03, .002, .13, 4, [.5 * s, 0, .6]).c('creme', k[0], k[1], k[2], .03, .002, .12, 4, [-.5, 0, -.5 * s]); } g.s('rouge', .2, .3, -.05, .065).s('rouge', -.1, .22, -.2, .055); },
  trou: g => { g.c('#0a0508', 0, .004, 0, .44, .44, .01, 9).c('#2a0f16', 0, .012, 0, .3, .3, .006, 8); for (let i = 0; i < 11; i++) { const a = i * .571; g.b(i % 2 ? '#7a4c33' : '#5c3a28', Math.sin(a) * .43, 0, Math.cos(a) * .43, .2, .05 + (i * 7 % 3) * .03, .12, [.2, a, (i % 3 - 1) * .2]); } },
  bou: g => { g.t('bois', 0, .12, .36, .1, .16, .05, .34, .05).b('bois', 0, .28, .36, .34, .16, .05).b('or', 0, .42, .36, .36, .035, .07).b('or', 0, .16, .365, .045, .28, .06).s('or', 0, .32, .4, .05); },
  pie: g => { g.c('rouge', .27, 0, .2, .1, .1, .24, 7).c('fer', .27, .04, .2, .108, .108, .03, 7).c('fer', .27, .17, .2, .108, .108, .03, 7).c('paille', .27, .24, .2, .012, .012, .1, 4, [.2, 0, .3]).s('feu', .245, .35, .21, .035); },
  cav: g => { for (let i = 0; i < 7; i++) { const a = -2.3 + i * .767; g.b('or', Math.sin(a) * .39, .01, -Math.cos(a) * .39 * -1, .16, .06, .1, [0, a, 0]); } },
  cour: g => { g.c('papier', 0, .66, 0, .13, .17, .08, 8); cercle(5, .15, (x, z) => g.c('papier', x, .73, z, .055, .01, .12, 4)); g.s('rouge', 0, .71, .16, .03); },
  rou: g => { g.c('fer', 0, -.04, .45, .2, .2, .48, 9, [0, 0, Math.PI / 2]).c('ferC', 0, -.08, .45, .07, .07, .56, 6, [0, 0, Math.PI / 2]); for (const s of [-1, 1]) g.b('rouge', s * .29, .17, .24, .04, .06, .46); },
  ref: g => { g.c('or', .3, 0, .27, .11, .11, .03, 6).c('glace', .3, .03, .27, .09, .02, .11, 6).c('glace', .3, .14, .27, .02, .09, .11, 6).c('or', .3, .25, .27, .11, .11, .03, 6); }, // sablier du reflet
  inf: g => { g.s('pus', .12, .3, .16, .06).s('pusO', -.15, .42, .1, .05).s('pus', -.1, .24, -.18, .07).s('pusO', .1, .52, -.08, .045); },
  mur: g => { for (let r = 0; r < 3; r++) for (let i = 0; i < 2; i++) for (const z of [-.2, .2]) g.b((r + i) % 2 ? 'pierre' : 'pierreO', -.22 + i * .44 + (r % 2 ? .05 : -.03), r * .22, z, .42, .21, .38, [0, (i - .5) * .05, 0]); g.b('pierre', -.25, .66, -.18, .3, .13, .3).b('pierreO', .24, .66, .17, .3, .16, .3); },
  champi: g => { const ch = (x, z, k, c) => g.c('creme', x, 0, z, .035 * k, .03 * k, .14 * k, 6).c(c, x, .12 * k, z, .12 * k, .03 * k, .09 * k, 7); ch(-.34, .3, 1.1, 'violet'); ch(.36, -.3, 1.3, 'pusO'); ch(.3, .36, .8, 'violet'); g.s('pus', -.32, .02, -.33, .1, 1, .5, 1).s('pus', .1, .01, .4, .07, 1, .5, 1); },
};
const GLACE = F(g => { g.t('glace', 0, 0, 0, .8, .78, .8, .62, .6).c('glace', .22, .7, .1, .12, .01, .28, 5, [0, 0, -.2]).c('glaceO', -.18, .72, -.12, .1, .01, .22, 5, [0, 0, .25]); });

// --- Table ronde. BORD : z du bord où s'accoude le sorcier
const BORD = -8.6, RAYON = 12.6, CENTRE = BORD + RAYON;
const bougie = (g, h, r = .3) => { g.c('bronze', 0, 0, 0, r * 2.1, r * 2.3, .1, 9).c('cireO', 0, .1, 0, r * 1.5, r * 1.1, .1, 8).c('cire', 0, .15, 0, r, r * .94, h, 8); g.b('cire', r * .86, .15 + h * .45, .05, .1, h * .5, .12).b('cire', -r * .6, .15 + h * .6, r * .65, .1, h * .36, .1).c('noir', 0, .15 + h, 0, .025, .02, .14, 4); };
const T = {
  cadre: F(g => { g.b('boisO', 0, -.95, 0, 8.1, .6, 8.1); for (const s of [-1, 1]) g.t('bois', 0, -.95, s * 4.28, 9.1, .92, .56, 8.9, .4).t('bois', s * 4.28, -.95, 0, .56, .92, 8.1, .4, 8.1); for (const x of [-1, 1]) for (const z of [-1, 1]) g.t('#e0a52f', x * 4.28, -.95, z * 4.28, .8, .99, .8, .6, .6).t('#ffd97a', x * 4.28, .04, z * 4.28, .5, .05, .5, .38, .38).t('#c98a22', x * 4.28, .09, z * 4.28, .24, .1, .24, .03, .03, [0, Math.PI / 4, 0]); for (const s of [-1, 1]) for (const e of [-1, 1]) { g.b('#e0a52f', e * 3.72, -.06, s * 4.28, .5, .05, .42).b('#e0a52f', s * 4.28, -.06, e * 3.72, .42, .05, .5); } }),
  planches: F(g => { // lattes découpées dans un disque, cerclées d'un bord épais
    const t = ['#6f4429', '#7a4c2e', '#66401f', '#734726', '#5f3a21'], R = RAYON - .55, N = 11, l = 2 * R / N, arc = z => Math.sqrt(Math.max(0, R * R - z * z));
    for (let i = 0; i < N; i++) { const z0 = -R + i * l, z1 = z0 + l - .05, m = ((i * 5) % 7 - 3) * 1.7, pts = s => Array.from({ length: 7 }, (_, k) => { const z = z0 + (z1 - z0) * k / 6; return [s * arc(z), z]; });
      for (const s of [-1, 1]) { const a = pts(s), j = Math.abs(m) < Math.min(arc(z0), arc(z1)) - 1 ? m : 0, f = new THREE.Shape(); a.forEach(([x, z], k) => k ? f.lineTo(x, z) : f.moveTo(x, z)); f.lineTo(j + s * .025, z1); f.lineTo(j + s * .025, z0); f.closePath(); g.pose(new THREE.ExtrudeGeometry(f, { depth: .4, bevelEnabled: false }), t[(i * 3 + (s > 0 ? 2 : 0)) % 5], 0, -.95, CENTRE, [Math.PI / 2, 0, 0]); } }
    g.c('#2c190e', 0, -1.5, CENTRE, R, R, .5, 40); const n = 44; for (let i = 0; i < n; i++) { const a = (i + .5) / n * 6.2832, r = RAYON - .3; g.t(i % 2 ? '#8a5530' : '#96603a', Math.sin(a) * r, -1.75, CENTRE + Math.cos(a) * r, .8, .9, 2 * RAYON * Math.tan(Math.PI / n) + .02, .62, 2 * (RAYON - .1) * Math.tan(Math.PI / n), [0, a + Math.PI / 2, 0]); }
    g.c('#3d2414', 0, -11, CENTRE, 3.4, 1.7, 9.6, 9); }),
  chope: F(g => { g.c('bois', 0, 0, 0, .62, .56, 1.35, 9).c('fer', 0, .2, 0, .64, .63, .12, 9).c('fer', 0, 1, 0, .6, .59, .12, 9).s('blanc', 0, 1.38, 0, .5, 1, .34, 1, 1).s('blanc', .3, 1.42, .2, .24, 1, .7, 1).b('boisO', .78, .3, 0, .14, .75, .2).b('boisO', .64, .95, 0, .36, .14, .2).b('boisO', .64, .28, 0, .36, .14, .2); }),
  bougie: F(g => bougie(g, 1.5)), petite: F(g => bougie(g, .7, .24)),
  de: F(g => { g.b('creme', 0, 0, 0, .6, .6, .6); const p = (x, y, z) => g.b('noir', x, y - .045, z, .09, .09, .09); p(0, .57, 0); for (const s of [-1, 1]) { p(s * .15, .3 + s * .15, .27); p(.27, .3 + s * .15, s * .15); p(.27, .3 - s * .15, s * .15); } }),
  pieces: F(g => { for (const [x, z, n] of [[0, 0, 5], [.42, .2, 2], [.1, .5, 1], [-.4, .3, 3]]) for (let i = 0; i < n; i++) g.c(i % 2 ? 'or' : 'bronze', x + Math.sin(i * 9) * .03, i * .07, z, .2, .2, .065, 8); }),
  bourse: F(g => { g.s('#8a4a2c', 0, .62, 0, .85, 1, .78, .95, 1).c('#7a3f25', 0, 1.1, 0, .42, .2, .3, 8).c('or', 0, 1.36, 0, .24, .24, .09, 8).c('#8a4a2c', 0, 1.42, 0, .2, .46, .3, 8); g.l('or', [.2, 1.4, .1], [.7, .95, .55], .035).s('or', .74, .88, .58, .09); for (const [x, z, n] of [[1, .3, 3], [.75, .85, 2], [1.4, .75, 1], [.2, 1.15, 1], [1.2, -.35, 2], [1.7, .2, 1], [-.4, 1.1, 1]]) for (let i = 0; i < n; i++) g.c(i % 2 ? 'bronze' : 'or', x + Math.sin(i * 9 + x) * .05, i * .08, z, .24, .24, .075, 9); }),
  livre: F(g => { const tome = (y, c, w, d, r, h) => g.dans(0, y, 0, 1, r, k => { k.b(c, 0, 0, 0, w, .07, d).b('creme', .05, .07, 0, w - .12, h, d - .14).b(c, 0, .07 + h, 0, w, .07, d).b(c, -w / 2, 0, 0, .1, h + .14, d); for (const x of [-1, 1]) for (const z of [-1, 1]) k.b('or', x * (w / 2 - .14), .1 + h, z * (d / 2 - .14), .26, .06, .26); for (const s of [-.3, .3]) k.b('or', -w / 2 - .02, .01, s * d, .1, h + .13, .09); }); tome(0, '#2f5a52', 2.1, 2.7, .12, .42); tome(.58, '#7a2630', 1.8, 2.35, -.22, .36); g.dans(0, 1.1, 0, 1, -.22, k => { k.c('or', 0, 0, 0, .42, .4, .05, 9).c('#7a2630', 0, .02, 0, .3, .3, .05, 9).s('or', 0, .08, 0, .13, 1, .5, 1); }); }),
  ouvert: F(g => { g.b('#4a2f6b', 0, 0, 0, 3.3, .07, 2.3); for (const s of [-1, 1]) { g.b('creme', s * .78, .09, 0, 1.52, .16, 2.1, [0, 0, s * .06]).b('papier', s * .76, .2, 0, 1.5, .05, 2.06, [0, 0, s * .1]); for (let i = 0; i < 6; i++) if (s < 0 || i > 3) g.b('#6b4a35', s * .78, .275, -.78 + i * .28, .95 - (i * 7 % 3) * .16, .02, .06, [0, 0, s * .1]); } g.dans(.78, .3, -.32, 1, 0, k => { cercle(5, .3, (x, z, a) => k.b('rouge', x * .8, 0, z * .8, .36, .02, .06, [0, a, 0])); k.c('rouge', 0, 0, 0, .1, .1, .02, 6); }, 0, .1); g.t('rouge', .06, .2, 1.2, .14, .05, .7, .14, .7); }),
  potions: F(g => { const fl = (x, z, k, c, c2) => g.dans(x, 0, z, k, x, h => { h.c(c, 0, 0, 0, .34, .52, .3, 8).c(c, 0, .3, 0, .52, .4, .3, 8).c('glaceO', 0, .6, 0, .4, .15, .3, 8).c('glaceO', 0, .9, 0, .14, .14, .3, 8).c('boisC', 0, 1.16, 0, .15, .18, .2, 7).c(c2, 0, .62, 0, .36, .34, .03, 8).c('or', 0, .92, 0, .17, .17, .06, 8).b('papier', 0, .2, .47, .34, .26, .06, [-.1, 0, 0]); }); fl(0, 0, 1.25, '#b8352f', '#ff7a5a'); g.dans(1.25, 0, .35, 1, .3, h => h.c('#3f7fb0', 0, 0, 0, .36, .36, .85, 6).c('glaceO', 0, .85, 0, .36, .14, .22, 6).c('glaceO', 0, 1.05, 0, .14, .14, .25, 6).c('boisC', 0, 1.26, 0, .16, .18, .18, 6).c('or', 0, .42, 0, .375, .375, .08, 6)); fl(.62, 1.1, .82, '#7fae3a', '#d5f07a'); }),
  assiette: F(g => { g.c('fer', 0, 0, 0, .8, 1.15, .14, 10).c('ferC', 0, .12, 0, .85, .95, .03, 10).s('#c98a45', -.25, .4, -.1, .55, 1.15, .62, .85, 1); for (let i = 0; i < 3; i++) g.b('#e6b878', -.55 + i * .3, .66, -.1, .07, .05, .5, [0, .4, 0]); g.t('or', .55, .14, .3, .7, .32, .5, .7, .08, [0, .7, 0]); }),
  dos: F(g => g.b('papier', 0, 0, 0, 1, .02, 1.44)), flamme: F(g => g.c('feu', 0, 0, 0, .06, .1, .1, 6).c('feu', 0, .1, 0, .1, .01, .3, 6)), coeur: F(g => g.c('flamme', 0, .02, 0, .05, .01, .2, 5)),
};

// --- Le sorcier, de l'autre côté de la table : bord de table en z = 0, plateau en y = 0, tourné vers +z. Robe, tête et mains à part
const NUIT = '#2b2350', NUITC = '#3b3170', NUITO = '#1d1738', FILET = '#d9a336', OMBRE = '#07050d';
const anneau = (y, rx, rz, z = 0, plis = 0, n = 26, d = 0) => Array.from({ length: n }, (_, i) => { const a = i / n * 6.2832, k = 1 + (i % 2 ? -plis : plis); return [Math.sin(a) * rx * k, y + d * Math.cos(a), z + Math.cos(a) * rz * k]; });
const losange = (g, c, x, y, z, k, rx = 0) => g.b(c, x, y, z, .16 * k, .16 * k, .05, [rx, 0, Math.PI / 4]);
const robe = g => {
  g.loft(k => k === 1 ? FILET : [NUITO, 0, NUIT, NUITC, NUIT, NUITO][k], [anneau(2.35, .5, .42, -1), anneau(1.95, .9, .66, -1, .02), anneau(1.86, .97, .72, -1, .02), anneau(1.35, 1.9, 1, -1.1, .05), anneau(.4, 2.25, 1.15, -1.2, .06), anneau(-1.6, 2.2, 1.2, -1.3, .07), anneau(-6, 2.7, 1.7, -1.4, .08)]);
  // Pèlerine courte par-dessus, bordée d'or, brodée de losanges
  g.loft(k => k === 2 ? FILET : k === 3 ? NUITO : NUITC, [anneau(2.1, .8, .62, -.98, .02), anneau(1.6, 1.65, 1, -1.05, .05), anneau(.72, 2.2, 1.25, -1.1, .07), anneau(.6, 2.24, 1.28, -1.1, .07), anneau(.62, 2.05, 1.12, -1.1, .07)]);
  for (let i = -3; i <= 3; i++) { const a = i * .3; g.dans(Math.sin(a) * 2.05, 1, -1.1 + Math.cos(a) * 1.2, 1, a, h => { losange(h, FILET, 0, 0, 0, 1.2, -.35); losange(h, '#5fd0c0', 0, .03, .03, .55, -.35); }); }
  // Étole, ceinture, fermoir et pendentif
  for (const s of [-1, 1]) g.t('#6b2138', s * .38, -2.6, .03, .46, 3.4, .12, .3, .1, [-.05, 0, 0]).b(FILET, s * .2, -2.6, .1, .05, 3.35, .06, [-.05, 0, 0]).b(FILET, s * .6, -2.6, .1, .05, 3.3, .06, [-.05, 0, 0]);
  for (const s of [-1, 1]) for (let i = 0; i < 4; i++) g.s(FILET, s * (.38 + i * .2), 1.32 + i * .1, .08 - i * .09, .075);
};
const capucheDe = (T, perle, visage) => g => { // tunnel d'étoffe : le visage n'est qu'une ombre, avec deux lueurs (YEUX, matière lumineuse)
  const N = 16, arche = (z, w, h, y, pointe = 0) => Array.from({ length: N }, (_, i) => { const a = i / N * 6.2832, c = Math.cos(a), s = Math.sin(a); return [s * w * (c < 0 ? 1 + c * .12 : 1 - c * c * .1), y + c * h + (c > .85 ? pointe : 0), z + (c > 0 ? c * .28 : c * .1) * (z > .3 ? 1 : 0)]; });
  g.loft(k => [T[0], T[1], T[2], T[1], T[2], T[1], T[3], T[3], OMBRE, OMBRE, OMBRE][k], [arche(-1.5, .1, .1, .75), arche(-1.32, .5, .55, .5, .08), arche(-.95, .95, 1.02, .22, .12), arche(-.4, 1.2, 1.3, .08, .16), arche(.2, 1.27, 1.42, .02, .2), arche(.7, 1.2, 1.4, 0, .22), arche(1, 1.1, 1.32, -.02, .22), arche(1.1, 1.07, 1.28, -.02, .22), arche(1.08, .94, 1.14, -.03, .18), arche(.5, .86, 1, 0), arche(-.1, .5, .6, 0), arche(-.2, .01, .01, 0)]);
  g.tube(k => T[k % 2], [[0, .75, -1.35], [0, .85, -1.75], [.1, .55, -2.15], [.18, .05, -2.3]], [.34, .27, .17, .02], 8); g.s(FILET, .18, 0, -2.3, .1);
  // Plis, broderies du bord, et la barbe qui dépasse de l'ombre
  for (const s of [-1, 1]) { g.l(T[0], [s * .5, 1.24, .55], [s * .95, .75, -.45], .05, .02, 4).l(T[0], [s * 1.2, .1, .6], [s * 1.12, -.35, -.5], .05, .02, 4); for (let i = 0; i < 4; i++) { const a = .55 + i * .5; if (perle) g.s(perle, s * Math.sin(a) * 1.09, Math.cos(a) * 1.31 - .02, 1.1 + Math.max(0, Math.cos(a)) * .28, .05); } }
  visage(g);
};
const barbe = g => { // naît dans l'ombre, puis passe par-dessus le bord de la capuche (z = 1.1) sans jamais le couper
  g.loft(k => ['#5d5866', '#8d8894', '#a7a2ac', '#c9c5cc', '#a7a2ac'][k], [anneau(-.5, .4, .15, .6, .08, 12), anneau(-.84, .46, .17, .92, .1, 12), anneau(-1.08, .42, .13, 1.3, .1, 12), anneau(-1.4, .54, .17, 1.38, .13, 12), anneau(-1.66, .27, .14, 1.38, .1, 12), anneau(-1.95, .02, .02, 1.34, 0, 12)]); g.c(FILET, 0, -1.7, 1.38, .25, .27, .1, 8);
};
// La tête occupe le haut du buste : tout ce qui remonterait dans la capuche est repoussé derrière elle
const creuse = geo => { const a = geo.attributes.position; for (let i = 0; i < a.count; i++) if (Math.abs(a.getX(i)) < 1.02 && a.getY(i) > .8 && a.getZ(i) > -.85) a.setZ(i, -.85); geo.computeVertexNormals(); return geo; };
const main = (s, CHAIR = '#b9a58f', CHAIRO = '#9c8873', gant = '', pointe = 0) => g => { // main droite si s = 1 : paume, quatre doigts en trois phalanges, pouce, bagues. Poignet en (0, 0, 0)
  g.tube(CHAIR, [[0, .06, -.6], [0, .05, -.1], [0, .02, .25], [0, -.03, .55]], [.24, .22, .3, .12], 8).t(CHAIR, 0, -.12, .42, .56, .24, .66, .46, .56); for (let i = 0; i < 4; i++) { const x = (-.21 + i * .14) * s, l = [.8, .98, 1, .86][i], e = (i - 1.5) * .05 * s; const p = pointe > 1 || (pointe && i) ? [[x, .06, .68], [x, .13, .98], [x, -.1, 1.02], [x, -.2, .78]] : pointe ? [[x, .06, .68], [x, .08, 1.08], [x, .07, 1.45], [x, .05, 1.78]] : [[x, .06, .68], [x + e, .17, .68 + l * .36], [x + e * 1.8, .1, .68 + l * .72], [x + e * 2.2, -.07, .68 + l]]; for (let j = 0; j < 3; j++) g.l(j % 2 ? CHAIRO : CHAIR, p[j], p[j + 1], .085 - j * .012, .078 - j * .014, 6).s(CHAIR, ...p[j + 1], .075 - j * .012); g.s(CHAIR, x, .1, .68, .1, 1, .8, 1).b('#ded2bd', p[3][0], p[3][1] + .015, p[3][2], .08, .03, .09, [.5, 0, 0]); if (!gant && (i === 1 || (i === 2 && s > 0))) g.l(FILET, [x + e * .4, .12, .8], [x + e * .6, .14, .87], .115, .115, 8).s(i === 1 ? '#ff5a4a' : '#5fd0c0', x + e * .5, .27, .84, .075); }
  g.l(CHAIR, [-s * .22, .02, .22], [-s * .48, .08, .5], .11, .1, 6).l(CHAIRO, [-s * .48, .08, .5], [-s * .5, -.02, .82], .095, .075, 6).c(gant || '#6b2138', 0, -.2, -.42, .29, .27, .26, 8, [Math.PI / 2, 0, 0]);
  if (gant) { g.t(gant, 0, -.14, .36, .6, .3, .74, .5, .6).tube(gant, [[0, .06, -.62], [0, .05, -.1], [0, .03, .26], [0, -.02, .46]], [.29, .27, .34, .2], 8); for (let i = 0; i < 4; i++) g.b('ferC', (-.21 + i * .14) * s, .14, .62, .09, .07, .09); }
};
const SORCIER = { robe: creuse(F(robe)), capuche: F(capucheDe([NUITO, NUIT, NUITC, FILET], '#5fd0c0', barbe)), yeux: F(g => { for (const s of [-1, 1]) g.s('#8ff5e2', s * .3, .06, .5, .085, 1.5, .55, .5); }), mains: [F(main(-1)), F(main(1))], doigt: F(main(1, undefined, undefined, '', 1)), poings: [-1, 1].map(s => F(main(s, undefined, undefined, '', 2))), manche: { c: [NUIT, NUITC, NUIT, NUITC, NUIT, NUITC, FILET, NUITO, OMBRE], p: [[1.35, 1.35, -1.25], [1.95, .95, -1.05], [2.3, .72, -.4], [2.22, .64, .1], [2.12, .57, .48], [2.02, .49, .8], [1.95, .43, 1], [1.91, .4, 1.12], [1.93, .42, 1.02], [2.05, .46, .5]], r: [.5, .72, .64, .55, .49, .45, .45, .47, .4, .15], n: 12, poignet: '#6b2138', dessous: ['#54182b', '#3d1020'], large: 1.3 } };

// --- Le brigand : même capuche profonde, mais cuir usé, foulard rouge sur le nez, couteaux en bandoulière et gants cloutés
const LIN = '#3f4a2c', LINC = '#55613a', LINO = '#28301d', CUIR = '#6b4427', CUIRO = '#472c19', SANG = '#a8332a', SANGO = '#7c221d';
const veste = g => {
  g.loft(k => [CUIRO, CUIR, CUIR, CUIRO, CUIR, CUIRO][k], [anneau(1.96, .3, .3, -1), anneau(1.95, 1, .7, -1, .01), anneau(1.45, 1.85, 1.02, -1.05, .02), anneau(.5, 1.95, 1.1, -1.15, .02), anneau(-.6, 1.75, 1.05, -1.2, .03), anneau(-1.8, 2, 1.2, -1.3, .05), anneau(-6, 2.4, 1.6, -1.4, .06)]);
  // Cape déchirée : bord en dents irrégulières
  const dents = anneau(.35, 2.35, 1.3, -1.2, .04).map(([x, y, z], i) => [x, y + (z > -.35 ? .75 : 0) - (i % 2 ? .3 + (i * 7 % 5) * .1 : 0), z]); g.loft(k => [LINO, LINC, LIN][k], [anneau(2.15, .75, .6, -1, .02), anneau(1.75, 1.6, .98, -1.08, .05), anneau(1.2, 2.2, 1.2, -1.15, .06).map(([x, y, z]) => [x, y + (z > -.35 ? .28 : 0), z]), dents]);
  // Épaulières de cuir en écailles, clous de fer
  for (const s of [-1, 1]) for (let i = 0; i < 3; i++) { g.dans(s * (1.55 + i * .26), 1.72 - i * .24, -1, 1, 0, h => { h.s(i % 2 ? CUIRO : CUIR, 0, 0, 0, .66 - i * .03, .85, .42, 1.05, 1); for (let j = -1; j <= 1; j++) h.s('ferC', s * .3, .2, j * .32, .06); }, 0, -s * (.35 + i * .2)); }
  // Baudriers croisés, boucle d'or, couteaux de lancer
  for (const s of [-1, 1]) g.dans(0, .7, .02, 1, 0, h => { h.b(s > 0 ? '#8a5a30' : CUIRO, 0, -1.7, s * .04, .34, 3.4, .1); if (s > 0) for (let i = 0; i < 4; i++) h.dans(0, -.75 + i * .52, .12, 1, 0, k => k.t('ferC', 0, -.02, 0, .04, .34, .04, .13, .05, [0, 0, Math.PI / 2]).b('noir', .2, .08, 0, .26, .1, .1).s('or', .36, .13, 0, .07)); }, -.05, s * .72);
  g.c('or', 0, .5, .12, .24, .24, .08, 8, [Math.PI / 2, 0, 0]).c(CUIRO, 0, .5, .15, .14, .14, .08, 8, [Math.PI / 2, 0, 0]);
  // Sa dague, plantée dans la table
  g.dans(-2.75, 0, 1.55, 1, .5, h => { h.t('ferC', 0, -.1, 0, .05, .95, .02, .24, .06).b('or', 0, .85, 0, .56, .1, .16).c('#5a2a1c', 0, .95, 0, .07, .08, .42, 7).s('rouge', 0, 1.44, 0, .12); for (let i = 0; i < 3; i++) h.c('or', 0, 1.02 + i * .12, 0, .088, .088, .03, 7); }, -.16, .2);
};
const foulard = g => { // le masque reste dans l'ombre de la capuche ; dessous, l'étoffe est enroulée autour du cou, avec sa pointe de bandana et son nœud
  // Vu d'en haut, un bord droit paraît creusé et le masque fait un sourire : il monte donc en pointe sur le nez, tombe sur les joues, et descend jusqu'au bord de la capuche sans laisser de vide
  const nez = (y, rx, rz, z, h) => anneau(y, rx, rz, z, .03, 16).map(([a, b, c]) => [a, b + (c > z ? h * (.45 - Math.min(1, Math.abs(a) / .7)) : -h * .55), c]);
  g.loft(k => [OMBRE, SANG, '#c9453a', SANG, '#bd4236'][k], [anneau(-.3, .1, .1, .3, 0, 16), nez(-.2, .86, .3, .5, .62), nez(-.4, .86, .42, .5, .45), nez(-.72, .76, .44, .56, .2), anneau(-.98, .6, .3, .74, .05, 16), anneau(-1.13, .42, .2, .84, .03, 16)]);
  const tour = (y, z, w, R, c) => g.tube(k => c[k % 2], [[-w, y + .3, -.15], [-w * .92, y + .2, .35], [-w * .62, y + .07, .86], [-w * .22, y, z], [w * .22, y - .02, z], [w * .62, y + .07, .86], [w * .92, y + .2, .35], [w, y + .3, -.15]], [.12, .9, 1.04, .96, 1.04, .96, .9, .12].map(v => v * R), 7);
  tour(-1.86, 1.06, 1.1, .2, [SANGO, SANG]); tour(-1.57, 1.13, 1.06, .21, [SANG, '#bd4236']); tour(-1.7, .72, .95, .2, [SANGO, SANGO]);
  // Pointe triangulaire, trois plis, ourlet clair
  const P = [[-.74, -1.7, 1.12], [-.36, -1.74, 1.34], [0, -1.72, 1.4], [.36, -1.74, 1.34], [.74, -1.7, 1.12]], bas = [[-.4, -2.0, 1.3], [-.2, -2.08, 1.4], [0, -2.18, 1.42], [.2, -2.08, 1.4], [.4, -2.0, 1.3]], av = (l, d) => l.map(([x, y, z]) => [x, y, z + d]);
  const pan = (c, a, b) => g.loft(c, [[...av(a, .05), ...av(a, -.02).reverse()], [...av(b, .05), ...av(b, -.02).reverse()]]); pan('#bd4236', P, bas); pan('creme', bas, bas.map(([x, y, z]) => [x * .88, y - .06, z]));
  for (const [x, y, z] of [[-.4, -1.82, 1.37], [0, -1.86, 1.47], [.4, -1.82, 1.37], [-.2, -1.97, 1.42], [.2, -1.97, 1.42]]) g.s('creme', x, y, z, .045);
  // Nœud sur le côté et ses deux bouts
  g.s(SANG, .98, -1.62, .62, .2, 1, .9, 1).t(SANGO, 1.06, -2.02, .74, .2, .4, .07, .09, .06, [-.25, 0, .3]).t('#bd4236', .9, -2.04, .84, .2, .42, .07, .09, .06, [-.2, 0, -.12]);
  g.l(LINC, [1.12, .5, .1], [1.62, 1.85, -.75], .03, .02, 5).loft(k => k ? '#c9452f' : '#e08a3a', [[[1.2, .8, 0], [1.24, .82, .02], [1.2, .84, 0]], [[1.2, 1.5, -.25], [1.6, 1.35, -.45], [1.38, 1.4, -.6]], [[1.62, 1.95, -.8], [1.64, 1.95, -.82], [1.62, 1.95, -.84]]]);
};
const BRIGAND = { robe: creuse(F(veste)), capuche: F(capucheDe([LINO, LIN, LINC, '#8a5a30'], '', foulard)), yeux: F(g => { for (const s of [-1, 1]) g.pose(new THREE.IcosahedronGeometry(.09, 0), '#ffb13d', s * .3, .14, .56, [0, 0, s * .32], 1.9, .5, .5); }), mains: [F(main(-1, '#c98f68', '#a87250', CUIRO)), F(main(1, '#c98f68', '#a87250', CUIRO))], doigt: F(main(1, '#c98f68', '#a87250', CUIRO, 1)), poings: [-1, 1].map(s => F(main(s, '#c98f68', '#a87250', CUIRO, 2))), manche: { c: [LINO, LIN, LINC, LIN, 'creme', CUIR, CUIRO, OMBRE, OMBRE], p: [[1.3, 1.35, -1.2], [1.95, .95, -1.05], [2.25, .68, -.45], [2.2, .62, .15], [2.1, .5, .48], [2.07, .49, .56], [1.98, .44, .85], [1.9, .4, 1.1], [1.91, .4, 1.06], [1.99, .42, .8]], r: [.5, .66, .56, .5, .52, .5, .45, .42, .34, .15], n: 10, poignet: CUIRO, dessous: [CUIRO, '#33200f'] } };
const DAGUE = F(g => g.t('ferC', 0, .1, 0, .16, .62, .05, .02, .02).b('or', 0, .06, 0, .3, .06, .09).c('#5a2a1c', 0, -.2, 0, .045, .05, .26, 6).s('rouge', 0, -.24, 0, .07));

// --- La taverne derrière, seulement des masses et des lumières : elle est toujours floue. Sol en y = -11
const SOL = -11, rondel = (g, x, z, r) => { g.c('#6a4226', x, SOL + 9, z, r, r, 1, 14).c('#4a2c19', x, SOL, z, 2.6, 1.4, 9, 8); cercle(4, r + 3.4, (a, b) => g.c('#59361f', x + a, SOL + 5, z + b, 2.2, 2.3, .8, 9).c('#3e2414', x + a, SOL, z + b, 1.5, 1, 5, 6), x); };
const FOND = { murs: F(g => {
  for (let i = -9; i <= 9; i++) for (let j = -1; j < 3; j++) g.b(['#3a2a2c', '#433032', '#332427', '#4a3636'][((i * 3 + j) % 4 + 4) % 4], i * 6, SOL - .5, 14 - j * 24, 5.85, .5, 23.8);
  g.c('#5e2024', 0, SOL, CENTRE, 25, 25, .15, 26).c('#a87c30', 0, SOL + .06, CENTRE, 23, 23, .12, 26).c('#541c22', 0, SOL + .12, CENTRE, 21.6, 21.6, .12, 26).c('#1c0c10', 0, SOL + .2, CENTRE, 15, 15, .1, 26);
  for (let i = -5; i <= 5; i++) g.b(i % 2 ? '#7d6248' : '#8a6d50', i * 11, SOL, -50, 10.9, 46, 1); g.b('#4a2c19', 0, SOL, -49.3, 122, 9, .7).b('#3a2213', 0, SOL + 33, -48, 122, 2.4, 3); for (const s of [-1, 1]) { g.b('#73583f', s * 56, SOL, -12, 1, 46, 80).b('#4a2c19', s * 55.3, SOL, -12, .6, 9, 80); for (const z of [-48, -22, 6]) g.b('#3a2213', s * 53, SOL, z, 3, 46, 3); }
  // Cheminée
  g.b('#6d665f', -15, SOL, -45, 4.5, 20, 8).b('#6d665f', 5, SOL, -45, 4.5, 20, 8).b('#7d766d', -5, SOL + 17, -45, 27, 5, 9).b('#5f5953', -5, SOL + 22, -46, 19, 24, 6).b('#1a100c', -5, SOL, -47, 16, 17, 3).b('#5a5048', -5, SOL, -40, 22, 1, 9); for (const [x, r] of [[-8, .3], [-3, -.25], [-5, 0]]) g.c('#3a2213', x, SOL + 1, -42, 1.1, 1.1, 8, 7, [Math.PI / 2, 0, r]);
  // Comptoir, étagères, bouteilles et tonneaux
  g.b('#5a3720', 33, SOL, -38, 34, 13, 6).b('#7a4c2c', 33, SOL + 13, -38, 36, 1, 8); for (const y of [17, 24]) { g.b('#4a2c19', 33, SOL + y, -47.5, 34, .8, 4); for (let i = 0; i < 13; i++) g.c(['#4f8a5a', '#a83a2c', '#3f6f9c', '#c9983a', '#7d5ba6'][i * 7 % 5], 18 + i * 2.5, SOL + y + .8, -47, .9, .8, 2.6 + (i * 5 % 3) * .5, 7); }
  for (const [x, z, c] of [[-34, -42, 0], [-42, -40, 0], [-38, -33, 1], [47, -20, 0], [48, -11, 0]]) { const T = (h, y) => h.c('#7a4a28', x, SOL + y, z, 3.3, 3.3, 9, 10).c('#4b4f57', x, SOL + y + 1.5, z, 3.5, 3.5, .8, 10).c('#4b4f57', x, SOL + y + 6.6, z, 3.5, 3.5, .8, 10); T(g, 0); if (c) g.c('#c9b27a', x, SOL + 9, z, 2, 2.4, 2.4, 8); }
  rondel(g, -25, -20, 7.5); rondel(g, 24, -19, 7.5); rondel(g, -36, 15, 8); rondel(g, 37, 14, 8); for (const [x, z] of [[-22, -17], [-28, -23], [21, -21], [27, -16], [-33, 12], [35, 17]]) g.c('#8a5a33', x, SOL + 10, z, 1.4, 1.3, 3, 8).c('#f4ead2', x, SOL + 13, z, 1.2, 1.1, .5, 8);
  for (const [x, z] of [[12, -24], [-12, -27]]) g.c('#59361f', x, SOL + 5, z, 2.7, 2.8, .9, 10).c('#3e2414', x, SOL, z, 1.9, 1.2, 5, 6);
}), feux: F(g => { const lu = (x, y, z, r, c = '#ffb45a') => g.s(c, x, y, z, r, 1, 1.3, 1, 1); for (let i = 0; i < 9; i++) g.c(i % 2 ? '#ff7a1e' : '#ffc25a', -10 + i * 1.25, SOL + 1.5, -42 + (i % 3), 1.5, .1, 5 + (i * 7 % 5), 6);
  lu(-24, SOL + 11.5, -21, .9); lu(24, SOL + 11.5, -18, .9); lu(-36, SOL + 12, 15, .8); lu(37, SOL + 12, 13, .8); for (const [x, y, z] of [[-24, 8, -30], [19, 9, -32], [-46, 6, -6], [47, 7, 0], [40, 10, -40]]) lu(x, y, z, 1.1, '#ffcf7a'); for (const x of [-37, -27]) g.b('#4a6fae', x, 4, -49, 6.5, 13, .4); }) };

// --- Portraits des rois
const dalle = (g, x = 0, z = 0, c = 'clair') => g.b(c, x, -.16, z, .98, .16, .98), V = {};
for (let v = 0; v < 4; v++) V['roi' + v] = g => { dalle(g, 0, 0, 'sombre'); piece('R', 1, v)(g); }; // portrait du roi adverse, en noir puis en blanc
for (let v = 0; v < 4; v++) V['roi' + v + 'b'] = g => { dalle(g, 0, 0, 'sombre'); piece('R', 0, v)(g); };
// --- Enseigne du menu : « Gambit maudit » en lettres de bois doré taillées à la main, sur des planches abîmées. Chaque lettre = quelques traits de plume large (unités : hauteur d'une minuscule = 10)
const jambe = (x, y0, y1, w = 3) => [[x, y0 + 1.3], [x + w * .55, y0], [x + w + .8, y0 + 1.6], [x + w, y0 + 2.5], [x + w, y1 - 1.3], [x + w * .45, y1], [x - .8, y1 - 1.6], [x, y1 - 2.5]];
const arche = x => [[x + 2.2, 6.2], [x + 2.2, 7.8], [x + 6, 10.2], [x + 7.4, 8.6]], creux = x => [[x + 1.4, 1.2], [x + 2, 0], [x + 5.6, 2.2], [x + 5.4, 3.8]];
const LETTRES = {
  G: [12, [[0, 4], [0, 11], [3.6, 14.4], [4.6, 12.4], [3.8, 10.8], [3.8, 4.4], [4.8, 2.4], [3.4, .6]], [[2.8, 13.2], [6.2, 15.6], [10.6, 14], [11.4, 10.4], [9.4, 10.2], [8.6, 12], [6, 12.6], [3.8, 11.4]], [[2.8, 1.4], [5.6, -.5], [9.6, 1], [9.4, 3], [6, 2.6], [3.8, 3.4]], jambe(8, .4, 7.6), [[5.4, 6], [6, 7.8], [12.2, 7.8], [11.6, 6]]],
  a: [8.4, jambe(4.8, 0, 9.6), jambe(0, .2, 6.2, 2.8), [[.2, 8], [2.4, 10.3], [6.4, 9.4], [6, 7.4], [2.6, 8.3]], [[1.4, 4.4], [1.4, 5.8], [5.4, 7.2], [5.4, 5.6]], creux(0)],
  m: [13.4, jambe(0, 0, 10), jambe(5, 0, 9.6), jambe(10, 0, 9.6), arche(0), arche(5)],
  b: [8.6, jambe(0, .8, 15.4), jambe(5, 1, 9.4), arche(0), [[1, 2.4], [1.6, 1], [3.8, -.4], [7.2, 2], [6, 3.4], [3.6, 2]]],
  i: [3.8, jambe(0, 0, 10), [[1.5, 11.4], [3.4, 13.3], [1.5, 15.2], [-.4, 13.3]]],
  t: [5.6, jambe(.6, 0, 13.6), [[-1.4, 8], [-.6, 9.9], [5.8, 9.9], [5, 8]], [[2, .4], [5.8, 2.4], [5, 3.6], [2.4, 2.2]]],
  u: [8.6, jambe(0, 0, 10), jambe(5.2, 0, 10), creux(0)],
  d: [8.6, jambe(0, .4, 9.2), jambe(5.2, 0, 15.4), [[.8, 8], [2.6, 10.2], [6, 8.8], [5.6, 7], [2.6, 8]], creux(0)] };
const taille = (g, coul, pts, k, x, y, z, ep, biseau, rz = 0) => g.pose(new THREE.ExtrudeGeometry(new THREE.Shape(pts.map(p => new THREE.Vector2(p[0], p[1]))), { depth: ep, bevelEnabled: true, bevelSegments: 1, bevelSize: biseau, bevelOffset: -biseau, bevelThickness: biseau * .8, steps: 1 }), coul, x, y, z, [0, 0, rz], k, k, k);
function enseigne(lignes) { // rend { geo, w, h, accroches } ; origine au centre, face vers +z
  const al = i => { const v = Math.sin(i * 91.7 + 4) * 43758.5; return v - Math.floor(v); }, K = .1, ECART = 1.5, long = m => [...m].reduce((s, c) => s + (c === ' ' ? 7 : LETTRES[c][0] + ECART), -ECART) * K, w = Math.max(...lignes.map(long)) + 1.9, lh = 2.05, h = lignes.length * lh + .75;
  const geo = F(g => {
    const n = lignes.length * 2 + 1, e = h / n, bruns = ['#5e3b25', '#6d462b', '#553421', '#65402a', '#4d3020'];
    for (let i = 0; i < n; i++) { const y0 = -h / 2 + i * e + .025, y1 = y0 + e - .05, g0 = -w / 2 - al(i) * .3, d0 = w / 2 + al(i + 9) * .3, m = (y0 + y1) / 2, casse = i === 0; // bouts éclatés ; la planche du bas a perdu son coin
      const P = [[g0 + .12, y0], [-w * .2, y0 + .02], [w * .12, y0 - .02], ...(casse ? [[d0 - 1.25, y0], [d0 - 1.05, y0 + e * .4], [d0 - .72, y0 + e * .3], [d0 - .5, y0 + e * .68], [d0 - .2, y0 + e * .6]] : [[d0 - .1, y0], [d0, m - e * .2], [d0 - .2, m]]), [d0 + .04, y1 - .08], [d0 - .1, y1], [w * .22, y1 - .015], [w * .2, y1 - .09], [w * .17, y1], [-w * .28, y1 - .02], [g0 + .08, y1], [g0 - .03, m + e * .2], [g0 + .17, m], [g0, m - e * .25]];
      taille(g, bruns[i % 5], P, 1, 0, 0, -.18 + al(i + 3) * .05, .26, .045, (al(i + 5) - .5) * .012); }
    for (const s of [-1, 1]) { const x = s * (w / 2 - .42); g.b('#3c4048', x, -h / 2 - .1, .16, .3, h + .2, .07); for (const y of [-h / 2 + .12, 0, h / 2 - .12]) g.pose(new THREE.ConeGeometry(.11, .1, 6), 'ferC', x, y, .27, [Math.PI / 2, 0, 0]); g.pose(new THREE.TorusGeometry(.17, .05, 4, 8), 'fer', x, h / 2 + .24, .1); } // ferrures, clous, anneaux
    lignes.forEach((m, l) => { let x = -long(m) / 2; const y = h / 2 - .375 - (l + 1) * lh + .28; [...m].forEach((c, i) => { if (c === ' ') { x += 7 * K; return; } const [av, ...traits] = LETTRES[c], fin = l === lignes.length - 1 && i === m.length - 1, r = fin ? -.13 : (al(i * 3 + l) - .5) * .03, dy = fin ? -.09 : (al(i * 5 + l) - .5) * .05; // la dernière lettre ne tient plus que par un clou
      traits.forEach((t, j) => { taille(g, '#33190f', t.map(([a, b]) => [a + (a < av / 2 ? -.45 : .45), b + (b < 7 ? -.45 : .45)]), K, x, y + dy, .13 + j * .002, .4, .2, r); taille(g, j % 2 ? '#ffc04a' : '#ffd062', t, K, x, y + dy, .17 + j * .006, 1.3, .62, r); }); x += (av + ECART) * K; }); });
    const entaille = (x, y, L, a) => { taille(g, '#d9a468', [[-L * 1.25, 0], [0, .1], [L * 1.25, 0], [0, -.1]], 1, x, y, .15, .01, .01, a); taille(g, '#1d0e09', [[-L * 1.05, 0], [0, .042], [L * 1.05, 0], [0, -.042]], 1, x, y, .168, .01, .004, a); };
    for (const [x, y, L, a] of [[-.47, .36, .42, 1.1], [-.45, .3, .3, .8], [.44, -.36, .45, -.7], [.465, -.3, .34, -.95], [-.2, -.43, .4, .25], [.12, .44, .36, -.2], [-.36, -.42, .28, 2.5], [.3, .43, .3, .5]]) entaille(x * w, y * h, L, a); // coups de couteau
    const mousse = (x, y, k, z = .1) => { for (let i = 0; i < 6; i++) g.s(['#5d7d33', '#7c9a3f', '#486628'][i % 3], x + (al(i + x * 7) - .5) * k * 1.8, y + (al(i + x * 3) - .5) * k * .5, z + al(i + 2) * .14, k * (.3 + al(i + 11) * .24), 1.3, .7, .8); };
    mousse(-w * .41, h / 2, .55); mousse(-w * .33, h / 2 + .02, .4); mousse(w * .31, h / 2, .5); mousse(w * .1, h / 2, .28); mousse(-w / 2 + .05, -h * .3, .5); mousse(-w * .44, -h / 2 + .06, .55); mousse(w * .47, h * .16, .34); mousse(w * .2, -h / 2, .3);
    for (const [x, L] of [[-.43, .5], [-.4, .3], [-.37, .42], [.29, .34], [.33, .5]]) g.pose(new THREE.ConeGeometry(.055, L, 4), '#58762f', x * w, h / 2 - L / 2, .24, [Math.PI, 0, 0]); // brins qui pendent
    const deux = lignes.length > 1; g.dans(deux ? w * .4 : -.12, deux ? 1.75 : 1.3, 1, 1.9, 0, q => q.t('ferC', 0, .1, 0, .16, .62, .05, .02, .02).b('or', 0, .06, 0, .3, .06, .09).c('#5a2a1c', 0, -.2, 0, .045, .05, .26, 6).s('rouge', 0, -.24, 0, .07), 3.82, .22); // une dague restée plantée
  });
  return { geo, w, h, accroches: [-1, 1].map(s => [s * (w / 2 - .42), h / 2 + .38]) };
}
const CHAINE = F(g => { for (let i = 0; i < 34; i++) g.pose(new THREE.TorusGeometry(.13, .042, 4, 8), i % 2 ? '#59606b' : '#737c88', 0, .1 + i * .27, 0, [0, i % 2 ? Math.PI / 2 : 0, 0], 1, 1.45, 1); }); // de bas en haut
return { F, enseigne, CHAINE, CAMPS, geoPiece, O: Object.fromEntries(Object.entries(O).map(([k, f]) => [k, F(f)])), GLACE, T, V, SORCIER, BRIGAND, DAGUE, FOND, BORD, CENTRE, RAYON };
})();
