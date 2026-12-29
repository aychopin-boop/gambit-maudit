// Règles du jeu, sans affichage : testables dans Node, et chargées aussi dans un Worker pour l'adversaire.
// Case i = y * 8 + x. Camp 0 (joueur) part de y = 0 et avance vers y = 7. Camp 1 = adversaire.
// Une pièce est un objet jamais modifié : on la remplace (`change`), ce qui rend les copies de plateau gratuites.
const Core = (() => {
'use strict';
const VAL = { P: 1, C: 3, F: 3.2, T: 5, D: 9, R: 0 }, NOMS = { P: 'Pion', C: 'Cavalier', F: 'Fou', T: 'Tour', D: 'Dame', R: 'Roi' };
const SAUTS = [[1, 2], [2, 1], [2, -1], [1, -2], [-1, -2], [-2, -1], [-2, 1], [-1, 2]], DROIT = [[1, 0], [-1, 0], [0, 1], [0, -1]], DIAG = [[1, 1], [1, -1], [-1, 1], [-1, -1]], TOUS = [...DROIT, ...DIAG];
const ENERGIE_MAX = 6, MAIN_MAX = 6;
const dedans = (x, y) => x >= 0 && x < 8 && y >= 0 && y < 8, moitie = (c, i) => c ? (i >> 3) > 3 : (i >> 3) < 4;
const mur = (E, i) => { const s = E.sol[i]; return !!s && (s.k === 'mur' || s.k === 'trou'); }, vide = (E, i) => !E.b[i] && !mur(E, i);
const change = (E, i, o) => { E.b[i] = Object.assign({}, E.b[i], o); };
const dit = (E, k, o) => { if (!E.leger) E.evts.push(Object.assign({ k }, o)); };
function hasard(E) { E.graine = (E.graine + 0x6D2B79F5) | 0; let t = Math.imul(E.graine ^ E.graine >>> 15, 1 | E.graine); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }
const pris = (E, l) => l[Math.floor(hasard(E) * l.length)];
function melange(E, l) { for (let i = l.length - 1; i > 0; i--) { const j = Math.floor(hasard(E) * (i + 1)); [l[i], l[j]] = [l[j], l[i]]; } return l; }

// --- Déplacements
const peur = q => q.epou && q.t === 'P'; // le pion épouvantail : aucun pion n'ose le prendre
function coupsDe(E, i, out = []) {
  const p = E.b[i]; if (!p || p.gel) return out; const c = p.c, x = i & 7, y = i >> 3, deb = out.length;
  const las = E.las && E.las.includes(p.id), met = (d, k) => { const q = E.b[d]; if (las && (q || k === 'ep' || k === 'rouleau')) return; if (q && (q.t === 'R' ? !E.leger : p.t === 'P' && peur(q))) return; for (let j = deb; j < out.length; j++) if (out[j].d === d) return; out.push(k ? { a: i, d, k } : { a: i, d }); };
  const essai = (X, Y) => { if (!dedans(X, Y)) return; const d = Y * 8 + X, q = E.b[d]; if (mur(E, d) || (q && q.c === c)) return; met(d); };
  const glisse = dirs => { for (const [dx, dy] of dirs) for (let X = x + dx, Y = y + dy; dedans(X, Y); X += dx, Y += dy) { const d = Y * 8 + X, q = E.b[d]; if (mur(E, d)) break; if (!q || q.c !== c) met(d); if (q) break; } };
  if (E.rou === p.id) { // Rouleau compresseur : traverse tout, sauf un mur, un roi ou un bouclier
    for (const [dx, dy] of DROIT) for (let X = x + dx, Y = y + dy, n = 0; dedans(X, Y); X += dx, Y += dy) {
      const d = Y * 8 + X, q = E.b[d]; if (mur(E, d)) break;
      if (q && (q.t === 'R' || q.bou)) { if (!n && q.c !== c) met(d); break; } if (q) n++; met(d, 'rouleau');
    }
    return out;
  }
  if (p.t === 'P') {
    const s = c ? -1 : 1, f = i + 8 * s;
    if (dedans(x, y + s)) {
      if (vide(E, f)) { met(f); if (y === (c ? 6 : 1) && vide(E, f + 8 * s)) met(f + 8 * s, 'double'); }
      for (const dx of [-1, 1]) if (dedans(x + dx, y + s)) { const d = f + dx, q = E.b[d], v = E.b[i + dx]; if (q) { if (q.c !== c) met(d); } else if (E.ep === d && v && v.t === 'P' && v.c !== c && !peur(v) && !mur(E, d)) met(d, 'ep'); }
    }
    if (p.cour) for (const [dx, dy] of TOUS) essai(x + dx, y + dy);
  } else if (p.t === 'C') for (const [dx, dy] of SAUTS) essai(x + dx, y + dy);
  else if (p.t === 'F') glisse(DIAG); else if (p.t === 'T') glisse(DROIT); else if (p.t === 'D') glisse(TOUS);
  else {
    for (const [dx, dy] of TOUS) essai(x + dx, y + dy);
    if (!p.m && y === (c ? 7 : 0)) for (const s of [1, -1]) {
      const t = y * 8 + (s > 0 ? 7 : 0), q = E.b[t]; if (!q || q.t !== 'T' || q.c !== c || q.m || q.gel) continue;
      let ok = true; for (let j = i + s; j !== t; j += s) if (!vide(E, j)) ok = false; if (ok) met(i + 2 * s, 'roque');
    }
  }
  if (p.cav && p.t !== 'C') for (const [dx, dy] of SAUTS) essai(x + dx, y + dy);
  return out;
}
function coups(E, c = E.tour) { const out = []; for (let i = 0; i < 64; i++) if (E.b[i] && E.b[i].c === c) coupsDe(E, i, out); return out; }

// --- Échec et mat. Les vrais coups ne prennent jamais un roi ; seule la recherche de l'adversaire (copies légères) le fait
const roiEn = (E, c) => E.b.findIndex(p => p && p.t === 'R' && p.c === c);
function attaque(E, i, par) { // cases d'où le camp `par` attaque la case i
  const x = i & 7, y = i >> 3, l = [], av = par ? 1 : -1;
  for (const [dx, dy] of TOUS) for (let X = x + dx, Y = y + dy, n = 1; dedans(X, Y); X += dx, Y += dy, n++) {
    const d = Y * 8 + X, q = E.b[d]; if (mur(E, d)) break; if (!q) continue; if (q.c !== par || q.gel) break; const droit = !dx || !dy;
    if (q.t === 'D' || (q.t === 'T' && droit) || (q.t === 'F' && !droit) || (n === 1 && (q.t === 'R' || q.cour || (q.t === 'P' && !droit && dy === av)))) l.push(d); break;
  }
  for (const [dx, dy] of SAUTS) if (dedans(x + dx, y + dy)) { const d = (y + dy) * 8 + x + dx, q = E.b[d]; if (q && q.c === par && !q.gel && (q.t === 'C' || q.cav)) l.push(d); }
  return l;
}
const menaces = (E, c) => attaque(E, roiEn(E, c), 1 - c), echec = (E, c) => menaces(E, c).length > 0;
// Permis : mon roi n'est plus en échec à la fin du tour. Avec Élan, le premier coup peut l'exposer si le second le sauve
function permis(E, m) {
  const c = E.b[m.a].c; if (m.k === 'roque' && (attaque(E, m.a, 1 - c).length || attaque(E, (m.a + m.d) / 2, 1 - c).length)) return false;
  const F = leger(E); jouerCoup(F, m); if (F.fin != null) return false; return F.coups > 0 ? unPermis(F, c) : !echec(F, c);
}
const reels = (E, l) => l.filter(m => !(E.b[m.d] && E.b[m.d].t === 'R')), unPermis = (E, c) => reels(E, coups(E, c)).some(m => permis(E, m));
const legaux = (E, c = E.tour) => reels(E, coups(E, c)).filter(m => permis(E, m)), legauxDe = (E, i) => reels(E, coupsDe(E, i)).filter(m => permis(E, m));
function toutesCibles(E, c, k) { const C = CARTES[k]; let l = [[]]; for (let n = 0; n < C.n; n++) l = l.flatMap(av => C.cibles(E, c, av).filter(x => !C.rangee || x % 8 === 0).map(x => [...av, x])); return l; }
function essaie(E, c, k, cibles) { const F = leger(E); F.sol = E.sol.slice(); if (k === 'revenant') F.j = E.j.map(q => ({ ...q, morts: q.morts.slice() })); CARTES[k].effet(F, c, cibles); F.j = null; return F; }
// '' : un coup reste, ou simple blocage sans échec. 'carte' : mat, sauf si une carte en main change tout. 'mat' : fini
// Pat : pas en échec, aucun coup de tout le tour, et ce n'est pas la glace qui le retient (gelé, on passe son tour : sinon geler un roi seul volerait la victoire). Ni après une carte : elle a servi de coup, sinon le perdant se mure et sauve la partie. Pas dans les défis, prouvés sans cette règle
function bloque(E) { const c = E.tour; if (E.fin != null || E.defi || E.coups !== 1 || E.joue || E.second || E.rou || echec(E, c) || unPermis(E, c)) return false; const F = leger(E); F.b = E.b.map(p => p && p.c === c && p.gel ? { ...p, gel: 0 } : p); return !unPermis(F, c); }
function pat(E) { E.fin = 2; dit(E, 'pat', { c: E.tour }); }
function issue(E) { // 'mat', 'pat', 'carte' : en échec, mais une carte peut sauver
  const c = E.tour, J = E.j[c], ech = E.fin == null && echec(E, c); if (E.fin != null || (ech ? unPermis(E, c) : !bloque(E))) return ''; const l = [...new Set(J.main)].filter(k => jouable(E, c, k));
  if (peutJeter(E) || l.some(k => CARTES[k].donne) || ((!c || E.duo) && J.main.length > 1 && l.some(k => CARTES[k].nrg)) || l.some(k => !CARTES[k].hasard && toutesCibles(E, c, k).some(x => { const F = essaie(E, c, k, x); return ech && !echec(F, c) || unPermis(F, c); }))) return ech ? 'carte' : '';
  const p = J.main.filter(k => jouable(E, c, k)).map(k => prix(E, c, k)).sort((a, b) => a - b); return (!c || E.duo) && p.length > 1 && p[0] + p[1] <= J.energie ? (ech ? 'carte' : '') : ech ? 'mat' : 'pat'; // deux cartes à la suite : au joueur de chercher
}
function mat(E) { E.par = menaces(E, E.tour).map(i => E.b[i].t); if (E.tour) souviens(E, 6); dit(E, 'mat', { c: E.tour }); tue(E, roiEn(E, E.tour), 'mat'); }

function tue(E, i, cause, par) {
  const p = E.b[i]; E.b[i] = null; if (p.t === 'R') E.fin = 1 - p.c; if (E.leger) return;
  dit(E, 'mort', { id: p.id, i, cause, p }); const J = E.j[p.c]; if (p.t !== 'R' && !p.ref) J.morts.push(p.t); // un reflet ne revient pas
  if (par && par.c !== p.c && !p.ref && 'FTD'.includes(p.t) && E.j[par.c].perso === HEROS + 1) { E.fuite = (E.fuite || 0) + 1; E.fuyard = p.c; }
  if (p.t === 'P' && a(E, p.c, 'tirelire')) gagne(E, p.c, 1, 'tirelire'); if (p.t === 'D' && a(E, p.c, 'mouchoir')) gagne(E, p.c, 4, 'mouchoir');
  if (cause === 'prise' && par) { if (par.t === 'P' && a(E, par.c, 'couteau')) gagne(E, par.c, 2, 'couteau'); if (par.t === 'C' && a(E, par.c, 'dent')) { dit(E, 'relique', { c: par.c, r: 'dent' }); pioche(E, par.c, 1); } }
}
const a = (E, c, r) => E.j[c].reliques.includes(r);
function gagne(E, c, n, r) { const J = E.j[c]; J.energie = Math.min(ENERGIE_MAX, J.energie + n); if (r) dit(E, 'relique', { c, r }); dit(E, 'energie', { c, n: J.energie }); }

function jouerCoup(E, m) { deplace(E, m); if (E.fuite) deserte(E); }
function deplace(E, m) {
  const p = E.b[m.a], q = E.b[m.d], c = p.c; E.ep = null; E.coups--; E.second = E.coups > 0;
  if (q && q.bou && m.k !== 'rouleau') { change(E, m.d, { bou: 0 }); dit(E, 'bloque', { id: p.id, a: m.a, d: m.d }); dit(E, 'maj', { p: E.b[m.d] }); return; }
  if (m.k === 'rouleau') {
    const dx = Math.sign((m.d & 7) - (m.a & 7)), dy = Math.sign((m.d >> 3) - (m.a >> 3)), pas = dx + 8 * dy, ecrase = [];
    for (let i = m.a + pas; ; i += pas) { if (E.b[i]) ecrase.push(i); if (i === m.d) break; }
    dit(E, 'bouge', { id: p.id, a: m.a, d: m.d, rouleau: ecrase.map(i => E.b[i].id) }); for (const i of ecrase) tue(E, i, 'rouleau', p);
    E.b[m.d] = Object.assign({}, p, { m: 1 }); E.b[m.a] = null; return;
  }
  dit(E, 'bouge', { id: p.id, a: m.a, d: m.d, prise: q ? q.id : 0, saut: p.t === 'C' || (p.cav && !aligne(m)) });
  if (m.k === 'ep') tue(E, (m.a & 56) + (m.d & 7), 'prise', p); else if (q) tue(E, m.d, 'prise', p);
  E.b[m.a] = null; E.b[m.d] = p.m ? p : Object.assign({}, p, { m: 1 });
  if (m.k === 'double') E.ep = (m.a + m.d) / 2;
  if (m.k === 'roque') { const s = m.d > m.a ? 1 : -1, t = (m.a & 56) + (s > 0 ? 7 : 0), r = E.b[t]; E.b[t] = null; E.b[m.d - s] = Object.assign({}, r, { m: 1 }); dit(E, 'bouge', { id: r.id, a: t, d: m.d - s }); }
  if (q && q.pie && p.t !== 'R') { dit(E, 'boum', { i: m.d }); tue(E, m.d, 'boum'); return; }
  if (p.t === 'P' && (m.d >> 3) === (c ? 0 : 7)) { change(E, m.d, { t: ['T', 'F', 'C'].includes(m.p) ? m.p : 'D', cour: 0, cav: 0, bou: 0, epou: 0 }); dit(E, 'maj', { p: E.b[m.d], promo: 1 }); }
  if (p.t !== 'R' && E.sol[m.d] && E.sol[m.d].k === 'ronce') { if (E.leger) E.sol = E.sol.slice(); pose(E, m.d, null); majP(E, m.d, { gel: 2 }); } // 2 : ce tour-ci compte, il en reste un à perdre
}
const aligne = m => { const dx = Math.abs((m.a & 7) - (m.d & 7)), dy = Math.abs((m.a >> 3) - (m.d >> 3)); return !dx || !dy || dx === dy; };

// --- Cartes. `cibles(E, c, avant)` : cases permises pour la cible suivante, `n` : nombre de cibles
const cases = f => { const l = []; for (let i = 0; i < 64; i++) if (f(i)) l.push(i); return l; };
const transforme = (E, c, p) => (p.cav || p.cour) && !a(E, c, 'fil');
const mienne = (E, c, f) => cases(i => E.b[i] && E.b[i].c === c && E.b[i].t !== 'R' && (!f || f(E.b[i], i))), sienne = (E, c, f) => mienne(E, 1 - c, f);
const voisines = (i, dirs = TOUS) => { const l = []; for (const [dx, dy] of dirs) if (dedans((i & 7) + dx, (i >> 3) + dy)) l.push(i + dx + 8 * dy); return l; };
const majP = (E, i, o) => { change(E, i, o); dit(E, 'maj', { p: E.b[i] }); };
const pose = (E, i, s) => { E.sol[i] = s; dit(E, 'case', { i, s }); };
function seisme(E, y, s0 = 1) { // s0 = -1 : à deux joueurs, « vers la droite » est la droite de celui qui joue la carte
  const b = E.b.slice(y * 8, y * 8 + 8), s = E.sol.slice(y * 8, y * 8 + 8);
  for (let x = 0; x < 8; x++) { const d = y * 8 + (x + s0 + 8) % 8; E.b[d] = b[x] ? Object.assign({}, b[x], { m: 1 }) : null; E.sol[d] = s[x]; }
  E.ep = null; dit(E, 'seisme', { y, s0, ids: b.map(p => p ? p.id : 0), sol: E.sol.slice(y * 8, y * 8 + 8) });
}
const revenant = (E, c) => { const m = E.j[c].morts; for (let i = m.length; i--;) if (m[i] !== 'P') return i; return -1; };
const tireur = (E, c, i) => { // la tour du camp c qui a la pièce i en ligne de mire droit devant, sinon -1
  const q = E.b[i]; if (!q || q.c === c || q.t === 'R' || q.t === 'D') return -1; const s = c ? 8 : -8;
  for (let j = i + s; j >= 0 && j < 64; j += s) { if (mur(E, j)) return -1; const p = E.b[j]; if (p && p.c === c && p.t === 'P') continue; if (p) return p.c === c && p.t === 'T' && !p.gel ? j : -1; } return -1; }; // par-dessus ses propres pions
const souffle = (E, c, i, sens = 1) => { // la pièce i du camp adverse glisse de deux cases au plus : 1 = vers son camp, -1 = vers c. Un pion n'atteint jamais sa dernière rangée
  const s = (c ? -8 : 8) * sens, p = E.b[i]; let d = i; for (let n = 0; n < 2; n++) { const j = d + s; if (j < 0 || j > 63 || !vide(E, j) || (p.t === 'P' && (j >> 3) === (p.c ? 0 : 7))) break; d = j; } return d; };
const bout = (c, i) => (i >> 3) === (c ? 0 : 7), autour = i => [i, ...voisines(i)], rang = i => (i >> 3) * 8;
const glisseA = (E, c, i, sens) => { const p = E.b[i], d = souffle(E, c, i, sens); E.b[i] = null; E.b[d] = Object.assign({}, p, { m: 1 }); dit(E, 'souffle', { id: p.id, a: i, d }); };
// Une pièce déplacée par sa propre carte ne prend rien ce tour-ci : elle peut bouger, pas manger. Demandé après le retour d'un joueur (un roi déplacé mangeait la dame). Pas dans les défis, prouvés sans cette règle
const lasse = (E, ...ids) => { if (!E.defi) E.las = [...(E.las || []), ...ids]; };
const troque = (E, i, j) => { const p = E.b[i], q = E.b[j]; E.b[j] = Object.assign({}, p, { m: 1 }); E.b[i] = Object.assign({}, q, { m: 1 }); dit(E, 'echange', { l: [{ id: p.id, a: i, d: j }, { id: q.id, a: j, d: i }] }); };
const lancable = (E, c, i) => [1, 2, 3].map(n => i + (c ? -8 : 8) * n).filter(j => j >= 0 && j < 64 && vide(E, j) && !bout(c, j));
const recrutable = (E, c) => cases(i => vide(E, i) && (c ? (i >> 3) > 4 && i < 56 : (i >> 3) < 3 && i > 7)), pouvoirs = p => !!(p.bou || p.pie || p.cav || p.cour);
const marche = (E, c) => { // pions qui avancent, les plus avancés d'abord pour libérer la place aux suivants
  const s = c ? -8 : 8, l = mienne(E, c, p => p.t === 'P' && !p.gel).sort((x, y) => c ? x - y : y - x), libre = new Set(), pris = new Set(), out = [];
  for (const i of l) { const d = i + s; if (d < 8 || d > 55 || pris.has(d) || !(libre.has(d) || vide(E, d))) continue; libre.add(i); pris.add(d); out.push({ id: E.b[i].id, a: i, d }); } return out; };
const sale = p => !!p && !!(p.gel || p.inf || p.pie);
const echangeable = (E, c, av, roi) => { const A = av.length && E.b[av[0]]; return cases(i => { const p = E.b[i]; return p && p.c === c && (roi || p.t !== 'R') && (!av.length || (p.t !== A.t && !(p.t === 'P' && bout(c, av[0])) && !(A.t === 'P' && bout(c, i)))); }); };
const CARTES = {
  rouleau: { nom: 'Rouleau compresseur', prix: 3, n: 1, texte: 'Ce tour, une de tes tours écrase tout sur sa ligne, tes pièces comprises.', dire: ['Choisis une tour'], cibles: (E, c) => mienne(E, c, p => p.t === 'T' && !p.gel),
    effet: (E, c, [i]) => { E.rou = E.b[i].id; dit(E, 'rou', { id: E.rou }); } },
  conversion: { nom: 'Conversion', prix: 3, n: 1, texte: 'Une pièce que ton fou pourrait prendre change de camp. Pas la dame.', refus: 'Aucun de tes fous ne vise de pièce à convertir', dire: ['Choisis une pièce visée par un de tes fous'], cibles: (E, c) => sienne(E, c, (p, i) => p.t !== 'D' && attaque(E, i, c).some(j => E.b[j].t === 'F')),
    effet: (E, c, [i]) => majP(E, i, { c, m: 1, gel: 0 }) },
  infection: { nom: 'Infection', prix: 2, n: 1, texte: 'Une case pourrit et contamine ses voisines. Deux tours dessus et la pièce meurt.', dire: ['Choisis la case à infecter'], cibles: E => cases(i => !E.sol[i]),
    effet: (E, c, [i]) => pose(E, i, { k: 'inf', n: 5, c }) },
  seisme: { nom: 'Séisme', prix: 2, n: 1, texte: 'Une rangée glisse d’une case vers la droite. Le bout revient de l’autre côté.', dire: ['Choisis une rangée'], rangee: 1, cibles: () => cases(() => true), effet: (E, c, [i]) => seisme(E, i >> 3, E.duo && c ? -1 : 1) },
  trahison: { nom: 'Trahison', prix: 3, n: 2, texte: 'Une de tes pièces et une adverse du même type échangent leur camp.', dire: ['Choisis une de tes pièces', 'Choisis la pièce adverse du même type'],
    cibles: (E, c, av) => av.length ? sienne(E, c, p => p.t === E.b[av[0]].t && !p.ref) : mienne(E, c, p => !p.ref && sienne(E, c, q => q.t === p.t && !q.ref).length), effet: (E, c, [i, j]) => { majP(E, i, { c: 1 - c, m: 1 }); majP(E, j, { c, m: 1 }); } },
  elan: { nom: 'Élan', prix: 3, n: 0, texte: 'Joue deux coups ce tour.', jouable: E => E.coups === 1 && !E.second, effet: E => { E.coups = 2; dit(E, 'elan', {}); } },
  bouclier: { nom: 'Bouclier', prix: 2, usure: 2, n: 1, texte: 'La première attaque contre cette pièce rebondit, pendant 2 tours adverses. Pas la dame.', dire: ['Choisis une de tes pièces, sauf la dame'], cibles: (E, c) => mienne(E, c, p => !p.bou && p.t !== 'D'), effet: (E, c, [i]) => majP(E, i, { bou: CARTES.bouclier.usure ? CARTES.bouclier.usure + 1 : 99 }) },
  gel: { nom: 'Coup de froid', prix: 2, n: 1, texte: 'Une pièce adverse ne peut plus bouger pendant 2 tours.', dire: ['Choisis une pièce adverse'], cibles: (E, c) => sienne(E, c, p => !p.gel), effet: (E, c, [i]) => majP(E, i, { gel: 2 }) },
  recrue: { nom: 'Recrue', prix: 2, n: 1, seule: 1, fois: 3, texte: 'Un pion rejoint ton camp, sur tes trois premières rangées. Trois fois par duel.', dire: ['Choisis une case vide'], cibles: (E, c) => cases(i => vide(E, i) && (c ? (i >> 3) > 4 && i < 56 : (i >> 3) < 3 && i > 7)),
    effet: (E, c, [i]) => nait(E, i, 'P', c) },
  mur: { nom: 'Rempart', prix: 1, n: 1, texte: 'Un mur bloque une case vide pendant 3 tours.', dire: ['Choisis une case vide'], cibles: E => cases(i => vide(E, i) && !E.sol[i]), effet: (E, c, [i]) => pose(E, i, { k: 'mur', n: 3, c }) },
  bottes: { nom: 'Fer à cheval', prix: 2, n: 1, texte: 'Cette pièce saute aussi comme un cavalier. Pas la dame. Une seule transformation par pièce.', dire: ['Choisis une de tes pièces, sauf la dame'], cibles: (E, c) => mienne(E, c, p => !p.cav && p.t !== 'C' && p.t !== 'D' && !transforme(E, c, p)), effet: (E, c, [i]) => majP(E, i, { cav: 1 }) },
  couronne: { nom: 'Couronne en papier', prix: 1, n: 1, texte: 'Ce pion bouge aussi comme un roi. Une seule transformation par pièce.', dire: ['Choisis un de tes pions'], cibles: (E, c) => mienne(E, c, p => p.t === 'P' && !p.cour && !transforme(E, c, p)), effet: (E, c, [i]) => majP(E, i, { cour: 1 }) },
  piege: { nom: 'Baril piégé', prix: 1, n: 1, texte: 'Qui prend cette pièce explose avec elle. Les rois résistent.', dire: ['Choisis une de tes pièces'], cibles: (E, c) => mienne(E, c, p => !p.pie), effet: (E, c, [i]) => majP(E, i, { pie: 1 }) },
  trappe: { nom: 'Trappe', prix: 2, n: 2, texte: 'Une de tes pièces, même le roi, réapparaît ailleurs dans ta moitié. Elle ne prend rien ce tour.', dire: ['Choisis une de tes pièces', 'Choisis une case vide de ta moitié'],
    cibles: (E, c, av) => av.length ? cases(i => vide(E, i) && moitie(c, i)) : cases(i => E.b[i] && E.b[i].c === c), effet: (E, c, [i, j]) => { const p = E.b[i]; E.b[i] = null; E.b[j] = Object.assign({}, p, { m: 1 }); lasse(E, p.id); dit(E, 'trappe', { id: p.id, a: i, d: j }); } },
  revenant: { nom: 'Revenant', prix: 4, n: 1, texte: 'Ta dernière pièce perdue, hors pion, revient sur tes deux premières rangées.', dire: ['Choisis une case vide'], jouable: (E, c) => revenant(E, c) >= 0, cibles: (E, c) => cases(i => vide(E, i) && (c ? i > 47 : i < 16)),
    effet: (E, c, [i]) => nait(E, i, E.j[c].morts.splice(revenant(E, c), 1)[0], c) },
  canon: { nom: 'Boulet de canon', prix: 3, n: 1, texte: 'Une de tes tours détruit la première pièce adverse droit devant, par-dessus tes pions. Ni roi ni dame.', refus: 'Aucune de tes tours n’a de cible devant elle', dire: ['Choisis la pièce à abattre'], cibles: (E, c) => cases(i => tireur(E, c, i) >= 0),
    effet: (E, c, [i]) => { dit(E, 'canon', { a: tireur(E, c, i), d: i }); if (E.b[i].bou) majP(E, i, { bou: 0 }); else tue(E, i, 'canon'); } },
  miroir: { nom: 'Miroir', prix: 2, n: 2, texte: 'Le reflet d’un de tes fous ou cavaliers sort à côté de lui, pour 3 tours.', dire: ['Choisis un fou ou un cavalier', 'Choisis une case vide à côté'],
    cibles: (E, c, av) => av.length ? voisines(av[0]).filter(j => vide(E, j)) : mienne(E, c, (p, i) => (p.t === 'C' || p.t === 'F') && !p.ref && voisines(i).some(j => vide(E, j))), effet: (E, c, [i, j]) => nait(E, j, E.b[i].t, c, { ref: 4 }) },
  echange: { nom: 'Chaises musicales', prix: 2, n: 2, texte: 'Deux de tes pièces échangent leurs places, même le roi. Elles ne prennent rien ce tour.', dire: ['Choisis une de tes pièces', 'Choisis celle qui prend sa place'], // jamais un pion sur la dernière rangée
    cibles: (E, c, av) => echangeable(E, c, av, true),
    effet: (E, c, [i, j]) => { troque(E, i, j); lasse(E, E.b[i].id, E.b[j].id); } },
  bourrasque: { nom: 'Bourrasque', prix: 2, n: 1, texte: 'Une pièce adverse recule de deux cases vers son camp, ou d’une si la voie est bouchée.', dire: ['Choisis une pièce adverse'], cibles: (E, c) => sienne(E, c, (p, i) => souffle(E, c, i) !== i),
    effet: (E, c, [i]) => glisseA(E, c, i, 1) },
  tambour: { nom: 'Tambour de guerre', prix: 2, n: 0, texte: 'Tous tes pions avancent d’une case s’ils le peuvent. Aucun ne devient dame ainsi.', jouable: (E, c) => marche(E, c).length > 0,
    effet: (E, c) => { const l = marche(E, c); for (const m of l) { E.b[m.d] = Object.assign({}, E.b[m.a], { m: 1 }); E.b[m.a] = null; } dit(E, 'marche', { l }); } },
  balai: { nom: 'Coup de balai', prix: 2, n: 0, texte: 'Infections, remparts, glace et barils disparaissent de tout l’échiquier.', jouable: E => E.sol.some(Boolean) || E.b.some(sale),
    effet: E => { dit(E, 'balai', {}); for (let i = 0; i < 64; i++) { if (E.sol[i]) pose(E, i, null); if (sale(E.b[i])) majP(E, i, { gel: 0, inf: 0, pie: 0 }); } } },
  pacte: { nom: 'Pacte de sang', prix: 1, n: 1, texte: 'Sacrifie un de tes pions et gagne 3 énergies.', dire: ['Choisis le pion à sacrifier'], cibles: (E, c) => mienne(E, c, p => p.t === 'P'), nrg: 1, attrait: J => J.energie < 4 && J.main.length > 2 ? 1.2 : -5,
    effet: (E, c, [i]) => { tue(E, i, 'pacte'); if (!E.leger) gagne(E, c, 3); /* 3 au plus : à 4, Recrue + Pacte tournait sans fin */ } },
  vol: { nom: 'Pickpocket', prix: 1, n: 0, texte: 'Vole une carte au hasard dans la main adverse. Tu la joueras gratuitement, puis elle lui reviendra.', hasard: 1, donne: 1, vaut: (J, A) => J.main.length < 6 ? 1.1 : -1, jouable: (E, c) => E.j[1 - c].main.length > 0,
    effet: (E, c) => { const A = E.j[1 - c], M = A.main, i = Math.floor(hasard(E) * M.length), k = M.splice(i, 1)[0]; if (!rendue(A, k)) E.j[c].volees = [...(E.j[c].volees || []), k]; E.j[c].main.push(k); offre(E, c, k); dit(E, 'vol', { c, carte: k, i }); } },
  foudre: { nom: 'Coup de tonnerre', prix: 3, n: 1, texte: 'La foudre détruit un pion adverse, où qu’il soit.', dire: ['Choisis un pion adverse'], cibles: (E, c) => sienne(E, c, p => p.t === 'P'), effet: (E, c, [i]) => tue(E, i, 'foudre') },
  catapulte: { nom: 'Catapulte', prix: 2, n: 2, texte: 'Un de tes pions s’envole jusqu’à trois cases droit devant, par-dessus tout. Il ne prend rien ce tour.', dire: ['Choisis un de tes pions', 'Choisis où il atterrit'], cibles: (E, c, av) => av.length ? lancable(E, c, av[0]) : mienne(E, c, (p, i) => p.t === 'P' && lancable(E, c, i).length > 0),
    effet: (E, c, [i, j]) => { const p = E.b[i]; E.b[i] = null; E.b[j] = Object.assign({}, p, { m: 1 }); lasse(E, p.id); dit(E, 'lance', { id: p.id, a: i, d: j }); } },
  duel: { nom: 'Duel à l’aube', prix: 2, n: 2, texte: 'Une de tes pièces et une adverse du même type tombent toutes les deux.', dire: ['Choisis une de tes pièces', 'Choisis son rival, du même type'],
    cibles: (E, c, av) => av.length ? sienne(E, c, p => p.t === E.b[av[0]].t) : mienne(E, c, p => !p.ref && sienne(E, c, q => q.t === p.t).length), effet: (E, c, [i, j]) => { tue(E, i, 'duel'); tue(E, j, 'duel'); } },
  grappin: { nom: 'Grappin', prix: 2, n: 1, texte: 'Tire une pièce adverse vers toi, de deux cases au plus.', dire: ['Choisis une pièce adverse'], cibles: (E, c) => sienne(E, c, (p, i) => souffle(E, c, i, -1) !== i), effet: (E, c, [i]) => glisseA(E, c, i, -1) },
  bombe: { nom: 'Mèche courte', prix: 3, n: 1, texte: 'Une bombe sur une case vide. Dans 2 tours, elle détruit tout autour d’elle, sauf les rois.', dire: ['Choisis une case vide'], cibles: E => cases(i => vide(E, i) && !E.sol[i]), effet: (E, c, [i]) => pose(E, i, { k: 'bombe', n: 2, c }) },
  oubli: { nom: 'Philtre d’oubli', prix: 1, n: 1, texte: 'Une pièce adverse perd bouclier, baril, fer à cheval et couronne.', refus: 'Aucune pièce adverse n’a de pouvoir', dire: ['Choisis une pièce adverse'], cibles: (E, c) => sienne(E, c, pouvoirs), effet: (E, c, [i]) => majP(E, i, { bou: 0, pie: 0, cav: 0, cour: 0 }) },
  metamorphose: { nom: 'Métamorphose', prix: 1, n: 1, texte: 'Un de tes fous devient cavalier, ou un cavalier devient fou.', dire: ['Choisis un fou ou un cavalier'], cibles: (E, c) => mienne(E, c, p => p.t === 'F' || p.t === 'C'),
    effet: (E, c, [i]) => { const t = E.b[i].t === 'F' ? 'C' : 'F'; change(E, i, { t, cav: t === 'C' ? 0 : E.b[i].cav }); dit(E, 'maj', { p: E.b[i], mue: 1 }); } },
  crapaud: { nom: 'Crapaud', prix: 3, n: 1, texte: 'Un fou ou un cavalier adverse n’est plus qu’un simple pion.', dire: ['Choisis un fou ou un cavalier adverse'], cibles: (E, c) => sienne(E, c, (p, i) => (p.t === 'F' || p.t === 'C') && !bout(1 - c, i)), effet: (E, c, [i]) => { change(E, i, { t: 'P', cav: 0, m: 1 }); dit(E, 'maj', { p: E.b[i], mue: 1 }); } },
  portail: { nom: 'Portail', prix: 3, n: 2, texte: 'Un de tes fous ou cavaliers réapparaît sur n’importe quelle case vide. Il ne prend rien ce tour.', dire: ['Choisis un fou ou un cavalier', 'Choisis une case vide'], cibles: (E, c, av) => av.length ? cases(i => vide(E, i)) : mienne(E, c, p => p.t === 'F' || p.t === 'C'),
    effet: (E, c, [i, j]) => { const p = E.b[i]; E.b[i] = null; E.b[j] = Object.assign({}, p, { m: 1 }); lasse(E, p.id); dit(E, 'trappe', { id: p.id, a: i, d: j }); } },
  confusion: { nom: 'Confusion', prix: 3, n: 2, texte: 'Deux pièces adverses de types différents échangent leurs places. Pas le roi.', dire: ['Choisis une pièce adverse', 'Choisis celle qui prend sa place'], cibles: (E, c, av) => echangeable(E, 1 - c, av), effet: (E, c, [i, j]) => troque(E, i, j) },
  perroquet: { nom: 'Perroquet', prix: 1, n: 0, hasard: 1, donne: 1, vaut: (J, A) => J.main.length < 6 ? .1 + .35 * CARTES[A.defausse.slice(-1)[0]].prix : -1, texte: 'Copie la dernière carte de la défausse adverse. Tu la joueras gratuitement.', jouable: (E, c) => E.j[1 - c].defausse.length > 0, effet: (E, c) => { const k = E.j[1 - c].defausse.slice(-1)[0]; E.j[c].main.push(k); offre(E, c, k); dit(E, 'montre', { c, carte: k, m: 'copie' }); } },
  palissade: { nom: 'Palissade', prix: 2, n: 1, texte: 'Un mur sur la case choisie et ses deux voisines de rangée, si elles sont vides. 2 tours.', dire: ['Choisis une case vide'], cibles: E => cases(i => vide(E, i) && !E.sol[i]), effet: (E, c, [i]) => { for (const j of [i, i - 1, i + 1]) if (rang(j) === rang(i) && j >= 0 && j < 64 && vide(E, j) && !E.sol[j]) pose(E, j, { k: 'mur', n: 2, c }); } },
  armure: { nom: 'Mur de boucliers', prix: 2, n: 0, texte: 'Tous tes pions ont un bouclier jusqu’à ton prochain tour.', jouable: (E, c) => mienne(E, c, p => p.t === 'P' && !p.bou).length > 0, effet: (E, c) => { for (const i of mienne(E, c, p => p.t === 'P' && !p.bou)) majP(E, i, { bou: 2 }); } },
  cafe: { nom: 'Café serré', prix: 1, n: 0, donne: 1, texte: 'Dégèle et soigne tes pièces, puis pioche une carte.', effet: (E, c) => { for (const i of mienne(E, c, p => p.gel || p.inf)) majP(E, i, { gel: 0, inf: 0 }); if (!E.leger) pioche(E, c, 1); }, attrait: J => J.main.length < 4 ? .5 : 0 },
  verglas: { nom: 'Verglas', prix: 3, n: 1, rangee: 1, texte: 'Les pièces adverses d’une rangée ne bougent pas à leur prochain tour. Pas le roi.', dire: ['Choisis une rangée'], cibles: (E, c) => { const l = new Set(sienne(E, c, p => !p.gel).map(rang)); return cases(i => l.has(rang(i))); }, effet: (E, c, [i]) => { for (const j of sienne(E, c, (p, j) => !p.gel && rang(j) === rang(i))) majP(E, j, { gel: 1 }); } },
  gouffre: { nom: 'Gouffre', prix: 2, n: 1, texte: 'Une case vide s’effondre. Plus rien n’y passe jusqu’à la fin du duel.', dire: ['Choisis une case vide'], cibles: E => cases(i => vide(E, i) && !E.sol[i]), effet: (E, c, [i]) => pose(E, i, { k: 'trou', n: 999, c }) },
  renfort: { nom: 'Renforts', prix: 3, n: 2, texte: 'Deux pions rejoignent ton camp, sur tes trois premières rangées.', dire: ['Choisis une case vide', 'Choisis une autre case vide'], cibles: (E, c, av) => recrutable(E, c).filter(i => i !== av[0]), effet: (E, c, l) => { for (const i of l) nait(E, i, 'P', c); } },
  adoubement: { nom: 'Adoubement', prix: 3, n: 1, texte: 'Un de tes pions devient cavalier.', dire: ['Choisis un de tes pions'], cibles: (E, c) => mienne(E, c, p => p.t === 'P'), effet: (E, c, [i]) => { change(E, i, { t: 'C', cour: 0, cav: 0, m: 1 }); dit(E, 'maj', { p: E.b[i], promo: 1 }); } },
  mercenaire: { nom: 'Mercenaire', prix: 2, n: 1, texte: 'Un cavalier fantôme te sert pendant 3 tours. Il arrive sur tes trois premières rangées.', dire: ['Choisis une case vide'], cibles: recrutable, effet: (E, c, [i]) => nait(E, i, 'C', c, { ref: 4 }) },
  donne: { nom: 'Nouvelle donne', prix: 1, n: 0, hasard: 1, donne: 1, vaut: J => J.main.length < 3 ? .5 : -1, texte: 'Jette ta main et pioche autant de cartes, plus une.', effet: (E, c) => { const J = E.j[c], n = J.main.length + 1; for (const k of J.main.splice(0)) defausse(E, c, k); pioche(E, c, n); } },
  gourde: { nom: 'Gourde', prix: 1, n: 0, hasard: 1, nrg: 1, vaut: J => J.energie < ENERGIE_MAX ? .6 : -1, texte: 'Gagne 2 énergies.', effet: (E, c) => { gagne(E, c, 2); dit(E, 'sou', { c }); } },
  dime: { nom: 'Dîme', prix: 2, n: 0, hasard: 1, nrg: 1, vaut: (J, A) => A.energie > 1 ? .75 : -1, texte: 'Prends jusqu’à 2 énergies à ton adversaire.', jouable: (E, c) => E.j[1 - c].energie > 0, effet: (E, c) => { const A = E.j[1 - c], n = Math.min(2, A.energie); A.energie -= n; dit(E, 'energie', { c: 1 - c, n: A.energie }); gagne(E, c, n); dit(E, 'sou', { c, vol: 1 }); } },
  sabotage: { nom: 'Sabotage', prix: 1, n: 0, hasard: 1, vaut: (J, A) => A.energie ? .75 : .4, texte: 'Une carte au hasard de la main adverse part à la défausse, et il perd 1 énergie.', jouable: (E, c) => E.j[1 - c].main.length > 0, effet: (E, c) => { const A = E.j[1 - c], k = A.main.splice(Math.floor(hasard(E) * A.main.length), 1)[0]; defausse(E, 1 - c, k); dit(E, 'montre', { c, carte: k, m: 'jette' }); if (A.energie) { A.energie--; dit(E, 'energie', { c: 1 - c, n: A.energie }); } } },
  rappel: { nom: 'Fouille-poubelle', prix: 1, n: 0, hasard: 1, donne: 1, vaut: J => J.main.length < 4 && J.defausse.slice(-1)[0] !== 'rappel' ? .5 : -1, texte: 'Reprends en main la dernière carte de ta défausse.', jouable: (E, c) => E.j[c].defausse.length > 0, effet: (E, c) => { const k = E.j[c].defausse.pop(); E.j[c].main.push(k); dit(E, 'montre', { c, carte: k, m: 'reprend' }); } },
  ronces: { nom: 'Ronces', prix: 1, n: 1, texte: 'Une case vide se hérisse. La première pièce qui s’y arrête perd son tour suivant.', dire: ['Choisis une case vide'], cibles: E => cases(i => vide(E, i) && !E.sol[i]), effet: (E, c, [i]) => pose(E, i, { k: 'ronce', n: 999, c }) },
  nuage: { nom: 'Nuage toxique', prix: 3, n: 1, texte: 'Infecte une case et ses quatre voisines pendant 2 tours. Qui y reste meurt.', dire: ['Choisis le centre du nuage'], cibles: E => cases(i => !E.sol[i]), effet: (E, c, [i]) => { for (const j of [i, ...voisines(i, DROIT)]) if (!E.sol[j]) pose(E, j, { k: 'inf', n: 2, c }); } },
  brocante: { nom: 'Brocante', prix: 0, n: 0, hasard: 1, donne: 1, vaut: J => J.main.length < 6 ? .45 : -1, texte: 'Pioche deux cartes.', effet: (E, c) => pioche(E, c, 2) },
};
const RELIQUES = {
  tirelire: { nom: 'Tirelire fêlée', texte: 'Chaque pion que tu perds donne 1 énergie.' },
  couteau: { nom: 'Couteau à beurre', texte: 'Chaque prise faite par un pion donne 2 énergies.' },
  dent: { nom: 'Dent de cheval', texte: 'Chaque prise faite par un cavalier pioche une carte.' },
  cierge: { nom: 'Gros cierge', texte: 'Commence chaque duel avec 2 énergies de plus.' },
  enclume: { nom: 'Enclume de poche', texte: 'Tes tours commencent avec un bouclier.' },
  fiole: { nom: 'Fiole de vinaigre', texte: 'L’infection ne tue plus tes pièces.' },
  cachet: { nom: 'Cachet de cire', texte: 'Une carte jouée sur quatre est gratuite.' },
  fil: { nom: 'Fil d’or', texte: 'Une même pièce peut porter la Couronne et le Fer à cheval.' },
  mouchoir: { nom: 'Mouchoir de la reine', texte: 'Quand tu perds ta dame, gagne 4 énergies.' },
  de: { nom: 'Dé pipé', texte: 'Tous les 3 tours, gagne 1 énergie.' },
  clochette: { nom: 'Clochette fêlée', texte: 'Finis ton tour en mettant le roi adverse en échec : gagne 1 énergie.' },
  manche: { nom: 'Manche large', texte: 'Commence chaque duel avec 2 cartes de plus.' },
};
const DEPART = ['rouleau', 'conversion', 'infection', 'seisme', 'bouclier', 'bouclier', 'gel', 'recrue', 'gourde', 'bottes', 'trappe', 'brocante'];
const maxi = k => CARTES[k].seule ? 1 : 2; // exemplaires permis dans le paquet d'un joueur ; `seule` : une seule (Recrue)
// vise : sa magie choisit où tomber, et ses coups la préparent ; rage : envie d'approcher du roi d'en face ; don : énergie que lui rapporte sa magie
const ROIS = [
  { nom: 'Le Roi Paysan', regle: 'Tous les 6 tours, un pion rejoint ses rangs, sans dépasser huit. Mais il ne gagne de l’énergie qu’un tour sur deux.', effet: 'pousse', tous: 6, pauvre: 1, prof: 1, flou: .9, bourde: .1, plus: [], deck: ['recrue', 'ronces', 'gourde', 'tambour', 'couronne', 'bouclier', 'mur', 'mur', 'brocante', 'balai'] },
  { nom: 'Le Roi Malade', regle: 'Tous les 6 tours, il pourrit une case du centre, sous ta plus belle pièce s’il peut. Il gagne 1 énergie.', effet: 'malade', rythme: 6, force: 3, don: 1, vise: 1, rage: .04, prof: 3, flou: .1, prudent: 1, reliques: ['cierge'], plus: ['nuage', 'crapaud', 'ronces', 'sabotage'], deck: ['infection', 'infection', 'gel', 'gel', 'piege', 'piege', 'echange', 'bouclier', 'brocante', 'trappe'] },
  { nom: 'Le Roi Givré', regle: 'Tous les 3 tours, il gèle pour un tour la pièce dont tu as le plus besoin. Il gagne 3 énergies.', effet: 'givre', don: 3, vise: 1, rage: .06, prof: 3, flou: 0, prudent: 1, reliques: ['cierge', 'manche'], plus: ['verglas', 'palissade', 'gouffre', 'ronces'], deck: ['gel', 'bourrasque', 'mur', 'bouclier', 'bouclier', 'bottes', 'conversion', 'rouleau', 'brocante', 'elan'] },
  { nom: 'Le Roi Fou', regle: 'Tous les 3 tours, une rangée du milieu glisse et il gagne 2 énergies.', effet: 'fou', don: 2, prof: 3, flou: 0, prudent: 1, plus: ['confusion', 'bombe', 'metamorphose', 'perroquet', 'duel'], reliques: ['cachet', 'mouchoir', 'cierge', 'manche'], deck: ['conversion', 'conversion', 'trahison', 'rouleau', 'elan', 'vol', 'piege', 'miroir', 'revenant', 'brocante', 'canon'] },
];

// Les gardes du chemin : un duel court, la moitié des pièces. `rang` et `pions` : les colonnes occupées, vues avec les blancs
const DUREE = 30;
// Trois adversaires par acte (`acte`). Chacun a son tour à lui : `reliques`, `sol` (posé au début, voir `plante`) ou `effet` tous les `tous` tours (voir `manege`)
// Dix cartes au moins et peu de Gourdes : avec huit, l'Épouvantail gelait 17 fois en 31 tours (journal du 29 décembre). Coup de froid : l'Archimage seulement. Vérifier avec CARTES=1 (outils/roi.js) : pas plus de 4 fois la même carte par duel
const GARDES = [
  { acte: 0, nom: 'Le Bûcheron', regle: 'Deux remparts barrent le centre pendant 6 tours.', sol: ['mur', 6, [27, 36]], prof: 1, flou: .5, bourde: .25, rang: 'T...RFC.', pions: 'PP.PPPP.', deck: ['tambour', 'mur', 'bouclier', 'ronces', 'brocante', 'palissade', 'piege', 'ronces', 'balai', 'balai'] },
  { acte: 1, nom: 'Le Passeur', regle: 'Tous les 6 tours, il te prend 1 énergie : c’est le péage.', effet: 'peage', tous: 6, prof: 1, flou: .6, bourde: .25, rang: 'TC.FRF..', pions: '.PPPPPP.', deck: ['mur', 'grappin', 'bourrasque', 'echange', 'balai', 'ronces', 'brocante', 'sabotage', 'tambour', 'palissade', 'piege'] },
  { acte: 2, nom: 'L’Alchimiste', regle: 'Tous les 12 tours, il change un de ses pions en cavalier.', effet: 'mue', tous: 12, prof: 2, flou: .4, bourde: .2, prudent: 1, rang: 'T..DRF..', pions: 'P.PPPP.P', deck: ['metamorphose', 'crapaud', 'recrue', 'couronne', 'conversion', 'mur', 'piege', 'gourde', 'brocante', 'ronces', 'mur'] },
  { acte: 0, nom: 'Le Braconnier', regle: 'Il a caché des ronces sur trois cases du milieu.', sol: ['ronce', 999, 3], prof: 1, flou: .9, bourde: .5, rang: 'T..FRC..', pions: '.PPPPPP.', deck: ['ronces', 'grappin', 'piege', 'foudre', 'mur', 'brocante', 'tambour', 'palissade', 'balai', 'echange'] },
  { acte: 0, nom: 'L’Épouvantail', regle: 'Un de ses pions est un épouvantail : tes pions n’osent pas le prendre. S’il tombe, un autre se déguise dans les 8 tours.', effet: 'epou', tous: 8, prof: 1, flou: .5, bourde: .2, rang: 'T..FR.C.', pions: 'PPPPPP..', deck: ['tambour', 'mur', 'palissade', 'ronces', 'bouclier', 'brocante', 'balai', 'foudre', 'piege', 'ronces'] },
  { acte: 1, nom: 'L’Empoisonneur', regle: 'Le duel commence avec trois cases infectées au milieu.', sol: ['inf', 4, 3], prof: 2, flou: 0, prudent: 1, rang: 'T.F.R.C.', pions: 'PPPPPP..', deck: ['infection', 'crapaud', 'nuage', 'foudre', 'piege', 'brocante', 'echange', 'elan', 'infection', 'gourde', 'tambour'] },
  { acte: 1, nom: 'Le Capitaine pirate', regle: 'Tous les 5 tours, il allume une bombe sur une case vide du milieu.', effet: 'bombe', tous: 5, prof: 2, flou: 0, prudent: 1, rang: 'TCF.RC..', pions: '.PPPPPP.', deck: ['canon', 'vol', 'grappin', 'foudre', 'elan', 'brocante', 'gourde', 'trappe', 'bouclier'] },
  { acte: 2, nom: 'L’Archimage des glaces', regle: 'Tous les 4 tours, il gèle un de tes pions et gagne 2 énergies.', effet: 'gele', tous: 4, don: 2, prof: 2, flou: .1, prudent: 1, rang: 'T.FDR...', pions: 'P.PPPPP.', deck: ['gel', 'verglas', 'bourrasque', 'mur', 'conversion', 'foudre', 'bouclier', 'gourde', 'brocante', 'ronces', 'piege'] },
  { acte: 2, nom: 'Le Garde-frontière', regle: 'Ses tours commencent avec un bouclier.', reliques: ['enclume'], prof: 1, flou: .5, prudent: 1, rang: 'T.C.RF.T', pions: 'PPP.PPPP', deck: ['mur', 'palissade', 'bouclier', 'tambour', 'ronces', 'brocante', 'canon', 'foudre', 'piege', 'catapulte', 'gourde'] },
  { acte: 3, nom: 'Le Prince du carnaval', regle: 'Tous les 3 tours, une rangée du milieu glisse et il gagne 2 énergies.', effet: 'fou', tous: 3, don: 2, prof: 3, flou: 0, prudent: 1, rang: 'TC.DRF..', pions: 'P.PPPPP.', deck: ['conversion', 'confusion', 'elan', 'vol', 'miroir', 'foudre', 'metamorphose', 'gourde', 'brocante'] },
  { acte: 3, nom: 'Le Jongleur', regle: 'Il commence avec 2 cartes et 2 énergies de plus.', reliques: ['manche', 'cierge'], prof: 2, flou: 0, prudent: 1, rang: 'TCFDRF..', pions: 'PPPPPPPP', deck: ['bombe', 'elan', 'conversion', 'perroquet', 'vol', 'foudre', 'canon', 'gourde', 'brocante'] },
  { acte: 3, nom: 'Le Dompteur', regle: 'Tous les 7 tours, un cavalier fantôme le sert pendant 3 tours et il gagne 2 énergies.', effet: 'fauve', tous: 7, don: 2, prof: 2, flou: 0, prudent: 1, rang: 'TC..RFCT', pions: 'PPP.PPPP', deck: ['bottes', 'mercenaire', 'tambour', 'elan', 'rouleau', 'conversion', 'catapulte', 'gourde', 'brocante', 'foudre', 'mur'] },
];
// Le dernier château, caché : le joueur affronte son double (`E.double`), avec son paquet, ses reliques et son pouvoir. Il s'ouvre si chaque roi a été battu avec sa propre arme (`ARMES`, dans l'ordre des rois)
const ARMES = [['recrue', 'renfort'], ['infection', 'nuage'], ['gel', 'verglas'], ['seisme']], DUREE_D = 50, DOUBLE = { nom: 'Ton double', regle: 'Il a ton paquet, tes reliques, ton pouvoir et tes meilleurs enchaînements. Après 50 tours, la plus forte armée l’emporte.', prof: 3, flou: 0, prudent: 1 };
const chef = E => E.double ? DOUBLE : E.garde ? GARDES[E.garde - 1] : ROIS[E.roi]; // l'adversaire en solo : un roi, un garde ou soi-même
// La mémoire (`E.memo`, histoire seulement) : cartes = toutes celles jouées par le joueur, tours = [{ l : cartes du tour, v : ce que le tour a rapporté }]
function souviens(E, bonus = 0) { const M = E.memo; if (!M || E.leger) return; if (bonus) { const d = M.tours[M.tours.length - 1]; if (d && d.n === E.n) d.v += bonus; return; } if (M.l.length) M.tours.push({ l: M.l, v: Math.round((evalue(E, 0) - M.s + (E.fin == null && echec(E, 1) ? 1 : 0)) * 10) / 10, n: E.n }); M.l = []; }
// Les meilleurs enchaînements d'un duel gagné, ajoutés à ceux d'avant : [{ l, v }], douze au plus. Une carte seule n'est pas un enchaînement : la préférer lui faisait gâcher son énergie
function retiens(vieux, E) { const o = {}; for (const { l, v } of [...(vieux || []), ...(E.memo ? E.memo.tours : [])]) { const q = l.filter(x => x !== 'brocante').slice(0, 4); if (q.length < 2 || v < .5) continue; const k = q.slice().sort().join(); if (!o[k] || o[k].v < v) o[k] = { l: q, v }; } return Object.values(o).sort((x, y) => y.v - x.v).slice(0, 12); }
// Le double qui réfléchit : ce que la mémoire ajoute à l'envie de jouer la carte k. Elle départage des coups déjà raisonnables, elle ne lui fait jamais jouer n'importe quoi (voir `reflechit`)
function memoire(E, c, k) {
  const J = E.j[c], deja = E.suite || []; let g = 0;
  for (const { l } of E.double) { if (!l.includes(k)) continue; const reste = l.slice(); let vu = 0; for (const x of deja) { const i = reste.indexOf(x); if (i >= 0) { reste.splice(i, 1); vu++; } } if (!reste.includes(k)) continue;
    if (vu) g = Math.max(g, 1); else { const main = J.main.slice(), la = l.every(x => { const i = main.indexOf(x); return i >= 0 && main.splice(i, 1); }), cout = l.reduce((s, x) => s + prix(E, c, x) - (x === 'gourde' ? 2 : 0), 0); if (la && cout <= J.energie) g = Math.max(g, l[0] === k ? .9 : .3); } } return g;
}
const epargne = (E, c, k) => E.double.some(({ l }) => !l.includes(k) && l.every(x => E.j[c].main.includes(x)) && l.reduce((s, x) => s + prix(E, c, x), 0) <= E.j[c].energie + 2) ? .5 : 0; // un enchaînement presque prêt : il garde son énergie pour lui

function nait(E, i, t, c, o) { E.b[i] = Object.assign({ id: ++E.ids, t, c, m: 1 }, o); dit(E, 'nait', { i, p: E.b[i] }); }
// Chaque paquet se remélange MELANGES fois au plus dans un duel : ensuite, plus de cartes, et les longs combats finissent aux échecs. Demandé par l'utilisateur
const MELANGES = 2, melangesMax = (E, c) => MELANGES + (c && E.garde ? 2 : 0); // les adversaires du chemin ont de petits paquets, et leurs duels s'arrêtent déjà à 30 tours
// Deux rois seuls : la pioche ne se remélange plus, et c'est nul dès qu'aucun camp n'a de quoi ramener une pièce. Pas dans les duels limités en tours, ni contre le Roi Paysan, qui reçoit des pions
const deuxRois = E => !E.garde && !E.double && !E.defi && (E.duo || E.niv || chef(E).effet !== 'pousse') && E.b.every(p => !p || p.t === 'R');
const ramene = (E, c, k) => k === 'renfort' || (k === 'recrue' && deja(E, c, k) < CARTES.recrue.fois) || (k === 'revenant' && revenant(E, c) >= 0);
const espoir = E => [0, 1].some(c => { const J = E.j[c], l = [...J.main, ...J.pioche], d = [...E.j[0].defausse, ...E.j[1].defausse]; return l.some(k => ramene(E, c, k) || ((k === 'perroquet' || k === 'rappel') && d.some(q => ramene(E, c, q)))); });
function pioche(E, c, n) {
  if (E.defi) return; // un défi se joue avec ses trois cartes, sans pioche
  const J = E.j[c]; for (; n > 0 && J.main.length < MAIN_MAX; n--) { if (!J.pioche.length && (J.melanges || 0) < melangesMax(E, c) && J.defausse.length && !deuxRois(E)) { J.melanges = (J.melanges || 0) + 1; J.pioche = melange(E, J.defausse); J.defausse = []; } if (!J.pioche.length) return; J.main.push(J.pioche.pop()); dit(E, 'pioche', { c }); }
}
// Les malédictions de l'histoire (`E.mal`, de 1 à 5) : une de plus après chaque victoire sur les quatre rois, et elles s'additionnent. La deuxième est `hante`. `VOLEES` : les reliques les plus fortes (avec les autres, le niveau 4 ne changeait rien)
const MALEDICTIONS = ['Les rois commencent avec 3 énergies de plus.', 'La première pièce qu’un roi perd, hors pion, revient d’entre les morts.', 'Tu commences chaque duel avec une carte de moins.', 'Chaque roi porte une relique de plus.', 'Les rois gagnent 1 énergie de plus tous les 3 tours.'], VOLEES = ['enclume', 'cachet', 'cierge', 'manche'];
// Pouvoirs des trois héros de l'histoire (`E.j[0].perso`, de `HEROS` à `HEROS` + 2 ; absent à deux, où ils se jouent sans pouvoir). `don` : pouvoir unique déjà servi dans ce duel
const HEROS = 4, POUVOIRS = ['Sa première carte payante de chaque duel coûte 1 énergie de moins.', 'Quand il prend un fou, une tour ou la dame, un pion adverse déserte.', 'Une fois par duel, elle jette sa main et repioche autant de cartes, plus une.'];
// Le Déserteur : chaque fou, tour ou dame qu'il prend fait fuir un pion adverse (`E.fuite` : combien, compté par `tue`), jamais un pion dont le départ découvre un roi ou défait un mat
function deserte(E) {
  const f = E.fuyard, coince = () => { const { tour, coups: n } = E; E.tour = f; E.coups = 1; const r = echec(E, f) && !legaux(E).length; E.tour = tour; E.coups = n; return r; };
  for (let n = E.fuite; n > 0 && E.fin == null; n--) { const e0 = echec(E, 0), e1 = echec(E, 1), mate = coince(), l = mienne(E, f, p => p.t === 'P').filter(i => { const p = E.b[i]; E.b[i] = null; const non = (!e0 && echec(E, 0)) || (!e1 && echec(E, 1)) || (mate && !coince()); E.b[i] = p; return !non; });
    if (!l.length) break; const i = pris(E, l), p = E.b[i], J = E.j[1 - f]; E.b[i] = null; J.fuis = (J.fuis || 0) + 1; dit(E, 'deserte', { i, id: p.id }); }
  E.fuite = 0;
}
const plein = (E, c, k) => CARTES[k].prix - ((E.j[c].mieux || []).includes(k) ? 1 : 0), cadeau = (E, c, k) => E.j[c].perso === HEROS && !E.j[c].don && plein(E, c, k) > 0 && !offerte(E, c, k) && !gratuite(E, c);
const peutJeter = (E, c = E.tour) => E.fin == null && E.tour === c && E.j[c].perso === HEROS + 2 && !E.j[c].don && E.j[c].main.length > 0;
function jette(E) { const c = E.tour, J = E.j[c]; if (!peutJeter(E)) return false; const n = J.main.length + 1; J.don = 1; for (const k of J.main.splice(0)) defausse(E, c, k); E.j.forEach(oublie); dit(E, 'jette', { c }); pioche(E, c, n); return true; }
// Les mélanges épuisés, et la pioche vide ou la main pleine (on ne pioche plus : elle ne se viderait jamais) : une fois par tour, deux cartes quittent le duel contre une tirée dans sa défausse. Il y en a donc de moins en moins. Pas en échec, sinon plus aucun mat ne serait sûr
const peutTrier = (E, c = E.tour) => E.fin == null && !E.defi && E.tour === c && !E.trie && !E.rou && E.j[c].main.length > 1 && (!E.j[c].pioche.length || E.j[c].main.length >= MAIN_MAX) && (E.j[c].melanges || 0) >= MELANGES && E.j[c].defausse.length + E.j[c].pioche.length > 0 && !deuxRois(E) && !echec(E, c);
function trie(E, l) { const c = E.tour, J = E.j[c]; if (!peutTrier(E) || !Array.isArray(l) || l.length !== 2 || l[0] === l[1] || !l.every(i => J.main[i])) return false; E.trie = 1; for (const i of l.slice().sort((x, y) => y - x)) { const k = J.main.splice(i, 1)[0]; if (rendue(J, k)) E.j[1 - c].defausse.push(k); } E.j.forEach(oublie); dit(E, 'trie', { c }); const T = J.defausse.length ? J.defausse : J.pioche; J.main.push(T.splice(Math.floor(hasard(E) * T.length), 1)[0]); dit(E, 'pioche', { c }); return true; }
const gratuite = (E, c) => a(E, c, 'cachet') && E.j[c].jouees % 4 === 3, offerte = (E, c, k) => (E.j[c].offertes || []).includes(k), prix = (E, c, k) => offerte(E, c, k) || gratuite(E, c) ? 0 : plein(E, c, k) - (cadeau(E, c, k) ? 1 : 0); // `mieux` : cartes affûtées au feu de camp
function offre(E, c, k) { E.j[c].offertes = [...(E.j[c].offertes || []), k]; } // carte volée ou copiée : gratuite une fois
const oublie = J => { if (J.offertes) J.offertes = J.offertes.filter(k => J.main.includes(k)); }; // partie de la main sans être jouée
// Carte volée (`J.volees`) : jouée ou jetée, elle retourne dans la défausse de son propriétaire
function rendue(J, k) { const i = (J.volees || []).indexOf(k); if (i < 0) return false; J.volees = J.volees.filter((_, q) => q !== i); return true; }
function defausse(E, c, k) { E.j[rendue(E.j[c], k) ? 1 - c : c].defausse.push(k); }
// La glace de l'ordinateur, en histoire : jamais de sort le tour où sa magie gèle déjà, et `GLACE_MAX` sorts au plus une fois que le joueur a une dame d'avance, ou une tour contre un roi seul (sinon la fin traîne). Toujours permise pour parer un mat
const GLACE = ['gel', 'verglas'], GLACE_MAX = 2, domine = E => E.b.reduce((t, p) => t + (p && !p.ref ? VAL[p.t] * (p.c ? -1 : 1) : 0), 0) >= (E.b.some(p => p && p.c && p.t !== 'R') ? VAL.D : VAL.T);
function retientGlace(E, k) { if (E.duo || E.double || E.niv || !E.tour || !GLACE.includes(k)) return false; const R = chef(E), t = R.effet === 'givre' ? PERIODE.givre : R.effet === 'gele' ? R.tous : 0; return t && (E.n + 1) % t === 0 || domine(E) && (E.j[1].glace || 0) >= GLACE_MAX; }
const deja = (E, c, k) => (E.j[c].fois || {})[k] || 0; // `fois` : combien de fois un camp peut jouer cette carte dans un duel ; la dernière fois, elle ne va pas à la défausse
// Un adversaire de l'histoire réduit à son roi n'a plus Élan : il mangeait dame après dame et la fin n'en finissait pas
const essouffle = (E, c, k) => c && k === 'elan' && !E.duo && !E.b.some(p => p && p.c && p.t !== 'R');
function jouable(E, c, k) { const C = CARTES[k]; return E.fin == null && E.tour === c && !essouffle(E, c, k) && !(C.fois && deja(E, c, k) >= C.fois) && E.j[c].energie >= prix(E, c, k) && (!C.jouable || C.jouable(E, c)) && (!C.n || C.cibles(E, c, []).length > 0); }
function jouerCarte(E, iMain, cibles = []) {
  const c = E.tour, J = E.j[c], k = J.main[iMain], C = CARTES[k]; if (!C || !jouable(E, c, k) || cibles.length !== C.n) return false;
  for (let i = 0; i < C.n; i++) if (!C.cibles(E, c, cibles.slice(0, i)).includes(cibles[i])) return false;
  const moins = cadeau(E, c, k); J.energie -= prix(E, c, k); if (moins) { J.don = 1; dit(E, 'cadeau', { c }); } if (offerte(E, c, k)) J.offertes.splice(J.offertes.indexOf(k), 1); J.jouees++; J.main.splice(iMain, 1); dit(E, 'carte', { c, carte: k, cibles, i: iMain }); dit(E, 'energie', { c, n: J.energie });
  E.joue = 1; if (E.memo && !c) { E.memo.cartes.push(k); E.memo.l.push(k); if (!E.garde && !E.double && !E.defi && ARMES[E.roi].includes(k) && !E.memo.arme) { E.memo.arme = 1; dit(E, 'arme', {}); } }
  if (E.double && c) { E.suite = [...(E.suite || []), k]; const s = E.suite.slice().sort().join(), q = E.double.find(x => x.l.slice().sort().join() === s); if (q && !(E.dits || []).includes(s)) { E.dits = [...(E.dits || []), s]; dit(E, 'souvenir', { l: q.l }); } }
  C.effet(E, c, cibles); if (C.fois) J.fois = { ...J.fois, [k]: deja(E, c, k) + 1 }; if ((J.volees || []).includes(k) || !C.fois || J.fois[k] < C.fois) defausse(E, c, k); if (c && !E.duo && GLACE.includes(k) && domine(E)) J.glace = (J.glace || 0) + 1; E.j.forEach(oublie); return true;
}

// --- Déroulement
function nouveau({ roi = 0, deck = DEPART, reliques = [], graine = 1, noir = false, duo = null, niv = null, garde = 0, mieux = [], bonus = 0, perso, mal = 0, double = null, aide = 0 } = {}) { // aide : ce qu'a donné le camp d'entraînement (1 : énergie, 2 : cartes, 3 : boucliers sur les tours, que toutes les armées ont) ; // garde : 1 à 3, un duel court ; mieux : cartes à 1 énergie de moins ; bonus : énergie de départ en plus pour l'adversaire ; // duo : paquet du camp 1, tenu par un humain ; // noir : le joueur a les noirs, l'adversaire commence, roi et dame échangent leurs places
  const R = double ? { deck, reliques } : garde ? GARDES[garde - 1] : ROIS[roi], E = { b: Array(64).fill(null), sol: Array(64).fill(null), noir, tour: noir ? 1 : 0, n: noir ? 0 : 1, coups: 1, second: false, ep: null, rou: 0, fin: null, ids: 0, roi, ...(garde ? { garde } : {}), ...(mal ? { mal } : {}), ...(double ? { double } : {}), ...(duo ? {} : { memo: { cartes: [], tours: [], l: [], s: 0 } }), duo: !!duo, ...(niv ? { niv } : {}), graine, evts: [], j: [] };
  (noir ? 'TCFRDFCT' : 'TCFDRFCT').split('').forEach((t, x) => { for (const c of [0, 1]) { E.b[c * 56 + x] = { id: ++E.ids, t, c }; E.b[(c ? 48 : 8) + x] = { id: ++E.ids, t: 'P', c }; } });
  if (garde) for (let x = 0; x < 8; x++) for (const c of [0, 1]) { const q = noir ? 7 - x : x; if (R.rang[q] === '.') E.b[c * 56 + x] = null; else E.b[c * 56 + x].t = R.rang[q]; if (R.pions[q] === '.') E.b[(c ? 48 : 8) + x] = null; }
  [[deck, reliques], duo ? [duo, []] : [[...R.deck, ...melange(E, (R.plus || []).slice()).slice(0, 2)], R.reliques || []]].forEach(([d, r], c) => E.j.push({ energie: c === E.tour ? 0 : 1, pioche: melange(E, d.slice()), main: [], defausse: [], morts: [], jouees: 0, reliques: r.slice() }));
  if (mal >= 4 && !garde) { const l = VOLEES.filter(r => !E.j[1].reliques.includes(r)); if (l.length) E.j[1].reliques.push(pris(E, l)); }
  for (const c of [0, 1]) { pioche(E, c, (a(E, c, 'manche') ? 5 : 3) - (!c && mal >= 3 ? 1 : 0)); if (a(E, c, 'cierge')) E.j[c].energie += 2; if (a(E, c, 'enclume')) for (const i of mienne(E, c, p => p.t === 'T')) change(E, i, { bou: 99 }); }
  if (mieux.length) E.j[0].mieux = mieux.slice(); E.j[1].energie += bonus + (mal >= 1 && !garde ? 3 : 0); if (perso != null) E.j[0].perso = perso; if (double) { if (mieux.length) E.j[1].mieux = mieux.slice(); if (perso != null) E.j[1].perso = perso; } if (aide === 1) E.j[0].energie = Math.min(ENERGIE_MAX, E.j[0].energie + 3); if (aide === 2) pioche(E, 0, 2); if (aide === 3) for (const i of mienne(E, 0, p => p.t === 'T')) change(E, i, { bou: 99 }); if (garde && R.sol) plante(E, R.sol); if (garde && R.effet === 'epou') change(E, pris(E, mienne(E, 1, p => p.t === 'P')), { epou: 1 }); debut(E); E.evts.length = 0; return E;
}
function plante(E, [k, n, ou]) { // des cases précises, ou autant de cases tirées au sort au milieu, moitié pour chaque camp
  const l = Array.isArray(ou) ? ou : []; while (l.length < ou) { const i = pris(E, cases(i => (l.length % 2 ? (i >> 3) === 4 : (i >> 3) === 3) && !l.includes(i))); l.push(i); } for (const i of l) E.sol[i] = { k, n, c: 1 };
}
function debut(E) { E.trie = 0; E.coups = 1; E.second = false; E.rou = 0; if (E.double) E.suite = []; if (E.memo && !E.tour) E.memo.s = evalue(E, 0); const gain = (E.tour && !E.duo && chef(E).pauvre && E.n % 2 ? 0 : 1) + (E.mal >= 5 && E.tour && !E.garde && E.n % 3 === 0 ? 1 : 0) + (E.double && E.tour && E.n % 4 === 0 ? 1 : 0); if (gain) gagne(E, E.tour, gain); if (E.n % 3 === 0 && a(E, E.tour, 'de')) gagne(E, E.tour, 1, 'de'); pioche(E, E.tour, 1); dit(E, 'tour', { c: E.tour, n: E.n }); }
function finTour(E) {
  if (E.fin != null) return; const c = E.tour; if (!c) souviens(E); if (a(E, c, 'clochette') && echec(E, 1 - c)) gagne(E, c, 1, 'clochette');
  for (let i = 0; i < 64; i++) { const p = E.b[i]; if (!p || p.c !== c) continue; if (p.gel) majP(E, i, { gel: p.gel - 1 }); if (p.bou && p.bou < 99) majP(E, i, { bou: p.bou - 1 }); if (p.ref) { if (p.ref <= 1) tue(E, i, 'reflet'); else change(E, i, { ref: p.ref - 1 }); } }
  E.rou = 0; E.las = null; E.joue = 0; E.tour = 1 - c; if (!E.tour) { manche(E); if ((E.garde || E.double) && !E.leger && E.fin == null && E.n > (E.double ? DUREE_D : DUREE)) { const f = E.b.reduce((t, p) => t + (p && p.t !== 'R' ? VAL[p.t] * (p.c ? -1 : 1) : 0), 0); E.temps = 1; E.fin = f >= 0 ? 0 : 1; return; } } else if (E.mal >= 2 && !E.garde) hante(E); if (!E.leger && E.fin == null && deuxRois(E) && !espoir(E)) { E.rois = 1; E.fin = 2; dit(E, 'pat', { c: E.tour, rois: 1 }); return; } debut(E);
}
// Où le roi envoie sa magie, au début du tour du joueur : jamais au hasard. Givré gèle la pièce dont l'absence coûte le plus, sans jamais fabriquer un mat ; Malade pourrit la case du centre sous la plus belle pièce
function viseGel(E) {
  const l = mienne(E, 0, p => !p.gel && p.t !== 'R'); let b = -1, max = -9999; for (const i of l) { const F = leger(E); F.b[i] = { ...E.b[i], gel: 1 }; if (!legaux(F).length) continue; const v = -cherche(F, 1, -9999, 9999); if (v > max) { max = v; b = i; } } return b;
}
const viseRot = E => { const l = cases(i => (i >> 3) > 1 && (i >> 3) < 5 && !E.sol[i]), n = i => { const p = E.b[i]; return p && p.t !== 'R' ? VAL[p.t] * (p.c ? -1 : 1) : 0; }, notes = l.map(i => n(i) + .3 * voisines(i, DROIT).reduce((t, j) => t + n(j), 0)), m = Math.max(...notes); return l.filter((_, k) => notes[k] === m); };
const PERIODE = { malade: 4, givre: 3, fou: 3 }, rythme = R => R.rythme || PERIODE[R.effet]; // `rythme` : tous les combien de tours sa magie agit ; `force` : celle de l'infection du Roi Malade
function hante(E) { // deuxième malédiction, au début du tour du roi : sa première pièce perdue revient près de lui, une fois par duel. Jamais pour parer un échec ni pour en donner un : elle attend alors le tour suivant
  if (E.hante || E.leger || echec(E, 1)) return; const M = E.j[1].morts, k = M.findIndex(t => t !== 'P'); if (k < 0) return; const t = M[k];
  const l = cases(i => i > 39 && vide(E, i) && !E.sol[i]).filter(i => { E.b[i] = { id: 0, t, c: 1, m: 1 }; const non = echec(E, 0); E.b[i] = null; return !non; }), y = Math.max(...l.map(i => i >> 3)); if (!l.length) return; // le plus près possible du bord
  E.hante = 1; M.splice(k, 1); dit(E, 'hante', {}); nait(E, pris(E, l.filter(i => i >> 3 === y)), t, 1);
}
// Le tour des adversaires du chemin, et du Roi Paysan. Le joueur va jouer : rien de ce qui arrive ne doit mettre son roi en échec
function manege(E, ef, dire) {
  const sur = (i, p) => { const a = E.b[i]; E.b[i] = p; const non = echec(E, 0); E.b[i] = a; return !non; }, milieu = i => (i >> 3) > 1 && (i >> 3) < 6;
  if (ef === 'fou') { dire(); return seisme(E, 2 + Math.floor(hasard(E) * 4)); }
  if (ef === 'peage') { if (!E.j[0].energie) return; dire(); E.j[0].energie--; dit(E, 'energie', { c: 0, n: E.j[0].energie }); return gagne(E, 1, 1); }
  if (ef === 'epou') { const l = mienne(E, 1, p => p.t === 'P'); if (!l.length || l.some(i => peur(E.b[i]))) return; dire(); return majP(E, pris(E, l), { epou: 1 }); }
  if (ef === 'pousse' && mienne(E, 1, p => p.t === 'P').length > 7) return; // il ne fait que remplacer ses pions perdus
  const l = ef === 'gele' ? mienne(E, 0, p => p.t === 'P' && !p.gel) : ef === 'mue' ? mienne(E, 1, p => p.t === 'P').filter(i => sur(i, { ...E.b[i], t: 'C' })) : ef === 'bombe' ? cases(i => milieu(i) && vide(E, i) && !E.sol[i]) : cases(i => (ef === 'pousse' ? (i >> 3) === 6 : (i >> 3) > 4) && vide(E, i) && !E.sol[i] && sur(i, { id: 0, t: ef === 'pousse' ? 'P' : 'C', c: 1, m: 1 }));
  if (!l.length) return; const i = pris(E, l); dire(); if (ef === 'gele') majP(E, i, { gel: 1 }); else if (ef === 'mue') CARTES.adoubement.effet(E, 1, [i]); else if (ef === 'bombe') pose(E, i, { k: 'bombe', n: 2, c: 1 }); else if (ef === 'pousse') nait(E, i, 'P', 1); else nait(E, i, 'C', 1, { ref: 4 });
}
function manche(E) { // après le coup de l'adversaire : le plateau vit
  E.n++; const neufs = [], bombes = [];
  for (let i = 0; i < 64; i++) {
    const s = E.sol[i], p = E.b[i];
    if (s && s.k === 'inf') {
      if (p && p.t !== 'R' && !a(E, p.c, 'fiole')) { if (p.inf) tue(E, i, 'infection'); else majP(E, i, { inf: 1 }); }
      if (s.n >= 3) { const v = voisines(i, DROIT).filter(j => !E.sol[j] && !neufs.some(q => q[0] === j)); if (v.length) neufs.push([pris(E, v), s.n - 1, s.c]); }
    } else if (p && p.inf) majP(E, i, { inf: 0 });
    if (s) { if (s.k === 'bombe' && s.n <= 1) bombes.push(i); if (s.n <= 1) pose(E, i, null); else E.sol[i] = { k: s.k, n: s.n - 1, c: s.c }; }
  }
  for (const i of bombes) { dit(E, 'boum', { i }); for (const j of autour(i)) if (E.b[j] && E.b[j].t !== 'R') tue(E, j, 'boum'); }
  for (const [i, n, c] of neufs) pose(E, i, { k: 'inf', n, c });
  const ef = E.duo || E.defi ? '' : chef(E).effet, dire = () => { dit(E, 'roi', { ef }); if (chef(E).don) gagne(E, 1, chef(E).don); }; // sa magie lui rapporte aussi de l'énergie
  if (ef === 'malade' && E.n % rythme(chef(E)) === 0) { const l = cases(i => (i >> 3) > 1 && (i >> 3) < 5 && !E.sol[i]); if (l.length) { dire(); pose(E, pris(E, chef(E).vise ? viseRot(E) : l), { k: 'inf', n: chef(E).force || 4, c: 1 }); } }
  if (ef === 'givre' && E.n % 3 === 0) { const l = mienne(E, 0, p => !p.gel); const i = !l.length ? -1 : chef(E).vise ? viseGel(E) : pris(E, l); if (i >= 0) { dire(); majP(E, i, { gel: 1 }); } }
  if (ef && chef(E).tous) { if (E.n % chef(E).tous === 0) manege(E, ef, dire); return; }
  if (ef === 'fou' && E.n % 3 === 0) { dire(); seisme(E, 2 + Math.floor(hasard(E) * 4)); }
}

// --- Adversaire : recherche classique (alpha-bêta), puis comparaison de chaque carte avec « ne rien jouer »
const leger = E => ({ b: E.b.slice(), sol: E.sol, tour: E.tour, coups: E.coups, second: E.second, ep: E.ep, rou: E.rou, las: E.las, fin: E.fin, duo: E.duo, leger: 1 });
function suite(E, m) { const F = leger(E); jouerCoup(F, m); if (F.coups <= 0) { F.tour = 1 - F.tour; F.coups = 1; F.second = false; F.rou = 0; F.las = null; } return F; }
let RAGE = 0; // envie d'attaquer du roi qui réfléchit : ses pièces valent plus près du roi d'en face, ses pions plus en avant
function evalue(E, c) {
  if (E.fin != null) return E.fin === 2 ? 0 : E.fin === c ? 1000 : -1000; let s = 0, m = 0; const R = [0, 0]; let bombes = null;
  for (let i = 0; i < 64; i++) {
    const p = E.b[i], so = E.sol[i]; if (so && so.k === 'bombe') (bombes || (bombes = [])).push(i); if (!p) continue; const x = i & 7, y = i >> 3, av = p.c ? 7 - y : y, ctr = 3.5 - Math.max(Math.abs(x - 3.5), Math.abs(y - 3.5)); let v = VAL[p.t] * (p.ref ? .3 : 1); if (p.t === 'R') R[p.c] = i; m += p.c === c ? v : -v;
    if (p.t === 'P') v += av * av * .022 + ctr * .05 + (p.cour ? .8 : 0); else if (p.t === 'R') v += av > 0 ? -.25 * av : (x > 5 || x < 3 ? .35 : 0); else v += ctr * (p.t === 'D' ? .02 : .1) + (av ? .12 : 0);
    if (p.bou) v += .25 + v * .07; if (p.pie) v += .4; if (p.epou) v += .4; if (p.cav) v += 1.1; if (p.gel) v -= VAL[p.t] * .14 * p.gel;
    if (E.sol[i] && E.sol[i].k === 'inf' && p.t !== 'R') v -= VAL[p.t] * (p.gel || p.inf ? .6 : .12);
    s += p.c === c ? v : -v;
  }
  if (bombes) for (const i of bombes) for (const j of autour(i)) { const p = E.b[j]; if (p && p.t !== 'R') s += (p.c === c ? -.4 : .4) * VAL[p.t]; }
  if (RAGE) { const r = R[0], x = r & 7, y = r >> 3; let t = 0; for (let i = 0; i < 64; i++) { const p = E.b[i]; if (!p || !p.c || p.t === 'R') continue; t += p.t === 'P' ? (7 - (i >> 3)) * .25 : 7 - Math.max(Math.abs((i & 7) - x), Math.abs((i >> 3) - y)); } s += (c ? RAGE : -RAGE) * t; }
  if (Math.abs(m) > 4) { // celui qui domine accule le roi d'en face au bord et approche le sien, sinon les fins de partie traînent
    const g = m > 0 ? c : 1 - c, r = R[1 - g], x = r & 7, y = r >> 3, o = R[g], b = (Math.max(3 - x, x - 4) + Math.max(3 - y, y - 4)) * .22 + (14 - Math.abs(x - (o & 7)) - Math.abs(y - (o >> 3))) * .1; s += g === c ? b : -b;
  }
  return s;
}
const poids = (E, m) => { const q = E.b[m.d]; return q ? (q.t === 'R' ? 100 : VAL[q.t] * 10 - VAL[E.b[m.a].t]) : m.k === 'rouleau' ? 1 : 0; };
const nulle = (E, c) => E.b.some(p => p && p.c === c && p.gel) ? evalue(E, c) : 0; // retenu par la glace : il passe son tour
function cherche(E, prof, al, be) {
  const c = E.tour; if (E.fin != null) return evalue(E, c) * (1 + prof * .01);
  let l = coups(E), best = -9999; const calme = prof < 0 || (!prof && !echec(E, c)); // un échec se regarde un coup plus loin
  if (l.some(m => E.b[m.d] && E.b[m.d].t === 'R')) return 1000 * (1 + prof * .01); // avant toute coupure, sinon l'adversaire ignore les échecs
  if (calme) { best = evalue(E, c); if (best >= be || prof < -4) return best; if (best > al) al = best; l = l.filter(m => E.b[m.d]); }
  else if (!l.length) return echec(E, c) ? evalue(E, c) : nulle(E, c);
  for (const m of l) m.w = poids(E, m); l.sort((x, y) => y.w - x.w);
  for (const m of l) { const F = suite(E, m), v = F.tour === c && F.fin == null ? cherche(F, prof - 1, al, be) : -cherche(F, prof - 1, -be, -al); if (v > best) best = v; if (v > al) al = v; if (al >= be) break; }
  return best < -900 && !calme && !echec(E, c) ? nulle(E, c) : best; // bloqué sans échec : pat
}
// Deux coups d'affilée de l'adversaire de `c` (carte Élan) peuvent-ils mater ? F : position après le coup de c
function fragile(F, c) {
  const G = Object.assign({}, F, { tour: 1 - c, coups: 2 });
  for (const m of coups(G)) { const A = Object.assign({}, G, { b: G.b.slice() }); jouerCoup(A, m); if (A.fin != null) continue; A.coups = 1;
    for (const n of coups(A)) { const B = Object.assign({}, A, { b: A.b.slice() }); jouerCoup(B, n); if (B.fin != null) continue; if (!echec(B, c)) continue; B.tour = c; B.coups = 1; if (!echec(B, 1 - c) && !unPermis(B, c)) return true; } } return false;
}
// --- Le défi du jour : `E.defi`, mat en deux tours. Trois cartes en main, pas de pioche, l'adversaire n'a pas de cartes : rien n'est laissé au hasard, tout se vérifie
const copie = E => ({ ...E, b: E.b.slice(), sol: E.sol.slice(), j: E.j.map(J => ({ ...J, main: J.main.slice(), defausse: J.defausse.slice(), morts: J.morts.slice() })), memo: null, evts: [] });
const joueT = (E, m) => { const F = copie(E); if (m) jouerCoup(F, m); else F.coups = 0; if (F.coups <= 0 && F.fin == null) finTour(F); F.evts = []; return F; };
const trace = E => E.b.map((p, i) => { const s = E.sol[i]; return (p ? p.t + p.c + (p.gel || '') + (p.cav ? 'v' : '') + (p.cour ? 'k' : '') + (p.pie ? 'x' : '') + (p.epou ? 'e' : '') + (p.bou ? 'b' : '') + (p.ref || '') : '') + (s ? s.k + s.n : ''); }).join() + E.j[0].main.slice().sort() + E.j[0].energie + '/' + E.coups + E.rou + E.ep + E.tour;
// Toutes les façons de jouer des cartes avant de bouger : f(état, suite des cartes). S'arrête dès que f rend vrai
function avecCartes(E, f, vus = new Set(), dit = []) {
  const t = trace(E); if (vus.has(t)) return false; vus.add(t); if (f(E, dit)) return true;
  return [...new Set(E.j[0].main)].some(k => jouable(E, 0, k) && toutesCibles(E, 0, k).some(x => { const F = copie(E); return jouerCarte(F, F.j[0].main.indexOf(k), x) && avecCartes(F, f, vus, [...dit, [k, ...x]]); }));
}
const estMat = F => F.tour === 1 && F.fin == null && echec(F, 1) && !unPermis(F, 1);
function coupMat(E) { // un coup, ou deux avec Élan, qui mate tout de suite
  const B = E.b, roi = roiEn(E, 1);
  for (const m of coups(E)) { if (m.d === roi) continue;
    if (E.coups === 1 && (!m.k || m.k === 'double')) { const p = B[m.a], q = B[m.d]; if (q && q.bou) continue; B[m.a] = null; B[m.d] = p.t === 'P' && m.d > 55 ? { ...p, t: 'D', cav: 0, cour: 0 } : p; const r = attaque(E, roi, 0).length; B[m.a] = p; B[m.d] = q; if (!r) continue; } // tri rapide, sans copie : ce coup donne-t-il échec ?
    const F = { ...E, b: E.b.slice(), sol: E.sol.slice(), leger: 1 }; jouerCoup(F, m);
    if (F.coups > 0) { if (F.fin == null) { const G = copie(E); jouerCoup(G, m); G.evts = []; const r = coupMat(G); if (r) return [m, ...r]; } continue; }
    if (F.fin != null || !echec(F, 1) || echec(F, 0)) continue; if (m.k === 'roque' && !permis(E, m)) continue; if (estMat(joueT(E, m))) return [m]; }
  return null;
}
function matEnUn(E) { let r = null; avecCartes(E, (F, d) => { const m = coupMat(F); if (m) r = [d, m]; return !!m; }); return r; } // rend [cartes, coups] ou null
const repliques = F => { const l = legaux(F); return l.length ? l : [null]; };
function pareDefi(E) { // la meilleure défense : un coup après lequel il n'y a plus de mat ; sinon celui qui le cache le mieux
  const l = legaux(E).map(m => { const F = joueT(E, m); return { m, F, s: evalue(leger(F), 1) }; }).sort((x, y) => y.s - x.s), r = l.find(x => !matEnUn(x.F)) || l[0]; return r ? { coup: { a: r.m.a, d: r.m.d, k: r.m.k } } : {};
}
const ia = (E, niv = E.niv || chef(E)) => { if (E.defi) return pareDefi(E); RAGE = E.tour ? niv.rage || 0 : 0; try { return reflechit(E, niv); } finally { RAGE = 0; } };
function reflechit(E, niv) { // rend { carte, cibles } ou { coup } ou {} s'il n'y a rien à faire
  const c = E.tour, J = E.j[c], essais = [], l = legaux(E), coince = !l.length && echec(E, c), prof = niv.prof, soi = c && E.double, envieM = k => soi ? memoire(E, c, k) - epargne(E, c, k) : 0;
  if (E.coups === 1 && !E.rou) {
    const base = cherche(leger(E), 2, -9999, 9999), vus = new Set(); let haut = 0;
    J.main.forEach((k, i) => {
      if (vus.has(k) || !jouable(E, c, k) || (!coince && retientGlace(E, k))) return; vus.add(k); const prixC = prix(E, c, k);
      if (CARTES[k].hasard) { const v = CARTES[k].vaut(J, E.j[1 - c]); if (coince ? CARTES[k].donne : v > 0) essais.push({ g: Math.max(v, .05 + prixC * .3) - prixC * .3, carte: i, cibles: [] }); return; }
      const t = toutesCibles(E, c, k).map(cibles => { const F = essaie(E, c, k, cibles); return { F, cibles, s: evalue(F, c) + Math.random() * .05 }; }).filter(({ F }) => !coince || !echec(F, c) || unPermis(F, c)).sort((x, y) => y.s - x.s).slice(0, 7);
      const envie = CARTES[k].attrait ? CARTES[k].attrait(J) : 0; if (envie < -1) return;
      const cout = base + .3 * prixC + .15 - envie; for (const { F, cibles } of t) if (l.length ? unPermis(F, c) : !echec(F, c) || unPermis(F, c)) { // jamais une carte qui l'enferme : il s'en servait pour voler un pat quand il perdait
        const g = cherche(F, 2, cout + (soi ? -.9 : Math.max(0, haut)), 9999) - cout; haut = Math.max(haut, g); essais.push({ g, carte: i, cibles }); } // sous `haut`, la valeur exacte ne sert à rien
    });
    if (soi) for (const e of essais) if (e.g > -.9) e.g += envieM(J.main[e.carte]); // jamais une carte qui lui coûterait une pièce
    essais.sort((x, y) => y.g - x.g); if (essais.length && essais[0].g > 0) return { carte: essais[0].carte, cibles: essais[0].cibles }; if (peutJeter(E) && (coince || (E.double && J.main.length > 2 && !J.main.some(k => jouable(E, c, k)) && E.n > 3))) return { jette: 1 };
  }
  if (E.coups === 1 && peutTrier(E)) { const morte = k => CARTES[k].jouable ? !CARTES[k].jouable(E, c) : CARTES[k].n > 0 && !CARTES[k].cibles(E, c, []).length, i = J.main.map((k, i) => morte(k) ? i : -1).filter(i => i >= 0); if (i.length > 1) return { trie: i.slice(0, 2) }; } // deux cartes injouables contre une neuve
  const flou = Math.random() < (niv.bourde || 0) ? 4 : niv.flou; // bourde : chance, à chaque coup, de jouer sans bien regarder
  const notes = []; let best = null, al = -9999; for (const m of l) m.w = poids(E, m); l.sort((x, y) => y.w - x.w);
  for (const m of l) { const F = suite(E, m), meme = F.tour === c && F.fin == null, borne = al - flou - .01, v = (meme ? cherche(F, prof - 1, borne, 9999) : -cherche(F, prof - 1, -9999, -borne)) + Math.random() * (flou + .01); if (v > al) { al = v; best = m; } if (niv.prudent) notes.push([v, m]); }
  const ef = c && !E.duo && niv.vise ? niv.effet : ''; // sa magie tombe juste après ce coup : il choisit parmi ses meilleurs coups celui qu'elle sert le mieux
  if ((ef === 'givre' || ef === 'malade') && notes.length > 1 && E.coups === 1 && (E.n + 1) % rythme(niv) === 0) { notes.sort((x, y) => y[0] - x[0]); const s = notes[0][0]; let haut = -9999; for (const q of notes.slice(0, 8)) { if (q[0] < s - 2.5) break; const F = suite(E, q[1]); if (F.fin != null || F.tour) continue;
    if (ef === 'givre') { const i = viseGel(F); if (i >= 0) F.b[i] = { ...F.b[i], gel: 1 }; } else { const l = viseRot(F); if (l.length) { F.sol = E.sol.slice(); F.sol[l[0]] = { k: 'inf', n: niv.force || 4, c: 1 }; } } q[0] = -cherche(F, prof - 1, -9999, 9999); if (q[0] > haut) { haut = q[0]; best = q[1]; } } }
  if (niv.prudent && notes.length > 1 && E.coups === 1 && E.j[1 - c].energie >= 2) { notes.sort((x, y) => y[0] - x[0]); const s = notes[0][0]; for (const [v, m] of notes.slice(0, 7)) { if (v < s - 1.5) break; if (!fragile(suite(E, m), c)) { best = m; break; } } } // se méfie d'Élan : 2 énergies plus celle du prochain tour
  let p; if (best && E.b[best.a].t === 'P' && (best.d >> 3) === (c ? 0 : 7)) { let haut = -9999; for (const q of ['D', 'C', 'T', 'F']) { const F = suite(E, { ...best, p: q }), v = F.tour === c ? evalue(F, c) : -cherche(F, 1, -9999, 9999); if (v > haut + .5) { haut = v; p = q; } } } // presque toujours une dame, sauf si elle fait pat ou si un cavalier mate
  return best ? { coup: { a: best.a, d: best.d, k: best.k, ...(p && p !== 'D' ? { p } : {}) } } : {};
}

return { ARMES, DUREE_D, DOUBLE, retiens, copie, joueT, trace, avecCartes, estMat, coupMat, matEnUn, repliques, HEROS, POUVOIRS, MALEDICTIONS, peutJeter, jette, peutTrier, trie, deuxRois, MELANGES, VAL, NOMS, CARTES, RELIQUES, DEPART, maxi, ROIS, GARDES, DUREE, chef, ENERGIE_MAX, MAIN_MAX, nouveau, coups, coupsDe, jouerCoup, jouerCarte, jouable, prix, finTour, ia, menaces, echec, legaux, legauxDe, issue, mat, pat, bloque, evalue };
})();
if (typeof module !== 'undefined') module.exports = Core;
else if (typeof document === 'undefined' && typeof self !== 'undefined') self.onmessage = e => self.postMessage(Core.ia(e.data));
