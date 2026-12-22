'use strict';

// Blender sahnelerini (tasarim/3d/mockup.py) ekranlari Smart Object olan mockup.psd'ye cevirir.
// Kullanim: node tasarim/mockup.js <sahneKlasoru> <ciktiKlasoru>
//   sahneKlasoru: web.png + web.json, mobil.png + mobil.json
//   ciktiKlasoru: web-anasayfa.jpg ve mobil-ekran1.jpg buradan okunur, sonuc buraya yazilir

const fs = require('node:fs');
const path = require('node:path');
const { createHash, randomUUID } = require('node:crypto');
const { createCanvas, loadImage, ImageData } = require('@napi-rs/canvas');
const { initializeCanvas, writePsdBuffer } = require('ag-psd');
const { Plan } = require('./lib/psPlan');

initializeCanvas(createCanvas, (w, h) => new ImageData(w, h));

const ARALIK = 100;
const COZUNURLUK = {
  resolutionInfo: {
    horizontalResolution: 72, horizontalResolutionUnit: 'PPI', widthUnit: 'Inches',
    verticalResolution: 72, verticalResolutionUnit: 'PPI', heightUnit: 'Inches',
  },
};

// kose yaricaplari sahnedeki ekran yaricapiyla ayni orandadir (mockup.py)
const SAHNELER = [
  { ad: 'mockup_web', dosya: 'web', cihaz: 'cihaz_dizustu', ekranAdi: 'ekran_web_anasayfa', kaynak: 'web-anasayfa.jpg', w: 1440, h: 900, r: 1440 * 0.02 / 2.9, jpg: 'mockup-web.jpg' },
  { ad: 'mockup_mobil', dosya: 'mobil', cihaz: 'cihaz_telefon', ekranAdi: 'ekran_mobil_ana', kaynak: 'mobil-ekran1.jpg', w: 390, h: 844, r: 390 * 0.075 / 0.732, jpg: 'mockup-mobil.jpg' },
];

// Hedef dortgeni (sol ust, sag ust, sag alt, sol alt) birim kareye ceviren projektif matris
function tersProjeksiyon([[x0, y0], [x1, y1], [x2, y2], [x3, y3]]) {
  const dx1 = x1 - x2; const dx2 = x3 - x2; const sx = x0 - x1 + x2 - x3;
  const dy1 = y1 - y2; const dy2 = y3 - y2; const sy = y0 - y1 + y2 - y3;
  const den = dx1 * dy2 - dx2 * dy1;
  const g = (sx * dy2 - dx2 * sy) / den;
  const h = (dx1 * sy - sx * dy1) / den;
  const [a, b, c] = [x1 - x0 + g * x1, x3 - x0 + h * x3, x0];
  const [d, e, f] = [y1 - y0 + g * y1, y3 - y0 + h * y3, y0];
  return [e - f * h, c * h - b, b * f - c * e, f * g - d, a - c * g, c * d - a * f, d * h - e * g, b * g - a * h, a * e - b * d];
}

function perspektif(kaynak, kose) {
  const sol = Math.floor(Math.min(...kose.map((k) => k[0])));
  const ust = Math.floor(Math.min(...kose.map((k) => k[1])));
  const w = Math.ceil(Math.max(...kose.map((k) => k[0]))) - sol;
  const h = Math.ceil(Math.max(...kose.map((k) => k[1]))) - ust;
  const sw = kaynak.width; const sh = kaynak.height;
  const s = kaynak.getContext('2d').getImageData(0, 0, sw, sh).data;
  const m = tersProjeksiyon(kose);
  const tuval = createCanvas(w, h);
  const ctx = tuval.getContext('2d');
  const cikti = ctx.createImageData(w, h);
  const N = 3;

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      let R = 0; let G = 0; let B = 0; let A = 0;
      for (let j = 0; j < N; j++) {
        for (let i = 0; i < N; i++) {
          const px = sol + x + (i + 0.5) / N;
          const py = ust + y + (j + 0.5) / N;
          const q = m[6] * px + m[7] * py + m[8];
          const u = (m[0] * px + m[1] * py + m[2]) / q;
          const v = (m[3] * px + m[4] * py + m[5]) / q;
          if (u < 0 || v < 0 || u > 1 || v > 1) continue;
          const fx = Math.min(sw - 1, Math.max(0, u * sw - 0.5));
          const fy = Math.min(sh - 1, Math.max(0, v * sh - 0.5));
          const ix = Math.floor(fx); const iy = Math.floor(fy);
          for (let k = 0; k < 4; k++) {
            const xx = Math.min(sw - 1, ix + (k & 1));
            const yy = Math.min(sh - 1, iy + (k >> 1));
            const o = (yy * sw + xx) * 4;
            const a = s[o + 3] / 255 * ((k & 1) ? fx - ix : 1 - fx + ix) * ((k >> 1) ? fy - iy : 1 - fy + iy);
            R += s[o] * a; G += s[o + 1] * a; B += s[o + 2] * a; A += a;
          }
        }
      }
      if (A > 0) {
        const o = (y * w + x) * 4;
        cikti.data[o] = R / A; cikti.data[o + 1] = G / A; cikti.data[o + 2] = B / A;
        cikti.data[o + 3] = A / (N * N) * 255;
      }
    }
  }
  ctx.putImageData(cikti, 0, 0);
  return { tuval, sol, ust };
}

async function main() {
  const [sahneKlasoru, ciktiKlasoru] = process.argv.slice(2).map((p) => path.resolve(p));
  if (!sahneKlasoru || !ciktiKlasoru) throw new Error('Kullanim: node tasarim/mockup.js <sahneKlasoru> <ciktiKlasoru>');

  const plan = new Plan(path.join(ciktiKlasoru, 'ps', 'mockup'));
  const panolar = [];
  const artboards = [];
  const linkedFiles = [];
  const parcalar = [];
  let x0 = 0;
  let yukseklik = 0;

  for (const s of SAHNELER) {
    const render = await loadImage(path.join(sahneKlasoru, `${s.dosya}.png`));
    const { genislik: W, yukseklik: H, ekran: kose } = JSON.parse(fs.readFileSync(path.join(sahneKlasoru, `${s.dosya}.json`), 'utf8'));
    if (render.width !== W || render.height !== H) throw new Error(`${s.dosya}: render ve json olculeri farkli`);

    const sahne = createCanvas(W, H);
    sahne.getContext('2d').drawImage(render, 0, 0);

    const ekran = createCanvas(s.w, s.h);
    const ec = ekran.getContext('2d');
    ec.beginPath();
    ec.roundRect(0, 0, s.w, s.h, s.r);
    ec.clip();
    ec.drawImage(await loadImage(path.join(ciktiKlasoru, s.kaynak)), 0, 0);

    const ic = Buffer.from(writePsdBuffer({
      width: s.w, height: s.h, canvas: ekran, imageResources: COZUNURLUK,
      children: [{ name: 'ekran_goruntusu', left: 0, top: 0, canvas: ekran }],
    }, { noBackground: true }));
    const hex = createHash('sha256').update(s.ekranAdi).update(ic).digest('hex');
    const id = [hex.slice(0, 8), hex.slice(8, 12), hex.slice(12, 16), hex.slice(16, 20), hex.slice(20, 32)].join('-');
    linkedFiles.push({ id, name: `${s.ekranAdi}.psb`, type: '8BPB', creator: '8BIM', data: new Uint8Array(ic) });

    const ekranPlani = [{ ad: 'ekran_goruntusu', ...plan.piksel({ canvas: ekran, left: 0, top: 0 }, 0), o: 1 }];
    plan.bilesenler.set(id, { ad: s.ekranAdi, w: s.w, h: s.h, agac: ekranPlani });
    panolar.push({
      ad: s.ad, x: x0, w: W, h: H,
      agac: [
        { ad: 'sahne_render', ...plan.piksel({ canvas: sahne, left: 0, top: 0 }, x0), o: 1 },
        {
          ad: s.cihaz, t: 'g', o: 1,
          c: [{ ad: s.ekranAdi, t: 's', k: id, o: 1, x: x0 + Math.round((W - s.w) / 2), y: Math.round((H - s.h) / 2), q: kose.map(([x, y]) => [x + x0, y]) }],
        },
      ],
    });
    const { tuval, sol, ust } = perspektif(ekran, kose);
    const dortgen = kose.flatMap(([x, y]) => [x + x0, y]);
    artboards.push({
      name: s.ad,
      opened: true,
      artboard: { rect: { top: 0, left: x0, bottom: H, right: x0 + W }, presetName: '', color: { r: 255, g: 255, b: 255 }, backgroundType: 1 },
      children: [
        { name: 'sahne_render', left: x0, top: 0, canvas: sahne },
        {
          name: s.cihaz,
          opened: true,
          children: [{
            name: s.ekranAdi, left: x0 + sol, top: ust, canvas: tuval,
            placedLayer: {
              id, placed: randomUUID(), type: 'raster', width: s.w, height: s.h,
              transform: dortgen, nonAffineTransform: dortgen, resolution: { value: 72, units: 'Density' },
            },
          }],
        },
      ],
    });

    const birlesik = createCanvas(W, H);
    const bc = birlesik.getContext('2d');
    bc.drawImage(sahne, 0, 0);
    bc.drawImage(tuval, sol, ust);
    fs.writeFileSync(path.join(ciktiKlasoru, s.jpg), birlesik.toBuffer('image/jpeg', 92));
    parcalar.push([birlesik, x0]);
    x0 += W + ARALIK;
    yukseklik = Math.max(yukseklik, H);
  }

  const width = x0 - ARALIK;
  plan.yaz({
    ad: 'mockup', w: width, h: yukseklik, artboard: true, panolar, jpgler: SAHNELER.map((s, i) => ({ ad: s.jpg, pano: i })),
  });
  const canvas = createCanvas(width, yukseklik);
  for (const [c, x] of parcalar) canvas.getContext('2d').drawImage(c, x, 0);
  const psd = writePsdBuffer({
    width, height: yukseklik, channels: 3, bitsPerChannel: 8, colorMode: 3, canvas,
    imageResources: COZUNURLUK, linkedFiles, artboards: { count: artboards.length },
    children: artboards.reverse(),
  }, { noBackground: true });
  // Photoshop kurulumu perspektifli katmanlari buradan alir; teslim edilen mockup.psd'yi kur.jsx yazar
  fs.writeFileSync(path.join(plan.klasor, 'perspektif.psd'), psd);
  console.log(`perspektif.psd ${(psd.length / 1048576).toFixed(1)} MB, ${width}x${yukseklik}`);
}

main().catch((e) => { console.error('HATA:', e.message); process.exitCode = 1; });
