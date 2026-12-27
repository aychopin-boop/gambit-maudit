'use strict';
// Partie à deux par internet, sans serveur de jeu : les navigateurs se parlent directement (WebRTC, par PeerJS).
// Chacun fait tourner la même partie ; on n'échange que les paquets, le tirage de départ et les coups joués.
const Salon = (() => {
const SRC = 'https://cdn.jsdelivr.net/npm/peerjs@1.5.5/dist/peerjs.min.js', SOMME = 'sha384-x0YgkOr/3UOZP2CRDxGW9e0Q+2Qjyr3uJrm4xU32Y7ZCNAo7Cc7bjhrZMi/dwczu', PREFIXE = 'gambit-maudit-1-', LETTRES = 'ABCDEFGHJKLMNPQRSTUVWXYZ', MUET = 30000;
const ERREURS = { 'peer-unavailable': 'Aucune partie avec ce code.', 'browser-incompatible': 'Ce navigateur ne permet pas le jeu en ligne.' }, PANNE = 'Le service de mise en relation ne répond pas.';
let charge = null, pair = null, lien = null, actions = [], attente = null, vu = 0, bat = 0, sur = {}, essai = 0;
const code = c => String(c || '').toUpperCase().replace(/[^A-Z]/g, '').slice(0, 5);
const peerjs = () => window.Peer ? Promise.resolve() : charge = charge || new Promise((ok, non) => { const s = document.createElement('script'); s.src = SRC; s.integrity = SOMME; s.crossOrigin = 'anonymous'; s.onload = ok; s.onerror = () => { charge = null; s.remove(); non(Error(tr('Pas de connexion à internet.'))); }; document.head.append(s); });
// Le service public reste parfois muet : on retente, trois fois 6 s
const ouvre = async id => { for (let k = 0; ; k++) try { return await frappe(id); } catch (e) { if (e.type !== 'muet' || k > 1) throw e; } };
const frappe = id => new Promise((ok, non) => { const p = id ? new Peer(id) : new Peer(), m = setTimeout(() => { p.destroy(); non(Object.assign(Error(tr(PANNE)), { type: 'muet' })); }, 6000); const rate = e => { clearTimeout(m); p.destroy(); non(Object.assign(Error(tr(ERREURS[e.type] || PANNE)), { type: e.type })); }; p.once('error', rate); p.once('open', () => { clearTimeout(m); p.off('error', rate); /* sinon une panne du service, plus tard, couperait la partie en cours */ ok(p); }); });
function ferme() { essai++; clearInterval(bat); const l = lien, p = pair, a = attente; lien = pair = attente = null; actions = []; if (l) { try { l.send({ t: 'adieu' }); } catch {} } if (p) setTimeout(() => p.destroy(), 300); if (a) a(null); }
function perdu(raison) { if (!lien && !pair) return; const f = sur.perdu; ferme(); if (f) f(raison); }
function branche(c, role) {
  lien = c; vu = Date.now(); clearInterval(bat); bat = setInterval(() => { if (lien) { try { lien.send({ t: 'b' }); } catch {} } if (Date.now() - vu > MUET) perdu(tr('La connexion est coupée.')); }, 4000);
  c.on('data', m => { if (c !== lien || !m || typeof m !== 'object') return; vu = Date.now(); if (m.t === 'b') return; if (m.t === 'adieu') return perdu(tr('Ton adversaire a quitté la partie.')); if (m.t === 'a') { if (attente) { const f = attente; attente = null; f(m); } else if (actions.length < 50) actions.push(m); } else sur.message(m); });
  c.on('close', () => { if (c === lien) perdu(tr('Ton adversaire a quitté la partie.')); }); c.on('error', () => { if (c === lien) perdu(tr('La connexion est coupée.')); }); sur.relie(role);
}
return { code, ferme, get relie() { return !!lien; }, envoie(m) { if (lien) { try { lien.send(m); } catch { perdu(tr('La connexion est coupée.')); } } }, vide() { actions = []; attente = null; },
  recoit: () => actions.length ? Promise.resolve(actions.shift()) : new Promise(ok => { attente = ok; }),
  // Partie rapide : trois tables portent un nom connu de tous. On s'assoit à la première libre ; si elle est prise, quelqu'un y attend : on frappe. (Frapper d'abord serait lent : le service met jusqu'à 5 s à dire qu'une table est vide)
  // L'hôte confirme par « place » : sans elle, il a déjà trouvé son adversaire. Rend 'hote', 'invite' ou null (personne à temps)
  async file(o, secondes, version) { ferme(); sur = o; const moi = essai, fin = Date.now() + secondes * 1000; await peerjs(); if (moi !== essai) return null; let n = 0, invite = null;
    const quitte = p => { if (p) p.destroy(); return null; };
    while (Date.now() < fin && n < 3) { const nom = PREFIXE + 'file' + version + '-' + n; let h = null;
      try { h = await ouvre(nom); } catch (e) { if (e.type !== 'unavailable-id') throw e; }
      if (moi !== essai) return quitte(h) || quitte(invite);
      if (h) { if (invite) invite.destroy(); pair = h;
        return new Promise(ok => { const m = setTimeout(() => { if (moi === essai && !lien) ferme(); ok(null); }, Math.max(4000, fin - Date.now())); h.on('connection', c => c.on('open', () => { if (lien || moi !== essai) return c.close(); clearTimeout(m); c.send({ t: 'place' }); branche(c, 'hote'); setTimeout(() => { if (pair === h) h.disconnect(); }, 1500); /* rend la table, la liaison reste */ ok('hote'); })); }); }
      invite = invite || await ouvre(); if (moi !== essai) return quitte(invite); pair = invite;
      const r = await new Promise(ok => { const c = invite.connect(nom, { reliable: true }), m = setTimeout(() => dit('muette'), 5000), dit = x => { clearTimeout(m); invite.off('error', vide); ok(x); }, vide = () => dit('vide'); invite.on('error', vide); if (!c) return dit('vide'); c.on('close', () => dit('prise')); c.once('data', d => dit(d && d.t === 'place' ? c : 'prise')); });
      if (moi !== essai) return quitte(invite); if (typeof r === 'object') { branche(r, 'invite'); return 'invite'; }
      if (r === 'vide') await new Promise(ok => setTimeout(ok, 200 + Math.random() * 400)); else n++;
    } if (moi === essai) ferme(); return null; },
  async creer(o) { ferme(); sur = o; const moi = essai; await peerjs(); let p, k; for (let n = 0; !p; n++) { k = Array.from({ length: 5 }, () => LETTRES[Math.floor(Math.random() * LETTRES.length)]).join(''); try { p = await ouvre(PREFIXE + k); } catch (e) { if (e.type !== 'unavailable-id' || n > 3) throw e; } }
    if (moi !== essai) { p.destroy(); return null; } pair = p; p.on('connection', c => { if (lien) return c.on('open', () => { c.send({ t: 'adieu' }); setTimeout(() => c.close(), 300); }); c.on('open', () => { if (lien) c.close(); else branche(c); }); }); p.on('disconnected', () => { if (!p.destroyed && p === pair) p.reconnect(); }); return k; },
  async rejoindre(k, o) { ferme(); sur = o; const moi = essai; await peerjs(); const p = await ouvre(); if (moi !== essai) return p.destroy(); pair = p; await new Promise((ok, non) => { const c = p.connect(PREFIXE + code(k), { reliable: true }), m = setTimeout(() => { ferme(); non(Error(tr('Pas de réponse : vérifie le code, ou essaie un autre réseau.'))); }, 20000); p.once('error', e => { clearTimeout(m); if (p === pair && !lien) ferme(); non(Error(tr(ERREURS[e.type] || PANNE))); }); c.on('open', () => { clearTimeout(m); if (moi !== essai) return p.destroy(); branche(c); ok(); }); }); } };
})();
