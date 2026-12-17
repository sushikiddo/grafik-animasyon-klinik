'use strict';

const path = require('node:path');
const { loadFonts } = require('./lib/fonts');
const { load3dAssets } = require('./lib/assets3d');
const { buildMobileDoc } = require('./mobil');
const { buildWebDoc } = require('./web');

function formatSize(bytes) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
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

  // 1. Mobil ana ekran (webdeki telefon cercevesi ayni ciktiyi kullanir)
  console.log('Mobil ana ekran ciziliyor (390x844)...');
  const mobileDoc = buildMobileDoc(assets3d);
  const mobilePsd = path.join(outDir, 'mobil-anasayfa.psd');
  const mobilePng = path.join(outDir, 'mobil-anasayfa.png');
  const mobileRes = mobileDoc.save(mobilePsd, mobilePng);
  console.log(
    `  -> mobil-anasayfa.psd (${formatSize(mobileRes.psdBytes)}), ` +
    `mobil-anasayfa.png (${formatSize(mobileRes.pngBytes)}) | ` +
    `${mobileRes.stats.groups} grup, ${mobileRes.stats.layers} katman (${mobileRes.stats.textLayers} metin)`
  );

  // 2. Web ana sayfa (1440 px genislik, yukseklik icerige gore)
  console.log('Web ana sayfa ciziliyor (1440px)...');
  const webDoc = buildWebDoc(mobileRes.composite, assets3d);
  const webPsd = path.join(outDir, 'web-anasayfa.psd');
  const webPng = path.join(outDir, 'web-anasayfa.png');
  const webRes = webDoc.save(webPsd, webPng);
  console.log(
    `  -> web-anasayfa.psd (${formatSize(webRes.psdBytes)}), ` +
    `web-anasayfa.png (${formatSize(webRes.pngBytes)}) | ` +
    `${webRes.width}x${webRes.height} | ` +
    `${webRes.stats.groups} grup, ${webRes.stats.layers} katman (${webRes.stats.textLayers} metin)`
  );

  console.log(`Tamamlandi. Ciktilar: ${outDir}`);
}

main().catch((err) => {
  console.error('\nHATA:', err && err.message ? err.message : err);
  process.exitCode = 1;
});
