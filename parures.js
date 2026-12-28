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
return { BORDS, OS };
})();
