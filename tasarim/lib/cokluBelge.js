'use strict';

const fs = require('node:fs');
const path = require('node:path');
const { createCanvas } = require('@napi-rs/canvas');
const { writePsdBuffer, LayerCompCapturedInfo, SectionDividerType } = require('ag-psd');
const { assertAsciiName, drawTree } = require('./doc');
const { Plan } = require('./psPlan');

const ARTBOARD_GAP = 100;
const GUIDE_LAYOUTS = {
  web: { columns: 12, margin: 80, gutter: 24 },
  mobil: { columns: 4, margin: 20, gutter: 16 },
};

function shiftLayer(source, x, compList) {
  const { visibleIn, ...layer } = source;
  if (layer.left !== undefined) layer.left += x;
  if (layer.right !== undefined) layer.right += x;
  if (layer.text) {
    const transform = [...layer.text.transform];
    transform[4] += x;
    layer.text = { ...layer.text, transform };
  }
  if (layer.placedLayer) {
    const placed = layer.placedLayer;
    const shift = (transform) => transform.map((value, index) => index % 2 === 0 ? value + x : value);
    layer.placedLayer = {
      ...placed,
      transform: shift(placed.transform),
      ...(placed.nonAffineTransform && { nonAffineTransform: shift(placed.nonAffineTransform) }),
    };
  }
  if (visibleIn && compList.length > 0) {
    for (const name of visibleIn) {
      if (!compList.some((comp) => comp.name === name)) {
        throw new Error(`"${layer.name}" grubu tanimsiz comp kullaniyor: "${name}"`);
      }
    }
    layer.comps = {
      settings: compList.map(({ id, name }) => ({
        compList: [id],
        enabled: visibleIn.includes(name),
      })),
    };
    layer.hidden = !layer.comps.settings[0].enabled;
  }
  if (layer.children) layer.children = layer.children.map((child) => shiftLayer(child, x, compList));
  return layer;
}

function boardGuides({ left, right }, { columns, margin, gutter }) {
  const columnWidth = (right - left - 2 * margin - (columns - 1) * gutter) / columns;
  if (columnWidth <= 0) throw new Error('Artboard, kolon kilavuzu icin yeterince genis degil.');
  return Array.from({ length: columns }, (_, index) => {
    const start = left + margin + index * (columnWidth + gutter);
    return [start, start + columnWidth];
  }).flat().map((location) => ({ location, direction: 'vertical' }));
}

function renderArtboard(artboard, compId) {
  const { left, top, right, bottom } = artboard.artboard.rect;
  const canvas = createCanvas(right - left, bottom - top);
  const ctx = canvas.getContext('2d');
  ctx.translate(-left, -top);
  drawTree(ctx, artboard.children, compId);
  return canvas;
}

function writeOutput(filePath, data) {
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  fs.writeFileSync(filePath, data);
}

// Photoshop bu kaydin uzunlugunu 4 bayta tamamlar, ag-psd 2 bayta; 4'un kati olmayan kayit
// dosyanin acilmasini engeller. Kayit uzunlugu (origFXRefPoint ile) 147 + 49 * kayit + 13 * yazilan
// "enabled" bayttir. "enabled" yazilmayan kayit oncekinin degerini surdurdugu icin, ilk kayit ve
// degisimler disindakilerden uzunlugu tutturacak kadari yazilir.
function yazilacakGorunurlukler(durum) {
  const zorunlu = durum.map((deger, index) => index === 0 || deger !== durum[index - 1]);
  const istegeBagli = durum.map((_, index) => index).filter((index) => !zorunlu[index]);
  for (let ek = 0; ek <= istegeBagli.length; ek++) {
    const uzunluk = 147 + 49 * durum.length + 13 * (durum.length - istegeBagli.length + ek);
    if ((uzunluk + (uzunluk % 2)) % 4 === 0) {
      const secilen = new Set(istegeBagli.slice(0, ek));
      return zorunlu.map((yaz, index) => yaz || secilen.has(index));
    }
  }
  throw new Error('Comp kaydi 4 bayta hizalanamiyor.');
}

// durum: her comp icin, sonda da 0 numarali "son belge durumu" icin gorunurluk
function compKaydi(durum, compList) {
  const yazilan = yazilacakGorunurlukler(durum);
  return {
    originalEffectsReferencePoint: { x: 0, y: 0 },
    settings: [...compList.map(({ id }) => id), 0].map((compId, index) => ({
      ...(yazilan[index] && { enabled: durum[index] }),
      compList: [compId],
    })),
  };
}

// Photoshop kimlik ve comp kaydini grup sonu ayraclari dahil her katmanda tutar. ag-psd ayraclari
// kayitsiz yazar ve comp gecisi orada durur; bu yuzden agaci, dosyadaki sirali haline
// (ayrac, icerik, grup) burada aciyoruz.
function compKayitliKatmanlar(artboards, compList) {
  let sonKimlik = 1;
  const ac = (layers) => layers.flatMap(({ children, opened, comps, ...layer }) => {
    const durum = compList.map(({ id }) => (comps
      ? comps.settings.find((item) => item.compList.includes(id)).enabled
      : !layer.hidden));
    const kayitli = { ...layer, id: ++sonKimlik, comps: compKaydi([...durum, !layer.hidden], compList) };
    if (!children) return [kayitli];
    const ayrac = {
      name: '</Layer group>',
      id: ++sonKimlik,
      comps: compKaydi(Array(compList.length + 1).fill(true), compList),
      sectionDivider: { type: SectionDividerType.BoundingSectionDivider },
    };
    const type = opened === false ? SectionDividerType.ClosedFolder : SectionDividerType.OpenFolder;
    return [ayrac, ...ac(children), { ...kayitli, blendMode: 'normal', sectionDivider: { type, key: 'pass', subType: 0 } }];
  });
  return ac(artboards);
}

class CokluBelge {
  constructor({ guides, comps = [] }) {
    if (!Object.hasOwn(GUIDE_LAYOUTS, guides)) throw new Error(`Gecersiz kilavuz turu: "${guides}"`);
    this.guideLayout = GUIDE_LAYOUTS[guides];
    this.compList = comps.map((name, index) => {
      assertAsciiName(name);
      return { name, id: 3126102 + index * 16807, capturedInfo: LayerCompCapturedInfo.Visibility };
    });
    if (new Set(comps).size !== comps.length) throw new Error('Comp adlari benzersiz olmalidir.');
    this.boards = new Map();
  }

  // guides verilirse bu artboard belgenin genel kolon duzeni yerine onu kullanir
  artboard(name, docBuilder, { guides = null } = {}) {
    if (guides && !Object.hasOwn(GUIDE_LAYOUTS, guides)) throw new Error(`Gecersiz kilavuz turu: "${guides}"`);
    assertAsciiName(name);
    if (this.boards.has(name)) throw new Error(`Artboard adi zaten var: "${name}"`);
    this.boards.set(name, { builder: docBuilder, layout: guides ? GUIDE_LAYOUTS[guides] : this.guideLayout });
  }

  save({ psdPath, jpgler = {}, compJpgler = {} }) {
    if (this.boards.size === 0) throw new Error('Belge en az bir artboard icermelidir.');
    for (const name of Object.keys(jpgler)) {
      if (!this.boards.has(name)) throw new Error(`JPG icin artboard bulunamadi: "${name}"`);
    }
    for (const name of Object.keys(compJpgler)) {
      if (!this.compList.some((comp) => comp.name === name)) {
        throw new Error(`JPG icin comp bulunamadi: "${name}"`);
      }
    }

    const ad = path.basename(psdPath, '.psd');
    const plan = new Plan(path.join(path.dirname(psdPath), 'ps', ad));
    const panolar = [];
    const guides = [];
    const linkedFiles = new Map();
    const artboards = [];
    let imageResources;
    let x = 0;
    let height = 0;
    for (const [name, { builder, layout }] of this.boards) {
      const { psd } = builder.build({ render: false });
      imageResources ??= psd.imageResources;
      const rect = { left: x, top: 0, right: x + psd.width, bottom: psd.height };
      const board = boardGuides(rect, layout);
      panolar.push({
        ad: name, x, w: psd.width, h: psd.height, kilavuz: board.map(({ location }) => location),
        agac: plan.agac(psd.children, x, builder.components),
      });
      const guideIndices = board.map((_, index) => guides.length + index);
      guides.push(...board);
      for (const file of psd.linkedFiles ?? []) linkedFiles.set(file.id, file);
      artboards.push({
        name,
        opened: true,
        blendMode: 'pass through',
        artboard: { rect, guideIndices },
        // bolum gruplari kapali gelir: katman panelinde once sayfa yapisi okunur
        children: psd.children.map((child) => {
          const layer = shiftLayer(child, x, this.compList);
          return layer.children ? { ...layer, opened: false } : layer;
        }),
      });
      x = rect.right + ARTBOARD_GAP;
      height = Math.max(height, psd.height);
    }
    const firstComp = this.compList[0]?.id;
    const width = x - ARTBOARD_GAP;
    const sira = [...this.boards.keys()];
    plan.yaz({
      ad,
      w: width,
      h: height,
      artboard: true,
      panolar,
      comps: this.compList.map(({ name }) => name),
      jpgler: [
        ...Object.entries(jpgler).map(([name, yol]) => ({ ad: path.basename(yol), pano: sira.indexOf(name) })),
        ...Object.entries(compJpgler).map(([name, yol]) => ({ ad: path.basename(yol), pano: 0, comp: name })),
      ],
    });
    const canvas = createCanvas(width, height);
    const ctx = canvas.getContext('2d');
    const jpgs = new Map();
    for (const artboard of artboards) {
      const preview = renderArtboard(artboard, firstComp);
      ctx.drawImage(preview, artboard.artboard.rect.left, artboard.artboard.rect.top);
      if (Object.hasOwn(jpgler, artboard.name)) {
        jpgs.set(jpgler[artboard.name], preview.toBuffer('image/jpeg', 92));
      }
    }
    for (const { name, id } of this.compList) {
      if (Object.hasOwn(compJpgler, name)) {
        const preview = renderArtboard(artboards[0], id);
        jpgs.set(compJpgler[name], preview.toBuffer('image/jpeg', 92));
      }
    }
    const sirali = artboards.toReversed();
    const psd = {
      width,
      height,
      canvas,
      children: this.compList.length > 0 ? compKayitliKatmanlar(sirali, this.compList) : sirali,
      artboards: { count: artboards.length },
      linkedFiles: [...linkedFiles.values()],
      imageResources: {
        ...imageResources,
        gridAndGuidesInformation: { guides },
        ...(this.compList.length > 0 && {
          layerComps: { list: this.compList },
        }),
      },
    };
    writeOutput(psdPath, writePsdBuffer(psd, { noBackground: true }));
    for (const [jpgPath, jpg] of jpgs) writeOutput(jpgPath, jpg);
  }
}

module.exports = { CokluBelge };
