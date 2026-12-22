'use strict';

const { SPACE, webColX, webSpanW } = require('./lib/tokens');
const { DocBuilder } = require('./lib/doc');

// ---------------------------------------------------------------------------
// Yalniz gri tonlar (renk yok — Balsamiq / el cizimi wireframe dili)
// ---------------------------------------------------------------------------

const GRAY = {
  bg: '#F4F4F4',
  surface: '#FFFFFF',
  surfaceAlt: '#EAEAEA',
  imgFill: '#E3E3E3',
  dark: '#222222',
  ink: '#262626',
  mid: '#5C5C5C',
  muted: '#7A7A7A',
  line: '#B8B8B8',
  lineStrong: '#767676',
  lineDark: '#2E2E2E',
  bar: '#C2C2C2',
  barDark: '#9A9A9A',
  white: '#FFFFFF',
};

// Sabit tohumlu PRNG (her cizimde ayni el cizimi cizgi titremesi)
function createRng(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function sketchStrokeLine(ctx, x1, y1, x2, y2, rng, { amp = 1.2, stepLen = 32, overshoot = 0 } = {}) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const dist = Math.hypot(dx, dy);
  if (dist < 1) return;
  const ux = dx / dist;
  const uy = dy / dist;
  const nx = -uy;
  const ny = ux;

  const sx = x1 - ux * overshoot;
  const sy = y1 - uy * overshoot;
  const ex = x2 + ux * overshoot;
  const ey = y2 + uy * overshoot;
  const total = dist + overshoot * 2;
  const steps = Math.max(2, Math.round(total / stepLen));

  ctx.beginPath();
  ctx.moveTo(sx, sy);
  for (let i = 1; i < steps; i++) {
    const t = i / steps;
    const jitter = (rng() - 0.5) * 2 * amp;
    ctx.lineTo(sx + (ex - sx) * t + nx * jitter, sy + (ey - sy) * t + ny * jitter);
  }
  ctx.lineTo(ex, ey);
  ctx.stroke();
}

function wfLine(g, name, { x1, y1, x2, y2, stroke = GRAY.lineStrong, strokeWidth = 1.4, dash = null, amp = 1.1 }, rng) {
  const minX = Math.min(x1, x2);
  const minY = Math.min(y1, y2);
  const w = Math.max(1, Math.abs(x2 - x1));
  const h = Math.max(1, Math.abs(y2 - y1));
  const pad = Math.ceil(strokeWidth + amp) + 4;
  return g.custom(name, { x: minX, y: minY, w, h, pad }, (ctx) => {
    ctx.save();
    ctx.strokeStyle = stroke;
    ctx.lineWidth = strokeWidth;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    if (dash) ctx.setLineDash(dash);
    sketchStrokeLine(ctx, x1, y1, x2, y2, rng, { amp });
    ctx.restore();
  });
}

function wfRect(g, name, {
  x,
  y,
  w,
  h,
  fill = null,
  stroke = GRAY.lineDark,
  strokeWidth = 1.5,
  dash = null,
  amp = 1.2,
  overshoot = 1.5,
}, rng) {
  const pad = Math.ceil(strokeWidth + amp + overshoot) + 4;
  return g.custom(name, { x, y, w, h, pad }, (ctx) => {
    ctx.save();
    if (fill) {
      ctx.fillStyle = fill;
      ctx.fillRect(x, y, w, h);
    }
    if (stroke) {
      ctx.strokeStyle = stroke;
      ctx.lineWidth = strokeWidth;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      if (dash) ctx.setLineDash(dash);
      const ov = dash ? 0 : overshoot;
      sketchStrokeLine(ctx, x, y, x + w, y, rng, { amp, overshoot: ov });
      sketchStrokeLine(ctx, x + w, y, x + w, y + h, rng, { amp, overshoot: ov });
      sketchStrokeLine(ctx, x + w, y + h, x, y + h, rng, { amp, overshoot: ov });
      sketchStrokeLine(ctx, x, y + h, x, y, rng, { amp, overshoot: ov });
    }
    ctx.restore();
  });
}

// Gorsel yerine capraz cizgili kutu
function wfImageBox(g, name, { x, y, w, h, label = 'Görsel', sublabel = null, fill = GRAY.imgFill }, rng) {
  g.group(`gorsel_${name}`, (ig) => {
    const pad = 6;
    ig.custom('cerceve_capraz', { x, y, w, h, pad }, (ctx) => {
      ctx.save();
      ctx.fillStyle = fill;
      ctx.fillRect(x, y, w, h);

      ctx.strokeStyle = GRAY.lineDark;
      ctx.lineWidth = 1.6;
      ctx.lineCap = 'round';
      sketchStrokeLine(ctx, x, y, x + w, y, rng, { amp: 1.3, overshoot: 2 });
      sketchStrokeLine(ctx, x + w, y, x + w, y + h, rng, { amp: 1.3, overshoot: 2 });
      sketchStrokeLine(ctx, x + w, y + h, x, y + h, rng, { amp: 1.3, overshoot: 2 });
      sketchStrokeLine(ctx, x, y + h, x, y, rng, { amp: 1.3, overshoot: 2 });

      // Capraz X cizgileri
      ctx.strokeStyle = GRAY.lineStrong;
      ctx.lineWidth = 1.1;
      sketchStrokeLine(ctx, x + 2, y + 2, x + w - 2, y + h - 2, rng, { amp: 1.0, stepLen: 48 });
      sketchStrokeLine(ctx, x + w - 2, y + 2, x + 2, y + h - 2, rng, { amp: 1.0, stepLen: 48 });
      ctx.restore();
    });

    if (label && w >= 72 && h >= 44) {
      const boxW = Math.min(w - 20, Math.max(120, label.length * 9 + 24));
      const boxH = sublabel ? 44 : 28;
      const bx = x + (w - boxW) / 2;
      const by = y + (h - boxH) / 2;
      ig.rect('etiket_arka', { x: bx, y: by, w: boxW, h: boxH, fill: GRAY.surface, stroke: GRAY.lineStrong, strokeWidth: 1 });
      ig.text('etiket_yazi', {
        text: label,
        x: bx + 6,
        y: by + (sublabel ? 5 : 0),
        w: boxW - 12,
        h: sublabel ? 18 : boxH,
        size: w < 180 ? 11 : 13,
        lineHeight: 16,
        weight: 'bold',
        family: 'mono',
        color: GRAY.ink,
        align: 'center',
        valign: 'middle',
      });
      if (sublabel) {
        ig.text('etiket_alt', {
          text: sublabel,
          x: bx + 6,
          y: by + 23,
          w: boxW - 12,
          h: 16,
          size: 10.5,
          lineHeight: 14,
          family: 'mono',
          color: GRAY.mid,
          align: 'center',
          valign: 'middle',
        });
      }
    }
  }, { opened: false });
}

// Govde metni yerine el cizimi cizgi bloklari
function wfTextLines(g, name, {
  x,
  y,
  w,
  count = 3,
  lineGap = 15,
  strokeWidth = 4.5,
  color = GRAY.bar,
  lastRatio = 0.64,
}, rng) {
  const totalH = Math.max(8, (count - 1) * lineGap + strokeWidth + 6);
  g.custom(name, { x, y, w, h: totalH, pad: 4 }, (ctx) => {
    ctx.save();
    ctx.strokeStyle = color;
    ctx.lineWidth = strokeWidth;
    ctx.lineCap = 'round';
    for (let i = 0; i < count; i++) {
      const ly = y + i * lineGap + strokeWidth / 2;
      const ratio = i === count - 1 ? lastRatio : 0.88 + rng() * 0.12;
      const lw = Math.max(24, w * ratio);
      sketchStrokeLine(ctx, x, ly, x + lw, ly, rng, { amp: 0.7, stepLen: 44 });
    }
    ctx.restore();
  });
  return y + totalH;
}

function wfButton(g, name, { x, y, w, h = 48, label, primary = true, fontSize = 14 }, rng) {
  g.group(`buton_${name}`, (bg) => {
    wfRect(bg, 'cerceve', {
      x,
      y,
      w,
      h,
      fill: primary ? GRAY.dark : GRAY.surface,
      stroke: GRAY.dark,
      strokeWidth: 1.6,
      amp: 1.1,
    }, rng);
    bg.text('etiket', {
      text: label,
      x,
      y,
      w,
      h,
      size: fontSize,
      lineHeight: fontSize + 4,
      weight: 'semibold',
      color: primary ? GRAY.white : GRAY.ink,
      align: 'center',
      valign: 'middle',
    });
  }, { opened: false });
}

function wfInput(g, name, { x, y, w, h = 48, label, kind = 'metin' }, rng) {
  g.group(`girdi_${name}`, (ig) => {
    if (kind === 'onay') {
      wfRect(ig, 'kutu', { x, y: y + (h - 20) / 2, w: 20, h: 20, fill: GRAY.surface, stroke: GRAY.dark, strokeWidth: 1.4, amp: 0.8 }, rng);
      ig.text('etiket', {
        text: label,
        x: x + 30,
        y,
        w: w - 34,
        h,
        size: 13,
        lineHeight: 18,
        color: GRAY.mid,
        valign: 'middle',
      });
      return;
    }
    wfRect(ig, 'kutu', { x, y, w, h, fill: GRAY.surface, stroke: GRAY.lineDark, strokeWidth: 1.4, amp: 1.0 }, rng);
    ig.text('etiket', {
      text: label,
      x: x + 12,
      y,
      w: w - (kind === 'secim' ? 42 : 24),
      h,
      size: 13.5,
      lineHeight: 18,
      color: GRAY.mid,
      valign: 'middle',
    });
    if (kind === 'secim') {
      ig.text('ok', {
        text: 'v',
        x: x + w - 28,
        y,
        w: 18,
        h,
        size: 13,
        lineHeight: 16,
        weight: 'bold',
        family: 'mono',
        color: GRAY.ink,
        align: 'center',
        valign: 'middle',
      });
    }
  }, { opened: false });
}

function wfSectionHeading(g, { code, title, x, y, maxW = 900 }, rng) {
  const box = 34;
  g.group(`baslik_${code}`, (hg) => {
    wfRect(hg, 'kod_kutu', { x, y, w: box, h: box, fill: GRAY.dark, stroke: GRAY.dark, strokeWidth: 1.4, amp: 0.9 }, rng);
    hg.text('kod_yazi', {
      text: code,
      x,
      y,
      w: box,
      h: box,
      size: 13,
      lineHeight: 16,
      weight: 'bold',
      family: 'mono',
      color: GRAY.white,
      align: 'center',
      valign: 'middle',
    });
    hg.text('baslik_yazi', {
      text: title,
      x: x + box + 16,
      y: y - 1,
      w: maxW,
      h: box + 2,
      size: 28,
      lineHeight: 32,
      weight: 'bold',
      family: 'display',
      color: GRAY.ink,
      valign: 'middle',
    });
  }, { opened: false });
  return y + box;
}

// Ortak gri web ust bar
function addWfWebHeader(doc, rng, { activeNav = null } = {}) {
  const W = SPACE.webWidth;
  const M = SPACE.webMargin;
  const R = M + SPACE.webContainer;
  const headerH = 80;

  doc.section('01_ust_bar', (g) => {
    g.rect('zemin', { x: 0, y: 0, w: W, h: headerH, fill: GRAY.surface });
    wfLine(g, 'alt_cizgi', { x1: 0, y1: headerH - 1, x2: W, y2: headerH - 1, stroke: GRAY.lineDark, strokeWidth: 1.6 }, rng);

    wfRect(g, 'logo_kutu', { x: M, y: 22, w: 36, h: 36, fill: GRAY.dark, stroke: GRAY.dark, amp: 0.9 }, rng);
    g.text('logo_arti', {
      text: '+',
      x: M,
      y: 22,
      w: 36,
      h: 36,
      size: 20,
      lineHeight: 22,
      weight: 'bold',
      family: 'mono',
      color: GRAY.white,
      align: 'center',
      valign: 'middle',
    });
    g.text('logo_ad', {
      text: 'Akıllı Klinik',
      x: M + 46,
      y: 22,
      w: 150,
      h: 36,
      size: 19,
      lineHeight: 22,
      weight: 'bold',
      family: 'display',
      color: GRAY.ink,
      valign: 'middle',
    });

    const navItems = [
      { slug: 'bolumler', label: 'Bölümler v' },
      { slug: 'hekimler', label: 'Hekimler' },
      { slug: 'yol_bulma', label: 'Binada Yol Bulma' },
      { slug: 'sonuc_sorgula', label: 'Sonuç Sorgula' },
      { slug: 'iletisim', label: 'İletişim' },
    ];
    let nx = M + 250;
    navItems.forEach((it) => {
      const tw = Math.ceil(g.measureText({ text: it.label, size: 13.5, lineHeight: 18, weight: 'semibold' }).width);
      g.text(`menu_${it.slug}`, {
        text: it.label,
        x: nx,
        y: 0,
        w: tw + 8,
        h: headerH,
        size: 13.5,
        lineHeight: 18,
        weight: 'semibold',
        color: GRAY.ink,
        valign: 'middle',
      });
      if (activeNav === it.slug) {
        wfLine(g, `aktif_${it.slug}`, { x1: nx, y1: headerH - 4, x2: nx + tw, y2: headerH - 4, stroke: GRAY.dark, strokeWidth: 2 }, rng);
      }
      nx += tw + 30;
    });

    g.text('ust_tel', {
      text: '0 (242) 555 01 48',
      x: R - 300,
      y: 0,
      w: 146,
      h: headerH,
      size: 12.5,
      lineHeight: 16,
      weight: 'bold',
      family: 'mono',
      color: GRAY.mid,
      align: 'right',
      valign: 'middle',
    });
    wfButton(g, 'ust_randevu', { x: R - 136, y: 20, w: 136, h: 40, label: 'Randevu Al', primary: true, fontSize: 13.5 }, rng);
  });

  return headerH;
}

// Ortak gri web alt bilgi
function addWfWebFooter(doc, startY, rng, sectionName = '09_alt_bilgi') {
  const W = SPACE.webWidth;
  const M = SPACE.webMargin;
  const R = M + SPACE.webContainer;
  const h = 240;

  doc.section(sectionName, (g) => {
    g.rect('zemin', { x: 0, y: startY, w: W, h, fill: GRAY.dark });
    g.text('marka', {
      text: 'Akıllı Klinik',
      x: webColX(1),
      y: startY + 42,
      w: 240,
      size: 18,
      lineHeight: 22,
      weight: 'bold',
      family: 'display',
      color: GRAY.white,
    });
    wfTextLines(g, 'adres_cizgi', { x: webColX(1), y: startY + 80, w: 280, count: 2, lineGap: 16, color: GRAY.muted }, rng);

    const cols = [
      { slug: 'klinik', title: 'KLİNİK', x: webColX(6) },
      { slug: 'islemler', title: 'HASTA İŞLEMLERİ', x: webColX(8) },
      { slug: 'yasal', title: 'BİLGİ VE YASAL', x: webColX(10) },
    ];
    cols.forEach((c) => {
      g.text(`sutun_${c.slug}`, {
        text: c.title,
        x: c.x,
        y: startY + 42,
        w: 180,
        size: 11,
        lineHeight: 15,
        weight: 'bold',
        family: 'mono',
        color: GRAY.white,
      });
      wfTextLines(g, `link_${c.slug}`, { x: c.x, y: startY + 72, w: 140, count: 4, lineGap: 18, strokeWidth: 3.5, color: GRAY.muted }, rng);
    });

    wfLine(g, 'alt_cizgi', { x1: M, y1: startY + 188, x2: R, y2: startY + 188, stroke: GRAY.mid, strokeWidth: 1 }, rng);
    g.text('telif', {
      text: '© 2026 Akıllı Klinik · KVKK Aydınlatma Metni',
      x: M,
      y: startY + 202,
      w: 500,
      size: 12,
      lineHeight: 16,
      color: GRAY.bar,
    });
  });

  return startY + h;
}

// ===========================================================================
// 1. WEB ANA SAYFA WIREFRAME (1440 px)
// ===========================================================================

function buildWfAnasayfa() {
  const rng = createRng(101);
  const W = SPACE.webWidth;
  const M = SPACE.webMargin;
  const CW = SPACE.webContainer;
  const R = M + CW;
  const doc = new DocBuilder(W, 4400, { background: GRAY.bg });
  let y = addWfWebHeader(doc, rng);

  // 02. Giris (Hero + 3D bina kesiti + kat rayi)
  let nextY = y + 620;
  doc.section('02_giris', (g) => {
    const topY = y;
    const leftW = webSpanW(1, 5);
    const h1 = g.text('ana_baslik', {
      text: '9 bölüm, 4 kat, tek bina.\nRandevunuzu alın, hangi odaya gideceğinizi bilin.',
      x: M,
      y: topY + 60,
      w: leftW,
      size: 42,
      lineHeight: 48,
      weight: 'bold',
      family: 'display',
      color: GRAY.ink,
    });
    const descEnd = wfTextLines(g, 'aciklama_cizgi', { x: M, y: h1.bottom + 24, w: 450, count: 3, lineGap: 18 }, rng);
    const btnY = descEnd + 28;
    wfButton(g, 'giris_randevu', { x: M, y: btnY, w: 162, h: 48, label: 'Randevu Al', primary: true }, rng);
    wfButton(g, 'giris_sonuc', { x: M + 176, y: btnY, w: 162, h: 48, label: 'Sonuç Sorgula', primary: false }, rng);

    const metaY = Math.max(btnY + 86, topY + 480);
    wfLine(g, 'ozet_ust', { x1: M, y1: metaY, x2: M + leftW, y2: metaY, stroke: GRAY.lineStrong }, rng);
    ['SAATLER', 'ADRES', 'OTOPARK'].forEach((k, i) => {
      const fy = metaY + 14 + i * 26;
      g.text(`ozet_k_${i}`, { text: k, x: M, y: fy, w: 84, size: 11, lineHeight: 15, weight: 'bold', family: 'mono', color: GRAY.mid });
      wfTextLines(g, `ozet_v_${i}`, { x: M + 96, y: fy + 5, w: leftW - 110, count: 1, strokeWidth: 4 }, rng);
    });

    // Orta: 3D bina kesiti capraz kutu
    const boxX = webColX(6);
    const boxW = webSpanW(6, 5);
    wfImageBox(g, 'bina_kesit', {
      x: boxX,
      y: topY + 34,
      w: boxW,
      h: 492,
      label: '3D BİNA KESİTİ',
      sublabel: '4 kat · etkileşimli maket',
    }, rng);

    // Sag: 4 kat etiketi
    const railX = webColX(11);
    const railW = webSpanW(11, 2);
    ['K3 · 3. Kat', 'K2 · 2. Kat', 'K1 · 1. Kat', 'Z · Zemin'].forEach((lbl, idx) => {
      const sy = topY + 84 + idx * 102;
      wfLine(g, `ok_${idx}`, { x1: boxX + boxW - 24, y1: sy + 14, x2: railX - 8, y2: sy + 14, stroke: GRAY.lineDark, strokeWidth: 1.2 }, rng);
      wfRect(g, `kat_kutu_${idx}`, { x: railX, y: sy, w: 34, h: 24, fill: GRAY.surfaceAlt, stroke: GRAY.dark, amp: 0.8 }, rng);
      g.text(`kat_ad_${idx}`, { text: lbl, x: railX + 42, y: sy + 3, w: railW - 42, size: 13, lineHeight: 16, weight: 'bold', family: 'display', color: GRAY.ink });
      wfTextLines(g, `kat_bol_${idx}`, { x: railX + 42, y: sy + 28, w: railW - 46, count: 2, lineGap: 12, strokeWidth: 3.5 }, rng);
    });

    nextY = topY + 608;
    wfLine(g, 'bolum_alt', { x1: M, y1: nextY, x2: R, y2: nextY, stroke: GRAY.lineStrong }, rng);
  });
  y = nextY;

  // 03. Bugun acik bolumler tablosu
  doc.section('03_bugun', (g) => {
    const startY = y + 56;
    const titleEnd = wfSectionHeading(g, { code: '01', title: 'Bugün açık bölümler · 30 Aralık Çarşamba', x: M, y: startY }, rng);

    // Kat suzgeci
    const fY = titleEnd + 24;
    g.text('suzgec', {
      text: 'Tümü   ·   Z   ·   K1   ·   K2   ·   K3',
      x: M,
      y: fY,
      w: 500,
      size: 13.5,
      lineHeight: 18,
      weight: 'bold',
      family: 'mono',
      color: GRAY.ink,
    });
    wfLine(g, 'suzgec_aktif', { x1: M, y1: fY + 22, x2: M + 44, y2: fY + 22, stroke: GRAY.dark, strokeWidth: 2 }, rng);

    const tY = fY + 38;
    wfLine(g, 'tablo_ust', { x1: M, y1: tY, x2: R, y2: tY, stroke: GRAY.dark, strokeWidth: 1.6 }, rng);
    const cols = [
      { slug: 'bolum', label: 'BÖLÜM', x: webColX(1), w: webSpanW(1, 3) },
      { slug: 'oda', label: 'KAT / ODA', x: webColX(4), w: webSpanW(4, 2) },
      { slug: 'hekim', label: 'HEKİM', x: webColX(6), w: webSpanW(6, 3) },
      { slug: 'saat', label: 'SAATLER', x: webColX(9), w: webSpanW(9, 2) },
      { slug: 'bos', label: 'İLK BOŞ', x: webColX(11), w: webSpanW(11, 2) },
    ];
    cols.forEach((c) => {
      g.text(`th_${c.slug}`, { text: c.label, x: c.x, y: tY, w: c.w, h: 36, size: 11, lineHeight: 14, weight: 'bold', family: 'mono', color: GRAY.mid, valign: 'middle' });
    });
    wfLine(g, 'th_alt', { x1: M, y1: tY + 36, x2: R, y2: tY + 36, stroke: GRAY.lineStrong }, rng);

    const depts = [
      'Kan Alma / Laboratuvar', 'Dahiliye', 'Kadın Hastalıkları', 'Göz Hastalıkları',
      'Kardiyoloji', 'Çocuk Sağlığı', 'Dermatoloji', 'Görüntüleme (Röntgen / USG)', 'Fizik Tedavi',
    ];
    const rowH = 48;
    let ry = tY + 36;
    depts.forEach((d, i) => {
      g.text(`satir_ad_${i}`, { text: d, x: webColX(1), y: ry, w: webSpanW(1, 3), h: rowH, size: 13.5, lineHeight: 18, weight: 'semibold', color: GRAY.ink, valign: 'middle' });
      wfRect(g, `satir_rozet_${i}`, { x: webColX(4), y: ry + 13, w: 30, h: 22, fill: GRAY.surfaceAlt, stroke: GRAY.lineDark, amp: 0.7 }, rng);
      wfTextLines(g, `satir_oda_${i}`, { x: webColX(4) + 38, y: ry + 21, w: 80, count: 1, strokeWidth: 4 }, rng);
      wfTextLines(g, `satir_hekim_${i}`, { x: webColX(6), y: ry + 21, w: 180, count: 1, strokeWidth: 4 }, rng);
      wfTextLines(g, `satir_saat_${i}`, { x: webColX(9), y: ry + 21, w: 120, count: 1, strokeWidth: 4 }, rng);
      wfTextLines(g, `satir_bos_${i}`, { x: webColX(11), y: ry + 21, w: 56, count: 1, strokeWidth: 4, color: GRAY.barDark }, rng);
      g.text(`satir_link_${i}`, { text: 'Al →', x: webColX(12), y: ry, w: webSpanW(12, 1), h: rowH, size: 13, lineHeight: 16, weight: 'semibold', color: GRAY.ink, align: 'right', valign: 'middle' });
      ry += rowH;
      wfLine(g, `satir_cizgi_${i}`, { x1: M, y1: ry, x2: R, y2: ry, stroke: i === depts.length - 1 ? GRAY.lineStrong : GRAY.line }, rng);
    });

    nextY = ry + 64;
    wfLine(g, 'bolum_alt', { x1: M, y1: nextY, x2: R, y2: nextY, stroke: GRAY.lineStrong }, rng);
  });
  y = nextY;

  // 04. Binada yol bulma
  doc.section('04_yol_bulma', (g) => {
    const startY = y + 56;
    const titleEnd = wfSectionHeading(g, { code: '02', title: 'Binada yol bulma', x: M, y: startY }, rng);
    const cY = titleEnd + 32;
    const leftW = webSpanW(1, 4);

    const stepTitles = ['1 · Otopark binanın arkasında', '2 · Danışma zemin katta (Z01)', '3 · Asansör kuzey-batı köşede', '4 · Kat renkleri tabelalarla aynı'];
    let sy = cY;
    stepTitles.forEach((st, i) => {
      g.text(`adim_${i}`, { text: st, x: M, y: sy + 10, w: leftW, size: 14.5, lineHeight: 19, weight: 'semibold', color: GRAY.ink });
      sy = wfTextLines(g, `adim_cizgi_${i}`, { x: M + 20, y: sy + 34, w: leftW - 24, count: 2, lineGap: 13, strokeWidth: 3.5 }, rng) + 12;
      wfLine(g, `adim_alt_${i}`, { x1: M, y1: sy, x2: M + leftW, y2: sy, stroke: GRAY.line }, rng);
    });

    const rightX = webColX(5);
    const rightW = webSpanW(5, 8);
    g.text('rota_baslik', { text: 'Örnek rota · 2. Kat · Kardiyoloji (Asansör → Oda 204 · 35 m)', x: rightX, y: cY, w: rightW, size: 13.5, lineHeight: 18, weight: 'semibold', color: GRAY.ink });
    wfImageBox(g, 'kat_2_rota', {
      x: rightX,
      y: cY + 28,
      w: rightW,
      h: 440,
      label: '3D KAT 2 ROTA PLANI',
      sublabel: 'Asansör · Merdiven → Oda 204',
    }, rng);

    nextY = Math.max(sy, cY + 476) + 56;
    wfLine(g, 'bolum_alt', { x1: M, y1: nextY, x2: R, y2: nextY, stroke: GRAY.lineStrong }, rng);
  });
  y = nextY;

  // 05. Tahlil sonuc belgesi
  doc.section('05_sonuc_belgesi', (g) => {
    const startY = y + 56;
    const titleEnd = wfSectionHeading(g, { code: '03', title: 'Tahlil sonucunuz böyle görünür', x: M, y: startY }, rng);
    const cY = titleEnd + 32;
    const sheetW = webSpanW(1, 7);
    const sheetH = 420;

    wfRect(g, 'sonuc_kagidi', { x: M, y: cY, w: sheetW, h: sheetH, fill: GRAY.surface, stroke: GRAY.dark, strokeWidth: 1.6 }, rng);
    g.text('antet', { text: 'AKILLI KLİNİK · BİYOKİMYA LABORATUVARI', x: M + 24, y: cY + 22, w: 460, size: 13, lineHeight: 17, weight: 'bold', family: 'display', color: GRAY.ink });
    wfLine(g, 'antet_alt', { x1: M + 24, y1: cY + 52, x2: M + sheetW - 24, y2: cY + 52, stroke: GRAY.dark }, rng);
    wfTextLines(g, 'meta_cizgi', { x: M + 24, y: cY + 66, w: sheetW - 48, count: 2, lineGap: 18, strokeWidth: 4 }, rng);
    for (let r = 0; r < 6; r++) {
      const ry = cY + 126 + r * 44;
      wfTextLines(g, `test_ad_${r}`, { x: M + 24, y: ry + 14, w: 220, count: 1, strokeWidth: 4.5, color: r === 3 || r === 4 ? GRAY.barDark : GRAY.bar }, rng);
      wfTextLines(g, `test_val_${r}`, { x: M + 290, y: ry + 14, w: 240, count: 1, strokeWidth: 4 }, rng);
      if (r === 3 || r === 4) {
        wfRect(g, `test_uyari_${r}`, { x: M + sheetW - 104, y: ry + 6, w: 78, h: 22, fill: GRAY.surfaceAlt, stroke: GRAY.dark, amp: 0.7 }, rng);
      }
      wfLine(g, `test_cizgi_${r}`, { x1: M + 24, y1: ry + 36, x2: M + sheetW - 24, y2: ry + 36, stroke: GRAY.line }, rng);
    }

    const rightX = webColX(8);
    const rightW = webSpanW(8, 5);
    const qTitles = ['Sonuçlar ne zaman çıkar?', 'Nasıl görürsünüz?', 'Hekiminize nasıl sorarsınız?'];
    let ny = cY;
    qTitles.forEach((qt, i) => {
      g.text(`aciklama_bas_${i}`, { text: qt, x: rightX, y: ny + 6, w: rightW, size: 16, lineHeight: 20, weight: 'bold', family: 'display', color: GRAY.ink });
      ny = wfTextLines(g, `aciklama_sat_${i}`, { x: rightX, y: ny + 34, w: rightW - 20, count: 3, lineGap: 15, strokeWidth: 4 }, rng) + 20;
    });
    wfButton(g, 'belge_sonuc', { x: rightX, y: ny + 6, w: 162, h: 48, label: 'Sonuç Sorgula', primary: false }, rng);

    nextY = Math.max(cY + sheetH, ny + 64) + 56;
    wfLine(g, 'bolum_alt', { x1: M, y1: nextY, x2: R, y2: nextY, stroke: GRAY.lineStrong }, rng);
  });
  y = nextY;

  // 06. Hekimler
  doc.section('06_hekimler', (g) => {
    const startY = y + 56;
    const titleEnd = wfSectionHeading(g, { code: '04', title: 'Hekimlerimiz', x: M, y: startY }, rng);
    let dy = titleEnd + 28;
    wfLine(g, 'ust_cizgi', { x1: M, y1: dy, x2: R, y2: dy, stroke: GRAY.dark, strokeWidth: 1.6 }, rng);

    const docs = [
      'Uzm. Dr. Ahmet Yılmaz · Dahiliye',
      'Op. Dr. Zeynep Arslan · Kadın Hastalıkları',
      'Op. Dr. Burak Demir · Göz Hastalıkları',
      'Uzm. Dr. Mehmet Özkan · Kardiyoloji',
      'Uzm. Dr. Elif Çelik · Çocuk Sağlığı',
      'Uzm. Dr. Deniz Aydın · Dermatoloji',
    ];
    const rowH = 92;
    docs.forEach((dn, i) => {
      wfImageBox(g, `hekim_kapi_${i}`, { x: webColX(1), y: dy + 12, w: 68, h: 68, label: '' }, rng);
      g.text(`hekim_ad_${i}`, { text: dn, x: webColX(2), y: dy + 18, w: webSpanW(2, 4), size: 16, lineHeight: 20, weight: 'bold', family: 'display', color: GRAY.ink });
      wfTextLines(g, `hekim_alan_${i}`, { x: webColX(2), y: dy + 46, w: 320, count: 1, strokeWidth: 4 }, rng);
      wfRect(g, `hekim_oda_${i}`, { x: webColX(6), y: dy + 34, w: 92, h: 24, fill: GRAY.surfaceAlt, stroke: GRAY.lineDark, amp: 0.7 }, rng);
      for (let d = 0; d < 6; d++) {
        wfRect(g, `gun_${i}_${d}`, { x: webColX(8) + d * 42, y: dy + 34, w: 34, h: 24, fill: d < 4 ? GRAY.dark : GRAY.surface, stroke: GRAY.lineDark, amp: 0.6 }, rng);
      }
      g.text(`hekim_link_${i}`, { text: 'Randevu →', x: webColX(11), y: dy, w: webSpanW(11, 2), h: rowH, size: 13.5, lineHeight: 18, weight: 'semibold', color: GRAY.ink, align: 'right', valign: 'middle' });
      dy += rowH;
      wfLine(g, `hekim_cizgi_${i}`, { x1: M, y1: dy, x2: R, y2: dy, stroke: i === docs.length - 1 ? GRAY.lineStrong : GRAY.line }, rng);
    });

    nextY = dy + 56;
    wfLine(g, 'bolum_alt', { x1: M, y1: nextY, x2: R, y2: nextY, stroke: GRAY.lineStrong }, rng);
  });
  y = nextY;

  // 07. Mobil uygulama
  doc.section('07_mobil', (g) => {
    const startY = y + 56;
    const titleEnd = wfSectionHeading(g, { code: '05', title: 'Mobil uygulama', x: M, y: startY }, rng);
    const cY = titleEnd + 32;

    wfImageBox(g, 'telefon_onizleme', {
      x: webColX(2),
      y: cY,
      w: webSpanW(2, 3),
      h: 490,
      label: 'MOBİL ÖNİZLEME',
      sublabel: '390×844 ekran',
    }, rng);

    const rx = webColX(6);
    const rw = webSpanW(6, 6);
    g.text('mobil_baslik', { text: 'Dört temel bilgi tek ekranda.', x: rx, y: cY + 12, w: rw, size: 22, lineHeight: 26, weight: 'bold', family: 'display', color: GRAY.ink });
    const feats = ['01 · Randevu hatırlatma', '02 · Sıra numarası bildirimi', '03 · Sonuç bildirimi', '04 · Binada yol tarifi'];
    let fy = cY + 58;
    feats.forEach((ft, i) => {
      g.text(`oz_${i}`, { text: ft, x: rx, y: fy + 10, w: rw, size: 15, lineHeight: 19, weight: 'semibold', color: GRAY.ink });
      fy = wfTextLines(g, `oz_sat_${i}`, { x: rx + 34, y: fy + 34, w: rw - 44, count: 2, lineGap: 13, strokeWidth: 3.5 }, rng) + 14;
      wfLine(g, `oz_cizgi_${i}`, { x1: rx, y1: fy, x2: rx + rw, y2: fy, stroke: GRAY.line }, rng);
    });
    wfButton(g, 'app_store', { x: rx, y: fy + 24, w: 176, h: 46, label: 'App Store', primary: false }, rng);
    wfButton(g, 'google_play', { x: rx + 190, y: fy + 24, w: 176, h: 46, label: 'Google Play', primary: false }, rng);

    nextY = Math.max(cY + 490, fy + 80) + 56;
    wfLine(g, 'bolum_alt', { x1: M, y1: nextY, x2: R, y2: nextY, stroke: GRAY.lineStrong }, rng);
  });
  y = nextY;

  // 08. Iletisim ve ulasim
  doc.section('08_iletisim', (g) => {
    const startY = y + 56;
    const titleEnd = wfSectionHeading(g, { code: '06', title: 'Ulaşım ve iletişim', x: M, y: startY }, rng);
    const cY = titleEnd + 32;
    const leftW = webSpanW(1, 5);

    g.text('adres_bas', { text: 'ADRES VE ÇALIŞMA SAATLERİ', x: M, y: cY, w: leftW, size: 11, lineHeight: 14, weight: 'bold', family: 'mono', color: GRAY.mid });
    let iy = wfTextLines(g, 'adres_sat', { x: M, y: cY + 24, w: leftW - 20, count: 3, lineGap: 16, strokeWidth: 4.5 }, rng) + 22;
    g.text('saat_bas', { text: 'OTOPARK VE SİGORTA', x: M, y: iy, w: leftW, size: 11, lineHeight: 14, weight: 'bold', family: 'mono', color: GRAY.mid });
    iy = wfTextLines(g, 'park_sat', { x: M, y: iy + 24, w: leftW - 20, count: 4, lineGap: 16, strokeWidth: 4 }, rng) + 24;
    wfRect(g, 'acil_112', { x: M, y: iy, w: leftW, h: 48, fill: GRAY.surfaceAlt, stroke: GRAY.dark, strokeWidth: 1.5 }, rng);
    g.text('acil_112_yazi', { text: 'Acil durumda 112 notu (acil servis yoktur)', x: M + 14, y: iy, w: leftW - 28, h: 48, size: 13, lineHeight: 17, weight: 'semibold', color: GRAY.ink, valign: 'middle' });

    wfImageBox(g, 'kroki', {
      x: webColX(6),
      y: cY,
      w: webSpanW(6, 7),
      h: 360,
      label: 'ŞEMATİK KROKİ',
      sublabel: 'Lara Cad. · Giriş · Arka Otopark',
    }, rng);

    nextY = Math.max(iy + 64, cY + 380) + 56;
  });
  y = nextY;

  y = addWfWebFooter(doc, y, rng, '09_alt_bilgi');
  doc.height = Math.round(y);
  return doc;
}

// ===========================================================================
// 2. WEB KARDIYOLOJI WIREFRAME (1440 px)
// ===========================================================================

function buildWfKardiyoloji() {
  const rng = createRng(202);
  const W = SPACE.webWidth;
  const M = SPACE.webMargin;
  const CW = SPACE.webContainer;
  const R = M + CW;
  const doc = new DocBuilder(W, 3600, { background: GRAY.bg });
  let y = addWfWebHeader(doc, rng, { activeNav: 'bolumler' });

  // 02. Bolum basligi + ozet rayi
  let nextY = y + 320;
  doc.section('02_bolum_basligi', (g) => {
    const topY = y + 28;
    g.text('ekmek', { text: 'Ana Sayfa / Bölümler / Kardiyoloji', x: M, y: topY, w: 420, size: 12.5, lineHeight: 16, color: GRAY.mid });
    wfLine(g, 'serit', { x1: M, y1: topY + 34, x2: R, y2: topY + 34, stroke: GRAY.dark, strokeWidth: 3 }, rng);

    const bY = topY + 56;
    const h1 = g.text('baslik', { text: 'Kardiyoloji · K2 · Oda 204', x: M, y: bY, w: webSpanW(1, 7), size: 40, lineHeight: 46, weight: 'bold', family: 'display', color: GRAY.ink });
    const dEnd = wfTextLines(g, 'giris_cizgi', { x: M, y: h1.bottom + 18, w: webSpanW(1, 6), count: 3, lineGap: 16 }, rng);
    wfButton(g, 'kard_randevu', { x: M, y: dEnd + 22, w: 162, h: 48, label: 'Randevu Al', primary: true }, rng);
    wfButton(g, 'kard_yol', { x: M + 176, y: dEnd + 22, w: 184, h: 48, label: 'Oda 204 Yol Tarifi', primary: false }, rng);

    const railX = webColX(9);
    const railW = webSpanW(9, 4);
    ['KONUM', 'EKG / EFOR', 'HEKİM', 'GÜNLER', 'İLK BOŞ'].forEach((k, i) => {
      const ry = bY + i * 38;
      g.text(`ozet_k_${i}`, { text: k, x: railX, y: ry, w: 110, h: 36, size: 11, lineHeight: 15, weight: 'bold', family: 'mono', color: GRAY.mid, valign: 'middle' });
      wfTextLines(g, `ozet_v_${i}`, { x: railX + 126, y: ry + 15, w: railW - 130, count: 1, strokeWidth: 4 }, rng);
      wfLine(g, `ozet_c_${i}`, { x1: railX, y1: ry + 36, x2: R, y2: ry + 36, stroke: GRAY.line }, rng);
    });

    nextY = Math.max(dEnd + 90, bY + 210) + 44;
    wfLine(g, 'bolum_alt', { x1: M, y1: nextY, x2: R, y2: nextY, stroke: GRAY.lineStrong }, rng);
  });
  y = nextY;

  // 03. Ne zaman gelinir
  doc.section('03_ne_zaman_gelinir', (g) => {
    const startY = y + 52;
    const titleEnd = wfSectionHeading(g, { code: '01', title: 'Ne zaman gelinir?', x: M, y: startY }, rng);
    const cY = titleEnd + 28;
    const leftW = webSpanW(1, 7);
    let sy = cY;
    for (let i = 0; i < 6; i++) {
      g.text(`bel_no_${i}`, { text: `0${i + 1}`, x: M, y: sy + 10, w: 32, size: 12, lineHeight: 16, weight: 'bold', family: 'mono', color: GRAY.mid });
      wfTextLines(g, `bel_sat_${i}`, { x: M + 42, y: sy + 14, w: leftW - 56, count: 1, strokeWidth: 4.5 }, rng);
      sy += 42;
      wfLine(g, `bel_c_${i}`, { x1: M, y1: sy, x2: M + leftW, y2: sy, stroke: GRAY.line }, rng);
    }

    const rx = webColX(8);
    const rw = webSpanW(8, 5);
    g.text('deg_baslik', { text: 'Hekim değerlendirmesi hakkında', x: rx, y: cY + 10, w: rw, size: 16, lineHeight: 20, weight: 'bold', family: 'display', color: GRAY.ink });
    const dEnd = wfTextLines(g, 'deg_sat', { x: rx, y: cY + 38, w: rw - 16, count: 4, lineGap: 16, strokeWidth: 4 }, rng);
    wfRect(g, 'uyari_112', { x: rx, y: dEnd + 22, w: rw, h: 52, fill: GRAY.surfaceAlt, stroke: GRAY.dark, strokeWidth: 1.5 }, rng);
    g.text('uyari_yazi', { text: '112 acil durum uyarısı', x: rx + 14, y: dEnd + 22, w: rw - 28, h: 52, size: 13, lineHeight: 17, weight: 'semibold', color: GRAY.ink, valign: 'middle' });

    nextY = Math.max(sy, dEnd + 86) + 52;
    wfLine(g, 'bolum_alt', { x1: M, y1: nextY, x2: R, y2: nextY, stroke: GRAY.lineStrong }, rng);
  });
  y = nextY;

  // 04. Yapilan islemler tablosu
  doc.section('04_yapilan_islemler', (g) => {
    const startY = y + 52;
    const titleEnd = wfSectionHeading(g, { code: '02', title: 'Yapılan işlemler', x: M, y: startY }, rng);
    let ry = titleEnd + 32;
    wfLine(g, 'tablo_ust', { x1: M, y1: ry, x2: R, y2: ry, stroke: GRAY.dark, strokeWidth: 1.6 }, rng);
    const items = ['Kardiyoloji Muayenesi', 'Elektrokardiyografi (EKG)', 'Efor Testi (Treadmill)', 'Kontrol Muayenesi'];
    items.forEach((it, i) => {
      g.text(`islem_${i}`, { text: it, x: webColX(1), y: ry, w: webSpanW(1, 3), h: 54, size: 14, lineHeight: 18, weight: 'semibold', color: GRAY.ink, valign: 'middle' });
      wfTextLines(g, `kapsam_${i}`, { x: webColX(4), y: ry + 16, w: webSpanW(4, 5) - 20, count: 2, lineGap: 12, strokeWidth: 3.5 }, rng);
      wfTextLines(g, `oda_${i}`, { x: webColX(9), y: ry + 24, w: 120, count: 1, strokeWidth: 4 }, rng);
      wfTextLines(g, `sure_${i}`, { x: webColX(11) + 40, y: ry + 24, w: 100, count: 1, strokeWidth: 4, color: GRAY.barDark }, rng);
      ry += 54;
      wfLine(g, `islem_c_${i}`, { x1: M, y1: ry, x2: R, y2: ry, stroke: i === items.length - 1 ? GRAY.lineStrong : GRAY.line }, rng);
    });
    nextY = ry + 52;
    wfLine(g, 'bolum_alt', { x1: M, y1: nextY, x2: R, y2: nextY, stroke: GRAY.lineStrong }, rng);
  });
  y = nextY;

  // 05. Hekim ve haftalik saatler
  doc.section('05_hekim_saatleri', (g) => {
    const startY = y + 52;
    const titleEnd = wfSectionHeading(g, { code: '03', title: 'Bölüm hekimi ve haftalık saatler', x: M, y: startY }, rng);
    const cY = titleEnd + 28;
    wfImageBox(g, 'hekim_kapi', { x: M, y: cY, w: 112, h: 112, label: '204' }, rng);
    g.text('hekim_ad', { text: 'Uzm. Dr. Mehmet Özkan', x: M + 132, y: cY + 12, w: 340, size: 22, lineHeight: 26, weight: 'bold', family: 'display', color: GRAY.ink });
    wfTextLines(g, 'hekim_bilgi', { x: M + 132, y: cY + 48, w: 320, count: 3, lineGap: 16, strokeWidth: 4 }, rng);

    const rx = webColX(6);
    const rw = webSpanW(6, 7);
    const days = ['Pazartesi', 'Salı', 'Çarşamba (Bugün)', 'Perşembe', 'Cuma', 'Cumartesi'];
    let wy = cY;
    days.forEach((d, i) => {
      if (i === 2) {
        g.rect('bugun_bg', { x: rx, y: wy, w: rw, h: 38, fill: GRAY.surfaceAlt });
      }
      g.text(`gun_${i}`, { text: d, x: rx + 8, y: wy, w: 220, h: 38, size: 13.5, lineHeight: 17, weight: i === 2 ? 'bold' : 'regular', color: GRAY.ink, valign: 'middle' });
      wfTextLines(g, `saat_${i}`, { x: rx + 260, y: wy + 16, w: 180, count: 1, strokeWidth: 4 }, rng);
      wy += 38;
      wfLine(g, `gun_c_${i}`, { x1: rx, y1: wy, x2: R, y2: wy, stroke: GRAY.line }, rng);
    });

    nextY = Math.max(cY + 140, wy) + 52;
    wfLine(g, 'bolum_alt', { x1: M, y1: nextY, x2: R, y2: nextY, stroke: GRAY.lineStrong }, rng);
  });
  y = nextY;

  // 06. Muayeneye hazirlik
  doc.section('06_muayeneye_hazirlik', (g) => {
    const startY = y + 52;
    const titleEnd = wfSectionHeading(g, { code: '04', title: 'Muayeneye hazırlık', x: M, y: startY }, rng);
    const cY = titleEnd + 28;
    const colW = webSpanW(1, 6);
    [webColX(1), webColX(7)].forEach((cx, ci) => {
      let py = cY;
      for (let i = 0; i < 3; i++) {
        const num = `0${ci * 3 + i + 1}`;
        g.text(`haz_no_${num}`, { text: num, x: cx, y: py + 8, w: 32, size: 12.5, lineHeight: 16, weight: 'bold', family: 'mono', color: GRAY.mid });
        wfTextLines(g, `haz_sat_${num}`, { x: cx + 40, y: py + 12, w: colW - 48, count: 2, lineGap: 14, strokeWidth: 4 }, rng);
        py += 58;
        wfLine(g, `haz_c_${num}`, { x1: cx, y1: py, x2: cx + colW, y2: py, stroke: GRAY.line }, rng);
      }
      nextY = Math.max(nextY, py + 52);
    });
    wfLine(g, 'bolum_alt', { x1: M, y1: nextY, x2: R, y2: nextY, stroke: GRAY.lineStrong }, rng);
  });
  y = nextY;

  // 07. Kat rotasi
  doc.section('07_kat_rotasi', (g) => {
    const startY = y + 52;
    const titleEnd = wfSectionHeading(g, { code: '05', title: '2. Kat · Oda 204 yol tarifi', x: M, y: startY }, rng);
    const cY = titleEnd + 28;
    const leftW = webSpanW(1, 4);
    let sy = cY;
    ['1 · Zemin kat kayıt (Z01)', '2 · Asansörle 2. kata çıkın', '3 · 35 m düz ilerleyin'].forEach((s, i) => {
      g.text(`rota_adim_${i}`, { text: s, x: M, y: sy + 10, w: leftW, size: 14, lineHeight: 18, weight: 'semibold', color: GRAY.ink });
      sy = wfTextLines(g, `rota_sat_${i}`, { x: M + 20, y: sy + 34, w: leftW - 24, count: 2, lineGap: 13, strokeWidth: 3.5 }, rng) + 14;
      wfLine(g, `rota_c_${i}`, { x1: M, y1: sy, x2: M + leftW, y2: sy, stroke: GRAY.line }, rng);
    });

    wfImageBox(g, 'kat_2_rota_kard', {
      x: webColX(5),
      y: cY,
      w: webSpanW(5, 8),
      h: 380,
      label: '3D KAT 2 ROTA PLANI',
      sublabel: 'Asansör → Oda 204 · 35 m',
    }, rng);

    nextY = Math.max(sy, cY + 390) + 52;
    wfLine(g, 'bolum_alt', { x1: M, y1: nextY, x2: R, y2: nextY, stroke: GRAY.lineStrong }, rng);
  });
  y = nextY;

  // 08. Randevu formu
  doc.section('08_bolum_randevu_formu', (g) => {
    const startY = y + 52;
    const titleEnd = wfSectionHeading(g, { code: '06', title: 'Kardiyoloji randevu formu', x: M, y: startY }, rng);
    const cY = titleEnd + 28;

    g.text('form_bilgi', { text: 'Kardiyoloji · Oda 204', x: M, y: cY + 8, w: webSpanW(1, 4), size: 16, lineHeight: 20, weight: 'bold', family: 'display', color: GRAY.ink });
    wfTextLines(g, 'form_bilgi_sat', { x: M, y: cY + 40, w: webSpanW(1, 4) - 20, count: 4, lineGap: 16, strokeWidth: 4 }, rng);

    const c1X = webColX(5);
    const c1W = webSpanW(5, 4);
    const c2X = webColX(9);
    const c2W = webSpanW(9, 4);
    const fullW = webSpanW(5, 8);
    let fy = cY;
    wfInput(g, 'ad', { x: c1X, y: fy, w: c1W, h: 46, label: 'Ad Soyad' }, rng);
    wfInput(g, 'tel', { x: c2X, y: fy, w: c2W, h: 46, label: 'Telefon' }, rng);
    fy += 64;
    wfInput(g, 'islem', { x: c1X, y: fy, w: c1W, h: 46, label: 'İşlem Türü', kind: 'secim' }, rng);
    wfInput(g, 'saat', { x: c2X, y: fy, w: c2W, h: 46, label: 'Tarih ve Saat', kind: 'secim' }, rng);
    fy += 64;
    wfInput(g, 'not', { x: c1X, y: fy, w: fullW, h: 46, label: 'Kısa not (isteğe bağlı)' }, rng);
    fy += 60;
    wfInput(g, 'kvkk', { x: c1X, y: fy, w: fullW, h: 38, label: 'KVKK aydınlatma onayı', kind: 'onay' }, rng);
    fy += 54;
    wfButton(g, 'onayla', { x: c1X, y: fy, w: 206, h: 48, label: 'Randevuyu Onayla', primary: true }, rng);
    wfButton(g, 'ara', { x: c1X + 220, y: fy, w: 170, h: 48, label: 'Telefonla Ara', primary: false }, rng);

    nextY = fy + 104;
  });
  y = nextY;

  y = addWfWebFooter(doc, y, rng, '09_alt_bilgi');
  doc.height = Math.round(y);
  return doc;
}

// ===========================================================================
// 3. WEB ILETISIM WIREFRAME (1440 px)
// ===========================================================================

function buildWfIletisim() {
  const rng = createRng(303);
  const W = SPACE.webWidth;
  const M = SPACE.webMargin;
  const R = M + SPACE.webContainer;
  const doc = new DocBuilder(W, 2700, { background: GRAY.bg });
  let y = addWfWebHeader(doc, rng, { activeNav: 'iletisim' });

  // 02. Sayfa basligi + iletisim ozeti
  let nextY = y + 240;
  doc.section('02_sayfa_basligi', (g) => {
    const topY = y + 28;
    g.text('ekmek', { text: 'Ana Sayfa / İletişim', x: M, y: topY, w: 300, size: 12.5, lineHeight: 16, color: GRAY.mid });
    const h1 = g.text('baslik', { text: 'İletişim ve ulaşım', x: M, y: topY + 28, w: 680, size: 40, lineHeight: 46, weight: 'bold', family: 'display', color: GRAY.ink });
    const stripY = h1.bottom + 24;
    wfLine(g, 'serit_ust', { x1: M, y1: stripY, x2: R, y2: stripY, stroke: GRAY.dark, strokeWidth: 1.6 }, rng);

    [
      { col: 1, title: 'ADRES' },
      { col: 5, title: 'TELEFON VE E-POSTA' },
      { col: 9, title: 'DANIŞMA VE KAYIT (Z01)' },
    ].forEach((blk, i) => {
      const bx = webColX(blk.col);
      const bw = webSpanW(blk.col, 4);
      g.text(`ozet_bas_${i}`, { text: blk.title, x: bx, y: stripY + 14, w: bw, size: 11, lineHeight: 14, weight: 'bold', family: 'mono', color: GRAY.mid });
      wfTextLines(g, `ozet_sat_${i}`, { x: bx, y: stripY + 38, w: bw - 20, count: 2, lineGap: 16, strokeWidth: 4.5 }, rng);
    });
    nextY = stripY + 104;
    wfLine(g, 'bolum_alt', { x1: M, y1: nextY, x2: R, y2: nextY, stroke: GRAY.lineStrong }, rng);
  });
  y = nextY;

  // 03. Saatler, ulasim ve kroki
  doc.section('03_saatler_ve_ulasim', (g) => {
    const startY = y + 52;
    const titleEnd = wfSectionHeading(g, { code: '01', title: 'Çalışma saatleri ve ulaşım', x: M, y: startY }, rng);
    const cY = titleEnd + 28;
    const leftW = webSpanW(1, 5);

    g.text('saat_bas', { text: 'ÇALIŞMA SAATLERİ', x: M, y: cY, w: leftW, size: 11, lineHeight: 14, weight: 'bold', family: 'mono', color: GRAY.mid });
    let iy = cY + 24;
    for (let i = 0; i < 4; i++) {
      wfTextLines(g, `saat_sat_${i}`, { x: M, y: iy + 12, w: leftW - 10, count: 1, strokeWidth: 4.5 }, rng);
      iy += 36;
      wfLine(g, `saat_c_${i}`, { x1: M, y1: iy, x2: M + leftW, y2: iy, stroke: GRAY.line }, rng);
    }
    iy += 24;
    g.text('ulasim_bas', { text: 'ULAŞIM VE OTOPARK', x: M, y: iy, w: leftW, size: 11, lineHeight: 14, weight: 'bold', family: 'mono', color: GRAY.mid });
    iy = wfTextLines(g, 'ulasim_sat', { x: M, y: iy + 24, w: leftW - 10, count: 4, lineGap: 16, strokeWidth: 4 }, rng) + 24;
    wfRect(g, 'acil_112', { x: M, y: iy, w: leftW, h: 48, fill: GRAY.surfaceAlt, stroke: GRAY.dark, strokeWidth: 1.5 }, rng);
    g.text('acil_yazi', { text: 'Acil durumda 112 notu', x: M + 14, y: iy, w: leftW - 28, h: 48, size: 13, lineHeight: 17, weight: 'semibold', color: GRAY.ink, valign: 'middle' });

    wfImageBox(g, 'iletisim_kroki', {
      x: webColX(6),
      y: cY,
      w: webSpanW(6, 7),
      h: 340,
      label: 'ŞEMATİK KROKİ',
      sublabel: 'Lara Cad. · Ana Giriş · Arka Otopark',
    }, rng);
    wfTextLines(g, 'kat_ozet', { x: webColX(6), y: cY + 358, w: webSpanW(6, 7) - 40, count: 4, lineGap: 18, strokeWidth: 4 }, rng);

    nextY = Math.max(iy + 68, cY + 444) + 48;
    wfLine(g, 'bolum_alt', { x1: M, y1: nextY, x2: R, y2: nextY, stroke: GRAY.lineStrong }, rng);
  });
  y = nextY;

  // 04. Yazisma formu
  doc.section('04_yazisma_formu', (g) => {
    const startY = y + 52;
    const titleEnd = wfSectionHeading(g, { code: '02', title: 'Bize yazın', x: M, y: startY }, rng);
    const cY = titleEnd + 28;

    g.text('yanit_bas', { text: 'Yanıt süresi ve tıbbi not', x: M, y: cY + 6, w: webSpanW(1, 4), size: 16, lineHeight: 20, weight: 'bold', family: 'display', color: GRAY.ink });
    wfTextLines(g, 'yanit_sat', { x: M, y: cY + 36, w: webSpanW(1, 4) - 20, count: 5, lineGap: 16, strokeWidth: 4 }, rng);

    const c1X = webColX(5);
    const c1W = webSpanW(5, 4);
    const c2X = webColX(9);
    const c2W = webSpanW(9, 4);
    const fullW = webSpanW(5, 8);
    let fy = cY;
    wfInput(g, 'ad', { x: c1X, y: fy, w: c1W, h: 46, label: 'Ad Soyad' }, rng);
    wfInput(g, 'tel', { x: c2X, y: fy, w: c2W, h: 46, label: 'Telefon' }, rng);
    fy += 64;
    wfInput(g, 'konu', { x: c1X, y: fy, w: fullW, h: 46, label: 'Konu seçimi', kind: 'secim' }, rng);
    fy += 64;
    wfInput(g, 'mesaj', { x: c1X, y: fy, w: fullW, h: 96, label: 'Mesajınız' }, rng);
    fy += 112;
    wfInput(g, 'kvkk', { x: c1X, y: fy, w: fullW, h: 38, label: 'KVKK aydınlatma onayı', kind: 'onay' }, rng);
    fy += 54;
    wfButton(g, 'gonder', { x: c1X, y: fy, w: 184, h: 48, label: 'Mesajı Gönder', primary: true }, rng);

    nextY = fy + 96;
    wfLine(g, 'bolum_alt', { x1: M, y1: nextY, x2: R, y2: nextY, stroke: GRAY.lineStrong }, rng);
  });
  y = nextY;

  // 05. Sik sorulan 4 soru
  doc.section('05_sik_sorulanlar', (g) => {
    const startY = y + 52;
    const titleEnd = wfSectionHeading(g, { code: '03', title: 'Sık sorulan sorular', x: M, y: startY }, rng);
    let qy = titleEnd + 28;
    wfLine(g, 'soru_ust', { x1: M, y1: qy, x2: R, y2: qy, stroke: GRAY.dark, strokeWidth: 1.6 }, rng);
    const qs = [
      '01 · Kan tahlili için aç gelmek gerekir mi?',
      '02 · Randevuya geç kalırsam ne olur?',
      '03 · Kontrol muayenesi ücretsiz mi?',
      '04 · Otopark ve engelli erişimi nasıl sağlanır?',
    ];
    qs.forEach((q, i) => {
      g.text(`soru_${i}`, { text: q, x: webColX(1), y: qy + 14, w: webSpanW(1, 5), size: 15, lineHeight: 20, weight: 'semibold', color: GRAY.ink });
      wfTextLines(g, `yanit_${i}`, { x: webColX(6), y: qy + 16, w: webSpanW(6, 7) - 20, count: 2, lineGap: 14, strokeWidth: 4 }, rng);
      qy += 64;
      wfLine(g, `soru_c_${i}`, { x1: M, y1: qy, x2: R, y2: qy, stroke: i === qs.length - 1 ? GRAY.lineStrong : GRAY.line }, rng);
    });
    nextY = qy + 56;
  });
  y = nextY;

  y = addWfWebFooter(doc, y, rng, '06_alt_bilgi');
  doc.height = Math.round(y);
  return doc;
}

// ===========================================================================
// 4-6. MOBIL EKRAN WIREFRAME'LERI (390 x 844)
// ===========================================================================

function addWfMobileStatus(doc, rng) {
  doc.section('01_durum_cubugu', (g) => {
    g.text('saat', { text: '09:41', x: 24, y: 12, w: 60, size: 12, lineHeight: 15, weight: 'bold', family: 'mono', color: GRAY.ink });
    wfRect(g, 'durum_ikon', { x: 312, y: 14, w: 54, h: 12, fill: GRAY.surfaceAlt, stroke: GRAY.lineStrong, amp: 0.6 }, rng);
  });
}

function buildWfMobil1() {
  const rng = createRng(404);
  const W = SPACE.mobileWidth;
  const H = SPACE.mobileHeight;
  const M = SPACE.mobileMargin;
  const CW = SPACE.mobileContent;
  const doc = new DocBuilder(W, H, { background: GRAY.bg });

  addWfMobileStatus(doc, rng);

  doc.section('02_ust_bar', (g) => {
    wfRect(g, 'buton_hamburger', { x: M, y: 47, w: 44, h: 44, fill: GRAY.surface, stroke: GRAY.dark, amp: 0.8 }, rng);
    g.text('hamburger_cizgi', { text: '===', x: M, y: 47, w: 44, h: 44, size: 13, lineHeight: 15, weight: 'bold', family: 'mono', color: GRAY.ink, align: 'center', valign: 'middle' });
    g.text('selamlama', { text: 'Merhaba Ayşe', x: M + 56, y: 48, w: 220, size: 18, lineHeight: 22, weight: 'bold', family: 'display', color: GRAY.ink });
    g.text('tarih', { text: '30 Aralık Çarşamba', x: M + 56, y: 72, w: 220, size: 11.5, lineHeight: 15, family: 'mono', color: GRAY.mid });
    wfRect(g, 'buton_bildirim', { x: W - M - 44, y: 47, w: 44, h: 44, fill: GRAY.surface, stroke: GRAY.dark, amp: 0.8 }, rng);
    wfLine(g, 'alt', { x1: M, y1: 98, x2: W - M, y2: 98, stroke: GRAY.lineStrong }, rng);
  });

  doc.section('03_randevu_fisi', (g) => {
    wfRect(g, 'fis', { x: M, y: 108, w: CW, h: 330, fill: GRAY.surface, stroke: GRAY.dark, strokeWidth: 1.6 }, rng);
    g.text('fis_ust', { text: 'SIRADAKİ RANDEVU', x: M + 16, y: 122, w: 180, size: 11, lineHeight: 14, weight: 'bold', family: 'mono', color: GRAY.mid });
    g.text('sira', { text: 'SIRA: 14', x: W - M - 96, y: 122, w: 80, size: 11, lineHeight: 14, weight: 'bold', family: 'mono', color: GRAY.ink, align: 'right' });
    g.text('tarih_saat', { text: '30 ARALIK · 13:30', x: M + 16, y: 144, w: CW - 32, size: 22, lineHeight: 26, weight: 'bold', family: 'display', color: GRAY.ink });
    g.text('bolum', { text: 'Kardiyoloji · K2 · Oda 204', x: M + 16, y: 178, w: CW - 32, size: 13.5, lineHeight: 18, weight: 'semibold', color: GRAY.ink });
    wfTextLines(g, 'not_cizgi', { x: M + 16, y: 214, w: CW - 32, count: 2, lineGap: 16, strokeWidth: 4 }, rng);
    wfLine(g, 'koparma', { x1: M + 10, y1: 270, x2: W - M - 10, y2: 270, stroke: GRAY.lineDark, dash: [5, 4] }, rng);
    wfImageBox(g, 'mini_plan', { x: M + 14, y: 284, w: 165, h: 132, label: 'K2 PLAN' }, rng);
    g.text('mesafe', { text: 'Asansörden 35 m', x: 211, y: 294, w: 142, size: 15, lineHeight: 19, weight: 'bold', family: 'display', color: GRAY.ink });
    wfTextLines(g, 'tarif_cizgi', { x: 211, y: 324, w: 136, count: 2, lineGap: 14, strokeWidth: 3.5 }, rng);
    g.text('detay_link', { text: 'Detayı aç →', x: 211, y: 396, w: 142, size: 12.5, lineHeight: 16, weight: 'bold', color: GRAY.ink });
  });

  doc.section('04_hizli_islemler', (g) => {
    g.text('baslik', { text: 'İŞLEMLER', x: M, y: 450, w: CW, size: 11.5, lineHeight: 15, weight: 'bold', family: 'mono', color: GRAY.mid });
    const rows = ['Randevu al', 'Sonuçlarım', 'Reçetelerim', 'Binada yol bulma'];
    wfLine(g, 'ust', { x1: M, y1: 472, x2: W - M, y2: 472, stroke: GRAY.lineStrong }, rng);
    rows.forEach((lbl, i) => {
      const ry = 472 + i * 44;
      g.text(`islem_${i}`, { text: lbl, x: M + 12, y: ry, w: 260, h: 44, size: 14, lineHeight: 18, weight: 'semibold', color: GRAY.ink, valign: 'middle' });
      g.text(`ok_${i}`, { text: '>', x: W - M - 24, y: ry, w: 20, h: 44, size: 13, lineHeight: 16, family: 'mono', color: GRAY.mid, align: 'right', valign: 'middle' });
      wfLine(g, `c_${i}`, { x1: M, y1: ry + 44, x2: W - M, y2: ry + 44, stroke: GRAY.line }, rng);
    });
  });

  doc.section('05_son_sonuc', (g) => {
    g.text('baslik', { text: 'SON SONUÇ', x: M, y: 662, w: CW, size: 11.5, lineHeight: 15, weight: 'bold', family: 'mono', color: GRAY.mid });
    wfRect(g, 'sonuc_kutu', { x: M, y: 684, w: CW, h: 60, fill: GRAY.surface, stroke: GRAY.lineDark }, rng);
    g.text('sonuc_ad', { text: 'Biyokimya Paneli', x: M + 14, y: 694, w: 220, size: 14, lineHeight: 18, weight: 'semibold', color: GRAY.ink });
    wfTextLines(g, 'sonuc_tarih', { x: M + 14, y: 720, w: 180, count: 1, strokeWidth: 3.5 }, rng);
    g.text('ac_link', { text: 'Aç →', x: W - M - 66, y: 684, w: 52, h: 60, size: 13, lineHeight: 16, weight: 'semibold', color: GRAY.ink, align: 'right', valign: 'middle' });
  });

  doc.section('06_alt_menu', (g) => {
    g.rect('zemin', { x: 0, y: 764, w: W, h: 80, fill: GRAY.surface });
    wfLine(g, 'ust', { x1: 0, y1: 764, x2: W, y2: 764, stroke: GRAY.lineDark }, rng);
    ['Ana sayfa', 'Randevular', 'Sonuçlar', 'Profil'].forEach((t, i) => {
      g.text(`sekme_${i}`, { text: t, x: i * (W / 4), y: 794, w: W / 4, size: 11.5, lineHeight: 15, weight: i === 0 ? 'bold' : 'regular', color: GRAY.ink, align: 'center' });
    });
  });

  return doc;
}

function buildWfMobil2() {
  const rng = createRng(505);
  const W = SPACE.mobileWidth;
  const H = SPACE.mobileHeight;
  const M = SPACE.mobileMargin;
  const CW = SPACE.mobileContent;
  const doc = new DocBuilder(W, H, { background: GRAY.bg });

  addWfMobileStatus(doc, rng);

  doc.section('02_menu_ust_bar', (g) => {
    wfRect(g, 'logo', { x: M, y: 50, w: 36, h: 36, fill: GRAY.dark, stroke: GRAY.dark, amp: 0.8 }, rng);
    g.text('marka', { text: 'Akıllı Klinik', x: M + 46, y: 50, w: 180, h: 36, size: 18, lineHeight: 22, weight: 'bold', family: 'display', color: GRAY.ink, valign: 'middle' });
    wfRect(g, 'buton_kapat', { x: W - M - 44, y: 46, w: 44, h: 44, fill: GRAY.surface, stroke: GRAY.dark, amp: 0.8 }, rng);
    g.text('kapat_x', { text: 'X', x: W - M - 44, y: 46, w: 44, h: 44, size: 15, lineHeight: 18, weight: 'bold', family: 'mono', color: GRAY.ink, align: 'center', valign: 'middle' });
    wfLine(g, 'alt', { x1: M, y1: 98, x2: W - M, y2: 98, stroke: GRAY.lineStrong }, rng);
  });

  doc.section('03_ana_menu', (g) => {
    g.text('baslik', { text: 'MENÜ', x: M, y: 108, w: CW, size: 11.5, lineHeight: 15, weight: 'bold', family: 'mono', color: GRAY.mid });
    const navs = ['Ana Sayfa', 'Hekimler', 'Binada Yol Bulma', 'Sonuç Sorgula', 'İletişim ve Ulaşım'];
    wfLine(g, 'ust', { x1: M, y1: 128, x2: W - M, y2: 128, stroke: GRAY.lineStrong }, rng);
    navs.forEach((lbl, i) => {
      const ry = 128 + i * 48;
      g.text(`nav_${i}`, { text: lbl, x: M + 8, y: ry, w: 260, h: 48, size: 15, lineHeight: 19, weight: i === 0 ? 'bold' : 'semibold', color: GRAY.ink, valign: 'middle' });
      g.text(`nav_ok_${i}`, { text: '>', x: W - M - 24, y: ry, w: 20, h: 48, size: 13, lineHeight: 16, family: 'mono', color: GRAY.mid, align: 'right', valign: 'middle' });
      wfLine(g, `nav_c_${i}`, { x1: M, y1: ry + 48, x2: W - M, y2: ry + 48, stroke: GRAY.line }, rng);
    });
  });

  doc.section('04_bolumler_katlar', (g) => {
    g.text('baslik', { text: 'BÖLÜMLER · KAT KODLARI', x: M, y: 382, w: CW, size: 11.5, lineHeight: 15, weight: 'bold', family: 'mono', color: GRAY.mid });
    const floors = [
      { code: 'Z', label: 'Zemin Kat' },
      { code: 'K1', label: '1. Kat' },
      { code: 'K2', label: '2. Kat · Kardiyoloji' },
      { code: 'K3', label: '3. Kat' },
    ];
    wfLine(g, 'ust', { x1: M, y1: 404, x2: W - M, y2: 404, stroke: GRAY.lineStrong }, rng);
    floors.forEach((fl, i) => {
      const ry = 404 + i * 52;
      wfRect(g, `kat_rozet_${i}`, { x: M + 8, y: ry + 14, w: 30, h: 24, fill: GRAY.surfaceAlt, stroke: GRAY.dark, amp: 0.7 }, rng);
      g.text(`kat_kod_${i}`, { text: fl.code, x: M + 8, y: ry + 14, w: 30, h: 24, size: 11, lineHeight: 14, weight: 'bold', family: 'mono', color: GRAY.ink, align: 'center', valign: 'middle' });
      g.text(`kat_ad_${i}`, { text: fl.label, x: M + 48, y: ry + 8, w: 260, size: 14, lineHeight: 18, weight: 'semibold', color: GRAY.ink });
      wfTextLines(g, `kat_bol_${i}`, { x: M + 48, y: ry + 32, w: 220, count: 1, strokeWidth: 3.5 }, rng);
      wfLine(g, `kat_c_${i}`, { x1: M, y1: ry + 52, x2: W - M, y2: ry + 52, stroke: GRAY.line }, rng);
    });
  });

  doc.section('05_alt_eylemler', (g) => {
    wfTextLines(g, 'saatler', { x: M + 40, y: 648, w: CW - 80, count: 1, strokeWidth: 3.5 }, rng);
    wfButton(g, 'menu_tel', { x: M, y: 672, w: CW, h: 48, label: '0 (242) 555 01 48', primary: false }, rng);
    wfButton(g, 'menu_randevu', { x: M, y: 730, w: CW, h: 48, label: 'Randevu Al', primary: true }, rng);
    g.text('acil_112', { text: 'Acil durumda 112 notu', x: M, y: 794, w: CW, size: 11.5, lineHeight: 15, color: GRAY.mid, align: 'center' });
  });

  return doc;
}

function buildWfMobil3() {
  const rng = createRng(606);
  const W = SPACE.mobileWidth;
  const H = SPACE.mobileHeight;
  const M = SPACE.mobileMargin;
  const CW = SPACE.mobileContent;
  const doc = new DocBuilder(W, H, { background: GRAY.bg });

  addWfMobileStatus(doc, rng);

  doc.section('02_ust_bar', (g) => {
    wfRect(g, 'buton_geri', { x: M, y: 46, w: 44, h: 44, fill: GRAY.surface, stroke: GRAY.dark, amp: 0.8 }, rng);
    g.text('geri_ok', { text: '<', x: M, y: 46, w: 44, h: 44, size: 16, lineHeight: 18, weight: 'bold', family: 'mono', color: GRAY.ink, align: 'center', valign: 'middle' });
    g.text('baslik', { text: 'Randevu Detayı', x: M + 56, y: 46, w: 200, h: 44, size: 18, lineHeight: 22, weight: 'bold', family: 'display', color: GRAY.ink, valign: 'middle' });
    g.text('sira', { text: 'SIRA: 14', x: W - M - 86, y: 46, w: 86, h: 44, size: 11.5, lineHeight: 15, weight: 'bold', family: 'mono', color: GRAY.ink, align: 'right', valign: 'middle' });
    wfLine(g, 'alt', { x1: M, y1: 96, x2: W - M, y2: 96, stroke: GRAY.lineStrong }, rng);
  });

  doc.section('03_randevu_ozet', (g) => {
    wfRect(g, 'ozet_kutu', { x: M, y: 108, w: CW, h: 152, fill: GRAY.surface, stroke: GRAY.dark, strokeWidth: 1.5 }, rng);
    g.text('tarih', { text: '30 Aralık Çarşamba · 13:30', x: M + 16, y: 122, w: CW - 32, size: 17, lineHeight: 21, weight: 'bold', family: 'display', color: GRAY.ink });
    g.text('bolum', { text: 'Kardiyoloji · Uzm. Dr. M. Özkan', x: M + 16, y: 150, w: CW - 32, size: 13.5, lineHeight: 18, weight: 'semibold', color: GRAY.ink });
    wfLine(g, 'ic', { x1: M + 16, y1: 180, x2: W - M - 16, y2: 180, stroke: GRAY.line }, rng);
    g.text('oda', { text: 'K2 · 2. Kat · Oda 204', x: M + 16, y: 192, w: CW - 32, size: 14, lineHeight: 18, weight: 'bold', family: 'mono', color: GRAY.ink });
    wfTextLines(g, 'ozet_alt', { x: M + 16, y: 222, w: CW - 32, count: 2, lineGap: 14, strokeWidth: 3.5 }, rng);
  });

  doc.section('04_kat_plani', (g) => {
    g.text('baslik', { text: '2. KAT YOL TARİFİ · ASANSÖR → 204', x: M, y: 274, w: CW, size: 11.5, lineHeight: 15, weight: 'bold', family: 'mono', color: GRAY.mid });
    wfImageBox(g, 'kat_2_mobil', { x: M, y: 296, w: CW, h: 190, label: '3D KAT 2 ROTA (MOBİL)' }, rng);
    wfTextLines(g, 'tarif_not', { x: M, y: 498, w: CW - 16, count: 2, lineGap: 14, strokeWidth: 3.5 }, rng);
  });

  doc.section('05_hazirlik_listesi', (g) => {
    g.text('baslik', { text: 'MUAYENEYE HAZIRLIK', x: M, y: 542, w: CW, size: 11.5, lineHeight: 15, weight: 'bold', family: 'mono', color: GRAY.mid });
    wfLine(g, 'ust', { x1: M, y1: 562, x2: W - M, y2: 562, stroke: GRAY.lineStrong }, rng);
    for (let i = 0; i < 3; i++) {
      const ry = 562 + i * 44;
      g.text(`haz_n_${i}`, { text: `0${i + 1}`, x: M, y: ry, w: 28, h: 44, size: 12, lineHeight: 16, weight: 'bold', family: 'mono', color: GRAY.mid, valign: 'middle' });
      wfTextLines(g, `haz_s_${i}`, { x: M + 34, y: ry + 18, w: CW - 40, count: 1, strokeWidth: 4 }, rng);
      wfLine(g, `haz_c_${i}`, { x1: M, y1: ry + 44, x2: W - M, y2: ry + 44, stroke: GRAY.line }, rng);
    }
  });

  doc.section('06_eylem_dugmeleri', (g) => {
    wfButton(g, 'yol_baslat', { x: M, y: 708, w: CW, h: 48, label: 'Yol tarifini başlat', primary: true }, rng);
    wfButton(g, 'ertele', { x: M, y: 766, w: CW, h: 48, label: 'Randevuyu ertele', primary: false }, rng);
  });

  return doc;
}

function buildWireframeDocs() {
  return {
    anasayfa: buildWfAnasayfa(),
    kardiyoloji: buildWfKardiyoloji(),
    iletisim: buildWfIletisim(),
    mobil1: buildWfMobil1(),
    mobil2: buildWfMobil2(),
    mobil3: buildWfMobil3(),
  };
}

// ===========================================================================
// TEK GORSELDE ALTISI + 10 NUMARALI GEREKCE NOTU (buildWireframePanoDoc)
// ===========================================================================

function resolveCanvas(docOrCanvas) {
  if (!docOrCanvas) return null;
  if (typeof docOrCanvas.build === 'function') {
    return docOrCanvas.build().composite;
  }
  return docOrCanvas;
}

function buildWireframePanoDoc(docs = null) {
  const sourceDocs = docs || buildWireframeDocs();
  const cAna = resolveCanvas(sourceDocs.anasayfa);
  const cKard = resolveCanvas(sourceDocs.kardiyoloji);
  const cIlet = resolveCanvas(sourceDocs.iletisim);
  const cM1 = resolveCanvas(sourceDocs.mobil1);
  const cM2 = resolveCanvas(sourceDocs.mobil2);
  const cM3 = resolveCanvas(sourceDocs.mobil3);

  const W = 2200;
  const webTargetW = 460;
  const mobTargetW = 188;

  const topY = 148;
  const scaleAna = cAna ? webTargetW / cAna.width : webTargetW / 1440;
  const scaleKard = cKard ? webTargetW / cKard.width : webTargetW / 1440;
  const scaleIlet = cIlet ? webTargetW / cIlet.width : webTargetW / 1440;
  const scaleMob = cM1 ? mobTargetW / cM1.width : mobTargetW / 390;

  const hAna = cAna ? Math.round(cAna.height * scaleAna) : 1400;
  const hKard = cKard ? Math.round(cKard.height * scaleKard) : 1120;
  const hIlet = cIlet ? Math.round(cIlet.height * scaleIlet) : 850;
  const hMob = cM1 ? Math.round(cM1.height * scaleMob) : 407;

  const pos = {
    anasayfa: { x: 56, y: topY, w: webTargetW, h: hAna, scale: scaleAna },
    kardiyoloji: { x: 548, y: topY, w: webTargetW, h: hKard, scale: scaleKard },
    iletisim: { x: 1040, y: topY, w: webTargetW, h: hIlet, scale: scaleIlet },
    mobil1: { x: 1532, y: topY, w: mobTargetW, h: hMob, scale: scaleMob },
    mobil2: { x: 1744, y: topY, w: mobTargetW, h: hMob, scale: scaleMob },
    mobil3: { x: 1956, y: topY, w: mobTargetW, h: hMob, scale: scaleMob },
  };

  const notesY = topY + hMob + 44; // ~599
  const H = Math.max(1620, topY + hAna + 72);

  const doc = new DocBuilder(W, H, { background: GRAY.bg });
  const rng = createRng(909);

  // 10 numarali gerekce notu (8-12 araligi; tez 3.2.3: notlar dogrudan wireframe ustunde)
  const callouts = [
    {
      num: '1',
      target: 'anasayfa',
      rx: 0.68,
      ry: 0.008,
      title: 'Tek satır üst bar',
      body: 'Beş menü öğesi, telefon ve tek dolu düğme; randevu her sayfada aynı yerde.',
    },
    {
      num: '2',
      target: 'anasayfa',
      rx: 0.75,
      ry: 0.037,
      title: 'Slogan yerine 3D bina kesiti ve kat rayı',
      body: 'İlk ekranda 4 katlı bina ve oda eşleştirmesi doğrudan okunur; görsel bilgi taşır.',
    },
    {
      num: '3',
      target: 'anasayfa',
      rx: 0.42,
      ry: 0.215,
      title: 'Kat süzmeli bugün açık bölümler tablosu',
      body: '9 bölümün kat, oda, hekim ve ilk boş saati kart yerine tek çizgili tabloda taranır.',
    },
    {
      num: '4',
      target: 'anasayfa',
      rx: 0.84,
      ry: 0.345,
      title: 'Asansörden odaya 3D kat planı rotası',
      body: 'İncelenen üç rakip sitede eksik olan bina içi yönlendirme somut adımlarla gösterilir.',
    },
    {
      num: '5',
      target: 'anasayfa',
      rx: 0.51,
      ry: 0.462,
      title: 'Klinik belge dilinde örnek tahlil kâğıdı',
      body: 'Referans dışı değerler süs renk yerine sade çerçeveyle işaretlenir; okunabilirlik korunur.',
    },
    {
      num: '6',
      target: 'kardiyoloji',
      rx: 0.53,
      ry: 0.098,
      title: 'İç sayfada önce konum, sonra tanı koymayan bilgi',
      body: 'Kardiyoloji · K2 · Oda 204 başlığı ilk satırdadır; belirtiler tanı koymadan listelenir.',
    },
    {
      num: '7',
      target: 'kardiyoloji',
      rx: 0.62,
      ry: 0.855,
      title: 'Sayfa içi doğrudan bölüm randevu formu',
      body: 'Hasta işlem ve hazırlık bilgisini okuduktan sonra bölüm seçmeden aynı sayfada randevu alır.',
    },
    {
      num: '8',
      target: 'iletisim',
      rx: 0.87,
      ry: 0.232,
      title: 'Şematik kroki ve ayrık 112 acil uyarısı',
      body: 'Lara Cad., ana giriş ve arka otopark ilişkisi krokide; acil servis olmadığı 112 notunda verilir.',
    },
    {
      num: '9',
      target: 'mobil1',
      rx: 0.88,
      ry: 0.303,
      title: 'Mobilde ilk bakışta koparma çizgili randevu fişi',
      body: 'Tarih, saat, sıra no, Oda 204 ve mini K2 planı ana ekranda kaydırmadan görülür.',
    },
    {
      num: '10',
      target: 'mobil2',
      rx: 0.87,
      ry: 0.690,
      title: 'En az 44 px dokunma alanı ve tek kolon akış',
      body: 'Menü satırları 48–52 px, birincil/ikincil eylem düğmeleri tam genişlikte 48 px tutulur.',
    },
  ];

  // =========================================================================
  // 01. GEREKCE ISARETLERI (ilk eklendigi icin en ustte cizilir!)
  // =========================================================================
  doc.section('01_gerekce_isaretleri', (g) => {
    callouts.forEach((c) => {
      const box = pos[c.target];
      const px = Math.round(box.x + box.w * c.rx);
      const py = Math.round(box.y + box.h * c.ry);
      const r = 14;
      g.group(`pin_${c.num}`, (pg) => {
        pg.circle('dis_halka', { cx: px, cy: py, r: r + 3, fill: GRAY.white, stroke: GRAY.dark, strokeWidth: 1.5 });
        pg.circle('ic_daire', { cx: px, cy: py, r, fill: GRAY.dark });
        pg.text('numara', {
          text: c.num,
          x: px - r,
          y: py - r,
          w: r * 2,
          h: r * 2,
          size: 12,
          lineHeight: 14,
          weight: 'bold',
          family: 'mono',
          color: GRAY.white,
          align: 'center',
          valign: 'middle',
        });
      }, { opened: false });
    });
  }, { layerColor: 'gray' });

  // =========================================================================
  // 02. UST BASLIK SERIDI
  // =========================================================================
  doc.section('02_ust_baslik', (g) => {
    g.text('baslik', {
      text: 'AKILLI KLİNİK · WIREFRAME PANOSU VE GEREKÇE NOTLARI',
      x: 56,
      y: 28,
      w: 1120,
      size: 26,
      lineHeight: 30,
      weight: 'bold',
      family: 'display',
      tracking: -6,
      color: GRAY.ink,
    });
    g.text('alt_baslik', {
      text: '3 web sayfası (1440 px) + 3 mobil ekran (390×844) · yalnız gri tonlar · 10 numaralı gerekçe notu',
      x: 56,
      y: 62,
      w: 1120,
      size: 13.5,
      lineHeight: 18,
      color: GRAY.mid,
    });
    g.text('meta', {
      text: 'SÜREÇ BELGESİ 04 · GRİ YAPI AŞAMASI',
      x: W - 56 - 460,
      y: 34,
      w: 460,
      h: 32,
      size: 12,
      lineHeight: 16,
      weight: 'bold',
      family: 'mono',
      tracking: 25,
      color: GRAY.mid,
      align: 'right',
      valign: 'middle',
    });
    wfLine(g, 'alt_cizgi', { x1: 56, y1: 96, x2: W - 56, y2: 96, stroke: GRAY.dark, strokeWidth: 1.6 }, rng);
  });

  // =========================================================================
  // 03. ALTI WIREFRAME EKRANI
  // =========================================================================
  doc.section('03_wireframe_ekranlari', (g) => {
    const items = [
      { key: 'anasayfa', label: '01 · WEB ANA SAYFA (1440 PX)', canvas: cAna },
      { key: 'kardiyoloji', label: '02 · WEB KARDİYOLOJİ (1440 PX)', canvas: cKard },
      { key: 'iletisim', label: '03 · WEB İLETİŞİM (1440 PX)', canvas: cIlet },
      { key: 'mobil1', label: '04 · MOBİL ANA', canvas: cM1 },
      { key: 'mobil2', label: '05 · MOBİL MENÜ', canvas: cM2 },
      { key: 'mobil3', label: '06 · MOBİL RANDEVU', canvas: cM3 },
    ];

    items.forEach((it) => {
      const box = pos[it.key];
      g.group(`ekran_${it.key}`, (eg) => {
        eg.text('etiket', {
          text: it.label,
          x: box.x,
          y: box.y - 26,
          w: box.w,
          size: 11,
          lineHeight: 15,
          weight: 'bold',
          family: 'mono',
          tracking: 20,
          color: GRAY.ink,
        });
        if (it.canvas) {
          eg.imageCanvas('onizleme', {
            x: box.x,
            y: box.y,
            w: box.w,
            h: box.h,
            source: it.canvas,
          });
        }
        wfRect(eg, 'dis_cerceve', {
          x: box.x,
          y: box.y,
          w: box.w,
          h: box.h,
          fill: null,
          stroke: GRAY.dark,
          strokeWidth: 1.4,
          amp: 1.0,
        }, rng);
      }, { opened: false });
    });
  });

  // =========================================================================
  // 04. GEREKCE NOTLARI LISTESI (Sag alt, x: 1532..2144) + KAPSAM OZETI
  // =========================================================================
  doc.section('04_gerekce_notlari_listesi', (g) => {
    const nx = 1532;
    const nw = 612;

    let estNy = notesY + 62;
    callouts.forEach((c) => {
      const tm = g.measureText({ text: c.title, w: nw - 74, size: 14.5, lineHeight: 19, weight: 'semibold' });
      const bm = g.measureText({ text: c.body, w: nw - 74, size: 13.5, lineHeight: 19 });
      estNy += 2 + tm.height + 4 + bm.height + 16;
    });
    const actualNotesH = Math.round(estNy - notesY + 12);

    wfRect(g, 'notlar_zemin', {
      x: nx,
      y: notesY,
      w: nw,
      h: actualNotesH,
      fill: GRAY.surface,
      stroke: GRAY.dark,
      strokeWidth: 1.5,
      amp: 1.1,
    }, rng);

    g.text('notlar_baslik', {
      text: 'NUMARALI GEREKÇE NOTLARI (1–10)',
      x: nx + 20,
      y: notesY + 18,
      w: nw - 40,
      size: 13.5,
      lineHeight: 18,
      weight: 'bold',
      family: 'mono',
      tracking: 25,
      color: GRAY.ink,
    });
    wfLine(g, 'notlar_ust_cizgi', { x1: nx + 20, y1: notesY + 48, x2: nx + nw - 20, y2: notesY + 48, stroke: GRAY.dark, strokeWidth: 1.4 }, rng);

    let ny = notesY + 62;
    callouts.forEach((c, idx) => {
      g.group(`gerekce_${c.num}`, (ng) => {
        ng.circle('daire', { cx: nx + 33, cy: ny + 14, r: 12, fill: GRAY.dark });
        ng.text('no', {
          text: c.num,
          x: nx + 21,
          y: ny + 2,
          w: 24,
          h: 24,
          size: 11,
          lineHeight: 14,
          weight: 'bold',
          family: 'mono',
          color: GRAY.white,
          align: 'center',
          valign: 'middle',
        });
        const t = ng.text('baslik', {
          text: c.title,
          x: nx + 54,
          y: ny + 2,
          w: nw - 74,
          size: 14.5,
          lineHeight: 19,
          weight: 'semibold',
          color: GRAY.ink,
        });
        const b = ng.text('metin', {
          text: c.body,
          x: nx + 54,
          y: t.bottom + 4,
          w: nw - 74,
          size: 13.5,
          lineHeight: 19,
          color: GRAY.mid,
        });
        ny = b.bottom + 16;
        if (idx < callouts.length - 1) {
          wfLine(ng, 'ayirici', { x1: nx + 20, y1: ny - 6, x2: nx + nw - 20, y2: ny - 6, stroke: GRAY.line, strokeWidth: 1 }, rng);
        }
      }, { opened: false });
    });

    // Sol-orta alt boslukta (Iletisim altinda) kisa wireframe yontem ve olcu ozeti
    const sumX = 1040;
    const sumY = pos.iletisim.y + pos.iletisim.h + 44;
    const sumW = 460;
    const specs = [
      { k: 'RENK VE GÖRSEL', v: 'Yalnız gri tonlar; 3D ve kroki yerine çapraz çizgili kutular.' },
      { k: 'METİN HİYERARŞİSİ', v: 'Başlıklar, menüler ve düğmeler okunur; gövde metni çizgilerle gösterilir.' },
      { k: 'WEB IZGARASI', v: '1440 px · 12 kolon · 80 px kenar · 24 px oluk.' },
      { k: 'MOBİL ÖLÇÜSÜ', v: '390×844 px · 4 kolon · dokunma alanı ≥ 44 px.' },
      { k: 'TEZ KARŞILIĞI', v: 'Canbazoğlu (2013) 3.2.2–3.2.3: renk öncesi yapı ve üstünde eleştiri notları.' },
    ];
    let estSy = sumY + 60;
    specs.forEach((sp) => {
      const vm = g.measureText({ text: sp.v, w: sumW - 40, size: 13.5, lineHeight: 19 });
      estSy += 18 + vm.height + 16;
    });
    const actualSumH = Math.round(estSy - sumY + 10);

    g.group('wireframe_ozet_kutusu', (sg) => {
      wfRect(sg, 'kutu', { x: sumX, y: sumY, w: sumW, h: actualSumH, fill: GRAY.surface, stroke: GRAY.lineDark, strokeWidth: 1.4, amp: 1.1 }, rng);
      sg.text('baslik', {
        text: 'WIREFRAME YAPI ÖZETİ',
        x: sumX + 20,
        y: sumY + 18,
        w: sumW - 40,
        size: 13,
        lineHeight: 17,
        weight: 'bold',
        family: 'mono',
        tracking: 25,
        color: GRAY.ink,
      });
      wfLine(sg, 'ust', { x1: sumX + 20, y1: sumY + 46, x2: sumX + sumW - 20, y2: sumY + 46, stroke: GRAY.dark }, rng);

      let sy = sumY + 60;
      specs.forEach((sp, i) => {
        sg.text(`k_${i}`, { text: sp.k, x: sumX + 20, y: sy, w: sumW - 40, size: 11.5, lineHeight: 15, weight: 'bold', family: 'mono', color: GRAY.mid });
        const v = sg.text(`v_${i}`, { text: sp.v, x: sumX + 20, y: sy + 18, w: sumW - 40, size: 13.5, lineHeight: 19, color: GRAY.ink });
        sy = v.bottom + 16;
      });
    });

    doc.height = Math.max(H, notesY + actualNotesH + 56, sumY + actualSumH + 56);
  });

  return doc;
}

module.exports = {
  buildWireframeDocs,
  buildWireframePanoDoc,
};
