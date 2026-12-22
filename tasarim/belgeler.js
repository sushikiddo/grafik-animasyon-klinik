'use strict';

// Surec belgeleri: arastirma, moodboard, site haritasi, wireframe, stil rehberi, mobil akis, eskiz kilavuzu.
// Kullanim: node tasarim/belgeler.js   (once ciz.js; mobil akis onun JPG'lerini kullanir)

const fs = require('node:fs');
const path = require('node:path');
const { loadImage } = require('@napi-rs/canvas');
const { loadFonts } = require('./lib/fonts');
const { load3dAssets } = require('./lib/assets3d');
const { CokluBelge } = require('./lib/cokluBelge');
const { buildArastirmaDoc } = require('./arastirma');
const { buildMoodboardDoc } = require('./moodboard');
const { buildSiteHaritasiDoc } = require('./site-haritasi');
const { buildWireframeDocs, buildWireframePanoDoc } = require('./wireframe');
const { buildStilRehberiDoc } = require('./stil-rehberi');
const { buildMobilAkisDoc } = require('./mobil-akis');
const { eskizKilavuzlari } = require('./eskiz-kilavuz');

const KOK = path.resolve(__dirname, '..');
const CIKTI = path.join(KOK, 'cikti');
const cikti = (ad) => path.join(CIKTI, ad);

function jpg(doc, ad) {
  const { composite, stats } = doc.build();
  fs.writeFileSync(cikti(ad), composite.toBuffer('image/jpeg', 92));
  console.log(`${ad} ${composite.width}x${composite.height} ${stats.layers} katman`);
}

function psdVeJpg(doc, ad) {
  const png = cikti(`${ad}.png`);
  const { psdBytes, stats, composite } = doc.save(cikti(`${ad}.psd`), png);
  fs.unlinkSync(png);
  fs.writeFileSync(cikti(`${ad}.jpg`), composite.toBuffer('image/jpeg', 92));
  console.log(`${ad}.psd ${composite.width}x${composite.height} ${stats.layers} katman ${Math.round(psdBytes / 1024)} KB`);
}

async function main() {
  loadFonts();
  const assets = await load3dAssets(KOK);
  const ekran = (ad) => loadImage(path.join(KOK, 'arastirma', 'ekran', `${ad}.jpg`));
  const [acibadem, memorial, medicalpark] = await Promise.all(['acibadem', 'memorial', 'medicalpark'].map(ekran));

  const sablon = await loadImage(path.join(KOK, 'arastirma', '960_sketch_12_col.png'));
  for (const [ad, tuval] of Object.entries(eskizKilavuzlari(sablon))) {
    fs.writeFileSync(cikti(`eskiz-kilavuz-${ad}.jpg`), tuval.toBuffer('image/jpeg', 92));
  }

  jpg(buildArastirmaDoc({ acibadem, memorial, medicalpark }), 'arastirma.jpg');
  psdVeJpg(buildMoodboardDoc({ binaKesit: assets.images['bina-kesit'], katPlan: assets.images['kat-2-rota'], acibadem }), 'moodboard');
  jpg(buildSiteHaritasiDoc(), 'site_haritasi.jpg');
  psdVeJpg(buildStilRehberiDoc(), 'stil_rehberi');

  const wf = buildWireframeDocs();
  jpg(buildWireframePanoDoc(wf), 'wireframe.jpg');
  const belge = new CokluBelge({ guides: 'web', comps: [] });
  for (const [ad, doc] of Object.entries(wf)) {
    belge.artboard(`wireframe_${ad}`, doc, { guides: ad.startsWith('mobil') ? 'mobil' : 'web' });
  }
  belge.save({ psdPath: cikti('wireframe.psd') });
  console.log('wireframe.psd');

  const [ekran1, ekran2, ekran3] = await Promise.all([1, 2, 3].map((i) => loadImage(cikti(`mobil-ekran${i}.jpg`))));
  jpg(buildMobilAkisDoc({ ekran1, ekran2, ekran3 }), 'mobil-akis.jpg');
}

main().catch((e) => { console.error('HATA:', e.stack); process.exitCode = 1; });
