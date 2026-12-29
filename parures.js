// Les parures des échiquiers à gagner (tresors.js) : un bord sculpté par jeu, et les pièces taillées dans l'os.
// Un bord : `(g, m)`, m = distance du centre au milieu du bord (4.28 pour huit cases, 1.28 pour la vignette de deux). Haut du bois à y = -.03, table à y = -.95.
const Parures = (() => {
const PI = Math.PI, h2 = (i, j) => { const v = Math.sin(i * 127.1 + j * 311.7) * 43758.5; return v - Math.floor(v); };
const cotes = (g, m, f) => { for (let s = 0; s < 4; s++) g.dans(0, 0, 0, 1, s * PI / 2, h => f(h, m, s, 2 * m - .56)); }; // le côté est à z = m, l'extérieur vers +z
const coins = (g, m, f) => { for (let s = 0; s < 4; s++) g.dans(0, 0, 0, 1, s * PI / 2, h => h.dans(m, 0, m, 1, PI / 4, k => f(k, s))); }; // +z regarde dehors, en diagonale
const crane = (g, k, y, r, z = 0) => { g.s(k.a, 0, y, z, r, 1, .95, 1.1, 1).t(k.a, 0, y - r * 1.25, z + r * .32, r * .85, r * .75, r * .8, r * 1.35, r * 1.25).b(k.b, 0, y - r * 1.02, z + r * .92, r * .8, r * .07, r * .06); for (const s of [-1, 1]) g.s(k.o, s * r * .42, y - r * .08, z + r * .86, r * .31, 1, 1.1, .7).b(k.b, s * r * .2, y - r * 1.2, z + r * .86, r * .06, r * .42, r * .06); g.t(k.o, 0, y - r * .56, z + r * .96, r * .3, r * .34, r * .12, r * .04, r * .06).b(k.b, 0, y - r * 1.2, z + r * .88, r * .06, r * .42, r * .06); };
const os = (g, c, a, b, r) => { g.l(c, a, b, r, r, 6); const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], L = Math.hypot(...d), u = Math.abs(d[1]) / L > .8 ? [1, 0, 0] : [0, .5, .86]; for (const [p, e] of [[a, -1], [b, 1]]) for (const s of [-1, 1]) g.s(c, p[0] + u[0] * s * r * .95 + d[0] / L * e * r * .3, p[1] + u[1] * s * r * .95, p[2] + u[2] * s * r * .95, r * 1.35, 1, 1, 1); };

const BORDS = {
  vendanges(g, m) {
    g.b('#3a1a1c', 0, -.95, 0, 2 * m - .46, .6, 2 * m - .46);
    cotes(g, m, (h, m, s, L) => {
      h.t('#6a3330', 0, -.95, m, L + 1, .84, .56, L + .8, .42).b('#4a2122', 0, -.6, m + .24, L + .7, .06, .06);
      const n = Math.round(L / .5), P = i => [-L / 2 + i * L / n, -.02 + Math.sin(i * 1.9 + s) * .05, m + Math.sin(i * 1.3 + s * 2) * .12]; // le cep court sur le bois
      for (let i = 0; i < n; i++) { const a = P(i), b = P(i + 1); h.l(i % 2 ? '#7a5534' : '#6b482c', a, b, .062, .055, 5); if (i % 2) { const z = b[2] > m ? .12 : -.02; h.dans(b[0], b[1] + .07, b[2] + z, 1, i * 1.7, k => { k.s(i % 4 > 1 ? '#7f8f3c' : '#93a04a', 0, 0, .1, .16, 1, .22, 1.1); for (const e of [-1, 1]) k.s('#6f7f34', e * .11, 0, .03, .1, 1.1, .25, 1); }, .25); }
        if (i % 5 === 2) for (let j = 0; j < 6; j++) h.s(j % 2 ? '#6a2a58' : '#87386e', a[0] + (j % 3 - 1) * .1, -.2 - Math.floor(j / 3) * .13, m + .3, .085, 1, 1, 1, 1); }
    });
    coins(g, m, k => { k.c('#7d4636', 0, -.95, 0, .4, .47, .5, 10).c('#7d4636', 0, -.45, 0, .47, .4, .5, 10); for (const y of [-.86, -.52, -.12]) k.c('bronze', 0, y, 0, .455 + (y === -.52 ? .03 : -.02), .455 + (y === -.52 ? .03 : -.02), .075, 10); k.c('#4d1c33', 0, .05, 0, .34, .34, .02, 10); // un tonneau, sa grappe dessus
      for (const [x, y, z] of [[0, .15, 0], [.17, .14, .06], [-.16, .14, .08], [.04, .14, .2], [-.05, .14, -.17], [.09, .3, .06], [-.08, .3, .08], [.01, .3, -.07], [0, .43, .03]]) k.s((x * 100 | 0) % 2 ? '#6a2a58' : '#8d3b74', x, y, z, .115, 1, 1, 1, 1); k.l('#6b482c', [0, .48, .02], [.05, .64, -.03], .025, .02, 5).s('#93a04a', .15, .5, -.06, .15, 1, .25, .8); });
  },
  banquise(g, m) {
    const I = ['#bfe6f2', '#a3d6e8', '#d8f1f8', '#8fc9e0']; g.b('#4f8fb3', 0, -.95, 0, 2 * m - .46, .6, 2 * m - .46);
    cotes(g, m, (h, m, s, L) => { const n = Math.round(L / .68); // blocs taillés de travers, neige dessus, glaçons dehors
      for (let i = 0; i < n; i++) { const w = L / n, x = -L / 2 + (i + .5) * w, a = h2(i, s + 3), y = -.12 + a * .16; h.t(I[(i * 3 + s) % 4], x, -.95, m, w * 1.02, .95 + y, .62, w * .86, .4 + a * .1, [0, (a - .5) * .14, 0]); if ((i + s) % 3) h.s('#ffffff', x + (a - .5) * .2, y + .015, m, .27, 1.1, .3, .72); if ((i * 5 + s) % 7 > 1) for (let j = 0; j < 2; j++) { const l = .24 + h2(i * 2 + j, s) * .34; h.c('#e4f6fb', x + (j - .5) * .28, -.26 - l, m + .3, .006, .055, l, 5); } } });
    coins(g, m, (k, s) => { k.t('#a3d6e8', 0, -.95, 0, .95, .9, .95, .72, .72, [0, PI / 4, 0]).s('#ffffff', 0, -.05, 0, .42, 1, .3, 1); // bouquet de cristaux
      for (const [x, z, l, rx, rz, c] of [[0, 0, .92, 0, .06, 0], [.2, .1, .62, .28, -.42, 1], [-.22, .06, .56, .2, .5, 2], [.03, .22, .46, .55, 0, 3], [-.02, -.2, .5, -.45, .1, 1]]) k.dans(x, -.05, z, 1, x * 3 + s, q => { q.c(I[c], 0, 0, 0, .1, .15, l * .68, 6).c(I[(c + 2) % 4], 0, l * .68, 0, .15, .005, l * .36, 6); }, rx, rz); });
  },
  lagon(g, m) {
    g.b('#7c5f45', 0, -.95, 0, 2 * m - .46, .6, 2 * m - .46);
    const etoile = (h, x, y, z, r, c, a) => { for (let i = 0; i < 5; i++) { const t = a + i * PI * .4; h.l(c, [x, y, z], [x + Math.sin(t) * r, y - .02, z + Math.cos(t) * r], r * .3, r * .1, 5); } h.s('#ffd9a0', x, y + .045, z, r * .16, 1, .5, 1); };
    cotes(g, m, (h, m, s, L) => { h.t('#d8bf98', 0, -.95, m, L + .9, .86, .56, L + .8, .42).t('#c4a77d', 0, -.95, m + .06, L + .9, .3, .56, L + .85, .5); // bois flotté, cordage, coquillages
      const n = Math.round(L / 1.25); for (let i = 0; i <= n; i++) { const x = -L / 2 + i * L / n; for (const e of [-.085, 0, .085]) h.pose(new THREE.TorusGeometry(.33, .052, 5, 10), e ? '#b98a50' : '#cc9d60', x + e, -.38, m, [0, PI / 2, 0], .8, 1.18, 1); }
      for (let i = 0; i < n; i++) { const x = -L / 2 + (i + .5) * L / n, q = (i + s) % 3; if (q === 0) etoile(h, x, .0, m + .02, .23, '#e8744f', i); else if (q === 1) { for (let j = -2; j <= 2; j++) h.l(j % 2 ? '#f7c9b4' : '#fff1e4', [x, -.05, m + .14], [x + Math.sin(j * .42) * .26, .02, m + .14 - Math.cos(j * .42) * .28], .03, .062, 5); } else h.c('#f3dfc4', x, -.07, m, .14, .02, .36, 7, [PI / 2 - .2, .6, 0]).c('#e0a080', x + .06, -.07, m + .1, .145, .1, .09, 7, [PI / 2 - .2, .6, 0]); } });
    coins(g, m, (k, s) => { k.t('#e6cfa6', 0, -.95, 0, 1, .92, 1, .74, .74, [0, PI / 4, 0]); const b = (a, d, r, n) => { const e = [a[0] + d[0], a[1] + d[1], a[2] + d[2]]; k.l(n % 2 ? '#e0604a' : '#ee7b60', a, e, r, r * .72, 5).s('#ffb39a', ...e, r * .95); if (n) for (const t of [-1, 1]) b(e, [d[0] * .55 + t * .13, d[1] * .72, d[2] * .5 + t * (s % 2 ? .09 : -.09)], r * .7, n - 1); }; // corail, et une perle dans sa coquille
      b([-.1, -.05, -.12], [-.05, .3, -.03], .085, 2); b([.2, -.05, -.05], [.09, .2, .02], .07, 1); k.s('#fff1e4', .02, .0, .25, .22, 1.1, .4, 1, 0).s('#ffffff', .02, .13, .25, .095, 1, 1, 1, 1); });
  },
  couronne(g, m) {
    g.b('#4a2a68', 0, -.95, 0, 2 * m - .46, .6, 2 * m - .46);
    cotes(g, m, (h, m, s, L) => { h.t('#efe8de', 0, -.95, m, L + .9, .9, .58, L + .8, .44).b('or', 0, -.93, m + .02, L + .9, .1, .62).b('#5d3580', 0, -.06, m, L - .2, .045, .2); for (const e of [-1, 1]) h.b('or', 0, -.06, m + e * .14, L - .1, .06, .05); // marbre, velours et filets d'or
      const n = Math.round(L / .93); for (let i = 0; i < n; i++) { const x = -L / 2 + (i + .5) * L / n; h.t('or', x, -.02, m, .15, .07, .15, .04, .04, [0, PI / 4, 0]).pose(new THREE.TorusGeometry(.3, .035, 4, 8, PI), 'or', x, -.36, m + .235, [PI + .12, 0, 0], 1.25, 1, 1).s('#9a5fd0', x + L / n / 2 * (i < n - 1 ? 1 : 0), -.36, m + .26, i < n - 1 ? .07 : .001); } });
    coins(g, m, k => { k.t('#fbf8f2', 0, -.95, 0, .92, .9, .92, .76, .76, [0, PI / 4, 0]).b('or', 0, -.93, 0, .96, .12, .96, [0, PI / 4, 0]).b('or', 0, -.08, 0, .8, .07, .8, [0, PI / 4, 0]).s('#5d3580', 0, .1, 0, .27, 1, .75, 1, 1).c('or', 0, .0, 0, .27, .33, .16, 10); for (let i = 0; i < 5; i++) { const a = i / 5 * PI * 2; k.t('or', Math.sin(a) * .3, .14, Math.cos(a) * .3, .17, .25, .05, .03, .03, [0, a, 0]).s('#c79bf0', Math.sin(a) * .31, .41, Math.cos(a) * .31, .05).s('#9a5fd0', Math.sin(a) * .32, .08, Math.cos(a) * .32, .045); } });
  },
  os(g, m) {
    const K = { a: '#eee0c2', b: '#8d7758', o: '#1d1014' }; g.b('#2b1c1e', 0, -.95, 0, 2 * m - .46, .6, 2 * m - .46);
    cotes(g, m, (h, m, s, L) => { h.t('#46302c', 0, -.95, m - .02, L + .9, .72, .46, L + .8, .34); // terre sombre, côtes en rang, un grand os couché dessus
      const n = Math.round(L / .42); for (let i = 0; i < n; i++) { const x = -L / 2 + (i + .5) * L / n, c = i % 2 ? '#e2d1ae' : '#d3bf98'; h.l(c, [x, -.2, m + .06], [x, -.42, m + .33], .055, .06, 5).l(c, [x, -.42, m + .33], [x, -.93, m + .3], .06, .035, 5); }
      const t = Math.max(1, Math.round(L / 2.6)); for (let i = 0; i < t; i++) { const w = L / t, x = -L / 2 + i * w; os(h, i % 2 ? '#e6d6b4' : K.a, [x + .2, -.13, m], [x + w - .2, -.13, m], .12); } });
    coins(g, m, k => { for (let i = 0; i < 3; i++) k.c(i % 2 ? '#d3bf98' : '#e2d1ae', 0, -.95 + i * .23, 0, .36 - i * .02, .4 - i * .02, .17, 8).c('#8d7758', 0, -.79 + i * .23, 0, .3, .3, .07, 8); crane(k, K, .13, .4); });
  },
  cire(g, m) {
    const W = ['#b5261f', '#9c1d18', '#c8362c']; g.b('#2e1a14', 0, -.95, 0, 2 * m - .46, .6, 2 * m - .46);
    cotes(g, m, (h, m, s, L) => { h.t('#55301f', 0, -.95, m, L + 1, .86, .56, L + .8, .42).b('#3c2015', 0, -.62, m + .25, L + .7, .06, .05); // bois sombre, cire rouge qui a coulé, un ruban
      const n = Math.round(L / .4); for (let i = 0; i < n; i++) { const x = -L / 2 + (i + .5) * L / n, a = h2(i, s + 9), l = .14 + a * .44; h.s(W[i % 3], x, -.07, m + .05, .24, 1.05, .24, .95).c(W[(i + s) % 3], x, -.1 - l, m + .27, .06, .075, l, 6).s(W[(i + s) % 3], x, -.1 - l, m + .27, .078, 1, 1.25, 1); }
      const t = Math.max(1, Math.round(L / 2.1)); for (let i = 0; i < t; i++) { const x = -L / 2 + (i + .5) * L / t; h.c('or', x, .02, m, .17, .15, .045, 8).c('#7d1512', x, .06, m, .1, .08, .03, 4); } });
    coins(g, m, k => { k.t('#55301f', 0, -.95, 0, 1, .88, 1, .8, .8, [0, PI / 4, 0]).c(W[1], 0, -.08, 0, .46, .42, .13, 11).c(W[0], 0, .05, 0, .34, .32, .05, 11).c('or', 0, .1, 0, .2, .17, .04, 5); for (let i = 0; i < 7; i++) { const a = i / 7 * PI * 2; k.s(W[2], Math.sin(a) * .4, -.03, Math.cos(a) * .4, .11 + h2(i, 2) * .06, 1, .6, 1); } });
  },
  reflet(g, m) {
    g.b('#1f1a33', 0, -.95, 0, 2 * m - .46, .6, 2 * m - .46);
    cotes(g, m, (h, m, s, L) => { h.t('#2c2547', 0, -.95, m, L + .9, .34, .6, L + .85, .5).b('#8f9bd0', 0, -.62, m, L + .3, .1, .52); const n = Math.round(L / .8); // des plaques de miroir serties d'argent, fêlées par endroits
      for (let i = 0; i < n; i++) { const w = L / n, x = -L / 2 + (i + .5) * w, q = h2(i, s + 9); h.t('#aab4d2', x, -.56, m, w * .96, .5, .56, w * .9, .44).t(['#e6ebf9', '#cfd8f0', '#dfe4f6'][(i + s) % 3], x, -.07, m, w * .8, .05, .4, w * .72, .32); if (q > .45) h.b('#7a4fc0', x + (q - .7) * w, -.015, m, w * .5, .012, .025, [0, q * 3, 0]); } });
    coins(g, m, k => { k.t('#2c2547', 0, -.95, 0, .98, .92, .98, .78, .78, [0, PI / 4, 0]).c('#aab4d2', 0, -.03, 0, .38, .35, .08, 12).c('#eef2fb', 0, .05, 0, .29, .27, .03, 12); for (let i = 0; i < 6; i++) { const a = i / 6 * PI * 2; k.dans(Math.sin(a) * .33, .03, Math.cos(a) * .33, 1, a, q => q.t(i % 2 ? '#a98be0' : '#dfe6f7', 0, 0, 0, .11, .24 + (i % 2) * .1, .08, .02, .02, [.25, 0, 0])); } });
  },
  eclipse(g, m) {
    g.b('#15111f', 0, -.95, 0, 2 * m - .46, .6, 2 * m - .46);
    cotes(g, m, (h, m, s, L) => { h.t('#1d182b', 0, -.95, m, L + .9, .3, .6, L + .85, .5); const n = Math.round(L / .62); // éclats d'obsidienne, braise dans les fentes, phases de la lune
      h.b('#ff7a3a', 0, -.5, m, L + .2, .32, .36); for (let i = 0; i < n; i++) { const w = L / n, x = -L / 2 + (i + .5) * w, a = h2(i, s + 5); h.t(['#2b2440', '#231d35', '#372e52'][(i + s) % 3], x, -.75, m, w * .93, .66 + a * .1, .58, w * .8, .38, [0, (a - .5) * .12, 0]); }
      const p = Math.max(1, Math.round(L / 1.6)); for (let i = 0; i < p; i++) { const x = -L / 2 + (i + .5) * L / p, d = (i - (p - 1) / 2) / p; h.c('or', x, .0, m, .19, .17, .05, 10).c('#15111f', x + d * .22, .045, m, .13, .12, .02, 10); } });
    coins(g, m, k => { k.t('#231d35', 0, -.95, 0, .96, .92, .96, .74, .74, [0, PI / 4, 0]); for (let i = 0; i < 10; i++) { const a = i / 10 * PI * 2; k.dans(0, .02, 0, 1, a, q => q.c(i % 2 ? '#ff7a3a' : 'or', 0, 0, .3, .055, .004, i % 2 ? .16 : .24, 4, [PI / 2, 0, 0])); } k.c('or', 0, -.03, 0, .34, .33, .08, 14).s('#15111f', 0, .1, 0, .27, 1, .62, 1, 1); });
  },
};

// Les pièces en os : mêmes tailles et mêmes chapeaux que les vraies, pour se lire d'un coup d'œil. `u` = outils de modeles.js ; k.o = le fond des yeux
const vertebres = (g, k, y, n, r) => { for (let i = 0; i < n; i++) g.c(k.a, 0, y + i * .1, 0, r, r * .85, .065, 7).c(k.b, 0, y + .065 + i * .1, 0, r * .6, r * .6, .035, 6).b(k.a, 0, y + .012 + i * .1, 0, r * 2.9, .035, .05); };
const cotesP = (g, k, y, n, r, pas = .1) => { for (let i = 0; i < n; i++) g.pose(new THREE.TorusGeometry(r[i] ?? r[r.length - 1], .024, 4, 9), k.a, 0, y + i * pas, .02, [PI / 2 + .22, 0, 0], 1, .82, 1); };
const OS = {
  P: (g, k, v, u) => { u.socle(g, k, .27); vertebres(g, k, .2, 2, .085); g.c(k.d, 0, .4, 0, .14, .1, .05, 8); crane(g, k, .6, .17); },
  C: (g, k, v, u) => { u.socle(g, k, .32); for (let i = 0; i < 5; i++) g.dans(0, .2 + i * .1, -.05 + Math.sin(i * .75) * .05, 1, 0, q => q.c(k.a, 0, 0, 0, .15 - i * .012, .13 - i * .01, .075, 7).c(k.b, 0, .07, 0, .09, .09, .035, 6).t(k.d, 0, 0, -.17, .05, .16, .1, .02, .03, [-.7, 0, 0]), .18); // crâne de cheval sur ses vertèbres
    g.t(k.a, 0, .62, .05, .23, .17, .27, .18, .22, [.35, 0, 0]).t(k.a, 0, .56, .26, .2, .13, .34, .12, .3, [.55, 0, 0]).t(k.a, 0, .47, .2, .13, .08, .33, .12, .3, [.62, 0, 0]).b(k.b, 0, .4, .4, .1, .05, .06, [.55, 0, 0]); for (const s of [-1, 1]) g.s(k.o, s * .1, .7, .15, .055, .6, 1, 1).s(k.o, s * .05, .56, .42, .026).t(k.a, s * .07, .78, 0, .05, .13, .05, .015, .015); },
  F: (g, k, v, u) => { u.socle(g, k, .31); g.c(k.d, 0, .2, 0, .2, .07, .4, 8); cotesP(g, k, .3, 3, [.21, .19, .16]); crane(g, k, .72, .145); g.b(k.e, 0, .8, 0, .36, .07, .27);
    for (const s of [-1, 1]) g.t(k.d, 0, .86, s * .1, .36, .16, .07, .5, .07).t(k.d, 0, 1.02, s * .1, .5, .3, .07, .03, .04).b(k.a, 0, .9, s * .145, .055, .27, .03).b(k.a, 0, 1, s * .145, .22, .055, .03); g.b(k.b, 0, .86, 0, .3, .12, .1);
    os(g, k.a, [.3, .1, .06], [.3, 1.02, .06], .03); const q = [[.3, 1.06], [.33, 1.24], [.44, 1.28], [.51, 1.19], [.46, 1.09], [.39, 1.12]]; for (let i = 0; i < 5; i++) g.l(k.a, [q[i][0], q[i][1], .06], [q[i + 1][0], q[i + 1][1], .06], .034, .034, 5); },
  T: (g, k, v, u) => { u.socle(g, k, .34); g.c(k.b, 0, .2, 0, .17, .17, .45, 8); u.cercle(8, .2, (x, z) => os(g, k.a, [x, .24, z], [x, .56, z], .045)); g.c(k.d, 0, .39, 0, .245, .245, .05, 8).c(k.a, 0, .62, 0, .23, .29, .09, 8).c(k.b, 0, .68, 0, .2, .2, .05, 8); u.cercle(6, .235, (x, z, a) => g.t(k.a, x, .69, z, .13, .16, .09, .08, .06, [0, a, 0])); g.dans(0, .42, .2, 1, 0, q => crane(q, k, .03, .1)); }, // une tour de fémurs
  D: (g, k, v, u) => { g.c(k.b, 0, 0, 0, .35, .335, .08, 9).c(k.d, 0, .08, 0, .32, .12, .42, 10); u.cercle(9, .245, (x, z) => g.l(k.a, [x * 1.38, .07, z * 1.38], [x * .56, .5, z * .56], .036, .024, 5)); g.c(k.e, 0, .49, 0, .135, .135, .045, 9); cotesP(g, k, .56, 2, [.11, .135], .07); g.c(k.d, 0, .53, 0, .06, .1, .17, 8);
    for (const s of [-1, 1]) os(g, k.a, [s * .13, .68, .04], [s * .3, .54, .1], .024); g.c(k.a, 0, .69, 0, .05, .05, .06, 6); crane(g, k, .87, .14); u.cercle(7, .125, (x, z) => g.c(k.e, x, .95, z, .035, .02, .1, 4).s(k.a, x, 1.08, z, .045)); g.s(k.d, 0, 1.03, 0, .07, 1, 1.3, 1); }, // robe de longues côtes
  R: (g, k, v, u) => { g.t(k.b, 0, 0, 0, .74, .1, .74, .7, .7).t(k.e, 0, .1, 0, .66, .05, .66, .62, .62).t(k.d, 0, .15, -.13, .68, .62, .34, .54, .22).t(k.b, 0, .15, .03, .5, .56, .34, .34, .24); for (let i = 0; i < 4; i++) for (const s of [-1, 1]) g.l(k.a, [s * .02, .3 + i * .12, .215 - i * .02], [s * (.23 - i * .012), .34 + i * .12, .06], .034, .03, 5); g.t(k.a, 0, .24, .2, .08, .5, .06, .06, .05, [-.14, 0, 0]);
    for (const s of [-1, 1]) os(g, k.a, [s * .2, .76, .06], [s * .36, .42, .16], .045); for (const s of [-1, 1]) g.dans(s * .24, .8, 0, 1, s * .5, q => crane(q, k, 0, .1)); g.c(k.a, 0, .72, 0, .07, .07, .1, 6); crane(g, k, .95, .165); u.coiffeRoi(g, k, v); }, // deux petits crânes aux épaules
};
// Le corbeau apprivoisé, tourné vers +z, les pattes en (0, 0, 0). Chaque plume est un losange à arête, posé le long de `dir`, bombé vers `haut`. `PIECES` : [modèle, place], assemblées et animées par `vitCorbeau` (game.js)
const V = (x, y, z) => new THREE.Vector3(x, y, z), NOIRS = ['#3a3962', '#48467c', '#3d5088', '#584a94', '#3b6488', '#434170'];
const plume = (g, coul, a, dir, haut, L, l) => { const d = dir.clone().normalize(), h = haut.clone().addScaledVector(d, -haut.dot(d)).normalize(), c = d.clone().cross(h), pt = (u, v, w) => a.clone().addScaledVector(d, u * L).addScaledVector(c, v * l / 2).addScaledVector(h, w * l), A = pt(0, 0, 0), B = pt(.62, 1, 0), C = pt(1, 0, -.04), D = pt(.62, -1, 0), M = pt(.55, 0, .16), q = new THREE.BufferGeometry();
  q.setAttribute('position', new THREE.Float32BufferAttribute([A, B, M, B, C, M, C, D, M, D, A, M, A, C, B, A, D, C].flatMap(v => [v.x, v.y, v.z]), 3)); g.pose(q, coul, 0, 0, 0); }, teinte = n => NOIRS[Math.floor((Math.sin(n * 91.7) * .5 + .5) * 5.99)];
const DOS = [[.33, -.36, .05], [.36, -.26, .13], [.39, -.1, .195], [.44, .06, .21], [.55, .14, .165], [.66, .15, .115], [.74, .14, .07]]; // le corps : [y, z, rayon], de la queue au cou
const CORBEAU = {
  pattes: g => { const P = '#5d5246'; for (const s of [-1, 1]) { g.l(P, [s * .09, .02, .02], [s * .1, .24, -.03], .02, .024, 6); for (const [a, l] of [[-.5, .13], [0, .15], [.5, .13], [Math.PI, .1]]) { const x = Math.sin(a) * l, z = Math.cos(a) * l; g.l(P, [s * .09, .02, .02], [s * .09 + x, .016, .02 + z], .018, .012, 5).l('#25212b', [s * .09 + x, .016, .02 + z], [s * .09 + x * 1.3, .002, .02 + z * 1.3], .011, .002, 4); } } },
  corps: g => { g.tube('#26253c', DOS.map(([y, z]) => [0, y, z]), DOS.map(d => d[2]), 10); let n = 0;
    for (let k = 10; k >= 0; k--) { const f = .6 + k * .46, m = Math.min(5, Math.floor(f)), u = f - m, [y0, z0, r0] = DOS[m], [y1, z1, r1] = DOS[m + 1], c = V(0, y0 + (y1 - y0) * u, z0 + (z1 - z0) * u), r = r0 + (r1 - r0) * u, T = V(0, y0 - y1, z0 - z1).normalize(), U = V(1, 0, 0), W = T.clone().cross(U), N = Math.round(6 + r * 34); // de la tête vers la queue, les rangées se recouvrent
      for (let i = 0; i < N; i++) { const a = (i + (k % 2) / 2) / N * Math.PI * 2, o = U.clone().multiplyScalar(Math.cos(a)).addScaledVector(W, Math.sin(a)), L = .11 + r * .32; plume(g, teinte(++n), c.clone().addScaledVector(o, r * .97), T.clone().addScaledVector(o, .1 + .1 * Math.abs(Math.sin(n * 7))), o, L, .06 + r * .3); } }
    for (const s of [-1, 1]) for (let i = 0; i < 7; i++) { const a = i / 7 * Math.PI * 2, o = V(Math.cos(a), 0, Math.sin(a)); plume(g, teinte(++n), V(s * .1, .32, -.02).addScaledVector(o, .06), V(-o.x * .2, -1, -o.z * .2), o, .16, .08); } // les culottes
    g.pose(new THREE.TorusGeometry(.135, .016, 4, 12), 'rouge', 0, .645, .155, [1.5, 0, 0]).l('rouge', [0, .63, .29], [0, .57, .325], .012, .012, 4).c('rouge', 0, .5, .335, .062, .062, .03, 9, [1.3, 0, 0]).c('or', 0, .506, .352, .034, .034, .016, 5, [1.3, 0, 0]); },
  queue: g => { for (const k of [4, -4, 3, -3, 2, -2, 1, -1, 0]) { const a = k * .085; plume(g, NOIRS[Math.abs(k) % 3], V(k * .008, -.012 * Math.abs(k), 0), V(Math.sin(a), -.38, -Math.cos(a)), V(k * .06, 1, -.3), .46 - Math.abs(k) * .022, .1); } for (let i = -3; i <= 3; i++) plume(g, teinte(i + 40), V(i * .025, .03 - Math.abs(i) * .012, .04), V(i * .05, -.34, -1), V(i * .12, 1, -.2), .2, .085); },
  tete: g => { const B = '#4b4753', BO = '#38343f'; g.tube('#26253c', [[0, -.08, -.02], [0, .02, 0], [0, .1, .01], [0, .17, .01], [0, .215, 0]], [.09, .115, .13, .105, .03], 9); let n = 70;
    g.tube(B, [[0, .085, .1], [0, .095, .2], [0, .085, .3], [0, .055, .375], [0, .015, .405]], [.06, .05, .036, .02, .004], 7).tube(BO, [[0, .05, .1], [0, .045, .2], [0, .035, .31]], [.042, .03, .006], 6);
    for (let k = 4; k >= 0; k--) { const e = [.2, .165, .12, .06, 0][k === 4 ? 0 : 4 - k], r = [.05, .1, .128, .13, .122][k === 4 ? 0 : 4 - k], N = [6, 9, 12, 13, 13][k === 4 ? 0 : 4 - k]; for (let i = 0; i < N; i++) { const a = (i + (k % 2) / 2) / N * Math.PI * 2, o = V(Math.sin(a), 0, Math.cos(a)); if (o.z > .72 && e < .15 && e > .02) continue; // la place du bec
      plume(g, teinte(++n), V(o.x * r, e, o.z * r + .005), V(o.x * .25, -.55, o.z * .25 - .75), V(o.x, .35, o.z), .115, .07); } }
    for (let i = -4; i <= 4; i++) plume(g, teinte(++n), V(i * .024, .015 - Math.abs(i) * .004, .1), V(i * .07, -1, .22), V(i * .15, .1, 1), .15 - Math.abs(i) * .008, .05); // la barbe du cou
    for (const s of [-1, 0, 1]) plume(g, NOIRS[1], V(s * .03, .145 - Math.abs(s) * .02, .1), V(s * .12, -.1, 1), V(s * .6, 1, 0), .13, .035); for (const s of [-1, 1]) plume(g, NOIRS[3], V(s * .075, .17, .11), V(s * .25, .12, -1), V(s, .8, 0), .13, .05); }, // moustaches du bec et sourcils
  yeux: g => { for (const s of [-1, 1]) g.s('#e8a23a', s * .106, 0, .085, .027, .7, 1, 1, 1).s('#0d0a12', s * .117, 0, .091, .019, .7, 1, 1, 1).s('#ffffff', s * .129, .01, .097, .006); },
  // o : 0 repliée contre le flanc, 1 grande ouverte. Mêmes facettes dans le même ordre : `vitCorbeau` glisse de l'une à l'autre
  aile: (s, o) => g => { const m = (a, b) => V(...a).multiplyScalar(1 - o).addScaledVector(V(...b), o), X = v => V(v.x * s, v.y, v.z), P = [m([0, .02, .05], [0, .01, .04]), m([.045, -.07, -.1], [.2, .03, -.05]), m([.06, -.04, .09], [.44, .04, .05]), m([.06, -.1, -.1], [.62, .03, 0])], sur = (a, b, u) => P[a].clone().lerp(P[b], u), H = m([1, .28, 0], [0, 1, 0]);
    const met = (n, a, plie, ouvre, e, L, l) => { const d = m(plie, ouvre).normalize(); plume(g, NOIRS[n % 6], X(a.addScaledVector(H, e)), X(d), X(H), L, l); };
    for (let i = 0; i < 3; i++) g.l('#26253c', X(P[i]).toArray(), X(P[i + 1]).toArray(), .034 - i * .006, .03 - i * .007, 5);
    for (let i = 8; i >= 0; i--) { const u = i / 8, a = .16 + u * 1.2; met(i % 3, sur(2, 3, u), [-.05, -.3 - u * .06, -1], [Math.sin(a), 0, -Math.cos(a)], .004 + (8 - i) * .003, .44 + Math.sin(u * 2.6) * .1, .085); } // rémiges, de la pointe vers le corps
    for (let i = 6; i >= 0; i--) { const u = i / 6; met((i + 1) % 3, sur(1, 2, u), [-.04, -.42 + u * .1, -1], [.02 + u * .14, 0, -1], .022 + (6 - i) * .003, .33, .095); }
    for (let i = 4; i >= 0; i--) { const u = i / 4; met(i + 2, sur(0, 1, u), [-.03, -.5, -1], [0, 0, -1], .034 + (4 - i) * .002, .27, .1); }
    for (let i = 9; i >= 0; i--) { const u = i / 9; met(i * 5 + 1, u < .5 ? sur(0, 2, u * 2) : sur(2, 3, u * 2 - 1), [-.03, -.62, -1], [u * .5, 0, -1], .048, .19, .085); }
    for (let i = 9; i >= 0; i--) { const u = i / 9; met(i * 7 + 3, (u < .5 ? sur(0, 2, u * 2) : sur(2, 3, u * 2 - 1)).add(m([0, .02, .02], [0, 0, .025])), [-.02, -.75, -1], [u * .4, 0, -1], .058, .12, .07); } },
};
const PIECES = { pattes: [CORBEAU.pattes, [0, 0, 0]], corps: [CORBEAU.corps, [0, 0, 0]], queue: [CORBEAU.queue, [0, .37, -.3]], tete: [CORBEAU.tete, [0, .72, .15]], yeux: [CORBEAU.yeux, [0, .84, .15]], ga: [CORBEAU.aile(-1, 0), [-.16, .56, .06]], dr: [CORBEAU.aile(1, 0), [.16, .56, .06]] };
CORBEAU.PIECES = PIECES;
return { BORDS, OS, CORBEAU };
})();
