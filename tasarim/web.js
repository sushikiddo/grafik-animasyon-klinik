'use strict';

const { COLORS, FLOORS, CLINIC, RADIUS, SPACE, webColX, webSpanW } = require('./lib/tokens');
const { DocBuilder } = require('./lib/doc');
const { place3dRender } = require('./lib/assets3d');
const { butonBileseni, katRozeti, logo } = require('./lib/bilesenler');
const { drawKapiTabelasi } = require('./lib/kapiTabelasi');
const { drawKroki } = require('./lib/kroki');

const WEB_COMPS = ['01_varsayilan', '02_menu_acik', '03_buton_hover', '04_kat_2_secili'];

// ---------------------------------------------------------------------------
// Ortak yardimcilar (uc web sayfasinda paylasilir)
// ---------------------------------------------------------------------------

function clamp(val, min, max) {
  return Math.max(min, Math.min(max, val));
}

function placeFloorBadge(g, name, { code, x, y, w = 30, h = 24 }) {
  g.akilli(name, katRozeti({ kat: code, w, h }), { x, y });
}

// Tabela gibi bolum basligi: solda siyah kare icinde sira kodu + Bahnschrift baslik
function drawSectionTitle(g, { code, title, x, y, maxW = 900, rightNote = null, containerRight = 1360 }) {
  const box = 34;
  g.group('bolum_basligi', (h) => {
    h.rect('kod_kutu', {
      x,
      y,
      w: box,
      h: box,
      r: RADIUS.paper,
      fill: COLORS.ink,
    });
    h.text('kod_yazi', {
      text: code,
      x,
      y,
      w: box,
      h: box,
      size: 13.5,
      lineHeight: 16,
      weight: 'bold',
      family: 'mono',
      color: COLORS.paper,
      align: 'center',
      valign: 'middle',
    });
    h.text('baslik', {
      text: title,
      x: x + box + 16,
      y: y - 1,
      w: maxW,
      h: box + 2,
      size: 30,
      lineHeight: 34,
      weight: 'bold',
      family: 'display',
      tracking: -10,
      color: COLORS.ink,
      valign: 'middle',
    });
    if (rightNote) {
      h.text('sag_not', {
        text: rightNote,
        x: containerRight - 360,
        y,
        w: 360,
        h: box,
        size: 13,
        lineHeight: 18,
        color: COLORS.inkSecondary,
        align: 'right',
        valign: 'middle',
      });
    }
  });
  return y + box;
}

// Ekmek kirintisi (ic sayfalarin ustunde tek satir yol gostergesi)
function drawBreadcrumb(g, items, { x, y }) {
  let bx = x;
  const h = 20;
  g.group('ekmek_kirintisi', (bc) => {
    items.forEach((item, idx) => {
      const isLast = idx === items.length - 1;
      const weight = isLast ? 'semibold' : 'regular';
      const m = bc.measureText({ text: item.label, size: 12.5, lineHeight: 16, weight });
      bc.text(`adim_${item.slug}`, {
        text: item.label,
        x: bx,
        y,
        h,
        size: 12.5,
        lineHeight: 16,
        weight,
        color: isLast ? COLORS.ink : COLORS.inkSecondary,
        valign: 'middle',
      });
      bx += Math.ceil(m.width);
      if (!isLast) {
        bc.text(`ayirici_${idx}`, {
          text: '/',
          x: bx + 8,
          y,
          w: 10,
          h,
          size: 12,
          lineHeight: 16,
          family: 'mono',
          color: COLORS.inkSubtle,
          align: 'center',
          valign: 'middle',
        });
        bx += 26;
      }
    });
  }, { opened: false });
  return y + h;
}

// 3D kat plani ustunde duz, golgesiz tabela etiketi (1 px cizgi, ortak kat rozeti)
function drawFlatPinTag(g, name, { text, x, y, badgeCode = null, mono = false }) {
  const fontSize = mono ? 11 : 11.5;
  const family = mono ? 'mono' : 'sans';
  const weight = mono ? 'bold' : 'semibold';
  const m = g.measureText({ text, size: fontSize, lineHeight: 15, weight, family });
  const padX = 8;
  const badgeW = badgeCode ? 30 : 0;
  const badgeGap = badgeCode ? 6 : 0;
  const w = Math.ceil(m.width + padX * 2 + badgeW + badgeGap);
  const h = badgeCode ? 30 : 26;

  g.group(name, (t) => {
    t.rect('zemin', {
      x,
      y,
      w,
      h,
      r: RADIUS.paper,
      fill: COLORS.paper,
      stroke: COLORS.lineDark,
      strokeWidth: 1,
    });
    if (badgeCode) {
      placeFloorBadge(t, 'rozet', {
        code: badgeCode,
        x: x + 4,
        y: y + 3,
      });
    }
    t.text('yazi', {
      text,
      x: x + (badgeCode ? 4 + 30 + badgeGap : padX),
      y,
      h,
      size: fontSize,
      lineHeight: 15,
      weight,
      family,
      color: COLORS.ink,
      valign: 'middle',
    });
  }, { opened: false });

  return { x, y, w, h };
}

// Tek kirmizi uyari notu (#B3261E yalniz 112 notunda)
function drawEmergencyNote(g, { x, y, w, text = CLINIC.emergencyNote, groupName = 'acil_durum_notu' }) {
  const m = g.measureText({ text, w: w - 16, size: 13.5, lineHeight: 19, weight: 'semibold' });
  const h = Math.max(36, m.height + 8);
  g.group(groupName, (em) => {
    em.rect('sol_serit', {
      x,
      y,
      w: 3,
      h,
      fill: COLORS.emergency,
    });
    em.text('metin', {
      text,
      x: x + 14,
      y,
      w: w - 14,
      h,
      size: 13.5,
      lineHeight: 19,
      weight: 'semibold',
      color: COLORS.emergency,
      valign: 'middle',
    });
  }, { layerColor: 'red' });
  return y + h;
}

// ---------------------------------------------------------------------------
// Ortak ust bar (tum web sayfalarinda tek fonksiyon)
// ---------------------------------------------------------------------------

function addWebHeader(doc, { activeNav = null, withComps = false } = {}) {
  const W = SPACE.webWidth;
  const M = SPACE.webMargin;
  const CW = SPACE.webContainer;
  const R = M + CW;
  const headerH = 80;

  doc.section('01_ust_bar', (g) => {
    g.rect('arkaplan', { x: 0, y: 0, w: W, h: headerH, fill: COLORS.bg });
    g.line('alt_cizgi', {
      x1: 0,
      y1: headerH - 0.5,
      x2: W,
      y2: headerH - 0.5,
      stroke: COLORS.lineStrong,
      strokeWidth: 1,
    });

    // Sol: ortak akilli logo isareti + klinik adi
    g.group('logo', (l) => {
      l.akilli('logo_isareti', logo({ size: 36, ters: false }), { x: M, y: 22 });
      l.text('logo_yazisi', {
        text: CLINIC.name,
        x: M + 46,
        y: 22,
        h: 36,
        size: 19,
        lineHeight: 22,
        weight: 'bold',
        family: 'display',
        tracking: -8,
        color: COLORS.ink,
        valign: 'middle',
      });
    });

    // Sag: telefon + akilli Randevu Al dugmesi
    const btnW = 136;
    const btnH = 40;
    const btnX = R - btnW;
    const btnY = (headerH - btnH) / 2;
    const phoneM = g.measureText({ text: CLINIC.phone, size: 12.5, lineHeight: 16, weight: 'bold', family: 'mono' });
    const phoneIconSize = 15;
    const phoneRightX = btnX - 24;
    const phoneTextX = Math.round(phoneRightX - phoneM.width);
    const phoneIconX = phoneTextX - phoneIconSize - 7;

    g.group('sag_eylemler', (s) => {
      s.icon('ikon_telefon', {
        icon: 'phone',
        x: phoneIconX,
        y: (headerH - phoneIconSize) / 2,
        size: phoneIconSize,
        color: COLORS.ink,
        strokeWidth: 1.5,
      });
      s.text('telefon_no', {
        text: CLINIC.phone,
        x: phoneTextX,
        y: 0,
        h: headerH,
        size: 12.5,
        lineHeight: 16,
        weight: 'bold',
        family: 'mono',
        color: COLORS.ink,
        valign: 'middle',
      });
      s.akilli('buton_ust_randevu_al', butonBileseni({
        tur: 'birincil',
        durum: 'normal',
        etiket: 'Randevu Al',
        w: btnW,
        h: btnH,
        fontSize: 13.5,
      }), { x: btnX, y: btnY });
    });

    // Orta: menu (logo ve telefon arasina ortalanir)
    const navItems = [
      { slug: 'bolumler', label: 'Bölümler', hasDropdown: true },
      { slug: 'hekimler', label: 'Hekimler', hasDropdown: false },
      { slug: 'yol_bulma', label: 'Binada Yol Bulma', hasDropdown: false },
      { slug: 'sonuc_sorgula', label: 'Sonuç Sorgula', hasDropdown: false },
      { slug: 'iletisim', label: 'İletişim', hasDropdown: false },
    ];
    const navGap = 28;
    const navWidths = navItems.map((it) => {
      const tw = g.measureText({ text: it.label, size: 13.5, lineHeight: 18, weight: 'semibold' }).width;
      return Math.ceil(tw + (it.hasDropdown ? 16 : 0));
    });
    const totalNavW = navWidths.reduce((a, b) => a + b, 0) + navGap * (navItems.length - 1);
    const freeLeft = M + 185;
    const freeRight = phoneIconX - 24;
    let nx = Math.round(freeLeft + (freeRight - freeLeft - totalNavW) / 2);

    let bolumlerPos = null;
    g.group('menu', (m) => {
      navItems.forEach((it, i) => {
        const itemX = nx;
        const itemW = navWidths[i];
        if (it.slug === 'bolumler') {
          bolumlerPos = { x: itemX, w: itemW };
        }
        m.text(`menu_${it.slug}`, {
          text: it.label,
          x: itemX,
          y: 0,
          h: headerH,
          size: 13.5,
          lineHeight: 18,
          weight: 'semibold',
          color: COLORS.ink,
          valign: 'middle',
        });
        if (it.hasDropdown) {
          m.icon(`ikon_ok_${it.slug}`, {
            icon: 'chevronDown',
            x: itemX + itemW - 12,
            y: (headerH - 12) / 2 + 1,
            size: 12,
            color: COLORS.inkSecondary,
            strokeWidth: 1.6,
          });
        }
        if (activeNav === it.slug) {
          m.rect(`menu_${it.slug}_aktif_cizgi`, {
            x: itemX,
            y: headerH - 2,
            w: itemW,
            h: 2,
            fill: COLORS.ink,
          });
        }
        nx += itemW + navGap;
      });
    });

    // Ana sayfa 02_menu_acik comp'u: Bolumler acilir menusu (ust barin ust katmaninda, hero ustune cizilir)
    if (withComps && bolumlerPos) {
      g.group('bolumler_acilir_menu', (dd) => {
        // Bolumler ogesi altinda aktif cizgi
        dd.rect('menu_bolumler_aktif', {
          x: bolumlerPos.x,
          y: headerH - 2,
          w: bolumlerPos.w,
          h: 2,
          fill: COLORS.ink,
        });

        const dropY = headerH;
        const dropH = 236;
        dd.rect('panel_zemini', {
          x: M,
          y: dropY,
          w: CW,
          h: dropH,
          r: [0, 0, RADIUS.paper, RADIUS.paper],
          fill: COLORS.paper,
          stroke: COLORS.lineDark,
          strokeWidth: 1,
        });

        const menuFloors = [
          {
            code: 'Z',
            colStart: 1,
            items: [
              { slug: 'danisma', name: 'Danışma ve Kayıt', room: 'Z01' },
              { slug: 'laboratuvar', name: 'Laboratuvar / Kan Alma', room: 'Z04' },
              { slug: 'bekleme', name: 'Bekleme Salonu', room: 'Z' },
            ],
          },
          {
            code: 'K1',
            colStart: 4,
            items: [
              { slug: 'dahiliye', name: 'Dahiliye', room: '101–103' },
              { slug: 'kadin_hastaliklari', name: 'Kadın Hastalıkları', room: '106' },
              { slug: 'goz', name: 'Göz Hastalıkları', room: '108' },
            ],
          },
          {
            code: 'K2',
            colStart: 7,
            items: [
              { slug: 'kardiyoloji', name: 'Kardiyoloji', room: '204–205', highlight: true },
              { slug: 'cocuk_sagligi', name: 'Çocuk Sağlığı', room: '208–209' },
              { slug: 'dermatoloji', name: 'Dermatoloji', room: '211' },
            ],
          },
          {
            code: 'K3',
            colStart: 10,
            items: [
              { slug: 'goruntuleme', name: 'Görüntüleme · Röntgen', room: '301–303' },
              { slug: 'fizik_tedavi', name: 'Fizik Tedavi', room: '306' },
            ],
          },
        ];

        menuFloors.forEach((mf, idx) => {
          const floor = FLOORS[mf.code];
          const colX = webColX(mf.colStart);
          const colW = webSpanW(mf.colStart, 3);
          const padLeft = idx === 0 ? 24 : 12;
          const padRight = idx === menuFloors.length - 1 ? 24 : 12;
          const innerX = colX + padLeft;
          const innerW = colW - padLeft - padRight;

          dd.group(`menu_kat_${mf.code}`, (fg) => {
            if (idx > 0) {
              fg.line('sol_ayirici', {
                x1: colX - 12,
                y1: dropY + 18,
                x2: colX - 12,
                y2: dropY + dropH - 46,
                stroke: COLORS.line,
                strokeWidth: 1,
              });
            }
            fg.rect('kat_seridi', {
              x: innerX,
              y: dropY + 18,
              w: innerW,
              h: 3,
              fill: floor.color,
            });
            placeFloorBadge(fg, 'kat_rozeti', {
              code: mf.code,
              x: innerX,
              y: dropY + 30,
            });
            fg.text('kat_adi', {
              text: floor.label,
              x: innerX + 38,
              y: dropY + 30,
              w: innerW - 38,
              h: 24,
              size: 14,
              lineHeight: 18,
              weight: 'bold',
              family: 'display',
              color: COLORS.ink,
              valign: 'middle',
            });

            mf.items.forEach((item, j) => {
              const iy = dropY + 68 + j * 36;
              if (item.highlight) {
                fg.rect(`vurgu_${item.slug}`, {
                  x: innerX - 6,
                  y: iy + 2,
                  w: innerW + 12,
                  h: 32,
                  r: RADIUS.paper,
                  fill: COLORS.paperAlt,
                });
              }
              fg.text(`bolum_${item.slug}`, {
                text: item.name,
                x: innerX,
                y: iy,
                w: innerW - 64,
                h: 36,
                size: 13.5,
                lineHeight: 18,
                weight: item.highlight ? 'bold' : 'semibold',
                color: COLORS.ink,
                valign: 'middle',
              });
              fg.text(`oda_${item.slug}`, {
                text: item.room,
                x: innerX + innerW - 64,
                y: iy,
                w: 64,
                h: 36,
                size: 11.5,
                lineHeight: 16,
                family: 'mono',
                color: COLORS.inkSecondary,
                align: 'right',
                valign: 'middle',
              });
            });
          }, { opened: false });
        });

        // Acilir menu alt bilgi seridi
        const footY = dropY + dropH - 42;
        dd.line('alt_ayirici', {
          x1: M + 24,
          y1: footY + 0.5,
          x2: R - 24,
          y2: footY + 0.5,
          stroke: COLORS.lineStrong,
          strokeWidth: 1,
        });
        dd.text('tum_bolumler_link', {
          text: 'Tüm bölümler ve bugünkü saatler →',
          x: M + 24,
          y: footY,
          w: 360,
          h: 42,
          size: 13,
          lineHeight: 18,
          weight: 'semibold',
          color: COLORS.ink,
          valign: 'middle',
        });
        dd.text('asansor_notu', {
          text: 'Asansör ve merdiven her katta kuzey-batı köşededir.',
          x: R - 440,
          y: footY,
          w: 416,
          h: 42,
          size: 12,
          lineHeight: 16,
          color: COLORS.inkSecondary,
          align: 'right',
          valign: 'middle',
        });
      }, { hidden: true, comps: ['02_menu_acik'] });
    }
  }, { layerColor: 'gray' });

  return headerH;
}

// ---------------------------------------------------------------------------
// Ortak alt bilgi (tum web sayfalarinda tek fonksiyon)
// ---------------------------------------------------------------------------

function addWebFooter(doc, startY, sectionName = '09_alt_bilgi') {
  const W = SPACE.webWidth;
  const M = SPACE.webMargin;
  const R = M + SPACE.webContainer;
  const footerH = 264;

  doc.section(sectionName, (g) => {
    const fy = startY;
    g.rect('arkaplan', { x: 0, y: fy, w: W, h: footerH, fill: COLORS.ink });

    // Sol marka ve adres (Kolon 1-4)
    g.akilli('logo_alt_isaret', logo({ size: 30, ters: true }), { x: webColX(1), y: fy + 48 });
    g.text('logo_yazisi', {
      text: CLINIC.name,
      x: webColX(1) + 40,
      y: fy + 48,
      h: 30,
      size: 17.5,
      lineHeight: 20,
      weight: 'bold',
      family: 'display',
      color: COLORS.inkOnDark,
      valign: 'middle',
    });
    g.text('alt_adres', {
      text: `${CLINIC.address}\n${CLINIC.phone}`,
      x: webColX(1),
      y: fy + 92,
      w: webSpanW(1, 4),
      size: 12.5,
      lineHeight: 20,
      color: COLORS.inkOnDarkMuted,
    });

    // 3 sade baglanti sutunu (12 kolon izgarasina oturur)
    const linkCols = [
      { slug: 'klinik', title: 'KLİNİK', x: webColX(6), w: webSpanW(6, 2), items: ['Bölümler', 'Hekimler', 'Binada Yol Bulma', 'Çalışma Saatleri'] },
      { slug: 'islemler', title: 'HASTA İŞLEMLERİ', x: webColX(8), w: webSpanW(8, 2), items: ['Randevu Al', 'Sonuç Sorgula', 'Mobil Uygulama', 'Anlaşmalı Sigortalar'] },
      { slug: 'yasal', title: 'BİLGİ VE YASAL', x: webColX(10), w: webSpanW(10, 3), items: ['KVKK Aydınlatma Metni', 'Hasta Hakları', 'Çerez Politikası', 'İletişim'] },
    ];
    linkCols.forEach((col) => {
      g.group(`sutun_${col.slug}`, (cg) => {
        cg.text('baslik', {
          text: col.title,
          x: col.x,
          y: fy + 48,
          w: col.w,
          size: 10.5,
          lineHeight: 14,
          weight: 'bold',
          family: 'mono',
          tracking: 40,
          color: COLORS.inkOnDark,
        });
        col.items.forEach((item, i) => {
          cg.text(`link_${i}`, {
            text: item,
            x: col.x,
            y: fy + 76 + i * 24,
            w: col.w,
            size: 13,
            lineHeight: 18,
            color: COLORS.inkOnDarkMuted,
          });
        });
      }, { opened: false });
    });

    // Alt cizgi ve telif / KVKK
    g.line('alt_cizgi', {
      x1: M,
      y1: fy + 204.5,
      x2: R,
      y2: fy + 204.5,
      stroke: COLORS.lineOnDark,
      strokeWidth: 1,
    });
    g.text('telif', {
      text: '© 2026 Akıllı Klinik · Muratpaşa / Antalya',
      x: M,
      y: fy + 220,
      w: webSpanW(1, 5),
      size: 12,
      lineHeight: 18,
      color: COLORS.inkOnDarkMuted,
    });
    g.text('okul_notu', {
      text: 'KVKK Aydınlatma Metni · Okul projesi için örnek veriler içerir.',
      x: webColX(7),
      y: fy + 220,
      w: webSpanW(7, 6),
      size: 12,
      lineHeight: 18,
      color: COLORS.inkOnDarkMuted,
      align: 'right',
    });
  }, { layerColor: 'gray' });

  return startY + footerH;
}

// ---------------------------------------------------------------------------
// Ana web sayfasi (1440 px, 12 kolon izgara, 4 Layer Comp)
// ---------------------------------------------------------------------------

function buildWebDoc(mobilePreviewCanvas = null, assets3d = null) {
  const W = SPACE.webWidth;      // 1440
  const M = SPACE.webMargin;     // 80
  const CW = SPACE.webContainer; // 1280
  const R = M + CW;              // 1360

  const doc = new DocBuilder(W, 4200, { background: COLORS.bg });
  let cursorY = 0;

  // =========================================================================
  // 01. UST BAR (02_menu_acik comp grubu icerir)
  // =========================================================================
  cursorY = addWebHeader(doc, { withComps: true });

  // =========================================================================
  // 02. GIRIS (HERO + 3D BINA KESITI — Kolon 1-5 / 6-10 / 11-12)
  // =========================================================================
  let heroBottom = cursorY + 640;
  doc.section('02_giris', (g) => {
    const topY = cursorY;
    const leftW = webSpanW(1, 5); // 519

    // Sol kolon: buyuk Bahnschrift baslik
    const h1 = g.text('ana_baslik', {
      text: '9 bölüm, 4 kat, tek bina.\nRandevunuzu alın, hangi odaya gideceğinizi bilin.',
      x: M,
      y: topY + 68,
      w: leftW,
      size: 46,
      lineHeight: 51,
      weight: 'bold',
      family: 'display',
      tracking: -16,
      color: COLORS.ink,
    });

    const desc = g.text('aciklama', {
      text: 'Hangi bölümün hangi katta olduğunu, asansörden muayene odasına giden yolu ve tahlil sonuçlarınızı kliniğe gelmeden önce görün.',
      x: M,
      y: h1.bottom + 22,
      w: 460,
      size: 15.5,
      lineHeight: 24,
      color: COLORS.inkSecondary,
    });

    const btnY = desc.bottom + 32;
    // Birincil CTA: normal ve hover durumlari Layer Comp ile ayrilir
    g.group('giris_buton_randevu_normal', (bg) => {
      bg.akilli('buton_giris_randevu_al', butonBileseni({
        tur: 'birincil',
        durum: 'normal',
        etiket: 'Randevu Al',
        w: 162,
        h: 48,
        fontSize: 14,
      }), { x: M, y: btnY });
    }, { comps: ['01_varsayilan', '02_menu_acik', '04_kat_2_secili'] });

    g.group('giris_buton_randevu_hover', (bg) => {
      bg.akilli('buton_giris_randevu_al_hover', butonBileseni({
        tur: 'birincil',
        durum: 'hover',
        etiket: 'Randevu Al',
        w: 162,
        h: 48,
        fontSize: 14,
      }), { x: M, y: btnY });
    }, { hidden: true, comps: ['03_buton_hover'] });

    g.akilli('buton_giris_sonuc_sorgula', butonBileseni({
      tur: 'ikincil',
      durum: 'normal',
      etiket: 'Sonuç Sorgula',
      w: 162,
      h: 48,
      fontSize: 14,
    }), { x: M + 174, y: btnY });

    // Alt somut ozet satirlari (kart degil, ince cizgili bilgi seridi)
    const metaY = Math.max(btnY + 48 + 44, topY + 516);
    g.line('ozet_ust_cizgi', {
      x1: M,
      y1: metaY + 0.5,
      x2: M + leftW,
      y2: metaY + 0.5,
      stroke: COLORS.lineStrong,
      strokeWidth: 1,
    });

    const facts = [
      { slug: 'saatler', key: 'SAATLER', val: 'Pzt–Cum 08:00–20:00 · Cmt 09:00–14:00' },
      { slug: 'adres', key: 'ADRES', val: CLINIC.addressShort },
      { slug: 'otopark', key: 'OTOPARK', val: 'Bina arkasında · ilk 2 saat ücretsiz' },
    ];
    facts.forEach((f, i) => {
      const fy = metaY + 14 + i * 26;
      g.text(`ozet_anahtar_${f.slug}`, {
        text: f.key,
        x: M,
        y: fy,
        w: 88,
        size: 11,
        lineHeight: 16,
        weight: 'bold',
        family: 'mono',
        tracking: 30,
        color: COLORS.inkSecondary,
      });
      g.text(`ozet_deger_${f.slug}`, {
        text: f.val,
        x: M + 96,
        y: fy,
        w: leftW - 96,
        size: 13,
        lineHeight: 16,
        color: COLORS.ink,
      });
    });

    const leftEnd = metaY + 14 + facts.length * 26 + 44;

    // Orta kolon (Kolon 6-10): 3D bina kesiti
    const modelBox = {
      x: webColX(6),
      y: topY + 34,
      w: webSpanW(6, 5), // 520
      h: 510,
    };
    const render = place3dRender(g, assets3d, 'bina-kesit', {
      ...modelBox,
      layerName: '3d_bina_kesit',
    });

    // Sag kolon (Kolon 11-12): sabit dikey rayda kat etiketleri ve leader cizgileri
    const railX = webColX(11);
    const railW = webSpanW(11, 2); // 193
    const floorOrder = ['K3', 'K2', 'K1', 'Z'];
    const slotTop = topY + 96;
    const slotStep = 104;

    g.group('kat_etiketleri', (labels) => {
      floorOrder.forEach((code, idx) => {
        const floor = FLOORS[code];
        const sy = slotTop + idx * slotStep;
        const badgeCenterY = sy + 12;
        const pt = render.point(`kat_${code}`);
        const lineStartX = railX - 10;
        const elbowX = Math.max(pt.x + 18, lineStartX - 24);

        labels.group(`etiket_${code}`, (eg) => {
          eg.polyline('leader_cizgi', {
            points: [
              [lineStartX, badgeCenterY],
              [elbowX, badgeCenterY],
              [pt.x, pt.y],
            ],
            stroke: COLORS.lineDark,
            strokeWidth: 1,
          });
          eg.circle('leader_nokta', {
            cx: pt.x,
            cy: pt.y,
            r: 4,
            fill: floor.color,
            stroke: COLORS.bg,
            strokeWidth: 1.5,
          });

          placeFloorBadge(eg, 'rozet', {
            code,
            x: railX,
            y: sy,
          });

          eg.text('kat_adi', {
            text: floor.label,
            x: railX + 38,
            y: sy,
            w: railW - 38,
            size: 13.5,
            lineHeight: 16,
            weight: 'bold',
            family: 'display',
            color: COLORS.ink,
          });
          eg.text('bolumler', {
            text: floor.short,
            x: railX + 38,
            y: sy + 18,
            w: railW - 38,
            size: 11.5,
            lineHeight: 16,
            color: COLORS.inkSecondary,
          });

          if (idx < floorOrder.length - 1) {
            eg.line('ayirici', {
              x1: railX,
              y1: sy + slotStep - 24,
              x2: R,
              y2: sy + slotStep - 24,
              stroke: COLORS.line,
              strokeWidth: 1,
            });
          }
        }, { opened: false });
      });
    });

    // 3D altinda kucuk dondurme ipucu
    const hintY = render.y + render.h + 18;
    const hintText = 'Modeli sürükleyerek döndürebilirsiniz';
    const hintM = g.measureText({ text: hintText, size: 12, lineHeight: 16 });
    const hintTotalW = 16 + 7 + hintM.width;
    const hintX = Math.round(render.x + (render.w - hintTotalW) / 2);
    g.group('model_ipucu', (hi) => {
      hi.icon('ikon_dondur', {
        icon: 'rotate3d',
        x: hintX,
        y: hintY,
        size: 16,
        color: COLORS.inkSecondary,
        strokeWidth: 1.5,
      });
      hi.text('ipucu_yazi', {
        text: hintText,
        x: hintX + 23,
        y: hintY,
        h: 16,
        size: 12,
        lineHeight: 16,
        color: COLORS.inkSecondary,
        valign: 'middle',
      });
    }, { opened: false });

    const rightEnd = hintY + 16 + 48;
    heroBottom = Math.max(leftEnd, rightEnd);

    g.line('bolum_alt_cizgi', {
      x1: M,
      y1: heroBottom - 0.5,
      x2: R,
      y2: heroBottom - 0.5,
      stroke: COLORS.lineStrong,
      strokeWidth: 1,
    });
  }, { layerColor: 'blue' });
  cursorY = heroBottom;

  // =========================================================================
  // 03. BUGUN ACIK BOLUMLER (TABLO — 04_kat_2_secili comp destekli)
  // =========================================================================
  let bugunBottom = cursorY + 720;
  doc.section('03_bugun', (g) => {
    const startY = cursorY + 72;
    const titleEnd = drawSectionTitle(g, {
      code: '01',
      title: `Bugün açık bölümler · ${CLINIC.todayLabel}`,
      x: M,
      y: startY,
      maxW: 960,
    });

    const filterY = titleEnd + 28;
    const filters = [
      { slug: 'tumu', label: 'Tümü', code: null },
      { slug: 'Z', label: 'Z', code: 'Z' },
      { slug: 'K1', label: 'K1', code: 'K1' },
      { slug: 'K2', label: 'K2', code: 'K2' },
      { slug: 'K3', label: 'K3', code: 'K3' },
    ];

    function drawFilterStrip(groupName, activeSlug, rightNoteText, groupOpts) {
      let fx = M;
      g.group(groupName, (fg) => {
        filters.forEach((f, idx) => {
          const isActive = f.slug === activeSlug;
          const dotW = f.code ? 10 : 0;
          const dotGap = f.code ? 6 : 0;
          const m = fg.measureText({
            text: f.label,
            size: 13.5,
            lineHeight: 18,
            weight: isActive ? 'bold' : 'semibold',
            family: f.code ? 'mono' : 'sans',
          });
          const itemW = dotW + dotGap + Math.ceil(m.width);

          fg.group(`filtre_${f.slug}`, (it) => {
            if (f.code) {
              it.rect('renk_kare', {
                x: fx,
                y: filterY + 7,
                w: 10,
                h: 10,
                r: 1,
                fill: FLOORS[f.code].color,
              });
            }
            it.text('etiket', {
              text: f.label,
              x: fx + dotW + dotGap,
              y: filterY,
              h: 24,
              size: 13.5,
              lineHeight: 18,
              weight: isActive ? 'bold' : 'semibold',
              family: f.code ? 'mono' : 'sans',
              color: isActive ? COLORS.ink : COLORS.inkSecondary,
              valign: 'middle',
            });
            if (isActive) {
              it.rect('aktif_alt_cizgi', {
                x: fx,
                y: filterY + 26,
                w: itemW,
                h: 2,
                fill: f.code ? FLOORS[f.code].color : COLORS.ink,
              });
            }
          }, { opened: false });

          fx += itemW;
          if (idx < filters.length - 1) {
            fg.text(`ayirici_${idx}`, {
              text: '·',
              x: fx + 12,
              y: filterY,
              w: 10,
              h: 24,
              size: 14,
              lineHeight: 18,
              color: COLORS.inkSubtle,
              align: 'center',
              valign: 'middle',
            });
            fx += 34;
          }
        });

        if (rightNoteText) {
          fg.text('suzme_durumu', {
            text: rightNoteText,
            x: webColX(8),
            y: filterY,
            w: webSpanW(8, 5),
            h: 24,
            size: 12.5,
            lineHeight: 16,
            family: 'mono',
            color: COLORS.inkSecondary,
            align: 'right',
            valign: 'middle',
          });
        }
      }, groupOpts);
    }

    drawFilterStrip('kat_filtresi_tumu', 'tumu', null, {
      comps: ['01_varsayilan', '02_menu_acik', '03_buton_hover'],
    });
    drawFilterStrip('kat_filtresi_k2', 'K2', '2. Kat (K2) · 3 bölüm listeleniyor', {
      hidden: true,
      comps: ['04_kat_2_secili'],
    });

    // Tablo sutunlari (12 kolon izgarasina birebir oturur: 3 + 2 + 3 + 2 + 1 + 1 = 12)
    const tableY = filterY + 42;
    const cols = {
      dept: { x: webColX(1), w: webSpanW(1, 3) },
      room: { x: webColX(4), w: webSpanW(4, 2) },
      doc: { x: webColX(6), w: webSpanW(6, 3) },
      hours: { x: webColX(9), w: webSpanW(9, 2) },
      slot: { x: webColX(11), w: webSpanW(11, 1) },
      act: { x: webColX(12), w: webSpanW(12, 1) },
    };

    const headH = 40;
    g.line('tablo_ust_cizgi', {
      x1: M,
      y1: tableY + 0.75,
      x2: R,
      y2: tableY + 0.75,
      stroke: COLORS.ink,
      strokeWidth: 1.5,
    });

    const headers = [
      { slug: 'bolum', label: 'BÖLÜM', col: cols.dept, align: 'left' },
      { slug: 'kat_oda', label: 'KAT / ODA', col: cols.room, align: 'left' },
      { slug: 'hekim', label: 'HEKİM', col: cols.doc, align: 'left' },
      { slug: 'saatler', label: 'BUGÜNKÜ SAATLER', col: cols.hours, align: 'left' },
      { slug: 'ilk_bos', label: 'İLK BOŞ', col: cols.slot, align: 'left' },
    ];
    g.group('tablo_baslik', (th) => {
      headers.forEach((hd) => {
        th.text(`sutun_${hd.slug}`, {
          text: hd.label,
          x: hd.col.x,
          y: tableY,
          w: hd.col.w,
          h: headH,
          size: 11,
          lineHeight: 14,
          weight: 'bold',
          family: 'mono',
          tracking: 40,
          color: COLORS.inkSecondary,
          align: hd.align,
          valign: 'middle',
        });
      });
      th.line('alt_cizgi', {
        x1: M,
        y1: tableY + headH + 0.5,
        x2: R,
        y2: tableY + headH + 0.5,
        stroke: COLORS.lineStrong,
        strokeWidth: 1,
      });
    }, { opened: false });

    const rows = [
      { slug: 'laboratuvar', dept: 'Kan Alma / Laboratuvar', floor: 'Z', room: 'Z04', doc: 'Uzm. Dr. Selin Kaya', hours: '08:00 – 11:00', slot: '09:15' },
      { slug: 'dahiliye', dept: 'Dahiliye', floor: 'K1', room: '101', doc: 'Uzm. Dr. Ahmet Yılmaz', hours: '08:30 – 17:30', slot: '10:00' },
      { slug: 'kadin_hastaliklari', dept: 'Kadın Hastalıkları', floor: 'K1', room: '106', doc: 'Op. Dr. Zeynep Arslan', hours: '09:00 – 17:00', slot: '11:30' },
      { slug: 'goz', dept: 'Göz Hastalıkları', floor: 'K1', room: '108', doc: 'Op. Dr. Burak Demir', hours: '09:00 – 18:00', slot: '10:45' },
      { slug: 'kardiyoloji', dept: 'Kardiyoloji', floor: 'K2', room: '204', doc: 'Uzm. Dr. Mehmet Özkan', hours: '08:30 – 16:30', slot: '13:30' },
      { slug: 'cocuk_sagligi', dept: 'Çocuk Sağlığı', floor: 'K2', room: '208', doc: 'Uzm. Dr. Elif Çelik', hours: '08:30 – 18:00', slot: '09:45' },
      { slug: 'dermatoloji', dept: 'Dermatoloji', floor: 'K2', room: '211', doc: 'Uzm. Dr. Deniz Aydın', hours: '10:00 – 18:00', slot: '14:00' },
      { slug: 'goruntuleme', dept: 'Görüntüleme (Röntgen / USG)', floor: 'K3', room: '301', doc: 'Uzm. Dr. Hakan Koç', hours: '08:30 – 19:00', slot: '10:15' },
      { slug: 'fizik_tedavi', dept: 'Fizik Tedavi', floor: 'K3', room: '306', doc: 'Uzm. Dr. Ayşe Şahin', hours: '09:00 – 17:00', slot: '15:00' },
    ];

    const rowH = 54;

    function drawTableRows(groupName, rowList, groupOpts, k2Summary = false) {
      let ry = tableY + headH;
      g.group(groupName, (tb) => {
        rowList.forEach((row, idx) => {
          tb.group(`satir_${row.slug}`, (rg) => {
            rg.text('bolum', {
              text: row.dept,
              x: cols.dept.x,
              y: ry,
              w: cols.dept.w,
              h: rowH,
              size: 14.5,
              lineHeight: 18,
              weight: 'semibold',
              color: COLORS.ink,
              valign: 'middle',
            });
            placeFloorBadge(rg, 'kat_rozeti', {
              code: row.floor,
              x: cols.room.x,
              y: ry + (rowH - 24) / 2,
            });
            rg.text('oda', {
              text: `Oda ${row.room}`,
              x: cols.room.x + 40,
              y: ry,
              w: cols.room.w - 40,
              h: rowH,
              size: 13.5,
              lineHeight: 18,
              family: 'mono',
              color: COLORS.ink,
              valign: 'middle',
            });
            rg.text('hekim', {
              text: row.doc,
              x: cols.doc.x,
              y: ry,
              w: cols.doc.w,
              h: rowH,
              size: 14,
              lineHeight: 18,
              color: COLORS.inkSecondary,
              valign: 'middle',
            });
            rg.text('saatler', {
              text: row.hours,
              x: cols.hours.x,
              y: ry,
              w: cols.hours.w,
              h: rowH,
              size: 13,
              lineHeight: 18,
              family: 'mono',
              color: COLORS.inkSecondary,
              valign: 'middle',
            });
            rg.text('ilk_bos', {
              text: row.slot,
              x: cols.slot.x,
              y: ry,
              w: cols.slot.w,
              h: rowH,
              size: 13.5,
              lineHeight: 18,
              weight: 'bold',
              family: 'mono',
              color: COLORS.ink,
              valign: 'middle',
            });
            rg.text('randevu_link', {
              text: 'Al →',
              x: cols.act.x,
              y: ry,
              w: cols.act.w,
              h: rowH,
              size: 13.5,
              lineHeight: 18,
              weight: 'semibold',
              color: COLORS.ink,
              align: 'right',
              valign: 'middle',
            });
            rg.line('alt_cizgi', {
              x1: M,
              y1: ry + rowH + 0.5,
              x2: R,
              y2: ry + rowH + 0.5,
              stroke: idx === rowList.length - 1 ? COLORS.lineStrong : COLORS.line,
              strokeWidth: 1,
            });
          }, { opened: false });
          ry += rowH;
        });

        if (k2Summary) {
          const panelY = ry + 18;
          const panelH = 292;
          tb.group('k2_suzulen_panel', (kp) => {
            kp.rect('panel_zemin', {
              x: M,
              y: panelY,
              w: CW,
              h: panelH,
              r: RADIUS.paper,
              fill: COLORS.paper,
              stroke: COLORS.lineStrong,
              strokeWidth: 1,
            });
            kp.rect('panel_sol_serit', {
              x: M,
              y: panelY,
              w: 4,
              h: panelH,
              r: [RADIUS.paper, 0, 0, RADIUS.paper],
              fill: FLOORS.K2.color,
            });

            // Sol: suzulen 2. katin kucuk kat plani (kat-2-rota render'i)
            const planX = M + 20;
            const planY = panelY + 16;
            const planW = 416;
            const planH = 260;
            const k2Plan = place3dRender(kp, assets3d, 'kat-2-rota', {
              x: planX,
              y: planY,
              w: planW,
              h: planH,
              layerName: 'k2_suzulen_kat_plani',
              compact: true,
            });
            if (k2Plan.loaded) {
              kp.rect('k2_plan_cerceve', {
                x: k2Plan.x,
                y: k2Plan.y,
                w: k2Plan.w,
                h: k2Plan.h,
                r: RADIUS.paper,
                stroke: COLORS.lineStrong,
                strokeWidth: 1,
              });
            }

            const ptAsansor = k2Plan.point('asansor');
            kp.circle('k2_nokta_asansor', {
              cx: ptAsansor.x,
              cy: ptAsansor.y,
              r: 4,
              fill: COLORS.ink,
              stroke: COLORS.paper,
              strokeWidth: 1.5,
            });

            const planPins = [
              { key: 'oda_204', label: '204', dx: 8, dy: -9 },
              { key: 'oda_208', label: '208', dx: 8, dy: -9 },
              { key: 'oda_211', label: '211', dx: 8, dy: -9 },
            ];
            planPins.forEach((pin) => {
              const pt = k2Plan.point(pin.key);
              kp.circle(`k2_nokta_${pin.key}`, {
                cx: pt.x,
                cy: pt.y,
                r: 4.5,
                fill: FLOORS.K2.color,
                stroke: COLORS.paper,
                strokeWidth: 1.5,
              });
              const tagW = 34;
              const tagH = 18;
              const tagX = clamp(Math.round(pt.x + pin.dx), k2Plan.x + 6, k2Plan.x + k2Plan.w - tagW - 6);
              const tagY = clamp(Math.round(pt.y + pin.dy), k2Plan.y + 6, k2Plan.y + k2Plan.h - tagH - 6);
              kp.rect(`k2_etiket_zemin_${pin.key}`, {
                x: tagX,
                y: tagY,
                w: tagW,
                h: tagH,
                r: RADIUS.paper,
                fill: COLORS.paper,
                stroke: COLORS.lineDark,
                strokeWidth: 1,
              });
              kp.text(`k2_etiket_yazi_${pin.key}`, {
                text: pin.label,
                x: tagX,
                y: tagY,
                w: tagW,
                h: tagH,
                size: 10.5,
                lineHeight: 13,
                weight: 'bold',
                family: 'mono',
                color: COLORS.ink,
                align: 'center',
                valign: 'middle',
              });
            });

            // Sag: 2. kattaki uc bolumun oda numaralari
            const infoX = M + 460;
            const infoRight = R - 24;
            const infoW = infoRight - infoX;

            placeFloorBadge(kp, 'k2_panel_rozet', { code: 'K2', x: infoX, y: panelY + 18 });
            kp.text('k2_panel_baslik', {
              text: '2. Kat (K2) · Kat planı ve odalar',
              x: infoX + 40,
              y: panelY + 16,
              w: infoW - 240,
              h: 28,
              size: 17,
              lineHeight: 22,
              weight: 'bold',
              family: 'display',
              color: COLORS.ink,
              valign: 'middle',
            });
            kp.text('k2_tumu_link', {
              text: 'Tüm katları göster →',
              x: infoRight - 196,
              y: panelY + 16,
              w: 196,
              h: 28,
              size: 13,
              lineHeight: 18,
              weight: 'semibold',
              color: COLORS.ink,
              align: 'right',
              valign: 'middle',
            });
            kp.line('k2_baslik_cizgi', {
              x1: infoX,
              y1: panelY + 54.5,
              x2: infoRight,
              y2: panelY + 54.5,
              stroke: COLORS.lineStrong,
              strokeWidth: 1,
            });

            const k2Rooms = [
              {
                slug: 'kardiyoloji',
                room: '204–205',
                dept: 'Kardiyoloji',
                detail: 'Uzm. Dr. Mehmet Özkan · Muayene: Oda 204 · EKG / efor: Oda 205',
                slot: 'İlk boş: 13:30',
              },
              {
                slug: 'cocuk_sagligi',
                room: '208–209',
                dept: 'Çocuk Sağlığı',
                detail: 'Uzm. Dr. Elif Çelik · Sağlam çocuk takibi, aşı ve muayene',
                slot: 'İlk boş: 09:45',
              },
              {
                slug: 'dermatoloji',
                room: '211',
                dept: 'Dermatoloji',
                detail: 'Uzm. Dr. Deniz Aydın · Cilt hastalıkları, alerji ve dermatoskopi',
                slot: 'İlk boş: 14:00',
              },
            ];

            const roomRowH = 56;
            k2Rooms.forEach((rm, rIdx) => {
              const rTop = panelY + 62 + rIdx * roomRowH;
              kp.group(`k2_oda_${rm.slug}`, (rk) => {
                rk.rect('oda_kutu', {
                  x: infoX,
                  y: rTop + 14,
                  w: 76,
                  h: 28,
                  r: RADIUS.paper,
                  fill: FLOORS.K2.color,
                });
                rk.text('oda_kodu', {
                  text: rm.room,
                  x: infoX,
                  y: rTop + 14,
                  w: 76,
                  h: 28,
                  size: 12,
                  lineHeight: 15,
                  weight: 'bold',
                  family: 'mono',
                  color: FLOORS.K2.textColor,
                  align: 'center',
                  valign: 'middle',
                });
                rk.text('bolum_adi', {
                  text: rm.dept,
                  x: infoX + 90,
                  y: rTop + 8,
                  w: infoW - 230,
                  size: 14.5,
                  lineHeight: 19,
                  weight: 'semibold',
                  color: COLORS.ink,
                });
                rk.text('bolum_detay', {
                  text: rm.detail,
                  x: infoX + 90,
                  y: rTop + 29,
                  w: infoW - 230,
                  size: 12.5,
                  lineHeight: 17,
                  color: COLORS.inkSecondary,
                });
                rk.text('ilk_bos', {
                  text: rm.slot,
                  x: infoRight - 132,
                  y: rTop,
                  w: 132,
                  h: roomRowH,
                  size: 12,
                  lineHeight: 16,
                  weight: 'bold',
                  family: 'mono',
                  color: COLORS.ink,
                  align: 'right',
                  valign: 'middle',
                });
                rk.line('alt_cizgi', {
                  x1: infoX,
                  y1: rTop + roomRowH + 0.5,
                  x2: infoRight,
                  y2: rTop + roomRowH + 0.5,
                  stroke: COLORS.line,
                  strokeWidth: 1,
                });
              }, { opened: false });
            });

            kp.text('k2_asansor_notu', {
              text: 'Asansör ve merdiven kuzey-batı köşededir; 2. kata çıkınca koridor boyunca üç bölüm sıralanır.',
              x: infoX,
              y: panelY + 242,
              w: infoW,
              h: 34,
              size: 12,
              lineHeight: 16,
              color: COLORS.inkSecondary,
              valign: 'middle',
            });
          });
        }
      }, groupOpts);
    }

    drawTableRows('tablo_satirlari_tumu', rows, {
      comps: ['01_varsayilan', '02_menu_acik', '03_buton_hover'],
    });
    drawTableRows(
      'tablo_satirlari_k2',
      rows.filter((r) => r.floor === 'K2'),
      { hidden: true, comps: ['04_kat_2_secili'] },
      true
    );

    const tableBottomY = tableY + headH + rows.length * rowH;
    const foot = g.text('dipnot', {
      text: 'Kan alma 08:00–11:00 saatleri arasındadır; aç karnına gelin. Danışma ve kayıt zemin katta, Z01 numaralı bankodadır.',
      x: M,
      y: tableBottomY + 16,
      w: CW,
      size: 12.5,
      lineHeight: 18,
      color: COLORS.inkSecondary,
    });

    bugunBottom = foot.bottom + 72;
    g.line('bolum_alt_cizgi', {
      x1: M,
      y1: bugunBottom - 0.5,
      x2: R,
      y2: bugunBottom - 0.5,
      stroke: COLORS.lineStrong,
      strokeWidth: 1,
    });
  }, { layerColor: 'green' });
  cursorY = bugunBottom;

  // =========================================================================
  // 04. BINADA YOL BULMA (ADIMLAR + 3D K2 ROTA — Kolon 1-4 / 5-12)
  // =========================================================================
  let yolBottom = cursorY + 760;
  doc.section('04_yol_bulma', (g) => {
    const startY = cursorY + 72;
    const titleEnd = drawSectionTitle(g, {
      code: '02',
      title: 'Binada yol bulma',
      x: M,
      y: startY,
      maxW: 720,
      containerRight: R,
    });

    const contentY = titleEnd + 40;
    const leftW = webSpanW(1, 4); // 411

    // Sol: 4 numarali adim (kart degil, ince cizgili liste)
    const steps = [
      {
        num: '1',
        title: 'Otopark binanın arkasında',
        body: 'Giriş arka sokaktandır. İlk 2 saat ücretsizdir.',
      },
      {
        num: '2',
        title: 'Danışma zemin katta',
        body: 'Z01 numaralı bankoda kimliğinizle kaydınızı tamamlayın.',
      },
      {
        num: '3',
        title: 'Asansör ve merdiven kuzey-batı köşede',
        body: 'Her katta aynı noktadadır; tabelalar asansör çıkışında başlar.',
      },
      {
        num: '4',
        title: 'Kat renkleri tabelalarla aynı',
        body: 'Randevu fişinizdeki renk kodu doğrudan ilgili katı gösterir.',
      },
    ];

    let sy = contentY;
    g.line('adimlar_ust_cizgi', {
      x1: M,
      y1: sy + 0.5,
      x2: M + leftW,
      y2: sy + 0.5,
      stroke: COLORS.lineStrong,
      strokeWidth: 1,
    });
    g.group('adimlar', (sg) => {
      steps.forEach((st) => {
        const rowTop = sy + 14;
        sg.group(`adim_${st.num}`, (ag) => {
          ag.text('numara', {
            text: st.num,
            x: M,
            y: rowTop,
            w: 28,
            size: 20,
            lineHeight: 24,
            weight: 'bold',
            family: 'mono',
            color: COLORS.ink,
          });
          const t = ag.text('baslik', {
            text: st.title,
            x: M + 36,
            y: rowTop + 1,
            w: leftW - 36,
            size: 15,
            lineHeight: 20,
            weight: 'semibold',
            color: COLORS.ink,
          });
          const b = ag.text('aciklama', {
            text: st.body,
            x: M + 36,
            y: t.bottom + 3,
            w: leftW - 36,
            size: 13,
            lineHeight: 19,
            color: COLORS.inkSecondary,
          });
          const nextY = b.bottom + 14;
          ag.line('alt_cizgi', {
            x1: M,
            y1: nextY + 0.5,
            x2: M + leftW,
            y2: nextY + 0.5,
            stroke: COLORS.line,
            strokeWidth: 1,
          });
          sy = nextY;
        }, { opened: false });
      });
    });

    // Kat renk lejanti
    const legY = sy + 28;
    g.text('lejant_baslik', {
      text: 'KAT RENK KODLARI',
      x: M,
      y: legY,
      w: leftW,
      size: 11,
      lineHeight: 14,
      weight: 'bold',
      family: 'mono',
      tracking: 40,
      color: COLORS.inkSecondary,
    });
    let ly = legY + 24;
    g.group('kat_lejanti', (lg) => {
      ['Z', 'K1', 'K2', 'K3'].forEach((code) => {
        const floor = FLOORS[code];
        lg.group(`lejant_${code}`, (rg) => {
          placeFloorBadge(rg, 'rozet', { code, x: M, y: ly });
          rg.text('kat_ad', {
            text: floor.label,
            x: M + 38,
            y: ly,
            w: 58,
            h: 24,
            size: 12.5,
            lineHeight: 16,
            weight: 'semibold',
            color: COLORS.ink,
            valign: 'middle',
          });
          const descM = rg.text('bolumler', {
            text: floor.legend,
            x: M + 100,
            y: ly + 3,
            w: leftW - 100,
            size: 12,
            lineHeight: 17,
            color: COLORS.inkSecondary,
          });
          ly = Math.max(ly + 32, descM.bottom + 10);
        }, { opened: false });
      });
    });

    // Sag (Kolon 5-12): ornek rota baslik seridi + 3d_kat_2_rota render'i
    const rightX = webColX(5);
    const rightW = webSpanW(5, 8); // 845
    const stripH = 40;

    g.group('rota_ust_serit', (rs) => {
      rs.line('ust_cizgi', { x1: rightX, y1: contentY + 0.5, x2: R, y2: contentY + 0.5, stroke: COLORS.ink, strokeWidth: 1.5 });
      placeFloorBadge(rs, 'rozet_K2', { code: 'K2', x: rightX, y: contentY + 8 });
      rs.text('baslik', {
        text: 'Örnek rota · 2. Kat · Kardiyoloji',
        x: rightX + 40,
        y: contentY,
        w: 440,
        h: stripH,
        size: 14,
        lineHeight: 18,
        weight: 'semibold',
        color: COLORS.ink,
        valign: 'middle',
      });
      rs.text('ozet', {
        text: 'ASANSÖR → ODA 204 · 35 M',
        x: R - 260,
        y: contentY,
        w: 260,
        h: stripH,
        size: 12,
        lineHeight: 16,
        weight: 'bold',
        family: 'mono',
        color: COLORS.ink,
        align: 'right',
        valign: 'middle',
      });
      rs.line('alt_cizgi', { x1: rightX, y1: contentY + stripH + 0.5, x2: R, y2: contentY + stripH + 0.5, stroke: COLORS.lineStrong, strokeWidth: 1 });
    }, { opened: false });

    const mapY = contentY + stripH + 12;
    const mapH = 528; // 845x528 = 1.6 oranina uyumlu
    const plan = place3dRender(g, assets3d, 'kat-2-rota', {
      x: rightX,
      y: mapY,
      w: rightW,
      h: mapH,
      layerName: '3d_kat_2_rota',
    });

    if (plan.loaded) {
      g.rect('rota_cerceve', {
        x: plan.x,
        y: plan.y,
        w: plan.w,
        h: plan.h,
        r: RADIUS.paper,
        stroke: COLORS.lineStrong,
        strokeWidth: 1,
      });
    }

    const ptElev = plan.point('asansor');
    const pt204 = plan.point('oda_204');

    g.group('rota_etiketleri', (re) => {
      const elevTagX = clamp(Math.round(ptElev.x - 108), plan.x + 16, plan.x + plan.w - 150);
      const elevTagY = clamp(Math.round(ptElev.y - 54), plan.y + 16, plan.y + plan.h - 46);
      re.polyline('leader_asansor', {
        points: [
          [ptElev.x, ptElev.y],
          [ptElev.x, elevTagY + 26],
        ],
        stroke: COLORS.lineDark,
        strokeWidth: 1,
      });
      re.circle('nokta_asansor', {
        cx: ptElev.x,
        cy: ptElev.y,
        r: 4.5,
        fill: COLORS.ink,
        stroke: COLORS.paper,
        strokeWidth: 1.5,
      });
      drawFlatPinTag(re, 'etiket_asansor', {
        text: 'Asansör · Merdiven',
        x: elevTagX,
        y: elevTagY,
        mono: true,
      });

      const roomTagWEst = 208;
      const roomTagX = clamp(Math.round(pt204.x - 24), plan.x + 16, plan.x + plan.w - roomTagWEst - 16);
      let roomTagY = clamp(Math.round(pt204.y + 28), plan.y + 16, plan.y + plan.h - 46);
      if (Math.abs(roomTagY - elevTagY) < 42) {
        roomTagY = clamp(plan.y + plan.h - 48, plan.y + 56, plan.y + plan.h - 46);
      }
      re.polyline('leader_oda_204', {
        points: [
          [pt204.x, pt204.y],
          [pt204.x, roomTagY],
        ],
        stroke: COLORS.lineDark,
        strokeWidth: 1,
      });
      re.circle('nokta_oda_204', {
        cx: pt204.x,
        cy: pt204.y,
        r: 5,
        fill: FLOORS.K2.color,
        stroke: COLORS.paper,
        strokeWidth: 1.5,
      });
      drawFlatPinTag(re, 'etiket_oda_204', {
        text: 'Oda 204 · Kardiyoloji',
        x: roomTagX,
        y: roomTagY,
        badgeCode: 'K2',
      });

      const dist = Math.hypot(pt204.x - ptElev.x, pt204.y - ptElev.y);
      if (dist >= 180) {
        const midX = (ptElev.x + pt204.x) / 2;
        const midY = (ptElev.y + pt204.y) / 2;
        const routeTagX = clamp(Math.round(midX - 96), plan.x + 16, plan.x + plan.w - 220);
        const routeTagY = clamp(Math.round(midY - 40), plan.y + 50, plan.y + plan.h - 78);
        drawFlatPinTag(re, 'etiket_rota_mesafe', {
          text: 'Asansör → Oda 204 · 35 m',
          x: routeTagX,
          y: routeTagY,
          mono: true,
        });
      }
    });

    const mapCap = g.text('rota_notu', {
      text: 'Kardiyoloji 2. katta, 204 numaralı oda. Yürüyüş yaklaşık 1 dakika; EKG ve efor testi bitişik 205 numaralı odadadır.',
      x: rightX,
      y: mapY + mapH + 14,
      w: rightW,
      size: 12.5,
      lineHeight: 18,
      color: COLORS.inkSecondary,
    });

    yolBottom = Math.max(ly + 12, mapCap.bottom) + 72;
    g.line('bolum_alt_cizgi', {
      x1: M,
      y1: yolBottom - 0.5,
      x2: R,
      y2: yolBottom - 0.5,
      stroke: COLORS.lineStrong,
      strokeWidth: 1,
    });
  }, { layerColor: 'blue' });
  cursorY = yolBottom;

  // =========================================================================
  // 05. TAHLIL SONUC BELGESI (Kolon 1-7 / 8-12)
  // =========================================================================
  let sonucBottom = cursorY + 640;
  doc.section('05_sonuc_belgesi', (g) => {
    const startY = cursorY + 72;
    const titleEnd = drawSectionTitle(g, {
      code: '03',
      title: 'Tahlil sonucunuz böyle görünür',
      x: M,
      y: startY,
      maxW: 860,
    });

    const contentY = titleEnd + 40;
    const sheetW = webSpanW(1, 7); // 737
    const sheetPad = 28;
    const sheetInX = M + sheetPad;
    const sheetInW = sheetW - sheetPad * 2; // 681
    const sheetRight = sheetInX + sheetInW;

    const tests = [
      { slug: 'glukoz', name: 'Açlık Kan Şekeri (Glukoz)', val: '94', unit: 'mg/dL', ref: '70 – 100', flag: null },
      { slug: 'hgb', name: 'Hemoglobin (HGB)', val: '13.4', unit: 'g/dL', ref: '12.0 – 16.0', flag: null },
      { slug: 'tsh', name: 'TSH', val: '2.18', unit: 'mIU/L', ref: '0.40 – 4.00', flag: null },
      { slug: 'ldl', name: 'LDL Kolesterol', val: '148', unit: 'mg/dL', ref: '0 – 130', flag: '↑ Yüksek' },
      { slug: 'ferritin', name: 'Ferritin', val: '11.2', unit: 'ng/mL', ref: '13.0 – 150.0', flag: '↓ Düşük' },
      { slug: 'b12', name: 'B12 Vitamini', val: '412', unit: 'pg/mL', ref: '197 – 771', flag: null },
    ];
    const tRowH = 42;
    const sheetH = 174 + 34 + tests.length * tRowH + 56; // 516

    // Sol: klinik belge kagidi
    g.group('ornek_sonuc_kagidi', (s) => {
      s.rect('kagit_zemini', {
        x: M,
        y: contentY,
        w: sheetW,
        h: sheetH,
        r: RADIUS.paper,
        fill: COLORS.paper,
        stroke: COLORS.lineDark,
        strokeWidth: 1,
      });

      s.akilli('antet_logo', logo({ size: 24, ters: false }), { x: sheetInX, y: contentY + 23 });
      s.text('antet_baslik', {
        text: 'AKILLI KLİNİK · BİYOKİMYA LABORATUVARI',
        x: sheetInX + 32,
        y: contentY + 23,
        h: 24,
        size: 12.5,
        lineHeight: 16,
        weight: 'bold',
        family: 'display',
        tracking: 25,
        color: COLORS.ink,
        valign: 'middle',
      });
      s.text('antet_belge_no', {
        text: 'ÖRNEK BELGE · LAB-2026-04182',
        x: sheetRight - 240,
        y: contentY + 23,
        w: 240,
        h: 24,
        size: 10,
        lineHeight: 14,
        family: 'mono',
        color: COLORS.inkSecondary,
        align: 'right',
        valign: 'middle',
      });
      s.line('antet_cizgi', {
        x1: sheetInX,
        y1: contentY + 60.5,
        x2: sheetRight,
        y2: contentY + 60.5,
        stroke: COLORS.ink,
        strokeWidth: 1.5,
      });

      const metaFields = [
        { slug: 'hasta', label: 'Hasta:', val: 'A*** Y***', x: sheetInX, y: contentY + 76 },
        { slug: 'numune', label: 'Numune:', val: CLINIC.sampleTime, x: sheetInX + 340, y: contentY + 76 },
        { slug: 'bolum', label: 'İsteyen bölüm:', val: 'Dahiliye (K1 · 101)', x: sheetInX, y: contentY + 100 },
        { slug: 'onay', label: 'Onay:', val: CLINIC.approvalTime, x: sheetInX + 340, y: contentY + 100 },
      ];
      metaFields.forEach((mf) => {
        s.text(`meta_${mf.slug}_etiket`, {
          text: mf.label,
          x: mf.x,
          y: mf.y,
          w: 108,
          size: 11.5,
          lineHeight: 16,
          color: COLORS.inkSecondary,
        });
        s.text(`meta_${mf.slug}_deger`, {
          text: mf.val,
          x: mf.x + 106,
          y: mf.y,
          w: 220,
          size: 11.5,
          lineHeight: 16,
          weight: 'bold',
          family: 'mono',
          color: COLORS.ink,
        });
      });
      s.line('meta_cizgi', {
        x1: sheetInX,
        y1: contentY + 132.5,
        x2: sheetRight,
        y2: contentY + 132.5,
        stroke: COLORS.lineStrong,
        strokeWidth: 1,
      });

      const tCols = {
        test: { x: sheetInX, w: 254 },
        val: { x: sheetInX + 264, w: 80 },
        unit: { x: sheetInX + 356, w: 72 },
        ref: { x: sheetInX + 440, w: 132 },
        flag: { x: sheetInX + 581, w: 100 },
      };
      const tHeadY = contentY + 144;
      const tHeadH = 34;
      [
        { slug: 'test', label: 'TEST', col: tCols.test, align: 'left' },
        { slug: 'sonuc', label: 'SONUÇ', col: tCols.val, align: 'right' },
        { slug: 'birim', label: 'BİRİM', col: tCols.unit, align: 'left' },
        { slug: 'referans', label: 'REFERANS', col: tCols.ref, align: 'left' },
        { slug: 'durum', label: 'DURUM', col: tCols.flag, align: 'right' },
      ].forEach((hd) => {
        s.text(`th_${hd.slug}`, {
          text: hd.label,
          x: hd.col.x,
          y: tHeadY,
          w: hd.col.w,
          h: tHeadH,
          size: 10,
          lineHeight: 14,
          weight: 'bold',
          family: 'mono',
          tracking: 35,
          color: COLORS.inkSecondary,
          align: hd.align,
          valign: 'middle',
        });
      });
      s.line('th_cizgi', {
        x1: sheetInX,
        y1: tHeadY + tHeadH + 0.5,
        x2: sheetRight,
        y2: tHeadY + tHeadH + 0.5,
        stroke: COLORS.lineStrong,
        strokeWidth: 1,
      });

      let ty = tHeadY + tHeadH;
      tests.forEach((t) => {
        s.group(`test_${t.slug}`, (tg) => {
          if (t.flag) {
            tg.rect('vurgu_zemin', {
              x: sheetInX,
              y: ty + 1,
              w: sheetInW,
              h: tRowH - 1,
              fill: COLORS.paperAlt,
            });
          }
          tg.text('ad', {
            text: t.name,
            x: tCols.test.x + (t.flag ? 6 : 0),
            y: ty,
            w: tCols.test.w - 6,
            h: tRowH,
            size: 13,
            lineHeight: 16,
            weight: t.flag ? 'semibold' : 'regular',
            color: COLORS.ink,
            valign: 'middle',
          });
          tg.text('sonuc', {
            text: t.val,
            x: tCols.val.x,
            y: ty,
            w: tCols.val.w,
            h: tRowH,
            size: 13,
            lineHeight: 16,
            weight: t.flag ? 'bold' : 'regular',
            family: 'mono',
            color: COLORS.ink,
            align: 'right',
            valign: 'middle',
          });
          tg.text('birim', {
            text: t.unit,
            x: tCols.unit.x,
            y: ty,
            w: tCols.unit.w,
            h: tRowH,
            size: 11.5,
            lineHeight: 16,
            family: 'mono',
            color: COLORS.inkSecondary,
            valign: 'middle',
          });
          tg.text('referans', {
            text: t.ref,
            x: tCols.ref.x,
            y: ty,
            w: tCols.ref.w,
            h: tRowH,
            size: 12,
            lineHeight: 16,
            family: 'mono',
            color: COLORS.inkSecondary,
            valign: 'middle',
          });
          if (t.flag) {
            tg.rect('isaret_kutu', {
              x: sheetRight - 82,
              y: ty + (tRowH - 22) / 2,
              w: 76,
              h: 22,
              r: RADIUS.paper,
              stroke: COLORS.ink,
              strokeWidth: 1,
            });
            tg.text('isaret_yazi', {
              text: t.flag,
              x: sheetRight - 82,
              y: ty + (tRowH - 22) / 2,
              w: 76,
              h: 22,
              size: 10.5,
              lineHeight: 14,
              weight: 'bold',
              family: 'mono',
              color: COLORS.ink,
              align: 'center',
              valign: 'middle',
            });
          } else {
            tg.text('durum_normal', {
              text: '—',
              x: tCols.flag.x,
              y: ty,
              w: tCols.flag.w,
              h: tRowH,
              size: 12,
              lineHeight: 16,
              family: 'mono',
              color: COLORS.inkSubtle,
              align: 'right',
              valign: 'middle',
            });
          }
          tg.line('alt_cizgi', {
            x1: sheetInX,
            y1: ty + tRowH + 0.5,
            x2: sheetRight,
            y2: ty + tRowH + 0.5,
            stroke: COLORS.line,
            strokeWidth: 1,
          });
        }, { opened: false });
        ty += tRowH;
      });

      s.text('onaylayan', {
        text: 'Onaylayan: Uzm. Dr. Selin Kaya (Tıbbi Biyokimya) · Laboratuvar Z04',
        x: sheetInX,
        y: contentY + sheetH - 40,
        w: 480,
        h: 24,
        size: 11,
        lineHeight: 15,
        color: COLORS.inkSecondary,
        valign: 'middle',
      });
      s.text('not', {
        text: 'Temsili örnek değerlerdir',
        x: sheetRight - 200,
        y: contentY + sheetH - 40,
        w: 200,
        h: 24,
        size: 10.5,
        lineHeight: 15,
        family: 'mono',
        color: COLORS.inkSecondary,
        align: 'right',
        valign: 'middle',
      });
    });

    // Sag (Kolon 8-12): 3 madde duz metin + akilli Sonuc Sorgula dugmesi
    const rightX = webColX(8);
    const rightW = webSpanW(8, 5); // 519
    const notes = [
      {
        slug: 'ne_zaman',
        title: 'Sonuçlar ne zaman çıkar?',
        body: "Rutin kan ve idrar testleri aynı gün saat 15:00'e kadar onaylanır. Hormon ve kültür testleri 1–3 iş günü sürer.",
      },
      {
        slug: 'nasil_gorulur',
        title: 'Nasıl görürsünüz?',
        body: 'Sonuç onaylandığında SMS ile bilgi verilir. Belgenizi e-Nabız, mobil uygulama veya bu sayfadaki Sonuç Sorgula ekranından PDF olarak indirebilirsiniz.',
      },
      {
        slug: 'hekime_sorma',
        title: 'Hekiminize nasıl sorarsınız?',
        body: 'Kontrol muayenesi 10 gün içinde ücretsizdir. Referans dışı değerler belgede işaretlenir; randevunuzda hekiminizle birlikte değerlendirilir.',
      },
    ];

    let ny = contentY;
    g.group('sonuc_aciklamalari', (na) => {
      notes.forEach((n, idx) => {
        na.line(`ust_cizgi_${n.slug}`, {
          x1: rightX,
          y1: ny + 0.5,
          x2: R,
          y2: ny + 0.5,
          stroke: idx === 0 ? COLORS.lineStrong : COLORS.line,
          strokeWidth: 1,
        });
        const nt = na.text(`baslik_${n.slug}`, {
          text: n.title,
          x: rightX,
          y: ny + 18,
          w: rightW,
          size: 17,
          lineHeight: 22,
          weight: 'bold',
          family: 'display',
          color: COLORS.ink,
        });
        const nb = na.text(`metin_${n.slug}`, {
          text: n.body,
          x: rightX,
          y: nt.bottom + 8,
          w: rightW,
          size: 14,
          lineHeight: 22,
          color: COLORS.inkSecondary,
        });
        ny = nb.bottom + 22;
      });
    });

    g.akilli('buton_belge_sonuc_sorgula', butonBileseni({
      tur: 'ikincil',
      durum: 'normal',
      etiket: 'Sonuç Sorgula',
      w: 162,
      h: 48,
      fontSize: 14,
    }), { x: rightX, y: ny + 12 });

    sonucBottom = Math.max(contentY + sheetH, ny + 60) + 72;
    g.line('bolum_alt_cizgi', {
      x1: M,
      y1: sonucBottom - 0.5,
      x2: R,
      y2: sonucBottom - 0.5,
      stroke: COLORS.lineStrong,
      strokeWidth: 1,
    });
  }, { layerColor: 'yellow' });
  cursorY = sonucBottom;

  // =========================================================================
  // 06. HEKIMLER (LISTE — 12 kolon izgarasina oturur)
  // =========================================================================
  let hekimBottom = cursorY + 900;
  doc.section('06_hekimler', (g) => {
    const startY = cursorY + 72;
    const titleEnd = drawSectionTitle(g, {
      code: '04',
      title: 'Hekimlerimiz',
      x: M,
      y: startY,
      maxW: 680,
      rightNote: 'Haftalık standart çalışma günleri',
      containerRight: R,
    });

    const listY = titleEnd + 36;
    g.line('liste_ust_cizgi', {
      x1: M,
      y1: listY + 0.75,
      x2: R,
      y2: listY + 0.75,
      stroke: COLORS.ink,
      strokeWidth: 1.5,
    });

    const doctors = [
      { slug: 'ahmet_yilmaz', name: 'Uzm. Dr. Ahmet Yılmaz', dept: 'Dahiliye', focus: 'Genel muayene · hipertansiyon · diyabet takibi', floor: 'K1', room: '101', days: [1, 1, 1, 1, 1, 0] },
      { slug: 'zeynep_arslan', name: 'Op. Dr. Zeynep Arslan', dept: 'Kadın Hastalıkları', focus: 'Jinekolojik muayene · gebelik takibi', floor: 'K1', room: '106', days: [1, 0, 1, 1, 1, 0] },
      { slug: 'burak_demir', name: 'Op. Dr. Burak Demir', dept: 'Göz Hastalıkları', focus: 'Görme muayenesi · göz tansiyonu · retina', floor: 'K1', room: '108', days: [1, 1, 1, 1, 0, 1] },
      { slug: 'mehmet_ozkan', name: 'Uzm. Dr. Mehmet Özkan', dept: 'Kardiyoloji', focus: 'Muayene · EKG · efor testi (Oda 205)', floor: 'K2', room: '204', days: [0, 1, 1, 1, 1, 0] },
      { slug: 'elif_celik', name: 'Uzm. Dr. Elif Çelik', dept: 'Çocuk Sağlığı', focus: 'Sağlam çocuk takibi · aşı · muayene', floor: 'K2', room: '208', days: [1, 1, 1, 0, 1, 1] },
      { slug: 'deniz_aydin', name: 'Uzm. Dr. Deniz Aydın', dept: 'Dermatoloji', focus: 'Cilt hastalıkları · alerji · dermatoskopi', floor: 'K2', room: '211', days: [1, 1, 1, 1, 0, 0] },
    ];
    const dayLabels = ['Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt'];
    const rowH = 128;
    let dy = listY;

    const infoX = webColX(2);
    const infoW = webSpanW(2, 4);
    const roomX = webColX(6);
    const daysX = webColX(8);
    const actX = webColX(11);
    const actW = webSpanW(11, 2);

    doctors.forEach((docItem, idx) => {
      g.group(`hekim_${docItem.slug}`, (hg) => {
        const plateSize = 85;
        const plateY = dy + (rowH - plateSize) / 2;
        drawKapiTabelasi(hg, `kapi_tabelasi_${docItem.room}`, {
          kat: docItem.floor,
          oda: docItem.room,
          x: webColX(1),
          y: plateY,
          w: plateSize,
          h: plateSize,
        });

        hg.text('ad', {
          text: docItem.name,
          x: infoX,
          y: dy + 30,
          w: infoW,
          size: 20,
          lineHeight: 24,
          weight: 'bold',
          family: 'display',
          color: COLORS.ink,
        });
        hg.text('bolum', {
          text: docItem.dept,
          x: infoX,
          y: dy + 57,
          w: infoW,
          size: 14,
          lineHeight: 18,
          weight: 'semibold',
          color: COLORS.inkSecondary,
        });
        hg.text('alan', {
          text: docItem.focus,
          x: infoX,
          y: dy + 78,
          w: infoW,
          size: 12.5,
          lineHeight: 17,
          color: COLORS.inkSecondary,
        });

        placeFloorBadge(hg, 'kat_rozeti', {
          code: docItem.floor,
          x: roomX,
          y: dy + (rowH - 24) / 2,
        });
        hg.text('oda', {
          text: `Oda ${docItem.room}`,
          x: roomX + 40,
          y: dy,
          w: webSpanW(6, 2) - 40,
          h: rowH,
          size: 13.5,
          lineHeight: 18,
          family: 'mono',
          color: COLORS.ink,
          valign: 'middle',
        });

        const boxW = 38;
        const boxH = 28;
        const boxGap = 6;
        hg.text('gunler_etiket', {
          text: 'ÇALIŞMA GÜNLERİ',
          x: daysX,
          y: dy + 34,
          w: webSpanW(8, 3),
          size: 10,
          lineHeight: 13,
          weight: 'bold',
          family: 'mono',
          tracking: 35,
          color: COLORS.inkSecondary,
        });
        dayLabels.forEach((dl, di) => {
          const active = Boolean(docItem.days[di]);
          const bx = daysX + di * (boxW + boxGap);
          const by = dy + 54;
          hg.rect(`gun_${di}`, {
            x: bx,
            y: by,
            w: boxW,
            h: boxH,
            r: RADIUS.paper,
            fill: active ? COLORS.ink : COLORS.bg,
            stroke: active ? COLORS.ink : COLORS.lineStrong,
            strokeWidth: 1,
          });
          hg.text(`gun_yazi_${di}`, {
            text: dl,
            x: bx,
            y: by,
            w: boxW,
            h: boxH,
            size: 11,
            lineHeight: 14,
            weight: active ? 'bold' : 'regular',
            family: 'mono',
            color: active ? COLORS.paper : COLORS.inkSecondary,
            align: 'center',
            valign: 'middle',
          });
        });

        hg.text('randevu_link', {
          text: 'Randevu →',
          x: actX,
          y: dy,
          w: actW,
          h: rowH,
          size: 14,
          lineHeight: 18,
          weight: 'semibold',
          color: COLORS.ink,
          align: 'right',
          valign: 'middle',
        });

        hg.line('alt_cizgi', {
          x1: M,
          y1: dy + rowH + 0.5,
          x2: R,
          y2: dy + rowH + 0.5,
          stroke: idx === doctors.length - 1 ? COLORS.lineStrong : COLORS.line,
          strokeWidth: 1,
        });
      }, { opened: false });
      dy += rowH;
    });

    hekimBottom = dy + 72;
    g.line('bolum_alt_cizgi', {
      x1: M,
      y1: hekimBottom - 0.5,
      x2: R,
      y2: hekimBottom - 0.5,
      stroke: COLORS.lineStrong,
      strokeWidth: 1,
    });
  }, { layerColor: 'green' });
  cursorY = hekimBottom;

  // =========================================================================
  // 07. MOBIL UYGULAMA (Kolon 2-4 telefon / Kolon 6-12 icerik)
  // =========================================================================
  let mobilBottom = cursorY + 760;
  doc.section('07_mobil', (g) => {
    const startY = cursorY + 72;
    const titleEnd = drawSectionTitle(g, {
      code: '05',
      title: 'Mobil uygulama',
      x: M,
      y: startY,
      maxW: 680,
    });

    const contentY = titleEnd + 44;

    const screenW = 278;
    const screenH = Math.round((screenW * SPACE.mobileHeight) / SPACE.mobileWidth); // 602
    const bezel = 12;
    const frameW = screenW + bezel * 2; // 302 = tam Kolon 2-4 genisligi!
    const frameH = screenH + bezel * 2;
    const frameX = webColX(2);
    const frameY = contentY;

    g.group('telefon_cercevesi', (pf) => {
      pf.rect('dis_kasa', {
        x: frameX,
        y: frameY,
        w: frameW,
        h: frameH,
        r: RADIUS.btn,
        fill: COLORS.ink,
      });
      if (mobilePreviewCanvas) {
        pf.imageCanvas('mobil_ekran_onizleme', {
          x: frameX + bezel,
          y: frameY + bezel,
          w: screenW,
          h: screenH,
          source: mobilePreviewCanvas,
          r: RADIUS.paper,
        });
      } else {
        pf.rect('mobil_ekran_yer_tutucu', {
          x: frameX + bezel,
          y: frameY + bezel,
          w: screenW,
          h: screenH,
          r: RADIUS.paper,
          fill: COLORS.bg,
        });
      }
      pf.rect('ekran_ic_cizgi', {
        x: frameX + bezel,
        y: frameY + bezel,
        w: screenW,
        h: screenH,
        r: RADIUS.paper,
        stroke: COLORS.lineDark,
        strokeWidth: 1,
      });
    });

    // Sag (Kolon 6-12): 4 somut ozellik + akilli magaza dugmeleri
    const rightX = webColX(6);
    const rightW = webSpanW(6, 6); // 628
    const intro = g.text('giris_metni', {
      text: 'Kliniğe gelmeden önce ve muayene sırasında ihtiyacınız olan dört bilgi tek ekranda.',
      x: rightX,
      y: contentY + 24,
      w: rightW,
      size: 24,
      lineHeight: 31,
      weight: 'bold',
      family: 'display',
      tracking: -8,
      color: COLORS.ink,
    });

    const features = [
      { num: '01', title: 'Randevu hatırlatma', body: 'Bir gün önce ve 2 saat önce tarih, saat ve oda numarasıyla bildirim alırsınız.' },
      { num: '02', title: 'Sıra numarası bildirimi', body: 'Danışmada kayıt olduktan sonra önünüzdeki sıra sayısını bekleme salonundan takip edersiniz.' },
      { num: '03', title: 'Sonuç bildirimi', body: 'Tahlil ve görüntüleme raporlarınız onaylandığında telefonunuza gelir, PDF olarak açılır.' },
      { num: '04', title: 'Binada yol tarifi', body: 'Asansörden muayene odanıza giden kat planı randevu fişinizin altında görünür.' },
    ];

    let fy = intro.bottom + 36;
    g.line('ozellik_ust_cizgi', {
      x1: rightX,
      y1: fy + 0.5,
      x2: rightX + rightW,
      y2: fy + 0.5,
      stroke: COLORS.lineStrong,
      strokeWidth: 1,
    });

    g.group('ozellikler', (fg) => {
      features.forEach((ft) => {
        const top = fy + 18;
        fg.group(`ozellik_${ft.num}`, (og) => {
          og.text('numara', {
            text: ft.num,
            x: rightX,
            y: top + 1,
            w: 36,
            size: 13,
            lineHeight: 18,
            weight: 'bold',
            family: 'mono',
            color: COLORS.inkSecondary,
          });
          const t = og.text('baslik', {
            text: ft.title,
            x: rightX + 42,
            y: top,
            w: rightW - 42,
            size: 16,
            lineHeight: 20,
            weight: 'semibold',
            color: COLORS.ink,
          });
          const b = og.text('aciklama', {
            text: ft.body,
            x: rightX + 42,
            y: t.bottom + 4,
            w: rightW - 42,
            size: 13.5,
            lineHeight: 20,
            color: COLORS.inkSecondary,
          });
          const next = b.bottom + 18;
          og.line('alt_cizgi', {
            x1: rightX,
            y1: next + 0.5,
            x2: rightX + rightW,
            y2: next + 0.5,
            stroke: COLORS.line,
            strokeWidth: 1,
          });
          fy = next;
        }, { opened: false });
      });
    });

    const storeY = fy + 32;
    g.akilli('buton_app_store', butonBileseni({
      tur: 'ikincil',
      durum: 'normal',
      etiket: 'App Store',
      w: 184,
      h: 48,
      fontSize: 14,
      icon: 'download',
    }), { x: rightX, y: storeY });
    g.akilli('buton_google_play', butonBileseni({
      tur: 'ikincil',
      durum: 'normal',
      etiket: 'Google Play',
      w: 184,
      h: 48,
      fontSize: 14,
      icon: 'download',
    }), { x: rightX + 198, y: storeY });

    mobilBottom = Math.max(frameY + frameH, storeY + 48) + 72;
    g.line('bolum_alt_cizgi', {
      x1: M,
      y1: mobilBottom - 0.5,
      x2: R,
      y2: mobilBottom - 0.5,
      stroke: COLORS.lineStrong,
      strokeWidth: 1,
    });
  }, { layerColor: 'gray' });
  cursorY = mobilBottom;

  // =========================================================================
  // 08. ILETISIM VE ULASIM (Kolon 1-5 / Kolon 6-12)
  // =========================================================================
  let iletisimBottom = cursorY + 660;
  doc.section('08_iletisim', (g) => {
    const startY = cursorY + 72;
    const titleEnd = drawSectionTitle(g, {
      code: '06',
      title: 'Ulaşım ve iletişim',
      x: M,
      y: startY,
      maxW: 680,
    });

    const contentY = titleEnd + 40;
    const leftW = webSpanW(1, 5); // 519
    let iy = contentY;

    g.text('adres_etiket', {
      text: 'ADRES',
      x: M,
      y: iy,
      w: leftW,
      size: 11,
      lineHeight: 14,
      weight: 'bold',
      family: 'mono',
      tracking: 40,
      color: COLORS.inkSecondary,
    });
    const addr = g.text('adres_deger', {
      text: CLINIC.address,
      x: M,
      y: iy + 20,
      w: leftW,
      size: 16,
      lineHeight: 22,
      weight: 'semibold',
      color: COLORS.ink,
    });
    const tel = g.text('iletisim_tel_eposta', {
      text: `Tel: ${CLINIC.phone}   ·   ${CLINIC.email}`,
      x: M,
      y: addr.bottom + 8,
      w: leftW,
      size: 13,
      lineHeight: 18,
      family: 'mono',
      color: COLORS.inkSecondary,
    });

    iy = tel.bottom + 30;
    g.text('saatler_etiket', {
      text: 'ÇALIŞMA SAATLERİ',
      x: M,
      y: iy,
      w: leftW,
      size: 11,
      lineHeight: 14,
      weight: 'bold',
      family: 'mono',
      tracking: 40,
      color: COLORS.inkSecondary,
    });
    iy += 22;
    g.line('saatler_ust_cizgi', { x1: M, y1: iy + 0.5, x2: M + leftW, y2: iy + 0.5, stroke: COLORS.lineStrong, strokeWidth: 1 });
    const hoursRows = [
      { slug: 'hafta_ici', day: 'Pazartesi – Cuma', val: '08:00 – 20:00' },
      { slug: 'cumartesi', day: 'Cumartesi', val: '09:00 – 14:00' },
      { slug: 'pazar', day: 'Pazar', val: 'Kapalı' },
    ];
    hoursRows.forEach((hr) => {
      g.text(`saat_${hr.slug}_gun`, {
        text: hr.day,
        x: M,
        y: iy,
        w: 300,
        h: 36,
        size: 13.5,
        lineHeight: 18,
        color: COLORS.ink,
        valign: 'middle',
      });
      g.text(`saat_${hr.slug}_deger`, {
        text: hr.val,
        x: M + leftW - 180,
        y: iy,
        w: 180,
        h: 36,
        size: 13,
        lineHeight: 18,
        weight: hr.slug === 'pazar' ? 'regular' : 'bold',
        family: 'mono',
        color: hr.slug === 'pazar' ? COLORS.inkSecondary : COLORS.ink,
        align: 'right',
        valign: 'middle',
      });
      iy += 36;
      g.line(`saat_${hr.slug}_cizgi`, { x1: M, y1: iy + 0.5, x2: M + leftW, y2: iy + 0.5, stroke: COLORS.line, strokeWidth: 1 });
    });

    iy += 26;
    g.text('otopark_etiket', {
      text: 'OTOPARK',
      x: M,
      y: iy,
      w: leftW,
      size: 11,
      lineHeight: 14,
      weight: 'bold',
      family: 'mono',
      tracking: 40,
      color: COLORS.inkSecondary,
    });
    const park = g.text('otopark_deger', {
      text: 'Otopark girişi binanın arkasındadır (tek bina, arka sokaktan giriş). Hastalar için ilk 2 saat ücretsizdir.',
      x: M,
      y: iy + 18,
      w: leftW,
      size: 13.5,
      lineHeight: 20,
      color: COLORS.inkSecondary,
    });

    iy = park.bottom + 24;
    g.text('sigorta_etiket', {
      text: 'SGK VE ANLAŞMALI SİGORTALAR',
      x: M,
      y: iy,
      w: leftW,
      size: 11,
      lineHeight: 14,
      weight: 'bold',
      family: 'mono',
      tracking: 40,
      color: COLORS.inkSecondary,
    });
    const ins = g.text('sigorta_deger', {
      text: CLINIC.insuranceNote,
      x: M,
      y: iy + 18,
      w: leftW,
      size: 13.5,
      lineHeight: 20,
      color: COLORS.inkSecondary,
    });

    const emEnd = drawEmergencyNote(g, { x: M, y: ins.bottom + 28, w: leftW });

    // Sag (Kolon 6-12): sematik konum krokisi
    const mapX = webColX(6);
    const mapW = webSpanW(6, 7); // 737
    const mapH = 420;
    drawKroki(g, {
      x: mapX,
      y: contentY,
      w: mapW,
      h: mapH,
      name: 'kroki_ana_sayfa',
    });
    const transit = g.text('toplu_tasima_notu', {
      text: CLINIC.transitBusNote,
      x: mapX,
      y: contentY + mapH + 14,
      w: mapW,
      size: 12.5,
      lineHeight: 18,
      color: COLORS.inkSecondary,
    });

    iletisimBottom = Math.max(emEnd, transit.bottom) + 80;
  }, { layerColor: 'orange' });
  cursorY = iletisimBottom;

  // =========================================================================
  // 09. ALT BILGI (ORTAK FONKSIYON)
  // =========================================================================
  cursorY = addWebFooter(doc, cursorY);
  doc.height = Math.round(cursorY);
  return doc;
}

module.exports = {
  WEB_COMPS,
  clamp,
  placeFloorBadge,
  drawSectionTitle,
  drawBreadcrumb,
  drawFlatPinTag,
  drawEmergencyNote,
  addWebHeader,
  addWebFooter,
  buildWebDoc,
};
