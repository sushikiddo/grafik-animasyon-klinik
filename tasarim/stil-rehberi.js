'use strict';

const { COLORS, FLOORS, CLINIC, RADIUS, SPACE, webColX, webSpanW, rgba } = require('./lib/tokens');
const { DocBuilder } = require('./lib/doc');
const { BUTON_STIL, butonBileseni, katRozeti, logo, girdi } = require('./lib/bilesenler');
const { drawKapiTabelasi } = require('./lib/kapiTabelasi');
const { drawSectionTitle } = require('./web');

// ---------------------------------------------------------------------------
// Akilli Klinik - Stil Rehberi (1440 px, 12 kolon izgara)
// Tum ortak bilesenler g.akilli(...) ile web/mobildeki ayni parametrelerle konur.
// ---------------------------------------------------------------------------

function buildStilRehberiDoc() {
  const W = SPACE.webWidth;      // 1440
  const M = SPACE.webMargin;     // 80
  const CW = SPACE.webContainer; // 1280
  const R = M + CW;              // 1360

  const doc = new DocBuilder(W, 5600, { background: COLORS.bg });
  let cursorY = 0;

  // =========================================================================
  // 01. UST BASLIK
  // =========================================================================
  let headerBottom = 260;
  doc.section('01_ust_baslik', (g) => {
    g.text('ust_etiket_sol', {
      text: 'AKILLI KLİNİK · TASARIM SİSTEMİ VE STİL REHBERİ',
      x: M,
      y: 34,
      w: webSpanW(1, 7),
      size: 12,
      lineHeight: 16,
      weight: 'bold',
      family: 'mono',
      tracking: 40,
      color: COLORS.inkSecondary,
    });
    g.text('ust_etiket_sag', {
      text: '1440 PX · 12 KOLON · 72 PPI · RGB',
      x: webColX(8),
      y: 34,
      w: webSpanW(8, 5),
      size: 12,
      lineHeight: 16,
      weight: 'bold',
      family: 'mono',
      tracking: 35,
      color: COLORS.inkSecondary,
      align: 'right',
    });
    g.line('ust_serit_cizgi', {
      x1: M,
      y1: 64.5,
      x2: R,
      y2: 64.5,
      stroke: COLORS.ink,
      strokeWidth: 1.5,
    });

    const h1 = g.text('sayfa_basligi', {
      text: 'Stil Rehberi',
      x: M,
      y: 88,
      w: webSpanW(1, 7),
      size: 46,
      lineHeight: 52,
      weight: 'bold',
      family: 'display',
      tracking: -14,
      color: COLORS.ink,
    });

    const desc = g.text('sayfa_aciklama', {
      text: 'Yönlendirme tabelası ve klinik belge dili. Tüm web sayfaları ve mobil ekranlarda ortak kullanılan marka işareti, renk paleti, tipografi, Smart Object bileşenleri, ikon seti ve ızgara ölçütleri.',
      x: M,
      y: h1.bottom + 14,
      w: webSpanW(1, 7),
      size: 15.5,
      lineHeight: 24,
      color: COLORS.inkSecondary,
    });

    // Sag teknik ozet (Kolon 9-12)
    const railX = webColX(9);
    const railW = webSpanW(9, 4);
    let ry = 88;
    const specs = [
      { slug: 'zemin', key: 'ZEMİN', val: '#FBF3EF · Kâğıt' },
      { slug: 'murekkep', key: 'MÜREKKEP', val: '#12372A · Ana metin' },
      { slug: 'kose', key: 'KÖŞE', val: '2 px belge · 4 px buton' },
      { slug: 'efekt', key: 'GÖLGE / EFEKT', val: 'Yok · yalnız 1 px çizgi' },
    ];
    specs.forEach((sp) => {
      g.text(`ozet_key_${sp.slug}`, {
        text: sp.key,
        x: railX,
        y: ry,
        w: 130,
        h: 32,
        size: 12,
        lineHeight: 14,
        weight: 'bold',
        family: 'mono',
        tracking: 30,
        color: COLORS.inkSecondary,
        valign: 'middle',
      });
      g.text(`ozet_val_${sp.slug}`, {
        text: sp.val,
        x: railX + 134,
        y: ry,
        w: railW - 134,
        h: 32,
        size: 12.5,
        lineHeight: 16,
        family: 'mono',
        color: COLORS.ink,
        align: 'right',
        valign: 'middle',
      });
      ry += 32;
      g.line(`ozet_cizgi_${sp.slug}`, {
        x1: railX,
        y1: ry + 0.5,
        x2: R,
        y2: ry + 0.5,
        stroke: COLORS.line,
        strokeWidth: 1,
      });
    });

    headerBottom = Math.max(desc.bottom, ry) + 52;
    g.line('bolum_alt_cizgi', {
      x1: M,
      y1: headerBottom - 0.5,
      x2: R,
      y2: headerBottom - 0.5,
      stroke: COLORS.lineStrong,
      strokeWidth: 1,
    });
  }, { layerColor: 'gray' });
  cursorY = headerBottom;

  // =========================================================================
  // 02. LOGO VE TERS HALI (Kolon 1-6 acik / Kolon 7-12 koyu)
  // =========================================================================
  let logoBottom = cursorY + 340;
  doc.section('02_logo', (g) => {
    const startY = cursorY + 56;
    const titleEnd = drawSectionTitle(g, {
      code: '01',
      title: 'Logo ve ters hali',
      x: M,
      y: startY,
      maxW: 720,
      rightNote: 'Smart Object · Açık ve koyu zemin',
      containerRight: R,
    });

    const boxY = titleEnd + 32;
    const boxH = 212;
    const col1X = webColX(1);
    const col2X = webColX(7);
    const halfW = webSpanW(1, 6); // 628

    // Sol: acik zemin
    g.group('logo_acik_zemin', (lg) => {
      lg.rect('panel_zemin', {
        x: col1X,
        y: boxY,
        w: halfW,
        h: boxH,
        r: RADIUS.paper,
        fill: COLORS.paper,
        stroke: COLORS.lineStrong,
        strokeWidth: 1,
      });
      lg.text('panel_baslik', {
        text: 'AÇIK ZEMİN · NORMAL',
        x: col1X + 28,
        y: boxY + 20,
        w: halfW - 56,
        size: 12,
        lineHeight: 14,
        weight: 'bold',
        family: 'mono',
        tracking: 35,
        color: COLORS.inkSecondary,
      });

      // 36 px: web ust bar ve mobil menu ile ayni
      lg.akilli('logo_acik_36', logo({ size: 36, ters: false }), {
        x: col1X + 28,
        y: boxY + 54,
      });
      lg.text('logo_acik_36_ad', {
        text: CLINIC.name,
        x: col1X + 74,
        y: boxY + 54,
        w: 220,
        h: 36,
        size: 19,
        lineHeight: 22,
        weight: 'bold',
        family: 'display',
        tracking: -8,
        color: COLORS.ink,
        valign: 'middle',
      });
      lg.text('logo_acik_36_olcu', {
        text: '36 × 36 px · Üst bar / mobil menü',
        x: col1X + 300,
        y: boxY + 54,
        w: halfW - 328,
        h: 36,
        size: 12,
        lineHeight: 16,
        family: 'mono',
        color: COLORS.inkSecondary,
        align: 'right',
        valign: 'middle',
      });

      lg.line('ic_ayirici', {
        x1: col1X + 28,
        y1: boxY + 106.5,
        x2: col1X + halfW - 28,
        y2: boxY + 106.5,
        stroke: COLORS.line,
        strokeWidth: 1,
      });

      // 24 px: tahlil sonuc belgesi anteti ile ayni
      lg.akilli('logo_acik_24', logo({ size: 24, ters: false }), {
        x: col1X + 28,
        y: boxY + 124,
      });
      lg.text('logo_acik_24_ad', {
        text: 'AKILLI KLİNİK · LABORATUVAR',
        x: col1X + 62,
        y: boxY + 124,
        w: 290,
        h: 24,
        size: 12.5,
        lineHeight: 16,
        weight: 'bold',
        family: 'display',
        tracking: 20,
        color: COLORS.ink,
        valign: 'middle',
      });
      lg.text('logo_acik_24_olcu', {
        text: '24 × 24 px · Belge anteti',
        x: col1X + 360,
        y: boxY + 124,
        w: halfW - 388,
        h: 24,
        size: 12,
        lineHeight: 16,
        family: 'mono',
        color: COLORS.inkSecondary,
        align: 'right',
        valign: 'middle',
      });

      lg.text('panel_not', {
        text: 'Zemin: #FBF3EF / #FFFAF7 · Kare: #12372A · Artı: #FFFAF7 · Köşe: 2 px',
        x: col1X + 28,
        y: boxY + 174,
        w: halfW - 56,
        size: 12,
        lineHeight: 16,
        family: 'mono',
        color: COLORS.inkSecondary,
      });
    }, { opened: false });

    // Sag: koyu zemin (ters)
    g.group('logo_koyu_zemin', (dg) => {
      dg.rect('panel_zemin', {
        x: col2X,
        y: boxY,
        w: halfW,
        h: boxH,
        r: RADIUS.paper,
        fill: COLORS.ink,
      });
      dg.text('panel_baslik', {
        text: 'KOYU ZEMİN · TERS HALİ',
        x: col2X + 28,
        y: boxY + 20,
        w: halfW - 56,
        size: 12,
        lineHeight: 14,
        weight: 'bold',
        family: 'mono',
        tracking: 35,
        color: COLORS.inkOnDarkMuted,
      });

      // 30 px: web alt bilgi (footer) ile birebir ayni
      dg.akilli('logo_ters_30', logo({ size: 30, ters: true }), {
        x: col2X + 28,
        y: boxY + 57,
      });
      dg.text('logo_ters_30_ad', {
        text: CLINIC.name,
        x: col2X + 68,
        y: boxY + 57,
        w: 220,
        h: 30,
        size: 17.5,
        lineHeight: 20,
        weight: 'bold',
        family: 'display',
        color: COLORS.inkOnDark,
        valign: 'middle',
      });
      dg.text('logo_ters_30_olcu', {
        text: '30 × 30 px · Web alt bilgi',
        x: col2X + 300,
        y: boxY + 57,
        w: halfW - 328,
        h: 30,
        size: 12,
        lineHeight: 16,
        family: 'mono',
        color: COLORS.inkOnDarkMuted,
        align: 'right',
        valign: 'middle',
      });

      dg.line('ic_ayirici', {
        x1: col2X + 28,
        y1: boxY + 106.5,
        x2: col2X + halfW - 28,
        y2: boxY + 106.5,
        stroke: COLORS.lineOnDark,
        strokeWidth: 1,
      });

      // 36 px ters standart boyut
      dg.akilli('logo_ters_36', logo({ size: 36, ters: true }), {
        x: col2X + 28,
        y: boxY + 120,
      });
      dg.text('logo_ters_36_ad', {
        text: CLINIC.name,
        x: col2X + 74,
        y: boxY + 120,
        w: 220,
        h: 36,
        size: 19,
        lineHeight: 22,
        weight: 'bold',
        family: 'display',
        tracking: -8,
        color: COLORS.inkOnDark,
        valign: 'middle',
      });
      dg.text('logo_ters_36_olcu', {
        text: '36 × 36 px · Koyu yüzey',
        x: col2X + 300,
        y: boxY + 120,
        w: halfW - 328,
        h: 36,
        size: 12,
        lineHeight: 16,
        family: 'mono',
        color: COLORS.inkOnDarkMuted,
        align: 'right',
        valign: 'middle',
      });

      dg.text('panel_not', {
        text: 'Zemin: #12372A · Kare: #FFFAF7 · Artı: #12372A · Köşe: 2 px',
        x: col2X + 28,
        y: boxY + 174,
        w: halfW - 56,
        size: 12,
        lineHeight: 16,
        family: 'mono',
        color: COLORS.inkOnDarkMuted,
      });
    }, { opened: false });

    const rule = g.text('logo_kural_notu', {
      text: 'Koruma alanı işaret kenarının en az yarısıdır (36 px logoda 18 px). İşaret döndürülmez; gölge, dış parıltı veya renk geçişi eklenmez.',
      x: M,
      y: boxY + boxH + 14,
      w: CW,
      size: 12.5,
      lineHeight: 18,
      color: COLORS.inkSecondary,
    });

    logoBottom = rule.bottom + 56;
    g.line('bolum_alt_cizgi', {
      x1: M,
      y1: logoBottom - 0.5,
      x2: R,
      y2: logoBottom - 0.5,
      stroke: COLORS.lineStrong,
      strokeWidth: 1,
    });
  }, { layerColor: 'blue' });
  cursorY = logoBottom;

  // =========================================================================
  // 03. RENK PALETI (ANA, NOTR, KAT RENKLERI, UYARI)
  // =========================================================================
  let colorBottom = cursorY + 720;
  doc.section('03_renk_paleti', (g) => {
    const startY = cursorY + 56;
    const titleEnd = drawSectionTitle(g, {
      code: '02',
      title: 'Renk paleti',
      x: M,
      y: startY,
      maxW: 720,
      rightNote: 'Kat renkleri yalnız yönlendirme anlamındadır',
      containerRight: R,
    });

    let cy = titleEnd + 32;

    function drawSwatchRow(groupName, heading, items, colSpan, swatchH = 64) {
      g.text(`${groupName}_baslik`, {
        text: heading,
        x: M,
        y: cy,
        w: CW,
        size: 12,
        lineHeight: 14,
        weight: 'bold',
        family: 'mono',
        tracking: 40,
        color: COLORS.inkSecondary,
      });
      cy += 22;

      const cardH = swatchH + 86;
      g.group(groupName, (sg) => {
        items.forEach((item, idx) => {
          const sx = webColX(1 + idx * colSpan);
          const sw = webSpanW(1 + idx * colSpan, colSpan);
          sg.group(`renk_${item.slug}`, (cg) => {
            cg.rect('kart_zemin', {
              x: sx,
              y: cy,
              w: sw,
              h: cardH,
              r: RADIUS.paper,
              fill: COLORS.paper,
              stroke: COLORS.lineStrong,
              strokeWidth: 1,
            });
            cg.rect('renk_ornegi', {
              x: sx + 1,
              y: cy + 1,
              w: sw - 2,
              h: swatchH,
              r: [RADIUS.paper, RADIUS.paper, 0, 0],
              fill: item.hex,
            });
            cg.line('ornek_alt_cizgi', {
              x1: sx + 1,
              y1: cy + swatchH + 0.5,
              x2: sx + sw - 1,
              y2: cy + swatchH + 0.5,
              stroke: COLORS.line,
              strokeWidth: 1,
            });
            if (item.badgeText) {
              cg.text('ornek_etiket', {
                text: item.badgeText,
                x: sx + 14,
                y: cy + 12,
                w: sw - 28,
                size: 12,
                lineHeight: 16,
                weight: 'bold',
                family: 'mono',
                color: item.badgeColor || COLORS.paper,
              });
            }
            cg.text('ad', {
              text: item.name,
              x: sx + 14,
              y: cy + swatchH + 12,
              w: sw - 104,
              size: 14,
              lineHeight: 18,
              weight: 'semibold',
              color: COLORS.ink,
            });
            cg.text('hex', {
              text: item.hex.toUpperCase(),
              x: sx + sw - 92,
              y: cy + swatchH + 12,
              w: 78,
              size: 12.5,
              lineHeight: 18,
              weight: 'bold',
              family: 'mono',
              color: COLORS.ink,
              align: 'right',
            });
            cg.text('kullanim', {
              text: item.usage,
              x: sx + 14,
              y: cy + swatchH + 34,
              w: sw - 28,
              size: 12,
              lineHeight: 17,
              color: COLORS.inkSecondary,
            });
          }, { opened: false });
        });
      });
      cy += cardH + 28;
    }

    drawSwatchRow('palet_ana', 'ANA RENKLER', [
      { slug: 'ink', name: 'Mürekkep', hex: COLORS.ink, usage: 'Ana metin, birincil düğme, koyu alt bilgi, bina dolgu.' },
      { slug: 'hero', name: 'Karşılama Pembesi', hex: COLORS.hero, usage: 'Giriş alanı, sayfa başlığı ve mobil üst bar zemini.' },
      { slug: 'bg', name: 'Kâğıt Zemin', hex: COLORS.bg, usage: 'Tüm web sayfaları ve mobil ekranların ana zemini.' },
      { slug: 'paper', name: 'Belge Kâğıdı', hex: COLORS.paper, usage: 'Randevu fişi, tahlil sonuç belgesi, girdi ve kroki zemini.' },
    ], 3, 64);

    drawSwatchRow('palet_notr', 'NÖTR TONLAR', [
      { slug: 'paper_alt', name: 'Kâğıt Vurgu', hex: COLORS.paperAlt, usage: 'Aktif satır, pasif buton, seçili girdi zemini.' },
      { slug: 'ink_secondary', name: 'İkincil Metin', hex: COLORS.inkSecondary, usage: 'Açıklamalar, alt başlık (~6.1:1 kontrast).' },
      { slug: 'ink_subtle', name: 'Soluk Ayırıcı', hex: COLORS.inkSubtle, usage: 'Yalnız ayırıcı tire ve bölme glifleri.' },
      { slug: 'ink_on_dark_muted', name: 'Koyu Üstü İkincil', hex: COLORS.inkOnDarkMuted, usage: 'Koyu alt bilgi (#12372A) üstündeki metinler.' },
    ], 3, 56);

    const lineNote = g.text('cizgi_token_notu', {
      text: 'İnce çizgiler (#12372A saydamlık): %16 satır · %25 bölüm ayırıcı · %48 çerçeve · koyu zeminde #FBF3EF %18 · Z ve K3 rozet yazısı #0A1F17',
      x: M,
      y: cy - 12,
      w: CW,
      size: 12,
      lineHeight: 16,
      family: 'mono',
      color: COLORS.inkSecondary,
    });
    cy = lineNote.bottom + 24;

    drawSwatchRow('palet_katlar', 'KAT RENKLERİ · YALNIZ KAT VE BÖLÜM ANLAMINDA', [
      { slug: 'kat_z', name: 'Zemin Kat', hex: FLOORS.Z.color, badgeText: 'Z', badgeColor: FLOORS.Z.textColor, usage: FLOORS.Z.legend },
      { slug: 'kat_k1', name: '1. Kat', hex: FLOORS.K1.color, badgeText: 'K1', badgeColor: FLOORS.K1.textColor, usage: FLOORS.K1.legend },
      { slug: 'kat_k2', name: '2. Kat', hex: FLOORS.K2.color, badgeText: 'K2', badgeColor: FLOORS.K2.textColor, usage: FLOORS.K2.legend },
      { slug: 'kat_k3', name: '3. Kat', hex: FLOORS.K3.color, badgeText: 'K3', badgeColor: FLOORS.K3.textColor, usage: FLOORS.K3.legend },
    ], 3, 56);

    // Tek uyari rengi (#B3261E)
    g.text('uyari_baslik', {
      text: 'UYARI RENGİ · TEK KULLANIM',
      x: M,
      y: cy,
      w: CW,
      size: 12,
      lineHeight: 14,
      weight: 'bold',
      family: 'mono',
      tracking: 40,
      color: COLORS.inkSecondary,
    });
    cy += 22;

    const emH = 74;
    g.group('palet_uyari', (ug) => {
      ug.rect('kart_zemin', {
        x: M,
        y: cy,
        w: CW,
        h: emH,
        r: RADIUS.paper,
        fill: COLORS.paper,
        stroke: COLORS.lineStrong,
        strokeWidth: 1,
      });
      ug.rect('renk_ornegi', {
        x: M + 1,
        y: cy + 1,
        w: 96,
        h: emH - 2,
        r: [RADIUS.paper, 0, 0, RADIUS.paper],
        fill: COLORS.emergency,
      });
      ug.text('kod_112', {
        text: '112',
        x: M + 1,
        y: cy + 1,
        w: 96,
        h: emH - 2,
        size: 18,
        lineHeight: 22,
        weight: 'bold',
        family: 'mono',
        color: COLORS.paper,
        align: 'center',
        valign: 'middle',
      });
      ug.text('ad', {
        text: 'Acil Durum Kırmızısı',
        x: M + 116,
        y: cy + 14,
        w: 360,
        size: 14.5,
        lineHeight: 19,
        weight: 'semibold',
        color: COLORS.ink,
      });
      ug.text('hex', {
        text: COLORS.emergency.toUpperCase(),
        x: M + 484,
        y: cy + 14,
        w: 110,
        size: 13,
        lineHeight: 19,
        weight: 'bold',
        family: 'mono',
        color: COLORS.emergency,
      });
      ug.text('kullanim', {
        text: 'Yalnız "Acil durumda 112\'yi arayın; kliniğimizde acil servis yoktur." notunda kullanılır. Hata kutusu, rozet veya süs rengi olarak kullanılmaz.',
        x: M + 116,
        y: cy + 38,
        w: CW - 136,
        size: 13,
        lineHeight: 18,
        color: COLORS.inkSecondary,
      });
    }, { layerColor: 'red', opened: false });

    colorBottom = cy + emH + 56;
    g.line('bolum_alt_cizgi', {
      x1: M,
      y1: colorBottom - 0.5,
      x2: R,
      y2: colorBottom - 0.5,
      stroke: COLORS.lineStrong,
      strokeWidth: 1,
    });
  }, { layerColor: 'yellow' });
  cursorY = colorBottom;

  // =========================================================================
  // 04. TIPOGRAFI (H1, H2, H3, GOVDE, KUCUK, VERI — SAYFALARLA AYNI DEGERLER)
  // =========================================================================
  let typoBottom = cursorY + 620;
  doc.section('04_tipografi', (g) => {
    const startY = cursorY + 56;
    const titleEnd = drawSectionTitle(g, {
      code: '03',
      title: 'Tipografi',
      x: M,
      y: startY,
      maxW: 720,
      rightNote: 'Bahnschrift · Segoe UI · Consolas (Windows)',
      containerRight: R,
    });

    let ty = titleEnd + 32;
    const metaX = webColX(1);
    const metaW = webSpanW(1, 3); // 302
    const sampleX = webColX(4);
    const sampleW = webSpanW(4, 9); // 954

    g.line('tipografi_ust_cizgi', {
      x1: M,
      y1: ty + 0.75,
      x2: R,
      y2: ty + 0.75,
      stroke: COLORS.ink,
      strokeWidth: 1.5,
    });

    const roles = [
      {
        slug: 'h1',
        role: 'H1 · Sayfa Başlığı',
        fontLabel: 'Bahnschrift Bold',
        metrics: '46 / 51 px · tracking -16',
        sample: '9 bölüm, 4 kat, tek bina.',
        style: { size: 46, lineHeight: 51, weight: 'bold', family: 'display', tracking: -16, color: COLORS.ink },
      },
      {
        slug: 'h2',
        role: 'H2 · Bölüm Başlığı',
        fontLabel: 'Bahnschrift Bold',
        metrics: '30 / 34 px · tracking -10',
        sample: `Bugün açık bölümler · ${CLINIC.todayLabel}`,
        style: { size: 30, lineHeight: 34, weight: 'bold', family: 'display', tracking: -10, color: COLORS.ink },
      },
      {
        slug: 'h3',
        role: 'H3 · Alt Başlık / Hekim',
        fontLabel: 'Bahnschrift Bold',
        metrics: '20 / 24 px (kart/detay 24 / 28)',
        sample: 'Uzm. Dr. Mehmet Özkan · Kardiyoloji · Oda 204',
        style: { size: 20, lineHeight: 24, weight: 'bold', family: 'display', tracking: 0, color: COLORS.ink },
      },
      {
        slug: 'govde',
        role: 'Gövde · Paragraf',
        fontLabel: 'Segoe UI Regular',
        metrics: '14 / 22 px (giriş 15.5 / 24 · mobil 14 / 18)',
        sample: 'Hangi bölümün hangi katta olduğunu, asansörden muayene odasına giden yolu ve tahlil sonuçlarınızı kliniğe gelmeden önce görün.',
        style: { size: 14, lineHeight: 22, weight: 'regular', family: 'sans', tracking: 0, color: COLORS.ink },
      },
      {
        slug: 'kucuk',
        role: 'Küçük · Dipnot / Açıklama',
        fontLabel: 'Segoe UI Regular',
        metrics: '12.5 / 18 px (mobil en az 12 / 16)',
        sample: 'Kan alma 08:00–11:00 saatleri arasındadır; aç karnına gelin. Danışma ve kayıt zemin katta, Z01 numaralı bankodadır.',
        style: { size: 12.5, lineHeight: 18, weight: 'regular', family: 'sans', tracking: 0, color: COLORS.inkSecondary },
      },
      {
        slug: 'veri',
        role: 'Veri · Oda / Saat / Kod',
        fontLabel: 'Consolas Bold',
        metrics: '13.5 / 18 px (tablo başlığı 12 px · +40)',
        sample: `K2 · Oda 204 · 08:30 – 16:30 · ${CLINIC.phone} · ${CLINIC.todayNumeric}`,
        style: { size: 13.5, lineHeight: 18, weight: 'bold', family: 'mono', tracking: 0, color: COLORS.ink },
      },
    ];

    roles.forEach((r, idx) => {
      const top = ty + 20;
      g.group(`tipografi_${r.slug}`, (rg) => {
        rg.text('rol', {
          text: r.role,
          x: metaX,
          y: top,
          w: metaW,
          size: 13.5,
          lineHeight: 18,
          weight: 'semibold',
          color: COLORS.ink,
        });
        rg.text('font', {
          text: r.fontLabel,
          x: metaX,
          y: top + 20,
          w: metaW,
          size: 12,
          lineHeight: 16,
          family: 'mono',
          color: COLORS.inkSecondary,
        });
        rg.text('olcu', {
          text: r.metrics,
          x: metaX,
          y: top + 38,
          w: metaW,
          size: 12,
          lineHeight: 16,
          family: 'mono',
          color: COLORS.inkSecondary,
        });

        const sm = rg.text('ornek', {
          text: r.sample,
          x: sampleX,
          y: top,
          w: sampleW,
          ...r.style,
        });

        const nextY = Math.max(top + 58, sm.bottom) + 20;
        rg.line('alt_cizgi', {
          x1: M,
          y1: nextY + 0.5,
          x2: R,
          y2: nextY + 0.5,
          stroke: idx === roles.length - 1 ? COLORS.lineStrong : COLORS.line,
          strokeWidth: 1,
        });
        ty = nextY;
      }, { opened: false });
    });

    typoBottom = ty + 56;
    g.line('bolum_alt_cizgi', {
      x1: M,
      y1: typoBottom - 0.5,
      x2: R,
      y2: typoBottom - 0.5,
      stroke: COLORS.lineStrong,
      strokeWidth: 1,
    });
  }, { layerColor: 'green' });
  cursorY = typoBottom;

  // =========================================================================
  // 05. BUTONLAR (BIRINCIL VE IKINCIL x NORMAL, HOVER, PASIF — g.akilli)
  // =========================================================================
  let btnBottom = cursorY + 460;
  doc.section('05_butonlar', (g) => {
    const startY = cursorY + 56;
    const titleEnd = drawSectionTitle(g, {
      code: '04',
      title: 'Butonlar',
      x: M,
      y: startY,
      maxW: 720,
      rightNote: 'Smart Object · 3 durum · Köşe 4 px',
      containerRight: R,
    });

    let by = titleEnd + 32;
    const cols = {
      type: { x: webColX(1), w: webSpanW(1, 3) },
      normal: { x: webColX(4), w: webSpanW(4, 3) },
      hover: { x: webColX(7), w: webSpanW(7, 3) },
      pasif: { x: webColX(10), w: webSpanW(10, 3) },
    };

    g.line('tablo_ust_cizgi', {
      x1: M,
      y1: by + 0.75,
      x2: R,
      y2: by + 0.75,
      stroke: COLORS.ink,
      strokeWidth: 1.5,
    });

    const headH = 36;
    [
      { slug: 'tur', label: 'TÜR', col: cols.type },
      { slug: 'normal', label: 'NORMAL', col: cols.normal },
      { slug: 'hover', label: 'HOVER', col: cols.hover },
      { slug: 'pasif', label: 'PASİF', col: cols.pasif },
    ].forEach((hd) => {
      g.text(`buton_th_${hd.slug}`, {
        text: hd.label,
        x: hd.col.x,
        y: by,
        w: hd.col.w,
        h: headH,
        size: 12,
        lineHeight: 14,
        weight: 'bold',
        family: 'mono',
        tracking: 40,
        color: COLORS.inkSecondary,
        valign: 'middle',
      });
    });
    by += headH;
    g.line('tablo_baslik_alt', {
      x1: M,
      y1: by + 0.5,
      x2: R,
      y2: by + 0.5,
      stroke: COLORS.lineStrong,
      strokeWidth: 1,
    });

    const buttonRows = [
      {
        tur: 'birincil',
        title: 'Birincil',
        desc: 'Ana eylem · 48 px · Segoe UI Semibold 14 px',
        etiket: 'Randevu Al',
      },
      {
        tur: 'ikincil',
        title: 'İkincil',
        desc: 'Yardımcı eylem · 1.5 px çizgi · 48 px',
        etiket: 'Sonuç Sorgula',
      },
    ];
    const states = ['normal', 'hover', 'pasif'];
    const rowH = 112;

    buttonRows.forEach((row) => {
      g.group(`buton_satir_${row.tur}`, (rg) => {
        rg.text('tur_baslik', {
          text: row.title,
          x: cols.type.x,
          y: by + 26,
          w: cols.type.w,
          size: 15,
          lineHeight: 20,
          weight: 'semibold',
          color: COLORS.ink,
        });
        rg.text('tur_aciklama', {
          text: row.desc,
          x: cols.type.x,
          y: by + 48,
          w: cols.type.w,
          size: 12,
          lineHeight: 17,
          color: COLORS.inkSecondary,
        });

        states.forEach((durum) => {
          const st = BUTON_STIL[row.tur][durum];
          const col = cols[durum];
          rg.akilli(`buton_${row.tur}_${durum}`, butonBileseni({
            tur: row.tur,
            durum,
            etiket: row.etiket,
            w: 162,
            h: 48,
            fontSize: 14,
          }), { x: col.x, y: by + 20 });

          const strokeLabel = st.stroke ? ` · Çizgi ${st.stroke.startsWith('#') ? st.stroke : '#12372A %25'}` : '';
          rg.text(`stil_${row.tur}_${durum}`, {
            text: `Dolgu ${st.fill}${strokeLabel}`,
            x: col.x,
            y: by + 76,
            w: col.w,
            size: 12,
            lineHeight: 15,
            family: 'mono',
            color: COLORS.inkSecondary,
          });
        });

        rg.line('alt_cizgi', {
          x1: M,
          y1: by + rowH + 0.5,
          x2: R,
          y2: by + rowH + 0.5,
          stroke: COLORS.line,
          strokeWidth: 1,
        });
      }, { opened: false });
      by += rowH;
    });

    // Ek satir: web ve mobildeki ikonlu / kompakt boyut ornekleri (ayni parametrelerle)
    const extraH = 114;
    g.group('buton_satir_varyantlar', (vg) => {
      vg.text('tur_baslik', {
        text: 'Kompakt ve ikonlu',
        x: cols.type.x,
        y: by + 26,
        w: cols.type.w,
        size: 15,
        lineHeight: 20,
        weight: 'semibold',
        color: COLORS.ink,
      });
      vg.text('tur_aciklama', {
        text: 'Web üst bar (40 px), Kardiyoloji ve mobil (350 px) örnekleri',
        x: cols.type.x,
        y: by + 48,
        w: cols.type.w,
        size: 12,
        lineHeight: 17,
        color: COLORS.inkSecondary,
      });

      vg.akilli('buton_ust_bar_ornek', butonBileseni({
        tur: 'birincil',
        durum: 'normal',
        etiket: 'Randevu Al',
        w: 136,
        h: 40,
        fontSize: 13.5,
      }), { x: webColX(4), y: by + 24 });
      vg.text('etiket_ust_bar', {
        text: '136 × 40 · Web üst bar',
        x: webColX(4),
        y: by + 76,
        w: 190,
        size: 12,
        lineHeight: 15,
        family: 'mono',
        color: COLORS.inkSecondary,
      });

      vg.akilli('buton_ikonlu_ikincil', butonBileseni({
        tur: 'ikincil',
        durum: 'normal',
        etiket: 'Telefonla Ara',
        w: 170,
        h: 48,
        fontSize: 14,
        icon: 'phone',
      }), { x: webColX(6), y: by + 20 });
      vg.text('etiket_telefon', {
        text: '170 × 48 · Telefon ikonu',
        x: webColX(6),
        y: by + 76,
        w: 190,
        size: 12,
        lineHeight: 15,
        family: 'mono',
        color: COLORS.inkSecondary,
      });

      vg.akilli('buton_mobil_birincil', butonBileseni({
        tur: 'birincil',
        durum: 'normal',
        etiket: 'Yol tarifini başlat',
        w: 350,
        h: 48,
        fontSize: 14,
        icon: 'navigation',
      }), { x: webColX(8), y: by + 20 });
      vg.text('etiket_mobil', {
        text: '350 × 48 · Mobil tam genişlik · Yol tarifi',
        x: webColX(8),
        y: by + 76,
        w: 380,
        size: 12,
        lineHeight: 15,
        family: 'mono',
        color: COLORS.inkSecondary,
      });

      vg.line('alt_cizgi', {
        x1: M,
        y1: by + extraH + 0.5,
        x2: R,
        y2: by + extraH + 0.5,
        stroke: COLORS.lineStrong,
        strokeWidth: 1,
      });
    }, { opened: false });

    btnBottom = by + extraH + 56;
    g.line('bolum_alt_cizgi', {
      x1: M,
      y1: btnBottom - 0.5,
      x2: R,
      y2: btnBottom - 0.5,
      stroke: COLORS.lineStrong,
      strokeWidth: 1,
    });
  }, { layerColor: 'blue' });
  cursorY = btnBottom;

  // =========================================================================
  // 06. FORM ELEMANLARI (METIN, SECIM, ONAY x NORMAL, ODAK, SECILI — g.akilli)
  // =========================================================================
  let formBottom = cursorY + 460;
  doc.section('06_form_elemanlari', (g) => {
    const startY = cursorY + 56;
    const titleEnd = drawSectionTitle(g, {
      code: '05',
      title: 'Form elemanları',
      x: M,
      y: startY,
      maxW: 720,
      rightNote: 'Smart Object · 3 tür × 3 durum · 4 kolon',
      containerRight: R,
    });

    let fy = titleEnd + 32;
    const fCols = [
      { durum: 'normal', label: 'NORMAL (1 px çizgi)', x: webColX(1), w: webSpanW(1, 4) },
      { durum: 'odak', label: 'ODAK (2 px mürekkep)', x: webColX(5), w: webSpanW(5, 4) },
      { durum: 'secili', label: 'SEÇİLİ (kâğıt vurgu / dolu)', x: webColX(9), w: webSpanW(9, 4) },
    ];

    g.line('form_ust_cizgi', {
      x1: M,
      y1: fy + 0.75,
      x2: R,
      y2: fy + 0.75,
      stroke: COLORS.ink,
      strokeWidth: 1.5,
    });

    const headH = 36;
    fCols.forEach((fc) => {
      g.text(`form_th_${fc.durum}`, {
        text: fc.label,
        x: fc.x,
        y: fy,
        w: fc.w,
        h: headH,
        size: 12,
        lineHeight: 14,
        weight: 'bold',
        family: 'mono',
        tracking: 35,
        color: COLORS.inkSecondary,
        valign: 'middle',
      });
    });
    fy += headH;
    g.line('form_baslik_alt', {
      x1: M,
      y1: fy + 0.5,
      x2: R,
      y2: fy + 0.5,
      stroke: COLORS.lineStrong,
      strokeWidth: 1,
    });

    const inputGroups = [
      {
        tur: 'metin',
        heading: 'METİN ALANI · 48 PX',
        h: 48,
        labels: {
          normal: '0 (5XX) XXX XX XX',
          odak: 'Ayşe Kaya',
          secili: 'Kardiyoloji · Oda 204',
        },
      },
      {
        tur: 'secim',
        heading: 'SEÇİM ALANI · 48 PX',
        h: 48,
        labels: {
          normal: 'Kardiyoloji Muayenesi (Oda 204)',
          odak: `${CLINIC.todayLabel} · 13:30`,
          secili: '2. Kat (K2) · Kardiyoloji',
        },
      },
      {
        tur: 'onay',
        heading: 'ONAY KUTUSU · 44 PX',
        h: 44,
        labels: {
          normal: 'KVKK aydınlatma metnini okudum.',
          odak: 'SMS ile randevu hatırlatması istiyorum.',
          secili: 'Randevu kaydım için onaylıyorum.',
        },
      },
    ];

    inputGroups.forEach((grp, idx) => {
      const rowTop = fy + 20;
      g.group(`form_satir_${grp.tur}`, (fg) => {
        fg.text('tur_etiket', {
          text: grp.heading,
          x: M,
          y: rowTop,
          w: CW,
          size: 12,
          lineHeight: 14,
          weight: 'bold',
          family: 'mono',
          tracking: 35,
          color: COLORS.inkSecondary,
        });

        fCols.forEach((fc) => {
          fg.akilli(`girdi_${grp.tur}_${fc.durum}`, girdi({
            tur: grp.tur,
            durum: fc.durum,
            etiket: grp.labels[fc.durum],
            w: fc.w,
            h: grp.h,
          }), { x: fc.x, y: rowTop + 22 });
        });

        const nextY = rowTop + 22 + grp.h + 22;
        fg.line('alt_cizgi', {
          x1: M,
          y1: nextY + 0.5,
          x2: R,
          y2: nextY + 0.5,
          stroke: idx === inputGroups.length - 1 ? COLORS.lineStrong : COLORS.line,
          strokeWidth: 1,
        });
        fy = nextY;
      }, { opened: false });
    });

    formBottom = fy + 56;
    g.line('bolum_alt_cizgi', {
      x1: M,
      y1: formBottom - 0.5,
      x2: R,
      y2: formBottom - 0.5,
      stroke: COLORS.lineStrong,
      strokeWidth: 1,
    });
  }, { layerColor: 'yellow' });
  cursorY = formBottom;

  // =========================================================================
  // 07. IKON SETI (24 PX, 1.5 PX CIZGI, ADLARIYLA — 6 sutun = 12 kolon)
  // =========================================================================
  let iconBottom = cursorY + 460;
  doc.section('07_ikon_seti', (g) => {
    const startY = cursorY + 56;
    const titleEnd = drawSectionTitle(g, {
      code: '06',
      title: 'İkon seti',
      x: M,
      y: startY,
      maxW: 720,
      rightNote: '24 × 24 px · 1.5 px çizgi · Yalnız işlevsel kullanım',
      containerRight: R,
    });

    const icons = [
      { id: 'phone', label: 'Telefon', usage: 'Üst bar, iletişim' },
      { id: 'calendar', label: 'Takvim', usage: 'Randevu tarihi' },
      { id: 'clock', label: 'Saat', usage: 'Çalışma saatleri' },
      { id: 'mapPin', label: 'Konum', usage: 'Adres, kat ve oda' },
      { id: 'navigation', label: 'Yol Tarifi', usage: '3D rota yönlendirme' },
      { id: 'rotate3d', label: '3D Döndür', usage: 'Bina kesiti kontrolü' },
      { id: 'fileText', label: 'Belge / Sonuç', usage: 'Tahlil sonuç belgesi' },
      { id: 'flask', label: 'Laboratuvar', usage: 'Kan alma bölümü' },
      { id: 'pill', label: 'Reçete', usage: 'Mobil hızlı işlemler' },
      { id: 'bell', label: 'Bildirim', usage: 'Mobil üst bar' },
      { id: 'home', label: 'Ana Sayfa', usage: 'Mobil alt menü' },
      { id: 'user', label: 'Profil', usage: 'Mobil alt menü' },
      { id: 'menu', label: 'Menü', usage: 'Mobil menü açma' },
      { id: 'close', label: 'Kapat', usage: 'Mobil menü kapatma' },
      { id: 'check', label: 'Onay', usage: 'KVKK onay kutusu' },
      { id: 'download', label: 'İndir', usage: 'Sonuç PDF indirme' },
      { id: 'chevronRight', label: 'İleri', usage: 'Liste satır geçişi' },
      { id: 'chevronLeft', label: 'Geri', usage: 'Önceki ekran dönüş' },
      { id: 'chevronDown', label: 'Açılır Ok', usage: 'Menü ve seçim alanı' },
      { id: 'image', label: 'Görsel', usage: 'Görsel yer tutucu' },
      { id: 'signal', label: 'Sinyal', usage: 'Mobil durum çubuğu' },
      { id: 'wifi', label: 'Wi-Fi', usage: 'Mobil durum çubuğu' },
      { id: 'battery', label: 'Pil', usage: 'Mobil durum çubuğu' },
    ];

    const gridY = titleEnd + 32;
    const colsPerRow = 6;
    const cellH = 96;
    const rowGap = 16;

    g.group('ikon_izgarasi', (ig) => {
      icons.forEach((ic, idx) => {
        const row = Math.floor(idx / colsPerRow);
        const colIdx = idx % colsPerRow;
        const startCol = 1 + colIdx * 2;
        const cx = webColX(startCol);
        const cw = webSpanW(startCol, 2); // 193
        const cy = gridY + row * (cellH + rowGap);

        ig.group(`ikon_${ic.id}`, (cg) => {
          cg.rect('hucre_zemin', {
            x: cx,
            y: cy,
            w: cw,
            h: cellH,
            r: RADIUS.paper,
            fill: COLORS.paper,
            stroke: COLORS.line,
            strokeWidth: 1,
          });
          cg.icon('simge', {
            icon: ic.id,
            x: cx + Math.round((cw - 24) / 2),
            y: cy + 16,
            size: 24,
            color: COLORS.ink,
            strokeWidth: 1.5,
          });
          cg.text('ad', {
            text: ic.label,
            x: cx + 8,
            y: cy + 50,
            w: cw - 16,
            size: 12.5,
            lineHeight: 16,
            weight: 'semibold',
            color: COLORS.ink,
            align: 'center',
          });
          cg.text('kod', {
            text: ic.usage,
            x: cx + 8,
            y: cy + 68,
            w: cw - 16,
            size: 12,
            lineHeight: 14,
            color: COLORS.inkSecondary,
            align: 'center',
          });
        }, { opened: false });
      });
    });

    const totalRows = Math.ceil(icons.length / colsPerRow);
    iconBottom = gridY + totalRows * cellH + (totalRows - 1) * rowGap + 56;
    g.line('bolum_alt_cizgi', {
      x1: M,
      y1: iconBottom - 0.5,
      x2: R,
      y2: iconBottom - 0.5,
      stroke: COLORS.lineStrong,
      strokeWidth: 1,
    });
  }, { layerColor: 'gray' });
  cursorY = iconBottom;

  // =========================================================================
  // 08. KAT ROZETLERI VE KAPI TABELASI (Kolon 1-5 rozetler / Kolon 6-12 tabelalar)
  // =========================================================================
  let signBottom = cursorY + 360;
  doc.section('08_kat_ve_tabela', (g) => {
    const startY = cursorY + 56;
    const titleEnd = drawSectionTitle(g, {
      code: '07',
      title: 'Kat rozetleri ve kapı tabelası',
      x: M,
      y: startY,
      maxW: 760,
      rightNote: 'Smart Object · Kat rozeti ve kapı tabelası',
      containerRight: R,
    });

    const contentY = titleEnd + 32;
    const leftW = webSpanW(1, 5); // 519

    // Sol: Kat rozetleri (30x24 px, web ve mobildeki ayni parametre)
    g.text('rozet_baslik', {
      text: 'KAT ROZETLERİ · 30 × 24 PX',
      x: M,
      y: contentY,
      w: leftW,
      size: 12,
      lineHeight: 14,
      weight: 'bold',
      family: 'mono',
      tracking: 35,
      color: COLORS.inkSecondary,
    });

    let ry = contentY + 22;
    g.line('rozet_ust_cizgi', {
      x1: M,
      y1: ry + 0.5,
      x2: M + leftW,
      y2: ry + 0.5,
      stroke: COLORS.lineStrong,
      strokeWidth: 1,
    });

    g.group('kat_rozetleri', (rg) => {
      ['Z', 'K1', 'K2', 'K3'].forEach((code) => {
        const floor = FLOORS[code];
        const rowH = 48;
        rg.group(`rozet_satir_${code}`, (sg) => {
          sg.akilli(`kat_rozeti_${code}`, katRozeti({ kat: code, w: 30, h: 24 }), {
            x: M,
            y: ry + (rowH - 24) / 2,
          });
          sg.text('kat_adi', {
            text: floor.label,
            x: M + 42,
            y: ry,
            w: 70,
            h: rowH,
            size: 13.5,
            lineHeight: 18,
            weight: 'semibold',
            color: COLORS.ink,
            valign: 'middle',
          });
          sg.text('hex', {
            text: floor.color.toUpperCase(),
            x: M + 114,
            y: ry,
            w: 74,
            h: rowH,
            size: 12,
            lineHeight: 16,
            family: 'mono',
            color: COLORS.inkSecondary,
            valign: 'middle',
          });
          sg.text('bolumler', {
            text: floor.legend,
            x: M + 194,
            y: ry,
            w: leftW - 194,
            h: rowH,
            size: 12,
            lineHeight: 16,
            color: COLORS.inkSecondary,
            valign: 'middle',
          });
          sg.line('alt_cizgi', {
            x1: M,
            y1: ry + rowH + 0.5,
            x2: M + leftW,
            y2: ry + rowH + 0.5,
            stroke: COLORS.line,
            strokeWidth: 1,
          });
        }, { opened: false });
        ry += rowH;
      });
    });

    // Sag (Kolon 6-12): Kapi tabelalari (85x85 liste + 120x120 bolum detayi)
    const rightX = webColX(6);
    const rightW = webSpanW(6, 7); // 737

    g.text('tabela_baslik', {
      text: 'KAPI TABELASI · 85 × 85 PX (LİSTE) VE 120 × 120 PX (DETAY)',
      x: rightX,
      y: contentY,
      w: rightW,
      size: 12,
      lineHeight: 14,
      weight: 'bold',
      family: 'mono',
      tracking: 35,
      color: COLORS.inkSecondary,
    });
    g.line('tabela_ust_cizgi', {
      x1: rightX,
      y1: contentY + 22.5,
      x2: R,
      y2: contentY + 22.5,
      stroke: COLORS.lineStrong,
      strokeWidth: 1,
    });

    const plateY = contentY + 42;
    const smallPlates = [
      { kat: 'Z', oda: 'Z01', label: 'Z01 · Danışma' },
      { kat: 'K1', oda: '101', label: '101 · Dahiliye' },
      { kat: 'K2', oda: '204', label: '204 · Kardiyoloji' },
      { kat: 'K3', oda: '301', label: '301 · Görüntüleme' },
    ];

    g.group('kapi_tabelalari', (kg) => {
      smallPlates.forEach((sp, idx) => {
        const px = rightX + idx * 108;
        drawKapiTabelasi(kg, `kapi_tabelasi_${sp.oda}_85`, {
          kat: sp.kat,
          oda: sp.oda,
          x: px,
          y: plateY + 18,
          w: 85,
          h: 85,
        });
        kg.text(`etiket_${sp.oda}`, {
          text: sp.label,
          x: px - 10,
          y: plateY + 112,
          w: 105,
          size: 12,
          lineHeight: 15,
          family: 'mono',
          color: COLORS.inkSecondary,
          align: 'center',
        });
      });

      // Ayirici dikey cizgi
      const sepX = rightX + 448;
      kg.line('boyut_ayirici', {
        x1: sepX + 0.5,
        y1: plateY,
        x2: sepX + 0.5,
        y2: plateY + 148,
        stroke: COLORS.line,
        strokeWidth: 1,
      });

      // 120x120 detay sayfasi boyutu (web-kardiyoloji.js ile ayni)
      const bigX = sepX + 34;
      drawKapiTabelasi(kg, 'kapi_tabelasi_204_120', {
        kat: 'K2',
        oda: '204',
        x: bigX,
        y: plateY,
        w: 120,
        h: 120,
      });
      kg.text('etiket_204_120', {
        text: '120 × 120 px · Detay',
        x: bigX - 10,
        y: plateY + 128,
        w: 140,
        size: 12,
        lineHeight: 15,
        family: 'mono',
        color: COLORS.inkSecondary,
        align: 'center',
      });
    });

    const signNote = g.text('tabela_kural_notu', {
      text: 'Hekim listelerinde 85×85 px, bölüm detay sayfalarında 120×120 px kullanılır. Kat rengi, üstte Consolas kat kodu, altta büyük Bahnschrift oda numarası yer alır.',
      x: rightX,
      y: plateY + 162,
      w: rightW,
      size: 12.5,
      lineHeight: 18,
      color: COLORS.inkSecondary,
    });

    signBottom = Math.max(ry, signNote.bottom) + 56;
    g.line('bolum_alt_cizgi', {
      x1: M,
      y1: signBottom - 0.5,
      x2: R,
      y2: signBottom - 0.5,
      stroke: COLORS.lineStrong,
      strokeWidth: 1,
    });
  }, { layerColor: 'green' });
  cursorY = signBottom;

  // =========================================================================
  // 09. 12 KOLON VE 4 KOLON GRID SEMASI (Kolon 1-8 web / Kolon 9-12 mobil)
  // =========================================================================
  let gridBottom = cursorY + 380;
  doc.section('09_izgara_semasi', (g) => {
    const startY = cursorY + 56;
    const titleEnd = drawSectionTitle(g, {
      code: '08',
      title: '12 kolon ve 4 kolon grid şeması',
      x: M,
      y: startY,
      maxW: 780,
      rightNote: 'PSD kılavuz çizgileriyle uyumlu ölçüler',
      containerRight: R,
    });

    const contentY = titleEnd + 32;

    // Sol (Kolon 1-8): Web 12 kolon izgarasi (1440 px -> 845 px olcekli sema)
    const webBoxX = webColX(1);
    const webBoxW = webSpanW(1, 8); // 845
    const webBoxH = 224;
    const webDiagY = contentY + 24;

    g.text('web_grid_baslik', {
      text: 'WEB · 12 KOLON IZGARA (1440 PX)',
      x: webBoxX,
      y: contentY,
      w: webBoxW,
      size: 12,
      lineHeight: 14,
      weight: 'bold',
      family: 'mono',
      tracking: 35,
      color: COLORS.inkSecondary,
    });

    g.group('sema_web_12_kolon', (wg) => {
      wg.rect('tuval_cerceve', {
        x: webBoxX,
        y: webDiagY,
        w: webBoxW,
        h: webBoxH,
        r: RADIUS.paper,
        fill: COLORS.paper,
        stroke: COLORS.lineDark,
        strokeWidth: 1,
      });

      const scale = webBoxW / SPACE.webWidth;
      const mW = SPACE.webMargin * scale;
      const gutW = SPACE.webGutter * scale;
      const colW = ((SPACE.webContainer - SPACE.webGutter * (SPACE.webCols - 1)) / SPACE.webCols) * scale;

      // Sol ve sag kenar boslugu taramasi
      wg.rect('kenar_sol', {
        x: webBoxX + 1,
        y: webDiagY + 1,
        w: mW - 1,
        h: webBoxH - 2,
        fill: COLORS.paperAlt,
      });
      wg.rect('kenar_sag', {
        x: webBoxX + webBoxW - mW,
        y: webDiagY + 1,
        w: mW - 1,
        h: webBoxH - 2,
        fill: COLORS.paperAlt,
      });
      wg.text('kenar_sol_etiket', {
        text: '80',
        x: webBoxX,
        y: webDiagY + 8,
        w: mW,
        h: 18,
        size: 12,
        lineHeight: 14,
        family: 'mono',
        color: COLORS.inkSecondary,
        align: 'center',
        valign: 'middle',
      });
      wg.text('kenar_sag_etiket', {
        text: '80',
        x: webBoxX + webBoxW - mW,
        y: webDiagY + 8,
        w: mW,
        h: 18,
        size: 12,
        lineHeight: 14,
        family: 'mono',
        color: COLORS.inkSecondary,
        align: 'center',
        valign: 'middle',
      });

      // 12 kolon cubugu
      for (let i = 0; i < SPACE.webCols; i++) {
        const cx = webBoxX + mW + i * (colW + gutW);
        wg.rect(`kolon_${i + 1}`, {
          x: cx,
          y: webDiagY + 32,
          w: colW,
          h: webBoxH - 54,
          fill: rgba(COLORS.ink, 0.08),
          stroke: COLORS.lineStrong,
          strokeWidth: 1,
        });
        wg.text(`kolon_no_${i + 1}`, {
          text: String(i + 1).padStart(2, '0'),
          x: cx,
          y: webDiagY + 8,
          w: colW,
          h: 18,
          size: 12,
          lineHeight: 14,
          weight: 'bold',
          family: 'mono',
          color: COLORS.ink,
          align: 'center',
          valign: 'middle',
        });
      }

      wg.text('web_olcu_notu', {
        text: 'Genişlik: 1440 px · İçerik: 1280 px · Kenar: 80 px · 12 kolon (~84.7 px) · Oluk: 24 px',
        x: webBoxX,
        y: webDiagY + webBoxH + 14,
        w: webBoxW,
        size: 12,
        lineHeight: 17,
        family: 'mono',
        color: COLORS.inkSecondary,
      });
    }, { opened: false });

    // Sag (Kolon 9-12): Mobil 4 kolon izgarasi (390x844 px)
    const mobBoxX = webColX(9);
    const mobBoxW = webSpanW(9, 4); // 411
    const mobDiagW = 216;
    const mobDiagH = webBoxH;

    g.text('mobil_grid_baslik', {
      text: 'MOBİL · 4 KOLON IZGARA (390 × 844 PX)',
      x: mobBoxX,
      y: contentY,
      w: mobBoxW,
      size: 12,
      lineHeight: 14,
      weight: 'bold',
      family: 'mono',
      tracking: 35,
      color: COLORS.inkSecondary,
    });

    g.group('sema_mobil_4_kolon', (mg) => {
      mg.rect('ekran_cerceve', {
        x: mobBoxX,
        y: webDiagY,
        w: mobDiagW,
        h: mobDiagH,
        r: RADIUS.paper,
        fill: COLORS.paper,
        stroke: COLORS.lineDark,
        strokeWidth: 1,
      });

      const mScale = mobDiagW / SPACE.mobileWidth;
      const mmW = SPACE.mobileMargin * mScale;
      const mGutW = SPACE.mobileGutter * mScale;
      const mColW = ((SPACE.mobileContent - SPACE.mobileGutter * (SPACE.mobileCols - 1)) / SPACE.mobileCols) * mScale;

      mg.rect('kenar_sol', {
        x: mobBoxX + 1,
        y: webDiagY + 1,
        w: mmW - 1,
        h: mobDiagH - 2,
        fill: COLORS.paperAlt,
      });
      mg.rect('kenar_sag', {
        x: mobBoxX + mobDiagW - mmW,
        y: webDiagY + 1,
        w: mmW - 1,
        h: mobDiagH - 2,
        fill: COLORS.paperAlt,
      });

      for (let i = 0; i < SPACE.mobileCols; i++) {
        const cx = mobBoxX + mmW + i * (mColW + mGutW);
        mg.rect(`kolon_${i + 1}`, {
          x: cx,
          y: webDiagY + 32,
          w: mColW,
          h: mobDiagH - 54,
          fill: rgba(COLORS.ink, 0.08),
          stroke: COLORS.lineStrong,
          strokeWidth: 1,
        });
        mg.text(`kolon_no_${i + 1}`, {
          text: String(i + 1).padStart(2, '0'),
          x: cx,
          y: webDiagY + 8,
          w: mColW,
          h: 18,
          size: 12,
          lineHeight: 14,
          weight: 'bold',
          family: 'mono',
          color: COLORS.ink,
          align: 'center',
          valign: 'middle',
        });
      }

      // Sagda kompakt mobil olcu tablosu
      const specX = mobBoxX + mobDiagW + 18;
      const specW = mobBoxW - mobDiagW - 18; // 177
      const mobSpecs = [
        { slug: 'ekran', key: 'EKRAN', val: '390 × 844' },
        { slug: 'icerik', key: 'İÇERİK', val: '350 px' },
        { slug: 'kenar', key: 'KENAR', val: '20 px' },
        { slug: 'kolon', key: 'KOLON', val: '4 (75.5 px)' },
        { slug: 'oluk', key: 'OLUK', val: '16 px' },
        { slug: 'dokunma', key: 'DOKUNMA', val: '≥ 44 px' },
        { slug: 'metin', key: 'METİN', val: '≥ 12 px' },
      ];
      mobSpecs.forEach((ms, idx) => {
        const sy = webDiagY + idx * 32;
        mg.text(`olcu_key_${ms.slug}`, {
          text: ms.key,
          x: specX,
          y: sy,
          w: 76,
          h: 32,
          size: 12,
          lineHeight: 14,
          weight: 'bold',
          family: 'mono',
          color: COLORS.inkSecondary,
          valign: 'middle',
        });
        mg.text(`olcu_val_${ms.slug}`, {
          text: ms.val,
          x: specX + 76,
          y: sy,
          w: specW - 76,
          h: 32,
          size: 12,
          lineHeight: 15,
          weight: 'bold',
          family: 'mono',
          color: COLORS.ink,
          align: 'right',
          valign: 'middle',
        });
        mg.line(`olcu_cizgi_${ms.slug}`, {
          x1: specX,
          y1: sy + 32.5,
          x2: specX + specW,
          y2: sy + 32.5,
          stroke: COLORS.line,
          strokeWidth: 1,
        });
      });

      mg.text('mobil_olcu_notu', {
        text: 'Tek kolon içerik · Dokunma ≥ 44 px',
        x: mobBoxX,
        y: webDiagY + mobDiagH + 14,
        w: mobBoxW,
        size: 12,
        lineHeight: 17,
        family: 'mono',
        color: COLORS.inkSecondary,
      });
    }, { opened: false });

    gridBottom = webDiagY + webBoxH + 34 + 64;
  }, { layerColor: 'blue' });
  cursorY = gridBottom;

  // =========================================================================
  // 10. ALT BILGI SERIDI
  // =========================================================================
  const footerH = 84;
  doc.section('10_alt_bilgi', (g) => {
    const fy = cursorY;
    g.rect('arkaplan', { x: 0, y: fy, w: W, h: footerH, fill: COLORS.ink });
    g.akilli('alt_logo_isaret', logo({ size: 24, ters: true }), { x: M, y: fy + 30 });
    g.text('alt_baslik', {
      text: `${CLINIC.name} · Stil Rehberi`,
      x: M + 34,
      y: fy,
      w: 360,
      h: footerH,
      size: 14,
      lineHeight: 18,
      weight: 'bold',
      family: 'display',
      color: COLORS.inkOnDark,
      valign: 'middle',
    });
    g.text('alt_bilgi_sag', {
      text: '72 ppi · RGB · Bahnschrift · Segoe UI · Consolas · Okul projesi',
      x: webColX(6),
      y: fy,
      w: webSpanW(6, 7),
      h: footerH,
      size: 12,
      lineHeight: 16,
      family: 'mono',
      color: COLORS.inkOnDarkMuted,
      align: 'right',
      valign: 'middle',
    });
  }, { layerColor: 'gray' });

  doc.height = Math.round(cursorY + footerH);
  return doc;
}

module.exports = { buildStilRehberiDoc };
