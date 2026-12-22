'use strict';
// Gorunen yazi katmanlarinin murekkep kutularini karsilastirir: birbirine binen ya da artboard'dan tasan yazilar.
// Kullanim: node tasarim/cakisma.js <dosya.psd> [...]
const fs = require('node:fs');
const { readPsd, initializeCanvas } = require('ag-psd');
const { createCanvas, ImageData } = require('@napi-rs/canvas');
initializeCanvas(createCanvas, (w, h) => new ImageData(w, h));
function murekkep(x) {
  const { width: w, height: h } = x.canvas, d = x.canvas.getContext('2d').getImageData(0, 0, w, h).data;
  let a = w, b = h, c = -1, e = -1;
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) if (d[(j * w + i) * 4 + 3] > 60) { a = Math.min(a, i); c = Math.max(c, i); b = Math.min(b, j); e = Math.max(e, j); }
  return c < 0 ? null : [x.left + a, x.top + b, x.left + c, x.top + e];
}
for (const f of process.argv.slice(2)) {
  const p = readPsd(fs.readFileSync(f), { skipCompositeImageData: true, skipThumbnail: true }), l = [];
  const gez = (ks, yol, rect) => ks.forEach((x) => {
    if (x.hidden) return;
    const r = x.artboard?.rect ?? rect;
    if (x.children) gez(x.children, [...yol, x.name], r);
    else if (x.text && x.canvas) { const k = murekkep(x); if (k) l.push({ yol: [...yol, x.name].join('/'), t: x.text.text.slice(0, 24).replace(/\n/g, ' '), k, r }); }
  });
  gez(p.children, [], { left: 0, top: 0, right: p.width, bottom: p.height });
  let n = 0; const de = (m) => { n++; console.log('  ' + m); };
  l.forEach((a, i) => {
    if (a.k[0] < a.r.left + 4 || a.k[2] > a.r.right - 4) de(`tasma ${a.yol} "${a.t}"`);
    for (const b of l.slice(i + 1)) if (a.r === b.r && Math.min(a.k[2], b.k[2]) - Math.max(a.k[0], b.k[0]) > -3 && Math.min(a.k[3], b.k[3]) - Math.max(a.k[1], b.k[1]) > 0) de(`${a.yol} "${a.t}"  x  ${b.yol.split('/').pop()} "${b.t}"`);
  });
  console.log(`${f.split('/').pop()}: ${l.length} yazi, ${n} cakisma`);
}
