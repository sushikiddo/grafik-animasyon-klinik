'use strict';

const { COLORS, FLOORS, CLINIC, RADIUS, SPACE } = require('./lib/tokens');
const { DocBuilder } = require('./lib/doc');
const { place3dRender } = require('./lib/assets3d');
const { katRozeti } = require('./lib/bilesenler');

// ---------------------------------------------------------------------------
// Ortak mobil yardimcilar (uc mobil ekranda paylasilir)
// ---------------------------------------------------------------------------

function addMobileStatusBar(doc) {
  doc.section('01_durum_cubugu', (g) => {
    g.rect('zemin_pembe', { x: 0, y: 0, w: SPACE.mobileWidth, h: 40, fill: COLORS.hero });
    g.text('saat', {
      text: '09:41',
      x: 24,
      y: 10,
      h: 22,
      size: 12.5,
      lineHeight: 15,
      weight: 'bold',
      family: 'mono',
      color: COLORS.ink,
      valign: 'middle',
    });
    g.icon('ikon_sinyal', { icon: 'signal', x: 304, y: 14, size: 14, color: COLORS.ink, strokeWidth: 1.5 });
    g.icon('ikon_wifi', { icon: 'wifi', x: 324, y: 14, size: 14, color: COLORS.ink, strokeWidth: 1.6 });
    g.icon('ikon_pil', { icon: 'battery', x: 344, y: 13, size: 17, color: COLORS.ink, strokeWidth: 1.5 });
  }, { layerColor: 'gray' });
}

function drawMobileHomeIndicator(g) {
  g.rect('ana_ekran_cubugu', {
    x: (SPACE.mobileWidth - 112) / 2,
    y: SPACE.mobileHeight - 10,
    w: 112,
    h: 3,
    r: 1.5,
    fill: COLORS.ink,
    opacity: 0.25,
  });
}

function addMobileBottomBar(doc, { activeTab = 'ana_sayfa' } = {}) {
  const W = SPACE.mobileWidth;
  const H = SPACE.mobileHeight;
  const barY = 764;
  const barH = H - barY; // 80

  doc.section('06_alt_menu', (g) => {
    g.rect('arkaplan', {
      x: 0,
      y: barY,
      w: W,
      h: barH,
      fill: COLORS.bg,
    });
    g.line('ust_cizgi', {
      x1: 0,
      y1: barY + 0.5,
      x2: W,
      y2: barY + 0.5,
      stroke: COLORS.lineStrong,
      strokeWidth: 1,
    });

    const tabs = [
      { slug: 'ana_sayfa', icon: 'home', label: 'Ana sayfa' },
      { slug: 'randevular', icon: 'calendar', label: 'Randevular' },
      { slug: 'sonuclar', icon: 'flask', label: 'Sonuçlar' },
      { slug: 'profil', icon: 'user', label: 'Profil' },
    ];

    const tabW = W / tabs.length;
    tabs.forEach((tab, i) => {
      const isActive = tab.slug === activeTab;
      const tx = i * tabW;
      const cx = tx + tabW / 2;
      g.group(`sekme_${tab.slug}`, (t) => {
        if (isActive) {
          t.rect('aktif_cizgi', {
            x: cx - 18,
            y: barY,
            w: 36,
            h: 2,
            fill: COLORS.ink,
          });
        }
        t.icon('ikon', {
          icon: tab.icon,
          x: cx - 9,
          y: barY + 13,
          size: 18,
          color: isActive ? COLORS.ink : COLORS.inkSecondary,
          strokeWidth: isActive ? 1.8 : 1.4,
        });
        t.text('etiket', {
          text: tab.label,
          x: tx,
          y: barY + 37,
          w: tabW,
          size: 12,
          lineHeight: 15,
          weight: isActive ? 'semibold' : 'regular',
          color: isActive ? COLORS.ink : COLORS.inkSecondary,
          align: 'center',
        });
      }, { opened: false });
    });

    drawMobileHomeIndicator(g);
  }, { layerColor: 'gray' });
}

// ---------------------------------------------------------------------------
// Mobil ekran 1: Ana ekran (390x844, tek kolon, dokunma >= 44, metin >= 12)
// ---------------------------------------------------------------------------

function buildMobileDoc(assets3d = null) {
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
  // 02. UST BAR (40..98) — solda 44x44 hamburger, sagda 44x44 bildirim
  // -------------------------------------------------------------------------
  doc.section('02_ust_bar', (g) => {
    g.rect('zemin_pembe', { x: 0, y: 40, w: W, h: 59, fill: COLORS.hero });
    const btnSize = 44;
    const btnY = 47;

    // Sol: hamburger dugmesi (44x44 dokunma alani)
    g.group('buton_menu_ac', (mb) => {
      mb.rect('cerceve', {
        x: M,
        y: btnY,
        w: btnSize,
        h: btnSize,
        r: RADIUS.paper,
        fill: COLORS.paper,
        stroke: COLORS.lineStrong,
        strokeWidth: 1,
      });
      mb.icon('ikon_menu', {
        icon: 'menu',
        x: M + 12,
        y: btnY + 12,
        size: 20,
        color: COLORS.ink,
        strokeWidth: 1.6,
      });
    }, { opened: false });

    // Orta: selamlama + ornek gun (tek kaynak tokens.js)
    g.text('selamlama', {
      text: 'Merhaba Ayşe',
      x: M + btnSize + 12,
      y: 47,
      w: CW - btnSize * 2 - 24,
      size: 20,
      lineHeight: 24,
      weight: 'bold',
      family: 'display',
      tracking: -8,
      color: COLORS.ink,
    });
    g.text('tarih', {
      text: CLINIC.todayLabel,
      x: M + btnSize + 12,
      y: 73,
      w: CW - btnSize * 2 - 24,
      size: 12,
      lineHeight: 15,
      family: 'mono',
      color: COLORS.ink,
    });

    // Sag: bildirim dugmesi (44x44 dokunma alani)
    const bellX = W - M - btnSize;
    g.group('buton_bildirim', (b) => {
      b.rect('cerceve', {
        x: bellX,
        y: btnY,
        w: btnSize,
        h: btnSize,
        r: RADIUS.paper,
        fill: COLORS.paper,
        stroke: COLORS.lineStrong,
        strokeWidth: 1,
      });
      b.icon('ikon_zil', {
        icon: 'bell',
        x: bellX + 12,
        y: btnY + 12,
        size: 20,
        color: COLORS.ink,
        strokeWidth: 1.5,
      });
      b.rect('okunmamis_isaret', {
        x: bellX + 31,
        y: btnY + 10,
        w: 4,
        h: 4,
        r: 0,
        fill: COLORS.ink,
      });
    }, { opened: false });

    g.line('alt_cizgi', {
      x1: M,
      y1: 98.5,
      x2: W - M,
      y2: 98.5,
      stroke: COLORS.lineStrong,
      strokeWidth: 1,
    });
  });

  // -------------------------------------------------------------------------
  // 03. RANDEVU FISI (108..438)
  // -------------------------------------------------------------------------
  doc.section('03_randevu_fisi', (g) => {
    const ty = 108;
    const th = 330;
    const tearY = 270;
    const padX = M + 16; // 36
    const rightX = W - M - 16; // 354

    g.rect('fis_zemini', {
      x: M,
      y: ty,
      w: CW,
      h: th,
      r: RADIUS.paper,
      fill: COLORS.paper,
      stroke: COLORS.lineStrong,
      strokeWidth: 1,
    });

    // Ust kenarda K2 kat rengi serit
    g.rect('kat_seridi_K2', {
      x: M,
      y: ty,
      w: CW,
      h: 4,
      r: [RADIUS.paper, RADIUS.paper, 0, 0],
      fill: FLOORS.K2.color,
    });

    g.text('fis_baslik', {
      text: 'SIRADAKİ RANDEVU',
      x: padX,
      y: ty + 14,
      w: 190,
      size: 12,
      lineHeight: 15,
      weight: 'bold',
      family: 'mono',
      tracking: 30,
      color: COLORS.inkSecondary,
    });
    g.text('sira_no', {
      text: 'SIRA: 14',
      x: rightX - 96,
      y: ty + 14,
      w: 96,
      size: 12,
      lineHeight: 15,
      weight: 'bold',
      family: 'mono',
      color: COLORS.ink,
      align: 'right',
    });

    g.text('randevu_tarih', {
      text: CLINIC.todayShort,
      x: padX,
      y: ty + 34,
      w: 205,
      size: 28,
      lineHeight: 32,
      weight: 'bold',
      family: 'display',
      tracking: -10,
      color: COLORS.ink,
    });
    g.text('randevu_saat', {
      text: '13:30',
      x: rightX - 110,
      y: ty + 36,
      w: 110,
      size: 24,
      lineHeight: 28,
      weight: 'bold',
      family: 'mono',
      color: COLORS.ink,
      align: 'right',
    });

    g.text('randevu_bolum_hekim', {
      text: 'Kardiyoloji · Uzm. Dr. Mehmet Özkan',
      x: padX,
      y: ty + 70,
      w: CW - 32,
      size: 14,
      lineHeight: 18,
      weight: 'semibold',
      color: COLORS.ink,
    });

    g.line('ic_cizgi', {
      x1: padX,
      y1: ty + 96.5,
      x2: rightX,
      y2: ty + 96.5,
      stroke: COLORS.line,
      strokeWidth: 1,
    });

    // Ortak akilli K2 kat rozeti (web ile ayni 30x24 bilesen)
    g.akilli('kat_rozeti_K2', katRozeti({ kat: 'K2', w: 30, h: 24 }), {
      x: padX,
      y: ty + 106,
    });
    g.text('oda_kodu', {
      text: 'K2 · Oda 204',
      x: padX + 38,
      y: ty + 106,
      w: 170,
      h: 24,
      size: 14,
      lineHeight: 18,
      weight: 'bold',
      family: 'mono',
      color: COLORS.ink,
      valign: 'middle',
    });
    g.text('kayit_notu', {
      text: 'Kayıt: Z01',
      x: rightX - 96,
      y: ty + 106,
      w: 96,
      h: 24,
      size: 12,
      lineHeight: 16,
      family: 'mono',
      color: COLORS.inkSecondary,
      align: 'right',
      valign: 'middle',
    });

    g.text('hazirlik_notu', {
      text: '15 dk önce kimliğinizle danışmaya uğrayın.',
      x: padX,
      y: ty + 138,
      w: CW - 32,
      size: 12,
      lineHeight: 16,
      color: COLORS.inkSecondary,
    });

    // Koparma cizgisi ve yarim daire centikler
    g.line('koparma_cizgisi', {
      x1: M + 8,
      y1: tearY + 0.5,
      x2: W - M - 8,
      y2: tearY + 0.5,
      stroke: COLORS.lineDark,
      strokeWidth: 1,
      dash: [5, 4],
    });
    g.custom('koparma_centikleri', { x: M - 8, y: tearY - 8, w: CW + 16, h: 16, pad: 2 }, (ctx) => {
      const r = 6;
      ctx.beginPath();
      ctx.arc(M, tearY + 0.5, r, -Math.PI / 2, Math.PI / 2);
      ctx.closePath();
      ctx.fillStyle = COLORS.bg;
      ctx.fill();
      ctx.beginPath();
      ctx.arc(M, tearY + 0.5, r, -Math.PI / 2, Math.PI / 2);
      ctx.strokeStyle = COLORS.lineStrong;
      ctx.lineWidth = 1;
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(W - M, tearY + 0.5, r, Math.PI / 2, (Math.PI * 3) / 2);
      ctx.closePath();
      ctx.fillStyle = COLORS.bg;
      ctx.fill();
      ctx.beginPath();
      ctx.arc(W - M, tearY + 0.5, r, Math.PI / 2, (Math.PI * 3) / 2);
      ctx.strokeStyle = COLORS.lineStrong;
      ctx.lineWidth = 1;
      ctx.stroke();
    });

    // Alt kocan: 3D mini kat plani (kat-2-rota-mobil) + kisa rota bilgisi
    const mapX = M + 14;
    const mapY = tearY + 14;
    const mapW = 165;
    const mapH = 132; // 800x640 = 1.25 oranina birebir

    const plan = place3dRender(g, assets3d, 'kat-2-rota-mobil', {
      x: mapX,
      y: mapY,
      w: mapW,
      h: mapH,
      layerName: '3d_kat_2_rota_mobil',
      compact: true,
    });

    if (plan.loaded) {
      g.rect('kat_plani_cerceve', {
        x: plan.x,
        y: plan.y,
        w: plan.w,
        h: plan.h,
        r: RADIUS.paper,
        stroke: COLORS.line,
        strokeWidth: 1,
      });
    }

    const ptElev = plan.point('asansor');
    const pt204 = plan.point('oda_204');
    g.circle('nokta_asansor', {
      cx: ptElev.x,
      cy: ptElev.y,
      r: 3.5,
      fill: COLORS.ink,
      stroke: COLORS.paper,
      strokeWidth: 1.5,
    });
    g.circle('nokta_oda_204', {
      cx: pt204.x,
      cy: pt204.y,
      r: 4,
      fill: FLOORS.K2.color,
      stroke: COLORS.paper,
      strokeWidth: 1.5,
    });

    const infoX = mapX + mapW + 12; // 211
    const infoW = rightX - infoX;   // 143
    g.text('rota_ust', {
      text: 'K2 KAT PLANI',
      x: infoX,
      y: mapY + 2,
      w: infoW,
      size: 12,
      lineHeight: 15,
      weight: 'bold',
      family: 'mono',
      tracking: 20,
      color: COLORS.inkSecondary,
    });
    g.text('rota_mesafe', {
      text: 'Asansörden 35 m',
      x: infoX,
      y: mapY + 22,
      w: infoW,
      size: 16,
      lineHeight: 20,
      weight: 'bold',
      family: 'display',
      color: COLORS.ink,
    });
    g.text('rota_tarif', {
      text: 'Asansörden çıkın, 204 nolu odaya ilerleyin.',
      x: infoX,
      y: mapY + 46,
      w: infoW,
      size: 12,
      lineHeight: 16,
      color: COLORS.inkSecondary,
    });
    g.text('rota_link', {
      text: 'Detayı aç →',
      x: infoX,
      y: mapY + 112,
      w: infoW,
      size: 12.5,
      lineHeight: 16,
      weight: 'semibold',
      color: COLORS.ink,
    });
  }, { layerColor: 'blue' });

  // -------------------------------------------------------------------------
  // 04. HIZLI ISLEMLER (450..648) — 44 px dokunma satir yuksekligi
  // -------------------------------------------------------------------------
  doc.section('04_hizli_islemler', (g) => {
    const startY = 450;
    g.text('bolum_baslik', {
      text: 'İŞLEMLER',
      x: M,
      y: startY,
      w: CW,
      size: 12,
      lineHeight: 15,
      weight: 'bold',
      family: 'mono',
      tracking: 35,
      color: COLORS.inkSecondary,
    });

    const listY = startY + 22; // 472
    const rowH = 44;
    g.line('ust_cizgi', {
      x1: M,
      y1: listY + 0.5,
      x2: W - M,
      y2: listY + 0.5,
      stroke: COLORS.lineStrong,
      strokeWidth: 1,
    });

    const actions = [
      { slug: 'randevu_al', icon: 'calendar', label: 'Randevu al', meta: null },
      { slug: 'sonuclarim', icon: 'fileText', label: 'Sonuçlarım', meta: '1 yeni' },
      { slug: 'recetelerim', icon: 'pill', label: 'Reçetelerim', meta: null },
      { slug: 'yol_bulma', icon: 'navigation', label: 'Binada yol bulma', meta: null },
    ];

    actions.forEach((item, idx) => {
      const ry = listY + idx * rowH;
      g.group(`satir_${item.slug}`, (r) => {
        r.icon('ikon', {
          icon: item.icon,
          x: M + 2,
          y: ry + (rowH - 18) / 2,
          size: 18,
          color: COLORS.ink,
          strokeWidth: 1.5,
        });
        r.text('etiket', {
          text: item.label,
          x: M + 32,
          y: ry,
          w: 220,
          h: rowH,
          size: 14,
          lineHeight: 18,
          weight: 'semibold',
          color: COLORS.ink,
          valign: 'middle',
        });
        if (item.meta) {
          r.text('bilgi', {
            text: item.meta,
            x: W - M - 94,
            y: ry,
            w: 72,
            h: rowH,
            size: 12,
            lineHeight: 15,
            family: 'mono',
            color: COLORS.inkSecondary,
            align: 'right',
            valign: 'middle',
          });
        }
        r.icon('ok', {
          icon: 'chevronRight',
          x: W - M - 16,
          y: ry + (rowH - 16) / 2,
          size: 16,
          color: COLORS.inkSecondary,
          strokeWidth: 1.5,
        });
        r.line('alt_cizgi', {
          x1: M,
          y1: ry + rowH + 0.5,
          x2: W - M,
          y2: ry + rowH + 0.5,
          stroke: idx === actions.length - 1 ? COLORS.lineStrong : COLORS.line,
          strokeWidth: 1,
        });
      }, { opened: false });
    });
  });

  // -------------------------------------------------------------------------
  // 05. SON SONUC (662..744)
  // -------------------------------------------------------------------------
  doc.section('05_son_sonuc', (g) => {
    const sy = 662;
    g.text('bolum_baslik', {
      text: 'SON SONUÇ',
      x: M,
      y: sy,
      w: CW,
      size: 12,
      lineHeight: 15,
      weight: 'bold',
      family: 'mono',
      tracking: 35,
      color: COLORS.inkSecondary,
    });

    const boxY = sy + 22; // 684
    const boxH = 60;
    g.rect('sonuc_cerceve', {
      x: M,
      y: boxY,
      w: CW,
      h: boxH,
      r: RADIUS.paper,
      fill: COLORS.paper,
      stroke: COLORS.lineStrong,
      strokeWidth: 1,
    });
    g.text('sonuc_baslik', {
      text: 'Biyokimya Paneli',
      x: M + 14,
      y: boxY + 10,
      w: 256,
      size: 14,
      lineHeight: 18,
      weight: 'semibold',
      color: COLORS.ink,
    });
    g.text('sonuc_tarih', {
      text: `${CLINIC.sampleDate} · 2 değer aralık dışı`,
      x: M + 14,
      y: boxY + 32,
      w: 260,
      size: 12,
      lineHeight: 16,
      color: COLORS.inkSecondary,
    });
    g.text('sonuc_link', {
      text: 'Aç →',
      x: W - M - 66,
      y: boxY,
      w: 52,
      h: boxH,
      size: 13,
      lineHeight: 16,
      weight: 'semibold',
      color: COLORS.ink,
      align: 'right',
      valign: 'middle',
    });
  });

  // -------------------------------------------------------------------------
  // 06. ALT SEKME MENUSU (764..844)
  // -------------------------------------------------------------------------
  addMobileBottomBar(doc, { activeTab: 'ana_sayfa' });

  return doc;
}

module.exports = {
  addMobileStatusBar,
  drawMobileHomeIndicator,
  addMobileBottomBar,
  buildMobileDoc,
};
