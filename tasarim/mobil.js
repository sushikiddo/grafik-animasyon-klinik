'use strict';

const { COLORS, FLOORS, CLINIC, RADIUS, SPACE } = require('./lib/tokens');
const { DocBuilder } = require('./lib/doc');
const { place3dRender } = require('./lib/assets3d');

function drawFloorBadge(g, name, { code, x, y, w = 28, h = 24, fontSize = 11.5 }) {
  const floor = FLOORS[code] || FLOORS.Z;
  g.group(name, (b) => {
    b.rect('kutu', {
      x,
      y,
      w,
      h,
      r: RADIUS.paper,
      fill: floor.color,
    });
    b.text('kod', {
      text: floor.code,
      x,
      y,
      w,
      h,
      size: fontSize,
      lineHeight: fontSize + 2,
      weight: 'bold',
      family: 'mono',
      color: floor.textColor,
      align: 'center',
      valign: 'middle',
    });
  }, { opened: false });
}

function buildMobileDoc(assets3d = null) {
  const W = SPACE.mobileWidth;    // 390
  const H = SPACE.mobileHeight;   // 844
  const M = SPACE.mobileMargin;   // 20
  const CW = SPACE.mobileContent; // 350

  const doc = new DocBuilder(W, H, { background: COLORS.bg });

  // -------------------------------------------------------------------------
  // 01. DURUM CUBUGU (0..44)
  // -------------------------------------------------------------------------
  doc.section('01_durum_cubugu', (g) => {
    g.text('saat', {
      text: '09:41',
      x: 24,
      y: 12,
      h: 22,
      size: 12.5,
      lineHeight: 15,
      weight: 'bold',
      family: 'mono',
      color: COLORS.ink,
      valign: 'middle',
    });
    g.icon('ikon_sinyal', { icon: 'signal', x: 304, y: 16, size: 14, color: COLORS.ink, strokeWidth: 1.5 });
    g.icon('ikon_wifi', { icon: 'wifi', x: 324, y: 16, size: 14, color: COLORS.ink, strokeWidth: 1.6 });
    g.icon('ikon_pil', { icon: 'battery', x: 344, y: 15, size: 17, color: COLORS.ink, strokeWidth: 1.5 });
  }, { layerColor: 'gray' });

  // -------------------------------------------------------------------------
  // 02. UST BAR (44..98)
  // -------------------------------------------------------------------------
  doc.section('02_ust_bar', (g) => {
    g.text('selamlama', {
      text: 'Merhaba Ayşe',
      x: M,
      y: 50,
      w: 280,
      size: 22,
      lineHeight: 26,
      weight: 'bold',
      family: 'display',
      tracking: -10,
      color: COLORS.ink,
    });
    g.text('tarih', {
      text: CLINIC.todayLabel,
      x: M,
      y: 77,
      w: 240,
      size: 11,
      lineHeight: 14,
      family: 'mono',
      color: COLORS.inkSecondary,
    });

    // Bildirim dugmesi (kare, 2 px kose, golgesiz)
    const bx = W - M - 36;
    const by = 54;
    g.group('buton_bildirim', (b) => {
      b.rect('cerceve', {
        x: bx,
        y: by,
        w: 36,
        h: 36,
        r: RADIUS.paper,
        fill: COLORS.paper,
        stroke: COLORS.lineStrong,
        strokeWidth: 1,
      });
      b.icon('ikon_zil', {
        icon: 'bell',
        x: bx + 9,
        y: by + 9,
        size: 18,
        color: COLORS.ink,
        strokeWidth: 1.5,
      });
      // Kirmizi yalniz 112 notunda kullanildigi icin okunmamis isaret murekkep renginde
      b.rect('okunmamis_isaret', {
        x: bx + 26,
        y: by + 7,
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
  // 03. RANDEVU FISI (112..456)
  // -------------------------------------------------------------------------
  doc.section('03_randevu_fisi', (g) => {
    const ty = 112;
    const th = 344;
    const tearY = 294;
    const padX = M + 16; // 36
    const rightX = W - M - 16; // 354

    // Ana kagit fis zemini (1 px cizgi, golge yok)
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

    // Ust kenarda K2 kat rengi serit (anlamli: randevu 2. katta)
    g.rect('kat_seridi_K2', {
      x: M,
      y: ty,
      w: CW,
      h: 4,
      r: [RADIUS.paper, RADIUS.paper, 0, 0],
      fill: FLOORS.K2.color,
    });

    // Ust meta satir
    g.text('fis_baslik', {
      text: 'SIRADAKİ RANDEVU',
      x: padX,
      y: ty + 16,
      w: 190,
      size: 10,
      lineHeight: 14,
      weight: 'bold',
      family: 'mono',
      tracking: 45,
      color: COLORS.inkSecondary,
    });
    g.text('sira_no', {
      text: 'SIRA NO: 14',
      x: rightX - 110,
      y: ty + 16,
      w: 110,
      size: 10.5,
      lineHeight: 14,
      weight: 'bold',
      family: 'mono',
      color: COLORS.ink,
      align: 'right',
    });

    // Buyuk Bahnschrift tarih + Consolas saat
    g.text('randevu_tarih', {
      text: '17 ARALIK',
      x: padX,
      y: ty + 36,
      w: 205,
      size: 30,
      lineHeight: 34,
      weight: 'bold',
      family: 'display',
      tracking: -12,
      color: COLORS.ink,
    });
    g.text('randevu_saat', {
      text: '13:30',
      x: rightX - 110,
      y: ty + 40,
      w: 110,
      size: 24,
      lineHeight: 28,
      weight: 'bold',
      family: 'mono',
      color: COLORS.ink,
      align: 'right',
    });

    // Bolum ve hekim
    g.text('randevu_bolum_hekim', {
      text: 'Kardiyoloji · Uzm. Dr. Mehmet Özkan',
      x: padX,
      y: ty + 76,
      w: CW - 32,
      size: 13,
      lineHeight: 18,
      weight: 'semibold',
      color: COLORS.ink,
    });

    g.line('ic_cizgi', {
      x1: padX,
      y1: ty + 104.5,
      x2: rightX,
      y2: ty + 104.5,
      stroke: COLORS.line,
      strokeWidth: 1,
    });

    // Kat ve oda kodu
    drawFloorBadge(g, 'kat_rozeti_K2', {
      code: 'K2',
      x: padX,
      y: ty + 116,
      w: 32,
      h: 28,
      fontSize: 12,
    });
    g.text('oda_kodu', {
      text: 'K2 · Oda 204',
      x: padX + 42,
      y: ty + 115,
      w: 170,
      size: 14,
      lineHeight: 18,
      weight: 'bold',
      family: 'mono',
      color: COLORS.ink,
    });
    g.text('oda_aciklama', {
      text: '2. Kat · EKG / efor: 205',
      x: padX + 42,
      y: ty + 133,
      w: 180,
      size: 11,
      lineHeight: 14,
      color: COLORS.inkSecondary,
    });
    g.text('kayit_notu', {
      text: 'Kayıt: Z01',
      x: rightX - 90,
      y: ty + 116,
      w: 90,
      size: 10.5,
      lineHeight: 14,
      family: 'mono',
      color: COLORS.inkSecondary,
      align: 'right',
    });

    g.text('hazirlik_notu', {
      text: '15 dk önce kimliğinizle danışmaya uğrayın.',
      x: padX,
      y: ty + 157,
      w: CW - 32,
      size: 10.5,
      lineHeight: 14,
      color: COLORS.inkSecondary,
    });

    // Koparilir fis hissi: kesik cizgi + sol/sag yarim daire centik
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
      // Sol centik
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

      // Sag centik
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

    // Alt koçan: 3D mini kat plani (kat-2-rota-mobil) + kisa rota bilgisi
    const mapX = M + 14;
    const mapY = tearY + 13;
    const mapW = 170;
    const mapH = 136; // 800x640 = 1.25 oranina birebir uyumlu

    const plan = place3dRender(g, assets3d, 'kat-2-rota-mobil', {
      x: mapX,
      y: mapY,
      w: mapW,
      h: mapH,
      layerName: '3d_kat_2_rota_mobil',
      compact: true,
    });

    // Ince cerceve (3D render saydam oldugunda siniri net tutar)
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

    // JSON koordinatlarindan kucuk nokta isaretleri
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

    // Sag tarafta ozet rota metni
    const infoX = mapX + mapW + 14; // 218
    const infoW = rightX - infoX;   // 136
    g.text('rota_ust', {
      text: 'K2 KAT PLANI',
      x: infoX,
      y: mapY + 8,
      w: infoW,
      size: 9.5,
      lineHeight: 13,
      weight: 'bold',
      family: 'mono',
      tracking: 35,
      color: COLORS.inkSecondary,
    });
    g.text('rota_mesafe', {
      text: 'Asansörden 35 m',
      x: infoX,
      y: mapY + 26,
      w: infoW,
      size: 16.5,
      lineHeight: 20,
      weight: 'bold',
      family: 'display',
      color: COLORS.ink,
    });
    g.text('rota_tarif', {
      text: 'Kuzey-batı asansöründen çıkın, 204 nolu odaya ilerleyin.',
      x: infoX,
      y: mapY + 52,
      w: infoW,
      size: 11,
      lineHeight: 16,
      color: COLORS.inkSecondary,
    });
    g.text('rota_link', {
      text: 'Kat planını büyüt →',
      x: infoX,
      y: mapY + 112,
      w: infoW,
      size: 11.5,
      lineHeight: 16,
      weight: 'semibold',
      color: COLORS.ink,
    });
  }, { layerColor: 'blue' });

  // -------------------------------------------------------------------------
  // 04. HIZLI ISLEMLER (474..670) — ikonlu liste satirlari (izgara degil)
  // -------------------------------------------------------------------------
  doc.section('04_hizli_islemler', (g) => {
    const startY = 474;
    g.text('bolum_baslik', {
      text: 'İŞLEMLER',
      x: M,
      y: startY,
      w: CW,
      size: 10.5,
      lineHeight: 14,
      weight: 'bold',
      family: 'mono',
      tracking: 45,
      color: COLORS.inkSecondary,
    });

    const listY = startY + 20; // 494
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
          y: ry + (rowH - 17) / 2,
          size: 17,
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
            x: W - M - 88,
            y: ry,
            w: 66,
            h: rowH,
            size: 11,
            lineHeight: 14,
            family: 'mono',
            color: COLORS.inkSecondary,
            align: 'right',
            valign: 'middle',
          });
        }
        r.icon('ok', {
          icon: 'chevronRight',
          x: W - M - 16,
          y: ry + (rowH - 15) / 2,
          size: 15,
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
  // 05. SON SONUC (688..760)
  // -------------------------------------------------------------------------
  doc.section('05_son_sonuc', (g) => {
    const sy = 688;
    g.text('bolum_baslik', {
      text: 'SON SONUÇ',
      x: M,
      y: sy,
      w: CW,
      size: 10.5,
      lineHeight: 14,
      weight: 'bold',
      family: 'mono',
      tracking: 45,
      color: COLORS.inkSecondary,
    });

    const boxY = sy + 20; // 708
    const boxH = 52;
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
      y: boxY + 9,
      w: 240,
      size: 13.5,
      lineHeight: 18,
      weight: 'semibold',
      color: COLORS.ink,
    });
    g.text('sonuc_tarih', {
      text: '15.12.2026 · 2 değer aralık dışı',
      x: M + 14,
      y: boxY + 28,
      w: 240,
      size: 11,
      lineHeight: 14,
      color: COLORS.inkSecondary,
    });
    g.text('sonuc_link', {
      text: 'Aç →',
      x: W - M - 70,
      y: boxY,
      w: 56,
      h: boxH,
      size: 12,
      lineHeight: 16,
      weight: 'semibold',
      color: COLORS.ink,
      align: 'right',
      valign: 'middle',
    });
  });

  // -------------------------------------------------------------------------
  // 06. ALT SEKME MENUSU (776..844)
  // -------------------------------------------------------------------------
  doc.section('06_alt_menu', (g) => {
    const barY = 776;
    const barH = H - barY; // 68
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
      { slug: 'ana_sayfa', icon: 'home', label: 'Ana sayfa', active: true },
      { slug: 'randevular', icon: 'calendar', label: 'Randevular', active: false },
      { slug: 'sonuclar', icon: 'flask', label: 'Sonuçlar', active: false },
      { slug: 'profil', icon: 'user', label: 'Profil', active: false },
    ];

    const tabW = W / tabs.length;
    tabs.forEach((tab, i) => {
      const tx = i * tabW;
      const cx = tx + tabW / 2;
      g.group(`sekme_${tab.slug}`, (t) => {
        if (tab.active) {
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
          color: tab.active ? COLORS.ink : COLORS.inkSecondary,
          strokeWidth: tab.active ? 1.8 : 1.4,
        });
        t.text('etiket', {
          text: tab.label,
          x: tx,
          y: barY + 35,
          w: tabW,
          size: 10.5,
          lineHeight: 14,
          weight: tab.active ? 'semibold' : 'regular',
          color: tab.active ? COLORS.ink : COLORS.inkSecondary,
          align: 'center',
        });
      }, { opened: false });
    });

    g.rect('ana_ekran_cubugu', {
      x: (W - 112) / 2,
      y: H - 10,
      w: 112,
      h: 3,
      r: 1.5,
      fill: COLORS.ink,
      opacity: 0.25,
    });
  }, { layerColor: 'gray' });

  return doc;
}

module.exports = { buildMobileDoc };
