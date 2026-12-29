// Figurines en facettes : chaque modèle est fondu en une seule géométrie colorée par sommet. Une case = 1, bas des pièces à y = 0.
// Une fonction de modèle reçoit une Forme `g` ; `g.dans(x, y, z, k, ry, f)` pose un modèle dans un autre (portrait des rois).
const Modeles = (() => {
const C = { bois: '#8A5A36', boisC: '#B27C4B', boisO: '#5C3A24', or: '#F0BC42', bronze: '#C98B3C', fer: '#6C7480', ferC: '#A9B3BF', rouge: '#B8372F', rougeO: '#8A2622', noir: '#2A2430', blanc: '#F7F1E6', creme: '#EAD9B8',
  pierre: '#A9A6A0', pierreO: '#7F7D7C', pus: '#A8C64A', pusO: '#6E8F2E', violet: '#7D5BA6', feu: '#FF8A2B', flamme: '#FFD98A', cire: '#F3E3BF', cireO: '#DCC292', paille: '#E0BE68', glace: '#BFE6F2', glaceO: '#8CC8DD', papier: '#FBF3DC', peau: '#E9B58C',
  clair: '#E9D3A4', sombre: '#A8623C', vert: '#4F8A4C', cuivre: '#4FA892', brique: '#B9654A' };
const CAMPS = [{ a: '#FFF8E8', b: '#E6D5B2', d: '#B8372F', e: '#F0BC42' }, { a: '#3E3634', b: '#27211F', d: '#D9962E', e: '#F0BC42' }];
const col = new THREE.Color(), m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), eu = new THREE.Euler();
class Forme {
  constructor() { this.p = []; this.teintes = []; this.rep = []; }
  tri(coul, n) { const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(Array.from({ length: n * 9 }, (_, i) => i % 7), 3)); return this.pose(q, coul, 0, 0, 0); } // n triangles à placer plus tard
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
function coiffeRoi(g, k, v) { // ce qui dit quel roi c'est
  if (v === 0) { g.c('paille', 0, 1.05, 0, .37, .34, .045, 9).c('paille', 0, 1.08, 0, .2, .13, .2, 8).c('rouge', 0, 1.08, 0, .21, .2, .055, 8).c('vert', .17, 1.12, .08, .01, .04, .2, 4, [0, 0, -.5]); return; }
  if (v === 3) { for (const s of [-1, 1]) g.c(s > 0 ? 'violet' : k.d, s * .19, 1.03, 0, .15, .02, .42, 6, [0, 0, -s * .95]).s('or', s * .43, 1.27, 0, .07); g.c(k.d, 0, 1.06, 0, .16, .02, .42, 6).s('or', 0, 1.5, 0, .075); return; }
  const c = v === 2 ? 'glace' : v === 1 ? 'pusO' : k.e; g.c(c, 0, 1.05, 0, .19, .24, .11, 8).s(k.d, 0, 1.15, 0, .17, 1, .75, 1); cercle(v === 2 ? 7 : 4, .21, (x, z, a) => g.t(c, x, 1.14, z, .13, v === 2 ? .3 : .17, .05, .03, .03, [0, a, 0]), v === 2 ? 0 : Math.PI / 4);
  if (v === 1) { for (const [x, y, z, r] of [[.14, .98, .1, .06], [-.13, .9, .13, .05], [.24, .55, .17, .07], [-.24, .38, .2, .06], [.1, .3, .26, .05], [-.2, 1.2, .1, .06]]) g.s('pus', x, y, z, r); }
  if (v !== 2) g.b(c, 0, 1.24, 0, .075, .34, .075).b(c, 0, 1.38, 0, .25, .075, .075);
}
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
    coiffeRoi(g, k, v); },
};
// c : couleur (0 blancs, 1 noirs). v : costume du roi adverse, absent pour le roi du joueur
let TAILLE = null; const piece = (t, c, v) => g => (TAILLE || PIECES)[t](g, CAMPS[c], v, { socle, cercle, coiffeRoi });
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
  epou: g => { g.l('bois', [-.44, .47, 0], [.44, .47, 0], .035, .035, 6); for (const s of [-1, 1]) { g.l('#b5452f', [s * .1, .48, 0], [s * .33, .46, 0], .085, .1, 7).b('#e6b84a', s * .22, .5, .08, .09, .09, .03, [0, 0, .3]); for (let i = -1; i < 2; i++) g.l('paille', [s * .32, .46, i * .03], [s * .47, .4 + i * .05, i * .07], .022, .008, 4); } g.c('paille', 0, .74, 0, .33, .3, .04, 9).c('paille', 0, .77, 0, .19, .05, .26, 7, [.12, 0, -.1]).c('#b5452f', 0, .775, 0, .2, .18, .05, 8); }, // le pion épouvantail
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

// --- Les personnages, de l'autre côté de la table : bord de table en z = 0, plateau en y = 0, tournés vers +z. Même format pour tous :
// { robe, cou (facultatif : autour du cou, ne bouge pas avec la tête), capuche (la tête), yeux, mains, doigt, poings, manche, arme (ce qu'il lance), magie, rire }. La tête est réduite à `KT` (game.js) et posée haut : des épaules étroites et un long cou, sinon ils font trapus
const VIOLET = '#4d2f86', VIOLETO = '#3c2370', FILET = '#d9a336', OMBRE = '#07050d';
const anneau = (y, rx, rz, z = 0, plis = 0, n = 26, d = 0) => Array.from({ length: n }, (_, i) => { const a = i / n * 6.2832, k = 1 + (i % 2 ? -plis : plis); return [Math.sin(a) * rx * k, y + d * Math.cos(a), z + Math.cos(a) * rz * k]; });
const losange = (g, c, x, y, z, k, rx = 0) => g.b(c, x, y, z, .16 * k, .16 * k, .05, [rx, 0, Math.PI / 4]);
// Un bourrelet d'étoffe enroulé en anneau autour du cou
const boudin = (g, c, y, z, rx, rz, R, pente = 0, ph = 0) => g.loft(c, Array.from({ length: 19 }, (_, k) => { const a = k / 18 * 6.2832, r = R * (1 + .13 * Math.sin(a * 5 + ph)), u = Math.sin(a), v = Math.cos(a), h = y + v * pente + .05 * Math.sin(a * 3 + ph); return Array.from({ length: 7 }, (_, i) => { const b = i / 7 * 6.2832; return [u * (rx + Math.cos(b) * r), h + Math.sin(b) * r * .85, z + v * (rz + Math.cos(b) * r)]; }); }));
// Un bras : il naît dans le buste (`p[0]`, qui ne bouge jamais), passe par l'épaule, le coude, le bord de la manche. Aucune pièce rapportée à l'épaule : c'est l'étoffe elle-même qui tourne
const manche = (r, c, o, bord = [1.91, .4, 1.12], coude = [2.05, .76, -.42]) => ({ c, r, n: 12, p: [[.5, 1.4, -.64], [1.12, 1.27, -.64], [1.62, 1.05, -.56], coude, ...[.34, .58, .78, .92].map(k => coude.map((v, i) => v + (bord[i] - v) * k)), bord, [1.93, .42, 1.02], [2.05, .46, .5]], ...o });
// Un buste penché vers la table : le haut s'avance sous la tête, sinon elle flotte devant le corps vue de profil. [hauteur, demi-largeur, demi-épaisseur, avancée]
const BUSTE = [[1.92, .36, .34, -.36], [1.76, .74, .54, -.42], [1.5, 1.12, .7, -.54], [1.1, 1.28, .82, -.7], [.5, 1.32, .88, -.85], [-1, 1.42, 1, -1], [-6, 2, 1.4, -1.2]], buste = (plis, k = 1) => BUSTE.map(([y, x, z, a]) => anneau(y, x * k, z * k, a, plis));
const robe = g => { // violet uni : les bandes alternées faisaient pyjama
  g.loft(VIOLET, buste(.04));
  g.loft(k => k === 2 ? FILET : k === 3 ? VIOLETO : VIOLET, [anneau(1.9, .5, .44, -.38, .02), anneau(1.62, 1.02, .7, -.48, .04), anneau(1.04, 1.44, .96, -.68, .06), anneau(.92, 1.48, .99, -.7, .06), anneau(.94, 1.3, .84, -.7, .06)]); // pèlerine bordée d'or
  for (const s of [-1, 1]) g.t('#6b2138', s * .32, -2.6, .16, .4, 3.7, .12, .26, .1, [-.04, 0, 0]).b(FILET, s * .16, -2.6, .23, .05, 3.6, .06, [-.04, 0, 0]).b(FILET, s * .5, -2.6, .23, .05, 3.55, .06, [-.04, 0, 0]); // étole : les bijoux restent au centre, un bras ne peut pas les traverser
};
const capucheDe = (T, perle, visage) => g => { // tunnel d'étoffe : le visage n'est qu'une ombre, avec deux lueurs (YEUX, matière lumineuse)
  const N = 16, arche = (z, w, h, y, pointe = 0) => Array.from({ length: N }, (_, i) => { const a = i / N * 6.2832, c = Math.cos(a), s = Math.sin(a); return [s * w * (c < 0 ? 1 + c * .12 : 1 - c * c * .1), y + c * h + (c > .85 ? pointe : 0), z + (c > 0 ? c * .28 : c * .1) * (z > .3 ? 1 : 0)]; });
  g.loft(k => [T[0], T[1], T[2], T[1], T[2], T[1], T[3], T[3], OMBRE, OMBRE, OMBRE][k], [arche(-1.5, .1, .1, .75), arche(-1.32, .5, .55, .5, .08), arche(-.95, .95, 1.02, .22, .12), arche(-.4, 1.2, 1.3, .08, .16), arche(.2, 1.27, 1.42, .02, .2), arche(.7, 1.2, 1.4, 0, .22), arche(1, 1.1, 1.32, -.02, .22), arche(1.1, 1.07, 1.28, -.02, .22), arche(1.08, .94, 1.14, -.03, .18), arche(.5, .86, 1, 0), arche(-.1, .5, .6, 0), arche(-.2, .01, .01, 0)]);
  g.tube(k => T[k % 2], [[0, .75, -1.35], [0, .85, -1.75], [.1, .55, -2.15], [.18, .05, -2.3]], [.34, .27, .17, .02], 8); g.s(FILET, .18, 0, -2.3, .1);
  // Plis, broderies du bord, et la barbe qui dépasse de l'ombre
  for (const s of [-1, 1]) { g.l(T[0], [s * .5, 1.24, .55], [s * .95, .75, -.45], .05, .02, 4).l(T[0], [s * 1.2, .1, .6], [s * 1.12, -.35, -.5], .05, .02, 4); for (let i = 0; i < 4; i++) { const a = .55 + i * .5; if (perle) g.s(perle, s * Math.sin(a) * 1.09, Math.cos(a) * 1.31 - .02, 1.1 + Math.max(0, Math.cos(a)) * .28, .05); } }
  visage(g);
};
const barbe = g => { // des mèches épaisses qui se chevauchent, une moustache, un nez et des sourcils : une seule masse plate ne se lisait pas comme une barbe
  const M = ['#d6d2dd', '#bdb8c6', '#efecf3', '#a8a3b3'];
  g.tube(k => k < 1 ? M[3] : M[1], [[0, -.42, .62], [0, -.82, 1], [0, -1.25, 1.36], [.05, -1.72, 1.46], [-.04, -2.2, 1.42], [.08, -2.66, 1.32]], [.3, .42, .47, .4, .26, .02], 8);
  for (const s of [-1, 1]) {
    g.tube(k => k < 1 ? M[3] : M[0], [[s * .3, -.4, .62], [s * .46, -.82, 1.02], [s * .46, -1.28, 1.4], [s * .36, -1.76, 1.56], [s * .28, -2.12, 1.52], [s * .44, -2.36, 1.62]], [.2, .3, .31, .24, .14, .015], 7);
    g.tube(k => k < 1 ? M[3] : M[1], [[s * .56, -.12, .5], [s * .68, -.55, .86], [s * .72, -1.02, 1.2], [s * .66, -1.42, 1.34], [s * .8, -1.76, 1.4]], [.13, .23, .24, .17, .015], 7);
    g.tube(M[2], [[s * .02, -.3, 1.06], [s * .24, -.36, 1.24], [s * .52, -.6, 1.38], [s * .7, -.94, 1.5], [s * .9, -.96, 1.56]], [.1, .17, .17, .1, .015], 6); // moustache
    g.tube(M[2], [[s * .12, .2, .72], [s * .36, .32, .74], [s * .64, .2, .6]], [.05, .085, .015], 5);
  }
  g.tube(M[2], [[-.1, -.95, 1.42], [-.12, -1.4, 1.76], [-.06, -1.85, 1.8], [.1, -2.18, 1.74]], [.1, .2, .15, .015], 6).s('#a98a78', 0, -.12, .98, .17, .8, 1.35, 1).c(FILET, .02, -2.1, 1.43, .29, .31, .13, 8);
};
const main = (s, CHAIR = '#b9a58f', CHAIRO = '#9c8873', gant = '', pointe = 0, { bagues = !gant, ongle = '#ded2bd' } = {}) => g => { // main droite si s = 1 : paume, quatre doigts (index, majeur, annulaire, auriculaire) en trois phalanges de plus en plus courtes (45, 31 et 24 %), pouce, bagues. Poignet en (0, 0, 0)
  const plat = pointe < 0; // paume plate : sans cela, son renflement touche avant le reste
  g.tube(gant || CHAIR, [[0, .055, -.46], [0, .05, -.1], [0, plat ? .11 : .02, .25], [0, plat ? .02 : -.03, .55]], [.24, .22, plat ? .23 : .3, .12], 8).t(gant || CHAIR, 0, -.12, .42, .56, .24, .66, .46, .56); for (let i = 0; i < 4; i++) { const x = (-.21 + i * .14) * s, l = [.77, .89, .83, .67][i], e = (i - 1.5) * .05 * s; const p = pointe < 0 ? [[x, .02, .68], [x + e, .01, .68 + l * .45], [x + e * 1.8, .02, .68 + l * .76], [x + e * 2.2, .05, .68 + l]] : pointe > 1 || (pointe && i) ? [[x, .06, .68], [x, .13, .98], [x, -.1, 1.02], [x, -.2, .78]] : pointe ? [[x, .06, .68], [x, .08, 1.13], [x, .07, 1.44], [x, .05, 1.68]] : [[x, .06, .68], [x + e, .17, .68 + l * .45], [x + e * 1.8, .09, .68 + l * .76], [x + e * 2.2, -.07, .68 + l]]; for (let j = 0; j < 3; j++) g.l(j % 2 ? CHAIRO : CHAIR, p[j], p[j + 1], .085 - j * .012, .078 - j * .014, 6).s(CHAIR, ...p[j + 1], .075 - j * .012); g.s(CHAIR, x, .1, .68, .1, 1, .8, 1).b(ongle, p[3][0], p[3][1] + .015, p[3][2], .08, .03, .09, [.5, 0, 0]); if (bagues && (i === 1 || (i === 2 && s > 0))) g.l(FILET, [x + e * .4, .12, .8], [x + e * .6, .14, .87], .115, .115, 8).s(i === 1 ? '#ff5a4a' : '#5fd0c0', x + e * .5, .27, .84, .075); }
  const P = pointe === 3 ? [[.44, .02, .5], [.36, -.02, .8]] : pointe === 2.5 ? [[.54, .02, .42], [.84, .02, .56]] : [[.48, .08, .5], [.5, -.02, .82]], [p1, p2] = P.map(([x, y, z]) => [-s * x, y, z]); // pouce : 3 armé contre l'index, 2.5 détendu
  g.l(CHAIR, [-s * .22, .02, .22], p1, .11, .1, 6).l(CHAIRO, p1, p2, .095, .075, 6);
  if (gant) { g.t(gant, 0, -.14, .36, .6, .3, .74, .5, .6).tube(gant, [[0, .055, -.47], [0, .05, -.1], [0, plat ? .13 : .03, .26], [0, plat ? .06 : -.02, .46]], [.29, .27, plat ? .27 : .34, .2], 8); for (let i = 0; i < 4; i++) g.b('ferC', (-.21 + i * .14) * s, .14, .62, .09, .07, .09); }
};
const jeuMains = (a, b, gant, o) => ({ mains: [-1, 1].map(s => F(main(s, a, b, gant, 0, o))), doigt: F(main(1, a, b, gant, 1, o)), poings: [-1, 1].map(s => F(main(s, a, b, gant, 2, o))), plates: [-1, 1].map(s => F(main(s, a, b, gant, -1, o))), pile: () => [0, 3, 2.5].map(q => F(main(1, a, b, gant, q, o))) }); // plates : doigts tendus, pour applaudir
const SORCIER = { robe: F(robe), capuche: F(capucheDe([VIOLET, VIOLET, VIOLET, FILET], '#5fd0c0', barbe)), yeux: F(g => { for (const s of [-1, 1]) g.s('#8ff5e2', s * .3, .06, .62, .085, 1.5, .55, .5); }), ...jeuMains(), magie: true, rire: 'rireS', menton: .32,
  manche: manche([.3, .42, .46, .47, .46, .45, .45, .45, .47, .4, .15], [VIOLET, VIOLET, VIOLET, VIOLET, VIOLET, VIOLET, VIOLET, FILET, VIOLETO, OMBRE], { poignet: '#6b2138', dessous: ['#54182b', '#3d1020'], large: 1.3 }) };

// --- Le brigand : même capuche profonde, mais cuir usé, foulard rouge enroulé autour du cou, couteaux en bandoulière et gants cloutés
const LIN = '#3f4a2c', LINC = '#55613a', LINO = '#28301d', CUIR = '#6b4427', CUIRO = '#472c19', SANG = '#a8332a', SANGO = '#7c221d';
const DAGUE = F(g => g.t('ferC', 0, .1, 0, .16, .62, .05, .02, .02).b('or', 0, .06, 0, .3, .06, .09).c('#5a2a1c', 0, -.2, 0, .045, .05, .26, 6).s('rouge', 0, -.24, 0, .07));
const veste = g => {
  g.loft(k => [CUIRO, CUIR, CUIR, CUIR, CUIRO, CUIRO][k], buste(.02));
  const dents = anneau(.6, 1.52, 1, -.8, .04).map(([x, y, z], i) => [x, y + (z > -.1 ? .8 : 0) - (i % 2 ? .3 + (i * 7 % 5) * .1 : 0), z]); g.loft(LIN, [anneau(1.96, .44, .4, -.36, .02), anneau(1.72, .84, .6, -.45, .03), anneau(1.36, 1.28, .84, -.62, .05).map(([x, y, z]) => [x, y + (z > -.1 ? .22 : 0), z]), dents]); // cape déchirée
  for (const s of [-1, 1]) g.dans(0, .7, .13, 1, 0, h => { h.b(s > 0 ? '#8a5a30' : CUIRO, 0, -1.5, s * .03, .28, 2.45, .1); if (s > 0) for (let i = 0; i < 3; i++) h.dans(0, -.75 + i * .48, .12, 1, 0, k => k.t('ferC', 0, -.02, 0, .04, .3, .04, .12, .05, [0, 0, Math.PI / 2]).b('noir', .18, .08, 0, .22, .1, .1).s('or', .32, .13, 0, .06)); }, .02, s * .62);
  g.c('or', 0, .5, .24, .22, .22, .08, 8, [Math.PI / 2, 0, 0]).c(CUIRO, 0, .5, .27, .13, .13, .08, 8, [Math.PI / 2, 0, 0]);
  g.dans(-2.9, 0, 1.6, 1.05, .5, h => { h.t('ferC', 0, -.1, 0, .05, .95, .02, .24, .06).b('or', 0, .85, 0, .56, .1, .16).c('#5a2a1c', 0, .95, 0, .07, .08, .42, 7).s('rouge', 0, 1.44, 0, .12); for (let i = 0; i < 3; i++) h.c('or', 0, 1.02 + i * .12, 0, .088, .088, .03, 7); }, -.16, .2); // sa dague, plantée dans la table
};
const masque = g => { // le masque reste dans l'ombre de la capuche. Vu d'en haut, un bord droit fait un sourire : il monte en pointe sur le nez et tombe sur les joues
  const nez = (y, rx, rz, z, h) => anneau(y, rx, rz, z, .03, 16).map(([a, b, c]) => [a, b + (c > z ? h * (.45 - Math.min(1, Math.abs(a) / .7)) : -h * .55), c]);
  g.loft(k => [OMBRE, SANG, SANG, SANG, SANGO][k], [anneau(-.3, .1, .1, .3, 0, 16), nez(-.2, .86, .3, .5, .62), nez(-.4, .86, .42, .5, .45), nez(-.72, .76, .44, .56, .2), anneau(-.98, .6, .3, .74, .05, 16), anneau(-1.2, .42, .2, .8, .03, 16)]);
  g.l(LINC, [1.12, .5, .1], [1.62, 1.75, -.75], .03, .02, 5).loft(k => k ? '#c9452f' : '#e08a3a', [[[1.2, .8, 0], [1.24, .82, .02], [1.2, .84, 0]], [[1.2, 1.4, -.25], [1.6, 1.25, -.45], [1.38, 1.3, -.6]], [[1.62, 1.85, -.8], [1.64, 1.85, -.82], [1.62, 1.85, -.84]]]);
};
const echarpe = g => { // une seule étoffe : un tour de cou, qui retombe et rentre dans la veste, et un bout libre
  g.loft(k => k < 2 ? SANG : SANGO, [anneau(1.66, .92, .9, -.12, .03, 18), anneau(1.36, 1, .86, -.2, .05, 18, .02), anneau(1.02, .86, .66, -.4, .04, 18), anneau(.98, .5, .3, -.5, 0, 18)]);
  boudin(g, SANG, 1.62, -.1, .84, .88, .25, -.1, 3);
  g.s(SANG, .66, 1.42, .62, .19, 1.1, .95, 1).t(SANGO, .74, .62, .6, .3, .82, .09, .2, .08, [-.1, .55, .1]); for (let i = 0; i < 4; i++) g.b(SANG, .66 + i * .075, .47, .66 - i * .045, .04, .17, .05, [0, .55, .1]);
};
const BRIGAND = { robe: F(veste), cou: F(echarpe), capuche: F(capucheDe([LIN, LIN, LIN, '#8a5a30'], '', masque)), yeux: F(g => { for (const s of [-1, 1]) g.pose(new THREE.IcosahedronGeometry(.09, 0), '#ffb13d', s * .3, .14, .6, [0, 0, s * .32], 1.9, .5, .5); }), ...jeuMains('#c98f68', '#a87250', CUIRO), arme: DAGUE, gants: true, rire: 'rireB', menton: .36,
  manche: manche([.3, .4, .44, .46, .48, .53, .52, .51, .48, .39, .15], [LIN, LIN, LIN, LIN, LIN, 'creme', CUIR, CUIRO, OMBRE, OMBRE], { ecailles: [CUIR, '#7d5232', CUIR], poignet: CUIRO, dessous: [CUIRO, '#33200f'] }, [1.9, .4, 1.1]) };

// --- Le fermier : chapeau de paille repoussé en arrière, gros nez, moustache rousse, un brin de paille aux dents, salopette rapiécée
const JEAN = '#41608a', JEANO = '#2f4869', CHEMISE = '#d9b777', CHEMISEO = '#b9955a', HALE = '#d79a6c', HALEO = '#b97b50', ROUX = '#a5562a', ROUXC = '#c06f38';
// Son corps : épaules tombantes, poitrine plus étroite, puis un bon ventre qui repose au bord de la table. `ligne(y)` = [demi-largeur, demi-épaisseur, avancée] à cette hauteur
const VENTRE = [[1.92, .36, .34, -.36], [1.76, .72, .5, -.42], [1.5, 1.08, .64, -.54], [1.15, 1.06, .7, -.62], [.8, 1.18, .9, -.66], [.46, 1.36, 1.06, -.7], [.18, 1.36, .94, -.72], [-.05, 1.26, .74, -.76], [-1.4, 1.3, .9, -1], [-6, 1.8, 1.3, -1.2]];
const ligne = y => { let k = 0; while (k < VENTRE.length - 2 && y < VENTRE[k + 1][0]) k++; const a = VENTRE[k], b = VENTRE[k + 1], f = Math.max(0, Math.min(1, (a[0] - y) / (a[0] - b[0]))); return [1, 2, 3].map(i => a[i] + (b[i] - a[i]) * f); };
const ventre = (x, y, d = 0) => { const [rx, rz, z] = ligne(y); return z + rz * Math.sqrt(Math.max(0, 1 - (x / rx) ** 2)) + d; }; // le devant du corps
const salopette = g => {
  g.loft(CHEMISE, VENTRE.slice(0, 7).map(([y, x, z, a], k) => anneau(y, x, z, a, k ? .025 : 0)));
  const tour = (y, k) => Array.from({ length: 26 }, (_, i) => { const a = i / 26 * 6.2832, s = Math.sin(a), h = y(s), [rx, rz, z] = ligne(h); return [s * (rx + k), h, z + Math.cos(a) * (rz + k)]; }), ourlet = s => .98 - .62 * s * s; // la salopette : haute devant et derrière, échancrée sous les bras
  g.loft(k => k ? JEAN : JEANO, [tour(ourlet, .045), tour(s => ourlet(s) - .09, .06), tour(s => .5 - .24 * s * s, .06), tour(() => .16, .06), tour(() => -.05, .02), tour(() => -1.4, .02), tour(() => -6, .02)]);
  const pan = (c, x0, x1, y0, y1, d, n = 4, x = 0) => g.loft(c, Array.from({ length: n + 1 }, (_, k) => { const f = k / n, y = y0 + (y1 - y0) * f, l = x0 + (x1 - x0) * f, P = [-1, -.5, 0, .5, 1].map(u => [x + u * l, y]); return [...P.map(([a, b]) => [a, b, ventre(a, b, d)]), ...P.reverse().map(([a, b]) => [a, b, ventre(a, b, d - .08)])]; })); // un pan d'étoffe plaqué sur le corps
  pan(JEAN, .7, .54, .8, 1.5, .09); pan(JEANO, .55, .55, 1.44, 1.52, .11, 1); pan(JEANO, .3, .33, .84, 1.22, .13, 2); pan('#5b7ea8', .34, .34, 1.16, 1.23, .15, 1);
  for (const s of [-1, 1]) { g.tube(JEAN, [[s * .44, 1.44, ventre(.44, 1.44, .08)], [s * .46, 1.6, ventre(.46, 1.6, .07)], [s * .48, 1.78, -.2], [s * .48, 1.82, -.46], [s * .46, 1.7, -.84], [s * .41, 1.44, -1.16], [s * .34, 1.1, -1.34], [s * .28, .8, -1.56]], [.09, .1, .1, .1, .1, .1, .1, .09], 6).c('or', s * .44, 1.42, ventre(.44, 1.42, .13), .085, .085, .05, 8, [Math.PI / 2, 0, 0]); // bretelles
    g.s('or', s * 1.4, .42, -.62, .07, .6, 1, 1); } // bouton de côté
  pan('#b8483a', .24, .22, .3, .68, .13, 2, .66); pan('creme', .2, .22, .24, .56, .12, 2, -.7);
  for (const [x, y] of [[.44, .5], [.66, .7], [.88, .5], [.66, .28]]) g.b('creme', x, y - .06, ventre(x, y, .14), .04, .13, .05, [0, .35, x]);
  g.dans(2.85, 0, -1.5, 1, -.15, h => { h.l('boisC', [0, -3, 0], [0, 2.75, 0], .1, .09, 6).b('fer', 0, 2.68, 0, 1.02, .13, .13).c('fer', 0, 2.5, 0, .14, .14, .26, 7); for (let i = -1; i <= 1; i++) h.t('ferC', i * .44, 2.78, 0, .11, 1.05, .1, .03, .03); }, .02, -.09); // sa fourche
  g.dans(-2.9, 0, 1.45, 1, .5, h => { for (let i = 0; i < 3; i++) h.dans([-.35, .4, .05][i], .14, [0, .1, .42][i], 1, [.3, 1.9, -.7][i], k => { k.pose(new THREE.ConeGeometry(.19, .95, 7), '#e2762b', 0, .05, 0, [Math.PI / 2, 0, 0]); for (let j = -1; j <= 1; j++) k.l('#5b8a3a', [0, .05, -.45], [j * .14, .16, -.88], .045, .02, 4); }); }); // des carottes sur la table
};
const couFermier = g => { // le cou sort du col de chemise et monte dans la tête, en biais
  g.tube(HALEO, [[0, 2.5, .02], [0, 2.15, -.08], [0, 1.82, -.26], [0, 1.6, -.42]], [.4, .4, .42, .46], 10);
  for (const s of [-1, 1]) g.loft(CHEMISEO, [[[s * .06, 1.72, .2], [s * .12, 1.98, .12], [s * .1, 1.72, .15]], [[s * .5, 1.62, .1], [s * .46, 2.02, -.1], [s * .44, 1.7, -.06]], [[s * .66, 1.72, -.4], [s * .52, 2.06, -.42], [s * .54, 1.74, -.42]], [[s * .4, 1.76, -.86], [s * .3, 2.08, -.78], [s * .32, 1.76, -.76]], [[0, 1.76, -.96], [0, 2.08, -.86], [0, 1.76, -.84]]]); // col rabattu
};
const teteFermier = g => {
  g.s(HALE, 0, -.08, .1, .86, .98, 1.12, .96, 1).s(HALE, 0, -.72, .36, .56, 1.1, .78, .95, 1).s('#a8785a', 0, -.86, .42, .5, 1.12, .62, .95, 1); // crâne, mâchoire, barbe de trois jours
  for (const s of [-1, 1]) { g.s(HALEO, s * .88, -.12, .1, .24, .55, 1.15, .85, 1).s('#7a4a30', s * .34, .12, .84, .2, 1.15, .75, .45, 1).tube(ROUX, [[s * .12, .3, .98], [s * .36, .42, .96], [s * .66, .26, .74]], [.075, .115, .03], 6).s('#e08a62', s * .52, -.24, .74, .2, 1, .8, .7, 1);
    g.tube(k => k % 2 ? ROUX : ROUXC, [[s * .02, -.38, 1.12], [s * .28, -.46, 1.14], [s * .58, -.6, 1], [s * .84, -.5, .86]], [.14, .22, .17, .02], 7).tube(ROUX, [[s * .78, .42, .3], [s * .9, .1, .3], [s * .84, -.3, .32]], [.16, .15, .02], 6); }
  g.s('#e0835c', 0, -.12, 1.1, .29, .92, .95, 1.05, 1).b('#4a2418', 0, -.76, .9, .46, .07, .1).l('paille', [.16, -.72, .95], [.78, -.86, 1.62], .035, .03, 5).s('#f0cf74', .84, -.86, 1.68, .1, .7, .7, 1.5);
  g.dans(0, .52, -.1, 1, 0, h => { // chapeau : le bord se relève devant, sinon il cache le visage vu d'en haut
    const bord = (y, r, p) => Array.from({ length: 20 }, (_, i) => { const a = i / 20 * 6.2832; return [Math.sin(a) * r, y + p * (Math.abs(Math.sin(a)) * .22 + Math.sin(a * 5) * .04), Math.cos(a) * r * .96]; });
    h.loft(k => ['#a8823c', '#d9b25a', '#e8c670', '#b8372f', '#e0bb62', '#eccd7c', '#d9b25a'][k], [bord(-.06, .86, 0), bord(0, 1.72, 1), bord(.07, 1.7, 1), bord(.1, .92, 0), bord(.36, .86, 0), bord(.78, .74, 0), bord(1.02, .5, 0), bord(.92, .01, 0)]);
    for (const [a, r] of [[.6, 1.7], [2.2, 1.72], [3.6, 1.7], [5.2, 1.72]]) h.l('paille', [Math.sin(a) * r * .9, .22 * Math.abs(Math.sin(a)), Math.cos(a) * r * .86], [Math.sin(a + .1) * r * 1.2, .3 * Math.abs(Math.sin(a)) + .05, Math.cos(a + .1) * r * 1.14], .03, .012, 4);
    h.b('#5b7ea8', .36, .5, .72, .34, .3, .06, [-.2, .4, .2]); }, -.34);
};
const FAUCILLE = F(g => { for (let i = 0; i < 6; i++) { const p = k => [Math.sin(k * .5) * .3 - .02, .12 + (1 - Math.cos(k * .5)) * .32, 0], a = p(i), b = p(i + 1); g.pose(new THREE.BoxGeometry(.13 - i * .016, .2, .03), 'ferC', (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, 0, [0, 0, Math.atan2(a[0] - b[0], b[1] - a[1])]); } g.c('bois', 0, -.26, 0, .055, .05, .4, 6).c('fer', 0, .1, 0, .065, .065, .06, 6); });
const FERMIER = { robe: F(salopette), cou: F(couFermier), capuche: F(teteFermier), yeux: F(g => { for (const s of [-1, 1]) g.s('#ffeec2', s * .34, .11, .93, .1, 1.25, .8, .5, 1).s('#2a1810', s * .33, .1, .985, .058, 1, 1, .5, 1); }), ...jeuMains(HALE, HALEO, '', { bagues: false, poignet: CHEMISEO, ongle: '#8a5a3c' }), arme: FAUCILLE, rire: 'rireP', haut: -.08,
  manche: manche([.3, .4, .42, .41, .41, .39, .38, .39, .43, .35, .15], [CHEMISE, CHEMISE, CHEMISE, CHEMISE, CHEMISE, CHEMISE, CHEMISEO, CHEMISEO, OMBRE, OMBRE], { poignet: CHEMISEO, dessous: [CHEMISEO, '#8a6a3c'] }, [1.9, .4, 1.1]) };

// --- Le fou : masque de porcelaine au sourire trop large, bonnet à trois cornes, collerette et losanges d'arlequin
const POURPRE = '#a3203f', POURPREO = '#741530', ENCRE = '#2b1d3a', ENCREC = '#3a2850', OS = '#efe7d6', OSO = '#cfc3ad';
const arlequin = (g, A, B, l, n = 14) => { const P = l.map(([y, rx, rz, z], k) => Array.from({ length: n }, (_, i) => { const a = (i + (k % 2) / 2) / n * 6.2832; return [Math.sin(a) * rx, y, z + Math.cos(a) * rz]; })), tri = (c, ...p) => { const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(p.flat(), 3)); g.pose(q, c, 0, 0, 0); };
  for (let k = 0; k < l.length - 1; k++) for (let i = 0; i < n; i++) { const o = k % 2, a = P[k], b = P[k + 1], j = (i + 1) % n; tri(k % 2 ? B : A, a[i], a[j], b[o ? j : i]); tri(k % 2 ? A : B, b[i], b[j], a[o ? i : j]); } }; // chaque losange est à cheval sur deux rangs
const pourpoint = g => {
  arlequin(g, POURPRE, ENCRE, [[1.95, .4, .34, -.36], [1.76, .74, .54, -.42], [1.48, 1.12, .7, -.55], [1.08, 1.26, .8, -.7], [.66, 1.26, .84, -.8], [.24, 1.2, .84, -.87], [-.18, 1.2, .86, -.92], [-.62, 1.28, .9, -.96], [-1.2, 1.4, .95, -1]]);
  g.loft(ENCRE, [anneau(-1.2, 1.4, .95, -1), anneau(-6, 1.9, 1.3, -1.2, .04)]);
  for (let i = 0; i < 3; i++) g.s('or', 0, .98 - i * .4, [.13, .06, -.01][i], .11, 1, 1, .8, 1);
  g.dans(-3.3, 0, 1.35, 1, .45, h => { // sa boîte à surprise, entrouverte : quelque chose y regarde
    h.b(POURPRE, 0, 0, 0, .95, .8, .95).b('or', 0, 0, 0, 1.01, .1, 1.01).b('or', 0, .72, 0, 1.01, .1, 1.01).b(OMBRE, 0, .82, 0, .85, .1, .85).b(ENCRE, 0, .95, -.12, 1, .12, 1, [-.32, 0, 0]); for (const s of [-1, 1]) losange(h, OS, s * .24, .3, .48, 1.5); h.c('fer', .56, .4, 0, .06, .06, .22, 6, [0, 0, Math.PI / 2]).b('fer', .68, .3, .12, .07, .08, .32).s('or', .74, .34, .28, .08); });
};
const collerette = g => { // elle tombe en cloche : raide devant et derrière, plus haute sur les épaules pour les couvrir sans les couper
  const R = (y, r, p, devant = 0, z = -.3) => Array.from({ length: 28 }, (_, i) => { const a = i / 28 * 6.2832, k = 1 + (i % 2 ? -p : p), c = Math.cos(a); return [Math.sin(a) * r * k, y - devant * c * c, z + c * r * k * .92]; });
  g.tube(ENCRE, [[0, 2.7, -.1], [0, 2.2, -.2], [0, 1.6, -.4]], [.62, .52, .5], 10);
  g.loft(k => k ? POURPREO : POURPRE, [R(1.9, .5, 0), R(1.74, .98, .05, .24), R(1.6, 1.24, .09, .56), R(1.54, 1.18, .09, .56), R(1.7, .5, 0)]);
  g.loft(k => [OSO, OS, OS, OSO][k], [R(2.08, .5, 0), R(1.98, .74, .04, .1), R(1.78, 1.02, .08, .38), R(1.71, .98, .08, .38), R(1.86, .5, 0)]);
  for (let i = -2; i <= 2; i++) { const a = i * .449, c = Math.cos(a), r = 1.24 * 1.09; g.s('or', Math.sin(a) * r, 1.5 - .56 * c * c, -.3 + c * r * .92, .085, 1, 1, 1, 1); }
};
const teteFou = g => {
  // Le masque : front bombé, menton en pointe, bord d'ombre
  g.loft(k => [OMBRE, OSO, OS, OS, OS, OS, OSO][k], [[.0, .1, .1, .1], [.05, .98, .98, .1], [.02, .94, .92, .42], [-.02, .84, .8, .72], [-.05, .6, .58, .92], [-.06, .3, .28, 1.02], [-.06, .01, .01, 1.04]].reduce((l, [y, w, h, z]) => { l.push(Array.from({ length: 20 }, (_, i) => { const a = i / 20 * 6.2832, c = Math.cos(a), s = Math.sin(a), bas = c < 0 ? 1 + .42 * c * c : 1; return [s * w * (c < 0 ? 1 - .34 * c * c : 1), y + c * h * bas, z + (c < 0 ? c * c * .16 : 0)]; })); return l; }, []));
  const face = (x, y) => { const w = .9, d = Math.min(1, Math.hypot(x / w, y / (y < 0 ? 1.25 : .9))); return 1.03 - .36 * d * d * d + (y < 0 ? .2 * Math.min(1, -y / .75) * (1 - .6 * (x / w) ** 2) : 0); };
  for (const s of [-1, 1]) { // yeux noirs fendus, larme et losange peints
    g.pose(new THREE.IcosahedronGeometry(.2, 1), OMBRE, s * .36, .2, face(.36, .2) - .02, [0, s * .3, s * .42], 1.35, .8, .35).t(POURPRE, s * .38, .36, face(.38, .5) - .02, .2, .42, .06, .02, .05, [-.35, 0, 0]).t(POURPRE, s * .37, -.34, face(.37, -.15) + .01, .02, .4, .06, .18, .06, [.08, 0, 0]);
  }
  g.pose(new THREE.ConeGeometry(.14, .42, 4), OSO, 0, -.06, 1.17, [.2, Math.PI / 4, 0]);
  // Le sourire : un croissant noir qui monte jusqu'aux joues, deux rangs de dents
  const N = 12, arc = (u, d) => { const x = u * .66, y = -.62 + .5 * u * u + d * (1 - u * u * .85); return [x, y, face(x, y) + .03]; }, haut = [], bas = []; for (let i = 0; i <= N; i++) { const u = i / N * 2 - 1; haut.push(arc(u, .1)); bas.push(arc(u, -.17)); }
  const bande = (c, a, b, d) => { const av = (l, e) => l.map(([x, y, z]) => [x, y, z + e]); g.loft(c, [[...av(a, d), ...av(a, d - .04).reverse()], [...av(b, d), ...av(b, d - .04).reverse()]]); }; bande('#1a0810', haut, bas, 0); bande(POURPRE, haut.map(([x, y, z]) => [x * 1.05, y + .06, z]), haut, .015); bande(POURPRE, bas, bas.map(([x, y, z]) => [x * 1.05, y - .06, z]), .015);
  for (let i = 1; i < N; i++) { const u = (i + .0) / N * 2 - 1, h = arc(u, .1), b = arc(u, -.17), t = (h[1] - b[1]); g.pose(new THREE.ConeGeometry(.055, t * .62, 4), '#fff6dc', h[0], h[1] - t * .3, h[2] + .02, [Math.PI, 0, 0]); if (i < N - 1) { const v = arc(u + 1 / N, -.17); g.pose(new THREE.ConeGeometry(.05, t * .5, 4), '#fff6dc', v[0], v[1] + t * .24, v[2] + .02); } }
  // Bonnet : moitié pourpre, moitié encre, trois cornes qui retombent avec leurs grelots
  const bonnet = (s, c) => g.loft(c, [[.2, 1.04, .22], [.55, 1.02, .3], [.92, .84, .22], [1.22, .5, .02], [1.3, .02, -.1]].map(([y, r, z]) => Array.from({ length: 14 }, (_, i) => { const a = i / 7 * Math.PI, S = Math.sin(a); return [S * s > 0 ? S * r : 0, y + Math.cos(a) * .16 - (y < .3 && Math.cos(a) < .3 ? .55 : 0), z - .28 + Math.cos(a) * r * .86]; }))); bonnet(-1, ENCREC); bonnet(1, POURPRE);
  g.loft('or', [[.98, .62], [1.0, .74], [.93, .75], [.92, .63]].map(([r, z]) => Array.from({ length: 11 }, (_, i) => { const a = (i / 10 - .5) * 2.7; return [Math.sin(a) * r, .1 + Math.cos(a) * r * .74, z - .35 * (1 - Math.cos(a))]; })));
  const grelot = (x, y, z) => g.s('or', x, y, z, .19, 1, 1, 1, 1).b('#4a2c10', x, y - .13, z, .06, .1, .4);
  for (const [s, c] of [[-1, ENCREC], [1, POURPRE]]) { g.tube(c, [[s * .45, .72, -.1], [s * 1.02, 1.16, -.12], [s * 1.52, 1.05, -.05], [s * 1.82, .6, .08], [s * 1.86, .2, .2]], [.5, .43, .32, .19, .08], 8); grelot(s * 1.86, .06, .22); }
  g.tube(ENCRE, [[0, .95, -.35], [-.06, 1.42, -.6], [-.22, 1.5, -1.1], [-.4, 1.1, -1.5], [-.46, .7, -1.6]], [.48, .4, .3, .17, .07], 8); grelot(-.46, .55, -1.6);
};
const FOU = { robe: F(pourpoint), cou: F(collerette), capuche: F(teteFou), yeux: F(g => { for (const s of [-1, 1]) g.pose(new THREE.IcosahedronGeometry(.09, 0), '#c8ff4d', s * .35, .2, 1.03, [0, 0, s * .42], 1.5, .55, .5); }), ...jeuMains(OS, OSO, '', { bagues: false, poignet: 'or', ongle: ENCRE }), arme: DAGUE, rire: 'rireF', tic: true, haut: -.14, menton: .4,
  manche: manche([.32, .46, .47, .35, .37, .39, .42, .46, .48, .36, .15], [ENCREC, ENCREC, POURPRE, POURPRE, POURPRE, POURPRE, 'or', OS, OSO, OMBRE], { c2: [POURPRE, POURPRE, ENCREC, ENCREC, ENCREC, ENCREC, 'or', OS, OSO, OMBRE], poignet: OSO, dessous: [ENCRE, OMBRE] }, [1.9, .4, 1.1]) };

// --- Les trois héros de l'histoire (jouables à deux aussi). Le mage noir : clin d'œil à Iguin de L'Atelier des sorciers demandé par l'utilisateur, sans le recopier : masque d'os à un seul œil fendu, chapeau noir déchiré doublé de rouge, cape ouverte au haut bordé de fourrure, cou dégagé (refusés : le col rouge dressé, qui faisait chef des Yigas de Zelda, et une collerette de fourrure)
const SUIE = '#2c2536', SUIEO = '#1f1a28', SUIEC = '#40364e', SANGN = '#9c2733', SANGON = '#6d1a26', OSM = '#e9dcc3', OSMO = '#c4b293', FOUR = '#7b6557', FOURC = '#a58d78', FOURO = '#54443d', PEAU = '#55496a', PEAUO = '#3c334c';
const cou = (g, c, r = .36) => g.tube(c, [[0, 2.5, .02], [0, 2.15, -.08], [0, 1.82, -.26], [0, 1.6, -.42]], [r, r, r + .04, r + .1], 10);
// Le devant d'une tête faite d'œufs [y, z, rayon, largeur, hauteur, profondeur] : tout le visage se pose dessus, sinon nez et yeux flottent vus de profil
const devantDe = (...l) => (x, y, d = 0) => Math.max(...l.map(([Y, Z, r, a, b, c]) => Z + r * c * .955 * Math.sqrt(Math.max(0, 1 - (x / r / a) ** 2 - ((y - Y) / r / b) ** 2)))) + d;
const trait = (g, c, D, pts, rs, d = 0, n = 6) => g.tube(c, pts.map(([x, y]) => [x, y, D(x, y, d)]), rs, n);
const sourire = (g, c, D, w, y, pli, k = .04) => trait(g, c, D, [[-w, y + pli], [-w * .5, y + pli * .2], [0, y], [w * .5, y + pli * .2], [w, y + pli]], [.012, k, k * 1.25, k, .012], .01);
const oeil = (g, D, s, x, y, k, iris, gros = 1) => { const z = D(x, y, -.015); g.s('#fff6e6', s * x, y, z, .13 * k, 1.1, 1.05, .45, 1).s(iris, s * (x - .015), y - .005, z + .042 * k, .078 * k * gros, 1, 1.1, .4, 1).s('#1c1420', s * (x - .015), y - .005, z + .068 * k, .045 * k * gros, 1, 1.1, .4, 1); };
const manteau = g => {
  g.loft(SUIE, buste(.04)); g.loft(k => k ? SANGN : SANGON, [1.5, .7, -.5, -2.3].map((y, i) => { const w = .16 + i * .07, z = [.3, .32, .28, .24][i]; return [[-w, y, z], [w, y, z], [w, y, z - .2], [-w, y, z - .2]]; })); // la doublure rouge, entre les deux pans
  // la cape : ouverte devant, posée sur les épaules ; a = 0 devant, elle va d'un bord à l'autre par le dos
  const arc = (y, rx, rz, z, o, p) => { const f = d => Array.from({ length: 23 }, (_, i) => { const a = o + i / 22 * (6.2832 - 2 * o), k = 1 + (i % 2 ? -p : p) - d; return [Math.sin(a) * rx * k, y - (y < .5 ? (i * 5 % 4) * .06 : 0), z + Math.cos(a) * rz * k]; }); return [...f(0), ...f(.05).reverse()]; };
  g.loft(k => [SUIE, SUIEC, SUIE, SUIEC][k], [arc(1.5, 1.02, .76, -.46, .62, .01), arc(1.2, 1.36, .94, -.52, .56, .02), arc(.75, 1.5, 1.04, -.58, .5, .035), arc(.3, 1.56, 1.1, -.62, .46, .05), arc(.2, 1.57, 1.1, -.62, .46, .05)]);
  // la fourrure : un bourrelet le long du haut de la cape, loin du cou, et des mèches courtes couchées vers l'extérieur
  const haut = a => { const C = Math.cos(a), f = Math.max(0, C); return [Math.sin(a) * 1.13, 1.5 - f * f * .42 - Math.min(0, C) * .1, -.46 + C * .84]; }, O = .56, A = u => O + u * (6.2832 - 2 * O);
  g.tube(k => k % 2 ? FOUR : FOURO, Array.from({ length: 19 }, (_, i) => haut(A(i / 18))), Array.from({ length: 19 }, (_, i) => i % 18 ? .23 : .12), 7);
  [[-.1, .34, 32], [.55, .32, 30], [1.25, .28, 28], [2.1, .22, 24]].forEach(([w, L, n], k) => { for (let i = 0; i < n; i++) { const a = A((i + (k % 2 ? .5 : 0) + .25) / n), S = Math.sin(a), C = Math.cos(a), [x, y, z] = haut(a), l = L * (.85 + (i * 7 + k * 3) % 5 * .08), t = ((i * 3 + k) % 3 - 1) * .09, cw = Math.cos(w), sw = Math.sin(w), P = (r, bas, o) => [x + S * cw * r + C * o, y + sw * r - bas, z + C * cw * r - S * o];
    g.tube(q => [[FOURO, FOUR, FOURC], [FOUR, FOUR, FOURC], [FOURO, FOURO, FOUR]][(i * 2 + k) % 3][q], [P(.08, 0, 0), P(.2, 0, 0), P(.2 + l * .5, l * .22, t * .5), P(.2 + l * .8, l * .85, t * 1.5)], [.03, .12, .1, .008], 4); } });
  for (const s of [-1, 1]) { const [x, y, z] = haut(O); g.c('or', s * x, y - .08, z + .2, .13, .13, .07, 7, [Math.PI / 2, 0, 0]).s(SANGN, s * x, y - .05, z + .28, .07, 1, 1, .6, 1); g.tube('or', [[s * x, y - .08, z + .24], [s * x * .5, y - .24, z + .34], [0, y - .3, z + .36]], [.035, .035, .035], 5); } // deux agrafes et la chaîne qui tient la cape
  g.dans(-2.95, 0, 1.45, 1, .3, h => { // sur la table : un crâne au milieu d'un cercle rouge, et deux cierges noirs
    h.c(SUIEO, 0, 0, 0, .8, .78, .05, 14); const plat = [Math.PI / 2, 0, 0]; for (const [r, e] of [[.68, .03], [.52, .018]]) h.pose(new THREE.TorusGeometry(r, e, 4, 24), SANGN, 0, .06, 0, plat);
    for (let i = 0; i < 7; i++) { const a = i / 7 * 6.2832 + .3, b = a + 2.6928; h.l(SANGN, [Math.sin(a) * .52, .06, Math.cos(a) * .52], [Math.sin(b) * .52, .06, Math.cos(b) * .52], .018, .018, 4); }
    h.s(OSM, 0, .36, -.04, .29, 1, .92, 1.08, 1).b(OSMO, 0, .14, .16, .26, .16, .18).b(OSM, 0, .17, .24, .2, .1, .06); for (const s of [-1, 1]) h.s(SUIEO, s * .11, .34, .23, .08, 1, 1.1, .6, 1); h.s(SUIEO, 0, .24, .27, .04, .8, 1.3, .6);
    for (const [x, z, t] of [[-.62, -.42, .62], [.56, -.52, .4]]) h.c(SUIEC, x, .03, z, .13, .12, t, 7).c(SUIE, x + .06, .03, z + .07, .1, .07, t * .5, 5).l('noir', [x, t, z], [x, t + .1, z], .015, .015, 4).s('#ff6a3d', x, t + .2, z, .085, .75, 1.7, .75, 1); });
};
// Le masque, taillé en écu : [hauteur, demi-largeur, bombé]. Un œuf d'os rendait sa tête toute ronde. `DM` = sa surface, où se posent l'œil et les peintures
const ECU = [[.7, .3, .34], [.56, .52, .46], [.36, .82, .58], [.02, .93, .64], [-.3, .84, .64], [-.62, .56, .6], [-.92, .29, .54], [-1.2, .05, .46]];
const ecu = y => { let k = 0; while (k < ECU.length - 2 && y < ECU[k + 1][0]) k++; const [a, b] = [ECU[k], ECU[k + 1]], t = Math.max(0, Math.min(1, (a[0] - y) / (a[0] - b[0]))); return [a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]; };
const DM = (x, y, d = 0) => { const [w, p] = ecu(y); return .32 + p * Math.max(0, 1 - Math.min(1, Math.abs(x) / w) ** 2.1) + d; };
const paupiere = (g, c, D, s, x, y, k, h = .11) => g.s(c, s * x, y + h * k, D(x, y, -.005), .14 * k, 1.14, .5, .62, 1); // elle couvre le haut de l'œil : sans elle, le regard est écarquillé et fait enfant
const teteMage = g => {
  g.s(SUIEO, 0, .16, -.14, .93, 1, 1, 1, 1).s(SUIEO, 0, -.55, -.14, .5, 1, 1, .95, 1); // la cagoule
  { const T = [-1, -.8, -.52, -.24, 0, .24, .52, .8, 1], rang = ([y, w]) => [...T.map(t => [t * w, y, DM(t * w, y)]), ...T.map(t => [t * w * .94, y, DM(t * w, y, -.1)]).reverse()]; g.loft(OSM, ECU.map(rang)); for (const s of [-1, 1]) g.tube(OSMO, ECU.slice(2).map(([y, w]) => [s * w, y, .33]), ECU.slice(2).map((_, k) => .05 - k * .003), 5); } // le masque, sans bouche, et sa tranche
  for (const [x, y, n] of [[-.7, -.5, 2], [-.5, -.72, 3], [-.31, -.94, 3], [-.12, -1.14, 3], [.12, -1.14, 3], [.31, -.94, 3], [.5, -.72, 3], [.7, -.5, 2]]) { const z = .4; g.l('noir', [x, y + .06, z - .04], [x * 1.04, y - n * .12, z + .05], .014, .014, 4); for (let k = 0; k < n; k++) g.s(k % 2 ? SANGN : OSMO, x * (1 + k * .013), y - .06 - k * .115, z + k * .025, k % 2 ? .05 : .062, 1, k % 2 ? 1 : .8, 1, k % 2); g.t(OSM, x * 1.05, y - n * .12 - .23, z + .07, .015, .24, .015, .1, .08); } // osselets, perles et crocs, pendus à la mâchoire
  const Y = -.1, N = 20, amande = (w, h, d) => Array.from({ length: N }, (_, i) => { const a = i / N * 6.2832, c = Math.cos(a), s = Math.sin(a), x = c * w, y = Y + Math.sign(s) * Math.abs(s) ** 1.5 * h; return [x, y, DM(x, y, d)]; }), centre = (d) => Array(N).fill([0, Y, DM(0, Y, d)]);
  g.loft(SUIEO, [amande(.66, .38, .035), amande(.3, .18, .05), centre(.05)]).loft(k => k ? 'or' : 'bronze', [amande(.74, .46, -.02), amande(.72, .44, .07), amande(.62, .35, .07), amande(.6, .33, .01)]); // l'œil : une fente noire cerclée d'or
  for (const [x, y, X, Z] of [[-.46, .2, -.6, .46], [-.24, .33, -.32, .6], [0, .37, 0, .69], [.24, .33, .32, .6], [.46, .2, .6, .46]]) trait(g, SANGN, DM, [[x, y], [(x + X) / 2, (y + Z) / 2], [X, Z]], [.055, .04, .008], .01, 4); // rayons peints
  for (const [x, l] of [[-.2, .2], [0, .46], [.2, .2]]) trait(g, SANGN, DM, [[x, -.55], [x * .92, -.55 - l * .5], [x * .84, -.55 - l]], [.05, .035, .008], .01, 4);
  trait(g, '#5a4c40', DM, [[.62, .1], [.55, .3], [.64, .42], [.57, .58]], [.008, .018, .016, .006], .008, 4); trait(g, '#5a4c40', DM, [[-.4, -.52], [-.46, -.7], [-.38, -.82]], [.006, .016, .006], .008, 4); // fêlures
  g.dans(.02, .46, -.16, 1, 0, h => {
    const bord = (y, r, p, d = 0) => Array.from({ length: 24 }, (_, i) => { const a = i / 24 * 6.2832, q = r + p * d * [0, .09, -.05, .06, -.12, .04][i % 6]; return [Math.sin(a) * q, y + p * (Math.sin(a * 2 + .6) * .07 - Math.abs(Math.sin(a)) * .16 + Math.max(0, Math.cos(a)) * .1), Math.cos(a) * q * .96]; });
    h.loft(k => k ? SANGON : SANGN, [bord(-.04, .88, 0), bord(-.02, 1.3, .6), bord(.02, 1.74, 1, 1)]); // le dessous du bord, rouge
    h.loft(k => [SUIEC, SUIE, SANGN, SUIE][k], [bord(.05, 1.75, 1, 1), bord(.06, 1.32, .6), bord(.1, 1.03, 0), bord(.32, .98, 0), bord(.4, .9, 0)]);
    h.tube(k => k % 2 ? SUIE : SUIEC, [[0, .3, 0], [0, .72, -.08], [.03, 1.16, -.2], [.1, 1.6, -.38], [.24, 2.0, -.62], [.5, 2.24, -.92], [.74, 2.16, -1.16]], [.95, .76, .57, .4, .27, .15, .02], 12); // la pointe, tordue vers l'arrière
    h.c('or', 0, .12, 1.02, .15, .15, .07, 4, [Math.PI / 2, 0, 0]).s(SANGN, 0, .15, 1.07, .07, 1, 1.3, .6, 1);
    for (const s of [-1, 1]) for (let i = 0; i < 4; i++) h.s(i === 3 ? SANGN : 'or', s * 1.5, -.2 - i * .15, .52, i === 3 ? .085 : .05, 1, i === 3 ? 1.5 : 1, 1, 1); // deux pendeloques au bord
  }, -.3, -.06);
};
const MAGE = { robe: F(manteau), cou: F(g => cou(g, SUIEO, .33)), capuche: F(teteMage), yeux: F(g => { const z = DM(0, -.1, .03); g.s('#ff5a36', 0, -.1, z, .235, 1, 1.12, .32, 2).s('#ffc24a', 0, -.1, z + .045, .15, 1, 1.2, .3, 2).s('#160d14', 0, -.1, z + .08, .15, .34, 1.45, .25, 1); }), ...jeuMains(PEAU, PEAUO, '', { ongle: SANGN }), magie: true, rire: 'rireM', haut: -.02, menton: .3,
  manche: manche([.28, .38, .41, .42, .42, .43, .44, .46, .47, .37, .15], [SUIE, SUIE, SUIEC, SUIE, SUIE, SUIEC, SUIE, SANGN, OMBRE, OMBRE], { poignet: SUIEO, dessous: [SANGON, OMBRE] }, [1.9, .4, 1.1]) };

// --- Le déserteur : casque cabossé, une flèche encore plantée dedans, un bandage sur l'œil, l'insigne arraché de sa tunique, et un drapeau blanc
const ROUILLE = '#a8562b', ROUILLEO = '#7d3d1e', MATELAS = '#8d8068', MATELASO = '#6b604d', PALE = '#d3a07c', PALEO = '#b48160', BANDE = '#e9dfc8', BANDEO = '#cbbd9f';
const tunique = g => {
  g.loft(k => k % 2 ? MATELAS : MATELAS, buste(.03));
  const bas = anneau(.3, 1.44, .96, -.8, .03).map(([x, y, z], i) => [x, y - (i % 2 ? .26 + (i * 7 % 5) * .1 : 0), z]); g.loft(k => k === 0 ? ROUILLEO : ROUILLE, [anneau(1.84, .56, .46, -.4, .01), anneau(1.7, .84, .6, -.45, .02), anneau(1.44, 1.2, .78, -.57, .03), anneau(1.04, 1.36, .9, -.72, .03), bas]); // tunique d'armée effilochée
  g.dans(0, 1.02, .2, 1, 0, h => { h.t(ROUILLEO, 0, -.3, 0, .34, .62, .05, .56, .05).t('#c98a5a', 0, -.24, .02, .26, .5, .05, .46, .05); for (const [x, y, a] of [[-.27, .2, .5], [.27, .1, -.6], [-.2, -.2, -.3], [.2, -.24, .4], [.05, .3, 1.2]]) h.b('creme', x, y, .05, .03, .15, .03, [0, 0, a]); }, -.12); // l'insigne arraché, il reste les fils
  g.tube(CUIRO, [[-1.02, 1.5, -.02], [-.5, 1.2, .22], [.2, .7, .26], [.8, .24, .16], [1.1, -.1, 0]], [.08, .1, .1, .1, .08], 4).b('or', .2, .58, .3, .24, .24, .08, [0, 0, .9]);
  g.dans(2.85, 0, -1.5, 1, -.15, h => { h.l('boisC', [0, -3, 0], [0, 3, 0], .08, .07, 6); const pli = (x, d) => { const z = Math.sin(x * 4.2) * .13; return [[x, 2.92 - x * .1, z], [x, 2.4 - x * .12, z + .05], [x, 1.86 - x * .06 + d, z]]; }; h.loft(k => k % 2 ? BANDE : '#f6efdd', [0, .3, .6, .9, 1.15].map((x, i) => { const [a, b, c] = pli(x, i === 4 ? .3 : i % 2 * .08), e = p => [p[0], p[1], p[2] - .03]; return [a, b, c, e(c), e(b), e(a)]; })); }, .02, -.09); // drapeau blanc
  g.dans(-2.95, 0, 1.45, 1, .7, h => { h.s('#8f3a2c', 0, .5, 0, .62, 1.05, .82, 1, 1).c('#a94a38', 0, .88, 0, .3, .13, .3, 8); for (const s of [-1, 1]) h.t('#a94a38', s * .1, 1.26, s * .1, .1, .42, .1, .3, .06, [s * .9, 0, -s * .75]); for (const [x, y, z] of [[.3, .5, .52], [-.2, .7, .48], [.05, .3, .56]]) h.s('creme', x, y, z, .07, 1, 1, .5); h.l('bois', [-1.15, .54, 0], [.95, 1.84, 0], .06, .055, 6).s('#8f3a2c', 0, 1.24, 0, .17, 1.15, .95, 1.25).c('#d8b36a', -.62, 0, .72, .26, .22, .2, 8); }); // son baluchon
};
const camail = g => { cou(g, PALEO, .36); g.loft(k => k ? '#59616d' : 'fer', [anneau(2.12, .5, .46, -.14, .02), anneau(1.86, .7, .6, -.26, .04), anneau(1.6, 1.04, .78, -.42, .05), anneau(1.56, .96, .7, -.42, .05)]); };
const DD = devantDe([-.06, .1, .82, .95, 1.1, .98], [-.74, .34, .52, 1.02, .8, .96]);
const teteDeserteur = g => {
  g.s(PALE, 0, -.06, .1, .82, .95, 1.1, .98, 1).s(PALE, 0, -.74, .34, .52, 1.02, .8, .96, 1).s('#9a7c66', 0, -.86, .39, .49, 1.05, .68, .97, 1); // visage creusé, barbe de trois jours
  for (const s of [-1, 1]) g.s(PALEO, s * .84, -.14, .06, .2, .5, 1.15, .85, 1).s('#c58a68', s * .5, -.32, DD(.5, -.32, -.09), .2, .9, .6, .7, 1).s('#4d3626', s * .72, .14, -.06, .34, .5, 1.3, 1.1, 1);
  g.s('#a87d63', .34, -.02, DD(.34, -.02, -.07), .21, 1.1, .85, .45, 1); trait(g, '#4d3626', DD, [[.12, .27], [.36, .25], [.62, .12]], [.05, .05, .015], .02); // un seul œil, cerné, et le sourcil inquiet
  g.s('#d08e6a', .02, -.08, DD(0, -.08, .02), .17, .8, 1.25, 1, 1).s('#d08e6a', -.05, -.23, DD(0, -.23, .08), .16, 1.1, .8, 1, 1); sourire(g, '#5e2e24', DD, .25, -.62, -.07, .035);
  g.dans(0, .3, .1, 1, 0, h => { const R = (y, k) => Array.from({ length: 18 }, (_, i) => { const a = i / 18 * 6.2832; return [Math.sin(a) * .87 * k, y + Math.sin(a * 5) * .025, Math.cos(a) * .92 * k]; }); h.loft(k => k === 1 ? BANDEO : BANDE, [R(-.24, .97), R(-.03, 1.02), R(.0, 1.05), R(.22, 1.01)]); }, 0, .56); // bandage de travers
  g.s(BANDE, -.35, .06, DD(.35, .06, -.03), .24, 1.1, .85, .45, 1).s('#b4483a', -.37, .04, DD(.37, .04, .065), .085, 1.2, .9, .4, 1);
  g.dans(0, .5, -.08, 1, 0, h => { // le chapel de fer, enfoncé d'un côté
    const T = (y, r, p = 0, b = 0) => Array.from({ length: 20 }, (_, i) => { const a = i / 20 * 6.2832, d = b * Math.max(0, 1 - Math.abs(a - .75) / .75); return [Math.sin(a) * r * (1 - d), y - p * (.6 + .4 * Math.sin(a * 2 + 1)) - d * .2, Math.cos(a) * r * (1 - d) * 1.02]; });
    h.loft(k => ['#4c535e', '#7f8893', 'fer', '#8b95a1', 'ferC', '#98a2ae', '#8b95a1'][k], [T(0, .94), T(-.1, 1.34, .16), T(-.04, 1.36, .16), T(.08, .97), T(.42, .93, 0, .22), T(.78, .72, 0, .3), T(1, .36, 0, .15), T(1.05, .01)]);
    h.loft('#5b636f', [T(.08, .985), T(.2, .985)]); for (let i = 0; i < 9; i++) { const a = i / 9 * 6.2832 + .2; h.s('ferC', Math.sin(a) * 1, .14, Math.cos(a) * 1.02, .045); }
    h.l('boisC', [-.45, .62, .1], [-1.35, 1.12, .32], .035, .035, 5); for (const r of [0, 1.57]) h.dans(-1.22, 1.05, .29, 1, 0, k => k.t('#c9452f', 0, -.14, 0, .2, .34, .02, .26, .02, [0, r, 0]), 0, 1.06); }, -.3, .08);
};
const DESERTEUR = { robe: F(tunique), cou: F(camail), capuche: F(teteDeserteur), yeux: F(g => { oeil(g, DD, 1, .34, -.02, 1.2, '#5f86a8', .8); }), ...jeuMains(PALE, PALEO, CUIRO), arme: DAGUE, gants: true, rire: 'rireD', haut: -.06, menton: .1,
  manche: manche([.3, .4, .43, .44, .45, .46, .46, .47, .47, .39, .15], [MATELAS, MATELAS, MATELAS, MATELAS, MATELAS, MATELAS, MATELASO, CUIRO, OMBRE, OMBRE], { ecailles: ['fer', '#828c99', 'fer'], poignet: CUIRO, dessous: [CUIRO, '#33200f'] }, [1.9, .4, 1.1]) };

// --- La diseuse : foulard à piécettes noué sur le côté, voile sur le bas du visage (demandé par l'utilisateur : des joues rondes faisaient enfant), une carte glissée dedans, grands anneaux, châle à franges et boule de cristal
const PRUNE = '#8e2f5e', PRUNEO = '#6a2147', EMERAUDE = '#1f7a55', EMERAUDEO = '#155a3f', BRUNE = '#c68c62', BRUNEO = '#a56d46', JAIS = '#2c1c24', JAISC = '#3d2833';
const LAME = F(g => { g.b('papier', 0, -.32, 0, .46, .68, .03); for (const z of [-.02, .02]) { g.b('#8e2f5e', 0, -.27, z, .36, .58, .012); losange(g, 'or', 0, -.06, z * 1.4, 1.4); } });
const chale = g => {
  g.loft('#5a1f33', buste(.03)); const franges = anneau(.92, 1.5, 1, -.76, .03, 28).map(([x, y, z], i) => [x, y + (z > -.1 ? -.34 : 0) - (i % 2 ? .34 : 0), z]);
  g.loft(k => [EMERAUDEO, EMERAUDE, EMERAUDE, FILET, EMERAUDEO][k], [anneau(1.86, .56, .5, -.36, .02, 28), anneau(1.7, .9, .66, -.44, .03, 28), anneau(1.4, 1.26, .84, -.58, .04, 28), anneau(1.08, 1.46, .96, -.72, .04, 28).map(([x, y, z]) => [x, y + (z > -.1 ? -.2 : 0), z]), anneau(1.02, 1.47, .97, -.72, .04, 28).map(([x, y, z]) => [x, y + (z > -.1 ? -.22 : 0), z]), franges]);
  for (let i = -3; i <= 3; i++) { const a = i * .24; g.c(i % 2 ? 'or' : 'bronze', Math.sin(a) * .82, 1.36 + Math.abs(i) * .09, .36 - Math.abs(i) * .05, .1, .1, .035, 8, [Math.PI / 2 - .3, 0, 0]); } g.s('#5fd0c0', 0, 1.18, .4, .13, 1, 1.3, .7, 0);
  g.dans(-2.95, 0, 1.45, 1, .3, h => { h.c('bronze', 0, 0, 0, .5, .4, .12, 9).c('or', 0, .12, 0, .3, .42, .2, 9).s('#6f8fd6', 0, .84, 0, .58, 1, 1, 1, 2).s('#b9a5f0', .12, .9, .2, .42, 1, 1, 1, 1).s('#ffffff', -.2, 1.12, .42, .09, 1.4, .8, .6, 1); }); // boule de cristal
  g.dans(3.1, .02, 1.75, 1, -.5, h => { for (let i = 0; i < 3; i++) h.dans((i - 1) * .4, i * .025, Math.abs(i - 1) * .07, 1, -(i - 1) * .3, k => { k.b('papier', 0, 0, 0, .58, .025, .84).b(i === 1 ? PRUNE : EMERAUDE, 0, .022, 0, .46, .012, .7).c('or', 0, .03, 0, .11, .11, .012, i === 1 ? 5 : 4); }); }); // trois cartes tirées
};
const DV = devantDe([-.06, .1, .82, .95, 1.1, .98], [-.68, .36, .47, 1.08, .78, .98]);
const teteDiseuse = g => {
  g.s(BRUNE, 0, -.06, .1, .82, .95, 1.1, .98, 1).s(BRUNE, 0, -.68, .36, .47, 1.08, .78, .98, 1).s(JAIS, 0, .1, -.24, .95, 1.04, 1, .98, 1);
  for (const s of [-1, 1]) {
    g.pose(new THREE.IcosahedronGeometry(.2, 1), '#6b3560', s * .35, .16, DV(.35, .16, -.1), [0, s * .3, 0], 1.2, .8, .5); trait(g, JAIS, DV, [[s * .15, .39], [s * .38, .44], [s * .66, .28]], [.02, .045, .012], .01, 5); trait(g, '#1a1016', DV, [[s * .15, .1], [s * .33, .23], [s * .52, .15], [s * .68, .24]], [.012, .028, .026, .008], .05, 5); paupiere(g, '#7d3f70', DV, s, .34, .06, 1.05, .135);
    [[.82, .12, .28, .26], [.98, -.18, .12, .27], [1.0, -.52, .06, .28], [1.05, -.86, .12, .26], [1.0, -1.16, .22, .22], [1.1, -1.38, .32, .15]].forEach(([x, y, z, r], i) => g.s(i % 2 ? JAIS : JAISC, s * x, y, z, r, 1, 1.05, 1, 1)); // boucles
    g.pose(new THREE.TorusGeometry(.23, .04, 5, 12), 'or', s * .9, -.62, .44, [0, s * .5, 0]).s('or', s * .88, -.36, .44, .06);
  }
  g.s('#b9794f', 0, -.06, DV(0, -.06, .02), .12, .8, 1.5, 1, 1);
  // Le voile : tendu d'une oreille à l'autre, posé sur le nez, il pend droit sous le menton
  const M = 16, haut = u => -.13 - .1 * Math.min(1, Math.abs(u) * 1.6) + .3 * Math.max(0, Math.abs(u) - .6), bas = u => -1.2 + .3 * u * u, rang = f => { const l = Array.from({ length: M + 1 }, (_, i) => { const u = i / M * 2 - 1, x = u * (.88 - .12 * f), y = haut(u) + (bas(u) - haut(u)) * f; return [x, y, DV(x, Math.max(y, -.7), .075) + .13 * Math.exp(-(x * x) / .02 - (y + .16) ** 2 / .05) + (i % 2 ? .022 : -.012) * f * 1.6]; }); return [...l, ...l.map(([x, y, z]) => [x * .985, y, z - .03]).reverse()]; };
  g.loft(k => [FILET, PRUNE, PRUNE, PRUNE, PRUNE, PRUNEO, FILET][k], [0, .06, .22, .4, .6, .8, .93, 1].map(rang));
  for (let i = -2; i <= 2; i++) { const u = i * .34, x = u * .76; g.c(i % 2 ? 'bronze' : 'or', x, bas(u) - .07, DV(x, -.7, .09), .075, .075, .035, 8, [Math.PI / 2, 0, 0]); }
  const F0 = (y, r, z, av = 0) => Array.from({ length: 18 }, (_, i) => { const a = i / 18 * 6.2832, c = Math.cos(a), k = 1 + (i % 2 ? .012 : -.012); return [Math.sin(a) * r * k, y + av * c, z + c * r * .98 * k]; }); // le foulard : haut sur le front, bas sur la nuque
  g.loft(k => [PRUNEO, FILET, PRUNE, PRUNE, PRUNE, PRUNE][k], [F0(.24, .96, -.04, .3), F0(.26, 1.03, -.05, .3), F0(.36, 1.05, -.06, .28), F0(.7, .98, -.12, .2), F0(1.02, .7, -.2, .1), F0(1.16, .36, -.26), F0(1.19, .01, -.28)]);
  for (let i = -3; i <= 3; i++) { const a = i * .3; g.c(i % 2 ? 'bronze' : 'or', Math.sin(a) * 1.06, .4 + Math.cos(a) * .1 - Math.abs(i) * .012, -.02 + Math.cos(a) * 1.04, .1, .1, .04, 8, [Math.PI / 2, 0, -a * .2]); }
  g.s(PRUNEO, -1.02, .42, .1, .22, .9, 1, 1, 1); for (const [x, y, z, c] of [[-1.42, -.32, .3, PRUNE], [-1.24, -.52, -.06, PRUNEO]]) g.tube(c, [[-1.04, .4, .1], [(x - 1.04) / 2 - .12, .16, z * .7], [x, y, z]], [.1, .17, .03], 5); // le nœud et ses deux pans
  g.dans(.72, .74, .42, 1, .75, h => { h.b('papier', 0, 0, 0, .4, .62, .03).b(EMERAUDE, 0, .06, .018, .3, .5, .012); losange(h, 'or', 0, .24, .035, 1.2); }, -.3, -.3); // une carte cachée dans le foulard
};
const DISEUSE = { robe: F(chale), cou: F(g => cou(g, BRUNEO, .33)), capuche: F(teteDiseuse), yeux: F(g => { for (const s of [-1, 1]) oeil(g, DV, s, .34, .06, 1.05, '#4fae7c', 1.15); }), ...jeuMains(BRUNE, BRUNEO, '', { ongle: '#a8283f' }), arme: LAME, rire: 'rireV', haut: -.02, menton: .12,
  manche: manche([.28, .38, .41, .42, .42, .43, .44, .46, .47, .37, .15], ['#5a1f33', '#5a1f33', '#5a1f33', '#5a1f33', '#5a1f33', '#5a1f33', '#6d2740', FILET, OMBRE, OMBRE], { poignet: '#6d2740', dessous: ['#431626', OMBRE] }, [1.9, .4, 1.1]) };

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
const CAMPS0 = CAMPS.map(c => ({ ...c })), jeu = (l, taille) => { TAILLE = taille || null; CAMPS.forEach((c, i) => Object.assign(c, (l || CAMPS0)[i])); for (const k in cachePieces) delete cachePieces[k]; }; // change les couleurs des pièces, et leur forme avec `taille` (tresors.js, parures.js)
return { F, enseigne, CHAINE, CAMPS, jeu, geoPiece, O: Object.fromEntries(Object.entries(O).map(([k, f]) => [k, F(f)])), GLACE, T, V, GENS: [SORCIER, BRIGAND, FERMIER, FOU, MAGE, DESERTEUR, DISEUSE], FOND, BORD, CENTRE, RAYON };
})();
