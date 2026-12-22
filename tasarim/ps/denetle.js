'use strict';

// Photoshop'un kurdugu PSD'yi planla karsilastirir: agac, ad, tur, yazi tipi, saydamlik, gorunurluk, comp, kilavuz.
// Kullanim: node tasarim/ps/denetle.js <psd klasoru> <plan klasoru> <ad>...

const fs = require('node:fs');
const path = require('node:path');
const { readPsd } = require('ag-psd');

const [psdKlasoru, planKlasoru, ...adlar] = process.argv.slice(2);
const TUR = { k: 'sekil', c: 'sekil', y: 'yazi', s: 'smart object', p: 'piksel', g: 'grup' };
const turu = (l) => (l.children ? 'grup' : l.text ? 'yazi' : l.placedLayer ? 'smart object' : l.vectorFill ? 'sekil' : 'piksel');
// Photoshop duz tirnagi tipografik tirnaga cevirir; bu fark sayilmaz
const duz = (s) => s.replace(/\r\n?|\u0003/g, '\n').replace(/[\u2018\u2019]/g, "'").replace(/[\u201c\u201d]/g, '"');
let toplam = 0;

for (const ad of adlar) {
  const hatalar = [];
  const say = {};
  const plan = JSON.parse(fs.readFileSync(path.join(planKlasoru, ad, 'plan.json'), 'utf8'));
  const psd = readPsd(fs.readFileSync(path.join(psdKlasoru, `${ad}.psd`)), {
    skipLayerImageData: true, skipCompositeImageData: true, skipThumbnail: true, skipLinkedFilesData: true,
  });

  const karsilastir = (beklenen, bulunan, yer) => {
    if (beklenen.length !== bulunan.length) hatalar.push(`${yer}: ${beklenen.length} oge beklenirken ${bulunan.length}`);
    beklenen.forEach((o, i) => {
      const l = bulunan[i];
      const k = `${yer}/${o.ad}`;
      if (!l || l.name !== o.ad) { hatalar.push(`${k}: yerinde "${l?.name}" var`); return; }
      say[TUR[o.t]] = (say[TUR[o.t]] ?? 0) + 1;
      if (turu(l) !== TUR[o.t]) hatalar.push(`${k}: ${TUR[o.t]} beklenirken ${turu(l)}`);
      if (Math.abs((l.opacity ?? 1) - o.o) > 0.004) hatalar.push(`${k}: saydamlik ${l.opacity} (beklenen ${o.o})`);
      const gizli = o.comps ? !o.comps.includes(plan.comps[0]) : Boolean(o.gizli);
      if (Boolean(l.hidden) !== gizli) hatalar.push(`${k}: ${l.hidden ? 'gizli' : 'gorunur'} kalmis`);
      if (o.t === 'y') {
        const font = (l.text.style?.font ?? l.text.styleRuns?.[0]?.style.font)?.name;
        const beklenenFont = o.f === 'Bahnschrift' ? 'Bahnschrift-Regular' : o.f;
        if (font !== beklenenFont) hatalar.push(`${k}: yazi tipi ${font} (beklenen ${beklenenFont})`);
        if (duz(l.text.text) !== duz(o.m)) hatalar.push(`${k}: metin farkli`);
      }
      if (o.t === 'g') karsilastir(o.c, l.children ?? [], k);
    });
  };

  if (plan.artboard) {
    // Photoshop panelinde sonra kurulan artboard ustte durur
    plan.panolar.forEach((p, i) => {
      const a = psd.children[i];
      const r = a?.artboard?.rect;
      if (a?.name !== p.ad) hatalar.push(`artboard ${p.ad}: yerinde "${a?.name}" var`);
      else if (r.left !== p.x || r.top !== 0 || r.right !== p.x + p.w || r.bottom !== p.h) hatalar.push(`artboard ${p.ad}: ${JSON.stringify(r)}`);
      karsilastir(p.agac, a?.children ?? [], p.ad);
    });
  } else karsilastir(plan.panolar[0].agac, psd.children, ad);

  if (psd.width !== plan.w || psd.height !== plan.h) hatalar.push(`olcu ${psd.width}x${psd.height} (beklenen ${plan.w}x${plan.h})`);
  const kilavuz = psd.imageResources.gridAndGuidesInformation?.guides?.length ?? 0;
  const beklenenKilavuz = plan.panolar.reduce((n, p) => n + (p.kilavuz?.length ?? 0), 0);
  if (kilavuz !== beklenenKilavuz) hatalar.push(`${kilavuz} kilavuz (beklenen ${beklenenKilavuz})`);
  const complar = (psd.imageResources.layerComps?.list ?? []).map((c) => c.name).join();
  if (complar !== (plan.comps ?? []).join()) hatalar.push(`comp listesi: ${complar}`);

  console.log(`${ad}: ${hatalar.length ? `${hatalar.length} HATA` : 'planla ayni'} ${JSON.stringify(say)}, kilavuz ${kilavuz}, comp ${complar || 'yok'}`);
  hatalar.slice(0, 15).forEach((h) => console.log(`  ${h}`));
  toplam += hatalar.length;
}
process.exitCode = toplam ? 1 : 0;
