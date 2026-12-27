'use strict';

const { COLORS, FLOORS, CLINIC, RADIUS, SPACE } = require('./lib/tokens');
const { DocBuilder } = require('./lib/doc');
const { place3dRender } = require('./lib/assets3d');
const { butonBileseni, katRozeti } = require('./lib/bilesenler');
const { addMobileStatusBar, drawMobileHomeIndicator } = require('./mobil');

// ---------------------------------------------------------------------------
// Mobil ekran 3: Randevu detayi (390x844, tek kolon, dokunma >= 44, metin >= 12)
// ---------------------------------------------------------------------------

function buildMobilRandevuDoc(assets3d = null) {
  const W = SPACE.mobileWidth;    // 390
  const H = SPACE.mobileHeight;   // 844
  const M = SPACE.mobileMargin;   // 20
  const CW = SPACE.mobileContent; // 350

  const doc = new DocBuilder(W, H, { background: COLORS.bg });

  // -------------------------------------------------------------------------
  // 01. DURUM CUBUGU (0..40)
  // -------------------------------------------------------------------------
  addMobileStatusBar(doc);

  // -------------------------------------------------------------------------
  // 02. UST BAR (40..96) — 44x44 geri dugmesi + baslik + sira no
  // -------------------------------------------------------------------------
  doc.section('02_ust_bar', (g) => {
    g.rect('zemin_pembe', { x: 0, y: 40, w: W, h: 57, fill: COLORS.hero });
    const backSize = 44;
    const backY = 46;
    g.group('buton_geri', (bb) => {
      bb.rect('cerceve', {
        x: M,
        y: backY,
        w: backSize,
        h: backSize,
        r: RADIUS.paper,
        fill: COLORS.paper,
        stroke: COLORS.lineStrong,
        strokeWidth: 1,
      });
      bb.icon('ikon_geri', {
        icon: 'chevronLeft',
        x: M + 12,
        y: backY + 12,
        size: 20,
        color: COLORS.ink,
        strokeWidth: 1.6,
      });
    }, { opened: false });

    g.text('sayfa_baslik', {
      text: 'Randevu Detayı',
      x: M + backSize + 12,
      y: backY,
      w: 200,
      h: backSize,
      size: 19,
      lineHeight: 22,
      weight: 'bold',
      family: 'display',
      tracking: -8,
      color: COLORS.ink,
      valign: 'middle',
    });

    g.text('sira_no', {
      text: 'SIRA: 14',
      x: W - M - 86,
      y: backY,
      w: 86,
      h: backSize,
      size: 12,
      lineHeight: 15,
      weight: 'bold',
      family: 'mono',
      color: COLORS.ink,
      align: 'right',
      valign: 'middle',
    });

    g.line('alt_cizgi', {
      x1: M,
      y1: 96.5,
      x2: W - M,
      y2: 96.5,
      stroke: COLORS.lineStrong,
      strokeWidth: 1,
    });
  });

  // -------------------------------------------------------------------------
  // 03. RANDEVU OZET KAGIDI (108..260) — tarih, saat, hekim, K2, Oda 204
  // -------------------------------------------------------------------------
  doc.section('03_randevu_ozet', (g) => {
    const ty = 108;
    const th = 152;
    const padX = M + 16;
    const rightX = W - M - 16;

    g.rect('ozet_zemini', {
      x: M,
      y: ty,
      w: CW,
      h: th,
      r: RADIUS.paper,
      fill: COLORS.paper,
      stroke: COLORS.lineStrong,
      strokeWidth: 1,
    });
    g.rect('kat_seridi_K2', {
      x: M,
      y: ty,
      w: CW,
      h: 4,
      r: [RADIUS.paper, RADIUS.paper, 0, 0],
      fill: FLOORS.K2.color,
    });

    g.text('randevu_tarih', {
      text: CLINIC.todayLabel,
      x: padX,
      y: ty + 14,
      w: 224,
      size: 19,
      lineHeight: 23,
      weight: 'bold',
      family: 'display',
      tracking: -6,
      color: COLORS.ink,
    });
    g.text('randevu_saat', {
      text: '13:30',
      x: rightX - 92,
      y: ty + 14,
      w: 92,
      size: 19,
      lineHeight: 23,
      weight: 'bold',
      family: 'mono',
      color: COLORS.ink,
      align: 'right',
    });

    g.text('bolum_hekim', {
      text: 'Kardiyoloji · Uzm. Dr. Mehmet Özkan',
      x: padX,
      y: ty + 44,
      w: CW - 32,
      size: 14,
      lineHeight: 18,
      weight: 'semibold',
      color: COLORS.ink,
    });

    g.line('ic_cizgi', {
      x1: padX,
      y1: ty + 72.5,
      x2: rightX,
      y2: ty + 72.5,
      stroke: COLORS.line,
      strokeWidth: 1,
    });

    // Ortak akilli K2 kat rozeti (web ve mobil ana ekranla ayni 30x24 bilesen)
    g.akilli('kat_rozeti_K2', katRozeti({ kat: 'K2', w: 30, h: 24 }), {
      x: padX,
      y: ty + 84,
    });
    g.text('oda_kodu', {
      text: '2. Kat · Oda 204',
      x: padX + 40,
      y: ty + 82,
      w: 180,
      size: 14,
      lineHeight: 18,
      weight: 'bold',
      family: 'mono',
      color: COLORS.ink,
    });
    g.text('ekg_kayit_bilgi', {
      text: 'EKG / efor: 205 · Kayıt: Z01',
      x: padX + 40,
      y: ty + 102,
      w: 268,
      size: 12,
      lineHeight: 16,
      color: COLORS.inkSecondary,
    });

    g.text('sure_notu', {
      text: 'Tahmini muayene süresi: 20–25 dk',
      x: padX,
      y: ty + 126,
      w: CW - 32,
      size: 12,
      lineHeight: 16,
      family: 'mono',
      color: COLORS.inkSecondary,
    });
  }, { layerColor: 'blue' });

  // -------------------------------------------------------------------------
  // 04. KAT PLANI RENDER'I (274..528) — kat-2-rota-mobil
  // -------------------------------------------------------------------------
  doc.section('04_kat_plani', (g) => {
    const startY = 274;
    g.text('bolum_baslik', {
      text: '2. KAT YOL TARİFİ',
      x: M,
      y: startY,
      w: 170,
      size: 12,
      lineHeight: 15,
      weight: 'bold',
      family: 'mono',
      tracking: 25,
      color: COLORS.inkSecondary,
    });
    g.text('mesafe_ozet', {
      text: 'ASANSÖR → 204 · 35 m',
      x: W - M - 180,
      y: startY,
      w: 180,
      size: 12,
      lineHeight: 15,
      weight: 'bold',
      family: 'mono',
      color: COLORS.ink,
      align: 'right',
    });

    const boxY = startY + 22; // 296
    const boxH = 190;
    g.rect('harita_cerceve', {
      x: M,
      y: boxY,
      w: CW,
      h: boxH,
      r: RADIUS.paper,
      fill: COLORS.paper,
      stroke: COLORS.lineStrong,
      strokeWidth: 1,
    });

    const plan = place3dRender(g, assets3d, 'kat-2-rota-mobil', {
      x: M + 4,
      y: boxY + 4,
      w: CW - 8,
      h: boxH - 8,
      layerName: '3d_kat_2_rota_mobil',
      compact: true,
    });

    const ptElev = plan.point('asansor');
    const pt204 = plan.point('oda_204');
    g.circle('nokta_asansor', {
      cx: ptElev.x,
      cy: ptElev.y,
      r: 4,
      fill: COLORS.ink,
      stroke: COLORS.paper,
      strokeWidth: 1.5,
    });
    g.circle('nokta_oda_204', {
      cx: pt204.x,
      cy: pt204.y,
      r: 4.5,
      fill: FLOORS.K2.color,
      stroke: COLORS.paper,
      strokeWidth: 1.5,
    });

    g.text('rota_aciklama', {
      text: 'Kuzey-batı asansöründen 2. kata çıkın, koridor boyunca 35 m ilerleyin; Oda 204 sağdadır.',
      x: M,
      y: boxY + boxH + 10,
      w: CW,
      size: 12,
      lineHeight: 16,
      color: COLORS.inkSecondary,
    });
  }, { layerColor: 'blue' });

  // -------------------------------------------------------------------------
  // 05. HAZIRLIK LISTESI (542..694) — govde >= 14 px
  // -------------------------------------------------------------------------
  doc.section('05_hazirlik_listesi', (g) => {
    const startY = 542;
    g.text('bolum_baslik', {
      text: 'MUAYENEYE HAZIRLIK',
      x: M,
      y: startY,
      w: CW,
      size: 12,
      lineHeight: 15,
      weight: 'bold',
      family: 'mono',
      tracking: 30,
      color: COLORS.inkSecondary,
    });

    const listY = startY + 20; // 562
    const rowH = 44;
    g.line('ust_cizgi', {
      x1: M,
      y1: listY + 0.5,
      x2: W - M,
      y2: listY + 0.5,
      stroke: COLORS.lineStrong,
      strokeWidth: 1,
    });

    const items = [
      { num: '01', text: '15 dk önce kimliğinizle Z01 danışmaya uğrayın.' },
      { num: '02', text: 'Düzenli kullandığınız ilaç listesini getirin.' },
      { num: '03', text: 'Eski EKG ve tahlil belgelerinizi yanınıza alın.' },
    ];

    items.forEach((it, idx) => {
      const ry = listY + idx * rowH;
      g.group(`hazirlik_${it.num}`, (hg) => {
        hg.text('numara', {
          text: it.num,
          x: M,
          y: ry,
          w: 28,
          h: rowH,
          size: 12,
          lineHeight: 16,
          weight: 'bold',
          family: 'mono',
          color: COLORS.inkSecondary,
          valign: 'middle',
        });
        hg.text('metin', {
          text: it.text,
          x: M + 30,
          y: ry,
          w: CW - 30,
          h: rowH,
          size: 14,
          lineHeight: 18,
          color: COLORS.ink,
          valign: 'middle',
        });
        hg.line('alt_cizgi', {
          x1: M,
          y1: ry + rowH + 0.5,
          x2: W - M,
          y2: ry + rowH + 0.5,
          stroke: idx === items.length - 1 ? COLORS.lineStrong : COLORS.line,
          strokeWidth: 1,
        });
      }, { opened: false });
    });
  }, { layerColor: 'green' });

  // -------------------------------------------------------------------------
  // 06. EYLEM DUGMELERI (708..844) — birincil + ikincil 48 px akilli dugmeler
  // -------------------------------------------------------------------------
  doc.section('06_eylem_dugmeleri', (g) => {
    g.akilli('buton_yol_tarifini_baslat', butonBileseni({
      tur: 'birincil',
      durum: 'normal',
      etiket: 'Yol tarifini başlat',
      w: CW,
      h: 48,
      fontSize: 14,
      icon: 'navigation',
    }), { x: M, y: 708 });

    g.akilli('buton_randevuyu_ertele', butonBileseni({
      tur: 'ikincil',
      durum: 'normal',
      etiket: 'Randevuyu ertele',
      w: CW,
      h: 48,
      fontSize: 14,
      icon: 'calendar',
    }), { x: M, y: 766 });

    drawMobileHomeIndicator(g);
  }, { layerColor: 'gray' });

  return doc;
}

module.exports = { buildMobilRandevuDoc };
