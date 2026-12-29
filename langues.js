// Langues. Le français écrit dans le code est la référence ; `langues/xx.json` donne { phrase française: traduction }, fait par outils/langues.js.
// `tr('Tour {n}', { n })` traduit et remplit. « a|b » : au singulier, au pluriel. Chargé aussi par graveur.js, qui dessine les cartes.
const Langue = (() => {
// titre, texte : polices prises quand Grenze et Alegreya Sans n'ont pas le caractère. `css` : à charger ; `peu` : seulement les caractères utiles (polices énormes). `serre` : mots sans espaces
const LISTE = {
  fr: { nom: 'Français' }, en: { nom: 'English' }, es: { nom: 'Español' }, pt: { nom: 'Português' }, de: { nom: 'Deutsch' },
  ru: { nom: 'Русский', titre: 'Alegreya', css: 'Alegreya:wght@800' },
  zh: { nom: '简体中文', html: 'zh-Hans', titre: '"Noto Serif SC"', texte: '"PingFang SC","Microsoft YaHei","Noto Sans CJK SC"', css: 'Noto+Serif+SC:wght@900', peu: 1, serre: 1 },
  ja: { nom: '日本語', titre: '"Shippori Mincho"', texte: '"Hiragino Sans","Yu Gothic UI",Meiryo,"Noto Sans CJK JP"', css: 'Shippori+Mincho:wght@800', peu: 1, serre: 1 },
  hi: { nom: 'हिन्दी', titre: 'Martel', texte: 'Mukta', css: 'Martel:wght@800&family=Mukta:wght@500;700;800' },
  ar: { nom: 'العربية', titre: '"El Messiri"', texte: 'Almarai', css: 'El+Messiri:wght@700&family=Almarai:wght@700;800', dir: 'rtl' } };
const page = typeof window !== 'undefined', V = 14; let code = 'fr', mots = {}, essai = 0; const L = () => LISTE[code];
const tr = (s, o = {}) => { let t = mots[s] ?? s; if (t.includes('|')) { const [un, des] = t.split('|'); t = (code === 'fr' || code === 'pt' ? o.n < 2 : o.n === 1) ? un : des; } return t.replace(/{(\w+)}/g, (_, k) => o[k]); };
const suit = objets => { for (const o of Object.values(objets)) for (const p of ['nom', 'texte', 'regle']) if (o[p]) { const s = o[p]; Object.defineProperty(o, p, { get: () => tr(s), enumerable: true }); } }; // cartes, reliques, rois : leurs textes suivent la langue
suit(Core.CARTES); suit(Core.RELIQUES); suit(Core.ROIS); suit(Core.GARDES); suit([Core.DOUBLE]);
const pile = (a, b, c) => [a, b, c].filter(Boolean).join(',');
const signes = () => [...new Set('Aéœ’0' + Object.values(mots).join(''))].sort().join('');
const css = () => L().css ? 'https://fonts.googleapis.com/css2?family=' + L().css + '&display=swap' + (L().peu ? '&text=' + encodeURIComponent(signes().replace(/[\x00-\x7f]/g, '')) : '') : '';
const polices = () => [`800 40px ${pile('Grenze', L().titre)}`, `700 40px ${pile('"Alegreya Sans"', L().texte)}`];

// Textes fixes de la page : relevés une fois en français, puis réécrits à chaque changement
const fixes = []; if (page) { const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT); while (w.nextNode()) { const n = w.currentNode, s = n.nodeValue; if (s.trim() && !/^(SCRIPT|STYLE)$/.test(n.parentNode.tagName) && !n.parentNode.closest('[translate=no]')) fixes.push(() => { n.nodeValue = s.replace(s.trim(), () => tr(s.trim())); }); }
  for (const a of ['aria-label', 'placeholder']) for (const e of document.querySelectorAll(`[${a}]`)) { const s = e.getAttribute(a); fixes.push(() => e.setAttribute(a, tr(s))); } }
function habille() { const h = document.documentElement; h.lang = L().html || code; h.style.setProperty('--titre', pile('Grenze', L().titre, 'Georgia,serif')); h.style.setProperty('--texte', pile('"Alegreya Sans"', L().texte, '"Segoe UI",sans-serif')); for (const f of fixes) f(); }
// Rend vrai si la langue est en place. Sans réseau, on garde celle d'avant
async function choisit(c) {
  if (!LISTE[c]) return false; const moi = ++essai; let m = {}; if (c !== 'fr') try { const r = await fetch(`langues/${c}.json?v=${V}`); if (!r.ok) throw 0; m = await r.json(); } catch { return false; } if (moi !== essai) return false;
  code = c; mots = m; if (!page) return true; habille();
  const u = css(); if (u && ![...document.querySelectorAll('link')].some(l => l.href === u)) await Promise.race([new Promise(ok => { const l = document.createElement('link'); l.rel = 'stylesheet'; l.onload = l.onerror = ok; l.href = u; document.head.append(l); }), new Promise(ok => setTimeout(ok, 3000))]);
  await Promise.race([Promise.all(polices().map(f => document.fonts.load(f, signes()))).catch(() => {}), new Promise(ok => setTimeout(ok, 4000))]); return true;
}
const voulue = () => { let c = null; try { c = JSON.parse(localStorage.getItem('gambit-reglages')).langue; } catch {} return LISTE[c] ? c : (navigator.languages || [navigator.language]).map(l => String(l).slice(0, 2).toLowerCase()).find(l => LISTE[l]) || 'en'; };
// Un texte en morceaux qu'on ne coupe pas. Chinois et japonais : par mot, la ponctuation et les particules restent collées au mot d'avant
const colle = (p, m) => /^[ー、。，．！？：；・…」）》”\s]+$/.test(m) || /\d$/.test(p) || (/[ァ-ヶー]$/.test(p) && /^[ァ-ヶー]/.test(m)) || (/^[ぁ-ん]{1,4}$/.test(m) && !/[、。…]$/.test(p) && p.length < 7);
const coupe = t => { if (!L().serre) return t.split(' '); const l = []; let av = ''; const s = typeof Intl !== 'undefined' && Intl.Segmenter ? [...new Intl.Segmenter(code, { granularity: 'word' }).segment(t)].map(x => x.segment) : [...t]; for (const m of s) if (/^[「（《“]+$/.test(m)) av += m; else if (l.length && !av && colle(l[l.length - 1], m)) l[l.length - 1] += m; else { l.push(av + m); av = ''; } return l; };
const api = { LISTE, tr, suit, choisit, polices, css, signes, coupe, get code() { return code; }, get serre() { return !!L().serre; }, get haut() { return !!L().texte; }, get dir() { return L().dir || 'ltr'; }, get titre() { return pile('Grenze', L().titre, 'Georgia,serif'); }, get texte() { return pile('"Alegreya Sans"', L().texte, '"Segoe UI",sans-serif'); }, prete: null };
if (page) api.prete = choisit(voulue()).finally(() => document.documentElement.classList.remove('muette')); // `muette` : cache le premier texte tant que la langue n'est pas connue
return api;
})(), tr = Langue.tr;
