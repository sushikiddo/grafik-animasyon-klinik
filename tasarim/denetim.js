'use strict';
// Teslim klasorunu hocanin teknik maddelerine gore olcer.
// Kullanim: node tasarim/denetim.js <OgrenciNo-Ad_Soyad klasoru>     (hata varsa cikis kodu 1)
const fs = require('node:fs');
const path = require('node:path');
const { readPsd, initializeCanvas, ColorMode } = require('ag-psd');
const { createCanvas, ImageData, loadImage } = require('@napi-rs/canvas');

initializeCanvas(createCanvas, (w, h) => new ImageData(w, h));
const kok = path.resolve(process.argv[2]);
let hata = 0;
const yaz = (tamam, metin) => { if (!tamam) hata++; console.log(`${tamam ? '  tamam ' : '  HATA  '} ${metin}`); };
const gez = (l, f, yol = []) => l.forEach((x) => { f(x, yol); if (x.children) gez(x.children, f, [...yol, x]); });
const dosyalar = fs.readdirSync(kok, { recursive: true, withFileTypes: true }).filter((d) => d.isFile()).map((d) => path.join(d.parentPath, d.name));
const ASCII = /^[\x20-\x7E]+$/;
const VARSAYILAN = /^(layer|group|shape|rectangle|ellipse|artboard|katman|grup)( ?\d+)?( copy.*| kopya.*)?$/i;

console.log('ADLAR');
const kotu = [...dosyalar, ...fs.readdirSync(kok)].map((f) => path.relative(kok, path.resolve(kok, f))).filter((f) => !ASCII.test(f) || /[ ]/.test(f));
yaz(!kotu.length, `dosya ve klasor adlari ASCII, bosluksuz (${dosyalar.length} dosya) ${kotu}`);

const psdler = {};
for (const f of dosyalar.filter((x) => x.endsWith('.psd'))) {
  const ad = path.basename(f, '.psd');
  const p = readPsd(fs.readFileSync(f), { skipThumbnail: true, skipCompositeImageData: true });
  psdler[ad] = p;
  const l = []; gez(p.children, (x, y) => l.push([x, y]));
  const say = (k) => l.filter(([x]) => k(x)).length;
  console.log(`\n${ad}.psd  ${p.width}x${p.height}  katman ${l.length}, grup ${say((x) => x.children)}, yazi ${say((x) => x.text)}, Smart Object ${say((x) => x.placedLayer)}`);
  yaz(p.colorMode === ColorMode.RGB && p.bitsPerChannel === 8, 'RGB, 8 bit');
  yaz(p.imageResources?.resolutionInfo?.horizontalResolution === 72, `cozunurluk ${p.imageResources?.resolutionInfo?.horizontalResolution} ppi`);
  const adsiz = l.filter(([x]) => !x.name || !ASCII.test(x.name) || VARSAYILAN.test(x.name.trim())).map(([x]) => x.name);
  yaz(!adsiz.length, `katman adlari ASCII ve anlamli ${adsiz.slice(0, 8)}`);
  const acikta = l.filter(([x, y]) => !x.children && !y.length && x.name !== '00_zemin').map(([x]) => x.name);
  yaz(!acikta.length, `grup disinda katman yok (zemin haric) ${acikta}`);
  const bos = l.filter(([x]) => x.children && !x.children.length).map(([x]) => x.name);
  yaz(!bos.length, `bos grup yok ${bos}`);
  const kardes = new Map();
  l.forEach(([x, y]) => { const k = y.map((g) => g.name).join('/'); const s = kardes.get(k) ?? []; s.push(x.name); kardes.set(k, s); });
  const tekrar = [...kardes].flatMap(([k, s]) => [...new Set(s.filter((n, i) => s.indexOf(n) !== i))].map((n) => `${k}/${n}`));
  yaz(!tekrar.length, `ayni grupta tekrar eden katman adi yok ${tekrar.length ? `${tekrar.length}: ${tekrar.slice(0, 6)}` : ''}`);
  const bosPiksel = l.filter(([x]) => !x.children && !x.text && !x.canvas).map(([x]) => x.name);
  yaz(!bosPiksel.length, `icerigi bos katman yok ${bosPiksel.slice(0, 8)}`);
}

const boards = (p) => p.children.filter((x) => x.artboard).map((x) => ({ x, ad: x.name, ...x.artboard.rect, w: x.artboard.rect.right - x.artboard.rect.left, h: x.artboard.rect.bottom - x.artboard.rect.top }));
const kilavuz = (p, b) => (p.imageResources.gridAndGuidesInformation?.guides ?? []).filter((g) => g.direction === 'vertical' && g.location >= b.left && g.location <= b.right).map((g) => g.location - b.left).sort((a, c) => a - c);

console.log('\nBOLUM 4 / 5: ARTBOARD, IZGARA, DURUMLAR');
const wb = boards(psdler.web), mb = boards(psdler.mobil);
yaz(wb.length >= 3 && wb.every((b) => b.w === 1440), `web: ${wb.map((b) => `${b.ad} ${b.w}x${b.h}`).join(', ')}`);
yaz(mb.length >= 3 && mb.every((b) => b.w === 390 && b.h === 844), `mobil: ${mb.map((b) => `${b.ad} ${b.w}x${b.h}`).join(', ')}`);
yaz(wb.every((b) => kilavuz(psdler.web, b).length === 24), `web kilavuz: ${wb.map((b) => kilavuz(psdler.web, b).length / 2)} kolon`);
yaz(mb.every((b) => kilavuz(psdler.mobil, b).length === 8), `mobil kilavuz: ${mb.map((b) => kilavuz(psdler.mobil, b).length / 2)} kolon`);
for (const b of wb) { // yazi bloklarinin sol kenari kac kolona oturuyor
  const g = kilavuz(psdler.web, b).filter((_, i) => i % 2 === 0), sol = [];
  gez(b.x.children, (x) => { if (x.text && (x.text.paragraphStyle?.justification ?? 'left') === 'left') sol.push(x.text.transform[4] - b.left); });
  console.log(`         ${b.ad}: sola hizali ${sol.length} yazidan ${sol.filter((s) => g.some((k) => Math.abs(k - s) <= 2)).length} tanesi kolon basinda; icerik ${Math.min(...sol)}..`);
}
const cl = psdler.web.imageResources.layerComps?.list ?? [];
const gor = (x, id) => { let son; for (const s of x.comps.settings) { son = s.enabled ?? son; if (s.compList.includes(id)) return son; } };
const izler = cl.map((c) => { let s = ''; gez(psdler.web.children, (x) => { s += gor(x, c.id) ? 1 : 0; }); return s; });
yaz(cl.length >= 3 && new Set(izler).size === cl.length, `Layer Comps: ${cl.map((c) => c.name).join(', ')} (hepsi farkli gorunum)`);

console.log('\nYAZI BOYU VE DOKUNMA ALANI');
for (const [ad, alt] of [['web', 12], ['mobil', 12], ['stil_rehberi', 12]]) {
  const b = new Map(); gez(psdler[ad].children, (x) => { if (x.text) { const k = x.text.style.fontSize; b.set(k, (b.get(k) ?? 0) + 1); } });
  const k = [...b.keys()].sort((a, c) => a - c);
  yaz(k[0] >= alt, `${ad}: en kucuk ${k[0]} px; dagilim ${k.slice(0, 7).map((x) => `${x}px×${b.get(x)}`).join(' ')}`);
}

console.log('\nSTIL REHBERI: ORTAK SMART OBJECTLER');
const ozet = (p) => new Map((p.linkedFiles ?? []).map((f) => [f.name, require('node:crypto').createHash('md5').update(f.data).digest('hex')]));
const st = ozet(psdler.stil_rehberi);
for (const ad of ['web', 'mobil']) {
  const o = ozet(psdler[ad]); const ayni = [...o].filter(([, h]) => [...st.values()].includes(h)).map(([n]) => n); const yok = [...o].filter(([, h]) => ![...st.values()].includes(h)).map(([n]) => n);
  yaz(ayni.length > 0, `${ad}: ${o.size} bilesenden ${ayni.length} tanesi stil rehberindekiyle birebir ayni`);
  console.log(`         ortak: ${ayni.join(', ')}\n         yalniz ${ad}: ${yok.join(', ')}`);
}
const mk = []; gez(psdler.mockup.children, (x) => { if (x.placedLayer) mk.push(x.name); });
yaz(mk.length >= 2, `mockup Smart Object: ${mk.join(', ')}`);

(async () => {
  console.log('\nJPG OLCULERI');
  const bek = { 'web-anasayfa': [1440], 'web-icsayfa1': [1440], 'web-icsayfa2': [1440], 'mobil-ekran1': [390, 844], 'mobil-ekran2': [390, 844], 'mobil-ekran3': [390, 844] };
  for (const f of dosyalar.filter((x) => x.endsWith('.jpg'))) {
    const ad = path.basename(f, '.jpg'), im = await loadImage(f), b = fs.readFileSync(f);
    const j = b.indexOf('JFIF\0'), birim = j > 0 ? b[j + 7] : 0, ppi = birim ? b.readUInt16BE(j + 8) : null;
    const uygun = !bek[ad] || (im.width === bek[ad][0] && (!bek[ad][1] || im.height === bek[ad][1]));
    yaz(uygun && ppi === 72, `${ad}.jpg ${im.width}x${im.height}, ${ppi ?? 'ppi yazili degil'}${ppi ? ' ppi' : ''}`);
  }
  const w = await loadImage(dosyalar.find((f) => f.endsWith('wireframe.jpg'))), c = createCanvas(w.width, w.height), x = c.getContext('2d'); x.drawImage(w, 0, 0);
  const d = x.getImageData(0, 0, w.width, w.height).data; let enb = 0; for (let i = 0; i < d.length; i += 4) enb = Math.max(enb, Math.max(d[i], d[i + 1], d[i + 2]) - Math.min(d[i], d[i + 1], d[i + 2]));
  yaz(enb <= 6, `wireframe renksiz (en buyuk kanal farki ${enb})`);
  console.log(`\n${hata ? `${hata} HATA` : 'HATA YOK'}`); process.exitCode = hata ? 1 : 0;
})();
