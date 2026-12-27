// Aide en arrière-plan (Worker) : dessine et compresse les images des cartes sans ralentir le jeu. Même code que la page : core.js, langues.js, illustrations.js, cartes.js.
self.document = { createElement: () => new OffscreenCanvas(1, 1) }; // avant core.js, qui sinon se croirait l'aide de l'adversaire
importScripts('core.js', 'langues.js', 'illustrations.js', 'cartes.js');
// Un Worker ne voit pas les polices de la page : on relit les feuilles de style et on les charge ici
const vues = new Set(), polices = async css => {
  for (const u of [css, Langue.css()]) if (u && !vues.has(u)) { vues.add(u);
    const t = await (await fetch(u)).text(), lit = (b, p) => ((b.match(new RegExp(p + ':\\s*([^;]+);')) || [])[1] || '').trim();
    for (const [, b] of t.matchAll(/@font-face\s*{([^}]+)}/g)) self.fonts.add(new FontFace(lit(b, 'font-family').replace(/['"]/g, ''), lit(b, 'src'), { weight: lit(b, 'font-weight'), unicodeRange: lit(b, 'unicode-range') || 'U+0-10FFFF' })); }
  await Promise.all(Langue.polices().map(f => self.fonts.load(f, Langue.signes())));
};
let pretes = null, langue = '';
const apprend = async (l, css) => { if (!await Langue.choisit(l)) throw 0; await polices(css); };
self.onmessage = async ({ data: { n, c, css, l } }) => {
  if (l !== langue) { langue = l; pretes = apprend(l, css); }
  try { await pretes; postMessage({ n, b: await Cartes.peint(c).convertToBlob() }); } catch { postMessage({ n, b: null }); } // sans image, la page la dessine elle-même
};
