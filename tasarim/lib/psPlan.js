'use strict';

// Cizilen belgeyi, tasarim/ps/kur.jsx'in Photoshop'ta yerel katmanlarla kuracagi plana cevirir.
// Cikti: <klasor>/plan.json ve piksel katmanlari icin <klasor>/p<n>.png

const fs = require('node:fs');
const path = require('node:path');
const { createHash } = require('node:crypto');
const { createCanvas } = require('@napi-rs/canvas');

// '#rgb', '#rrggbb', 'rgb()', 'rgba()' -> [r, g, b, alfa]
function renk(css) {
  if (css == null) return null;
  const hex = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(css.trim());
  if (hex) {
    const h = hex[1].length === 3 ? [...hex[1]].map((c) => c + c).join('') : hex[1];
    return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16)).concat(1);
  }
  const m = /^rgba?\(([^)]+)\)$/.exec(css.trim());
  if (!m) throw new Error(`Renk okunamadi: "${css}"`);
  const [r, g, b, a = 1] = m[1].split(',').map(Number);
  return [r, g, b, a];
}

const ustune = (ust, alt) => [0, 1, 2].map((i) => Math.round(ust[i] * ust[3] + alt[i] * (1 - ust[3]))).concat(1);

class Plan {
  constructor(klasor) {
    this.klasor = klasor;
    this.pngler = new Map();
    this.bilesenler = new Map();
    fs.rmSync(klasor, { recursive: true, force: true });
    fs.mkdirSync(klasor, { recursive: true });
  }

  // Saydam kenarlar kirpilir: Photoshop yerlestirilen gorselin yerini dolu piksellerden olcer
  piksel(layer, dx) {
    const { canvas } = layer;
    const { width: w, height: h } = canvas;
    const d = canvas.getContext('2d').getImageData(0, 0, w, h).data;
    let [x0, y0, x1, y1] = [w, h, -1, -1];
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        if (d[(y * w + x) * 4 + 3]) {
          x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y);
        }
      }
    }
    if (x1 < 0) return null;
    const kirpik = createCanvas(x1 - x0 + 1, y1 - y0 + 1);
    kirpik.getContext('2d').drawImage(canvas, -x0, -y0);
    const veri = kirpik.toBuffer('image/png');
    const ozet = createHash('sha256').update(veri).digest('hex');
    if (!this.pngler.has(ozet)) {
      const ad = `p${this.pngler.size + 1}.png`;
      fs.writeFileSync(path.join(this.klasor, ad), veri);
      this.pngler.set(ozet, ad);
    }
    return { t: 'p', png: this.pngler.get(ozet), x: layer.left + x0 + dx, y: layer.top + y0 };
  }

  oge(layer, dx, bilesenler) {
    const c = layer.cizim;
    let opaklik = layer.opacity ?? 1;
    if (c?.tip === 'yazi') {
      const [r, g, b, a] = renk(c.color);
      return {
        t: 'y', m: c.metin.join('\r'), x: c.x + dx, y: c.y, b: c.size, sa: c.lineHeight, f: c.font, c: [r, g, b], hz: c.align, iz: c.tracking, o: opaklik * a,
      };
    }
    if (c?.tip === 'bilesen') {
      const { file, psd } = bilesenler.get(c.key);
      if (!this.bilesenler.has(file.id)) {
        this.bilesenler.set(file.id, null); // ic ice bilesende sira korunur
        this.bilesenler.set(file.id, { ad: c.key, w: psd.width, h: psd.height, agac: this.agac(psd.children, 0, bilesenler) });
      }
      return { t: 's', k: file.id, x: layer.left + dx, y: layer.top, o: opaklik };
    }
    if (c?.tip === 'kutu') {
      let dolgu = renk(c.fill);
      let cizgi = renk(c.stroke);
      if (cizgi && dolgu && dolgu[3] === 1) cizgi = ustune(cizgi, dolgu);
      const alfalar = [dolgu, cizgi].filter(Boolean).map((k) => k[3]);
      if (alfalar.length > 0 && alfalar.every((a) => a === alfalar[0])) {
        opaklik *= alfalar[0];
        const r = Array.isArray(c.r) ? c.r : [c.r, c.r, c.r, c.r];
        const enBuyuk = Math.min(c.w, c.h) / 2;
        return {
          t: 'k', x: c.x + dx, y: c.y, w: c.w, h: c.h, r: r.map((v) => Math.min(v, enBuyuk)), d: dolgu, s: cizgi, k: c.strokeWidth, ks: c.dash, o: opaklik,
        };
      }
    }
    if (c?.tip === 'cizgi') {
      const s = renk(c.stroke);
      const [[x1, y1], [x2, y2]] = c.points;
      const k = c.strokeWidth;
      opaklik *= s[3];
      if (c.points.length === 2 && !c.dash && c.cap === 'butt' && (x1 === x2 || y1 === y2)) {
        const yatay = y1 === y2;
        return {
          t: 'k', x: (yatay ? Math.min(x1, x2) : x1 - k / 2) + dx, y: yatay ? y1 - k / 2 : Math.min(y1, y2),
          w: yatay ? Math.abs(x2 - x1) : k, h: yatay ? k : Math.abs(y2 - y1), r: [0, 0, 0, 0], d: s, s: null, k: 0, ks: null, o: opaklik,
        };
      }
      return { t: 'c', n: c.points.map(([x, y]) => [x + dx, y]), s, k, ks: c.dash, uc: c.cap, bi: c.join, o: opaklik };
    }
    const p = this.piksel(layer, dx);
    return p && { ...p, o: opaklik };
  }

  // children alttan uste siralidir; Photoshop da ayni sirayla kurar
  agac(children, dx, bilesenler) {
    return children.flatMap((layer) => {
      const oge = layer.children
        ? { t: 'g', o: layer.opacity ?? 1, c: this.agac(layer.children, dx, bilesenler) }
        : this.oge(layer, dx, bilesenler);
      if (!oge || oge.c?.length === 0) return [];
      return [{
        ad: layer.name, ...oge,
        ...(layer.layerColor && layer.layerColor !== 'none' && { renk: layer.layerColor }),
        ...(layer.hidden && { gizli: true }),
        ...(layer.visibleIn && { comps: layer.visibleIn }),
      }];
    });
  }

  yaz(bilgi) {
    const plan = { ...bilgi, bilesenler: Object.fromEntries(this.bilesenler) };
    fs.writeFileSync(path.join(this.klasor, 'plan.json'), JSON.stringify(plan));
    const say = {};
    const gez = (a) => a.forEach((o) => { say[o.t] = (say[o.t] ?? 0) + 1; if (o.t === 'g') gez(o.c); });
    for (const { agac } of [...bilgi.panolar, ...this.bilesenler.values()]) gez(agac);
    console.log(`  plan ${bilgi.ad}: ${JSON.stringify(say)}, ${this.pngler.size} png, ${this.bilesenler.size} bilesen`);
  }
}

module.exports = { Plan, renk };
