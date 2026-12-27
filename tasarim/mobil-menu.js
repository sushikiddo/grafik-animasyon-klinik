'use strict';

const { COLORS, FLOORS, CLINIC, RADIUS, SPACE } = require('./lib/tokens');
const { DocBuilder } = require('./lib/doc');
const { butonBileseni, katRozeti, logo } = require('./lib/bilesenler');
const { addMobileStatusBar, drawMobileHomeIndicator } = require('./mobil');

// ---------------------------------------------------------------------------
// Mobil ekran 2: Tam ekran acik menu (390x844, maddeler >= 48 px, metin >= 12)
// ---------------------------------------------------------------------------

function buildMobilMenuDoc(assets3d = null) {
  void assets3d;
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
  // 02. MENU UST BAR (40..98) — ortak logo (36 px) + 44x44 kapat dugmesi
  // -------------------------------------------------------------------------
  doc.section('02_menu_ust_bar', (g) => {
    g.rect('zemin_pembe', { x: 0, y: 40, w: W, h: 59, fill: COLORS.hero });
    g.akilli('logo_isareti', logo({ size: 36, ters: false }), { x: M, y: 50 });
    g.text('logo_yazisi', {
      text: CLINIC.name,
      x: M + 46,
      y: 50,
      w: 200,
      h: 36,
      size: 18,
      lineHeight: 22,
      weight: 'bold',
      family: 'display',
      tracking: -8,
      color: COLORS.ink,
      valign: 'middle',
    });

    // Sag: kapat dugmesi (44x44 dokunma alani)
    const closeSize = 44;
    const closeX = W - M - closeSize;
    const closeY = 46;
    g.group('buton_menu_kapat', (cb) => {
      cb.rect('cerceve', {
        x: closeX,
        y: closeY,
        w: closeSize,
        h: closeSize,
        r: RADIUS.paper,
        fill: COLORS.paper,
        stroke: COLORS.lineStrong,
        strokeWidth: 1,
      });
      cb.icon('ikon_kapat', {
        icon: 'close',
        x: closeX + 12,
        y: closeY + 12,
        size: 20,
        color: COLORS.ink,
        strokeWidth: 1.6,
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
  // 03. ANA MENU MADDELERI (108..368) — her madde 48 px
  // -------------------------------------------------------------------------
  doc.section('03_ana_menu', (g) => {
    const startY = 108;
    g.text('bolum_baslik', {
      text: 'MENÜ',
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

    const listY = startY + 20; // 128
    const rowH = 48;
    g.line('ust_cizgi', {
      x1: M,
      y1: listY + 0.5,
      x2: W - M,
      y2: listY + 0.5,
      stroke: COLORS.lineStrong,
      strokeWidth: 1,
    });

    const navItems = [
      { slug: 'ana_sayfa', label: 'Ana Sayfa', active: true, meta: null },
      { slug: 'hekimler', label: 'Hekimler', active: false, meta: null },
      { slug: 'yol_bulma', label: 'Binada Yol Bulma', active: false, meta: null },
      { slug: 'sonuc_sorgula', label: 'Sonuç Sorgula', active: false, meta: '1 yeni' },
      { slug: 'iletisim', label: 'İletişim ve Ulaşım', active: false, meta: null },
    ];

    navItems.forEach((item, idx) => {
      const ry = listY + idx * rowH;
      g.group(`menu_${item.slug}`, (mg) => {
        if (item.active) {
          mg.rect('aktif_serit', {
            x: M,
            y: ry + 10,
            w: 3,
            h: rowH - 20,
            fill: COLORS.ink,
          });
        }
        mg.text('etiket', {
          text: item.label,
          x: M + (item.active ? 12 : 0),
          y: ry,
          w: 240,
          h: rowH,
          size: 15.5,
          lineHeight: 20,
          weight: item.active ? 'bold' : 'semibold',
          color: COLORS.ink,
          valign: 'middle',
        });
        if (item.meta) {
          mg.text('bilgi', {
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
        mg.icon('ok', {
          icon: 'chevronRight',
          x: W - M - 16,
          y: ry + (rowH - 16) / 2,
          size: 16,
          color: COLORS.inkSecondary,
          strokeWidth: 1.5,
        });
        mg.line('alt_cizgi', {
          x1: M,
          y1: ry + rowH + 0.5,
          x2: W - M,
          y2: ry + rowH + 0.5,
          stroke: idx === navItems.length - 1 ? COLORS.lineStrong : COLORS.line,
          strokeWidth: 1,
        });
      }, { opened: false });
    });
  }, { layerColor: 'blue' });

  // -------------------------------------------------------------------------
  // 04. KAT RENK KODLU BOLUM LISTESI (382..614) — her satir 52 px (>= 48 px)
  // -------------------------------------------------------------------------
  doc.section('04_bolumler_katlar', (g) => {
    const startY = 382;
    g.text('bolum_baslik', {
      text: 'BÖLÜMLER · KAT KODLARI',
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

    const listY = startY + 22; // 404
    const rowH = 52;
    g.line('ust_cizgi', {
      x1: M,
      y1: listY + 0.5,
      x2: W - M,
      y2: listY + 0.5,
      stroke: COLORS.lineStrong,
      strokeWidth: 1,
    });

    const floorRows = [
      { code: 'Z', label: 'Zemin Kat', summary: 'Danışma (Z01) · Laboratuvar (Z04)' },
      { code: 'K1', label: '1. Kat', summary: 'Dahiliye · Kadın Hast. · Göz (108)' },
      { code: 'K2', label: '2. Kat', summary: 'Kardiyoloji (204) · Çocuk · Derma' },
      { code: 'K3', label: '3. Kat', summary: 'Görüntüleme (301) · Fizik Tedavi' },
    ];

    floorRows.forEach((fr, idx) => {
      const ry = listY + idx * rowH;
      const floor = FLOORS[fr.code];
      g.group(`kat_${fr.code}`, (fg) => {
        fg.rect('kat_sol_serit', {
          x: M,
          y: ry + 8,
          w: 3,
          h: rowH - 16,
          fill: floor.color,
        });
        fg.akilli(`kat_rozeti_${fr.code}`, katRozeti({ kat: fr.code, w: 30, h: 24 }), {
          x: M + 10,
          y: ry + (rowH - 24) / 2,
        });
        fg.text('kat_adi', {
          text: fr.label,
          x: M + 48,
          y: ry + 7,
          w: 266,
          size: 14,
          lineHeight: 18,
          weight: 'semibold',
          color: COLORS.ink,
        });
        fg.text('bolumler', {
          text: fr.summary,
          x: M + 48,
          y: ry + 27,
          w: 274,
          size: 12,
          lineHeight: 16,
          color: COLORS.inkSecondary,
        });
        fg.icon('ok', {
          icon: 'chevronRight',
          x: W - M - 16,
          y: ry + (rowH - 16) / 2,
          size: 16,
          color: COLORS.inkSecondary,
          strokeWidth: 1.5,
        });
        fg.line('alt_cizgi', {
          x1: M,
          y1: ry + rowH + 0.5,
          x2: W - M,
          y2: ry + rowH + 0.5,
          stroke: idx === floorRows.length - 1 ? COLORS.lineStrong : COLORS.line,
          strokeWidth: 1,
        });
      }, { opened: false });
    });
  }, { layerColor: 'green' });

  // -------------------------------------------------------------------------
  // 05. TELEFON VE RANDEVU DUGMELERI (632..844)
  // -------------------------------------------------------------------------
  doc.section('05_alt_eylemler', (g) => {
    const startY = 632;
    g.text('calisma_saatleri', {
      text: 'Pzt–Cum 08:00–20:00 · Cmt 09:00–14:00',
      x: M,
      y: startY + 12,
      w: CW,
      size: 12,
      lineHeight: 16,
      family: 'mono',
      color: COLORS.inkSecondary,
      align: 'center',
    });

    g.akilli('buton_mobil_menu_telefon', butonBileseni({
      tur: 'ikincil',
      durum: 'normal',
      etiket: CLINIC.phone,
      w: CW,
      h: 48,
      fontSize: 14,
      icon: 'phone',
    }), { x: M, y: 672 });

    g.akilli('buton_mobil_menu_randevu', butonBileseni({
      tur: 'birincil',
      durum: 'normal',
      etiket: 'Randevu Al',
      w: CW,
      h: 48,
      fontSize: 14,
    }), { x: M, y: 730 });

    g.text('acil_112_notu', {
      text: "Acil durumda 112'yi arayın; acil servis yoktur.",
      x: M,
      y: 794,
      w: CW,
      size: 12,
      lineHeight: 16,
      weight: 'semibold',
      color: COLORS.emergency,
      align: 'center',
    });

    drawMobileHomeIndicator(g);
  }, { layerColor: 'gray' });

  return doc;
}

module.exports = { buildMobilMenuDoc };
