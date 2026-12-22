'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { test } = require('node:test');
const { createCanvas, loadImage } = require('@napi-rs/canvas');
const { readPsd, LayerCompCapturedInfo } = require('ag-psd');
const { DocBuilder } = require('../lib/doc');
const { CokluBelge } = require('../lib/cokluBelge');
const { BUTON_STIL, butonBileseni, katRozeti, logo, girdi } = require('../lib/bilesenler');

const WEB_COMPS = ['01_varsayilan', '02_menu_acik', '03_buton_hover', '04_kat_2_secili'];

// Photoshop'ta "enabled" yazilmayan kayit oncekinin degerini surdurur
function gorunurluk(layer) {
  let son;
  return layer.comps.settings.map(({ enabled }) => (son = enabled ?? son));
}

// 4'un kati olmayan comp kaydi Photopea'da dosyanin acilmasini engeller
function compKayitUzunluklari(buffer) {
  const uzunluklar = [];
  for (let i = buffer.indexOf('8BIMcmls'); i >= 0; i = buffer.indexOf('8BIMcmls', i + 1)) {
    uzunluklar.push(buffer.readUInt32BE(i + 12));
  }
  return uzunluklar;
}

function fixture(width, height, { comps = false, editableText = false } = {}) {
  const doc = new DocBuilder(width, height, { background: '#ffffff' });
  doc.section('01_ust_bar', (g) => {
    g.akilli('klinik_isareti', logo(), { x: 5, y: 8 });
    g.akilli('klinik_isareti_alt', logo(), { x: 50, y: 8 });
    if (editableText) {
      // Metin verisini dogrudan ekleyerek Windows fontlarini gerektirmeden PSD'yi sinar.
      const layer = g.rect('baslik', { x: 20, y: 50, w: 120, h: 14, fill: '#000000' });
      layer.text = { text: 'Kardiyoloji', transform: [1, 0, 0, 1, 20, 62] };
    }
    if (comps) {
      const states = [
        ['varsayilan_gorunum', '#ff0000'],
        ['acik_menu', '#00ff00'],
        ['buton_hover', '#0000ff'],
        ['kat_iki_secili', '#ffff00'],
      ];
      states.forEach(([name, fill], index) => {
        g.group(name, (state) => {
          state.rect('durum_rengi', { x: 200, y: 10, w: 80, h: 40, fill });
        }, { hidden: index !== 0, comps: [WEB_COMPS[index]] });
      });
      g.group('her_zaman_gizli', (state) => {
        state.rect('yardimci_cizim', { x: 200, y: 10, w: 80, h: 40, fill: '#000000' });
      }, { hidden: true });
    }
  });
  return doc;
}

function layers(children) {
  return children.flatMap((layer) => [layer, ...layers(layer.children ?? [])]);
}

function assertName(name) {
  assert.match(name, /^[\x20-\x7e]+$/);
  assert.doesNotMatch(name, /^layer(?:[ _-]*\d+)?$|(?:^|[ _-])copy(?:[ _-]*\d+)?$/i);
}

function assertBoards(psd, width, heights, columns, margin, gutter) {
  assert.equal(psd.colorMode, 3);
  assert.equal(psd.imageResources.resolutionInfo.horizontalResolution, 72);
  assert.equal(psd.imageResources.resolutionInfo.verticalResolution, 72);
  assert.equal(psd.imageResources.resolutionInfo.horizontalResolutionUnit, 'PPI');
  assert.equal(psd.imageResources.resolutionInfo.verticalResolutionUnit, 'PPI');
  assert.equal(psd.artboards.count, heights.length);
  assert.equal(psd.width, width * heights.length + 100 * (heights.length - 1));
  assert.equal(psd.height, Math.max(...heights));
  const boards = [...psd.children].reverse();
  assert.equal(boards.length, heights.length);
  const { guides } = psd.imageResources.gridAndGuidesInformation;
  assert.equal(guides.length, heights.length * columns * 2);
  boards.forEach(({ artboard }, index) => {
    const left = index * (width + 100);
    assert.deepEqual(artboard.rect, { left, top: 0, right: left + width, bottom: heights[index] });
    const first = index * columns * 2;
    const indices = Array.from({ length: columns * 2 }, (_, i) => first + i);
    assert.deepEqual(artboard.guideIndices, indices);
    const columnWidth = (width - 2 * margin - (columns - 1) * gutter) / columns;
    indices.forEach((guideIndex, i) => {
      const edge = left + margin + Math.floor(i / 2) * (columnWidth + gutter) + (i % 2) * columnWidth;
      assert.equal(guides[guideIndex].direction, 'vertical');
      assert.ok(Math.abs(guides[guideIndex].location - edge) < 1 / 32);
    });
  });
  layers(psd.children).forEach(({ name }) => assertName(name));
  return boards;
}

function assertLinkedObjects(psd, count) {
  const placed = layers(psd.children).filter((layer) => layer.placedLayer);
  assert.equal(placed.length, count);
  assert.equal(psd.linkedFiles.length, 1);
  const [file] = psd.linkedFiles;
  assertName(file.name);
  assert.equal(file.type, '8BPB');
  assert.equal(file.creator, '8BIM');
  assert.ok(placed.every((layer) => layer.placedLayer.id === file.id));
  assert.equal(new Set(placed.map((layer) => layer.placedLayer.placed)).size, count);
  const inner = readPsd(file.data);
  assert.equal(inner.width, 36);
  assert.equal(inner.height, 36);
  assert.ok(layers(inner.children).length >= 2);
  layers(inner.children).forEach(({ name }) => assertName(name));
  return file.id;
}

test('web ve mobil PSD yapilari, ortak Smart Object ve comp JPG gorunumleri', async (t) => {
  const directory = fs.mkdtempSync(path.join(os.tmpdir(), 'klinik-belge-'));
  t.after(() => fs.rmSync(directory, { recursive: true, force: true }));
  const web = new CokluBelge({ guides: 'web', comps: WEB_COMPS });
  const kardiyoloji = fixture(1440, 100, { editableText: true });
  const sourceText = layers(kardiyoloji.build().psd.children).find(({ name }) => name === 'baslik');
  web.artboard('ana_sayfa', fixture(1440, 120, { comps: true }));
  web.artboard('kardiyoloji', kardiyoloji);
  web.artboard('iletisim', fixture(1440, 110));
  const webPath = path.join(directory, 'web.psd');
  const jpgPath = path.join(directory, 'web-anasayfa.jpg');
  const compJpgler = Object.fromEntries(WEB_COMPS.map((name) => [name, path.join(directory, `web-comp-${name}.jpg`)]));
  web.save({ psdPath: webPath, jpgler: { ana_sayfa: jpgPath }, compJpgler });
  const webPsd = readPsd(fs.readFileSync(webPath));
  const [home, second] = assertBoards(webPsd, 1440, [120, 100, 110], 12, 80, 24);
  const states = ['varsayilan_gorunum', 'acik_menu', 'buton_hover', 'kat_iki_secili'];
  const recorded = webPsd.imageResources.layerComps;
  assert.deepEqual(recorded.list.map(({ name }) => name), WEB_COMPS);
  assert.ok(recorded.list.every(({ capturedInfo }) => capturedInfo === LayerCompCapturedInfo.Visibility));
  const homeLayers = layers(home.children);
  states.forEach((name, i) => {
    const state = homeLayers.find((layer) => layer.name === name);
    assert.equal(state.hidden, i !== 0);
    assert.deepEqual(gorunurluk(state), [...recorded.list.map((_, j) => i === j), i === 0]);
  });
  const alwaysHidden = homeLayers.find(({ name }) => name === 'her_zaman_gizli');
  assert.equal(alwaysHidden.hidden, true);
  assert.deepEqual(gorunurluk(alwaysHidden), Array(recorded.list.length + 1).fill(false));

  // Comp gecisi icin her katmanda benzersiz kimlik ve tam kayit gerekir (Photoshop duzeni)
  const hepsi = layers(webPsd.children);
  assert.equal(new Set(hepsi.map(({ id }) => id)).size, hepsi.length);
  for (const layer of hepsi) {
    assert.ok(layer.id > 0, layer.name);
    assert.ok(gorunurluk(layer).every((value) => typeof value === 'boolean'), layer.name);
    assert.deepEqual(layer.comps.settings.map(({ compList }) => compList), [...recorded.list.map(({ id }) => [id]), [0]], layer.name);
  }

  const uzunluklar = compKayitUzunluklari(fs.readFileSync(webPath));
  // Grup sonu ayraclari da kayit tasir; yoksa Photopea'da comp gecisi calismaz
  assert.equal(uzunluklar.length, hepsi.length + hepsi.filter(({ children }) => children).length);
  assert.ok(uzunluklar.every((uzunluk) => uzunluk % 4 === 0), uzunluklar.join());

  const secondLayers = layers(second.children);
  const movedText = secondLayers.find(({ name }) => name === 'baslik');
  assert.equal(movedText.left, sourceText.left + 1540);
  assert.equal(movedText.top, sourceText.top);
  assert.equal(movedText.text.text, 'Kardiyoloji');
  assert.deepEqual(movedText.text.transform, [1, 0, 0, 1, 1560, 62]);
  assert.deepEqual(sourceText.text.transform, [1, 0, 0, 1, 20, 62]);
  const movedObject = secondLayers.find(({ name }) => name === 'klinik_isareti');
  assert.equal(movedObject.left, 1545);
  assert.equal(movedObject.top, 8);
  assert.deepEqual(movedObject.placedLayer.transform, [1545, 8, 1581, 8, 1581, 44, 1545, 44]);
  const sharedId = assertLinkedObjects(webPsd, 6);

  const mobile = new CokluBelge({ guides: 'mobil' });
  mobile.artboard('ana_ekran', fixture(390, 844));
  mobile.artboard('acik_menu', fixture(390, 844));
  mobile.artboard('randevu_detayi', fixture(390, 844));
  const mobilePath = path.join(directory, 'mobil.psd');
  mobile.save({ psdPath: mobilePath });
  const mobilePsd = readPsd(fs.readFileSync(mobilePath));
  assertBoards(mobilePsd, 390, [844, 844, 844], 4, 20, 16);
  assert.equal(mobilePsd.imageResources.layerComps, undefined);
  assert.equal(assertLinkedObjects(mobilePsd, 6), sharedId);

  const rgb = [[255, 0, 0], [0, 255, 0], [0, 0, 255], [255, 255, 0]];
  const pixel = createCanvas(1, 1).getContext('2d');
  for (const [i, jpg] of [jpgPath, ...Object.values(compJpgler)].entries()) {
    const image = await loadImage(jpg);
    assert.equal(image.width, 1440);
    assert.equal(image.height, 120);
    pixel.drawImage(image, 220, 25, 1, 1, 0, 0, 1, 1);
    const actual = pixel.getImageData(0, 0, 1, 1).data;
    assert.ok(rgb[Math.max(0, i - 1)].every((value, channel) => Math.abs(actual[channel] - value) <= 4));
  }
});

test('bilesen anahtarlari kararlidir ve farkli girdileri ayirir', () => {
  const input = { etiket: 'Randevu Al', w: 144 };
  const normal = butonBileseni(input);
  assert.equal(butonBileseni({ ...input, tur: 'birincil', durum: 'normal', h: 48 }).key, normal.key);
  assert.equal(normal.h, 48);
  const variants = [
    normal,
    butonBileseni({ ...input, durum: 'hover' }),
    butonBileseni({ ...input, durum: 'pasif' }),
    butonBileseni({ ...input, tur: 'ikincil' }),
    butonBileseni({ ...input, etiket: 'İptal' }),
    butonBileseni({ ...input, icon: 'phone' }),
    butonBileseni({ ...input, fontSize: 16 }),
    katRozeti({ kat: 'K2' }),
    logo(),
    logo({ ters: true }),
    girdi({ tur: 'metin', durum: 'normal', etiket: 'Ad', w: 190 }),
    girdi({ tur: 'secim', durum: 'odak', etiket: 'Konu', w: 190 }),
    girdi({ tur: 'onay', durum: 'secili', etiket: 'Onayla', w: 190 }),
  ];
  const keys = variants.map(({ key }) => key);
  keys.forEach(assertName);
  assert.equal(new Set(keys).size, keys.length);
  for (const styles of Object.values(BUTON_STIL)) {
    for (const style of Object.values(styles)) {
      assert.deepEqual(Object.keys(style).sort(), ['fill', 'stroke', 'textColor']);
    }
  }
  const doc = new DocBuilder(390, 40);
  for (const name of ['Örnek', 'Layer 1', 'logo copy']) {
    assert.throws(() => doc.section(name, () => {}));
  }
});
