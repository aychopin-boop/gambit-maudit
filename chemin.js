// Le chemin entre les rois : tracé tiré au sort (toujours le même pour une même graine) et dessin de la carte au trésor. Pas de texte ici : il est dans game.js.
// Quatre actes, un parchemin et un pays par acte. Sept colonnes : combat, deux étapes au choix, combat, deux étapes au choix, roi. Les combats ne s'évitent pas, on choisit seulement contre qui.
// Une étape = { t : roi | garde | marche | feu | coffre | mystere | troc | camp, r : numéro du roi ou de l'adversaire (1 et plus, `Core.GARDES`), v : étapes suivantes possibles }. `cols.acte` : 0 à 3
const Chemin = (() => {
const L = 1800, H = 860, SUITE = 370, REPLI = 30; // SUITE : le bout de carte caché, à droite ; REPLI : ce qu'il glisse sous la carte
const des = g => () => { g = (g + 0x6d2b79f5) | 0; let t = Math.imul(g ^ g >>> 15, 1 | g); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const bat = (l, d) => l.map(x => [d(), x]).sort((a, b) => a[0] - b[0]).map(x => x[1]);
const N = 7, ADV = [[1, 4, 5], [2, 6, 7], [3, 8, 9], [10, 11, 12]]; // N : colonnes d'un acte ; ADV : les adversaires de chaque acte
function genere(graine, acte = 0) {
  const d = des(graine + acte * 7919), G = bat(ADV[acte], d), combat = l => l.map((r, i) => ({ t: 'garde', r, v: i ? [1, 2] : [0, 1] })), trois = (l, v) => l.map((t, i) => ({ t, v: v(i) })), croise = i => i === 1 ? [1, d() < .5 ? 0 : 2].sort() : [i, 1].sort();
  const fin = bat(['feu', 'camp'], d); fin.splice(1, 0, 'marche'); // le marchand au milieu, juste avant le roi : on peut toujours l'atteindre
  const cols = [combat([G[0], G[1]]), trois(bat(['mystere', 'coffre', 'camp'], d), croise), trois(bat(['feu', 'troc', 'mystere'], d), i => i === 1 ? [0, 1] : [i / 2]), combat(bat([G[2], G[d() < .5 ? 0 : 1]], d)), trois(bat(['coffre', 'troc', 'mystere'], d), croise), trois(fin, () => [0]), [{ t: 'roi', r: acte, v: [] }]];
  cols.acte = acte; return cols;
}
// Le dernier château, ajouté au bout du quatrième acte quand le secret est trouvé (`Core.ARMES`)
const secret = cols => { cols[N - 1][0].v = [0]; cols.push([{ t: 'roi', r: 4, v: [] }]); return cols; };
const jeu = (c, i, k) => { const v = Math.sin(c * 41.3 + i * 17.7 + k * 7.1) * 43758.5; return (v - Math.floor(v) - .5) * 2; }; // petit décalage, pour que rien ne soit aligné
const ecart = (cols, i, n) => (i - (n - 1) / 2) * (n === 2 ? 250 : 203), place = (cols, c, i) => { const n = cols[Math.min(c, cols.length - 1)].length, s = c + (cols.acte || 0) * 10; return c >= N ? [L + 178, 452] : n === 1 ? [300 + c * 212, 452] : [300 + c * 212 + jeu(s, i, 0) * 16, 452 + ecart(cols, i, n) + jeu(s, i, 1) * 17]; };
const entrees = cols => [{ v: cols[0].map((_, i) => i) }]; // les premiers sentiers, depuis l'arrivée du voyageur
// Un sentier qui serpente entre deux étapes : une suite de points. c = -1 : l'arrivée du voyageur, depuis le bord de la carte
function sentier(cols, c, i, j) {
  const a = c < 0 ? DEPART : place(cols, c, i), b = place(cols, c + 1, j), x = b[0] - a[0], y = b[1] - a[1], P = 34, h = k => jeu(c + 2 + (cols.acte || 0) * 10, i * 3 + j, k), n = Math.hypot(x, y) > 230 ? 1.5 : 1, A = (19 + h(3) * 5) * (h(4) < 0 ? -1 : 1), g = u => { const w = u * u * (3 - 2 * u); return [a[0] + x * u, a[1] + y * w]; };
  return Array.from({ length: P + 1 }, (_, k) => { const u = k / P, p = g(u), q = g(Math.min(1, u + .02)), r = g(Math.max(0, u - .02)), dx = q[0] - r[0], dy = q[1] - r[1], m = Math.hypot(dx, dy), o = A * Math.sin(u * 6.2832 * n) * Math.min(1, 5 * u, 5 * (1 - u)); return [p[0] - dy / m * o, p[1] + dx / m * o]; });
}
// Le trajet du pion, qui suit le sentier. Autour d'un château, il prend la route ronde jusqu'à la porte (au sud-ouest) ; il en repart de la même façon
const ROND = 92, PORTE = Math.PI * .75, rond = ([x, y], a) => [x + Math.cos(a) * ROND, y + Math.sin(a) * ROND];
function trajet(cols, c, i, j) {
  const l = sentier(cols, c, i, j), tour = (p, a, b) => { const n = Math.max(2, Math.ceil(Math.abs(b - a) / .2)); return Array.from({ length: n + 1 }, (_, k) => rond(p, a + (b - a) * k / n)); }, loin = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1]), angle = (p, q, bas) => { const a = Math.atan2(p[1] - q[1], p[0] - q[0]); return a < bas ? a + 6.2832 : a; };
  if (c >= 0 && cols[c].length === 1) { const p = place(cols, c, i); while (loin(l[0], p) < ROND) l.shift(); l.unshift(...tour(p, PORTE, angle(l[0], p, -1.7))); }
  if (cols[c + 1].length === 1) { const p = place(cols, c + 1, j); while (loin(l[l.length - 1], p) < ROND) l.pop(); l.push(...tour(p, angle(l[l.length - 1], p, 0), PORTE)); }
  return l;
}
let ACTE = 0; /* le parchemin en cours de dessin */ const RIV = [406, 1042, 618, 1254], riviere = y => RIV[ACTE] + 26 * Math.sin(y / 88 + .6 + ACTE) + 10 * Math.sin(y / 37), pays = x => x > L - 175 ? Math.min(3, ACTE + 1) : ACTE; // au bord droit, le pays suivant commence
const ROSE = [1688, 764], OR = [124, 142], DEPART = [112, 772], TITRE = [900, 74, 330, 62]; // places gardées libres : rose des vents, tas d'or, titre
// Tout ce qui décore la carte, loin des étapes et des sentiers. `relief` : figurines posées dessus (carte.js) ; le reste est dessiné à l'encre
const RELIEFS = [['ferme', 'moulin', 'ble', 'ble', 'meule', 'pommier'], ['mort', 'champi', 'mort', 'roseau', 'cabane', 'champi'], ['mont', 'sapin', 'mont', 'sapin', 'sapin', 'glacon'], ['tente', 'manege', 'mat', 'tente', 'ballons', 'mat']], TAILLES = { mont: 66, ferme: 58, moulin: 54, tente: 58, manege: 60, cabane: 54, pommier: 44, mort: 44, sapin: 38, champi: 42, ble: 34, meule: 36, roseau: 40, glacon: 38, mat: 44, ballons: 40 };
function decor(cols) {
  ACTE = cols.acte; if (cols.length === N && ACTE === 3) { cols = secret([...cols.slice(0, N - 1), [{ ...cols[N - 1][0] }]]); cols.acte = 3; } // la place du dernier sentier est gardée libre : rien ne bouge quand il apparaît
  const d = des(23 + ACTE * 31), l = [], routes = []; for (let c = -1; c < cols.length - 1; c++) (c < 0 ? entrees(cols) : cols[c]).forEach((e, i) => { for (const j of e.v) for (const p of sentier(cols, c, i, j)) routes.push(p); });
  const cases = cols.flatMap((q, c) => q.map((e, i) => [...place(cols, c, i), e.t === 'roi' ? 112 : 56])); cases.push([...DEPART, 58]);
  const libre = (x, y, r, haut) => x > 40 + r && x < L - 40 - r && y > 36 + r * .7 && y < H - 34 - r * .6 && Math.abs(x - riviere(y)) > r + 26 && !(Math.abs(x - TITRE[0]) < TITRE[2] + r && y - haut < TITRE[1] + TITRE[3]) && Math.hypot(x - ROSE[0], y - ROSE[1]) > 92 + r && Math.hypot(x - OR[0], y - OR[1]) > 84 + r
    && routes.every(([a, b]) => Math.hypot(a - x, (b > y ? b - y : (y - b) * r / (r + haut))) > r + 13) && cases.every(([a, b, q]) => Math.hypot(a - x, b > y ? b - y : (y - b) * (q + r) / (q + r + haut)) > q + r) && l.every(q => Math.hypot(q.x - x, q.y - y) > r + q.r);
  const n = [0, 0, 0, 0]; for (let k = 0; k < 5200; k++) { const x = d() * L, y = d() * H, p = pays(x), max = p === ACTE ? 34 : 5, t = RELIEFS[p][n[p] % 6], s = .85 + d() * .3, r = TAILLES[t] * s; if (n[p] < max && libre(x, y, r * .86, r * .5)) { l.push({ k: t, x, y, s, r, p, a: d(), relief: 1 }); n[p]++; } else if (n[p] < max && k % 90 === 89) n[p]++; }
  for (let k = 0; k < 1500 && l.length < 150; k++) { const x = d() * L, y = d() * H; if (libre(x, y, 15, 0)) l.push({ k: Math.floor(d() * 3), x, y, s: .8 + d() * .5, r: 17, p: pays(x), a: d() }); }
  return l;
}
const voie = (o, fil, e, SEPIA, C) => { o.t(fil(e.l), 25, SEPIA).t(fil(e.l), 20, '#e2c593'); if (e.pris) o.t(fil(e.t), 9, C.rougeO).t(fil(e.t), 5.500, C.rouge); else { o.g.setLineDash([11, 13]); o.t(fil(e.l), 4.500, '#8a5328'); o.g.setLineDash([]); } };
// Le bout caché : la nuit, des étoiles, un château et son reflet dans un lac noir. Mêmes coordonnées que la carte ; il commence `REPLI` avant son bord
function dessineSuite(cv, cols, pas) {
  const I = Illustrations, k = cv.width / (SUITE + REPLI), g = cv.getContext('2d'), o = I.outil(g), C = I.C, SEPIA = '#4a2f3a', d = des(19), X = L - REPLI, F = L + SUITE, n = v => v.toFixed(1); g.setTransform(k, 0, 0, k, -X * k, 0); g.globalAlpha = 1; g.setLineDash([]);
  const q = g.createLinearGradient(X, 0, F, 0); q.addColorStop(0, '#b98d58'); q.addColorStop(.3, '#c9a578'); q.addColorStop(.75, '#a98b86'); q.addColorStop(1, '#7d6470'); g.fillStyle = q; g.fillRect(X, 0, SUITE + REPLI, H);
  for (let i = 0; i < 34; i++) { const x = X + 60 + d() * SUITE, y = d() * H, r = 50 + d() * 110, c = ['#4a3f73', '#6a3f63', '#2f3a5c'][Math.floor(d() * 3)], v = g.createRadialGradient(x, y, r * .2, x, y, r); v.addColorStop(0, c + '44'); v.addColorStop(.8, c + '2a'); v.addColorStop(1, c + '00'); g.fillStyle = v; g.beginPath(); g.arc(x, y, r, 0, 6.3); g.fill(); }
  for (let i = 0; i < 520; i++) { g.fillStyle = d() < .6 ? '#4a2f3a' : '#f3dfc0'; g.globalAlpha = .05 + d() * .12; g.fillRect(X + d() * (SUITE + REPLI), d() * H, 2 + d() * 14, 1.5); } g.globalAlpha = 1;
  const [cx, cy] = place(cols, N, 0); o.f(I.cer(cx, cy, 152), '#3d3a5c', 0, 0); for (let i = 0; i < 15; i++) { const a = i / 15 * 6.283 + d() * .2, R = 118 + d() * 24; o.t(`M${n(cx + Math.cos(a) * R - 12)} ${n(cy + Math.sin(a) * R)}q6 -5 12 0t12 0`, 2.2, '#8f8cb8'); } // le lac noir
  for (let i = 0; i < 26; i++) { const x = L + 24 + d() * (SUITE - 90), y = 66 + d() * (H - 132); if (Math.hypot(x - cx, y - cy) > 176 && !(x < cx && Math.abs(y - cy) < 60)) o.a(x, y, .5 + d() * .8, d(), p => p.f(I.astre(0, 0, 9, .3, 4), i % 3 ? '#f3dfb0' : '#d9a336', 0, 0)); }
  o.a(cx + 60, 128, 1, .3, p => p.f('M-8 -44A44 44 0 1 0 34 22A36 36 0 1 1 -8 -44Z', '#f3dfb0', 3, 0)); // la lune
  const fil = l => l.map((p, i) => (i ? 'L' : 'M') + n(p[0]) + ' ' + n(p[1])).join(''), e = { l: sentier(cols, N - 1, 0, 0).filter(p => Math.hypot(p[0] - cx, p[1] - cy) > ROND - 10), t: trajet(cols, N - 1, 0, 0), pris: pas.length > N };
  o.t(I.cer(cx, cy, ROND), 25, SEPIA).t(I.cer(cx, cy, ROND), 20, '#c9a890').f(I.cer(cx, cy, ROND - 12), '#6f6488', 2.5, 0); voie(o, fil, e, '#6a4020', C);
  const v = g.createLinearGradient(X, 0, X + 150, 0); v.addColorStop(0, '#6a3a1290'); v.addColorStop(1, '#6a3a1200'); g.fillStyle = v; g.fillRect(X, 0, 150, H); for (const [y, h] of [[0, 26], [H - 26, 26]]) { g.fillStyle = '#3a1f2055'; g.fillRect(X, y, SUITE + REPLI, h); }
  o.t(`M${X} 24H${F - 30}V${H - 24}H${X}`, 5, SEPIA).t(`M${X} 40H${F - 46}V${H - 40}H${X}`, 2, SEPIA); let fr = ''; for (let x = L; x < F - 60; x += 20) fr += `M${x} 40l5 -9l5 9M${x} ${H - 40}l5 9l5 -9`; for (let y = 60; y < H - 60; y += 20) fr += `M${F - 46} ${y}l9 5l-9 5`; o.t(fr, 2, SEPIA); for (const y of [32, H - 32]) o.f(I.astre(F - 38, y, 17, .5, 4), 'or', 3, 0);
}
// Le parchemin. `titre` et `police` : le cartouche. Quatre pays (champs, marais, neige, fête foraine), la rivière, les sentiers, et en rouge le chemin déjà fait
function dessine(cv, cols, pas, deco, titre, police, sens = 'ltr') {
  const I = Illustrations, k = cv.width / L, g = cv.getContext('2d'), o = I.outil(g), C = I.C, SEPIA = '#6a4020', n = v => v.toFixed(1), d = des(7 + cols.acte); ACTE = cols.acte; g.setTransform(k, 0, 0, k, 0, 0); g.globalAlpha = 1; g.setLineDash([]);
  const q = g.createLinearGradient(0, 0, L, H); q.addColorStop(0, '#ecd09a'); q.addColorStop(.5, '#f7e5b8'); q.addColorStop(1, '#e6c78a'); g.fillStyle = q; g.fillRect(0, 0, L, H);
  // Lavis de chaque pays : des taches d'aquarelle qui se recouvrent
  const LAVIS = [['#b7ad3e', '#8fa244', '#d8b84a'], ['#5f8a56', '#7a8f3c', '#4f7a70'], ['#8fc0d6', '#b9dbe6', '#6f9fc0'], ['#c0608a', '#8a5aa8', '#d88a4a']];
  for (let i = 0; i < 95; i++) { const bout = i % 9 === 8, p = bout ? Math.min(3, ACTE + 1) : ACTE, x = bout ? L - 60 + (d() - .5) * 200 : d() * (L - 200), y = d() * H, r = 60 + d() * 130, c = LAVIS[p][Math.floor(d() * 3)], v = g.createRadialGradient(x, y, r * .2, x, y, r); v.addColorStop(0, c + '30'); v.addColorStop(.8, c + '22'); v.addColorStop(1, c + '00'); g.fillStyle = v; g.beginPath(); for (let a = 0; a < 12; a++) { const w = r * (.8 + d() * .2); g.lineTo(x + Math.cos(a / 12 * 6.283) * w, y + Math.sin(a / 12 * 6.283) * w * .8); } g.closePath(); g.fill(); }
  for (let i = 0; i < 2200; i++) { g.fillStyle = d() < .5 ? '#a9793a' : '#fff6da'; g.globalAlpha = .05 + d() * .13; g.fillRect(d() * L, d() * H, 2 + d() * 14, 1.5); } g.globalAlpha = 1;
  for (const [x, y, r] of [[700, 700, 62], [1290, 150, 48]]) { g.strokeStyle = '#8a5a2b33'; g.lineWidth = 7; g.beginPath(); g.arc(x, y, r, .4, 5.9); g.stroke(); g.lineWidth = 2; g.beginPath(); g.arc(x + 2, y + 1, r + 7, 1, 5); g.stroke(); } // ronds de chope
  for (const x of [L / 4, L / 2, L * 3 / 4]) { const v = g.createLinearGradient(x - 16, 0, x + 16, 0); v.addColorStop(0, '#7a481800'); v.addColorStop(.48, '#7a481830'); v.addColorStop(.52, '#fff8dc66'); v.addColorStop(1, '#fff8dc00'); g.fillStyle = v; g.fillRect(x - 16, 0, 32, H); }
  // La rivière
  const eau = (dx = 0) => { let s = ''; for (let y = -10; y <= H + 10; y += 12) s += (s ? 'L' : 'M') + n(riviere(y) + dx) + ' ' + y; return s; };
  g.lineCap = 'round'; o.t(eau(), 43, SEPIA).t(eau(), 37, '#8fbfc4').t(eau(-5), 20, '#a9d3d2'); for (let i = 0; i < 34; i++) { const y = 20 + i * 25, x = riviere(y) + (d() - .5) * 20; o.t(`M${n(x - 8)} ${y}q4 -5 8 0t8 0`, 2.2, '#4f8791'); }
  // Petits dessins à l'encre
  const FIN = [[p => p.t('M-9 8Q-8 -4 -13 -10M0 9V-13M9 8Q8 -4 13 -10', 2.6, '#8a6a1e'), p => p.t('M-17 -6H17M-14 1H20M-19 8H15', 2.2, '#a5803a'), p => p.t('M-12 6Q0 -12 12 6', 2.4, '#7f8a34').t('M-3 -2V-12', 2, '#7f8a34')],
    [p => p.t('M-8 10V-10M0 10V-15M8 10V-8', 2.6, '#4f6a34').f(I.cer(0, -15, 3, 6), 'bois', 0, 0).f(I.cer(-8, -10, 3, 6), 'bois', 0, 0), p => p.t('M-18 0q5 -6 10 0t10 0t10 0M-10 8q5 -6 10 0t10 0', 2.3, '#4f7a70'), p => p.t('M-12 8Q-8 -8 0 -8Q8 -8 12 8', 2.3, '#5f6a34').f(I.cer(-3, -1, 1.8), I.ENCRE, 0, 0).f(I.cer(4, -1, 1.8), I.ENCRE, 0, 0)],
    [p => p.t('M0 -11V11M-9.500 -5.500L9.500 5.500M9.500 -5.500L-9.500 5.500', 2.3, '#5f8fae'), p => p.t('M-20 6Q-10 -8 0 4Q9 -6 20 6', 2.4, '#6a93ad'), p => p.f('M-13 9L0 -13L13 9Z', 'blanc', 2.4, 5)],
    [p => p.f(I.astre(0, 0, 11, .4), 'orC', 2.2, 0), p => { for (const [x, y, c] of [[-10, -4, 'rouge'], [3, -10, 'violet'], [9, 5, 'or'], [-3, 8, 'bleu']]) p.f(I.cer(x, y, 3.2), c, 0, 0); }, p => p.t('M-14 -8C-4 14 4 -14 14 8', 2.6, '#a8486a')]];
  for (const e of deco) if (!e.relief) o.a(e.x, e.y, e.s, (e.a - .5) * .3, FIN[e.p][e.k]);
  // Ombre dessinée sous chaque figurine : hachures à l'encre, comme sur les vieilles cartes
  for (const e of deco) if (e.relief) { g.save(); g.translate(e.x, e.y); g.scale(1, .62); g.beginPath(); g.arc(0, 0, e.r * .95, 0, 6.3); g.clip(); g.fillStyle = '#6a402026'; g.fillRect(-90, -90, 180, 180); for (let x = -120; x < 120; x += 9) o.t(`M${x} 90L${x + 60} -90`, 1.6, '#6a402055'); g.restore(); }
  const dehors = (cols, c, i, j) => { const ch = [c, c + 1].filter(k => k >= 0 && cols[k].length === 1).map(k => place(cols, k, 0)); return sentier(cols, c, i, j).filter(p => ch.every(q => Math.hypot(p[0] - q[0], p[1] - q[1]) > ROND - 10)); };
  // Les sentiers : bord d'encre, terre claire, empreintes ; un pont de planches au-dessus de la rivière
  const fil = l => l.map((p, i) => (i ? 'L' : 'M') + n(p[0]) + ' ' + n(p[1])).join(''), tous = []; for (let c = -1; c < cols.length - 1; c++) (c < 0 ? entrees(cols) : cols[c]).forEach((e, i) => { for (const j of e.v) tous.push({ l: dehors(cols, c, i, j), t: trajet(cols, c, i, j), pris: c < 0 ? pas[0] === j : pas[c] === i && pas[c + 1] === j, passe: c < pas.length - 1 }); }); tous.sort((a, b) => a.pris - b.pris);
  const chateaux = cols.flatMap((q, c) => q.length === 1 ? [[...place(cols, c, 0), q[0].r]] : []), cercle = r => chateaux.map(([x, y]) => I.cer(x, y, r)).join('');
  for (const e of tous) o.t(fil(e.l), 25, e.passe && !e.pris ? '#6a402050' : SEPIA); o.t(cercle(ROND), 25, SEPIA); for (const e of tous) o.t(fil(e.l), 20, '#ecd3a0'); o.t(cercle(ROND), 20, '#ecd3a0'); for (const [x, y, r] of chateaux) o.f(I.cer(x, y, ROND - 12), ['#c3bd5c', '#8c9a58', '#d3e6ea', '#c99ab8', '#6f6488'][r], 2.5, 0);
  for (const { l } of tous) for (let i = 1; i < l.length; i++) { const [x, y] = l[i], [a, b] = l[i - 1]; if (Math.abs(x - riviere(y)) < 27) { const an = Math.atan2(y - b, x - a); o.a(x, y, 1, an, p => p.f('M-5 -16H4V16H-5Z', 'bois', 2.5, 0)); } }
  for (const e of tous) if (e.pris) o.t(fil(e.t), 9, C.rougeO).t(fil(e.t), 5.500, C.rouge); else { g.setLineDash([11, 13]); g.lineCap = 'butt'; g.lineWidth = 4.500; g.strokeStyle = e.passe ? '#8a6a4a66' : '#8a5328'; g.stroke(new Path2D(fil(e.l))); g.setLineDash([]); }
  o.a(DEPART[0], DEPART[1], 1, 0, p => p.f(I.cer(0, 0, 34), '#ecd3a0', 3.5, 0).t(I.cer(0, 0, 26), 2, '#b8372f').f(I.astre(0, 0, 22, .45, 5), 'rouge', 2.5, 0)); // le point de départ
  // Bords brunis, cadre et frise
  const v = g.createRadialGradient(L / 2, H / 2, H * .62, L / 2, H / 2, L * .58); v.addColorStop(0, '#7a481800'); v.addColorStop(1, '#6a3a12a0'); g.fillStyle = v; g.fillRect(0, 0, L, H); for (const [x, y, w, h] of [[0, 0, L, 26], [0, H - 26, L, -26]]) { const e = g.createLinearGradient(0, y, 0, y + h); e.addColorStop(0, '#5a2e1090'); e.addColorStop(1, '#5a2e1000'); g.fillStyle = e; g.fillRect(x, Math.min(y, y + h), w, 26); }
  o.t(`M30 24H${L - 30}V${H - 24}H30Z`, 5, SEPIA).t(`M46 40H${L - 46}V${H - 40}H46Z`, 2, SEPIA); let fr = ''; for (let x = 60; x < L - 60; x += 20) fr += `M${x} 40l5 -9l5 9M${x} ${H - 40}l5 9l5 -9`; for (let y = 60; y < H - 60; y += 20) fr += `M46 ${y}l-9 5l9 5M${L - 46} ${y}l9 5l-9 5`; o.t(fr, 2, SEPIA);
  for (const x of [38, L - 38]) for (const y of [32, H - 32]) o.f(I.astre(x, y, 17, .5, 4), 'or', 3, 0);
  if (cols.length > N) for (const e of tous) if (e.l[e.l.length - 1][0] > L - 60) voie(o, fil, e, SEPIA, C); // le dernier sentier passe par-dessus le cadre
  // Rose des vents
  o.a(ROSE[0], ROSE[1], .92, .06, p => { p.t(I.cer(0, 0, 70), 3, SEPIA).t(I.cer(0, 0, 62), 1.6, SEPIA); for (let i = 0; i < 32; i++) { const a = i / 32 * 6.2832; p.t(`M${n(Math.sin(a) * 62)} ${n(Math.cos(a) * 62)}L${n(Math.sin(a) * 70)} ${n(Math.cos(a) * 70)}`, 1.6, SEPIA); } p.f(I.astre(0, 0, 54, .28, 4, .785), 'creme', 3, 0).f(I.astre(0, 0, 84, .2, 4), 'rouge', 4, 10).f(I.cer(0, 0, 11), 'or', 3.5, 0).f(I.astre(0, -96, 11, .4, 4), 'or', 2.5, 0); });
  // Le titre, sur un ruban
  const [x, y] = TITRE; g.font = `800 60px ${police}`; g.direction = sens; const w = Math.min(300, Math.max(150, g.measureText(titre).width / 2 + 26)); o.a(x, y, 1, 0, p => p.deux(p => p.f(`M${w - 34} -14L${w + 62} -20L${w + 38} 12L${w + 62} 44L${w - 34} 46Z`, 'rougeO', 4, 0)).f(`M${-w} -36C${-w / 2} -46 ${w / 2} -46 ${w} -36V32C${w / 2} 22 ${-w / 2} 22 ${-w} 32Z`, 'rouge', 5, 9).t(`M${-w + 12} -26C${-w / 2} -35 ${w / 2} -35 ${w - 12} -26M${-w + 12} 21C${-w / 2} 12 ${w / 2} 12 ${w - 12} 21`, 2.2, '#f0bc42'));
  g.textAlign = 'center'; g.textBaseline = 'alphabetic'; let t = 54; do g.font = `800 ${--t}px ${police}`; while (g.measureText(titre).width > w * 2 - 44); const m = g.measureText(titre), b = y - 7 + (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2; g.lineWidth = 7; g.lineJoin = 'round'; g.strokeStyle = '#4a130d'; g.strokeText(titre, x, b); g.fillStyle = '#ffeec2'; g.fillText(titre, x, b);
}
return { L, H, N, SUITE, REPLI, secret, dessineSuite, OR, DEPART, ROND, PORTE, genere, place, sentier, trajet, decor, dessine, des, bat };
})();
if (typeof module !== 'undefined') module.exports = Chemin;
