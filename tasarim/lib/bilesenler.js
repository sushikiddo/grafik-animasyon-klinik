'use strict';

const { createHash } = require('node:crypto');
const { COLORS, FLOORS, RADIUS } = require('./tokens');

const BUTON_STIL = {
  birincil: {
    normal: { fill: COLORS.ink, stroke: null, textColor: COLORS.paper },
    hover: { fill: COLORS.inkSecondary, stroke: null, textColor: COLORS.paper },
    pasif: { fill: COLORS.paperAlt, stroke: null, textColor: COLORS.inkSecondary },
  },
  ikincil: {
    normal: { fill: COLORS.bg, stroke: COLORS.ink, textColor: COLORS.ink },
    hover: { fill: COLORS.paperAlt, stroke: COLORS.ink, textColor: COLORS.ink },
    pasif: { fill: COLORS.paper, stroke: COLORS.lineStrong, textColor: COLORS.inkSecondary },
  },
};

function bilesen(ad, w, h, icerik, ciz) {
  const ozet = createHash('sha256').update(JSON.stringify([ad, w, h, icerik])).digest('hex');
  return { key: `${ad}_${ozet.slice(0, 24)}`, w, h, ciz };
}

function butonBileseni({
  tur = 'birincil',
  durum = 'normal',
  etiket = '',
  w,
  h = 48,
  fontSize = 14,
  icon = null,
}) {
  if (!Object.hasOwn(BUTON_STIL, tur) || !Object.hasOwn(BUTON_STIL[tur], durum)) {
    throw new RangeError(`Gecersiz buton stili: ${tur}/${durum}`);
  }
  const stil = { ...BUTON_STIL[tur][durum] };
  const r = RADIUS.btn;
  return bilesen(`buton_${tur}_${durum}`, w, h, [etiket, fontSize, icon, stil, r], (g) => {
    const kutu = { x: 0, y: 0, w, h, r, fill: stil.fill, stroke: stil.stroke, strokeWidth: 1.5 };
    if (etiket) {
      g.button('buton_govdesi', { ...kutu, label: etiket, textColor: stil.textColor, fontSize, icon });
      return;
    }
    g.rect('buton_yuzeyi', kutu);
    if (icon) {
      const size = Math.min(18, w, h);
      g.icon('buton_ikonu', {
        icon,
        x: (w - size) / 2,
        y: (h - size) / 2,
        size,
        color: stil.textColor,
      });
    }
  });
}

function katRozeti({ kat, w = 30, h = 24 }) {
  if (!Object.hasOwn(FLOORS, kat)) {
    throw new RangeError(`Gecersiz kat kodu: ${kat}`);
  }
  const { code, color, textColor } = FLOORS[kat];
  const r = RADIUS.paper;
  return bilesen(`kat_rozeti_${kat}`, w, h, [code, color, textColor, r], (g) => {
    g.rect('rozet_zemini', { x: 0, y: 0, w, h, r, fill: color });
    g.text('kat_kodu', {
      text: code,
      x: 0,
      y: 0,
      w,
      h,
      size: 12,
      lineHeight: 14,
      weight: 'bold',
      family: 'mono',
      color: textColor,
      align: 'center',
      valign: 'middle',
    });
  });
}

function logo({ size = 36, ters = false } = {}) {
  return bilesen('klinik_logosu', size, size, [ters], (g) => {
    g.logoMark('logo_isareti', { x: 0, y: 0, size, inverted: ters });
  });
}

function girdi({ tur, durum, etiket, w, h = 48 }) {
  if (!['metin', 'secim', 'onay'].includes(tur) || !['normal', 'odak', 'secili'].includes(durum)) {
    throw new RangeError(`Gecersiz girdi stili: ${tur}/${durum}`);
  }
  const secili = durum === 'secili';
  const onay = tur === 'onay';
  const stroke = durum === 'normal' ? COLORS.lineDark : COLORS.ink;
  const strokeWidth = durum === 'odak' ? 2 : 1;
  const fill = onay && secili ? COLORS.ink : secili ? COLORS.paperAlt : COLORS.paper;
  const textColor = durum === 'normal' && !onay ? COLORS.inkSecondary : COLORS.ink;
  const r = RADIUS.paper;
  return bilesen(`girdi_${tur}_${durum}`, w, h, [etiket, fill, stroke, textColor, r], (g) => {
    const xMetin = onay ? 32 : 12;
    const yOrta = h / 2;
    if (onay) {
      const y = yOrta - 10;
      g.rect('onay_kutusu', { x: 0, y, w: 20, h: 20, r, fill, stroke, strokeWidth });
      if (secili) {
        g.polyline('onay_isareti', {
          points: [[4, y + 10], [8, y + 14], [16, y + 6]],
          stroke: COLORS.paper,
          strokeWidth: 1.5,
        });
      }
    } else {
      g.rect('girdi_yuzeyi', { x: 0, y: 0, w, h, r, fill, stroke, strokeWidth });
      if (tur === 'secim') {
        g.polyline('secim_oku', {
          points: [[w - 24, yOrta - 3], [w - 19, yOrta + 2], [w - 14, yOrta - 3]],
          stroke: COLORS.ink,
          strokeWidth: 1.5,
        });
      }
    }
    g.text('girdi_etiketi', {
      text: etiket,
      x: xMetin,
      y: 0,
      w: w - xMetin - (tur === 'secim' ? 34 : 12),
      h,
      size: 14,
      lineHeight: 18,
      color: textColor,
      valign: 'middle',
    });
  });
}

module.exports = { BUTON_STIL, butonBileseni, katRozeti, logo, girdi };
