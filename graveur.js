// Aide en arrière-plan (Worker) : dessine et compresse les images des cartes sans ralentir le jeu. Même code que la page : core.js, illustrations.js, cartes.js.
self.document = { createElement: () => new OffscreenCanvas(1, 1) }; // avant core.js, qui sinon se croirait l'aide de l'adversaire
importScripts('core.js', 'illustrations.js', 'cartes.js');
// Un Worker ne voit pas les polices de la page : on relit la feuille de style et on les charge ici
const polices = async css => {
  const t = await (await fetch(css)).text(), lit = (b, p) => ((b.match(new RegExp(p + ':\\s*([^;]+);')) || [])[1] || '').trim();
  for (const [, b] of t.matchAll(/@font-face\s*{([^}]+)}/g)) self.fonts.add(new FontFace(lit(b, 'font-family').replace(/['"]/g, ''), lit(b, 'src'), { weight: lit(b, 'font-weight'), unicodeRange: lit(b, 'unicode-range') || 'U+0-10FFFF' }));
  await Promise.all(['800 40px Grenze', '700 40px "Alegreya Sans"'].map(f => self.fonts.load(f, 'Aéœ’')));
};
let pretes = null;
self.onmessage = async ({ data: { n, c, css } }) => {
  try { await (pretes = pretes || polices(css)); postMessage({ n, b: await Cartes.peint(c).convertToBlob() }); } catch { postMessage({ n, b: null }); } // sans image, la page la dessine elle-même
};
