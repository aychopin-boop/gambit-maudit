// Affichage, commandes et interface. Les règles sont dans core.js : il modifie la partie d'un coup et raconte ce
// qui s'est passé dans `evts` ; ici, `raconte` rejoue ces événements un par un, puis `accorde` recale tout.
(() => {
'use strict';
const { CARTES, RELIQUES, ROIS, NOMS } = Core, M = Modeles, V3 = THREE.Vector3, $ = id => document.getElementById(id);
const CLE = 'gambit-v1', REGLAGES = 'gambit-reglages';
const lis = k => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } }, ecris = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} };
let cote = 0; const rel = c => c === cote ? 0 : 1; // cote : camp de celui qui regarde, toujours en bas de l'écran. rel : 0 = lui, 1 = en face
const lin = c => new THREE.Color(c).convertSRGBToLinear(), X = i => cote ? 3.5 - (i & 7) : (i & 7) - 3.5, Z = i => cote ? (i >> 3) - 3.5 : 3.5 - (i >> 3), h2 = (x, y) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); };
const reg = Object.assign({ muet: false, musique: true, volM: 50, volB: 50 }, lis(REGLAGES)); // volumes sur 100 ; 50 = le mélange d'origine
let noir = false, force = null; // force : couleur imposée pour les tests
 const COUL = c => noir ? 1 - c : c, CAMPS = c => M.CAMPS[COUL(c)];
let course = null, E = null, verrou = true, choisie = -1, carte = null, survol = -1, vitesse = 1;

// --- Scène : une table de taverne, la nuit
// Ombres : Three.js lit 17 fois la carte d'ombre pour chaque point de l'écran. Si les 4 coins sont d'accord (presque partout), on s'arrête là ; les 17 lectures ne servent qu'aux bords
{ const K = THREE.ShaderChunk, n = 'shadowmap_pars_fragment', i = K[n].indexOf('shadow = ('), j = K[n].indexOf('( 1.0 / 17.0 );', i); if (i > 0 && j > i) { const lu = s => s.replace(/texture2DCompare\(/g, 'litOmbre('), corps = lu(K[n].slice(i, j + 15)), c = (x, y) => `litOmbre( shadowMap, shadowCoord.xy + vec2( ${x}, ${y} ), shadowCoord.z )`;
  K[n] = K[n].slice(0, i) + `shadow = ( ${c('dx0', 'dy0')} + ${c('dx1', 'dy0')} + ${c('dx0', 'dy1')} + ${c('dx1', 'dy1')} ) * .25; if ( shadow > 0. && shadow < 1. ) { ${corps} }` + K[n].slice(j + 15);
  K[n] = K[n].replace('float getShadow(', 'float litOmbre( sampler2D m, vec2 uv, float z ) {\n#if __VERSION__ >= 300\nreturn step( z, unpackRGBAToDepth( textureLod( m, uv, 0. ) ) );\n#else\nreturn texture2DCompare( m, uv, z );\n#endif\n}\nfloat getShadow('); } }
const rendu = new THREE.WebGLRenderer({ canvas: $('vue'), antialias: true, powerPreference: 'high-performance' }); rendu.outputEncoding = THREE.sRGBEncoding; rendu.shadowMap.enabled = true; rendu.shadowMap.autoUpdate = false; rendu.shadowMap.type = THREE.PCFShadowMap;
const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(30, 1, 2, 170), vueJeu = camera; 
const lampe = new THREE.DirectionalLight(lin('#ffdca8'), .66); lampe.position.set(-7, 13, 4); lampe.castShadow = true; lampe.shadow.mapSize.set(1536, 1536); lampe.shadow.bias = -.0006; lampe.shadow.normalBias = .025;
Object.assign(lampe.shadow.camera, { left: -11, right: 11, top: 10, bottom: -10, near: 1, far: 34 }); scene.add(new THREE.HemisphereLight(lin('#ffe9cf'), lin('#5a4a66'), .44), lampe);
const mat = new THREE.MeshLambertMaterial({ vertexColors: true }), matGlace = new THREE.MeshLambertMaterial({ vertexColors: true, transparent: true, opacity: .62 }), matFeu = new THREE.MeshBasicMaterial({ vertexColors: true });
const maille = (geo, parent = scene, m = mat) => { const o = new THREE.Mesh(geo, m); o.castShadow = m === mat; o.receiveShadow = m === mat; parent.add(o); return o; };
const pos = (o, x, y, z, ry = 0) => { o.position.set(x, y, z); o.rotation.y = ry; return o; };
const TABLE = -.95, magie = Magie(scene, lin);
for (const [effet, son] of Object.entries({ crepite: 'crepite', foudre: 'foudre', fumee: 'pouf', pics: 'pics', bulles: 'bulles', sceau: 'sceau', colonne: 'rayon', spirale: 'tourbillon', gerbe: 'etincelles', impact: 'impact', embrase: 'runes' })) { const f = magie[effet]; magie[effet] = (...a) => { Sons.jouer(son); return f(...a); }; }
 const table = maille(M.T.planches); table.renderOrder = 1; maille(M.T.cadre); // la table se dessine en dernier : ce qui est caché par les objets ne coûte rien
// Objets : [modèle, x, z, taille, tour]. `large` / `haut` : placés autrement selon la forme de l'écran (voir `dispose`)
const PROPS = [['ouvert', [-7.5, 7.5], [-5.4, 8.7], 1.4, -.28], ['livre', [-9.3, 2.9], [-8.7, 3], 1.45, .42], ['bourse', [7.7, 6.9], [5.2, 8.6], 1.75, .5], ['potions', [7.4, -4.3], [7.2, -4.3], 1.5, -.95], ['chope', [9.7, 1.1], [9.7, 1.1], 1.95, -.5], ['chope', [-7, -4.6], [-7, -4.6], 1.95, 3.8], ['de', [6.45, 4.15], [6.45, 4.15], .95, .5], ['de', [7.35, 4.35], [6.1, 5.4], .95, 1.25], ['pieces', [-6.4, 3.5], [-1.7, 8.4], 1.6, .8]];
const objets = PROPS.map(p => { const o = maille(M.T[p[0]]); o.scale.setScalar(p[3]); o.rotation.y = p[4]; o.position.y = TABLE; return o; }); // sautent quand on tape du poing (`toutSaute`), jamais pour une carte
// Le sorcier : sa capuche suit la dernière case jouée, ses mains bougent quand il joue une carte, ses yeux s'avivent quand il réfléchit
const matTissu = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }), SK = 1.4, KT = .82, TETE = new V3(0, 2.8, .05), PERSOS = ['Le Sorcier', 'Le Brigand', 'Le Fermier', 'Le Fou', 'Le Mage noir', 'Le Déserteur', 'La Diseuse'], PERSO_ROI = [2, 1, 0, 3], PERSO_GARDE = [2, 1, 0], chef = Core.chef; // un personnage par roi ; à deux, chacun choisit le sien (`gens`)
const etoffe = (geo, parent) => { const o = maille(geo, parent, matTissu); o.castShadow = o.receiveShadow = true; return o; };
// Un bras : épaule, coude, poignet. La manche est retendue à chaque image jusqu'à la main (`tendManche`), pour qu'elle ne flotte jamais. `loin` : bras du joueur, qui viennent du bas de l'écran
const brasDe = (S, g, loin) => [0, 1].map(i => { const s = i ? 1 : -1, q = S.manche, p = q.p.map(([x, y, z], k) => new V3(s * x, y, z)); if (loin) { p[0].set(s * 1.9, 1.4, -8); p[1].set(s * 2, 1.3, -6.5); p[2].set(s * 2.3, 1, -3.4); p[3].set(s * 2.35, .75, -1); }
  const o = etoffe(M.F(f => f.tube(k => (i && q.c2 || q.c)[k], p.map(v => v.toArray()), q.r, q.n)), g); o.frustumCulled = false; o.p = p; o.r = q.r; o.n = q.n; o.s = s; o.loin = loin; o.pn = M.GENS.indexOf(S); o.pts = p.map(() => new V3()); o.anneaux = p.map(() => Array.from({ length: q.n }, () => new V3()));
  // Doublure et écailles d'épaule : retaillées sur les anneaux de la manche à chaque image, elles ne peuvent donc pas la traverser
  const lig = (n, m) => Array.from({ length: n }, () => Array(m).fill([0, 0, 0])); o.lig = [.27, .27, .27, .27, 0].map(() => Array.from({ length: 9 }, () => new V3()));
  o.avant = etoffe(M.F(f => f.loft(k => k === 0 && q.large ? '#d9992b' : k < 3 ? q.poignet : q.dessous[k % 2], lig(5, 9))), g); o.avant.frustumCulled = false; o.ra = S.gants ? .335 : .28;
  if (q.ecailles && !loin) { o.ecailles = etoffe(M.F(f => { for (const c of q.ecailles) f.tri(c, 12); f.tri('ferC', 36); }), g); o.ecailles.frustumCulled = false; }
  return o; });
const persos = M.GENS.map((S, n) => { const g = new THREE.Group(); g.position.set(0, TABLE, M.BORD); g.scale.setScalar(SK); g.visible = !n; scene.add(g); const tete = etoffe(S.capuche, g); tete.scale.setScalar(KT); return { g, cou: S.cou && etoffe(S.cou, g), robe: etoffe(S.robe, g), tete, yeux: maille(S.yeux, tete, matFeu), mains: S.mains.map((m, i) => { const o = etoffe(m, g); o.repos = o.geometry; o.i = i; return o; }), bras: brasDe(S, g), S, n }; });
// Les mains du joueur, vues seulement quand il fait une émote
const miennes = M.GENS.map((S, n) => { const g = new THREE.Group(); g.position.set(0, TABLE, 8.3); g.rotation.y = Math.PI; g.scale.setScalar(1.35); g.visible = false; scene.add(g); return { g, S, moi: true, mains: S.mains.map((m, i) => { const o = etoffe(m, g); o.i = i; o.repos = o.geometry; return o; }), bras: brasDe(S, g, true), n }; });
const mesMains = () => miennes[E && E.duo ? gens()[cote] : E && E.j[cote].perso != null ? E.j[cote].perso : enFace.n === 1 ? 0 : 1]; // seul contre le Brigand, on a les mains du Sorcier
let enFace = persos[0], habit = null; const assied = n => { enFace = persos[n]; persos.forEach((p, i) => { p.g.visible = i === n; }); };
const pt0 = new V3(), regardeVers = new V3(), but = new V3(); let elan = 0, hauteur = 0, geste = 0, recul = 0; const reagit = f => { elan = Math.max(elan, f * 1.5); };
// Un mime : u va de 0 à 1. Rend pour chaque main [x, y, z, rotation x, y, z, ordre] ou rien, et `v`, sa part dans la pose
const lisse = (a, b, u) => { const w = Math.max(0, Math.min(1, (u - a) / (b - a))); return w * w * (3 - 2 * w); }, tenu = u => Math.min(lisse(0, .16, u), 1 - lisse(.84, 1, u));
// Un bras se décrit par ses articulations, jamais par la place de la main : [coude x, y, z, montée de l'avant-bras, vers le centre, tour de l'avant-bras (0 paume en bas, 1.57 pouce en haut, 3.1 paume en l'air), poignet plié vers la paume, poignet vers le petit doigt, reste]
const qa = new THREE.Quaternion(), qb = new THREE.Quaternion(), ea = new THREE.Euler(), va = new V3(), vb = new V3(), POIGNET = new V3(0, .05, -.45);
const REPOS = M.GENS.map(S => { const E = new V3(...S.manche.p[3]), H = new THREE.Quaternion().setFromEuler(new THREE.Euler(.06, -.3, 0)), W = POIGNET.clone().applyQuaternion(H).add(new V3(1.8, .27, 1.2)), d = W.clone().sub(E), L = d.length(), a = Math.asin(d.y / L), b = Math.atan2(-d.x, d.z), e = new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromEuler(new THREE.Euler(-a, -b, 0, 'YXZ')).invert().multiply(H)); return { L, v: [E.x, E.y, E.z, a, b, 0, e.x, e.y, e.z] }; });
const mele = (A, B, k) => Array.from({ length: 9 }, (_, i) => (A[i] || 0) + ((B[i] || 0) - (A[i] || 0)) * k), plus = (A, ...l) => { const B = A.slice(); for (let i = 0; i < l.length; i += 2) B[l[i]] += l[i + 1]; return B; };
// Poses clés [instant, pose, élan] ; élan 'a' : de plus en plus vite, 'd' : freine. Le coude part d'abord, l'avant-bras suit, le poignet traîne
const cles = (u, l) => { let k = 0; while (k < l.length - 2 && u > l[k + 1][0]) k++; const [t0, A] = l[k], [t1, B, e] = l[k + 1], w = Math.max(0, Math.min(1, (u - t0) / (t1 - t0))); return mele(A, B, e === 'a' ? w * w : e === 'd' ? 1 - (1 - w) * (1 - w) : w * w * (3 - 2 * w)); };
const traine = (u, d, f) => { const A = f(u), B = f(Math.max(0, u - d)), C = f(Math.max(0, u - 2 * d)); return [A[0], A[1], A[2], B[3], B[4], B[5], C[6], C[7], C[8]]; };
const FACE = { a: 1.15, x: .045, haut: .65, dedans: .19 }; // applaudissement : avant-bras rentré, écart ajouté, doigts levés, paumes tournées l'une vers l'autre
const MIMES = {
  doigt: (u, i, m, R) => { if (!i) return R; const E = [1.65, 1.6, .1], t = m.t, dz = Math.max(.5, t.z - E[2]), vers = Math.max(-.7, Math.min(.9, Math.atan2(E[0] - t.x, dz))), bas = Math.atan2(t.y - E[1], Math.hypot(t.x - E[0], dz)), f = Math.max(0, Math.min(.45, -bas - .12)), V = [...E, bas + f, vers, 0, f, 0], arme = [2.15, 1.15, -.5, .72, .25, 0, .45, 0];
    return traine(u, .014, u => cles(u, [[0, R], [.14, arme], [.24, V, 'a'], [.3, V], [.35, plus(V, 2, -.14, 3, .16, 6, -.3), 'd'], [.5, V], [.8, V], [1, R]])); },
  lance: (u, i, m, R) => { if (!i) return R; const arme = [2.45, 1.05, -.75, .95, .12, 0, -.55, 0], suit = [2.05, 1.1, .25, -.18, .3, .2, .55, 0]; return traine(u, .02, u => cles(u, [[0, R], [.22, arme], [.29, plus(arme, 3, .15)], [.4, [2.1, 1.4, .1, .2, .15, 0, .1, 0], 'a'], [.5, suit, 'd'], [.7, suit], [1, R]])); },
  tire: (u, i, m, R) => { if (!i) return R; const jette = [1.95, 1.25, .15, .12, .2, 0, .2, 0], ramene = [2.55, .95, -.6, .5, .12, .5, .4, 0]; return traine(u, .012, u => cles(u, [[0, R], [.14, [2.4, 1.15, -.65, .95, .1, 0, -.4, 0]], [.25, jette, 'a'], [.48, plus(jette, 3, .08)], [.64, ramene, 'd'], [.84, ramene], [1, R]])); },
  piece: (u, i, m, R) => { if (!i) return R; const V = [2.1, .85, -.2, .3, .35, 2.7, 0, 0]; return traine(u, .015, u => cles(u, [[0, R], [.14, V], [.19, plus(V, 1, -.08, 3, -.16)], [.25, plus(V, 1, .1, 3, .32, 6, .35), 'a'], [.4, V], [.7, plus(V, 3, .12)], [.77, plus(V, 1, -.1, 3, -.14), 'a'], [.86, V], [1, R]])); },
  poing: (u, i, m, R) => { const x = m.dx || 0, z = m.dz || 0, bas = [2.15 + x, .6, -.1 + z, -.17, .45, 1.3, 0, .12], haut = [2.35 + x, 1, -.4 + z, .52, .2, 1.3, 0, -.4], cou = plus(bas, 3, .07, 7, -.1); return traine(u, .008, u => cles(u, [[0, R], [.15, haut], [.215, plus(haut, 1, .08, 3, .18)], [.283, bas, 'a'], [.32, cou, 'd'], [.36, bas, 'a'], [.42, bas], [.57, haut], [.63, plus(haut, 1, .1, 3, .24)], [.698, bas, 'a'], [.735, cou, 'd'], [.775, bas, 'a'], [.88, bas], [1, R]])); },
  // Les deux paumes se rejoignent à plat, doigts vers le haut : on choisit l'orientation de la main (`FACE`), le poignet s'en déduit. c : 0 paumes jointes, 1 bras ouverts
  bravo: (u, i, m, R) => { const c = u < .2 || u > .75 ? Math.min(1, Math.abs(u < .2 ? .2 - u : u - .75) / .055) : Math.abs(Math.sin((u - .2) / .11 * Math.PI)) ** .75, a = FACE.a - c * .5, W = [1.4 + (FACE.x + (m.large || 0)) * (1 - c) + c * .22, .9 - i * .04 + (m.dy || 0), .8 + (m.av || 0), .36, a, 1.5];
    qa.setFromEuler(ea.set(-W[3], -a, -W[5], 'YXZ')).invert().multiply(qb.setFromEuler(ea.set(-FACE.haut, -FACE.dedans * (1 - c), -Math.PI / 2, 'YXZ'))); ea.setFromQuaternion(qa, 'XYZ'); return mele(R, [...W, ea.x, ea.y, ea.z], lisse(.05, .18, u) - lisse(.8, .94, u)); },
  ricane: (u, i, m, R) => { if (!i) return R; const c = Math.sin(u * 30), leve = [2.2, .85, .1, .75, .1, 1.2, .1, 0], menton = [1.9, .55, .45 + (m.av || 0) * .8, .27 + c * .03, .8, 2.45, .4 + Math.sin(u * 30 - .9) * .2, -.15]; return cles(u, [[0, R], [.11, leve], [.22, menton], [.78, menton], [.89, leve], [1, R]]); }, // la main passe par-dessus ses cartes, jamais au travers
  frotte: (u, i, m, R) => { const c = Math.sin(u * 32) * (i ? 1 : -1); return mele(R, [1.36, .9 + (m.dy || 0), .45 + c * .17, .36, 1.06, 1.5, -.8, -.4], lisse(0, .18, u) - lisse(.82, 1, u)); } };
function mime(P, k, d, vers) { // `vers` : point du monde visé
  const m = P.mime = { k, u: 0 }; if (vers) m.t = P.g.worldToLocal(vers.clone()); if (P.moi && k === 'poing') { m.dx = forme ? 1.05 : 1.85; m.dz = forme ? .2 : .9; } else if (k === 'poing') m.dx = .32; if (P.moi && !forme) m.dy = 1; if (P.S.gants) m.large = .03; if (!P.moi) m.av = P.S.menton || 0; // `menton` : barbe, écharpe ou collerette à éviter
  // le joueur frappe à côté de ses cartes
  const nu = () => P.mains.forEach(o => { o.geometry = o.repos; }); nu(); if (k === 'doigt') P.mains[1].geometry = P.S.doigt; if (k === 'bravo') P.mains.forEach(o => { o.geometry = P.S.plates[o.i]; }); if (k === 'poing') P.mains.forEach(o => { o.geometry = P.S.poings[o.i]; }); P.g.visible = true;
  return anime(d, u => { m.u = u; if (u === 1 && P.mime === m) { P.mime = null; nu(); if (P.moi) P.g.visible = false; } });
}
function poseMain(P, o, R) { // `R` : pose de repos de cette image. Coude → avant-bras → poignet → main, puis la manche
  const m = P.mime, s = o.i ? 1 : -1, b = P.bras[o.i], v = m ? MIMES[m.k](m.u, o.i, m, R) : R, w = m && v !== R ? tenu(m.u) : 0, L = REPOS[P.n].L;
  eE.set(s * v[0], v[1], v[2]); qb.setFromEuler(ea.set(-v[3], -s * v[4], -s * v[5], 'YXZ')); eF.set(0, 0, L).applyQuaternion(qb).add(eE);
  o.quaternion.copy(qb).multiply(qa.setFromEuler(ea.set(v[6], s * v[7], s * v[8], 'XYZ'))); o.position.copy(eF).sub(va.copy(POIGNET).applyQuaternion(o.quaternion)); b.main = o; tendManche(b, w);
}
const e1 = new V3(), e2 = new V3(), eS = new V3(), eC = new V3(), eE = new V3(), eT = new V3(), eU = new V3(), eW = new V3(), eV = new V3(), eF = new V3(), COUDE = 3, POING = 8, m4T = new THREE.Matrix4();
function tendManche(b, w) { // coude en eE, poignet en eF, avant-bras tourné selon qb
  const p = b.p, S0 = p[1], E0 = p[COUDE], C0 = p[POING]; if (b.avance == null) { const q = REPOS[b.pn], v = q.v; ea.set(-v[3], -b.s * v[4], 0, 'YXZ'); qa.setFromEuler(ea); b.avance = e2.set(0, 0, q.L).applyQuaternion(qa).add(e1.set(b.s * v[0], v[1], v[2])).negate().add(C0).dot(e1.set(0, 0, 1).applyQuaternion(qa)); }
  eC.set(0, .04, POIGNET.z + b.avance).applyQuaternion(b.main.quaternion).add(b.main.position); // le bord reste sur la main, comme au repos
  eS.copy(S0); if (b.loin) { eS.x += (eE.x - E0.x) * .8; eS.z += Math.min(0, eE.z - E0.z); } else { const d = eS.distanceTo(eE), m = S0.distanceTo(E0) * 1.12; if (d > m) eS.lerp(eE, 1 - m / d); } // bras tendu : l'épaule avance
  const os = (A0, B0, A, B, k0, k1) => { e1.copy(B0).sub(A0); e2.copy(B).sub(A); const k = e2.length() / e1.length(); qa.setFromUnitVectors(e1.normalize(), e2.normalize()); for (let i = k0; i < k1; i++) b.pts[i].copy(p[i]).sub(A0).applyQuaternion(qa).multiplyScalar(k).add(A); };
  os(S0, E0, eS, eE, 1, COUDE); b.pts[0].copy(p[0]); // la naissance du bras reste dans le buste : jamais de trou à l'épaule
  const q = b.pts, F = p.length - 1; q[COUDE].copy(eE); q[POING].copy(eC); // du coude au bord en passant par le poignet, même plié
  [.36, .62, .84, 1].forEach((f, i) => q[COUDE + 1 + i].copy(eE).lerp(eF, f)); q[POING - 1].lerp(eC, .12); [-.1, -.3].forEach((z, i) => q[POING + 1 + i].set(0, .04, POIGNET.z + b.avance + z).applyQuaternion(b.main.quaternion).add(b.main.position));
  for (let k = 0; k <= F; k++) { eT.copy(q[k < POING ? k + 1 : POING]).sub(q[k < POING ? Math.max(0, k - 1) : POING - 1]).normalize(); if (k && eT.dot(eV) < 0) eT.negate(); eV.copy(eT); if (!k) eU.set(0, 1, 0).cross(eT); eU.addScaledVector(eT, -eU.dot(eT)).normalize(); eW.copy(eT).cross(eU); // le repère glisse d'un anneau à l'autre, sans vriller
    const R = b.r[k] * (k > COUDE + 1 ? 1 - .15 * w : 1); for (let i = 0; i < b.n; i++) { const t = i / b.n * 6.2832; b.anneaux[k][i].copy(q[k]).addScaledVector(eU, Math.cos(t) * R).addScaledVector(eW, Math.sin(t) * R); if (k > COUDE) { const v = b.anneaux[k][i]; v.y = Math.max(k < POING + 1 ? .02 : .05, v.y); } } } // l'étoffe se pose sur la table
  if (!b.loin) { const T = persos[b.pn].tete; T.updateMatrix(); m4T.copy(T.matrix).invert(); for (let k = 2; k <= F; k++) { const devant = e1.copy(q[k]).applyMatrix4(m4T).z > .95; for (const v of b.anneaux[k]) { // l'étoffe s'écrase contre la capuche au lieu de la traverser
    v.applyMatrix4(m4T); const z = v.z; if (z > -1.4 && z < 1.26) { const f = z > -.6 ? 1 : .45 + (z + 1.4) * .69, X = 1.4 * f, Y = 1.55 * f, d = Math.hypot(v.x / X, v.y / Y); if (d < 1) { if (devant) v.z = 1.26; else if (v.x * b.s < .3) v.x = b.s * X * Math.sqrt(Math.max(.05, 1 - (v.y / Y) ** 2)); else { v.x /= d; v.y /= d; } } } v.applyMatrix4(T.matrix); if (v.x * b.s < .03) v.x = .03 * b.s; } } }
  const A = b.geometry.attributes.position; let c = 0; const met = v => A.setXYZ(c++, v.x, v.y, v.z); for (let k = 0; k < F; k++) { const x = b.anneaux[k], y = b.anneaux[k + 1]; for (let i = 0; i < b.n; i++) { const j = (i + 1) % b.n; met(x[i]); met(y[i]); met(y[j]); met(x[i]); met(y[j]); met(x[j]); } }
  A.needsUpdate = true; b.geometry.computeVertexNormals(); double(b, q); if (b.ecailles) ecaille(b, q);
}
const pose3 = (A, c, v) => A.setXYZ(c, v.x, v.y, v.z);
function double(b, q) { // la doublure : serrée au poignet, puis elle suit l'intérieur de la manche
  const L = b.lig, A = b.avant.geometry.attributes.position, H = b.main; eU.set(1, 0, 0).applyQuaternion(qb); eW.set(0, 1, 0).applyQuaternion(qb); // les trois premiers anneaux suivent la main, pas l'avant-bras : le poignet est incliné et percerait l'étoffe
  for (let i = 0; i < 9; i++) { const a = i / 9 * 6.2832, x = Math.cos(a) * b.ra, y = Math.sin(a) * b.ra; [-.12, -.19, -.44].forEach((z, k) => L[k][i].set(x, .055 + y, z).applyQuaternion(H.quaternion).add(H.position));
    for (const [k, n, s] of [[3, POING - 2, .72], [4, POING - 3, .72]]) L[k][i].copy(q[n]).addScaledVector(eU, x / b.ra * b.r[n] * s).addScaledVector(eW, y / b.ra * b.r[n] * s); for (const l of L) l[i].y = Math.max(.035, l[i].y); }
  let c = 0; for (let k = 0; k < 4; k++) for (let i = 0; i < 9; i++) { const j = (i + 1) % 9, x = L[k], y = L[k + 1]; for (const v of [x[i], y[i], y[j], x[i], y[j], x[j]]) pose3(A, c++, v); } A.needsUpdate = true; b.avant.geometry.computeVertexNormals();
}
const peau = (b, q, t, i, k, v) => { const n = Math.floor(t), f = t - n; eT.copy(q[n]).lerp(q[n + 1], f); return v.copy(b.anneaux[n][i]).lerp(b.anneaux[n + 1][i], f).sub(eT).multiplyScalar(k).add(eT); }; // un point au-dessus de l'étoffe, `t` le long du bras, `i` autour
const va1 = [0, 1, 2, 3, 4, 5].map(() => new V3());
function ecaille(b, q) { // trois plaques de cuir qui se chevauchent sur le dessus du bras, et leurs clous
  const A = b.ecailles.geometry.attributes.position, [a0, a1, b0, b1, m, h] = va1, N = 6; let c = 0;
  for (const [t0, t1] of PLAQUES) for (let i = 0; i < N; i++) { const bas = Math.sin((i) / N * Math.PI), bas2 = Math.sin((i + 1) / N * Math.PI), f = x => t1 - .22 + .22 * x; peau(b, q, t0, i, 1.09, a0); peau(b, q, t0, i + 1, 1.09, a1); peau(b, q, f(bas), i, 1.2, b0); peau(b, q, f(bas2), i + 1, 1.2, b1); for (const v of [a0, b0, b1, a0, b1, a1]) pose3(A, c++, v); }
  for (const [, t1] of PLAQUES) for (const i of [1, 3, 5]) { peau(b, q, t1 - .16 + (i === 3 ? .1 : 0), i, 1.17, m); peau(b, q, t1 - .16 + (i === 3 ? .1 : 0), i, 1.33, h); e2.copy(h).sub(m).normalize(); eU.set(0, 0, 1).cross(e2).normalize(); eW.copy(e2).cross(eU); const P = [a0, a1, b0, b1].map((v, k) => v.copy(m).addScaledVector(k % 2 ? eU : eW, k < 2 ? .055 : -.055)); for (let k = 0; k < 4; k++) for (const v of [P[k], P[(k + 1) % 4], h]) pose3(A, c++, v); }
  A.needsUpdate = true; b.ecailles.geometry.computeVertexNormals();
}
const PLAQUES = [[.85, 1.42], [1.2, 1.78], [1.55, 2.12]];
const bout = P => { const o = P.mains[1]; o.updateWorldMatrix(true, false); return o.localToWorld(new V3(-.2, .06, P.mime && P.mime.k === 'doigt' ? 1.7 : 1.1)); };
let auMenu = false; const etroit = () => Math.max(0, Math.min(1, (1.6 - innerWidth / innerHeight) / .6)), // 0 : écran large, 1 : écran en hauteur, mains et cartes plus près du personnage
   POSE_MENU = [2.8, .62, .1, .62, .05, 2.2, -.25, 0, 0]; // au menu : paumes ouvertes, les cartes flottent au-dessus
const ECARTE = { sans: [0, 0], poing: [-.25, -.2], bravo: [-.3, .8, .35], ricane: [-.32, .6], frotte: [-.22, .45], lance: [-.6, -.6], tire: [-.6, -.6], doigt: [-.6, -.4, .5] }; let ecarte = ECARTE.sans; // où va l'éventail pendant un geste : [hauteur, avancée, resserrement : 1 = aucun]
const tic = t => { const k = t * .31, n = Math.floor(k), f = k - n, a = [0, .3, -.26, .12, -.34, .2][n % 6], b = [0, .3, -.26, .12, -.34, .2][(n + 5) % 6]; return b + (a - b) * Math.min(1, f * 14); }; // le Fou penche la tête d'un coup sec, puis ne bouge plus
function vivent(dt, t) {
  const { g: sorcier, robe, tete, yeux, mains } = enFace; regardeVers.lerp(but, Math.min(1, dt * 3)); elan -= 9 * dt; hauteur = Math.max(0, hauteur + elan * dt); if (!hauteur) elan = Math.max(0, elan); geste = Math.max(0, geste - dt); const s = Math.sin(t * 1.1), l = sorcier.worldToLocal(pt0.copy(regardeVers));
  robe.scale.y = 1 + s * .008; tete.position.set(TETE.x, TETE.y + (enFace.S.haut || 0) + s * .025 + hauteur * .5, TETE.z); tete.rotation.set(.1 + Math.sin(t * .6) * .025, Math.atan2(l.x, Math.max(1.5, l.z + 1)) * .7 + Math.sin(t * .37) * .05, Math.sin(t * .45) * .035 + (enFace.S.tic ? tic(t) : 0));
  const pense = verrou && E && E.tour !== cote && E.fin == null, e = pense ? 1.15 + Math.sin(t * 7) * .22 : .85 + Math.sin(t * 1.7) * .12; yeux.scale.set(1, Math.sin(t * .9) > .992 ? .1 : e, 1);
  mains.forEach((m, i) => { if (auMenu) return poseMain(enFace, m, plus(POSE_MENU, 0, etroit() * -.45, 1, Math.sin(t * 1.1 + i) * .05, 3, Math.sin(t * .9 + i * 2) * .05, 6, Math.sin(t * 1.3 + i * 1.5) * .12)); const w = i ? Math.sin(Math.min(1, geste / 1.1) * Math.PI) : 0, R = plus(REPOS[enFace.n].v, 1, hauteur * .2, 3, Math.max(0, Math.sin(t * .9 + i * 2)) * .014 + hauteur * .1); poseMain(enFace, m, w ? mele(R, [2.15, 1.05, -.2, .3, .5, .35, .3, 0], w) : R); });
  const rit = enFace.mime && enFace.mime.k; if (rit === 'ricane') { const f = tenu(enFace.mime.u); tete.position.y += Math.abs(Math.sin(enFace.mime.u * 24)) * .1 * f; tete.rotation.x += .16 * f; robe.scale.y += Math.abs(Math.sin(enFace.mime.u * 24)) * .02 * f; yeux.scale.y *= 1 - .45 * f; } else if (rit === 'bravo' || rit === 'doigt') { tete.position.z -= .16 * tenu(enFace.mime.u); } else if (rit === 'poing') { tete.rotation.x += .2 * tenu(enFace.mime.u); yeux.scale.y *= 1.35; }
  const ecart = enFace.mime ? Math.min(lisse(0, .07, enFace.mime.u), 1 - lisse(enFace.mime.k === 'bravo' ? .95 : .9, 1, enFace.mime.u)) : 0; /* bravo : ses mains ne sont reposées qu'à .94 */ if (ecart) ecarte = ECARTE[enFace.mime.k] || ECARTE.sans; recul += (ecart - recul) * Math.min(1, dt * 20); for (const m of eventail) if (m.visible) { m.position.x = m.x0 * (1 - recul * (1 - (ecarte[2] ?? 1))); m.position.y = m.y0 + recul * ecarte[0]; m.position.z = m.z0 + recul * ecarte[1]; } // pendant un geste, ses cartes s'écartent des mains
  const Q = mesMains(); miennes.forEach(P => { if (P !== Q) P.g.visible = false; }); if (Q.mime) { for (const m of Q.mains) { poseMain(Q, m, plus(REPOS[Q.n].v, 2, -4.5)); } } else Q.g.visible = false;
}
// L'arrière-plan : la taverne est rendue en petit, puis floutée d'un coup (disque de 24 points)
const taverne = new THREE.Scene(); taverne.background = lin('#130b08'); taverne.fog = new THREE.Fog(lin('#1c100a'), 55, 125); taverne.add(new THREE.HemisphereLight(lin('#a99ac0'), lin('#4a2f3c'), .42), new THREE.Mesh(M.FOND.murs, mat), new THREE.Mesh(M.FOND.feux, new THREE.MeshBasicMaterial({ vertexColors: true, fog: false })));
const lueurs = [[-5, -5, -34, '#ff8a3a', 4, 70], [-24, 5, -18, '#ffb867', 2.4, 40], [24, 5, -16, '#ffb867', 2.4, 40], [-36, 5, 15, '#ffb867', 2.2, 40], [37, 5, 14, '#ffb867', 2.2, 40], [32, 10, -34, '#ffc987', 2.4, 46]].map(([x, y, z, c, f, d]) => { const l = new THREE.PointLight(lin(c), f, d, 1.2); l.position.set(x, y, z); l.f = f; taverne.add(l); return l; });
const cible = new THREE.WebGLRenderTarget(256, 256, { type: THREE.HalfFloatType }), cible2 = cible.clone(), flou = new THREE.Scene(), oeil = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), mFlou = new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: { t: { value: cible.texture }, r: { value: new THREE.Vector2() } }, vertexShader: 'varying vec2 v; void main() { v = uv; gl_Position = vec4(position.xy, 0., 1.); }',
  fragmentShader: 'uniform sampler2D t; uniform vec2 r; varying vec2 v; void main() { vec3 s = vec3(0.); float n = 0.; for (int i = 0; i < 24; i++) { float a = float(i) * 2.39996, d = sqrt((float(i) + .5) / 24.); vec3 c = min(texture2D(t, clamp(v + vec2(cos(a), sin(a)) * d * r, .002, .998)).rgb, vec3(1.6)); float w = 1. + dot(c, vec3(.9)); s += c * w; n += w; } gl_FragColor = vec4(s / n, 1.); #include <encodings_fragment>\n}'.replace(' #include', '\n#include') }); { const q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mFlou); q.frustumCulled = false; flou.add(q); }
const copie = new THREE.Scene(), mCopie = new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: { t: { value: cible2.texture } }, vertexShader: mFlou.vertexShader, fragmentShader: 'uniform sampler2D t; varying vec2 v; void main() { gl_FragColor = vec4(texture2D(t, v).rgb, 1.);\n#include <encodings_fragment>\n}' }); { const q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mCopie); q.frustumCulled = false; copie.add(q); }
const vueAv = new THREE.Matrix4(); let image = 0, tFond = -1, tOmbre = -1; // calés sur le temps, pas sur les images : un écran à 144 Hz ne les refait pas plus souvent. Taverne : 11 fois par seconde, 36 si la caméra bouge ; ombres : 36, jamais dans la même image. `image = 0` force les deux
function peintTout(t, camera = vueJeu) {
  lueurs.forEach((l, i) => { l.intensity = l.f * (1 + Math.sin(t * 9 + i * 4) * .05 + Math.sin(t * 23 + i) * .04); }); const h = 200, w = Math.round(h * camera.aspect); if (cible.width !== w) { cible.setSize(w, h); cible2.setSize(w, h); image = 0; } mFlou.uniforms.r.value.set(.021 / camera.aspect, .021);
  rendu.autoClear = true; const neuf = !image++, vieux = Math.abs(t - tFond), fond = neuf || vieux > .09 || (vieux > .026 && !vueAv.equals(camera.matrixWorld)), age = Math.abs(t - tOmbre), ombre = neuf || age > .05 || (age > .026 && !fond); if (ombre) tOmbre = t; if (fond) { tFond = t; vueAv.copy(camera.matrixWorld); rendu.setRenderTarget(cible); rendu.render(taverne, camera); rendu.setRenderTarget(cible2); rendu.render(flou, oeil); rendu.setRenderTarget(null); } rendu.render(copie, oeil); rendu.autoClear = false; rendu.shadowMap.needsUpdate = ombre; rendu.clearDepth();
  rendu.render(scene, camera); rendu.autoClear = true;
}
const feux = [[M.T.bougie, -9.3, -.9, 1.66, 1.1], [M.T.petite, 4.95, -6.05, .86, .7]].map(([g, x, z, h, f]) => {
  const pied = pos(maille(g), x, TABLE, z), KB = 1.7; pied.scale.setScalar(KB); h = h * KB; const fl = new THREE.Group(); fl.k = KB; maille(M.T.flamme, fl, matFeu); maille(M.T.coeur, fl, matFeu).position.z = .07; pos(fl, x, TABLE + h, z); scene.add(fl);
  const l = new THREE.PointLight(lin('#ff9c45'), f, 15, 1.5); l.position.set(x, TABLE + h + .7, z); scene.add(l); return { fl, l, f, pied, x, z, h };
});
let forme = null; function dispose(haut) { if (forme === haut) return; forme = haut; PROPS.forEach((p, i) => { const [x, z] = p[haut ? 2 : 1]; objets[i].position.x = x; objets[i].position.z = z; }); }
// Tas de cartes : ma pioche et ma défausse à droite, celles d'en face à gauche, et l'éventail de l'adversaire
const matDos = new THREE.MeshLambertMaterial({ map: Cartes.texture('dos') }), gDos = new THREE.PlaneGeometry(.97, 1.41).rotateX(-Math.PI / 2);
const tasDe = (n0, x, z, ry) => { const m = new THREE.InstancedMesh(M.T.dos, mat, 40), o = new THREE.Object3D(); m.castShadow = m.receiveShadow = true; for (let i = 0; i < 40; i++) { o.position.set(x + (h2(i, 1) - .5) * .07, TABLE + i * .036, z + (h2(i, 2) - .5) * .07); o.rotation.y = ry + (h2(i, 3) - .5) * .12; o.updateMatrix(); m.setMatrixAt(i, o.matrix); } m.count = 0; scene.add(m); m.haut = new THREE.Mesh(gDos, matDos); m.haut.receiveShadow = true; m.haut.position.set(x, 0, z); m.haut.rotation.y = ry; scene.add(m.haut); return m; };
const tas = [tasDe(0, 7.05, 1.9, .06), tasDe(0, -7.1, -2.5, .1)], CHUTE = [[7, -.1], [-7, -.4]], posees = [[], []];
// Une vraie carte en 3D, à plat face vers le haut. Les cartes jouées restent en tas à côté de l'échiquier
const gFace = new THREE.PlaneGeometry(1, Cartes.H / Cartes.L).rotateX(-Math.PI / 2).translate(0, .03, 0);
function carte3D(k) { const g = new THREE.Group(), d = maille(M.T.dos, g), rev = new THREE.Mesh(gDos, matDos), f = new THREE.Mesh(gFace, new THREE.MeshLambertMaterial({ map: Cartes.texture(k), transparent: true, alphaTest: .4, emissive: 0xffffff, emissiveMap: Cartes.texture(k), emissiveIntensity: .28 })); rev.rotation.z = Math.PI; g.add(rev); d.position.y = .004; d.scale.set(.96, 1, .98); f.receiveShadow = true; g.add(f); g.face = f; g.scale.setScalar(1.12); scene.add(g); return g; }
const range = c => { while (posees[c].length) { const g = posees[c].pop(); scene.remove(g); g.face.material.dispose(); } };
const eventail = []; for (let i = 0; i < 6; i++) { const m = maille(M.T.dos), rev = new THREE.Mesh(gDos, matDos); rev.position.y = .024; m.add(rev); m.visible = false; eventail.push(m); }

// --- Cases
const geoCase = new THREE.BoxGeometry(.985, .34, .985), tuiles = new THREE.InstancedMesh(geoCase, new THREE.MeshLambertMaterial(), 64); tuiles.castShadow = tuiles.receiveShadow = true; tuiles.frustumCulled = false; scene.add(tuiles);
const cases = Array.from({ length: 64 }, (_, i) => ({ i, k: '', deco: null, h: 0, a: 0 })), o3 = new THREE.Object3D();
const DECOS = { mur: 'mur', inf: 'champi', bombe: 'bombe', ronce: 'ronce', trou: 'trou' }, LUEURS = { mur: '#9fc4e0', bombe: '#ff8a2b', trou: '#8a4aa8' }, BRUITS = { mur: 'mur', bombe: 'meche', ronce: 'ronces', trou: 'seisme' };
const TEINTES = { trou: [['#3a2220'], ['#4a2e28']], '': [['#a9623f', '#a05a38', '#b26a46'], ['#dcc190', '#d5b985', '#e2c999']], inf: [['#6e8f2e', '#668628', '#769834'], ['#a8c64a', '#9fbd42', '#b1ce55']], mur: [['#8d6a55'], ['#cdbfa6']] };
let dernier = [];
function peint(c) { const i = c.i, l = (TEINTES[c.k] || TEINTES[''])[((i & 7) + (i >> 3)) % 2]; const t = lin(l[Math.floor(h2(i, 7) * l.length)]); if (dernier.includes(i)) t.lerp(lin('#f0bc42'), .42); tuiles.setColorAt(i, t); if (tuiles.instanceColor) tuiles.instanceColor.needsUpdate = true; }
function place(c, dx = 0) { o3.position.set(X(c.i) + dx, c.h - .17, Z(c.i)); o3.rotation.set(c.a, 0, 0); o3.updateMatrix(); tuiles.setMatrixAt(c.i, o3.matrix); tuiles.instanceMatrix.needsUpdate = true; if (c.deco) c.deco.position.set(X(c.i) + dx, c.h, Z(c.i)); }
function decore(c, k) { if (c.deco) scene.remove(c.deco); c.deco = null; c.k = k; peint(c); if (k) { c.deco = maille(M.O[DECOS[k]]); c.deco.rotation.y = k === 'mur' ? 0 : Math.floor(h2(c.i, 3) * 4) * Math.PI / 2; } place(c); }
cases.forEach(c => decore(c, ''));

// --- Particules
const NP = 360, grains = [], pm = new THREE.InstancedMesh(new THREE.TetrahedronGeometry(.075), new THREE.MeshLambertMaterial(), NP), teintes = {}; pm.frustumCulled = false; for (let i = 0; i < NP; i++) pm.setColorAt(i, new THREE.Color(1, 1, 1)); scene.add(pm);
function grain(x, y, z, c, vx, vy, vz, vie = .6, g = 7, r = 1) { if (grains.length >= NP) grains.shift(); grains.push({ x, y, z, vx, vy, vz, t: 0, vie, g, r, c: teintes[c] || (teintes[c] = lin(c)) }); }
function eclat(x, y, z, n, cs, f = 2) { for (let i = 0; i < n; i++) { const a = Math.random() * 6.28, v = f * (.3 + Math.random() * .7); grain(x, y, z, cs[i % cs.length], Math.cos(a) * v, f * (.4 + Math.random() * .8), Math.sin(a) * v, .4 + Math.random() * .5, 7, .8 + Math.random()); } }
function bougeGrains(dt) {
  for (let i = grains.length; i--;) { const p = grains[i]; p.t += dt; if (p.t > p.vie) { grains.splice(i, 1); continue; } p.vy -= p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; if (p.y < .03 && p.g > 0) { p.y = .03; p.vy *= -.35; p.vx *= .6; p.vz *= .6; } }
  grains.forEach((p, i) => { o3.position.set(p.x, p.y, p.z); o3.rotation.set(p.t * 9 + i, p.t * 7, 0); o3.scale.setScalar(p.r * (1 - p.t / p.vie)); o3.updateMatrix(); pm.setMatrixAt(i, o3.matrix); pm.setColorAt(i, p.c); }); o3.scale.setScalar(1);
  pm.count = grains.length; pm.instanceMatrix.needsUpdate = true; pm.instanceColor.needsUpdate = true;
}

// --- Animations
const enCours = new Set(); let secousse = 0, arret = 0;
const anime = (d, f) => new Promise(ok => { enCours.add({ t: 0, d: d / vitesse, f, ok }); }), attend = d => anime(d, () => {}), doux = u => u * u * (3 - 2 * u);

// --- Pièces
const vues = new Map(), cimetiere = [[], []];
const plan = p => [['bou', p.bou], ['pie', p.pie], ['cav', p.cav], ['cour', p.cour], ['inf', p.inf], ['ref', p.ref]].filter(x => x[1]).map(x => x[0]);
const cap = p => (rel(p.c) ? 0 : Math.PI) + (p.t === 'C' ? .75 : 0); // le cavalier se montre de trois quarts
function habille(v, p) {
  const cle = [p.t, p.c, noir, plan(p), !!p.gel, v.rou].join(); if (v.cle === cle) return; v.cle = cle; v.p = p; while (v.g.children.length) v.g.remove(v.g.children[0]);
  maille(M.geoPiece(p.t, COUL(p.c), p.c && !E.duo && !E.garde ? E.roi : undefined), v.g, p.ref ? matGlace : mat); for (const k of plan(p)) maille(M.O[k], v.g); if (v.rou) maille(M.O.rou, v.g); if (p.gel) maille(M.GLACE, v.g, matGlace); v.g.rotation.y = cap(p);
}
function cree(p, i) { const v = { g: new THREE.Group(), id: p.id, cle: '', p }; scene.add(v.g); habille(v, p); v.g.position.set(X(i), cases[i].h, Z(i)); vues.set(p.id, v); return v; }
const placeMort = (k, n, c = rel(k)) => new V3((c ? 1 : -1) * (5.05 + (n % 2) * .58), TABLE, (c ? -1 : 1) * (-3.9 + Math.floor(n / 2) * .62));
function enterre(v, c) { const n = cimetiere[c].length, a = v.g.position.clone(), b = placeMort(c, n), r = v.g.rotation.y; vues.delete(v.id); cimetiere[c].push(v); v.rou = false; habille(v, { id: v.id, t: v.p.t, c: v.p.c }); const t = 1 + Math.floor(Math.random() * 2); return anime(.72, u => { v.g.position.lerpVectors(a, b, u); v.g.position.y += Math.sin(u * Math.PI) * 3.4; v.g.rotation.set(u * Math.PI * 2 * t, r + u * 4 * (1 - u), u * Math.PI * 2); v.g.scale.setScalar(1 - .34 * u); if (Math.random() < .5) magie.etin(v.g.position.x, v.g.position.y + .4, v.g.position.z, CAMPS(c).d, 0, .3, 0, .45, 0); if (u === 1) Sons.jouer('pose'); }); }
function accorde() { // recale l'affichage sur la partie : rien ne peut dériver
  const vus = new Set(); E.b.forEach((p, i) => { if (!p) return; vus.add(p.id); let v = vues.get(p.id) || cree(p, i); v.rou = E.rou === p.id; habille(v, p); v.p = p; v.i = i; v.g.position.set(X(i), 0, Z(i)); v.g.scale.setScalar(1); v.g.rotation.set(0, cap(p), 0); });
  for (const [id, v] of vues) if (!vus.has(id)) { scene.remove(v.g); vues.delete(id); }
  for (const c of cases) { const k = E.sol[c.i] ? E.sol[c.i].k : ''; if (c.k !== k) decore(c, k); else peint(c); }
  for (const c of [0, 1]) { const T = tas[rel(c)], n = T.count = E.j[c].pioche.length; T.haut.visible = n > 0; T.haut.position.y = TABLE + n * .036 - .012; if (!E.j[c].defausse.length) range(rel(c)); }
  const n = E.j[1 - cote].main.length; eventail.forEach((m, i) => { m.visible = i < n; const a = (i - (n - 1) / 2) * Math.min(.17, .5 / Math.max(1, n - 1)); m.scale.setScalar(.8); m.position.set(Math.sin(a) * 4, -.7 + Math.cos(a) * .6, -5.75 + i * .035); m.rotation.set(Math.PI / 2 - .35, 0, -a, 'ZXY'); m.x0 = m.position.x; m.y0 = m.position.y; m.z0 = m.position.z; }); soigne();
}
// Change le point de vue : l'autre joueur passe en bas de l'écran, avec ses cartes et ses pièces perdues
function tourne(c) {
  if (cote !== c) { cote = c; const [a, b] = CHUTE; posees.reverse(); posees.forEach((l, k) => { const [de, a2] = k ? [a, b] : [b, a]; for (const g of l) { g.position.x += a2[0] - de[0]; g.position.z += a2[1] - de[1]; } }); for (const q of cases) { q.jeton = (q.jeton || 0) + 1; q.h = q.a = 0; place(q); } cimetiere.forEach((l, k) => l.forEach((v, n) => v.g.position.copy(placeMort(k, n)))); vueC.a = 0; }
  if (E) { assied(habit ?? (mode === 'tuto' ? 0 : E.duo ? gens()[1 - cote] : E.garde ? PERSO_GARDE[E.garde - 1] : PERSO_ROI[E.roi])); enTete(); accorde(); }
}
const vue = id => vues.get(id), coin = (v, u, h) => { v.g.position.y = Math.sin(u * Math.PI) * h; };
const saut = (v, a, b, h, u) => { v.g.position.lerpVectors(a, b, doux(u)); coin(v, u, h); };
const sursaut = (x, z, f, sauf) => { for (const v of vues.values()) { const d = Math.hypot(v.g.position.x - x, v.g.position.z - z); if (v === sauf || d > 3.2 * f || d < .3) continue; attend(.001 + d * .02).then(() => pieceBondit(v, .22 * f * (1 - d / (3.2 * f)), 1.2)); } }; // seulement quand un roi tombe
// Un choc venu d'en haut : les cases autour font un demi-tour complet, une à une selon la distance, et leurs pièces montent avec elles.
// C'est l'animation du changement d'âge de « D'âge en âge ». `c.jeton` : la dernière animation lancée sur une case a la main
const vague = (x, z, f, sauf) => { const R = 1 + 1.5 * f; reagit(.6 * f); for (const c of cases) {
  const cx = X(c.i), cz = Z(c.i), d = Math.hypot(cx - x, cz - z); if (d < .3 || d > R) continue; const j = c.jeton = (c.jeton || 0) + 1, delai = d * .11, h = .78 * (1 - .45 * d / R); let v = null, son = 0;
  anime(delai + .62, u => { if (c.jeton !== j) return; const w = Math.max(0, (u * (delai + .62) - delai) / .62); if (!w) return; if (!v) v = [...vues.values()].find(q => q !== sauf && Math.hypot(q.g.position.x - cx, q.g.position.z - cz) < .2) || 1; const fin = w >= 1, y = fin ? 0 : Math.sin(w * Math.PI) * h; if (w > .5 && !son) { son = 1; Sons.jouer('tuile'); }
    c.h = y; c.a = fin ? 0 : doux(w) * Math.PI; if (c.deco) c.deco.scale.setScalar(fin ? 1 : Math.max(.001, Math.abs(1 - 2 * doux(w)))); place(c); if (v !== 1 && vues.has(v.id) && Math.hypot(v.g.position.x - cx, v.g.position.z - cz) < .2) { v.g.position.y = y; v.porte = fin ? 0 : 1; if (fin) grain(cx, .05, cz, '#c79a68', 0, .8, 0, .4, 5, 1.2); } else if (v !== 1) v.porte = 0; });
} };
const choc = (b, f, v, p) => { if (p === 'T' || p === 'D') vague(b.x, b.z, f, v); }; // les cases ne se retournent que pour une pièce majeure : à chaque prise, c'était trop
const confettis = (x, y, z, n = 40, f = 3) => { Sons.jouer('confettis'); const l = ['#c23a28', '#eab23c', '#2f6791', '#f6e6bd', '#6f8f36', '#76508f']; for (let i = 0; i < n; i++) { const a = Math.random() * 6.283, v = f * Math.random(); grain(x, y, z, l[i % 6], Math.cos(a) * v, f * (.8 + Math.random()), Math.sin(a) * v, 1 + Math.random() * .8, 5, .9 + Math.random() * .8); } };
const poussiere = (x, z, n = 10, f = 2, y = .05) => { for (let i = 0; i < n; i++) { const a = i / n * 6.283; grain(x + Math.cos(a) * .3, y, z + Math.sin(a) * .3, '#d9b98a', Math.cos(a) * f, .7 + Math.random(), Math.sin(a) * f, .55, 3, 1.7); } };
// Chaque pièce a sa façon de se déplacer ; `p` = type de la pièce prise, s'il y en a une. L'arrivée est l'instant du choc
const ALLURE = {
  async P(v, a, b, p) { if (p) await anime(.16, u => { v.g.rotation.x = u * (rel(v.p.c) ? -.35 : .35); v.g.position.y = u * .15; }); await anime(p ? .2 : .32, u => { saut(v, a, b, p ? .7 : .5, u); v.g.rotation.x = Math.sin(u * Math.PI) * (rel(v.p.c) ? .4 : -.4); }); choc(b, .8, v, p); },
  async C(v, a, b, p) { await anime(.14, u => { v.g.scale.set(1 + u * .15, 1 - u * .3, 1 + u * .15); }); await anime(p ? .52 : .44, u => { v.g.scale.setScalar(1); saut(v, a, b, p ? 2.6 : 1.7, u); v.g.rotation.x = p ? (rel(v.p.c) ? 1 : -1) * doux(u) * Math.PI * 2 : Math.sin(u * Math.PI) * (rel(v.p.c) ? .5 : -.5); if (p) magie.etin(v.g.position.x, v.g.position.y + .3, v.g.position.z, '#ffd45c', 0, 0, 0, .4, 0); }); v.g.rotation.x = 0; magie.onde(b.x, b.z, '#ffd9a0', p ? 1.9 : 1.1, .4); poussiere(b.x, b.z, 12, 2.4); secousse = p ? .16 : .05; choc(b, 1, v, p); },
  async F(v, a, b, p) { const c = COUL(v.p.c) ? '#ffa826' : '#ffd98a'; if (!p) return anime(.42, u => { v.g.position.lerpVectors(a, b, doux(u)); v.g.position.y = Math.sin(u * Math.PI) * .38; v.g.rotation.y += .02; magie.etin(v.g.position.x + Math.random() * .3 - .15, .15, v.g.position.z + Math.random() * .3 - .15, c, 0, .5, 0, .6, 0); });
    magie.fumee(a.x, a.z, COUL(v.p.c) ? '#8a7460' : '#f3dfae', 12, 1.1); Sons.jouer('pouf'); await anime(.26, u => { v.g.rotation.y += .5; v.g.scale.set(1 - u, 1 + u * 1.4, 1 - u); }); v.g.position.copy(b); magie.crepite(b.x, b.z, c, .6, 1.3); magie.eclair(b.x, 2, b.z, c, 3); await anime(.16, u => { v.g.scale.set(u, 2.4 - u * 1.4, u); v.g.position.y = (1 - u) * 1.5; }); choc(b, 1, v, p); },
  async T(v, a, b, p) { const l = a.distanceTo(b), dx = (b.x - a.x) / (l || 1), dz = (b.z - a.z) / (l || 1); if (p) await anime(.15, u => { v.g.position.set(a.x - dx * u * .3, 0, a.z - dz * u * .3); }); const d = v.g.position.clone(); Sons.jouer('glisse', .2 + l * .035); await anime(.2 + l * .035, u => { v.g.position.lerpVectors(d, b, p ? u * u * u : doux(u)); v.g.rotation.z = -dx * .16 * Math.sin(u * Math.PI); v.g.rotation.x = dz * .16 * Math.sin(u * Math.PI); grain(v.g.position.x - dx * .3, .05, v.g.position.z - dz * .3, '#d9b98a', Math.random() - .5, 1, Math.random() - .5, .5, 3, 1.5); }); if (p) { secousse = .2; magie.onde(b.x, b.z, '#ffb36b', 2.2, .45); poussiere(b.x, b.z, 16, 3); choc(b, 1.1, v, p); } },
  async D(v, a, b, p) { const c = COUL(v.p.c) ? '#ffa826' : '#ff6a5a', l = a.distanceTo(b), r = v.g.rotation.y; if (p) Sons.jouer('tourbillon'); await anime(.34 + l * .025, u => { v.g.position.lerpVectors(a, b, doux(u)); v.g.position.y = Math.sin(u * Math.PI) * (p ? .9 : .35); v.g.rotation.y = r + doux(u) * Math.PI * 2 * (p ? 3 : 1); const q = u * 26; for (const s of [0, Math.PI]) magie.etin(v.g.position.x + Math.cos(q + s) * .42, v.g.position.y + .3, v.g.position.z + Math.sin(q + s) * .42, c, 0, .4, 0, .5, 0, 1.2); }); if (p) { magie.onde(b.x, b.z, c, 2.6, .55); magie.onde(b.x, b.z, '#ffffff', 1.5, .35); magie.gerbe(b.x, .5, b.z, 26, c, 4, 4, .5); magie.eclair(b.x, 1.5, b.z, c, 3); secousse = .14; choc(b, 1.15, v, p); } },
  async R(v, a, b, p) { await anime(.5, u => { v.g.position.lerpVectors(a, b, doux(Math.min(1, u * 1.25))); v.g.position.y = (u < .7 ? doux(u / .7) : 1 - ((u - .7) / .3) ** 2) * (p ? 1.5 : .8); }); magie.onde(b.x, b.z, '#ffcf4a', p ? 2.6 : 1.3, .5); poussiere(b.x, b.z, 12, 2.5); secousse = p ? .24 : .1; choc(b, 1.3, v, p); if (p) Sons.jouer('boum'); },
};
// Une carte est jouée : elle s'envole, tourne, claque sur la table, puis sa magie file vers ses cibles
const face = new THREE.Quaternion().setFromEuler(new THREE.Euler(Math.PI / 2, 0, 0)), enMonde = (x, y, d) => new V3(x, y, .5).unproject(camera).sub(camera.position).normalize().multiplyScalar(d).add(camera.position), AXES = [new V3(0, 0, 1), new V3(1, 0, 0), new V3(0, 1, 0)];
let depart = 0;
const IMPACTS = { assaut(x, z, c) { magie.gerbe(x, TABLE + .3, z, 40, c, 5, 7); magie.fumee(x, z, '#6d5a50', 9, 1.2, TABLE + .1); }, sort(x, z, c) { magie.sceau(x, z, c, 3.1, 1.3, TABLE + .6); }, garde(x, z) { dome(x, z, 1.7, TABLE); },
  troupe(x, z) { confettis(x, TABLE + .3, z, 34, 3.4); }, poison(x, z, c) { magie.bulles(x, z, c, 34); magie.fumee(x, z, '#a9c24a', 9, 1.1, TABLE + .1); } };
const gPiece = new THREE.CylinderGeometry(.17, .17, .05, 10), matPiece = new THREE.MeshLambertMaterial({ color: lin('#f0bc42'), emissive: lin('#6a4410'), flatShading: true }), gFumi = new THREE.IcosahedronGeometry(.17, 0), matFumi = new THREE.MeshLambertMaterial({ color: lin('#4a4038'), flatShading: true });
const TEINTE_F = { poison: '#a9c24a', troupe: '#efe2ca', garde: '#a9d6ee', assaut: '#7b6a60', sort: '#b79ad0' };
// Le Sorcier tend le doigt : éclair (attaques, sortilèges) ou fumée qui sort de la pièce. Le Brigand lance une dague ou une boule de fumée
async function sortDeMain(k, but, F) {
  const P = enFace, frappe = ['assaut', 'sort'].includes(Cartes.DE[k]), pts = but.map(i => new V3(X(i), .35, Z(i))), mil = pts.reduce((s, p) => s.add(p), new V3()).multiplyScalar(1 / pts.length), fume = p => { magie.fumee(p.x, p.z, TEINTE_F[Cartes.DE[k]], 14, 1.2); magie.gerbe(p.x, .3, p.z, 12, F.lum, 2, 3); Sons.jouer('pouf'); };
  if (P.S.magie) { const fin = mime(P, 'doigt', 1.5, mil); await anime(.42, u => { const b = bout(P); if (u > .3) magie.etin(b.x + Math.random() * .4 - .2, b.y + Math.random() * .4 - .2, b.z, F.lum, 0, .3, 0, .4, 0, 1 + u); }); Sons.jouer(frappe ? 'crepite' : 'magie');
    await Promise.all(pts.map(async (p, j) => { await attend(.01 + j * .07); const b = bout(P); magie.lueur(b.x, b.y, b.z, F.lum, 2, .4); if (frappe) { magie.arc(b, p, F.lum, .5); if (!j) Sons.jouer('foudre'); magie.crepite(p.x, p.z, F.lum, .5, 1.2, 3); magie.impact(p.x, p.z, F.lum, .8); secousse = Math.max(secousse, .12); } else { for (let n = 0; n < 9; n++) { const w = n / 9; magie.etin(b.x + (p.x - b.x) * w, b.y + (p.y - b.y) * w, b.z + (p.z - b.z) * w, F.lum, 0, .2, 0, .5, 0, 1.3); } fume(p); } })); return Promise.race([fin, attend(.4)]);
  }
  mime(P, 'lance', 1.15, mil); await attend(.46); const a = bout(P); await Promise.all(pts.map(async (p, j) => { await attend(.01 + j * .06); Sons.jouer('lancer'); const o = frappe ? maille(P.S.arme) : maille(gFumi, scene, matFumi), dir = Math.atan2(p.x - a.x, p.z - a.z); if (frappe) o.scale.setScalar(2.3);
    await anime(.34, u => { o.position.lerpVectors(a, p, u); o.position.y += Math.sin(u * Math.PI) * 1.1; o.rotation.set(frappe ? Math.PI * .8 + (1 - u) * -14 : u * 9, dir, 0, 'YXZ'); if (frappe) magie.etin(o.position.x, o.position.y, o.position.z, '#dfe8f2', 0, 0, 0, .3, 0, .9); else grain(o.position.x, o.position.y, o.position.z, '#d9b98a', 0, .3, 0, .5, 0, 1); });
    if (frappe) { Sons.jouer('plante'); magie.impact(p.x, p.z, F.lum, .7); poussiere(p.x, p.z, 8, 2); const z = o.rotation.x; anime(.5, u => { o.rotation.x = z + Math.sin(u * 40) * .12 * (1 - u); if (u === 1) scene.remove(o); }); } else { scene.remove(o); fume(p); } })); await attend(.2);
}
// Pour débuter, en histoire et dans la leçon : la carte adverse attend un clic. Le parchemin qui l'explique ne se montre qu'une seule fois (`reg.pauseVue`) ; ensuite la carte attend, sans message. Se coupe dans les réglages
const alire = () => (mode === 'solo' || mode === 'tuto') && reg.lecture !== false && vitesse === 1; let finLecture = () => {};
const lecture = () => { let fini = false; const l = $('lecture'); baisse(); l.querySelector('h3').textContent = tr('{nom} joue une carte', { nom: mode === 'tuto' ? tr(PERSOS[0]) : chef(E).nom }); l.classList.toggle('muette', !!reg.pauseVue); l.classList.remove('cache'); if (!reg.pauseVue) { reg.pauseVue = true; ecris(REGLAGES, reg); } finLecture = () => { fini = true; l.classList.add('cache'); finLecture = () => {}; }; return () => fini; };
$('lecture').onclick = () => { Sons.jouer('carte'); finLecture(); };
// Une fenêtre en parchemin : titre, texte, boutons, et ce qu'elle montre. Elle se met à l'opposé de ce qu'elle montre
let ferme = null; const plusAvis = () => { $('avis').classList.add('cache'); document.querySelectorAll('#paquet .guide').forEach(e => e.classList.remove('guide')); const f = ferme; ferme = null; if (f) f(); };
function avis(titre, texte, boutons, montre, quitte, pas) {
  const a = $('avis'), e = montre && document.querySelector(montre); document.querySelectorAll('#paquet .guide').forEach(x => x.classList.remove('guide')); if (e) { e.classList.add('guide'); e.scrollIntoView({ block: 'nearest' }); } const r = e && e.getBoundingClientRect();
  a.style.alignItems = !r ? 'center' : r.top + r.height / 2 > innerHeight / 2 ? 'flex-start' : 'flex-end'; a.querySelector('h3').textContent = titre; a.querySelector('p').innerHTML = texte; a.querySelector('.pas').innerHTML = pas ? Array.from({ length: pas[1] }, (_, i) => `<i class="${i <= pas[0] ? 'fait' : ''}"></i>`).join('') : ''; ferme = quitte || null;
  const s = a.querySelector('.suites'); s.innerHTML = ''; for (const [t, f, sobre] of boutons) { const b = document.createElement('button'); b.className = 'btn' + (sobre ? ' sobre' : ''); b.textContent = t; b.onclick = () => { Sons.jouer('carte'); ferme = null; plusAvis(); f(); }; s.append(b); } a.classList.remove('cache');
}
async function joueCarte(k, c, cibles) {
  const F = Cartes.fam(k), g = carte3D(k), main = c && cibles.length && (joueCarte.main ?? Math.random() < .55), style = main ? 4 : Math.floor(Math.random() * 4), A = c ? eventail[2].position.clone() : enMonde(depart, -.75, 9), B = enMonde(c ? 0 : .12, c ? .12 : .02, c ? 8.2 : 9.5), q0 = camera.quaternion.clone().multiply(face), tour = new THREE.Quaternion(), axe = AXES[style % 3];
  if (c) geste = 1.1; g.quaternion.copy(q0); g.position.copy(A); Sons.jouer('tourne'); magie.camp = c;
  const traine = () => { for (let i = 0; i < 2; i++) magie.etin(g.position.x + Math.random() - .5, g.position.y + Math.random() - .5, g.position.z + Math.random() - .5, F.lum, 0, -.3, 0, .55, 0, .9); };
  await anime(c ? .5 : .3, u => { const e = 1 - (1 - u) ** 3; g.position.lerpVectors(A, B, e); g.quaternion.copy(q0).multiply(tour.setFromAxisAngle(AXES[0], (1 - e) * (c ? Math.PI * 2 : 1.2))); g.scale.setScalar(.7 + e * .42); traine(); });
  magie.lueur(B.x, B.y - .3, B.z - .3, F.lum, 5, .7, .6); await anime(c ? 1.05 : .16, u => { g.position.y = B.y + Math.sin(u * Math.PI) * .06; g.quaternion.copy(q0).multiply(tour.setFromAxisAngle(AXES[0], Math.sin(u * 6.283) * .05)); });
  const lue = c && alire(); if (lue) { let p = 0; const fini = lecture(); while (!fini()) await anime(.06, u => { const s = p + u * .06; g.position.y = B.y + Math.sin(s * 2) * .06; g.quaternion.copy(q0).multiply(tour.setFromAxisAngle(AXES[0], Math.sin(s * 1.6) * .05)); if (u === 1) p += .06; }); if (cibles.length) { montreCibles(cibles, CARTES[k].rangee); const D = g.position.clone(), H = enMonde(-.62, .3, 9.5); await anime(.35, u => { g.position.lerpVectors(D, H, doux(u)); }); await attend(.7); } }
  const n = posees[c].length, [x, z] = CHUTE[c], C = new V3(x + (Math.random() - .5) * .3, TABLE + .01 + n * .035, z + (Math.random() - .5) * .3), q1 = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, (Math.random() - .5) * .7, 0)), S = g.position.clone();
  if (main) await anime(.32, u => { g.position.lerpVectors(S, C, doux(u)); g.quaternion.slerpQuaternions(q0, q1, doux(u)); }); // la carte se pose sans bruit : le sort viendra de la main
  else if (style === 3) { // elle se plante sur la tranche, tourne comme une toupie et bascule
    const deb = new THREE.Quaternion().setFromEuler(new THREE.Euler(Math.PI / 2, 0, 0)), haut = C.clone().setY(C.y + .82); await anime(.26, u => { g.position.lerpVectors(S, haut, u * u); g.quaternion.slerpQuaternions(q0, deb, u); traine(); }); Sons.jouer('claque'); secousse = .1; magie.onde(C.x, C.z, F.lum, 1, .3, TABLE + .1);
    await anime(.62, u => { g.quaternion.setFromEuler(new THREE.Euler(0, (1 - (1 - u) ** 2) * Math.PI * 5, 0)).multiply(deb); g.position.y = haut.y; traine(); }); const q2 = g.quaternion.clone(); await anime(.17, u => { g.quaternion.slerpQuaternions(q2, q1, u * u); g.position.lerpVectors(haut, C, u * u); });
  } else { const nb = style === 2 ? 3 : 2; await anime(.4, u => { const e = u * u * u; g.position.lerpVectors(S, C, e); g.position.y += Math.sin(u * Math.PI) * 1.1; g.quaternion.slerpQuaternions(q0, q1, e).multiply(tour.setFromAxisAngle(axe, u * Math.PI * 2 * nb)); traine(); }); }
  g.position.copy(C); g.quaternion.copy(q1); posees[c].push(g); if (posees[c].length > 14) { const v = posees[c].shift(); scene.remove(v); v.face.material.dispose(); posees[c].forEach((w, i) => { w.position.y = TABLE + .01 + i * .035; }); }
  const vises2 = CARTES[k].rangee ? Array.from({ length: 8 }, (_, i) => (cibles[0] & 56) + i) : cibles;
  if (main) { Sons.jouer('range'); Sons.jouer('f' + Cartes.DE[k]); Sons.sans(() => magie.embrase(1)); if (!lue) montreCibles(cibles, CARTES[k].rangee); await sortDeMain(k, vises2, F); return efface(); }
  Sons.jouer('claque'); Sons.jouer('f' + Cartes.DE[k]); secousse = .3; arret = .05; Sons.sans(() => { magie.embrase(1); magie.impact(C.x, C.z, F.lum, 1.25, TABLE + .1); IMPACTS[Cartes.DE[k]](C.x, C.z, F.lum); }); reagit(.6); poussiere(C.x, C.z, 18, 4, TABLE + .1);
  const but = vises2; if (!but.length) return attend(.15); if (c && !lue) montreCibles(cibles, CARTES[k].rangee);
  await Promise.all(but.map((i, j) => comete(C, i, F.lum, .3 + j * .04))); if (c) await attend(.25); efface();
}
const comete = (a, i, c, d) => { const b = new V3(X(i), .15, Z(i)), h = 1.8 + Math.random() * 1.2; Sons.jouer('comete'); return anime(d, u => { for (let k = 0; k < 3; k++) { const w = Math.max(0, u - k * .02); magie.etin(a.x + (b.x - a.x) * w, a.y + (b.y - a.y) * w + Math.sin(w * Math.PI) * h, a.z + (b.z - a.z) * w, c, Math.random() * .6 - .3, Math.random() * .4, Math.random() * .6 - .3, .45, 0, 1.9); } if (u === 1) { magie.onde(b.x, b.z, c, .9, .35); magie.lueur(b.x, .4, b.z, c, 1.8, .3); } }); };
const gDome = new THREE.IcosahedronGeometry(.62, 1), dome = (x, z, k = 1, y = 0) => { Sons.jouer('dome'); const m = new THREE.Mesh(gDome, new THREE.MeshBasicMaterial({ color: lin('#7fd0ff'), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, wireframe: true })); m.position.set(x, y + .5 * k, z); scene.add(m); anime(.7, u => { m.scale.setScalar((.5 + .75 * Math.sqrt(u)) * k); m.rotation.y = u * 2; m.material.opacity = 1 - u; if (u === 1) { scene.remove(m); m.material.dispose(); } }); };
const gCorde = new THREE.CylinderGeometry(.035, .035, 1, 5).translate(0, .5, 0), matCorde = new THREE.MeshLambertMaterial({ color: lin('#d9b98a') });
const gBoulet = new THREE.IcosahedronGeometry(.2, 1), matBoulet = new THREE.MeshLambertMaterial({ color: lin('#3a3540'), flatShading: true });
const RECIT = {
  async bouge(e) {
    const v = vue(e.id); if (!v) return; dernier = [e.a, e.d]; but.set(X(e.d), 0, Z(e.d));
    if (e.rouleau) {
      const a = v.g.position.clone(), b = new V3(X(e.d), 0, Z(e.d)), r = Math.atan2(b.x - a.x, b.z - a.z), l = a.distanceTo(b), vic = e.rouleau.map(vue); v.g.rotation.y = r; Sons.jouer('rouleau', .25 + l * .13);
      await anime(.25 + l * .13, u => { v.g.position.lerpVectors(a, b, u * u); secousse = .05; const d = v.g.position.distanceTo(a) + .45; if (Math.random() < .6) grain(v.g.position.x, .1, v.g.position.z, '#d9b98a', (Math.random() - .5) * 2, 1, (Math.random() - .5) * 2, .6, 4, 1.6);
        for (const w of vic) if (!w.plat && (u === 1 || w.g.position.distanceTo(a) < d)) { w.plat = 1; w.g.scale.set(1.35, .1, 1.35); Sons.jouer('prise'); eclat(w.g.position.x, .3, w.g.position.z, 14, [CAMPS(w.p.c).a, CAMPS(w.p.c).d], 3); } });
      return;
    }
    const b = new V3(X(e.d), 0, Z(e.d)); await ALLURE[e.saut && v.p.t !== 'C' ? 'C' : v.p.t](v, v.g.position.clone(), b, e.prise ? (vue(e.prise) || { p: { t: 'P' } }).p.t : ''); v.g.position.copy(b); v.g.scale.setScalar(1);
    if (e.prise) { const w = CAMPS(1 - v.p.c); Sons.jouer('prise'); arret = .07; secousse = Math.max(secousse, .1); eclat(b.x, .4, b.z, 26, [w.a, w.d, w.b, '#fff3d6'], 4.2); magie.fumee(b.x, b.z, '#e6d3b0', 7, .8); reagit(.7); magie.lueur(b.x, .5, b.z, '#fff3d6', 2.4, .2); magie.onde(b.x, b.z, '#fff3d6', 1.2, .3); } else Sons.jouer('pose');
  },
  async mort(e) {
    const v = vue(e.id); if (!v) return; if (e.cause === 'infection') { magie.bulles(X(e.i), Z(e.i), '#b8ee4a', 26); magie.fumee(X(e.i), Z(e.i), '#a9c24a', 9); Sons.jouer('pus'); eclat(X(e.i), .4, Z(e.i), 18, ['#a8c64a', '#6e8f2e'], 2.5); await anime(.5, u => { v.g.position.y = -u * .5; v.g.rotation.z = u * .5; }); }
    if (e.p.t === 'R') { Sons.jouer('boum'); magie.embrase(2); magie.foudre(X(e.i), Z(e.i), '#ffe08a', .7); Sons.jouer('foudre'); vague(X(e.i), Z(e.i), 2.2, v); reagit(1.8); sursaut(X(e.i), Z(e.i), 1.8, v); await anime(.9, u => { v.g.rotation.z = -Math.PI / 2 * Math.min(1, u * u * 1.2); v.g.position.x = X(e.i) + u * .5; }); secousse = .4; magie.impact(X(e.i), Z(e.i), '#ffcf4a', 2.4); magie.fumee(X(e.i), Z(e.i), '#e6d3b0', 18, 1.8); eclat(v.g.position.x, .4, v.g.position.z, 60, ['#f0bc42', '#fff3d6', CAMPS(e.p.c).d], 4); return attend(.5); }
    if (e.p.ref) { Sons.jouer('pouf'); magie.fumee(X(e.i), Z(e.i), '#dff3f8', 14, 1.2); eclat(X(e.i), .5, Z(e.i), 20, ['#bfe6f2', '#ffffff'], 3); vues.delete(v.id); scene.remove(v.g); return attend(.1); }
    if (e.cause === 'foudre') { magie.foudre(X(e.i), Z(e.i), '#ffe08a', .6); magie.crepite(X(e.i), Z(e.i), '#ffe08a', .6, 1.4); magie.impact(X(e.i), Z(e.i), '#ffd45c', 1.5); secousse = .28; await attend(.25); }
    if (e.cause === 'duel') { const x = X(e.i), z = Z(e.i), k = v.g.rotation.y; Sons.jouer('bloque'); await anime(.55, u => { v.g.rotation.y = k + Math.sin(u * 25) * .4 * (1 - u); v.g.position.y = Math.abs(Math.sin(u * 9)) * .25; }); magie.gerbe(x, .5, z, 26, '#ff8a3c', 3); }
    if (e.cause === 'pacte') { magie.colonne(X(e.i), Z(e.i), '#ff4a3a', 5, 1); magie.gerbe(X(e.i), .4, Z(e.i), 34, '#ff4a3a', 2.5, 4); await anime(.45, u => { v.g.position.y = u * 1.4; v.g.rotation.y += .3; }); }
    enterre(v, e.p.c); await attend(.12);
  },
  async bloque(e) { const v = vue(e.id), a = v.g.position.clone(), b = new V3(X(e.d), 0, Z(e.d)); dernier = [e.a, e.d]; let f = 0; await anime(.6, u => { const k = Math.sin(Math.min(1, u * 1.15) * Math.PI) * .72; v.g.position.lerpVectors(a, b, k); coin(v, u, .5); if (u > .45 && !f) { f = 1; Sons.jouer('bloque'); arret = .08; secousse = .18; dome(b.x, b.z); magie.impact(b.x, b.z, '#7fd0ff', 1.3, .4); eclat(b.x, .6, b.z, 26, ['#8a5a36', '#f0bc42'], 4); } }); },
  async maj(e) {
    const v = vue(e.p.id); if (!v) return; const av = v.p, p = e.p, camp = av.c !== p.c;
    if (camp || e.promo || e.mue) { Sons.jouer('magie'); const lx = v.g.position.x, lz = v.g.position.z, lc = camp ? '#c98bff' : e.mue ? '#8fdc6a' : '#ffd45c'; if (e.mue) Sons.jouer(p.t === 'P' ? 'croa' : 'miroir'); if (camp) { magie.crepite(lx, lz, lc, .95, 1.6, 7); Sons.jouer('crepite'); } else magie.colonne(lx, lz, lc, 6, 1.1); magie.eclair(lx, 2, lz, lc, 3); let f = 0; const r = v.g.rotation.y; await anime(.75, u => { coin(v, u, 1.1); v.g.rotation.y = r + doux(u) * Math.PI * (camp ? 3 : 4); if (u > .5 && !f) { f = 1; habille(v, p); if (camp) { magie.fumee(lx, lz, '#cdb2e6', 14, 1.2, .8); Sons.jouer('pouf'); } else if (e.mue) { magie.fumee(lx, lz, '#b5e08a', 16, 1.3, .6); Sons.sans(() => magie.bulles(lx, lz, '#8fdc6a', 18)); } else confettis(lx, 1, lz, 46, 3.4); eclat(v.g.position.x, 1.1, v.g.position.z, 26, ['#f0bc42', '#fff3d6', CAMPS(p.c).d], 2.6); } }); v.g.rotation.y = cap(p); }
    else { const gele = p.gel && !av.gel, neuf = plan(p).length > plan(av).length; habille(v, p); v.p = p; const lx = v.g.position.x, lz = v.g.position.z; if (gele) { Sons.jouer('glace'); secousse = .08; magie.pics(lx, lz, 1.1); magie.fumee(lx, lz, '#dff3f8', 8, .9); magie.impact(lx, lz, '#8fdcff', .9); eclat(lx, .5, lz, 26, ['#bfe6f2', '#ffffff'], 3); } else if (neuf && p.bou && !av.bou) { dome(lx, lz); dome(lx, lz, 1.35); magie.eclair(lx, 1.6, lz, '#7fd0ff', 3); } else if (neuf && p.pie && !av.pie) { magie.gerbe(lx, .5, lz, 22, '#ff8a2b', 2.4); magie.fumee(lx, lz, '#5d5058', 7, .7, .4); } else if (neuf && p.cour && !av.cour) confettis(lx, 1, lz, 34, 2.6); else if (neuf && !p.inf) { magie.crepite(lx, lz, '#ffd45c', .7, 1.2, 4); Sons.jouer('crepite'); } if (av.bou === 1 && !p.bou) { Sons.jouer('bloque'); eclat(lx, .4, lz, 12, ['#8a5a36', '#f0bc42'], 2); } else if (p.inf && !av.inf) Sons.jouer('pus'); else if (neuf) Sons.jouer('magie'); if (gele || neuf) await anime(.3, u => v.g.scale.setScalar(1 + Math.sin(u * Math.PI) * .22)); }
  },
  async case(e) {
    if (e.s) { const l = LUEURS[e.s.k] || '#b8ee4a'; magie.lueur(X(e.i), .4, Z(e.i), l, 2.2, .6); magie.gerbe(X(e.i), .1, Z(e.i), 14, l, 2, 3); if (e.s.k === 'mur') { secousse = .1; poussiere(X(e.i), Z(e.i), 12); } } const c = cases[e.i], k = e.s ? e.s.k : ''; c.jeton = (c.jeton || 0) + 1; const v = [...vues.values()].find(w => Math.abs(w.g.position.x - X(e.i)) < .1 && Math.abs(w.g.position.z - Z(e.i)) < .1); if (k) Sons.jouer(BRUITS[k] || 'pus'); let f = 0;
    const p = anime(.5, u => { if (u > .5 && !f) { f = 1; decore(c, k); } c.h = Math.sin(u * Math.PI) * .5; c.a = u === 1 ? 0 : doux(u) * Math.PI; place(c); if (c.deco) c.deco.scale.setScalar(Math.max(.01, (u - .5) * 2)); if (v) v.g.position.y = c.h + .25 * Math.sin(u * Math.PI); }); await (k ? p : attend(.05));
  },
  async nait(e) { const v = cree(e.p, e.i); if (e.p.ref) { Sons.jouer('miroir'); magie.colonne(X(e.i), Z(e.i), '#bfe6ff', 3, .8); magie.pics(X(e.i), Z(e.i), .7); return anime(.6, u => { const w = Math.max(.02, doux(u)); v.g.scale.set(w, 1, w); v.g.rotation.y = cap(e.p) + (1 - u) * Math.PI * 2; }); } if (e.p.t !== 'P') { const l = cimetiere[e.p.c], n = l.map(w => w.p.t).lastIndexOf(e.p.t); if (n >= 0) { scene.remove(l[n].g); l.splice(n, 1); l.forEach((w, j) => w.g.position.copy(placeMort(e.p.c, j))); } } Sons.jouer('magie'); const pion = e.p.t === 'P', l = pion ? '#ffd45c' : '#a8ffe6'; if (!pion) { magie.foudre(X(e.i), Z(e.i), l, .5); Sons.jouer('foudre'); magie.spirale(X(e.i), Z(e.i), l, 34, 3); } await anime(.42, u => { v.g.position.y = (1 - u * u * u) * 6; v.g.rotation.y += .25; }); v.g.rotation.y = cap(e.p); Sons.jouer('pose'); secousse = .14; magie.impact(X(e.i), Z(e.i), l, .9); magie.fumee(X(e.i), Z(e.i), pion ? '#efe2ca' : '#bfeadd', 12); eclat(X(e.i), .1, Z(e.i), 14, ['#fff3d6', CAMPS(e.p.c).d], 2); },
  async echange(e) { const l = e.l.map(m => ({ v: vue(m.id), a: new V3(X(m.a), 0, Z(m.a)), b: new V3(X(m.d), 0, Z(m.d)) })); magie.spirale(l[0].a.x, l[0].a.z, '#c98bff', 20, 2); Sons.jouer('envol'); await anime(.8, u => l.forEach(({ v, a, b }, i) => { const n = new V3(b.z - a.z, 0, a.x - b.x).normalize(), s = Math.sin(u * Math.PI); v.g.position.lerpVectors(a, b, doux(u)).addScaledVector(n, s * .7); v.g.position.y = s * (i ? .7 : 1.6); magie.etin(v.g.position.x, v.g.position.y + .3, v.g.position.z, '#c98bff', 0, .2, 0, .5, 0); })); Sons.jouer('pose'); for (const { b } of l) poussiere(b.x, b.z); },
  async lance(e) { const v = vue(e.id), a = v.g.position.clone(), b = new V3(X(e.d), 0, Z(e.d)); Sons.jouer('envol'); await anime(.7, u => { saut(v, a, b, 2.8, u); v.g.rotation.x = -doux(u) * Math.PI * 2; grain(v.g.position.x, v.g.position.y + .3, v.g.position.z, '#d9b98a', 0, 0, 0, .4, 1, 1.2); }); v.g.rotation.x = 0; Sons.jouer('impact'); secousse = .16; poussiere(b.x, b.z, 16, 3); magie.onde(b.x, b.z, '#ffb36b', 1.6, .4); },
  async sou(e) {
    if (rel(e.c) && !enFace.S.magie) { const P = enFace; mime(P, 'piece', 1.2); await attend(.3); Sons.jouer('sous'); const a = bout(P), o = maille(gPiece, scene, matPiece); await anime(.6, u => { o.position.set(a.x, a.y + .3 + Math.sin(u * Math.PI) * 2.1, a.z - .5); o.rotation.set(u * 30, 0, .4); magie.etin(o.position.x, o.position.y, o.position.z, '#ffd45c', 0, 0, 0, .3, 0, .8); }); scene.remove(o); magie.gerbe(a.x, a.y + .3, a.z - .5, 14, '#ffd45c', 1.6, 4); return attend(.15); }
    const p = enMonde(rel(e.c) ? 0 : -.85, rel(e.c) ? .55 : -.55, 14); Sons.jouer('sous'); for (let i = 0; i < 22; i++) magie.etin(p.x + Math.random() * .8 - .4, p.y, p.z + Math.random() * .8 - .4, '#ffd45c', Math.random() * 3 - 1.5, 2 + Math.random() * 3, Math.random() * 2 - 1, .9, 6, 1.5); await attend(.35); },
  async jette() { nMain = 0; Sons.jouer('melange'); Sons.jouer(mesMains().S.rire); annonce(tr('Nouvelle main !')); await attend(.3); },
  async deserte(e) { // elle sort un drapeau blanc, puis quitte la table en sautillant
    const v = vue(e.id); eclaireP(); maille(gFanion, v.g); Sons.jouer('envol'); await anime(.4, u => { v.g.position.y = Math.sin(u * Math.PI) * .5; v.g.rotation.y = u * Math.PI * 2; });
    const a = v.g.position.clone(), s = a.x < 0 ? -1 : 1, b = new V3(s * 6.4, TABLE, a.z - 1.2), N = 5; let bond = 0;
    await anime(1.5, u => { const w = u * N, n = Math.floor(w); if (n > bond && n < N) { bond = n; Sons.jouer('choix'); } v.g.position.lerpVectors(a, b, u); v.g.position.y = (Math.abs(v.g.position.x) < 4.5 ? 0 : TABLE) + Math.sin((w - n) * Math.PI) * .75; v.g.rotation.set(0, s * Math.PI / 2, Math.sin(w * Math.PI) * .12); }); magie.fumee(b.x, b.z, '#d8cdb8', 8, .7); Sons.jouer('pouf'); scene.remove(v.g); vues.delete(e.id);
  },
  async cadeau() { eclaireP(); Sons.jouer('magie'); await attend(.1); },
  async montre(e) { const lui = rel(e.c), g = carte3D(e.carte), haut = eventail[2].position.clone(), bas = enMonde(0, -.85, 9), mil = enMonde(0, .1, 8.6), moi = lui ? haut : bas, l = { copie: [tr('Copiée !'), lui ? bas : haut, moi], jette: [lui ? tr('Il te fait perdre une carte !') : tr('Carte détruite !'), lui ? bas : haut, null], reprend: [tr('Repêchée !'), enMonde(lui ? -.7 : .7, lui ? .4 : -.3, 12), moi] }[e.m];
    g.quaternion.copy(camera.quaternion).multiply(face); if (lui) geste = 1.1; Sons.jouer('carte'); annonce(l[0], CARTES[e.carte].nom); await anime(.4, u => { g.position.lerpVectors(l[1], mil, doux(u)); }); await attend(.6);
    if (l[2]) { Sons.jouer('carte'); await anime(.4, u => { g.position.lerpVectors(mil, l[2], doux(u)); g.scale.setScalar(1.12 - u * .5); }); } else { Sons.jouer('claque'); for (let i = 0; i < 40; i++) magie.etin(mil.x + Math.random() - .5, mil.y + Math.random() - .5, mil.z + Math.random() - .5, '#ff8a3c', Math.random() * 2 - 1, 1.5, Math.random() * 2 - 1, .8, -1, 1.2); await anime(.45, u => { g.scale.setScalar(1.12 * (1 - u) + .01); g.rotateZ(u * .25); }); } scene.remove(g); g.face.material.dispose(); },
  async souffle(e) { const v = vue(e.id), a = v.g.position.clone(), b = new V3(X(e.d), 0, Z(e.d)), s = Math.sign(b.z - a.z); Sons.jouer('bourrasque'); await anime(.75, u => { v.g.position.lerpVectors(a, b, doux(Math.max(0, u * 1.4 - .4))); v.g.rotation.x = s * .45 * Math.sin(u * Math.PI); for (let k = 0; k < 3; k++) magie.etin(a.x + Math.random() * 1.6 - .8, .1 + Math.random(), a.z - s * 1.5 + Math.random() * .6, '#dff3ff', 0, .1, s * (6 + Math.random() * 4), .5, 0, 1); }); v.g.rotation.x = 0; poussiere(b.x, b.z, 14, 2.5); Sons.jouer('pose'); },
  async marche(e) { Sons.jouer('tambour'); await anime(.55, u => { for (const m of e.l) { const v = vue(m.id); v.g.position.set(X(m.a), Math.abs(Math.sin(u * Math.PI * 2)) * .3, Z(m.a) + (Z(m.d) - Z(m.a)) * doux(u)); } }); secousse = .12; for (const m of e.l) poussiere(X(m.d), Z(m.d), 6, 1.6); },
  async canon(e) { const v = vue(e.a >= 0 && E ? [...vues.values()].find(w => Math.abs(w.g.position.x - X(e.a)) < .1 && Math.abs(w.g.position.z - Z(e.a)) < .1)?.id : 0), a = new V3(X(e.a), .75, Z(e.a)), b = new V3(X(e.d), .45, Z(e.d)), s = Math.sign(b.z - a.z), m = new THREE.Mesh(gBoulet, matBoulet); Sons.jouer('canon'); secousse = .3; magie.fumee(a.x, a.z + s * .5, '#cfc6ba', 14, 1.2, .7); magie.gerbe(a.x, .8, a.z + s * .5, 20, '#ffb13d', 3); scene.add(m); m.castShadow = true;
    if (v) anime(.4, u => { v.g.position.z = Z(e.a) - s * .3 * Math.sin(u * Math.PI); }); await anime(.16 + a.distanceTo(b) * .03, u => { m.position.lerpVectors(a, b, u); m.position.y += Math.sin(u * Math.PI) * .6; magie.etin(m.position.x, m.position.y, m.position.z, '#ff8a3c', 0, .2, 0, .4, 0, 1.4); }); scene.remove(m); arret = .06; secousse = .35; magie.impact(b.x, b.z, '#ff8a3c', 1.7); eclat(b.x, .4, b.z, 34, ['#ff8a2b', '#5b5560', '#ffd98a'], 4.5); magie.fumee(b.x, b.z, '#6d5a50', 12, 1.3); },
  async balai() { Sons.jouer('balai'); await anime(.8, u => { const x = -4.4 + u * 8.8; for (let k = 0; k < 5; k++) { const z = Math.random() * 8 - 4; magie.etin(x, .1 + Math.random() * .4, z, '#dff3ff', 3, .8, 0, .5, 1, 1); if (k < 2) grain(x, .1, z, '#d9b98a', 3, 1.5, 0, .5, 4, 1.4); } }); },
  async vol(e) { const lui = rel(e.c), g = carte3D(e.carte), haut = eventail[2].position.clone(), bas = enMonde(0, -.85, 9), mil = enMonde(0, .1, 8.6), [A, B] = lui ? [bas, haut] : [haut, bas], q = camera.quaternion.clone().multiply(face); g.quaternion.copy(q); if (lui) geste = 1.1; Sons.jouer('carte'); annonce(lui ? tr('Il te vole une carte !') : tr('Carte volée !'), CARTES[e.carte].nom);
    let corde = null; if (lui && !enFace.S.magie) { geste = 0; const P = enFace; mime(P, 'tire', 2, bas); corde = maille(gCorde, scene, matCorde); corde.visible = false; await attend(.5); Sons.jouer('lancer'); const noue = q => { const a = bout(P); corde.visible = true; corde.position.copy(a); corde.quaternion.setFromUnitVectors(vb.set(0, 1, 0), va.copy(q).sub(a).normalize()); corde.scale.set(1, a.distanceTo(q), 1); }; const q = new V3(); await anime(.26, u => noue(q.lerpVectors(bout(P), bas, u))); Sons.jouer('plante'); corde.noue = noue; } // le Brigand attrape la carte au lasso
    const suit = () => { if (corde) corde.noue(g.position); };
    await anime(.4, u => { g.position.lerpVectors(A, mil, doux(u)); suit(); }); await attend(corde ? .25 : .7); Sons.jouer('carte'); await anime(.4, u => { g.position.lerpVectors(mil, B, doux(u)); suit(); if (u === 1 && corde) scene.remove(corde); g.scale.setScalar(1.12 - u * .5); }); scene.remove(g); g.face.material.dispose(); },
  async trappe(e) { const v = vue(e.id); Sons.jouer('carte'); magie.fumee(X(e.a), Z(e.a), '#b79ad0', 14, 1.1); Sons.jouer('pouf'); await anime(.28, u => { v.g.position.y = -u * 1.4; v.g.scale.setScalar(1 - u * .7); }); v.g.position.set(X(e.d), -1.2, Z(e.d)); magie.fumee(X(e.d), Z(e.d), '#b79ad0', 14, 1.1); Sons.jouer('magie'); await anime(.34, u => { v.g.position.y = -1.2 * (1 - u) + Math.sin(u * Math.PI) * .8; v.g.scale.setScalar(.3 + u * .7); }); eclat(X(e.d), .1, Z(e.d), 14, ['#e9d3a4', '#a8623c'], 2); },
  async seisme(e) {
    Sons.jouer('seisme'); for (let x = 0; x < 8; x++) { const c = cases[e.y * 8 + x]; c.jeton = (c.jeton || 0) + 1; c.a = 0; } const ids = e.ids.map(id => id ? vue(id) : null), dep = ids.map((v, x) => X(x)), sg = (cote ? -1 : 1) * e.s0;
    magie.embrase(1); poussiere(-3.5, Z(e.y * 8), 14, 3); poussiere(3.5, Z(e.y * 8), 14, 3); await anime(.95, u => { secousse = .3 * (1 - u); for (let q = 0; q < 2; q++) grain(Math.random() * 8 - 4, 0, Z(e.y * 8) + (Math.random() < .5 ? -.5 : .5), Math.random() < .5 ? '#8a5a36' : '#d9b98a', Math.random() * 2 - 1, 3 + Math.random() * 2, Math.random() * 2 - 1, .8, 8, 2.2); const s = doux(u); for (let x = 0; x < 8; x++) { const i = e.y * 8 + x, dernierX = x === (e.s0 > 0 ? 7 : 0), y = dernierX ? Math.sin(u * Math.PI) * 1.5 : 0, dx = sg * (dernierX ? -7 * s : s); cases[i].h = y; if (u < 1) place(cases[i], dx); if (ids[x]) ids[x].g.position.set(dep[x] + dx, y + Math.abs(Math.sin(u * 22 + x)) * .06, Z(i)); } if (Math.random() < .5) grain(Math.random() * 8 - 4, 0, Z(e.y * 8), '#d9b98a', 0, 1.6, 0, .6, 5, 1.4); });
    for (let x = 0; x < 8; x++) { const c = cases[e.y * 8 + x]; c.h = 0; decore(c, e.sol[x] ? e.sol[x].k : ''); }
  },
  async rou(e) { const v = vue(e.id); magie.fumee(v.g.position.x, v.g.position.z, '#7b6a60', 10, 1); magie.gerbe(v.g.position.x, .3, v.g.position.z, 26, '#ff8a3c', 3); secousse = .12; v.rou = true; habille(v, v.p); Sons.jouer('mur'); await anime(.35, u => coin(v, u, .5)); },
  async boum(e) { Sons.jouer('boum'); secousse = .5; arret = .08; magie.impact(X(e.i), Z(e.i), '#ff8a2b', 2.6); magie.fumee(X(e.i), Z(e.i), '#4d434a', 22, 1.9); magie.gerbe(X(e.i), .4, Z(e.i), 60, '#ffb13d', 6, 7); reagit(1.2); eclat(X(e.i), .4, Z(e.i), 46, ['#ff8a2b', '#ffd98a', '#5b5560'], 5); await attend(.2); },
  async elan() { Sons.jouer('magie'); magie.embrase(1.6); for (const v of vues.values()) if (v.p.c === E.tour) magie.etin(v.g.position.x, .3, v.g.position.z, '#ff8a3c', 0, 2.4, 0, .7, 0, 2); await attend(.25); },
  carte: e => joueCarte(e.carte, rel(e.c), e.cibles),
  tour(e) { magie.camp = e.c; },
  async mat() { annonce(tr('Échec et mat !')); await attend(.7); },
  async roi(e) { const r = chef(E); annonce(r.nom); Sons.jouer('ennemi'); magie.embrase(1.4); secousse = .15; const w = [...vues.values()].find(v => v.p.t === 'R' && v.p.c); if (w) { const [x, z] = [w.g.position.x, w.g.position.z]; if (e.ef === 'givre') magie.pics(x, z, 1.2); else if (e.ef === 'malade') { magie.bulles(x, z, '#b8ee4a', 34); magie.fumee(x, z, '#a9c24a', 10); } else confettis(x, 1.2, z, 50, 3.6); anime(.5, u => coin(w, u, 1)); } await attend(.8); },
  async relique(e) { if (!e.c) { const el = document.querySelector(`#reliques [data-r=${e.r}]`); if (el && el.animate) el.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.5) rotate(-12deg)' }, { transform: 'scale(1)' }], 450); Sons.jouer('magie'); } },
};
// --- Émotes. `qui` : 0 = le joueur (on voit ses mains en bas), 1 = le personnage d'en face
// Un choc sur la table : chaque objet part selon son poids, retombe avec la vraie gravité, rebondit un peu et vacille avant de se poser. `x, z` : où l'on a frappé
const sauts = new Map(), G = 26, HAUT = { ouvert: .06, livre: .05, bourse: .1, potions: .13, chope: .09, de: .5, pieces: .2 }, TIC = 1 / 180;
function bondit(o, h, bascule, r, actif) { // `r` : rayon de la base, `actif` : encore libre ?
  let q = sauts.get(o); if (!q) sauts.set(o, q = { y0: o.position.y, y: 0, v: 0, ax: o.rotation.x, az: o.rotation.z, x: 0, z: 0, wx: 0, wz: 0, r, actif, ecrit: o.position.y }); const a = Math.random() * 6.283; q.v = Math.max(q.v, 0) + Math.sqrt(2 * G * h); q.wx += Math.cos(a) * bascule; q.wz += Math.sin(a) * bascule;
}
function majSauts(dt) { for (const [o, q] of sauts) {
  const fini = libre => { o.rotation.x = q.ax; o.rotation.z = q.az; if (libre) o.position.y = q.y0; sauts.delete(o); }; if (Math.abs(o.position.y - q.ecrit) > 1e-4 || (q.actif && !q.actif())) { fini(false); continue; } // une autre animation a pris la main
  for (let t = Math.min(dt, .05); t > 1e-6; t -= TIC) { const d = Math.min(t, TIC); q.v -= G * d; q.y += q.v * d; if (q.y <= 0) { q.y = 0; if (q.v < -.7) { q.v *= -.3; q.wx = q.wx * .45 - q.x * 9; q.wz = q.wz * .45 - q.z * 9; } else { q.v = 0; q.wx += (-q.x * 420 - q.wx * 9) * d; q.wz += (-q.z * 420 - q.wz * 9) * d; } } q.x += q.wx * d; q.z += q.wz * d; }
  if (!q.y && !q.v && Math.hypot(q.x, q.z) < .004 && Math.hypot(q.wx, q.wz) < .08) { fini(true); continue; }
  o.rotation.x = q.ax + q.x; o.rotation.z = q.az + q.z; o.position.y = q.ecrit = q.y0 + q.y + q.r * (Math.abs(Math.sin(q.x)) + Math.abs(Math.sin(q.z))); q.ecrit = o.position.y; } // penché, il s'appuie sur son bord
  for (const f of feux) f.fl.position.y = f.pied.position.y + f.h;
}
const pieceBondit = (v, h, b) => { const libre = () => vues.has(v.id) && !v.porte; if (libre() && (sauts.has(v.g) || v.g.position.y < .05)) bondit(v.g, h, b, .3, libre); };
function toutSaute(f, z) { secousse = Math.max(secousse, .32 * f); const au = (o, g) => { const d = Math.min(Math.hypot(o.position.x - 2.2, o.position.z - z), Math.hypot(o.position.x + 2.2, o.position.z - z)); attend(.001 + d * .009).then(() => g(f * f / (1 + d * .07) * (.7 + Math.random() * .6))); }; // l'onde part des poings et faiblit
  for (const v of vues.values()) au(v.g, k => pieceBondit(v, .3 * k, 1.6 * k)); PROPS.forEach((p, i) => au(objets[i], k => { const h = HAUT[p[0]]; bondit(objets[i], h * k, (p[0] === 'de' ? 5 : p[0] === 'potions' || p[0] === 'chope' ? 1 : .35) * k, p[0] === 'de' ? .3 : .6); }));
  for (const q of feux) au(q.pied, k => bondit(q.pied, .06 * k, .5 * k, .5)); for (const o of [...posees[0], ...posees[1]]) au(o, k => bondit(o, .12 * k, 0, 0)); for (let i = 0; i < 16; i++) grain(Math.random() * 14 - 7, TABLE + .05, Math.random() * 12 - 6, '#d9b98a', 0, 1.5, 0, .5, 5, 1.2); }
async function emote(qui, k) {
  const P = qui ? enFace : mesMains();
  if (k === 'poing') { mime(P, 'poing', 1.5); for (const d of [.44, .62]) { await attend(d); Sons.jouer('poing'); const z = qui ? -5.6 : 6; toutSaute(d < .5 ? .85 : 1.2, z); reagit(.5); poussiere(-2.2, z, 9, 2.6, TABLE + .1); poussiere(2.2, z, 9, 2.6, TABLE + .1); } }
  else if (k === 'bravo') { mime(P, 'bravo', 2.1); for (let i = 0; i < 6; i++) { await attend(i ? .231 : .42); Sons.jouer('bravo'); } }
  else { mime(P, qui ? 'ricane' : 'frotte', 1.7); await attend(.25); Sons.jouer(P.S.rire); await attend(1.3); }
}
let dernEmote = -9;
const EMOTES = ['poing', 'bravo', 'ricane'], reponse = () => { const P = E; attend(.9).then(() => { if (E === P && P && !enFace.mime && Math.random() < .6) emote(1, EMOTES[Math.floor(Math.random() * 3)]); }); };
$('emotes').querySelectorAll('button').forEach(b => { b.querySelector('img').src = Cartes.icone({ poing: 'emPoing', bravo: 'emBravo', ricane: 'emRicane' }[b.dataset.k]); b.onclick = () => { if (!E || $('emotes').classList.contains('pause')) return; $('emotes').classList.add('pause'); setTimeout(() => $('emotes').classList.remove('pause'), 3500); emote(0, b.dataset.k); if (mode === 'ligne') Salon.envoie({ t: 'emote', k: b.dataset.k }); else if (mode !== 'local') reponse(); }; });
// L'adversaire tenu par l'ordinateur réagit à ce qu'il vient de vivre, pas plus d'une fois tous les trois tours
function ressent(l) { if (mode === 'local' || mode === 'ligne') return ''; const eux = 1 - cote; for (const e of l) { if (e.k === 'mort' && 'DT'.includes(e.p.t) && Math.random() < (e.p.t === 'D' ? .8 : .4)) return e.p.c === eux ? 'poing' : 'ricane'; if (e.k === 'maj' && e.p.c === eux && e.promo && Math.random() < .7) return 'ricane'; if (e.k === 'vol' && e.c === eux && Math.random() < .5) return 'ricane'; if (e.k === 'mat') return e.c === eux ? (Math.random() < .5 ? 'bravo' : 'poing') : 'ricane'; } return ''; }
// Les événements semblables qui se suivent sur des pièces ou des cases différentes se jouent ensemble
const cible1 = e => e.k === 'maj' ? 'p' + e.p.id : e.k === 'case' ? 'c' + e.i : e.k === 'mort' && e.p.t !== 'R' ? 'm' + e.id : '';
// Une animation ratée ne doit jamais arrêter la partie : `accorde` remet l'image en ordre
const raconte = async () => { const P = E, l = E.evts.splice(0), sent = ressent(l), fini = P.fin != null; while (l.length && E === P) { const e = l.shift(), lot = [e], vus = new Set([cible1(e)]); while (cible1(e) && l.length && l[0].k === e.k && cible1(l[0]) && !vus.has(cible1(l[0]))) { vus.add(cible1(l[0])); lot.push(l.shift()); } if (RECIT[e.k]) try { await Promise.all(lot.map(x => RECIT[x.k](x))); } catch (err) { console.error(err); } } if (E === P) accorde(); if (sent && E === P && (fini || E.n - dernEmote > 2)) { dernEmote = E.n; const p = emote(1, sent); if (fini) await Promise.race([p, attend(1.9)]); } };

// --- Marques sur les cases
const marques = [], gPoint = new THREE.CylinderGeometry(.17, .19, .05, 8), gCadre = (() => { const s = new THREE.Shape(), t = new THREE.Path(), a = .48, b = .37; s.moveTo(-a, -a); s.lineTo(a, -a); s.lineTo(a, a); s.lineTo(-a, a); t.moveTo(-b, -b); t.lineTo(b, -b); t.lineTo(b, b); t.lineTo(-b, b); s.holes.push(t); return new THREE.ExtrudeGeometry(s, { depth: .04, bevelEnabled: false }).rotateX(-Math.PI / 2); })();
const matM = {}; const matMarque = c => matM[c] || (matM[c] = new THREE.MeshBasicMaterial({ color: lin(c) }));
const marque = (i, g, c) => { const m = new THREE.Mesh(g, matMarque(c)); m.position.set(X(i), g === gPoint ? .03 : .01, Z(i)); scene.add(m); marques.push(m); };
const efface = () => { while (marques.length) scene.remove(marques.pop()); };
const montreCibles = (l, rangee) => { for (const i of l) if (rangee) for (let x = 0; x < 8; x++) marque((i & 56) + x, gCadre, '#ffcf4a'); else marque(i, gCadre, '#ffcf4a'); };
function marquer() {
  menace = !!E && Core.menaces(E, cote).length > 0; vises = E && !verrou && !carte && choisie >= 0 ? Core.legauxDe(E, choisie).filter(m => !etapeT() || m.d === etapeT().coup[1]) : []; vers(); tient(); $('ombre').classList.toggle('danger', !verrou && menace); efface(); if (!E || verrou) return;
  if (carte) { if (carte.C.rangee) { if (survol >= 0) montreCibles([survol], 1); } else { montreCibles(carte.permis); carte.cibles.forEach(i => marque(i, gCadre, '#ffffff')); } return; }
  for (const i of Core.menaces(E, cote)) marque(i, gCadre, '#ff5a3c');
  if (choisie < 0 && fleche.i >= 0) marque(fleche.i, gCadre, '#ffcf4a'); if (choisie >= 0) { marque(choisie, gCadre, '#ffffff'); for (const m of vises) { const prend = E.b[m.d] || m.k === 'ep', c = prend ? '#ffcf4a' : '#7fd98a'; marque(m.d, prend ? gCadre : gPoint, c); } }
}
let vises = [], sort = '';
function tient() { const t = $('tenue'); t.classList.toggle('cache', !carte); if (carte && t.k !== carte.i + '/' + E.n) { t.k = carte.i + '/' + E.n; t.innerHTML = ''; t.append(boutonCarte(E.j[cote].main[carte.i], Core.prix(E, cote, E.j[cote].main[carte.i]), annule)); } if (!carte) t.k = ''; } // la carte choisie attend dans le coin, hors du plateau

// --- Portraits des rois et icônes des reliques, dessinés une fois
const IMG = {}; function vignettes() {
  const T = 160, r = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true }); r.setSize(T, T, false); r.outputEncoding = THREE.sRGBEncoding; const s = new THREE.Scene(), cam = new THREE.PerspectiveCamera(26, 1, .1, 40), l = new THREE.DirectionalLight(lin('#ffe9c4'), .85); l.position.set(-3, 6, 5); s.add(new THREE.HemisphereLight(lin('#fff3dc'), lin('#7a5f78'), .62), l);
  for (const k in M.V) { const g = M.F(M.V[k]), m = new THREE.Mesh(g, mat); g.computeBoundingSphere(); const b = g.boundingSphere; s.add(m); cam.position.copy(b.center).add(new V3(.42, .5, 1).normalize().multiplyScalar(b.radius / Math.sin(13 * Math.PI / 180) * .86)); cam.lookAt(b.center); r.render(s, cam); IMG[k] = r.domElement.toDataURL(); s.remove(m); g.dispose(); }
  M.GENS.forEach((S, n) => { const h = new THREE.Group(), l = [[S.capuche, matTissu], [S.yeux, matFeu]].map(([q, m]) => { const o = new THREE.Mesh(q.clone(), m); h.add(o); return o; }); s.add(h); cam.position.set(1.1, .6, 8); cam.lookAt(0, -.35, 0); r.render(s, cam); IMG['p' + n] = r.domElement.toDataURL(); r.setSize(T * 2, T * 2, false); cam.position.set(1.2, .65, [9.4, 8.2, 9.2, 9.2, 10.6, 8.4, 8.4][n]); cam.lookAt(0, [-.4, -.1, .05, .1, .46, .18, .02][n], 0); r.render(s, cam); IMG['g' + n] = r.domElement.toDataURL(); r.setSize(T, T, false); s.remove(h); l.forEach(o => o.geometry.dispose()); });
  { const q = M.geoPiece('P', 0), m = new THREE.Mesh(q, mat); q.computeBoundingSphere(); const b = q.boundingSphere; s.add(m); cam.position.copy(b.center).add(new V3(.2, .55, 1).normalize().multiplyScalar(b.radius / Math.sin(13 * Math.PI / 180) * .9)); cam.lookAt(b.center); r.render(s, cam); IMG.pionJ = r.domElement.toDataURL(); s.remove(m); }
  r.dispose(); r.forceContextLoss(); for (const k of [...Object.keys(RELIQUES), 'eGarde', 'eMarche', 'eFeu', 'eCoffre', 'eMystere']) IMG[k] = Cartes.icone(k); IMG.or = Cartes.icone('eOr');
}

// --- Interface
let nMain = 0; const relance = id => { const e = $(id); e.classList.remove('va'); void e.offsetWidth; e.classList.add('va'); }, annonce = (t, s = '') => { $('annonce').textContent = t; if (s) { const p = document.createElement('small'); p.textContent = s; $('annonce').append(p); } relance('annonce'); };
const boutonCarte = (k, prix, clic) => { const D = CARTES[k] || RELIQUES[k], b = document.createElement('button'); b.className = 'carte'; b.innerHTML = Cartes.html(k, prix); b.style.setProperty('--lum', Cartes.fam(k).lum); b.setAttribute('aria-label', `${D.nom}. ${D.prix != null ? tr('Énergie : {n}', { n: prix ?? D.prix }) + '. ' : ''}${D.texte}`); Cartes.incline(b); b.onpointerenter = () => Sons.jouer($('paquet').contains(b) ? 'frole' : 'survol'); b.onclick = clic; return b; };
// Au doigt, pas de survol : un premier appui montre la carte en grand (#loupe), un second, sur elle ou sur la grande, confirme. `loupe` : { b, k, i, c, suite }, i = place dans la main
let doigt = false, loupe = null; for (const [k, f] of [['pointerdown', e => e.pointerType !== 'mouse'], ['keydown', () => false]]) addEventListener(k, e => { doigt = f(e); document.body.classList.toggle('doigt', doigt); }, true);
const baisse = () => { if (!loupe) return; loupe.b.classList.remove('vue'); loupe = null; $('loupe').classList.add('cache'); };
const regarde = (b, k, prix, mot, suite, i = -1) => { if (loupe && loupe.b === b) return suite(); baisse(); loupe = { b, k, i, c: cote, suite }; b.classList.add('vue'); const l = $('loupe'); l.innerHTML = ''; l.append(boutonCarte(k, prix), Object.assign(document.createElement('p'), { textContent: mot }), Object.assign(document.createElement('small'), { textContent: tr('À côté : la reposer') })); l.classList.toggle('main', i >= 0); l.classList.remove('cache'); };
const auDoigt = (b, k, mot, clic) => { b.onclick = () => doigt ? regarde(b, k, undefined, mot, () => { baisse(); clic(); }) : clic(); return b; };
// #loupe couvre tout l'écran, sauf la main : c'est l'endroit touché qui décide, sur la grande carte ou à côté
$('loupe').onclick = e => { if (!loupe) return; const r = $('loupe').firstChild.getBoundingClientRect(); if (e.clientX > r.left && e.clientX < r.right && e.clientY > r.top && e.clientY < r.bottom) return loupe.suite(); Sons.jouer('carte'); baisse(); };
const refus = k => E.j[cote].energie < Core.prix(E, cote, k) ? tr('Pas assez d’énergie') : tr(CARTES[k].refus || 'Aucune cible pour cette carte');
const motMain = k => verrou || E.tour !== cote ? tr('Attends ton tour') : mode === 'tuto' && etapeT().carte !== k ? tr('Pas encore, suis la leçon') : Core.jouable(E, cote, k) ? tr('Appuie encore pour la jouer') : refus(k);
const touche = (b, i) => { const k = E.j[cote].main[i]; if (doigt) regarde(b, k, Core.prix(E, cote, k), motMain(k), () => { if (motMain(k) !== tr('Appuie encore pour la jouer')) return Sons.jouer('non'); baisse(); prendCarte(i); }, i); else prendCarte(i); };
// Une gemme = son contour ; la table (le plat du dessus) est le même contour réduit, et chaque facette entre les deux prend la lumière selon son côté
const GEMMES = [['#e0283c', [[7, 2], [17, 2], [23, 9], [12, 26], [1, 9]]], ['#ff7a1f', [[12, 1], [20, 10], [21, 18], [12, 27], [3, 18], [4, 10]]], ['#22b45a', [[7, 2], [17, 2], [21, 7], [21, 21], [17, 26], [7, 26], [3, 21], [3, 7]]], ['#1fc7c4', [[12, 1], [22, 11], [12, 27], [2, 11]]], ['#2f6cf0', [[12, 1], [22, 7], [22, 21], [12, 27], [2, 21], [2, 7]]], ['#a13cf0', [[9, 1], [17, 4], [21, 17], [14, 27], [4, 22], [4, 9]]]].map(([c, p]) => {
  const n = p.length, m = [0, 1].map(k => p.reduce((s, q) => s + q[k], 0) / n), t = p.map(q => q.map((v, k) => m[k] + (v - m[k]) * .52 - (k ? .8 : 0))), pt = l => l.map(q => q.map(v => v.toFixed(1)).join()).join(' '), b = new THREE.Color(c), mix = (l, s) => '#' + b.clone().lerp(new THREE.Color(l > 0 ? '#ffffff' : '#12061e'), Math.abs(l) * s).getHexString();
  const facettes = p.map((q, i) => { const r = p[(i + 1) % n], x = (q[0] + r[0]) / 2 - m[0], y = (q[1] + r[1]) / 2 - m[1]; return [pt([q, r, t[(i + 1) % n], t[i]]), -(x * .6 + y * .8) / Math.hypot(x, y)]; }), poly = (a, f) => `<polygon points="${a}" fill="${f}" stroke="${f}" stroke-width=".3"/>`, svg = (k, s) => (cl => `<svg class="${k ? 'f' : ''} ${cl}" style="--g:${c}" viewBox="0 0 24 28" aria-hidden="true">${s}</svg>`);
  return [svg(0, `<polygon points="${pt(p)}" fill="#140b0a" opacity=".62"/>`), svg(1, `<polygon points="${pt(p)}" fill="${c}" stroke="#1a0c12" stroke-width="2.4" stroke-linejoin="round"/>` + facettes.map(([a, l]) => poly(a, mix(l, l > 0 ? .5 : .55))).join('') + poly(pt(t), mix(1, .16)) + poly(pt([t[0], t[1], t[n - 1]]), mix(1, .62)))];
});
const gemmes = (el, n) => { const av = el.n; if (av === n) return; el.n = n; el.innerHTML = GEMMES.map((g, i) => g[+(i < n)](av == null ? '' : i >= av && i < n ? 'neuve' : i < av && i >= n ? 'brisee' : '')).join(''); el.setAttribute('role', 'img'); el.setAttribute('aria-label', tr('Énergie : {n}', { n })); };
function dire(t, s) { if (mode === 'tuto') t = ''; $('dire').classList.toggle('cache', !t); $('dire').innerHTML = t ? t + (s ? `<small>${s}</small>` : '') : ''; }
function affiche() {
  const J = E.j[cote], A = E.j[1 - cote], n = J.main.length; gemmes(document.querySelector('#moi .force'), J.energie); gemmes(document.querySelector('#adv .force'), A.energie);
  $('tas').innerHTML = mode === 'defi' ? tr('Tour {n} sur 2', { n: Math.min(2, E.n) }) : tr('Tour {n}', { n: Math.max(1, E.n) }) + '<br>' + tr('Pioche {n}', { n: J.pioche.length });
  if (carte == null && nMain > n) nMain = n; $('main').innerHTML = ''; J.main.forEach((k, i) => {
    const b = boutonCarte(k, Core.prix(E, cote, k), () => touche(b, i)), a = i - (n - 1) / 2, ok = !verrou && E.tour === cote && Core.jouable(E, cote, k) && (mode !== 'tuto' || montree(k)); if (mode === 'tuto' && !verrou && montree(k)) b.classList.add('guide'); b.classList.add(ok ? 'prete' : 'attend'); if (E.tour === cote && !Core.jouable(E, cote, k)) b.classList.add('cher'); if (carte && carte.i === i) b.classList.add('prise'); if (i >= nMain) b.classList.add('neuve');
    b.style.setProperty('--r', a * 3.4 + 'deg'); b.style.setProperty('--y', a * a * 3 + 'px'); b.style.setProperty('--d', i * -.7 + 's'); $('main').append(b);
  });
  if (loupe && loupe.i >= 0) { const { i, k, c } = loupe; if (!carte && c === cote && J.main[i] === k) { loupe.b = $('main').children[i]; loupe.b.classList.add('vue'); $('loupe').querySelector('p').textContent = motMain(k); } else baisse(); }
  explique(); if (n > nMain) Sons.jouer(nMain ? 'pioche' : 'melange'); nMain = n; $('reliques').innerHTML = J.reliques.map(r => `<img src="${IMG[r]}" data-r="${r}" alt="${RELIQUES[r].nom}">`).join('');
  $('reliques').querySelectorAll('img').forEach(m => { m.onpointerenter = e => bulle(e, RELIQUES[m.dataset.r].nom, RELIQUES[m.dataset.r].texte); m.onpointerleave = () => bulle(); });
  montrePouvoir(J); const bloque = !verrou && !Core.legaux(E).length; $('passe').classList.toggle('cache', !bloque); if (bloque) $('passe').textContent = Core.echec(E, cote) ? tr('Coucher mon roi') : tr('Passer le tour');
  $('main').classList.toggle('cachee', mode === 'local' && vuPar !== cote); if (verrou) dire(E.fin == null && E.tour !== cote && mode !== 'local' ? tr('{nom} réfléchit…', { nom: E.duo ? tr(PERSOS[gens()[1 - cote]]) : chef(E).nom }) : '');
  else if (carte) dire(tr(carte.C.dire[carte.cibles.length]), tr('Clic sur la carte pour annuler'));
  else if (E.coups > 1) dire(tr('Élan : joue deux coups')); else if (E.second) dire(tr('Encore un coup')); else if (Core.menaces(E, cote).length) dire(tr('Ton roi est en échec !'), sort === 'carte' ? tr('Aucun coup ne le sauve : trouve la bonne carte') : tr('Tu dois le mettre à l’abri ce tour')); else dire('');
}
// Mon héros et son pouvoir, au-dessus des reliques. La Diseuse se sert du sien en cliquant dessus
let vueJ = -1; const eclaireP = () => { const b = $('pouvoir'); b.classList.remove('eclair'); void b.offsetWidth; b.classList.add('eclair'); };
function montrePouvoir(J) {
  const p = J.perso, b = $('pouvoir'), la = estHeros(p); b.classList.toggle('cache', !la); if (!la) return;
  const nom = tr(PERSOS[p]), texte = tr(Core.POUVOIRS[p - Core.HEROS]) + (J.don ? ' ' + tr('Déjà fait dans ce duel.') : ''), pret = p === Core.HEROS + 2 && !verrou && Core.peutJeter(E, cote); b.querySelector('img').src = IMG['g' + p]; b.setAttribute('aria-label', nom + '. ' + texte); b.classList.toggle('servi', !!J.don); b.classList.toggle('pret', pret);
  b.onpointerenter = e => { if (e.pointerType === 'mouse') bulle(e, nom, texte + (pret ? ' ' + tr('Clique pour t’en servir.') : '')); }; b.onpointerleave = () => { bulle(); vueJ = -1; };
  b.onclick = e => { const r = b.getBoundingClientRect(); if (doigt && vueJ !== E.n) { vueJ = E.n; return bulle({ clientX: r.left, clientY: r.top }, nom, texte + (pret ? ' ' + tr('Appuie encore pour t’en servir.') : '')); } vueJ = -1; bulle(); if (!pret || verrou) return p === Core.HEROS + 2 && Sons.jouer('non'); fais({ k: 'jette' }); };
}
function bulle(e, titre, texte) { const b = $('bulle'); b.classList.toggle('cache', !e); if (!e) return; b.innerHTML = `<b>${titre}</b>${texte || ''}`; const r = b.getBoundingClientRect(); b.style.left = Math.min(innerWidth - r.width - 8, e.clientX + 18) + 'px'; b.style.top = Math.max(8, e.clientY - r.height - 12) + 'px'; }
const etats = i => { const p = E.b[i], s = E.sol[i], l = []; if (p) { if (p.bou) l.push(tr('Bouclier : la prochaine attaque rebondit.') + (p.bou < 99 ? ' ' + tr('Encore {n} tour adverse.|Encore {n} tours adverses.', { n: p.bou - (p.c === E.tour ? 1 : 0) }) : '')); if (p.pie) l.push(tr('Piégé : qui le prend explose.')); if (p.cav) l.push(tr('Saute aussi comme un cavalier.')); if (p.cour) l.push(tr('Se déplace aussi comme un roi.')); if (p.gel) l.push(tr('Gelé : {n} tour.|Gelé : {n} tours.', { n: p.gel })); if (p.inf) l.push(tr('Infecté : meurt s’il reste ici.')); if (p.ref) { const n = p.ref - (p.c === E.tour ? 0 : 1); l.push(n > 0 ? tr('Reflet : disparaît dans {n} tour.|Reflet : disparaît dans {n} tours.', { n }) : tr('Reflet : va disparaître.')); } }
  if (s) l.push(s.k === 'trou' ? tr('Gouffre : rien n’y passe.') : s.k === 'ronce' ? tr('Ronces : la première pièce qui s’arrête ici perd son tour suivant.') : s.k === 'bombe' ? (s.n > 1 ? tr('Bombe : explose dans {n} tours.', { n: s.n }) : tr('Bombe : elle explose à la fin du tour !')) : s.k === 'mur' ? tr('Rempart : encore {n} tour.|Rempart : encore {n} tours.', { n: s.n }) : tr('Case infectée : encore {n} tour.|Case infectée : encore {n} tours.', { n: s.n })); return l; };

// --- Déroulement
let crie = 0, ouvrier = null; try { ouvrier = new Worker('core.js'); } catch {}
const pense = () => new Promise(ok => { const s = JSON.parse(JSON.stringify({ ...E, evts: [] })), ici = () => ok(Core.ia(s)); if (!ouvrier) return setTimeout(ici, 30); ouvrier.onmessage = e => ok(e.data); ouvrier.onerror = () => { ouvrier = null; ici(); }; ouvrier.postMessage(s); });
// Une action = { k: 'coup', a, d }, { k: 'carte', i, cibles } ou { k: 'passe' } : la même forme pour un clic et pour un message venu d'internet
function execute(a) {
  if (a.k === 'coup') { const m = Core.legaux(E).find(m => m.a === a.a && m.d === a.d); if (!m) return false; Core.jouerCoup(E, m); return true; }
  if (a.k === 'carte') return Array.isArray(a.cibles) && Core.jouerCarte(E, a.i, a.cibles);
  if (a.k === 'jette') return Core.jette(E);
  if (a.k !== 'passe' || Core.legaux(E).length) return false; if (Core.echec(E, E.tour)) Core.mat(E); else E.coups = 0; return true;
}
const empreinte = () => { const s = JSON.stringify([E.b, E.sol, E.j, E.graine, E.tour, E.n]); let h = 7; for (let i = 0; i < s.length; i++) h = Math.imul(h, 31) + s.charCodeAt(i) | 0; return h; };
const fais = a => { if (mode === 'tuto') pasT++; if (mode === 'ligne') Salon.envoie({ t: 'a', a, e: empreinte() }); return agis(() => execute(a)); };
async function agis(f) { const P = E; verrou = true; choisie = -1; carte = null; efface(); bulle(); f(); affiche(); await raconte(); if (E === P) await suite(); }
async function suite() {
  const P = E;
  while (E === P) {
    if (E.fin != null) { affiche(); Sons.calme(); return finDuel(); }
    if (E.coups <= 0) { Core.finTour(E); affiche(); await raconte(); continue; }
    sort = Core.issue(E); if (sort === 'mat') { Core.mat(E); await raconte(); continue; }
    if (mode === 'defi' && E.tour !== cote) { if (E.n > 1) return finDefi(); if (defiJ.vu !== E) { defiJ.vu = E; if (!defiJ.ok && !defiJ.sol) { defiJ.n++; noteDefi(); } } }
    if (mode !== 'tuto' && Core.echec(E, E.tour)) Sons.tension();
    if (mode === 'local' && vuPar !== E.tour) { await attend(vuPar < 0 ? .1 : .7); if (E !== P) return; await rideau(E.tour); if (E !== P) return; }
    if (E.tour === cote && E.demo) { await attend(E.n > 1 ? 1.2 : 1.6); if (E !== P) return; if (!demo.length) { const s = Core.matEnUn(E); demo = s ? enPas(s) : [{ k: 'passe' }]; } const a = demo.shift(); execute(a.nom ? { ...a, i: E.j[cote].main.indexOf(a.nom) } : a); affiche(); await raconte(); continue; } // la solution du défi se joue toute seule
    if (E.tour === cote) { verrou = false; affiche(); marquer(); if (Core.menaces(E, cote).length) Sons.jouer('echec'); return; }
    if (sort || Core.echec(E, E.tour)) { if (E.n !== crie) annonce(tr('Échec !')); crie = E.n; } affiche(); let coup;
    if (mode === 'tuto') { await attend(1); if (E !== P) return; execute(REPLIQUES.shift() || { k: 'passe' }); }
    else if (mode === 'ligne') { const m = await Salon.recoit(); if (E !== P || !m) return; if (m.e !== empreinte() || !m.a || !execute(m.a)) { Salon.ferme(); return coupure(tr('Les deux échiquiers ne sont plus d’accord.')); } coup = m.a.k === 'coup'; }
    else { const [r] = await Promise.all([pense(), attend(.55)]); if (E !== P) return; coup = !!r.coup; if (r.coup) Core.jouerCoup(E, r.coup); else if (r.carte != null) { if (!Core.jouerCarte(E, r.carte, r.cibles)) E.coups = 0; } else if (Core.echec(E, E.tour)) Core.mat(E); else E.coups = 0; }
    affiche(); await raconte(); if (E === P && coup && E.fin == null && Core.menaces(E, cote).length) annonce(tr('Échec !'));
  }
}
// --- À deux : même écran (`local`, un rideau cache les cartes entre deux tours) ou par internet (`ligne`)
let mode = 'solo', vuPar = -1, partie = null; const gens = () => partie && partie.gens || [0, 1]; // le personnage de chaque camp
const rideau = c => new Promise(ok => { const r = $('rideau'); r.querySelector('img').src = IMG['p' + gens()[c]]; r.querySelector('h2').textContent = tr('{nom} : à ton tour', { nom: tr(PERSOS[gens()[c]]) }); r.classList.remove('cache'); void r.offsetWidth; r.classList.add('va'); $('pret').focus({ preventScroll: true });
  const P = E, moment = Date.now(); $('pret').onclick = () => { if (Date.now() - moment < 350) return; if (E !== P) return fermeRideau(); nMain = 0; vuPar = c; tourne(c); affiche(); fermeRideau(); Sons.jouer('carte'); ok(); }; });
const fermeRideau = () => { $('rideau').classList.remove('va'); setTimeout(() => { if (!$('rideau').classList.contains('va')) $('rideau').classList.add('cache'); }, 300); };
function enTete() { const R = chef(E), q = s => document.querySelector('#adv ' + s); if (mode === 'tuto') { q('img').src = IMG.p0; q('h2').textContent = tr(PERSOS[0]); q('p').textContent = tr('Il t’apprend à tricher.'); return; } if (mode === 'defi') { q('img').src = IMG['roi' + E.roi]; q('h2').textContent = tr('Défi du jour'); q('p').textContent = tr('Mets son roi échec et mat en deux tours, avec ces trois cartes.'); return; } q('img').src = E.duo ? IMG['p' + gens()[1 - cote]] : E.garde ? IMG['p' + PERSO_GARDE[E.garde - 1]] : IMG['roi' + E.roi + (noir ? 'b' : '')]; q('h2').textContent = E.duo ? tr(PERSOS[gens()[1 - cote]]) : R.nom; q('p').textContent = E.duo ? (mode === 'robot' ? tr('Robot, niveau {n}.', { n: cAdv }) : mode === 'ligne' ? (partie.classe ? tr('Joueur, niveau {n}.', { n: cAdv }) : tr('Ton ami, de l’autre côté de la table.')) : tr('En attente de son tour.')) : R.regle; }
function lanceDuo(p) { p = { ...p, compte: 0 }; gain = ''; // p = { mode, decks, graine, noir, cote, gens }
  partie = p; mode = p.mode; noir = p.noir; vuPar = -1; const qui = noir ? 1 : 0; installe(Core.nouveau({ deck: p.decks[0], duo: p.decks[1], graine: p.graine, noir, niv: p.niv }), mode === 'local' ? qui : p.cote, tr(PERSOS[gens()[mode === 'local' ? qui : 1 - p.cote]]), mode === 'local' ? tr('Les blancs commencent') : qui === p.cote ? tr('Tu as les blancs : à toi de commencer') : tr('Tu as les noirs : les blancs commencent'));
}
const alea = () => Math.floor(Math.random() * 1e9);
// Choisir son personnage, avant le paquet. `cle` : le dernier choix, retenu ; `pris` : déjà choisi par l'autre joueur sur le même écran
const CLE_Q = 'gambit-perso', estPerso = n => Number.isInteger(n) && n >= 0 && n < PERSOS.length, estHeros = n => estPerso(n) && n >= Core.HEROS; let moiP = 0, montreP = null, heros = Core.HEROS;
function choisitP(suite, titre = () => tr('Choisis ton personnage'), cle = CLE_Q, pris = -1, seul = false) { // seul : en histoire, seulement les trois héros, avec leur pouvoir (`Core.POUVOIRS`)
  const vu = lis(cle); $('gens').innerHTML = ''; $('titreG').textContent = titre(); montreP = () => choisitP(suite, titre, cle, pris, seul); $('gens').classList.toggle('seul', seul);
  PERSOS.forEach((nom, n) => { if (seul && !estHeros(n)) return; const b = document.createElement('button'), i = new Image(), t = document.createElement('span'); i.src = IMG['g' + n]; i.alt = ''; t.textContent = tr(nom); b.append(i, t); if (seul) { const d = document.createElement('small'); d.textContent = tr(Core.POUVOIRS[n - Core.HEROS]); b.append(d); } b.disabled = n === pris; b.setAttribute('aria-pressed', n === vu && n !== pris); b.onclick = () => { ecris(cle, n); Sons.jouer(M.GENS[n].rire); suite(n); }; $('gens').append(b); });
  for (const k of ['accueil', 'choix', 'paquet', 'salon']) $(k).classList.add('cache'); $('qui').classList.remove('cache');
}
$('retourQ').onclick = () => { $('qui').classList.add('cache'); $('menu').onclick(); };
function aDeux() { // sur le même écran : chacun son personnage puis son paquet
  const paquetDe = (n, cle, bouton, suite) => atelier({ cle, titre: () => tr('{nom} : ton paquet', { nom: tr(PERSOS[n]) }), bouton, suite });
  choisitP(p => paquetDe(p, CLE_P, () => tr('Au second joueur'), a => choisitP(q => paquetDe(q, 'gambit-paquet-2', () => tr('Commencer le duel'), b => lanceDuo({ mode: 'local', decks: [a, b], gens: [p, q], graine: alea(), noir: force ?? Math.random() < .5 })), () => tr('Second joueur : ton personnage'), 'gambit-perso-2', p)), () => tr('Premier joueur : ton personnage'));
}
// Salon : l'hôte est le camp 0 et tire la partie au sort
let paquets = [null, null], gensL = [0, 1], encore = [false, false], hote = false;
let recueE = 0;
const VERSION = 5, motS = t => { $('motS').textContent = t; };
function salon() { rapide = false; $('titreS').textContent = tr('Contre un ami'); $('accueil').classList.add('cache'); $('choix').classList.add('cache'); $('salon').classList.remove('cache'); $('porte').classList.remove('cache'); $('hote').classList.add('cache'); motS(''); }
function coupure(raison) { fermeTout(); offre(tr('Partie interrompue'), raison, [], null, [...(rapide && monPaquet ? [[tr('Autre adversaire'), () => { $('choix').classList.add('cache'); cherche(monPaquet); }]] : []), [tr('Retour à l’accueil'), () => { $('choix').classList.add('cache'); accueil(); }]]); }
function debute() { if (!hote || !paquets[0] || !paquets[1]) return; const p = { classe: rapide ? 1 : 0, decks: paquets, gens: gensL.slice(), graine: alea(), noir: force ?? Math.random() < .5 }; encore = [false, false]; Salon.vide(); Salon.envoie({ t: 'go', ...p }); $('salon').classList.add('cache'); lanceDuo({ mode: 'ligne', cote: 0, ...p }); }
const ecoute = { perdu: coupure, relie() { paquets = [null, null]; encore = [false, false]; Sons.jouer('trouve'); $('salon').classList.add('cache'); Salon.envoie({ t: 'salut', v: VERSION });
    choisitP(n => atelier({ cle: CLE_P, titre: () => tr('{nom} : ton paquet', { nom: tr(PERSOS[n]) }), bouton: () => tr('Je suis prêt'), suite(d) { moiP = n; paquets[hote ? 0 : 1] = d; gensL[hote ? 0 : 1] = n; Salon.envoie({ t: 'paquet', d, p: n }); if (hote && paquets[1]) return debute(); $('salon').classList.remove('cache'); $('porte').classList.add('cache'); $('hote').classList.add('cache'); motS(tr('Ton ami choisit encore ses cartes…')); } })); },
  message(m) {
    const bon = d => valide(d) && d.length === TAILLE;
    if (m.t === 'salut') { if (m.v !== VERSION) { Salon.ferme(); coupure(tr('Vous n’avez pas la même version du jeu : rechargez la page tous les deux.')); } }
    if (m.t === 'paquet' && Number.isFinite(m.c)) { cAdv = borne(m.c); rAdv = Number.isFinite(m.r) ? Math.max(54, Math.min(350, m.r)) : 60; }
    if (m.t === 'emote') { if (E && E.duo && mode === 'ligne' && EMOTES.includes(m.k) && Date.now() - recueE > 2500) { recueE = Date.now(); emote(1, m.k); } }
    else if (m.t === 'paquet' && hote && bon(m.d)) { paquets[1] = m.d.slice(); gensL[1] = estPerso(m.p) ? m.p : 1; if (paquets[0]) debute(); }
    else if (m.t === 'encore') { encore[hote ? 1 : 0] = true; if (hote && encore[0]) debute(); else if (E && E.fin != null) document.querySelector('#choix p').textContent = partie.classe ? tr('Il veut sa revanche.') : tr('Ton ami veut sa revanche.'); }
    else if (m.t === 'go' && !hote && Array.isArray(m.decks) && m.decks.every(bon) && Number.isInteger(m.graine)) { Salon.vide(); encore = [false, false]; $('salon').classList.add('cache'); $('choix').classList.add('cache'); lanceDuo({ mode: 'ligne', cote: 1, classe: rapide ? 1 : 0, decks: m.decks, gens: Array.isArray(m.gens) && m.gens.length === 2 && m.gens.every(estPerso) ? m.gens : [0, 1], graine: m.graine, noir: !!m.noir }); }
  } };
async function ouvreSalon(f) { motS(tr('Connexion…')); Sons.lance(); try { await f(); } catch (e) { $('porte').classList.remove('cache'); $('hote').classList.add('cache'); motS(e.message); } }
const adresse = k => location.origin + location.pathname + '?salon=' + k, chezSoi = /^(localhost|127\.|\[::1\])/.test(location.hostname);
$('creer').onclick = () => ouvreSalon(async () => { hote = true; const k = await Salon.creer(ecoute); if (!k) return; $('porte').classList.add('cache'); $('hote').classList.remove('cache'); $('code').textContent = k; motS(chezSoi ? tr('Le jeu n’est pas encore en ligne : pour l’instant, ce code ne marche que sur cet ordinateur.') : tr('En attente de ton ami…')); });
$('rejoindre').onclick = () => { const k = Salon.code($('saisie').value); if (k.length !== 5) return motS(tr('Le code a 5 lettres.')); hote = false; ouvreSalon(() => Salon.rejoindre(k, ecoute)); };
$('saisie').onkeydown = e => { e.stopPropagation(); if (e.key === 'Enter') $('rejoindre').click(); };
$('copier').onclick = async () => { try { await navigator.clipboard.writeText(adresse($('code').textContent)); motS(tr('Lien copié. En attente de ton ami…')); } catch { motS(tr('Copie impossible : donne-lui le code.')); } };
// --- Partie rapide : douze secondes pour trouver quelqu'un, sinon un robot du même niveau. `niveau` est un classement à la chess.com (formule Glicko) gardé dans le navigateur : c = niveau, r = incertitude (grande au début : le niveau bouge beaucoup, puis d'environ 8 points), n = parties, j = jour de la dernière
const CLE_N = 'gambit-niveau', niveau = Object.assign({ c: 0, n: 0 }, lis(CLE_N)), ATTENTE = 12, borne = c => Math.max(100, Math.min(3000, Math.round(c))); if (!niveau.r) niveau.r = niveau.n ? 150 : 350; let cAdv = 800, rAdv = 60, gain = '', monPaquet = null;
// Les robots, du plus faible au plus fort. Leur niveau vient de 304 parties jouées entre eux, sans cartes ; celui de 1000 sert de repère, estimé et non mesuré sur chess.com
const ROBOTS = [[225, { prof: 1, flou: 14 }], [400, { prof: 1, flou: 6 }], [480, { prof: 1, flou: 3, bourde: .6 }], [560, { prof: 1, flou: 1.2, bourde: .35 }], [660, { prof: 1, flou: .9, bourde: .15 }], [780, { prof: 2, flou: 1.5, bourde: .45 }], [880, { prof: 2, flou: 1, bourde: .22 }], [1000, { prof: 2, flou: .5, bourde: .08 }], [1100, { prof: 3, flou: .5, bourde: .12, prudent: 1 }], [1300, { prof: 3, flou: 0, prudent: 1 }]];
const forceBot = c => ROBOTS.reduce((a, b) => Math.abs(b[0] - c) < Math.abs(a[0] - c) ? b : a);
const PAQUETS_BOT = [Core.DEPART, ['foudre', 'canon', 'elan', 'rouleau', 'recrue', 'recrue', 'gourde', 'gourde', 'duel', 'catapulte', 'brocante', 'cafe'], ['infection', 'nuage', 'ronces', 'gel', 'gel', 'verglas', 'crapaud', 'gourde', 'dime', 'sabotage', 'brocante', 'bouclier'], ['conversion', 'trahison', 'confusion', 'miroir', 'metamorphose', 'portail', 'vol', 'vol', 'dime', 'gourde', 'brocante', 'recrue'], ['renfort', 'renfort', 'recrue', 'recrue', 'tambour', 'armure', 'couronne', 'adoubement', 'mercenaire', 'gourde', 'gourde', 'brocante']];
const classee = () => !!(partie && partie.classe && E && E.duo && !partie.compte);
function glicko(c, r, cA, rA, s) { const q = Math.LN10 / 400, g = 1 / Math.sqrt(1 + 3 * (q * rA / Math.PI) ** 2), e = 1 / (1 + 10 ** (g * (cA - c) / 400)), v = 1 / (r * r) + q * q * g * g * e * (1 - e); return [borne(c + q / v * g * (s - e)), Math.max(54, Math.sqrt(1 / v))]; }
function score(s) { if (!classee()) return; partie.compte = 1; const av = niveau.c, jour = Math.floor(Date.now() / 864e5), r = Math.min(350, Math.sqrt(niveau.r ** 2 + 100 * Math.max(0, jour - (niveau.j || jour)))); [niveau.c, niveau.r] = glicko(av, r, cAdv, rAdv, s); niveau.n++; niveau.j = jour; ecris(CLE_N, niveau); const d = niveau.c - av; gain = ' ' + tr('Niveau {n} ({d}).', { n: niveau.c, d: (d < 0 ? '−' : '+') + Math.abs(d) }); }
// Première partie rapide : on choisit son niveau de départ, comme à l'inscription sur chess.com
const DEPARTS = [['Je découvre', 400], ['Débutant', 800], ['Intermédiaire', 1200], ['Avancé', 1600]];
const situe = suite => { if (niveau.c) return suite(); $('accueil').classList.add('cache'); offre(tr('Ton niveau aux échecs ?'), tr('Les mêmes repères que sur chess.com. Il s’ajustera vite dès tes premières parties.'), [], null, DEPARTS.map(([nom, c]) => [tr(nom) + ' · ' + c, () => { Object.assign(niveau, { c, r: 350, n: 0 }); ecris(CLE_N, niveau); $('choix').classList.add('cache'); suite(); }]).concat([[tr('Retour'), () => { $('choix').classList.add('cache'); accueil(); }, 1]])); };
const ecouteR = { perdu(m) { if (E && E.fin == null && E.n > 1) score(1); coupure(m + gain); gain = ''; }, message: m => ecoute.message(m),
  relie(role) { hote = role === 'hote'; paquets = [null, null]; encore = [false, false]; paquets[hote ? 0 : 1] = monPaquet; gensL = [0, 1]; gensL[hote ? 0 : 1] = moiP; Sons.jouer('trouve'); motS(tr('Adversaire trouvé !')); Salon.envoie({ t: 'salut', v: VERSION }); Salon.envoie({ t: 'paquet', d: monPaquet, p: moiP, c: niveau.c, r: Math.round(niveau.r) }); } };
async function cherche(d) { monPaquet = d; rapide = true; $('salon').classList.remove('cache'); $('porte').classList.add('cache'); $('hote').classList.add('cache'); $('titreS').textContent = tr('Partie rapide'); motS(tr('On cherche un adversaire…')); const n = ++tourS; let r = null; try { r = await Promise.race([Salon.file(ecouteR, ATTENTE, VERSION), new Promise(ok => setTimeout(ok, (ATTENTE + 2) * 1000))]); } catch {} if (n !== tourS || r || Salon.relie) return; Salon.ferme(); motS(tr('Personne à table : un robot proche de ton niveau prend la place.')); await new Promise(ok => setTimeout(ok, 1500)); if (n === tourS) contreRobot(d); }
let rapide = false, tourS = 0;
function contreRobot(d) { const [fort, niv] = forceBot(niveau.c || 800); cAdv = fort; rAdv = 60; const c = Math.random() < .5 ? 0 : 1, b = tire(PAQUETS_BOT, 1)[0], lui = tire(PERSOS.map((_, n) => n).filter(n => n !== moiP), 1)[0]; $('salon').classList.add('cache'); lanceDuo({ mode: 'robot', cote: c, decks: c ? [b, d] : [d, b], gens: c ? [lui, moiP] : [moiP, lui], graine: alea(), noir: force ?? Math.random() < .5, niv, classe: 1 }); }
$('rapide').onclick = () => { Sons.lance(); situe(() => choisitP(n => { moiP = n; atelier({ cle: CLE_P, titre: () => tr('{nom} : ton paquet', { nom: tr(PERSOS[n]) }), bouton: () => tr('Chercher un adversaire'), suite: cherche }); })); };
$('quitteS').onclick = () => { tourS++; Salon.ferme(); $('salon').classList.add('cache'); accueil(); };
function prendCarte(i) {
  if (verrou) return; if (carte && carte.i === i) return annule(); const k = E.j[cote].main[i], C = CARTES[k]; if (mode === 'tuto' && etapeT().carte !== k) return Sons.jouer('non');
  if (!Core.jouable(E, cote, k)) { Sons.jouer('non'); annule(); return dire(refus(k)); }
  choisie = -1; const rc = $('main').children[i].getBoundingClientRect(); depart = (rc.left + rc.width / 2) / innerWidth * 2 - 1; if (!C.n) return fais({ k: 'carte', i, cibles: [] }); Sons.jouer('carte'); carte = { i, C, cibles: [], permis: mode === 'tuto' ? etapeT().cibles : C.cibles(E, cote, []) }; affiche(); marquer();
}
function annule() { carte = null; choisie = -1; affiche(); marquer(); }
function clicCase(i) {
  if (verrou || !E) return; if (mode === 'tuto' && !carte && (!etapeT().coup || !etapeT().coup.includes(i))) return Sons.jouer('non');
  if (carte) {
    if (i < 0 || !carte.permis.includes(i)) { if (!doigt) return Sons.jouer('non'); Sons.jouer('carte'); return annule(); } carte.cibles.push(i); const { i: n, C, cibles } = carte;
    if (cibles.length === C.n) return fais({ k: 'carte', i: n, cibles }); carte.permis = C.cibles(E, cote, cibles); Sons.jouer('choix'); affiche(); return marquer();
  }
  if (choisie >= 0) { const m = vises.find(m => m.d === i); if (m) return fais({ k: 'coup', a: m.a, d: m.d }); }
  const p = i >= 0 && E.b[i]; choisie = p && p.c === cote && i !== choisie ? i : -1; if (choisie >= 0) { Sons.jouer('choix'); if (p.gel) dire(tr('Cette pièce est gelée')); else if (!Core.legauxDe(E, i).length) dire(...(Core.coupsDe(E, i).length ? [tr('Impossible'), tr('Ton roi serait en échec')] : [tr('Cette pièce ne peut pas bouger')])); else affiche(); } else affiche(); marquer();
}
function duel() { // commence le duel en cours de la partie ; la couleur est tirée au sort à chaque fois
  const e = ici(), garde = e.t === 'garde' ? e.r : 0; mode = 'solo'; noir = course.noir = force ?? Math.random() < .5; sauve();
  installe(Core.nouveau({ roi: course.roi, garde, deck: course.deck, noir, reliques: course.reliques, mieux: course.mieux, perso: course.perso, bonus: !garde && course.maudit ? 3 : 0, graine: course.graine + course.roi * 101 + garde * 7 }), 0, (garde ? Core.GARDES[garde - 1] : ROIS[course.roi]).nom, noir ? tr('Tu joues les noirs : il commence') : tr('Tu joues les blancs : à toi de commencer'));
}
const gFanion = M.F(g => g.l('boisC', [.2, .2, .05], [.24, 1.05, .05], .025, .02, 5).t('#f6efdd', .47, .72, .05, .44, .3, .03, .4, .03, [0, .2, 0])); // le drapeau blanc du pion qui déserte
function installe(partieNeuve, bas, titre, sousTitre) { // pose une partie toute neuve sur la table ; `bas` : camp en bas de l'écran
  E = partieNeuve; fermeRideau(); Sons.ambiance('duel');
  for (const v of vues.values()) scene.remove(v.g); vues.clear(); for (const l of cimetiere) { l.forEach(v => scene.remove(v.g)); l.length = 0; } range(0); range(1); nMain = 0; dernier = []; carte = null; choisie = -1; verrou = true;
  crie = 0; dernEmote = -9; for (const P of [...persos, ...miennes]) P.mime = null; tourne(bas);
  $('accueil').classList.add('cache'); $('choix').classList.add('cache'); $('jeu').classList.remove('cache'); $('menu').classList.remove('cache'); affiche(); annonce(titre, sousTitre);
  for (const v of vues.values()) { const d = v.i * .006; v.g.position.y = 6; anime(.55 + d * 2, u => { const w = Math.max(0, (u - d) / (1 - d)); v.g.position.y = (1 - w * w) * 6; }); } magie.embrase(1); attend(.5).then(() => { magie.sceau(0, 0, '#ffcf4a', 9, 1.8); magie.onde(0, 0, '#ffcf4a', 6, .8); secousse = .25; }); Sons.jouer('seisme'); const P = E; attend(1.2).then(() => { if (E === P) suite(); }); dresse();
}
// --- Tutoriel : une vraie partie de deux tours, position et mains préparées. `LECON` : ce que dit le Sorcier, et la seule action permise ; sans action, un bouton « Suite »
const CLE_T = 'gambit-tuto', LECON = [
  { t: 'Bienvenue à ma table', d: 'Tu connais les échecs ? Ici, rien ne change : mêmes pièces, même but, mettre le roi adverse échec et mat. Sauf qu’on a le droit de tricher.' },
  { t: 'Tes cartes', d: 'Voici tes tricheries. Le chiffre sur la carte est son prix.', montre: '#main' },
  { t: 'Ton énergie', d: 'Ces gemmes paient tes cartes. Tu en gagnes une par tour. Ce que tu ne dépenses pas reste, jusqu’à six.', montre: '#moi .force' },
  { t: 'Joue une carte', d: 'Son cavalier garde le roi, et un pion garde le cavalier. Clique sur <b>{gel}</b>.', carte: 'gel', cibles: [54], puis: 'Maintenant, clique sur le pion fléché. Gelé, il ne pourra plus rien reprendre.' },
  { t: 'Puis joue un coup', d: 'Tu peux jouer autant de cartes que tu peux en payer. C’est ton coup d’échecs qui termine ton tour. Choisis ton fou.', coup: [38, 45], puis: 'Prends le cavalier : personne ne peut te punir.' },
  { t: 'Lui aussi triche', d: 'Il a gelé ton fou et mangé un pion. Mais un nouveau tour te donne une gemme et une carte : tu viens de piocher <b>{elan}</b>.', montre: 'elan' },
  { t: 'Il te manque une gemme', d: '{elan} coûte 3 et tu n’as que 2. Bois ta <b>{gourde}</b> : elle coûte 1 énergie et en rend 2.', carte: 'gourde' },
  { t: 'Enchaîne les cartes', d: 'Voilà, tu as 3 gemmes. Joue <b>{elan}</b> : deux coups dans le même tour.', carte: 'elan' },
  { t: 'Premier coup', d: 'Son roi n’a plus de gardien. Amène ta dame.', coup: [3, 39], puis: 'Pose-la ici, face au roi.' },
  { t: 'Deuxième coup', d: 'Il n’a pas eu le temps de répondre. Reprends ta dame et finis-le.', coup: [39, 55], puis: 'Ton autre fou la protège : c’est échec et mat !' },
];
let pasT = 0, REPLIQUES = []; const etapeT = () => mode === 'tuto' ? LECON[pasT] || {} : null, montree = k => { const L = etapeT(); return L.montre === '#main' || L.montre === k || L.carte === k; };
function explique() { // la bulle du Sorcier ; elle se tait pendant les animations
  const L = etapeT(), b = $('lecon'), la = !!L && !!L.t && !verrou; b.classList.toggle('cache', !la); $('jeu').classList.toggle('tuto', !!L); document.querySelector('#moi .force').classList.toggle('guide', la && L.montre === '#moi .force'); if (!la) return;
  b.querySelector('h3').textContent = tr(L.t); b.querySelector('p').innerHTML = tr(L.puis && (carte || choisie >= 0) ? L.puis : L.d, { gel: CARTES.gel.nom, elan: CARTES.elan.nom, gourde: CARTES.gourde.nom }).replace(/ ([:?!])/g, '\u00a0$1'); b.querySelector('#pas').innerHTML = LECON.map((_, i) => `<i class="${i <= pasT ? 'fait' : ''}"></i>`).join(''); $('suiteT').classList.toggle('cache', !!(L.carte || L.coup));
}
$('suiteT').onclick = () => { if (verrou || !etapeT() || etapeT().carte || etapeT().coup) return; pasT++; Sons.jouer('carte'); affiche(); marquer(); };
const fleche = new THREE.Mesh(new THREE.ConeGeometry(.2, .46, 4).rotateX(Math.PI), matMarque('#ffcf4a')); fleche.visible = false; fleche.i = -1; scene.add(fleche);
function vers() { const L = etapeT(); fleche.i = !L || verrou || !E ? -1 : carte ? L.cibles[0] : L.coup ? L.coup[+(choisie >= 0)] : -1; }
async function tutoriel() {
  Sons.lance(); await pret; const mien = ['gel', 'gourde', 'recrue'], pioche = ['recrue', 'bouclier', 'brocante', 'mur', 'bouclier', 'elan'], sien = ['rouleau', 'rouleau', 'elan', 'elan'];
  if (battues < 1) { voile(tr('Le Sorcier s’installe…'), .2); await Promise.all([...new Set([...mien, ...pioche, ...sien])].flatMap(k => [k + '/fond', k + '/fig', CARTES[k].prix + '/prix']).map(Cartes.prepare)); }
  const e = Core.nouveau({ graine: 7 }), pose = (l, c) => l.split(' ').forEach(s => { const i = s.charCodeAt(1) - 97 + (s[2] - 1) * 8; e.b[i] = { id: ++e.ids, t: s[0], c, m: 1 }; }); e.b.fill(null);
  pose('Rg1 Dd1 Ta1 Tf1 Fd3 Fg5 Pa2 Pb2 Pc3 Pf2 Pg2 Ph2', 0); pose('Rg8 Db7 Ta8 Tf8 Fd7 Cf6 Pa7 Pd6 Pe5 Pf7 Pg7 Ph7', 1);
  Object.assign(e.j[0], { energie: 3, main: mien, pioche }); Object.assign(e.j[1], { energie: 2, main: ['gel'], pioche: sien });
  mode = 'tuto'; noir = false; pasT = 0; REPLIQUES = [{ k: 'carte', i: 0, cibles: [45] }, { k: 'coup', a: 49, d: 9 }]; installe(e, 0, tr('La leçon du Sorcier'), tr('Deux minutes, et tu sais tricher'));
}
function finTuto() {
  ecris(CLE_T, 1); Sons.jouer('gagne'); confettis(0, 4, 0, 160, 6); magie.gerbe(0, 3, 0, 60, '#ffd45c', 6, 3, .6); const P = E, neuf = !lis(CLE);
  attend(1.9).then(() => { if (E === P) offre(tr('Tu sais tricher'), tr('Avant une partie, tu composes un paquet de 12 cartes. Pour débuter, garde le paquet conseillé : il est déjà prêt. Pense aussi à lire tes cartes à chaque tour, avant de bouger une pièce.'), [], null, [...(neuf ? [[tr('Affronter le premier roi'), nouvelle]] : []), [tr('Refaire la leçon'), tutoriel, 1], [tr('Menu'), () => $('menu').onclick(), 1]]); });
}
$('tuto').onclick = tutoriel;
// --- Le défi du jour (defis.js) : mat en deux tours avec trois cartes. `defiJ` : { j: jour, n: essais, ok, serie: jours réussis de suite, dernier: dernier jour réussi }. Un essai compte dès le premier tour joué
const CLE_D = 'gambit-defi'; let defiJ = null; const autreJour = chezSoi && /[?&]defi=\d/.test(location.search) ? +new URLSearchParams(location.search).get('defi') : null; // ?defi=20820 : le défi d'un autre jour, sur cet ordinateur seulement
const litDefi = () => { const j = autreJour ?? Defis.jour(), d = lis(CLE_D) || {}; return d.j === j ? d : { j, n: 0, ok: 0, serie: d.dernier === j - 1 ? d.serie : 0, dernier: d.dernier }; }, noteDefi = () => ecris(CLE_D, { ...defiJ, vu: undefined });
let demo = []; const enPas = ([cartes, coups]) => [...cartes.map(([nom, ...cibles]) => ({ k: 'carte', nom, cibles })), ...coups.map(m => ({ k: 'coup', a: m.a, d: m.d }))];
// Voir la solution ferme le défi jusqu'au lendemain (`defiJ.sol`) : il ne se rejoue plus, seule la solution se revoit
const montreSol = () => { defiJ.sol = 1; defiJ.serie = 0; noteDefi(); return defi(true); }, clos = () => { $('accueil').classList.add('cache'); offre(tr('Défi terminé'), tr('Tu as vu la solution. Un nouveau défi t’attend demain.'), [], null, [[tr('Revoir la solution'), montreSol, 1], [tr('Menu'), () => quitte()]]); };
const avoue = () => offre(tr('Voir la solution ?'), tr('Elle se jouera sous tes yeux, mais tu ne pourras plus tenter ce défi, et ta série de jours repartira de zéro.'), [], null, [[tr('Réessayer'), () => defi()], [tr('Montre-moi'), montreSol, 1]]);
async function defi(sol) {
  Sons.lance(); await pret; defiJ = litDefi(); if (defiJ.sol && sol !== true) return clos(); const e = Defis.partie(defiJ.j), l = e.j[0].main; if (battues < 1) { voile(tr('On bat les cartes…'), .2); await Promise.all(l.flatMap(k => [k + '/fond', k + '/fig', CARTES[k].prix + '/prix']).map(Cartes.prepare)); }
  mode = 'defi'; noir = false; if (sol === true) { e.demo = 1; demo = enPas(Defis.du(defiJ.j).solution); } installe(e, 0, tr('Défi du jour'), sol === true ? tr('Regarde bien') : tr('Mat en deux tours. À toi de jouer'));
}
function finDefi() {
  const P = E, gagne = E.fin === cote, neuf = gagne && !defiJ.ok, menu = [tr('Menu'), () => quitte(), 1], montre = (...a) => attend(gagne ? 1.9 : .9).then(() => { if (E === P) offre(...a); }); verrou = true; dire(''); if (E.demo) { if (gagne) Sons.jouer('gagne'); return attend(gagne ? 1.9 : .9).then(() => { if (E === P) clos(); }); }
  if (!gagne) { Sons.jouer('perdu'); const aide = [tr('Un indice'), () => { const k = Defis.du(defiJ.j).indice; offre(tr('Un indice'), k ? tr('Commence par jouer {nom}.', { nom: CARTES[k].nom }) : tr('Commence par un coup d’échecs, et garde tes cartes pour la suite.'), [], null, [[tr('Réessayer'), () => defi()], menu]); }, 1]; return montre(tr('Le roi s’en sort'), tr('Il fallait le mettre échec et mat en deux tours.'), [], null, [[tr('Réessayer'), () => defi()], ...(defiJ.n > 2 && !defiJ.ok ? [aide] : []), ...(defiJ.ok ? [] : [[tr('La solution'), avoue, 1]]), menu]); }
  if (neuf) { defiJ.ok = 1; defiJ.serie++; defiJ.dernier = defiJ.j; noteDefi(); }
  Sons.jouer('gagne'); reagit(2); confettis(0, 4, 0, 160, 6); magie.gerbe(0, 3, 0, 60, '#ffd45c', 6, 3, .6);
  montre(tr('Défi réussi'), (defiJ.n < 2 ? tr('Du premier coup !') : tr('En {n} essais.', { n: defiJ.n })) + ' ' + (defiJ.serie > 1 ? tr('Série : {n} jours de suite.', { n: defiJ.serie }) + ' ' : '') + tr('Un nouveau défi t’attend demain.'), [], null, [[tr('Défier un ami'), partage], [tr('Rejouer'), () => defi(), 1], menu]);
}
async function partage() {
  const t = 'Gambit maudit · ' + tr('Défi du jour') + ' · ' + new Date(defiJ.j * 864e5).toLocaleDateString(Langue.code, { day: 'numeric', month: 'long', timeZone: 'UTC' }) + '\n' + (defiJ.n < 2 ? tr('Mat en deux tours, du premier coup ! Et toi ?') : tr('Mat en deux tours, en {n} essais. Et toi ?', { n: defiJ.n })), url = location.origin + location.pathname + '?defi';
  if (doigt && navigator.share) { try { await navigator.share({ text: t, url }); } catch {} return; }
  const p = document.querySelector('#choix p'); try { await navigator.clipboard.writeText(t + '\n' + url); p.textContent = tr('Copié : colle le message à ton ami. Il ne révèle pas la solution.'); } catch { p.textContent = url; }
}
$('defi').onclick = () => defi();
const tire = (l, n) => l.map(x => [Math.random(), x]).sort((a, b) => a[0] - b[0]).slice(0, n).map(x => x[1]);
const offreMenu = (...a) => offre(...a);
function offre(titre, texte, l, prendre, boutons, or = null, dense = false) { // or : fonction qui donne le prix en pièces d'une carte, ou `true` pour montrer seulement la bourse ; dense : beaucoup de cartes
  $('choix').classList.toggle('large', !!dense || l.length > 4); $('choix').classList.toggle('dense', l.length > 8); $('bourseC').classList.toggle('cache', !or); if (or) bourse($('bourseC'));
  document.querySelector('#choix h2').textContent = titre; document.querySelector('#choix p').textContent = texte; $('offre').innerHTML = ''; $('suites').innerHTML = '';
  for (const k of l) { const b = auDoigt(boutonCarte(k, or || dense ? prixM(k) : undefined), k, tr('Appuie encore pour la prendre'), () => { if (typeof or === 'function' && or(k) > course.or) return Sons.jouer('non'); Sons.jouer('carte'); prendre(k); }); if (typeof or !== 'function') { $('offre').append(b); continue; } const d = document.createElement('div'), p = document.createElement('div'); d.className = 'achat' + (or(k) > course.or ? ' trop' : ''); p.className = 'or'; bourse(p, or(k)); d.append(b, p); $('offre').append(d); }
  for (const [t, f, sobre] of boutons) { const b = document.createElement('button'); b.className = 'btn' + (sobre ? ' sobre' : ''); b.textContent = t; b.onclick = f; $('suites').append(b); } $('choix').classList.remove('cache');
}
// --- Création du paquet, avant chaque partie
const TAILLE = 12, COPIES = 2, CLE_P = 'gambit-paquet', valide = l => Array.isArray(l) && l.every(k => CARTES[k] && l.filter(x => x === k).length <= COPIES) && l.length <= TAILLE; let paquet = [], etape = null, filtre = '';
const SOLO = { cle: CLE_P, titre: 'Ton paquet', bouton: 'Prendre la route', suite: d => { course = { perso: heros, roi: 0, deck: d, reliques: [], graine: alea(), trace: alea(), or: 3, mieux: [], pas: [] }; sauve(); route(); } }, FILTRES = [['', 'Toutes'], ['mien', 'Mon paquet'], ['assaut', 'Assaut'], ['sort', 'Sortilèges'], ['garde', 'Défense'], ['troupe', 'Troupes'], ['poison', 'Pièges']];
const RANG = Object.keys(Cartes.FAM), ordre = Object.keys(CARTES).sort((a, b) => RANG.indexOf(Cartes.DE[a]) - RANG.indexOf(Cartes.DE[b]) || CARTES[a].prix - CARTES[b].prix);
async function atelier(q = SOLO, encours) { const dit = x => typeof x === 'function' ? x() : tr(x); if (battues < 1) await cartesPretes(); // q : { cle, titre, bouton, suite(paquet) }
  etape = q; paquet = encours || lis(q.cle); if (!valide(paquet)) paquet = Core.DEPART.slice(); $('titreP').textContent = dit(q.titre); $('jouer').textContent = dit(q.bouton); trie('');
  $('accueil').classList.add('cache'); $('choix').classList.add('cache'); $('qui').classList.add('cache'); $('paquet').classList.remove('cache'); const g = $('etal'); g.innerHTML = '';
  for (const k of ordre) { const d = document.createElement('div'); d.className = 'casier'; const b = auDoigt(boutonCarte(k), k, tr('Appuie encore pour l’ajouter'), () => compte(k, 1)), m = document.createElement('div'); m.className = 'nb'; m.innerHTML = '<button>−</button><span></span><button>+</button>'; m.firstChild.onclick = () => compte(k, -1); m.lastChild.onclick = () => compte(k, 1); m.firstChild.setAttribute('aria-label', tr('Retirer {nom}', { nom: CARTES[k].nom })); m.lastChild.setAttribute('aria-label', tr('Ajouter {nom}', { nom: CARTES[k].nom })); b.oncontextmenu = e => { e.preventDefault(); compte(k, -1); };
    b.addEventListener('pointermove', e => { if (e.pointerType === 'mouse') bulle(e, CARTES[k].nom, CARTES[k].texte); }); b.onpointerleave = () => bulle(); d.dataset.k = k; d.append(b, m); g.append(d); } compteur(); if (!lis(CLE_A)) expliqueP();
}
// La première fois, et avec le « ? » : comment faire son paquet
const CLE_A = 'gambit-atelier', PAS_P = () => [
  [tr('Compose ton paquet'), tr('Avant la partie, tu choisis les 12 cartes que tu pourras piocher. Un paquet conseillé est déjà prêt : tu peux jouer tout de suite avec.')],
  [tr('Change tes cartes'), tr('Les cartes en couleur sont dans ton paquet, les grises non. <b>+</b> en ajoute une, <b>−</b> en retire une. Deux exemplaires au plus.'), '#etal .casier:not(.vide)'],
  [tr('Regarde leur prix'), tr('Le cachet rouge donne le prix en énergie. Tu gagnes une énergie par tour : prends surtout des cartes à 1 ou 2.'), '#etal .casier:not(.vide)'],
  [tr('À toi de jouer'), tr('À <b>12 / 12</b>, ton paquet est prêt : lance la partie ici. Si tu es perdu, « Paquet conseillé » remet tout en ordre.'), '#jouer']];
function expliqueP(i = 0) { if (!i) trie(''); const l = PAS_P(), [t, d, m] = l[i], fin = () => ecris(CLE_A, 1); avis(t, d, i < l.length - 1 ? [[tr('Suite'), () => expliqueP(i + 1)], [tr('Passer'), fin, 1]] : [[tr('Compris'), fin]], m, null, [i, l.length]); }
$('aideP').onclick = () => { Sons.jouer('carte'); expliqueP(); };
function trie(f) { filtre = f; $('filtres').innerHTML = ''; for (const [k, nom] of FILTRES) { const b = document.createElement('button'); if (Cartes.DE[ordre.find(c => Cartes.DE[c] === k)]) { const m = new Image(); m.src = Cartes.picto(k); m.alt = ''; b.append(m); } b.append(tr(nom)); b.setAttribute('aria-pressed', k === f); b.onclick = () => { Sons.jouer('choix'); trie(k); }; $('filtres').append(b); } filtrer(); $('etal').scrollTop = 0; }
const filtrer = () => { for (const d of $('etal').children) d.classList.toggle('cache', !!filtre && (filtre === 'mien' ? !paquet.includes(d.dataset.k) : Cartes.DE[d.dataset.k] !== filtre)); };
function compte(k, n) { if (n > 0) { if (paquet.length >= TAILLE || paquet.filter(x => x === k).length >= COPIES) { Sons.jouer('non'); return compteur(paquet.length >= TAILLE ? tr('Paquet plein : retire d’abord une carte.') : tr('Deux exemplaires au plus.')); } paquet.push(k); Sons.jouer('claque'); } else { const i = paquet.indexOf(k); if (i < 0) return; paquet.splice(i, 1); Sons.jouer('range'); } compteur(); }
function compteur(mot) {
  for (const d of $('etal').children) { const n = paquet.filter(x => x === d.dataset.k).length; d.classList.toggle('vide', !n); d.querySelector('.nb span').textContent = n; }
  const r = TAILLE - paquet.length, moy = paquet.reduce((s, k) => s + CARTES[k].prix, 0) / (paquet.length || 1); $('total').textContent = `${paquet.length} / ${TAILLE}`; $('mot').textContent = mot || (r ? tr('Encore {n} carte à choisir.|Encore {n} cartes à choisir.', { n: r }) : tr('Paquet prêt. Prix moyen : {n} énergie.', { n: moy.toLocaleString(Langue.code + '-u-nu-latn', { minimumFractionDigits: 1, maximumFractionDigits: 1 }) })); $('jouer').setAttribute('aria-disabled', !!r); if (!r) ecris(etape.cle, paquet);
}
$('jouer').onclick = () => { if (paquet.length < TAILLE) return Sons.jouer('non'); ecris(etape.cle, paquet); $('paquet').classList.add('cache'); bulle(); etape.suite(paquet.slice()); };
$('conseil').onclick = () => { paquet = Core.DEPART.slice(); Sons.jouer('carte'); compteur(); filtrer(); }; $('melange').onclick = () => { paquet = tire([...ordre, ...ordre], TAILLE); Sons.jouer('melange'); compteur(); filtrer(); }; $('vider').onclick = () => { paquet = []; Sons.jouer('carte'); compteur(); filtrer(); };
$('retour').onclick = () => { $('paquet').classList.add('cache'); bulle(); $('menu').onclick(); };
const nouvelle = () => choisitP(n => { heros = n; atelier(); }, () => tr('Qui prend la route ?'), 'gambit-heros', -1, true);
function finDuel() {
  if (mode === 'tuto') return finTuto(); if (mode === 'defi') return finDefi();
  const P = E, offre = (...a) => attend(1.6).then(() => { if (E === P) offreMenu(...a); });
  dire(''); if (E.duo) { const gagne = mode === 'local' || E.fin === cote; score(E.fin === cote ? 1 : 0); Sons.jouer(gagne ? 'gagne' : 'perdu'); if (gagne) { confettis(0, 4, 0, 160, 6); magie.gerbe(0, 3, 0, 60, '#ffd45c', 6, 3, .6); }
    const l = [[tr('Revanche'), () => { if (mode === 'local') return lanceDuo({ ...partie, graine: alea(), noir: !partie.noir }); if (mode === 'robot') return contreRobot(partie.decks[cote]); encore[hote ? 0 : 1] = true; Salon.envoie({ t: 'encore' }); if (hote && encore[1]) return debute(); $('suites').querySelector('button').remove(); document.querySelector('#choix p').textContent = (partie.classe ? tr('On attend sa réponse…') : tr('En attente de ton ami…')); }]]; if (mode === 'local') l.push([tr('Changer de paquets'), aDeux, 1]); if (partie.classe) l.push([tr('Autre adversaire'), () => { const d = partie.decks[cote]; Salon.ferme(); fermeTout(); cherche(d); }, 1]); l.push([tr('Quitter'), () => $('menu').onclick(), 1]);
    return offre(tr('{nom} l’emporte', { nom: tr(PERSOS[gens()[E.fin]]) }), (mode === 'local' ? tr('Échec et mat') : gagne ? tr('Tu as gagné') : tr('Tu as perdu')) + '. ' + tr('Tour {n}', { n: E.n }) + '.' + gain + (mode === 'ligne' && encore[hote ? 1 : 0] ? (partie.classe ? ' ' + tr('Il veut sa revanche.') : ' ' + tr('Ton ami veut sa revanche.')) : ''), [], null, l); }
  const R = chef(E), g = E.garde;
  if (E.fin) { Sons.jouer('perdu'); return offre(E.temps ? tr('La nuit tombe') : tr('Échec et mat'), E.temps ? tr('Son armée est la plus forte : {nom} garde le passage.', { nom: R.nom }) : tr('{nom} garde l’échiquier. Tour {n}.', { nom: R.nom, n: E.n }), [], null, [[tr('Rejouer ce duel'), () => { course.graine++; duel(); }], g ? [tr('Passer son chemin'), sortie, 1] : [tr('Nouvelle partie'), nouvelle, 1]]); }
  Sons.jouer('gagne'); reagit(2); confettis(0, 4, 0, 160, 6); [0, .35, .7, 1.1].forEach((d, i) => attend(d + .01).then(() => { const x = [-3, 3, -1, 2][i], z = [-2, -1, 2, 0][i], c = ['#ffd45c', '#ff6a5a', '#4fe0bd', '#c98bff'][i]; magie.gerbe(x, 3, z, 60, c, 6, 3, .6); magie.lueur(x, 3, z, c, 7, .6); magie.eclair(x, 3, z, c, 3); })); if (!g && course.roi === ROIS.length - 1) { ecris(CLE, null); return offre(tr('Les quatre rois sont tombés'), tr('L’échiquier est à toi. Le prochain gambit sera différent.'), [], null, [[tr('Nouvelle partie'), nouvelle]]); }
  course.gagne = 1; course.or += g ? 5 : 5 + course.roi; if (!g) delete course.maudit; sauve(); attend(1.6).then(() => { if (E === P) butin(); });
}
// Développement, seulement en local : finir tout de suite un duel de l'aventure. La copie de E arrête les boucles en cours, qui s'interrompent dès que E change
const enPlus = () => tr('Une carte en plus dans ton paquet : tu auras donc un peu moins de chances de piocher celles que tu as déjà.');
function butin() { // récompenses d'un duel gagné ; retrouvées aussi en rouvrant la page
  const g = ici().t === 'garde', nom = (g ? Core.GARDES[ici().r - 1] : ROIS[course.roi]).nom, n = g ? 5 : 5 + course.roi;
  const paquet = () => offre(tr('Une carte pour ton paquet'), (g ? tr('{nom} s’incline. Tu gagnes {n} pièces d’or.', { nom, n }) + ' ' : '') + enPlus(), tireS(Object.keys(CARTES), 3, 1), k => { course.deck.push(k); sortie(); }, [[tr('Ne rien ajouter'), sortie, 1]], true);
  if (g || course.gagne === 2) return paquet();
  offre(tr('{nom} est tombé', { nom }), tr('Tu gagnes {n} pièces d’or. Fouille ses poches : garde une relique pour toute la partie.', { n }), libres(3, 2), r => { course.reliques.push(r); course.gagne = 2; sauve(); paquet(); }, [], true);
}
// --- Le chemin entre les rois. `course` : trace (graine de la carte, voir chemin.js), pas (étape choisie dans chaque colonne), etape (1 : pas encore finie), or, mieux (cartes affûtées), maudit
const sauve = () => ecris(CLE, course), cols = () => Chemin.genere(course.trace), ici = () => cols()[course.pas.length - 1][course.pas[course.pas.length - 1]], prixM = k => CARTES[k] ? CARTES[k].prix - (course && course.mieux.includes(k) ? 1 : 0) : undefined;
const desIci = n => Chemin.des(course.trace + course.pas.length * 977 + n * 31), tireS = (l, n, k) => Chemin.bat(l, desIci(k)).slice(0, n), libres = (n, k) => tireS(Object.keys(RELIQUES).filter(r => !course.reliques.includes(r)), n, k); // tirages fixés par la carte : recharger la page ne change rien
const bourse = (e, n = course.or) => { e.innerHTML = ''; const m = new Image(); m.src = IMG.or; m.alt = tr('Or'); e.append(m, String(n)); };
const remet = c => { if (!estHeros(c.perso)) delete c.perso; if (c.trace != null) return c; Object.assign(c, { trace: Math.abs(c.graine | 0), or: c.gagne ? 8 + c.roi : 3, mieux: [], pas: [0], etape: 1 }); const l = Chemin.genere(c.trace); while (c.pas.length <= c.roi * 3) c.pas.push(l[c.pas.length - 1][c.pas[c.pas.length - 1]].v[0]); return c; }; // partie commencée avant l'arrivée du chemin
const sortie = () => { for (const k of ['gagne', 'etal', 'trie']) delete course[k]; course.etape = 0; course.graine++; sauve(); $('choix').classList.add('cache'); route(); };
const entre = () => { const e = ici(); if (e.t === 'roi') course.roi = e.r; course.etape = 1; sauve(); $('route').classList.add('cache'); surCarte = e.t !== 'roi' && e.t !== 'garde'; if (!surCarte) return course.gagne ? butin() : duel(); if (!carteR.g.visible) { const c = quoiR(); carteR.monte(c); carteR.etat.p = 1; carteR.suit(carteR.pion.position.x, 1); } assied(HOTES[e.t]); ({ marche, feu, coffre, mystere })[e.t](); };
const ICONES = { garde: 'eGarde', marche: 'eMarche', feu: 'eFeu', coffre: 'eCoffre', mystere: 'eMystere' }, HOTES = { marche: 1, feu: 2, coffre: 1, mystere: 0 };
const etapeDit = e => e.t === 'roi' ? [ROIS[e.r].nom, ROIS[e.r].regle] : { garde: [tr('Un garde'), tr('Un duel court, avec moitié moins de pièces. À gagner : 5 pièces d’or et une carte.')], marche: [tr('Le marché'), tr('Des cartes et des reliques contre de l’or.')], feu: [tr('Un feu de camp'), tr('Affûte une carte pour qu’elle coûte moins, ou brûle celles qui te gênent.')], coffre: [tr('Un coffre'), tr('Une carte au choix, ou de l’or.')], mystere: [tr('Une rencontre'), tr('Personne ne sait ce qui t’attend.')] }[e.t];
let carteR = null, enRoute = false, surCarte = false; // surCarte : la carte sert de décor (étapes sans combat), pas après un duel, où l'on voit le vaincu
 const quoiR = () => ({ cols: cols(), pas: course.pas, permis: course.pas.length ? ici().v : [0], images: ICONES, or: course.or, titre: tr('Le chemin des rois'), police: Langue.titre, sens: Langue.dir });
function route() { // la carte au trésor, en 3D (carte.js) ; par-dessus, un bouton invisible sur chaque étape, pour la souris, le doigt et le clavier
  surCarte = true; const deja = carteR.g.visible, c = quoiR(), n = c.pas.length, z = $('etapes'); z.innerHTML = ''; enRoute = false; fermeRideau(); for (const k of ['accueil', 'choix', 'paquet']) $(k).classList.add('cache'); $('route').classList.remove('cache'); bourse($('bourse')); carteR.monte(c);
  carteR.etat.vz = 0; if (!deja) { carteR.etat.p = 0; carteR.etat.zoom = 0; image = 0; carteR.suit(carteR.versX(Chemin.place(c.cols, Math.min(n, c.cols.length - 1), 0)[0]) - .6, 1); }
  const mot = (t = tr('Choisis ta prochaine étape.')) => { $('motR').textContent = t; }; mot(); let vue = null;
  for (const l of carteR.lieux) { const e = c.cols[l.k][l.i], [nom, d] = etapeDit(e), b = document.createElement('button'); l.b = b; b.className = 'lieu' + (l.ok ? ' ouvert' : ''); b.setAttribute('aria-label', nom + '. ' + d); b.setAttribute('aria-disabled', !l.ok); if (!l.ok) b.tabIndex = -1; if (l.ok) { const t = document.createElement('span'); t.textContent = nom; b.append(t); }
    const vise = v => { if (v && !l.vise && l.ok) Sons.jouer('survol'); l.vise = v && l.ok; }; b.onpointermove = q => { if (q.pointerType === 'mouse' && !enRoute) { vise(1); bulle(q, nom, d); } }; b.onpointerleave = () => { if (vue !== b) vise(0); bulle(); }; b.onfocus = () => { if (!doigt) { vise(1); carteR.suit(l.q.position.x); } }; b.onblur = () => vise(0);
    b.onclick = () => { if (enRoute || traineR > 8) return; if (doigt && vue !== b) { vue = b; for (const q of carteR.lieux) q.vise = q === l && l.ok; carteR.suit(l.q.position.x); mot(nom + ' : ' + d + (l.ok ? ' ' + tr('Appuie encore pour y aller.') : '')); return Sons.jouer('choix'); } if (!l.ok) return Sons.jouer('non'); bulle(); marcheVers(l, c); }; z.append(b); }
}
async function marcheVers(l, c) { // le pion saute jusqu'à l'étape, on se penche un peu plus, puis elle commence
  enRoute = true; const ouverte = course; $('etapes').innerHTML = ''; $('motR').textContent = ''; carteR.etat.vz = 1; for (const q of carteR.lieux) q.vise = 0; const p = carteR.pion.position;
  const t = carteR.trace(c, l.i); let fermee = false; await anime(1 + t.long * .26 + (l.roi ? .5 : 0), u => { if (!enRoute) return; if (l.roi && u > .55 && !fermee) { fermee = true; Sons.jouer('enseigne'); } if (carteR.avance(u)) { Sons.jouer('pose'); magie.gerbe(p.x + .6, p.y + TABLE + .05, p.z + 3.15, 5, '#d9b878', .8, 5, .5); } });
  if (!enRoute || course !== ouverte || $('route').classList.contains('cache')) return; Sons.jouer('claque'); const [x, y, w] = carteR.monde(l); magie.gerbe(x, y, w, l.roi ? 40 : 18, '#ffd45c', 2.4, 6, .8); await attend(.42);
  if (!enRoute || course !== ouverte || $('route').classList.contains('cache')) return; enRoute = false; course.pas.push(l.i); entre();
}
function suitRoute(dt, t) { // à chaque image : caméra, jetons, et boutons posés sur leurs jetons
  carteR.maj(dt, t, souris); const vu = carteR.etat.p > .8 && !enRoute; $('etapes').classList.toggle('pret', vu); for (const l of carteR.lieux) if (l.b && l.b.isConnected) { const [x, y, r] = carteR.ecran(l), w = Math.max(22, r * 1.1); l.b.style.cssText = `left:${x.toFixed(1)}px;top:${y.toFixed(1)}px;width:${(w * 2).toFixed(1)}px;height:${(w * 1.9).toFixed(1)}px`; if (l.ok && Math.random() < dt * 5) { const [a, b, c] = carteR.monde(l), v = Math.random() * 6.283; magie.etin(a + Math.cos(v) * l.r, b - .1, c + Math.sin(v) * l.r, '#ffd45c', 0, .7, 0, .9, 0, .9); } }
}
// Au doigt, à la souris ou à la molette, la carte glisse quand elle ne tient pas dans l'écran
let traineR = 0, priseR = null; $('route').addEventListener('pointerdown', e => { traineR = 0; priseR = e.target.closest('.btn') ? null : e.clientX; }); addEventListener('pointermove', e => { if (priseR == null || enRoute) return; const d = e.clientX - priseR; traineR += Math.abs(d); priseR = e.clientX; carteR.glisse(d); }); for (const k of ['pointerup', 'pointercancel']) addEventListener(k, () => { priseR = null; }); $('route').addEventListener('wheel', e => { if (!enRoute) carteR.glisse(-(e.deltaX || e.deltaY)); }, { passive: true });
$('quitteR').onclick = () => $('menu').onclick(); $('voirP').onclick = () => { Sons.jouer('carte'); offre(tr('Ton paquet'), tr('{n} cartes.', { n: course.deck.length }), course.deck.slice().sort((a, b) => ordre.indexOf(a) - ordre.indexOf(b)), () => {}, [[tr('Retour à la carte'), route]], true, true); $('route').classList.add('cache'); };
// Les étapes. Chacune finit par `sortie`
const suiteR = () => [tr('Reprendre la route'), sortie], bilan = (t, d) => offre(t, d, [], null, [suiteR()], true), melees = () => [...new Set(course.deck)].sort((a, b) => ordre.indexOf(a) - ordre.indexOf(b)), ote = k => course.deck.splice(course.deck.indexOf(k), 1), affutables = () => melees().filter(k => CARTES[k].prix && !CARTES[k].nrg && !course.mieux.includes(k));
const paie = (n, f) => () => { if (course.or < n) return Sons.jouer('non'); course.or -= n; Sons.jouer('sous'); f(); };
function marche() {
  if (!course.etal) { course.etal = [...tireS(Object.keys(CARTES), 3, 1), ...libres(2, 2)]; sauve(); } const cout = k => CARTES[k] ? CARTES[k].prix + 2 : 7, b = [suiteR()];
  if (!course.trie && course.deck.length > 8) b.unshift([tr('Jeter une carte : {n} pièces', { n: 3 }), () => { if (course.or < 3) return Sons.jouer('non'); offre(tr('Jeter une carte'), tr('Un paquet plus mince pioche mieux.'), melees(), k => { course.or -= 3; ote(k); course.trie = 1; sauve(); Sons.jouer('sous'); marche(); }, [[tr('Retour'), marche, 1]], true, true); }, 1]);
  offre(tr('Le marché'), tr('Tout est à vendre. Ne demande pas d’où ça vient.'), course.etal, k => { course.or -= cout(k); (CARTES[k] ? course.deck : course.reliques).push(k); course.etal.splice(course.etal.indexOf(k), 1); sauve(); Sons.jouer('sous'); marche(); }, b, cout);
}
function feu() {
  const brule = n => offre(tr('Brûler des cartes'), n ? tr('Encore une, si tu veux.') : tr('Jette au feu jusqu’à deux cartes.'), melees(), k => { ote(k); course.etape = 0; sauve(); Sons.jouer('crepite'); if (n || course.deck.length <= 8) sortie(); else brule(1); }, [n ? suiteR() : [tr('Retour'), feu, 1]], true, true), b = [];
  if (affutables().length) b.push([tr('Affûter une carte'), () => offre(tr('Affûter une carte'), tr('Tous ses exemplaires coûteront 1 énergie de moins, pour toute la partie.'), affutables(), k => { course.mieux.push(k); course.etape = 0; sauve(); Sons.jouer('sceau'); bilan(tr('Carte affûtée'), tr('{nom} coûte maintenant {n} énergie.|{nom} coûte maintenant {n} énergies.', { nom: CARTES[k].nom, n: prixM(k) })); }, [[tr('Retour'), feu, 1]], true, true)]);
  if (course.deck.length > 8) b.push([tr('Brûler des cartes'), () => brule(0)]); offre(tr('Un feu de camp'), tr('Le Fermier te fait une place. Tu as le temps de t’occuper de ton paquet.'), [], null, [...b, [tr('Reprendre la route'), sortie, 1]], true);
}
const coffre = () => offre(tr('Un coffre'), tr('Il était à moitié ouvert. Prends une carte, ou juste les pièces.') + ' ' + enPlus(), tireS(Object.keys(CARTES), 3, 1), k => { course.deck.push(k); sortie(); }, [[tr('Prendre {n} pièces', { n: 4 }), () => { course.or += 4; Sons.jouer('sous'); sortie(); }, 1]], true);
function mystere() { // une rencontre parmi six. `fait` : l'effet est acquis, recharger la page ne le rejoue pas
  const d = desIci(5), n = Math.floor(d() * 6), chance = d(), passe = [tr('Passer son chemin'), sortie, 1], fait = () => { course.etape = 0; sauve(); }, dit = (perso, t, texte, b) => { assied(perso); offre(t, texte, [], null, [...b, passe], true); };
  if (n === 0) return dit(2, tr('Le vieux puits'), tr('On dit qu’une pièce jetée au fond porte chance. Deux, c’est plus sûr.'), [[tr('Jeter {n} pièces', { n: 2 }), paie(2, () => { const r = libres(1, 6)[0]; if (chance < .6 && r) { course.reliques.push(r); fait(); Sons.jouer('trouve'); bilan(tr('Quelque chose remonte'), tr('Dans le seau : {nom}.', { nom: RELIQUES[r].nom })); } else { fait(); bilan(tr('Plouf'), tr('Rien ne remonte. Le puits te remercie.')); } })]]);
  if (n === 1) return dit(3, tr('Le joueur de dés'), tr('« Si tu gagnes, je te donne 6 pièces. Si tu perds, tu m’en donnes 3. »'), [[tr('Lancer les dés'), () => { if (course.or < 3) return Sons.jouer('non'); const g = chance < .5; course.or += g ? 6 : -3; fait(); Sons.jouer(g ? 'sous' : 'rireF'); bilan(g ? tr('Double six') : tr('Double un'), g ? tr('Il paie en grinçant des dents. Tu gagnes 6 pièces.') : tr('Il rit encore quand tu t’éloignes. Tu perds 3 pièces.')); }]]);
  if (n === 2) { const k = tireS(affutables(), 1, 6)[0], j = tireS(course.deck.filter(x => x !== k), 1, 7)[0]; if (k && j) return dit(0, tr('La marmite'), tr('Le Sorcier te tend sa louche : « Donne-moi {jete}, et {nom} coûtera 1 énergie de moins. »', { jete: CARTES[j].nom, nom: CARTES[k].nom }), [[tr('Marché conclu'), () => { ote(j); course.mieux.push(k); fait(); Sons.jouer('bulles'); bilan(tr('Carte affûtée'), tr('{nom} coûte maintenant {n} énergie.|{nom} coûte maintenant {n} énergies.', { nom: CARTES[k].nom, n: prixM(k) })); }]]); }
  if (n === 3) return dit(1, tr('Le prisonnier'), tr('Un homme attaché à un arbre jure qu’il sait se battre. Sa bourse est à ses pieds.'), [[tr('Le libérer'), () => { course.deck.push('mercenaire'); fait(); Sons.jouer('plante'); bilan(tr('Un allié de plus'), tr('Il te suit : la carte {nom} rejoint ton paquet.', { nom: CARTES.mercenaire.nom })); }], [tr('Prendre sa bourse'), () => { course.or += 4; fait(); Sons.jouer('sous'); bilan(tr('Sans un mot'), tr('Il te regarde partir. Tu gagnes 4 pièces.')); }]]);
  if (n === 4 && libres(1, 6).length) return dit(0, tr('L’autel noir'), tr('Une relique t’attend sur la pierre. En échange, le prochain roi commencera avec 3 énergies de plus.'), [[tr('Prendre la relique'), () => { const r = libres(1, 6)[0]; course.reliques.push(r); course.maudit = 1; fait(); Sons.jouer('ennemi'); bilan(RELIQUES[r].nom, RELIQUES[r].texte); }]]);
  return dit(3, tr('Le miroir fendu'), tr('Ce que tu y montres en ressort deux fois.'), [[tr('Montrer une carte'), () => offre(tr('Le miroir fendu'), tr('Choisis la carte à doubler.'), melees(), k => { course.deck.push(k); fait(); Sons.jouer('miroir'); bilan(tr('Deux fois la même'), tr('Un exemplaire de plus de {nom} rejoint ton paquet.', { nom: CARTES[k].nom })); }, [[tr('Retour'), mystere, 1]], true, true)]]);
}

// --- Caméra et pointeur
// Finesse de l'image : baisse par crans si le jeu rame (jamais quand la page est en arrière-plan, le navigateur la bride)
let finesse = Math.min(1, (reg.finesse || 1) + .1), lentes = 0, vuesN = 0; const surveille = ms => { if (!document.hasFocus() || ms > 200) return; vuesN++; if (ms > 21) lentes++; if (vuesN >= 60) { if (lentes > 24 && finesse > .6) { finesse = +(finesse - .1).toFixed(2); rendu.w = 0; reg.finesse = finesse; ecris(REGLAGES, reg); } vuesN = lentes = 0; } };
let vise = 0; const vueC = { a: 0, h: .78, z: 1 }; let glisse = null;
function cadre() {
  const w = innerWidth, h = innerHeight, r = w / h; if (rendu.w !== w || rendu.h !== h) { rendu.w = w; rendu.h = h; rendu.setPixelRatio(Math.min(devicePixelRatio, 1.5) * finesse); rendu.setSize(w, h, false); camera.aspect = r; camera.updateProjectionMatrix(); }
  dispose(r < 1.15); vise = r < 1.15 ? -1.35 : -1.75; const d = Math.max(r < 1.15 ? 24 : 26, 10.6 / (2 * Math.tan(Math.PI / 12) * r) + 4) * vueC.z, s = secousse; camera.position.set(Math.sin(vueC.a) * Math.cos(vueC.h) * d + (Math.random() - .5) * s, Math.sin(vueC.h) * d, Math.cos(vueC.a) * Math.cos(vueC.h) * d + vise + (Math.random() - .5) * s); camera.lookAt(0, 0, vise);
}
const rayon = new THREE.Raycaster(), sol = new THREE.Plane(new V3(0, 1, 0), 0), pt = new V3();
function caseSous(e) {
  rayon.setFromCamera({ x: e.clientX / innerWidth * 2 - 1, y: 1 - e.clientY / innerHeight * 2 }, camera); const auSol = rayon.ray.intersectPlane(sol, pt) && Math.abs(pt.x) < 4 && Math.abs(pt.z) < 4 ? (k => cote ? 63 - k : k)(Math.floor(4 - pt.z) * 8 + Math.floor(pt.x + 4)) : -1;
  if (carte && carte.permis.includes(auSol)) return auSol; const m = vises.some(c => c.d === auSol); if (m) return auSol;
  const t = rayon.intersectObjects([...vues.values()].map(v => v.g), true)[0]; if (t) { for (const v of vues.values()) if (v.g === t.object.parent) return v.i; } return auSol;
}
const cv = $('vue'); cv.oncontextmenu = e => e.preventDefault();
for (const k of ['pointerdown', 'click', 'keydown']) addEventListener(k, () => Sons.lance(), true); // le navigateur n'autorise le son qu'après un premier geste
cv.onpointerdown = e => { reste(); glisse = { x: e.clientX, y: e.clientY, a: vueC.a, h: vueC.h, b: e.button, loin: false }; cv.setPointerCapture(e.pointerId); };
cv.onpointermove = e => {
  if (glisse) { const dx = e.clientX - glisse.x, dy = e.clientY - glisse.y; if (Math.hypot(dx, dy) > 9) glisse.loin = true; if (glisse.loin) { vueC.a = Math.max(-.9, Math.min(.9, glisse.a - dx * .004)); vueC.h = Math.max(.36, Math.min(1.45, glisse.h + dy * .004)); } return; }
  if (!E || $('jeu').classList.contains('cache')) return; const i = caseSous(e); cv.style.cursor = !verrou && i >= 0 && (carte ? carte.permis.includes(i) : (E.b[i] && E.b[i].c === cote) || vises.some(m => m.d === i)) ? 'pointer' : '';
  if (i !== survol) { survol = i; if (carte && carte.C.rangee) marquer(); } const l = i >= 0 && !verrou ? etats(i) : []; if (l.length) bulle(e, E.b[i] ? tr(NOMS[E.b[i].t]) : tr('Case'), l.join('<br>')); else bulle();
};
cv.onpointerleave = () => { survol = -1; bulle(); };
cv.onpointerup = e => { const g = glisse; glisse = null; if (loupe) return baisse(); if (!g || g.loin) return; if (g.b === 2) return E && !verrou && annule(); if (!E || $('jeu').classList.contains('cache')) return; const i = caseSous(e); survol = i; clicCase(i); };
cv.addEventListener('wheel', e => { vueC.z = Math.max(.6, Math.min(1.35, vueC.z * (1 + Math.sign(e.deltaY) * .06))); }, { passive: true });
addEventListener('keydown', e => { if (e.key === 'Escape' && !$('reglages').classList.contains('cache')) return fermeR(); if (e.key === 'Escape' && !$('quitter').classList.contains('cache')) return reste(); if ((e.key === 'Enter' || e.key === ' ') && !e.repeat && e.target === document.body && !$('lecture').classList.contains('cache') && $('reglages').classList.contains('cache')) return $('lecture').onclick(); if (!E || verrou || !$('reglages').classList.contains('cache')) return; if (e.key === 'Escape') { baisse(); annule(); } else if (e.key >= '1' && e.key <= '6' && E.j[cote].main[e.key - 1]) prendCarte(e.key - 1); });
const force100 = v => v < 50 ? v / 50 : 1 + (v - 50) / 50 * .7;
const montreSon = () => { for (const [id, v] of [['volM', reg.musique ? reg.volM : 0], ['volB', reg.volB]]) { const e = $(id); e.value = v; e.style.setProperty('--v', v + '%'); e.nextElementSibling.textContent = v; } $('pSon').classList.toggle('muet', reg.muet); $('coupe').textContent = tr(reg.muet ? 'Remettre le son' : 'Tout couper'); };
const majSon = () => { Sons.muet = reg.muet; Sons.musique = !reg.muet && reg.musique; Sons.regle(force100(reg.volM), force100(reg.volB)); montreSon(); };
// Réglages : trois onglets. Ouverts depuis l'accueil, ou en pleine partie depuis « Menu »
for (const [id, k] of [['volM', 'volM'], ['volB', 'volB']]) { const e = $(id); e.oninput = () => { reg.muet = false; reg[k] = +e.value; if (k === 'volM') reg.musique = reg.volM > 0; Sons.lance(); majSon(); }; e.onchange = () => { ecris(REGLAGES, reg); if (k === 'volB') Sons.jouer('claque'); }; }
$('coupe').onclick = () => { if (reg.muet) Object.assign(reg, { muet: false, musique: true, volM: reg.volM || 50, volB: reg.volB || 50 }); else reg.muet = true; ecris(REGLAGES, reg); Sons.lance(); majSon(); Sons.jouer('choix'); };
let surOnglet = 'pLangue', dessous = []; const onglet = o => { surOnglet = o; for (const b of $('onglets').children) { const la = b.dataset.o === o; b.setAttribute('aria-selected', la); $(b.dataset.o).classList.toggle('cache', !la); } $('pages').scrollTop = 0; };
for (const b of $('onglets').children) b.onclick = () => { Sons.jouer('carte'); onglet(b.dataset.o); };
for (const [c, l] of Object.entries(Langue.LISTE)) { const b = document.createElement('button'); b.textContent = l.nom; b.lang = l.html || c; b.dataset.l = c; b.onclick = () => parle(c); $('pLangue').append(b); }
for (const b of $('pJeu').querySelectorAll('button')) b.onclick = () => { reg.lecture = b.dataset.v === '1'; ecris(REGLAGES, reg); Sons.jouer('choix'); coche(); };
const coche = () => { for (const b of $('pJeu').querySelectorAll('button')) b.setAttribute('aria-pressed', (b.dataset.v === '1') === (reg.lecture !== false)); for (const b of $('pLangue').children) b.setAttribute('aria-pressed', b.dataset.l === Langue.code); };
// Le menu ouvert dessous est rendu invisible, pas fermé : il doit continuer de cacher l'échiquier
const reglages = () => { if (!$('reglages').classList.contains('cache')) return fermeR(); Sons.jouer('carte'); reste(); dessous = MENUS.filter(m => !m.classList.contains('cache')); for (const m of dessous) m.style.visibility = 'hidden'; coche(); montreSon(); onglet(surOnglet); $('reglages').classList.remove('cache'); }, fermeR = () => { $('reglages').classList.add('cache'); for (const m of dessous) m.style.visibility = ''; if (dessous.includes($('accueil'))) accueil(); dessous = []; };
$('reglage').onclick = reglages; $('okR').onclick = () => { Sons.jouer('choix'); fermeR(); };
// Changer de langue refait toutes les images de cartes, qui contiennent leur texte
async function parle(c) {
  if (c === Langue.code || gele) return; Sons.jouer('choix'); gele = true; voile(tr('On bat les cartes…'), .1); const ok = await Langue.choisit(c); if (!ok) { devoile(); return annonceR(tr('Pas de connexion à internet.')); }
  reg.langue = c; ecris(REGLAGES, reg); const P = E; coche(); majSon(); voile(tr('On bat les cartes…'), .4); Cartes.oublie(); await garnit(); flottent.forEach((g, i) => { g.face.material.map = g.face.material.emissiveMap = Cartes.texture(FLOTTE[i]); });
  if (P) { await Promise.all([...new Set(P.j.flatMap(j => [...j.main, ...j.pioche]))].flatMap(k => [k + '/fond', k + '/fig']).map(Cartes.prepare)); if (E === P) { enTete(); affiche(); } }
  jeu = battre(); if (!$('paquet').classList.contains('cache')) { await atelier(etape, paquet); } if (!$('qui').classList.contains('cache')) montreP(); if (!$('route').classList.contains('cache')) route(); if (P && E === P) await dresse(); else devoile();
}
const annonceR = t => { $('annonce').style.zIndex = 40; annonce(t); };
$('vueB').onclick = () => { const haut = vueC.h < 1.3; Object.assign(vueC, { a: 0, h: haut ? 1.45 : .78, z: 1 }); };
$('passe').onclick = () => { if (!verrou) fais({ k: 'passe' }); };
const fermeTout = () => { surCarte = enRoute = false; if (E && gele) devoile(); E = null; finLecture(); plusAvis(); verrou = true; carte = null; choisie = -1; baisse(); efface(); dire(''); bulle(); fermeRideau(); tient(); for (const k of ['jeu', 'menu', 'choix', 'paquet', 'qui', 'route', 'salon', 'regle', 'quitter', 'reglages']) $(k).classList.add('cache'); };
// Menu : une partie en cours ne se quitte qu'après confirmation
const quitte = () => { if (E && E.fin == null && E.n > 1) score(0); tourS++; Salon.ferme(); fermeTout(); accueil(); }, reste = () => $('quitter').classList.add('cache');
$('menu').onclick = () => { if (!E || E.fin != null) return quitte(); if (!$('quitter').classList.contains('cache')) return reste(); Sons.jouer('carte');
  $('quitter').querySelector('p').textContent = mode === 'tuto' ? tr('Tu pourras refaire la leçon quand tu veux.') : classee() && E.n > 1 ? tr('Partie classée : partir compte comme une défaite.') : mode === 'ligne' ? tr('La partie s’arrêtera aussi pour ton ami.') : mode === 'defi' ? tr('Tu pourras retenter ce défi autant de fois que tu veux.') : mode === 'solo' ? tr('Tu pourras reprendre ce duel, mais depuis le début.') : tr('La partie en cours sera perdue.'); $('quitter').classList.remove('cache'); $('reste').focus(); };
$('reste').onclick = () => { Sons.jouer('choix'); reste(); }; $('pars').onclick = () => { Sons.jouer('carte'); quitte(); };
 $('aDeux').onclick = () => { Sons.lance(); aDeux(); }; $('enLigne').onclick = () => { Sons.lance(); salon(); };
$('aide').onclick = () => { Sons.jouer('carte'); $('accueil').classList.add('cache'); $('regle').classList.remove('cache'); }; $('compris').onclick = () => { $('regle').classList.add('cache'); accueil(); };
$('commencer').onclick = () => { Sons.lance(); nouvelle(); }; $('reprendre').onclick = () => { Sons.lance(); course = remet(lis(CLE)); $('accueil').classList.add('cache'); if (course.pas.length && course.etape) entre(); else route(); };
function accueil() { Sons.ambiance('menu');
  const c = lis(CLE), mot = (id, t) => { $(id).querySelector('small').textContent = t; }; $('reprendre').classList.toggle('cache', !c); const kH = c ? 'mNouvelle' : 'mHistoire'; if ($('commencer').dataset.k !== kH) coiffe($('commencer'), kH); if (c) mot('reprendre', c.pas && (!c.etape || c.pas.length % 3 !== 1) ? tr('Le chemin des rois') : ROIS[c.roi].nom); { const d = litDefi(); mot('defi', d.ok ? tr('Réussi') : d.sol ? tr('Solution vue') : d.serie ? tr('Série : {n}', { n: d.serie }) : ''); } if (niveau.c) mot('rapide', tr('Niveau {n}', { n: niveau.c })); $('tuto').classList.toggle('sobre', !!(c || niveau.n || lis(CLE_T))); $('accueil').classList.remove('cache'); eventaille();
}
function eventaille() { // les modes en éventail, ou droits sur trois colonnes au téléphone
  const l = [...$('tirage').children].filter(b => !b.classList.contains('cache')); $('accueil').classList.toggle('six', l.length > 5); l.forEach((b, i) => { const a = i - (l.length - 1) / 2, plat = innerWidth <= 620; b.style.setProperty('--n', i); b.style.setProperty('--r', plat ? '0deg' : a * 4 + 'deg'); b.style.setProperty('--y', plat ? 0 : a * a * 5 + 'px'); });
}
// --- Décor des menus : le personnage, ses cartes qui flottent et des pièces géantes. Même scène et mêmes lumières, mais une autre caméra qui ne voit que la couche 1 : l'échiquier n'est pas dessiné
const vueMenu = new THREE.PerspectiveCamera(30, 1, 2, 170), vitrine = new THREE.Group(), flottent = [], souris = { x: 0, y: 0 }; vueMenu.layers.set(1); scene.add(vitrine);
const FLOTTE = ['conversion', 'foudre', 'infection', 'couronne', 'miroir', 'seisme'];
function monteVitrine() {
  for (const [t, c, x, z, k, ry, couche] of [['R', 0, -4.6, -1.7, 2.5, .5], ['D', 0, -6.6, -3.6, 2.5, .7], ['C', 0, -3.2, .5, 1.9, 1.1], ['R', 1, 4.7, -1.9, 2.5, -.5], ['D', 1, 6.7, -3.7, 2.5, -.7], ['T', 1, 3.3, .5, 1.9, -.4], ['P', 1, 1.4, .2, 1.6, .9, 1], ['P', 0, -1.2, .9, 1.6, -.5, 1]]) { const o = maille(M.geoPiece(t, c), vitrine); o.scale.setScalar(k); o.position.set(x, TABLE + (couche ? .27 * k : 0), z); o.rotation.set(0, ry, couche ? Math.PI / 2 : 0, 'YXZ'); }
  for (const [k, x, z, s, ry] of [['potions', 8.6, -5.6, 1.7, -.7], ['livre', -9.2, -5.4, 1.6, .5]]) { const o = maille(M.T[k], vitrine); o.scale.setScalar(s); pos(o, x, TABLE, z, ry); }
  for (const k of FLOTTE) { const g = carte3D(k); vitrine.add(g); g.scale.setScalar(1.02); flottent.push(g); }
  vitrine.traverse(o => o.layers.set(1)); scene.traverse(o => { if (o.isLight) o.layers.enable(1); }); taverne.traverse(o => o.layers.enable(1)); for (const o of [table, pm, ...persos.map(p => p.g), ...feux.flatMap(f => [f.fl, f.pied])]) o.traverse(q => q.layers.enable(1)); magie.couche(1);
  carteR = Carte(scene, M, maille, mat, lin, TABLE); for (const l of [scene, taverne]) l.traverse(o => { if (o.isLight || l === taverne) o.layers.enable(2); }); for (const o of [table, pm, ...persos.map(p => p.g), ...feux.flatMap(f => [f.fl, f.pied])]) o.traverse(q => q.layers.enable(2)); magie.couche(2);
}
const MENUS = ['accueil', 'regle', 'paquet', 'qui', 'route', 'salon', 'choix', 'rideau'].map($);
function scenique(dt, t) { // la caméra glisse un peu avec la souris ; les cartes tournent au-dessus des mains
  const v = vueMenu, r = innerWidth / innerHeight, d = Math.max(16.5, 20 / Math.max(.62, r)), k = Math.min(1, dt * 3); if (v.aspect !== r) { v.aspect = r; v.updateProjectionMatrix(); } souris.vx = (souris.vx || 0) + (souris.x - (souris.vx || 0)) * k; souris.vy = (souris.vy || 0) + (souris.y - (souris.vy || 0)) * k;
  v.position.set(souris.vx * 1.1 + Math.sin(t * .21) * .25, 3.4 - souris.vy * .5, -6 + d); v.lookAt(souris.vx * .25, 1.15, -6); v.updateMatrixWorld(); but.set(souris.vx * 5, 0, 2); if (Math.random() < dt * 7) magie.etin((Math.random() - .5) * 9, .2, -5 + Math.random() * 2, Math.random() < .5 ? '#c98bff' : '#4fe0bd', 0, .9, 0, 1.6, -.2, 1);
  const e = etroit(); flottent.forEach((g, i) => { const c = i < 3 ? -1 : 1, j = i % 3, a = t * .5 + i * 1.7, w = (i % 2 ? -1 : 1) * (t * (.55 + h2(i, 5) * .5) + h2(i, 8) * 6.28); // chacune tourne à son rythme, et ralentit quand elle montre sa face
    g.position.set(c * (4.05 - e * .85 + j * 1.38 + Math.sin(a) * .08), 3.62 + e * .4 + (1 - Math.abs(j - 1)) * .5 + Math.sin(a * 1.3) * .13, -5.2 - j * .4); qa.setFromEuler(ea.set(0, w - .42 * Math.sin(2 * w), -c * (j - 1) * .13 + Math.sin(a * .8) * .05, 'ZYX')); g.quaternion.copy(v.quaternion).multiply(qa).multiply(face); });
  balance(dt, t, r);
}
// L'enseigne : elle tombe du haut de l'écran, ses chaînes la retiennent d'un coup sec, puis elle se balance. Un menu s'ouvre : elle remonte
const panneau = { y: 1, vy: 0, a: 0, va: 0, s: 0, vs: 0, tenu: false, modeles: {} };
function balance(dt, t, r) {
  const p = panneau, n = r < .75 ? 2 : 1; let o = p.modeles[n]; if (!o) { o = p.modeles[n] = M.enseigne(n > 1 ? ['Gambit', 'maudit'] : ['Gambit maudit']); o.g = new THREE.Group(); o.bois = maille(o.geo, o.g); o.ch = o.accroches.map(() => maille(M.CHAINE, o.g)); scene.add(o.g); o.g.traverse(q => { q.layers.set(1); q.castShadow = q === o.bois; }); }
  for (const k in p.modeles) p.modeles[k].g.visible = +k === n; const D = 10, H = 2 * D * Math.tan(Math.PI / 12), k = Math.min(H * r * (n > 1 ? .8 : .9) / (o.w + .6), H * (n > 1 ? .27 : .185) / o.h), haut = !$('accueil').classList.contains('cache');
  if (matchMedia('(prefers-reduced-motion:reduce)').matches) { p.y = haut ? 0 : 1; p.a = p.s = p.va = p.vs = 0; }
  else for (let i = 0; i < 4; i++) { const h = dt / 4; if (haut) { p.vy -= 5.2 * h; p.y += p.vy * h; if (p.y < 0) { p.y = 0; if (p.vy < -.5) { if (!p.tenu) { p.tenu = true; Sons.jouer('enseigne'); } p.va += p.vy * .95; p.vs -= p.vy * .16; } p.vy = p.vy < -.35 ? -p.vy * .27 : 0; } } else { p.tenu = false; p.vy = Math.min(3, p.vy + 7 * h); p.y = Math.min(1, p.y + p.vy * h); if (p.y === 1) p.vy = 0; }
    p.va += (-60 * p.a - 2.6 * p.va) * h; p.a += p.va * h; p.vs += (-7 * p.s - .55 * p.vs) * h; p.s += p.vs * h; }
  const bal = p.s + Math.sin(t * .8) * .006, yc = H / 2 - H * .055 - (o.h / 2 + .1) * k, L = 9 * k; o.g.visible = o.g.visible && p.y < 1; o.g.scale.setScalar(k);
  o.g.position.set(Math.sin(bal) * L, yc + L * (1 - Math.cos(bal)) + p.y * H * .55, -D).applyMatrix4(vueMenu.matrixWorld); o.g.quaternion.copy(vueMenu.quaternion).multiply(qa.setFromEuler(ea.set(.1, souris.vx * .1 + Math.sin(t * .6) * .03, 0, 'XYZ')));
  const a = o.bois.rotation.z = -.042 + p.a * .55 + bal; o.ch.forEach((c, i) => { const [x, y] = o.accroches[i], bx = x * Math.cos(a) - y * Math.sin(a), by = x * Math.sin(a) + y * Math.cos(a); c.position.set(bx, by, .1); c.rotation.z = Math.atan2(bx - x * .97 + Math.sin(bal) * 9, 9); });
}
addEventListener('resize', eventaille);
addEventListener('pointermove', e => { souris.x = e.clientX / innerWidth * 2 - 1; souris.y = e.clientY / innerHeight * 2 - 1; });

let menace = false; const viseur = new THREE.Mesh(gCadre, new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: .45 })); viseur.visible = false; scene.add(viseur);
let avant = performance.now();
// --- Chargement : tout ce qui figerait la partie est fait ici, derrière un écran. `gele` arrête le temps du jeu
let gele = true; const souffle = () => new Promise(r => { const c = new MessageChannel(); c.port1.onmessage = r; c.port2.postMessage(0); }), voile = (mot, part) => { const c = $('charge'), l = c.querySelector('.liquide'); if (!c.classList.contains('va')) { l.style.transition = 'none'; c.style.setProperty('--p', 0); void l.offsetWidth; l.style.transition = ''; c.classList.add('va'); } c.querySelector('p').textContent = mot; c.style.setProperty('--p', part); Sons.verse(part, .3); }, devoile = () => { const c = $('charge'); c.style.setProperty('--p', 1); c.classList.remove('va', 'ouvre', 'plein', 'attend'); Sons.verse(null); gele = false; avant = performance.now(); };
const monte = k => { if (!Cartes.a(k)) rendu.initTexture(Cartes.texture(k)); }; let soins = [];
function soigne() { if (!E) return; soins = [...new Set([...E.j[0].main, ...E.j[1].main])].filter(k => !Cartes.a(k)); if (!soins.length || soigne.va || gele) return; soigne.va = true; const f = () => { const k = soins.shift(); if (k) monte(k); if (soins.length) repos(f); else soigne.va = false; }; repos(f); } // une carte arrivée en cours de duel : sa texture est montée pendant un temps mort
const repos = f => window.requestIdleCallback ? requestIdleCallback(f, { timeout: 1500 }) : setTimeout(f, 200);
// Joue chaque effet une fois sans le montrer : la carte graphique prépare ses programmes. Ces matières ne sont jamais jetées, sinon le programme part avec elles et tout recommence au sort suivant
function chauffe() {
  const muet = Sons.muet, ajouts = [], caches = [], met = (geo, m) => { const o = new THREE.Mesh(geo, m); o.castShadow = o.receiveShadow = true; scene.add(o); ajouts.push(o); return o; }; Sons.muet = true; scene.traverse(o => { if (!o.visible) { caches.push(o); o.visible = true; } });
  magie.impact(0, 0, '#ffffff'); magie.sceau(0, 0, '#ffffff'); magie.colonne(0, 0, '#ffffff'); magie.foudre(0, 0, '#ffffff'); magie.crepite(0, 0, '#ffffff'); magie.arc(new V3(), new V3(1, 1, 1), '#ffffff'); magie.fumee(0, 0); magie.pics(0, 0); eclat(0, 0, 0, 3, ['#ffffff']);
  for (const t of 'PCFTDR') for (const c of [0, 1]) for (const v of t === 'R' ? [undefined, 0, 1, 2, 3] : [undefined]) met(M.geoPiece(t, c, v), mat); for (const k in M.O) met(M.O[k], mat); for (const k in M.T) if (M.T[k].isBufferGeometry) met(M.T[k], mat); for (const S of M.GENS) for (const q of [S.doigt, ...S.poings]) met(q, matTissu);
  met(M.GLACE, matGlace); for (const S of M.GENS) if (S.arme) met(S.arme, mat); met(gFumi, matFumi); met(gPiece, matPiece); met(gBoulet, matBoulet); met(gCorde, matCorde); met(gDome, new THREE.MeshBasicMaterial({ transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, wireframe: true })); met(gDome, new THREE.MeshBasicMaterial()); const g3 = carte3D('foudre');
  const cul = []; scene.traverse(o => { if (o.frustumCulled) { cul.push(o); o.frustumCulled = false; } if (o.material) for (const m of [].concat(o.material)) m.dispose = () => {}; }); magie.maj(.001, 0); cadre(); image = 1; peintTout(0); image = 0; peintTout(0);
  cul.forEach(o => { o.frustumCulled = true; }); caches.forEach(o => { o.visible = false; }); ajouts.forEach(o => scene.remove(o)); scene.remove(g3); magie.maj(20, 0); grains.length = 0; bougeGrains(0); Sons.muet = muet;
}
// Les images des cartes se fabriquent derrière l'accueil ; `cartesPretes` montre l'écran d'attente si l'on va plus vite qu'elles
let jeu = null, battues = 0, tourB = 0; const battre = async () => { const t = ++tourB; battues = 0; const mien = lis(CLE_P) || Core.DEPART, l = Cartes.aPreparer().sort((a, b) => mien.includes(b.split('/')[0]) - mien.includes(a.split('/')[0])); let i = 0; await Promise.all(Array.from({ length: 8 }, async () => { while (i < l.length && t === tourB) { await Cartes.prepare(l[i++]); if (t === tourB) battues = i / l.length; } })); if (t === tourB) battues = 1; };
const cartesPretes = async () => { await pret; if (battues === 1) return; gele = true; const t = setInterval(() => voile(tr('On bat les cartes…'), battues), 60); voile(tr('On bat les cartes…'), battues); await jeu; clearInterval(t); devoile(); };
// Entrée : sans un geste du joueur, le navigateur refuse tout son. Il remplit donc la fiole lui-même, pendant que le jeu se prépare derrière. Adresse avec `?x=` (tests) : on entre tout seul
async function entree(prete) {
  const c = $('charge'), dort = s => new Promise(r => setTimeout(r, s * 1000)); let finie = false; prete.then(() => { finie = true; });
  if (reg.muet || /[?&]x=/.test(location.search)) { c.classList.add('ouvre'); await prete; return; }
  c.classList.add('attend'); await new Promise(ok => { c.onclick = ok; }); c.onclick = null; Sons.lance(); await Promise.race([Sons.charge, dort(2)]); c.classList.remove('attend');
  if (finie) { c.classList.add('plein'); Sons.verse(1, 1.6); await dort(1.7); } else { c.classList.add('ouvre'); Sons.verse(.86, 3); await Promise.all([prete, dort(1.2)]); }
}
async function garnit() { // les modes de jeu, en cartes
  const T = [...$('tirage').children]; await Promise.all([...new Set([...T.map(b => b.dataset.k), 'mHistoire', 'mNouvelle'])].flatMap(k => ['/fond', '/fig'].map(s => Cartes.prepare(k + s))));
  for (const b of T) { coiffe(b); b.style.setProperty('--lum', Cartes.fam(b.dataset.k).lum); b.onpointerenter = () => Sons.jouer('survol'); }
}
function coiffe(b, k = b.dataset.k) { b.dataset.k = k; const D = Cartes.MENU[k]; b.innerHTML = `<div class="carte">${Cartes.html(b.dataset.k)}</div><small></small>`; b.setAttribute('aria-label', D.nom + '. ' + D.texte);
}
async function ouverture() {
  await Langue.prete; majSon(); await souffle(); chauffe(); monteVitrine(); carteR.prepare(rendu, v => { image = 0; peintTout(0, v); image = 0; }, { cols: Chemin.genere(1), pas: [], permis: [0], images: ICONES, or: 5, titre: tr('Le chemin des rois'), police: Langue.titre, sens: Langue.dir }); await garnit(); // `prete` attend aussi les polices
  accueil(); if (!$('salon').classList.contains('cache')) $('accueil').classList.add('cache'); jeu = souffle().then(battre);
}
async function dresse() { // au début d'un duel : les cartes des deux paquets montent sur la table
  const P = E, l = [...new Set(E.j.flatMap(j => [...j.main, ...j.pioche]))]; gele = true; voile(tr('On dresse la table…'), 0); Cartes.garde([...l, ...FLOTTE]); for (let i = 0; i < l.length; i++) { await souffle(); if (E !== P) return; monte(l[i]); voile(tr('On dresse la table…'), (i + 1) / l.length); } peintTout(0); await souffle(); if (E === P) devoile();
}
function boucle(t) {
  requestAnimationFrame(boucle); if (manuel) return; if (gele) { avant = t; return; } surveille(t - avant); const dt = Math.min(.05, (t - avant) / 1000); avant = t; pas(dt, t);
}
let manuel = false; const avance = async s => { manuel = true; for (let i = 0; i < s * 60; i++) { avant += 1000 / 60; pas(1 / 60, avant); await new Promise(r => { const c = new MessageChannel(); c.port1.onmessage = r; c.port2.postMessage(0); }); } }; // tests : image par image, même onglet caché
function pas(dt, t) {
  if (arret > 0) arret -= dt; const da = arret > 0 ? 0 : dt; secousse = secousse < .002 ? 0 : secousse * Math.exp(-dt * 7); // vraiment zéro : sinon la caméra bouge toujours un peu et l'arrière-plan se redessine sans fin
 
  for (const a of [...enCours]) { a.t += da; const u = Math.min(1, a.t / a.d); try { a.f(u); } catch (err) { console.error(err); enCours.delete(a); a.ok(); continue; } if (u === 1) { enCours.delete(a); a.ok(); } }
  feux.forEach((f, i) => { const v = 1 + Math.sin(t * .011 + i * 5) * .07 + Math.sin(t * .027 + i) * .05; f.l.intensity = f.f * v; f.fl.scale.set(f.fl.k, v * 1.05 * f.fl.k, f.fl.k); f.fl.rotation.z = Math.sin(t * .003 + i * 2) * .09; });
  if (E) for (const c of cases) if (c.k === 'inf' && Math.random() < dt * .8) grain(X(c.i) + Math.random() * .7 - .35, .05, Z(c.i) + Math.random() * .7 - .35, '#c6e26a', 0, .7, 0, .9, -.3, .9);
  if (E && !$('jeu').classList.contains('cache')) {
    const echec = !verrou && menace; for (const v of vues.values()) {
      const p = v.p, g = v.g.position; if (!verrou) { const but = v.i === choisie ? .3 + Math.sin(t * .005) * .07 : 0; if (!v.porte && !sauts.has(v.g)) g.y += (but - g.y) * Math.min(1, dt * 14); if (v.i === choisie && Math.random() < dt * 22) magie.etin(g.x + Math.random() * .6 - .3, .05, g.z + Math.random() * .6 - .3, '#ffe08a', 0, 1.3, 0, .6, 0); if (p.t === 'R' && p.c === cote) v.g.rotation.z = echec ? Math.sin(t * .045) * .05 : 0; }
      const l = p.bou ? '#7fd0ff' : p.pie ? '#ff8a2b' : p.cav || p.cour ? '#ffd45c' : 0; if (l && Math.random() < dt * 5) { const a = Math.random() * 6.283; magie.etin(g.x + Math.cos(a) * .42, g.y + .1 + Math.random() * .5, g.z + Math.sin(a) * .42, l, 0, .6, 0, .7, 0, .9); }
      if (p.gel && Math.random() < dt * 4) magie.etin(g.x + Math.random() * .8 - .4, .9, g.z + Math.random() * .8 - .4, '#bfeaff', 0, -.5, 0, .9, 0, .8);
    }
  }
  fleche.visible = fleche.i >= 0 && !verrou && !!E; if (fleche.visible) { fleche.position.set(X(fleche.i), (E.b[fleche.i] ? (E.b[fleche.i].t === 'P' ? 1.15 : 1.7) : .55) + Math.abs(Math.sin(t * .004)) * .3, Z(fleche.i)); fleche.rotation.y = t * .002; }
  viseur.visible = !verrou && survol >= 0 && !!E; if (viseur.visible) viseur.position.set(X(survol), .012, Z(survol));
  const m = MENUS.some(e => !e.classList.contains('cache')) || !E && !$('reglages').classList.contains('cache'); if (m !== auMenu) { auMenu = m; Object.assign(panneau, { y: 1, vy: 0, tenu: false }); document.body.classList.toggle('auMenu', m); image = 0; relance('noir'); }
  majSauts(dt); vivent(dt, t / 1000); bougeGrains(dt); magie.maj(dt, t / 1000); cadre(); const r = auMenu && carteR && (!$('route').classList.contains('cache') || surCarte && !$('choix').classList.contains('cache')); /* la carte reste derrière le marché, le coffre… */ if (carteR && carteR.g.visible !== r) { carteR.g.visible = r; image = 0; } if (r) { suitRoute(dt, t / 1000); peintTout(t / 1000, carteR.vue); } else if (auMenu) { scenique(dt, t / 1000); peintTout(t / 1000, vueMenu); } else peintTout(t / 1000);
}
vignettes(); majSon(); { const n = parseInt(new URLSearchParams(location.search).get('perso')); if (/^(127\.0\.0\.1|localhost)$/.test(location.hostname) && n >= 1 && n <= 7) assied(habit = PERSO_ROI[n - 1] ?? n - 1); } // essai sur cet ordinateur seulement : ?perso=1 à 4 installe le personnage du roi 1 à 4, 5 à 7 les héros, au menu comme en partie
{ const k = Salon.code(new URLSearchParams(location.search).get('salon')); if (k.length === 5) Langue.prete.then(() => { salon(); $('saisie').value = k; motS(tr('Ton ami t’attend : clique sur Rejoindre.')); }); } const pret = ouverture(); entree(pret).then(() => { devoile(); if (/[?&]defi\b/.test(location.search)) defi(); }); requestAnimationFrame(boucle);
window.__gambit = { defi, litDefi, partage, get defiJ() { return defiJ; }, avis, expliqueP, parle, reglages, onglet, reg, etats, LECON, peintMenu: () => peintTout(0, vueMenu), pret, MIMES, FACE, ECARTE, get jeu() { return jeu; }, avance, get gele() { return gele; }, get finesse() { return finesse; }, accorde, regarde(x, z) { but.set(x, 0, z); }, objets, feux, tas, eventail, CHUTE, M, reprends() { manuel = false; avant = performance.now(); }, rendu, lampe, magie, persos, scene, get cote() { return cote; }, lanceDuo, tourne, vues, assied, miennes, aDeux, salon, Salon, fais, emote, joueCarte, contreRobot, cherche, niveau, glicko, forceBot, get mode() { return mode; }, get mime() { return enFace.mime; }, set noir(v) { force = v; }, set habit(n) { habit = n; if (n != null) assied(n); }, peintTout, atelier, get posees() { return posees; }, get E() { return E; }, get verrou() { return verrou; }, set vitesse(v) { vitesse = v; }, clicCase, prendCarte, agis, offre, IMG, duel, get course() { return course; }, set course(c) { course = c; }, route, entre, ici, sortie, get carteR() { return carteR; }, mystere, camera, info: rendu.info };
})();
