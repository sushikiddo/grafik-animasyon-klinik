'use strict';

const { COLORS, FLOORS, CLINIC, RADIUS, SPACE } = require('./lib/tokens');
const { DocBuilder } = require('./lib/doc');
const { place3dRender } = require('./lib/assets3d');

// ---------------------------------------------------------------------------
// Ortak kucuk yardimcilar (yonlendirme tabelasi + klinik belge dili)
// ---------------------------------------------------------------------------

function drawFloorBadge(g, name, { code, x, y, w = 30, h = 24, fontSize = 11.5 }) {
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

// 3D kat plani ustunde duz, golgesiz tabela etiketi (suzulme karti degil, 1 px cizgi)
function drawFlatPinTag(g, name, { text, x, y, badgeCode = null, mono = false }) {
  const fontSize = mono ? 11 : 11.5;
  const family = mono ? 'mono' : 'sans';
  const weight = mono ? 'bold' : 'semibold';
  const m = g.measureText({ text, size: fontSize, lineHeight: 15, weight, family });
  const padX = 8;
  const badgeW = badgeCode ? 24 : 0;
  const badgeGap = badgeCode ? 6 : 0;
  const w = Math.ceil(m.width + padX * 2 + badgeW + badgeGap);
  const h = 26;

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
      drawFloorBadge(t, 'rozet', {
        code: badgeCode,
        x: x + 4,
        y: y + 4,
        w: 22,
        h: 18,
        fontSize: 9.5,
      });
    }
    t.text('yazi', {
      text,
      x: x + (badgeCode ? 4 + 22 + badgeGap : padX),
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

function clamp(val, min, max) {
  return Math.max(min, Math.min(max, val));
}

// ---------------------------------------------------------------------------
// Ana web sayfasi (1440 px, yukseklik icerige gore hesaplanir)
// ---------------------------------------------------------------------------

function buildWebDoc(mobilePreviewCanvas = null, assets3d = null) {
  const W = SPACE.webWidth;      // 1440
  const M = SPACE.webMargin;     // 80
  const CW = SPACE.webContainer; // 1280
  const R = M + CW;              // 1360

  // Yukseklik tum bolumler eklendikten sonra cursorY ile guncellenir
  const doc = new DocBuilder(W, 4200, { background: COLORS.bg });
  let cursorY = 0;

  // =========================================================================
  // 01. UST BAR
  // =========================================================================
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

    // Sol: tabela logo isareti + klinik adi
    g.group('logo', (l) => {
      l.logoMark('logo_isareti', { x: M, y: 23, size: 34 });
      l.text('logo_yazisi', {
        text: CLINIC.name,
        x: M + 44,
        y: 23,
        h: 34,
        size: 19,
        lineHeight: 22,
        weight: 'bold',
        family: 'display',
        tracking: -8,
        color: COLORS.ink,
        valign: 'middle',
      });
    });

    // Sag: telefon + siyah Randevu Al dugmesi
    const btnW = 126;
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
      s.button('randevu_al', {
        x: btnX,
        y: btnY,
        w: btnW,
        h: btnH,
        label: 'Randevu Al',
        fill: COLORS.ink,
        textColor: COLORS.paper,
        fontSize: 13.5,
        weight: 'semibold',
        r: RADIUS.btn,
      });
    });

    // Orta: menu (logo ve telefon arasina ortalanir)
    const navItems = [
      { slug: 'bolumler', label: 'Bölümler' },
      { slug: 'hekimler', label: 'Hekimler' },
      { slug: 'yol_bulma', label: 'Binada Yol Bulma' },
      { slug: 'sonuc_sorgula', label: 'Sonuç Sorgula' },
      { slug: 'iletisim', label: 'İletişim' },
    ];
    const navGap = 28;
    const navWidths = navItems.map((it) => g.measureText({
      text: it.label,
      size: 13.5,
      lineHeight: 18,
      weight: 'semibold',
    }).width);
    const totalNavW = navWidths.reduce((a, b) => a + b, 0) + navGap * (navItems.length - 1);
    const freeLeft = M + 185;
    const freeRight = phoneIconX - 24;
    let nx = Math.round(freeLeft + (freeRight - freeLeft - totalNavW) / 2);

    g.group('menu', (m) => {
      navItems.forEach((it, i) => {
        m.text(`menu_${it.slug}`, {
          text: it.label,
          x: nx,
          y: 0,
          h: headerH,
          size: 13.5,
          lineHeight: 18,
          weight: 'semibold',
          color: COLORS.ink,
          valign: 'middle',
        });
        nx += navWidths[i] + navGap;
      });
    });
  }, { layerColor: 'gray' });
  cursorY = headerH;

  // =========================================================================
  // 02. GIRIS (HERO + 3D BINA KESITI)
  // =========================================================================
  let heroBottom = cursorY + 640;
  doc.section('02_giris', (g) => {
    const topY = cursorY;
    const leftW = 492;

    // Sol kolon: buyuk Bahnschrift baslik (ustunde etiket hapi yok)
    const h1 = g.text('ana_baslik', {
      text: "9 bölüm, 4 kat, tek bina.\nRandevunuzu alın, hangi odaya gideceğinizi bilin.",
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
      w: 446,
      size: 15.5,
      lineHeight: 24,
      color: COLORS.inkSecondary,
    });

    const btnY = desc.bottom + 32;
    g.button('giris_randevu_al', {
      x: M,
      y: btnY,
      w: 162,
      h: 48,
      label: 'Randevu Al',
      fill: COLORS.ink,
      textColor: COLORS.paper,
      fontSize: 14.5,
      weight: 'semibold',
      r: RADIUS.btn,
    });
    g.button('giris_sonuc_sorgula', {
      x: M + 174,
      y: btnY,
      w: 162,
      h: 48,
      label: 'Sonuç Sorgula',
      fill: COLORS.bg,
      stroke: COLORS.ink,
      strokeWidth: 1.5,
      textColor: COLORS.ink,
      fontSize: 14.5,
      weight: 'semibold',
      r: RADIUS.btn,
    });

    // Alt somut ozet satirlari (kart degil, ince cizgili bilgi seridi)
    const metaY = Math.max(btnY + 48 + 44, topY + 516);
    g.line('ozet_ust_cizgi', {
      x1: M,
      y1: metaY + 0.5,
      x2: M + 468,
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
        w: 372,
        size: 13,
        lineHeight: 16,
        color: COLORS.ink,
      });
    });

    const leftEnd = metaY + 14 + facts.length * 26 + 44;

    // Sag kolon: 3D bina kesiti + sagda sabit dikey rayda kat etiketleri ve leader cizgileri
    const modelBox = {
      x: 598,
      y: topY + 34,
      w: 528,
      h: 510,
    };
    const render = place3dRender(g, assets3d, 'bina-kesit', {
      ...modelBox,
      layerName: '3d_bina_kesit',
    });

    const railX = 1152;
    const railW = R - railX; // 208
    const floorOrder = ['K3', 'K2', 'K1', 'Z'];
    const slotTop = topY + 96;
    const slotStep = 104;

    g.group('kat_etiketleri', (labels) => {
      floorOrder.forEach((code, idx) => {
        const floor = FLOORS[code];
        const sy = slotTop + idx * slotStep;
        const badgeCenterY = sy + 14;
        const pt = render.point(`kat_${code}`);
        const lineStartX = railX - 10;
        const elbowX = Math.max(pt.x + 18, lineStartX - 28);

        labels.group(`etiket_${code}`, (eg) => {
          // Leader cizgisi (yatay + kirimli diyagonal)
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

          // Kat kodu kare rozeti
          drawFloorBadge(eg, 'rozet', {
            code,
            x: railX,
            y: sy,
            w: 32,
            h: 28,
            fontSize: 12,
          });

          // Kat adi ve bolumler
          eg.text('kat_adi', {
            text: floor.label,
            x: railX + 42,
            y: sy + 1,
            w: railW - 42,
            size: 13.5,
            lineHeight: 16,
            weight: 'bold',
            family: 'display',
            color: COLORS.ink,
          });
          eg.text('bolumler', {
            text: floor.short,
            x: railX + 42,
            y: sy + 19,
            w: railW - 42,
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

    // 3D altinda kucuk dondurme ipucu (ikonlu)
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
  // 03. BUGUN ACIK BOLUMLER (TABLO)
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

    // Filtre sekmeleri: "Tümü · Z · K1 · K2 · K3"
    const filterY = titleEnd + 28;
    const filters = [
      { slug: 'tumu', label: 'Tümü', code: null, active: true },
      { slug: 'Z', label: 'Z', code: 'Z', active: false },
      { slug: 'K1', label: 'K1', code: 'K1', active: false },
      { slug: 'K2', label: 'K2', code: 'K2', active: false },
      { slug: 'K3', label: 'K3', code: 'K3', active: false },
    ];
    let fx = M;
    g.group('kat_filtresi', (fg) => {
      filters.forEach((f, idx) => {
        const dotW = f.code ? 10 : 0;
        const dotGap = f.code ? 6 : 0;
        const m = fg.measureText({
          text: f.label,
          size: 13.5,
          lineHeight: 18,
          weight: f.active ? 'bold' : 'semibold',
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
            weight: f.active ? 'bold' : 'semibold',
            family: f.code ? 'mono' : 'sans',
            color: f.active ? COLORS.ink : COLORS.inkSecondary,
            valign: 'middle',
          });
          if (f.active) {
            it.rect('aktif_alt_cizgi', {
              x: fx,
              y: filterY + 26,
              w: itemW,
              h: 2,
              fill: COLORS.ink,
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
    });

    // Tablo sutunlari
    const tableY = filterY + 42;
    const cols = {
      dept: { x: M, w: 276 },
      room: { x: M + 292, w: 152 },
      doc: { x: M + 460, w: 256 },
      hours: { x: M + 732, w: 196 },
      slot: { x: M + 944, w: 156 },
      act: { x: M + 1116, w: 164 },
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
      { slug: 'ilk_bos', label: 'İLK BOŞ SAAT', col: cols.slot, align: 'left' },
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
    let ry = tableY + headH;
    g.group('tablo_satirlari', (tb) => {
      rows.forEach((row, idx) => {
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
          drawFloorBadge(rg, 'kat_rozeti', {
            code: row.floor,
            x: cols.room.x,
            y: ry + (rowH - 22) / 2,
            w: 28,
            h: 22,
            fontSize: 10.5,
          });
          rg.text('oda', {
            text: `Oda ${row.room}`,
            x: cols.room.x + 38,
            y: ry,
            w: cols.room.w - 38,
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
            stroke: idx === rows.length - 1 ? COLORS.lineStrong : COLORS.line,
            strokeWidth: 1,
          });
        }, { opened: false });
        ry += rowH;
      });
    });

    const foot = g.text('dipnot', {
      text: 'Kan alma 08:00–11:00 saatleri arasındadır; aç karnına gelin. Danışma ve kayıt zemin katta, Z01 numaralı bankodadır.',
      x: M,
      y: ry + 16,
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
  // 04. BINADA YOL BULMA (ADIMLAR + 3D K2 ROTA)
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
    const leftW = 440;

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
          drawFloorBadge(rg, 'rozet', { code, x: M, y: ly, w: 28, h: 22, fontSize: 10.5 });
          rg.text('kat_ad', {
            text: floor.label,
            x: M + 38,
            y: ly,
            w: 58,
            h: 22,
            size: 12.5,
            lineHeight: 16,
            weight: 'semibold',
            color: COLORS.ink,
            valign: 'middle',
          });
          const descM = rg.text('bolumler', {
            text: floor.legend,
            x: M + 100,
            y: ly + 2,
            w: leftW - 100,
            size: 12,
            lineHeight: 17,
            color: COLORS.inkSecondary,
          });
          ly = Math.max(ly + 30, descM.bottom + 10);
        }, { opened: false });
      });
    });

    // Sag: ornek rota baslik seridi + 3d_kat_2_rota render'i
    const rightX = 568;
    const rightW = R - rightX; // 792
    const stripH = 40;

    g.group('rota_ust_serit', (rs) => {
      rs.line('ust_cizgi', { x1: rightX, y1: contentY + 0.5, x2: R, y2: contentY + 0.5, stroke: COLORS.ink, strokeWidth: 1.5 });
      drawFloorBadge(rs, 'rozet_K2', { code: 'K2', x: rightX, y: contentY + 9, w: 28, h: 22, fontSize: 10.5 });
      rs.text('baslik', {
        text: 'Örnek rota · 2. Kat · Kardiyoloji',
        x: rightX + 38,
        y: contentY,
        w: 420,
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
    const mapH = 495; // 792x495 = 1600x1000 (1.6) oranina birebir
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

    // JSON koordinatlarindan asansor, rota ortasi ve 204 odasi etiketleri
    const ptElev = plan.point('asansor');
    const pt204 = plan.point('oda_204');

    g.group('rota_etiketleri', (re) => {
      // Asansor etiketi (sol ust yone cekilir)
      const elevTagX = clamp(Math.round(ptElev.x - 108), plan.x + 16, plan.x + plan.w - 140);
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

      // 204 odasi etiketi (sag alt yone cekilir)
      const roomTagWEst = 196;
      const roomTagX = clamp(Math.round(pt204.x - 24), plan.x + 16, plan.x + plan.w - roomTagWEst - 16);
      let roomTagY = clamp(Math.round(pt204.y + 28), plan.y + 16, plan.y + plan.h - 42);
      if (Math.abs(roomTagY - elevTagY) < 40) {
        roomTagY = clamp(plan.y + plan.h - 44, plan.y + 56, plan.y + plan.h - 42);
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

      // Rota mesafe etiketi (iki nokta arasi aciksa ortanin ustunde)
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
  // 05. TAHLIL SONUC BELGESI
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
    const sheetW = 740;
    const sheetPad = 28;
    const sheetInX = M + sheetPad;
    const sheetInW = sheetW - sheetPad * 2; // 684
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

    // Sol: klinik belge kagidi (golgesiz, 1 px cizgi, 2 px kose)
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

      // Belge ust antet
      s.logoMark('antet_logo', { x: sheetInX, y: contentY + 24, size: 22 });
      s.text('antet_baslik', {
        text: 'AKILLI KLİNİK · BİYOKİMYA LABORATUVARI',
        x: sheetInX + 30,
        y: contentY + 24,
        h: 22,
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
        y: contentY + 24,
        w: 240,
        h: 22,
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

      // Maskeli hasta bilgileri
      const metaFields = [
        { slug: 'hasta', label: 'Hasta:', val: 'A*** Y***', x: sheetInX, y: contentY + 76 },
        { slug: 'numune', label: 'Numune:', val: '15.12.2026 09:12', x: sheetInX + 340, y: contentY + 76 },
        { slug: 'bolum', label: 'İsteyen bölüm:', val: 'Dahiliye (K1 · 101)', x: sheetInX, y: contentY + 100 },
        { slug: 'onay', label: 'Onay:', val: '15.12.2026 14:40', x: sheetInX + 340, y: contentY + 100 },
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

      // Test tablosu
      const tCols = {
        test: { x: sheetInX, w: 256 },
        val: { x: sheetInX + 266, w: 80 },
        unit: { x: sheetInX + 358, w: 72 },
        ref: { x: sheetInX + 442, w: 132 },
        flag: { x: sheetInX + 584, w: 100 },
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
            // Aralik disi deger: kirmizi yerine hafif kagit tonu + murekkep isaret (kirmizi yalniz 112)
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

      // Belge alt imza satiri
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

    // Sag: 3 madde duz metin + Sonuc Sorgula dugmesi
    const rightX = M + sheetW + 56; // 876
    const rightW = R - rightX;      // 484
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

    g.button('belge_sonuc_sorgula', {
      x: rightX,
      y: ny + 12,
      w: 172,
      h: 44,
      label: 'Sonuç Sorgula',
      fill: COLORS.bg,
      stroke: COLORS.ink,
      strokeWidth: 1.5,
      textColor: COLORS.ink,
      fontSize: 13.5,
      weight: 'semibold',
      r: RADIUS.btn,
    });

    sonucBottom = Math.max(contentY + sheetH, ny + 56) + 72;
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
  // 06. HEKIMLER (LISTE — KART DEGIL)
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

    doctors.forEach((docItem, idx) => {
      g.group(`hekim_${docItem.slug}`, (hg) => {
        const photoSize = 96;
        const photoY = dy + (rowH - photoSize) / 2;
        hg.photoPlaceholder(`hekim_${docItem.slug}`, {
          x: M,
          y: photoY,
          w: photoSize,
          h: photoSize,
          r: RADIUS.paper,
          icon: 'user',
          iconSize: 24,
          compact: true,
        });

        // Ad, bolum, kisa alan
        hg.text('ad', {
          text: docItem.name,
          x: M + 124,
          y: dy + 30,
          w: 360,
          size: 20,
          lineHeight: 24,
          weight: 'bold',
          family: 'display',
          color: COLORS.ink,
        });
        hg.text('bolum', {
          text: docItem.dept,
          x: M + 124,
          y: dy + 57,
          w: 360,
          size: 14,
          lineHeight: 18,
          weight: 'semibold',
          color: COLORS.inkSecondary,
        });
        hg.text('alan', {
          text: docItem.focus,
          x: M + 124,
          y: dy + 78,
          w: 360,
          size: 12.5,
          lineHeight: 17,
          color: COLORS.inkSecondary,
        });

        // Kat / oda
        drawFloorBadge(hg, 'kat_rozeti', {
          code: docItem.floor,
          x: M + 508,
          y: dy + (rowH - 24) / 2,
          w: 30,
          h: 24,
          fontSize: 11,
        });
        hg.text('oda', {
          text: `Oda ${docItem.room}`,
          x: M + 548,
          y: dy,
          w: 110,
          h: rowH,
          size: 13.5,
          lineHeight: 18,
          family: 'mono',
          color: COLORS.ink,
          valign: 'middle',
        });

        // Calisma gunleri kutucuklari (Pzt..Cmt)
        const daysX = M + 696;
        const boxW = 38;
        const boxH = 28;
        const boxGap = 6;
        hg.text('gunler_etiket', {
          text: 'ÇALIŞMA GÜNLERİ',
          x: daysX,
          y: dy + 34,
          w: 260,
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

        // Randevu baglantisi
        hg.text('randevu_link', {
          text: 'Randevu →',
          x: R - 140,
          y: dy,
          w: 140,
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
  // 07. MOBIL UYGULAMA (AYNI MOBIL EKRAN + 4 SOMUT OZELLIK)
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

    // Sol: sade telefon cercevesi (golgesiz) icinde mobil ekranin kucultulmus hali
    const screenW = 280;
    const screenH = Math.round((screenW * SPACE.mobileHeight) / SPACE.mobileWidth); // 606
    const bezel = 12;
    const frameW = screenW + bezel * 2;
    const frameH = screenH + bezel * 2;
    const frameX = M + 80;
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

    // Sag: 4 somut ozellik + sade siyah cizgili magaza dugmeleri
    const rightX = 568;
    const rightW = 620;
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
    g.button('app_store', {
      x: rightX,
      y: storeY,
      w: 184,
      h: 46,
      label: 'App Store',
      fill: COLORS.bg,
      stroke: COLORS.ink,
      strokeWidth: 1.5,
      textColor: COLORS.ink,
      fontSize: 13.5,
      weight: 'semibold',
      r: RADIUS.btn,
      icon: 'download',
      iconSize: 15,
    });
    g.button('google_play', {
      x: rightX + 198,
      y: storeY,
      w: 184,
      h: 46,
      label: 'Google Play',
      fill: COLORS.bg,
      stroke: COLORS.ink,
      strokeWidth: 1.5,
      textColor: COLORS.ink,
      fontSize: 13.5,
      weight: 'semibold',
      r: RADIUS.btn,
      icon: 'download',
      iconSize: 15,
    });

    mobilBottom = Math.max(frameY + frameH, storeY + 46) + 72;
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
  // 08. ILETISIM VE ULASIM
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
    const leftW = 528;
    let iy = contentY;

    // Adres ve telefon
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

    // Calisma saatleri tablosu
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

    // Otopark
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

    // SGK ve anlasmali sigortalar (duz liste)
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
      text: 'SGK (Genel Sağlık Sigortası) · Allianz · Anadolu Sigorta · AXA · Acıbadem Sigorta · Mapfre · Türkiye Sigorta',
      x: M,
      y: iy + 18,
      w: leftW,
      size: 13.5,
      lineHeight: 20,
      color: COLORS.inkSecondary,
    });

    // Tek kirmizi satir: acil 112 notu (tum tasarimda #B3261E yalniz burada)
    const emY = ins.bottom + 28;
    g.group('acil_durum_notu', (em) => {
      em.rect('sol_serit', {
        x: M,
        y: emY,
        w: 3,
        h: 34,
        fill: COLORS.emergency,
      });
      em.text('metin', {
        text: CLINIC.emergencyNote,
        x: M + 14,
        y: emY,
        w: leftW - 14,
        h: 34,
        size: 13.5,
        lineHeight: 18,
        weight: 'semibold',
        color: COLORS.emergency,
        valign: 'middle',
      });
    }, { layerColor: 'red' });

    // Sag: harita yer tutucu
    const mapX = 668;
    const mapW = R - mapX; // 692
    const mapH = 420;
    g.photoPlaceholder('foto_yer_tutucu_harita', {
      x: mapX,
      y: contentY,
      w: mapW,
      h: mapH,
      r: RADIUS.paper,
      icon: 'mapPin',
      iconSize: 26,
      label: 'Konum haritası',
      sublabel: CLINIC.address,
    });
    const transit = g.text('toplu_tasima_notu', {
      text: 'Tramvay: Şirinyalı durağına 450 m · Otobüs: Lara Cad. durağı (KL08, LF09, LC07).',
      x: mapX,
      y: contentY + mapH + 14,
      w: mapW,
      size: 12.5,
      lineHeight: 18,
      color: COLORS.inkSecondary,
    });

    iletisimBottom = Math.max(emY + 34, transit.bottom) + 80;
  }, { layerColor: 'orange' });
  cursorY = iletisimBottom;

  // =========================================================================
  // 09. ALT BILGI (KOYU MUREKKEP ZEMIN)
  // =========================================================================
  const footerH = 264;
  doc.section('09_alt_bilgi', (g) => {
    const fy = cursorY;
    g.rect('arkaplan', { x: 0, y: fy, w: W, h: footerH, fill: COLORS.ink });

    // Sol marka ve adres
    g.logoMark('logo_isareti', { x: M, y: fy + 48, size: 30, inverted: true });
    g.text('logo_yazisi', {
      text: CLINIC.name,
      x: M + 40,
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
      x: M,
      y: fy + 92,
      w: 360,
      size: 12.5,
      lineHeight: 20,
      color: COLORS.inkOnDarkMuted,
    });

    // 3 sade baglanti sutunu
    const linkCols = [
      { slug: 'klinik', title: 'KLİNİK', x: 580, items: ['Bölümler', 'Hekimler', 'Binada Yol Bulma', 'Çalışma Saatleri'] },
      { slug: 'islemler', title: 'HASTA İŞLEMLERİ', x: 850, items: ['Randevu Al', 'Sonuç Sorgula', 'Mobil Uygulama', 'Anlaşmalı Sigortalar'] },
      { slug: 'yasal', title: 'BİLGİ VE YASAL', x: 1120, items: ['KVKK Aydınlatma Metni', 'Hasta Hakları', 'Çerez Politikası', 'İletişim'] },
    ];
    linkCols.forEach((col) => {
      g.group(`sutun_${col.slug}`, (cg) => {
        cg.text('baslik', {
          text: col.title,
          x: col.x,
          y: fy + 48,
          w: 220,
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
            w: 220,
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
      w: 480,
      size: 12,
      lineHeight: 18,
      color: COLORS.inkOnDarkMuted,
    });
    g.text('okul_notu', {
      text: 'KVKK Aydınlatma Metni · Okul projesi için örnek veriler içerir.',
      x: R - 520,
      y: fy + 220,
      w: 520,
      size: 12,
      lineHeight: 18,
      color: COLORS.inkOnDarkMuted,
      align: 'right',
    });
  }, { layerColor: 'gray' });

  cursorY += footerH;
  doc.height = Math.round(cursorY);
  return doc;
}

module.exports = { buildWebDoc };
