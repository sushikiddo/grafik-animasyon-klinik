'use strict';

const { FLOORS, RADIUS, rgba } = require('./tokens');

// Hastane yonlendirme diliyle kapi tabelasi bileseni:
// kat renginde kare, ustte kucuk Consolas kat kodu, altta buyuk Bahnschrift oda no.
function kapiTabelasiBileseni({ kat, oda, w = 85, h = w }) {
  if (!Object.hasOwn(FLOORS, kat)) {
    throw new RangeError(`Gecersiz kat kodu: ${kat}`);
  }
  const odaMetin = String(oda).trim();
  if (!odaMetin) {
    throw new RangeError('Oda numarasi bos olamaz.');
  }

  const floor = FLOORS[kat];
  const width = Math.round(w);
  const height = Math.round(h);
  const odaKey = odaMetin.replace(/[^A-Za-z0-9]/g, '_');
  const key = `kapi_tabelasi_${kat}_${odaKey}_${width}x${height}`;

  const base = Math.min(width, height);
  const padX = Math.max(8, Math.round(width * 0.13));
  const topPad = Math.max(6, Math.round(height * 0.08));
  const codeH = Math.round(height * 0.22);
  const codeSize = Math.max(12, Math.round(base * 0.135));
  const divY = topPad + codeH + Math.round(height * 0.03);
  const roomTop = divY + Math.round(height * 0.05);
  const bottomPad = Math.max(6, Math.round(height * 0.07));
  const roomH = Math.max(20, height - bottomPad - roomTop);
  const roomScale = odaMetin.length > 3 ? 0.30 : 0.39;
  const roomSize = Math.max(18, Math.round(base * roomScale));

  return {
    key,
    w: width,
    h: height,
    ciz(g) {
      g.rect('tabela_zemini', {
        x: 0,
        y: 0,
        w: width,
        h: height,
        r: RADIUS.paper,
        fill: floor.color,
      });

      g.text('kat_kodu', {
        text: floor.code,
        x: 0,
        y: topPad,
        w: width,
        h: codeH,
        size: codeSize,
        lineHeight: codeSize + 2,
        weight: 'bold',
        family: 'mono',
        tracking: 45,
        color: floor.textColor,
        align: 'center',
        valign: 'middle',
      });

      g.line('yatay_ayirici', {
        x1: padX,
        y1: divY + 0.5,
        x2: width - padX,
        y2: divY + 0.5,
        stroke: rgba(floor.textColor, 0.32),
        strokeWidth: 1,
      });

      g.text('oda_numarasi', {
        text: odaMetin,
        x: 0,
        y: roomTop,
        w: width,
        h: roomH,
        size: roomSize,
        lineHeight: roomSize + 2,
        weight: 'bold',
        family: 'display',
        tracking: -10,
        color: floor.textColor,
        align: 'center',
        valign: 'middle',
      });
    },
  };
}

function drawKapiTabelasi(g, name, { kat, oda, x, y, w = 85, h = w }) {
  return g.akilli(name, kapiTabelasiBileseni({ kat, oda, w, h }), { x, y });
}

module.exports = {
  kapiTabelasiBileseni,
  drawKapiTabelasi,
};
