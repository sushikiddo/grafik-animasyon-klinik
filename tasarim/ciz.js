'use strict';

const path = require('node:path');
const { loadFonts } = require('./lib/fonts');
const { load3dAssets } = require('./lib/assets3d');
const { CokluBelge } = require('./lib/cokluBelge');
const { buildMobileDoc } = require('./mobil');
const { buildMobilMenuDoc } = require('./mobil-menu');
const { buildMobilRandevuDoc } = require('./mobil-randevu');
const { buildWebDoc } = require('./web');
const { buildKardiyolojiDoc } = require('./web-kardiyoloji');
const { buildIletisimDoc } = require('./web-iletisim');

const WEB_COMPS = ['01_varsayilan', '02_menu_acik', '03_buton_hover', '04_kat_2_secili'];

function saveBelge(outDir, guides, artboards, comps = []) {
  const belge = new CokluBelge({ guides, comps });
  const jpgler = {};
  for (const [ad, doc, jpg] of artboards) {
    belge.artboard(ad, doc);
    jpgler[ad] = path.join(outDir, jpg);
  }
  belge.save({
    psdPath: path.join(outDir, `${guides}.psd`),
    jpgler,
    compJpgler: Object.fromEntries(comps.map((ad) => [ad, path.join(outDir, `web-comp-${ad}.jpg`)])),
  });
}

async function main() {
  const rootDir = path.resolve(__dirname, '..');
  const outDir = path.join(rootDir, 'cikti');

  console.log('Fontlar yukleniyor (Bahnschrift, Segoe UI, Consolas)...');
  const fonts = loadFonts();
  console.log(
    `Yuklenen fontlar: ${Object.entries(fonts)
      .map(([k, v]) => `${k}=${v.psName}`)
      .join(', ')}`
  );

  // 3D render'lar (yoksa yer tutucu ile devam eder)
  console.log('3D render dosyalari kontrol ediliyor...');
  const assets3d = await load3dAssets(rootDir);
  const loadedKeys = Object.entries(assets3d.images)
    .filter(([, img]) => Boolean(img))
    .map(([k]) => k);
  const missingKeys = Object.entries(assets3d.images)
    .filter(([, img]) => !img)
    .map(([k]) => k);
  console.log(
    `  3D durum: ${loadedKeys.length ? `yuklendi [${loadedKeys.join(', ')}]` : 'yuklenen yok'}` +
    `${missingKeys.length ? ` | yer tutucu [${missingKeys.join(', ')}]` : ''}`
  );

  console.log('Mobil ekranlar ciziliyor (390x844)...');
  const mobileDoc = buildMobileDoc(assets3d);
  const { composite: mobilOnizleme } = mobileDoc.build();
  saveBelge(outDir, 'mobil', [
    ['mobil_ana_ekran', mobileDoc, 'mobil-ekran1.jpg'],
    ['mobil_acik_menu', buildMobilMenuDoc(assets3d), 'mobil-ekran2.jpg'],
    ['mobil_randevu_detayi', buildMobilRandevuDoc(assets3d), 'mobil-ekran3.jpg'],
  ]);

  console.log('Web sayfalari ciziliyor (1440 px)...');
  saveBelge(outDir, 'web', [
    ['web_ana_sayfa', buildWebDoc(mobilOnizleme, assets3d), 'web-anasayfa.jpg'],
    ['web_kardiyoloji', buildKardiyolojiDoc(assets3d), 'web-icsayfa1.jpg'],
    ['web_iletisim', buildIletisimDoc(assets3d), 'web-icsayfa2.jpg'],
  ], WEB_COMPS);

  console.log(`Tamamlandi. Ciktilar: ${outDir}`);
}

main().catch((err) => {
  console.error('\nHATA:', err && err.message ? err.message : err);
  process.exitCode = 1;
});
