'use strict';

const { COLORS, RADIUS, rgba } = require('./tokens');

// Sematik konum krokisi (kagit/murekkep tonlari, ayri katmanlar).
// Oge listesi: Lara Cad., arka sokak, klinik binasi (murekkep dolu, arti isareti),
// ana giris, arkada otopark girisi, durak isareti, kuzey oku, "Sematiktir, olceksizdir" notu.
function drawKroki(g, { x, y, w, h, name = 'sematik_kroki' }) {
  const sx = w / 737;
  const sy = h / 420;
  const px = (v) => Math.round(x + v * sx);
  const py = (v) => Math.round(y + v * sy);
  const sw = (v) => Math.round(v * sx);
  const sh = (v) => Math.round(v * sy);

  return g.group(name, (k) => {
    // 1. Zemin kagidi
    k.rect('kroki_zemini', {
      x,
      y,
      w,
      h,
      r: RADIUS.paper,
      fill: COLORS.paper,
      stroke: COLORS.lineStrong,
      strokeWidth: 1,
    });

    // 2. Yollar (Lara Caddesi, Arka Sokak ve iki yan baglanti sokagi)
    k.group('kroki_yollar', (yl) => {
      const roadFill = COLORS.bg;

      // Sol ve sag yan sokaklar (Arka Sokak ile Lara Caddesi arasinda biter; yazi alanlarina tasmez)
      const sideTop = py(96);
      const sideBot = py(298);
      const sideH = sideBot - sideTop;

      yl.rect('yan_sokak_sol', {
        x: px(76),
        y: sideTop,
        w: sw(36),
        h: sideH,
        fill: roadFill,
      });
      yl.line('yan_sokak_sol_kenar_1', {
        x1: px(76) + 0.5,
        y1: sideTop,
        x2: px(76) + 0.5,
        y2: sideBot,
        stroke: COLORS.line,
        strokeWidth: 1,
      });
      yl.line('yan_sokak_sol_kenar_2', {
        x1: px(112) + 0.5,
        y1: sideTop,
        x2: px(112) + 0.5,
        y2: sideBot,
        stroke: COLORS.line,
        strokeWidth: 1,
      });

      yl.rect('yan_sokak_sag', {
        x: px(624),
        y: sideTop,
        w: sw(36),
        h: sideH,
        fill: roadFill,
      });
      yl.line('yan_sokak_sag_kenar_1', {
        x1: px(624) + 0.5,
        y1: sideTop,
        x2: px(624) + 0.5,
        y2: sideBot,
        stroke: COLORS.line,
        strokeWidth: 1,
      });
      yl.line('yan_sokak_sag_kenar_2', {
        x1: px(660) + 0.5,
        y1: sideTop,
        x2: px(660) + 0.5,
        y2: sideBot,
        stroke: COLORS.line,
        strokeWidth: 1,
      });

      // Arka sokak (kuzeyde)
      yl.rect('arka_sokak_zemin', {
        x: x + 1,
        y: py(62),
        w: w - 2,
        h: sh(34),
        fill: roadFill,
      });
      yl.line('arka_sokak_ust_kenar', {
        x1: x + 1,
        y1: py(62) + 0.5,
        x2: x + w - 1,
        y2: py(62) + 0.5,
        stroke: COLORS.lineStrong,
        strokeWidth: 1,
      });
      yl.line('arka_sokak_alt_kenar', {
        x1: x + 1,
        y1: py(96) + 0.5,
        x2: x + w - 1,
        y2: py(96) + 0.5,
        stroke: COLORS.lineStrong,
        strokeWidth: 1,
      });
      yl.text('arka_sokak_etiket', {
        text: 'ARKA SOKAK',
        x: px(124),
        y: py(62),
        w: sw(160),
        h: sh(34),
        size: 11,
        lineHeight: 14,
        weight: 'bold',
        family: 'mono',
        tracking: 45,
        color: COLORS.inkSecondary,
        valign: 'middle',
      });

      // Lara Caddesi (guneyde ana cadde)
      yl.rect('lara_caddesi_zemin', {
        x: x + 1,
        y: py(298),
        w: w - 2,
        h: sh(64),
        fill: COLORS.paperAlt,
      });
      yl.line('lara_caddesi_ust_kenar', {
        x1: x + 1,
        y1: py(298) + 0.5,
        x2: x + w - 1,
        y2: py(298) + 0.5,
        stroke: COLORS.lineDark,
        strokeWidth: 1,
      });
      yl.line('lara_caddesi_alt_kenar', {
        x1: x + 1,
        y1: py(362) + 0.5,
        x2: x + w - 1,
        y2: py(362) + 0.5,
        stroke: COLORS.lineDark,
        strokeWidth: 1,
      });
      yl.line('lara_caddesi_serit', {
        x1: x + 16,
        y1: py(330) + 0.5,
        x2: x + w - 16,
        y2: py(330) + 0.5,
        stroke: rgba(COLORS.ink, 0.28),
        strokeWidth: 1,
        dash: [12, 8],
      });
      yl.text('lara_caddesi_etiket', {
        text: 'LARA CADDESİ',
        x: px(248),
        y: py(334),
        w: sw(240),
        h: sh(24),
        size: 12,
        lineHeight: 16,
        weight: 'bold',
        family: 'mono',
        tracking: 70,
        color: COLORS.ink,
        align: 'center',
        valign: 'middle',
      });
    }, { opened: false });

    // 3. Cevre parseller ve komsu yapilar (klinik binasini one cikarir)
    k.group('kroki_cevre_parseller', (cp) => {
      cp.rect('komsu_yapi_sol', {
        x: px(130),
        y: py(114),
        w: sw(104),
        h: sh(134),
        r: RADIUS.paper,
        fill: COLORS.paperAlt,
        stroke: COLORS.line,
        strokeWidth: 1,
      });
      cp.rect('komsu_yapi_sag', {
        x: px(502),
        y: py(114),
        w: sw(104),
        h: sh(134),
        r: RADIUS.paper,
        fill: COLORS.paperAlt,
        stroke: COLORS.line,
        strokeWidth: 1,
      });
      cp.rect('klinik_parsel_siniri', {
        x: px(252),
        y: py(102),
        w: sw(232),
        h: sh(186),
        r: RADIUS.paper,
        stroke: COLORS.line,
        strokeWidth: 1,
        dash: [4, 4],
      });
      cp.text('mahalle_etiket', {
        text: 'ŞİRİNYALI MAH.',
        x: px(16),
        y: py(18),
        w: sw(180),
        h: sh(22),
        size: 10.5,
        lineHeight: 14,
        weight: 'bold',
        family: 'mono',
        tracking: 40,
        color: COLORS.inkSecondary,
        valign: 'middle',
      });
    }, { opened: false });

    // 4. Arkada otopark alani ve arka sokaktan giris oku
    k.group('kroki_otopark', (op) => {
      const ox = px(268);
      const oy = py(106);
      const ow = sw(200);
      const oh = sh(44);

      op.rect('otopark_alani', {
        x: ox,
        y: oy,
        w: ow,
        h: oh,
        r: RADIUS.paper,
        fill: COLORS.bg,
        stroke: COLORS.lineStrong,
        strokeWidth: 1,
        dash: [4, 3],
      });

      // Park cizgileri (sol bolum)
      [1, 2, 3].forEach((i) => {
        const lx = ox + sw(36 + i * 16);
        op.line(`park_cizgi_${i}`, {
          x1: lx + 0.5,
          y1: oy + 6,
          x2: lx + 0.5,
          y2: oy + oh - 6,
          stroke: COLORS.line,
          strokeWidth: 1,
        });
      });

      // P isareti
      const pSize = 22;
      const pX = ox + 10;
      const pY = oy + Math.round((oh - pSize) / 2);
      op.rect('otopark_isaret_kutu', {
        x: pX,
        y: pY,
        w: pSize,
        h: pSize,
        r: RADIUS.paper,
        fill: COLORS.paper,
        stroke: COLORS.ink,
        strokeWidth: 1.2,
      });
      op.text('otopark_isaret_p', {
        text: 'P',
        x: pX,
        y: pY,
        w: pSize,
        h: pSize,
        size: 12,
        lineHeight: 14,
        weight: 'bold',
        family: 'mono',
        color: COLORS.ink,
        align: 'center',
        valign: 'middle',
      });

      // Arka sokaktan otoparka giren ok
      const arrowX = px(368);
      op.line('otopark_giris_cizgi', {
        x1: arrowX,
        y1: py(48),
        x2: arrowX,
        y2: py(122),
        stroke: COLORS.ink,
        strokeWidth: 1.8,
      });
      op.polyline('otopark_giris_ucu', {
        points: [
          [arrowX - 5, py(116)],
          [arrowX, py(123)],
          [arrowX + 5, py(116)],
        ],
        stroke: COLORS.ink,
        strokeWidth: 1.8,
      });

      op.text('otopark_giris_etiket', {
        text: 'OTOPARK GİRİŞİ',
        x: px(280),
        y: py(22),
        w: sw(176),
        h: sh(22),
        size: 11,
        lineHeight: 14,
        weight: 'bold',
        family: 'mono',
        tracking: 30,
        color: COLORS.ink,
        align: 'center',
        valign: 'middle',
      });
      op.text('otopark_not', {
        text: '2 saat ücretsiz',
        x: px(378),
        y: oy,
        w: sw(84),
        h: oh,
        size: 10.5,
        lineHeight: 14,
        color: COLORS.inkSecondary,
        align: 'right',
        valign: 'middle',
      });
    }, { opened: false });

    // 5. Klinik binasi (murekkep dolu, keskin tibbi arti isareti)
    k.group('kroki_klinik_binasi', (kb) => {
      const bx = px(268);
      const by = py(158);
      const bw = sw(200);
      const bh = sh(96);

      kb.rect('bina_govde', {
        x: bx,
        y: by,
        w: bw,
        h: bh,
        r: RADIUS.paper,
        fill: COLORS.ink,
      });

      // Keskin arti isareti (kagit renginde)
      const crossSize = Math.round(Math.min(bw, bh) * 0.34);
      const arm = Math.max(4, Math.round(crossSize * 0.24));
      const cx = bx + 20 + Math.round(crossSize / 2);
      const cy = by + Math.round(bh / 2);

      kb.rect('bina_arti_dikey', {
        x: cx - Math.round(arm / 2),
        y: cy - Math.round(crossSize / 2),
        w: arm,
        h: crossSize,
        fill: COLORS.paper,
      });
      kb.rect('bina_arti_yatay', {
        x: cx - Math.round(crossSize / 2),
        y: cy - Math.round(arm / 2),
        w: crossSize,
        h: arm,
        fill: COLORS.paper,
      });

      const tx = cx + Math.round(crossSize / 2) + 14;
      const tw = bx + bw - tx - 12;
      kb.text('bina_adi', {
        text: 'AKILLI KLİNİK',
        x: tx,
        y: by + Math.round(bh * 0.28),
        w: tw,
        size: 14,
        lineHeight: 17,
        weight: 'bold',
        family: 'display',
        color: COLORS.paper,
      });
      kb.text('bina_no', {
        text: 'No: 142 · 4 Kat',
        x: tx,
        y: by + Math.round(bh * 0.54),
        w: tw,
        size: 11,
        lineHeight: 15,
        family: 'mono',
        color: COLORS.inkOnDarkMuted,
      });
    }, { opened: false });

    // 6. Ana giris (cadde tarafinda)
    k.group('kroki_ana_giris', (ag) => {
      const gx = px(368);
      ag.line('ana_giris_cizgi', {
        x1: gx,
        y1: py(294),
        x2: gx,
        y2: py(260),
        stroke: COLORS.ink,
        strokeWidth: 2,
      });
      ag.polyline('ana_giris_ucu', {
        points: [
          [gx - 5, py(267)],
          [gx, py(259)],
          [gx + 5, py(267)],
        ],
        stroke: COLORS.ink,
        strokeWidth: 2,
      });
      ag.text('ana_giris_etiket', {
        text: 'ANA GİRİŞ',
        x: gx + 12,
        y: py(268),
        w: sw(108),
        h: sh(20),
        size: 11,
        lineHeight: 14,
        weight: 'bold',
        family: 'mono',
        tracking: 30,
        color: COLORS.ink,
        valign: 'middle',
      });
    }, { opened: false });

    // 7. Durak isareti (Lara Caddesi kaldirim kenari)
    k.group('kroki_durak', (dr) => {
      const dx = px(130);
      const dy = py(268);
      const dSize = 22;

      dr.rect('durak_kutu', {
        x: dx,
        y: dy,
        w: dSize,
        h: dSize,
        r: RADIUS.paper,
        fill: COLORS.ink,
      });
      dr.text('durak_harf', {
        text: 'D',
        x: dx,
        y: dy,
        w: dSize,
        h: dSize,
        size: 12,
        lineHeight: 14,
        weight: 'bold',
        family: 'mono',
        color: COLORS.paper,
        align: 'center',
        valign: 'middle',
      });
      dr.line('durak_baglanti', {
        x1: dx + Math.round(dSize / 2),
        y1: dy + dSize,
        x2: dx + Math.round(dSize / 2),
        y2: py(298),
        stroke: COLORS.ink,
        strokeWidth: 1.2,
      });
      dr.text('durak_etiket', {
        text: 'Otobüs durağı',
        x: dx + dSize + 8,
        y: dy,
        w: sw(116),
        h: dSize,
        size: 11.5,
        lineHeight: 15,
        weight: 'semibold',
        color: COLORS.ink,
        valign: 'middle',
      });
    }, { opened: false });

    // 8. Kuzey oku (sag ust kose)
    k.group('kroki_kuzey_oku', (ko) => {
      const nx = px(698);
      const topY = py(14);
      const arrowTop = py(28);
      const arrowBot = py(52);

      ko.text('kuzey_harf', {
        text: 'K',
        x: nx - 12,
        y: topY,
        w: 24,
        h: 14,
        size: 11,
        lineHeight: 13,
        weight: 'bold',
        family: 'mono',
        color: COLORS.ink,
        align: 'center',
        valign: 'middle',
      });
      ko.line('kuzey_govde', {
        x1: nx,
        y1: arrowBot,
        x2: nx,
        y2: arrowTop,
        stroke: COLORS.ink,
        strokeWidth: 1.5,
      });
      ko.polyline('kuzey_ucu', {
        points: [
          [nx - 5, arrowTop + 7],
          [nx, arrowTop],
          [nx + 5, arrowTop + 7],
        ],
        stroke: COLORS.ink,
        strokeWidth: 1.5,
      });
    }, { opened: false });

    // 9. Alt bilgi ve "Sematiktir, olceksizdir" notu
    k.group('kroki_olcek_notu', (on) => {
      on.text('konum_alt_ozet', {
        text: 'Lara Cad. No: 142 · Muratpaşa / Antalya',
        x: px(16),
        y: py(380),
        w: sw(360),
        h: sh(22),
        size: 11.5,
        lineHeight: 15,
        color: COLORS.inkSecondary,
        valign: 'middle',
      });
      on.text('olcek_notu', {
        text: 'Şematiktir, ölçeksizdir.',
        x: x + w - sw(236),
        y: py(380),
        w: sw(220),
        h: sh(22),
        size: 11,
        lineHeight: 15,
        family: 'mono',
        color: COLORS.inkSecondary,
        align: 'right',
        valign: 'middle',
      });
    }, { opened: false });
  });
}

module.exports = { drawKroki };
