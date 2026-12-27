'use strict';

const { COLORS, FLOORS, CLINIC, RADIUS } = require('./lib/tokens');
const { DocBuilder } = require('./lib/doc');
const { katRozeti, logo } = require('./lib/bilesenler');
const { traceRoundRect } = require('./lib/icons');

// Sabit tohumlu kagit dokusu icin PRNG
function createRng(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function drawPanelTag(g, slug, { num, title, right = null, x, y, w }) {
  g.text(`etiket_${slug}`, {
    text: `${num} / ${title}`,
    x,
    y,
    w: right ? w - 180 : w,
    size: 11,
    lineHeight: 14,
    weight: 'bold',
    family: 'mono',
    tracking: 35,
    color: COLORS.inkSecondary,
  });
  if (right) {
    g.text(`sag_${slug}`, {
      text: right,
      x: x + w - 180,
      y,
      w: 180,
      size: 10.5,
      lineHeight: 14,
      family: 'mono',
      color: COLORS.inkSecondary,
      align: 'right',
    });
  }
}

function drawImageContain(g, name, source, { x, y, w, h, fallbackKind = 'kesit', fallbackLabel = '' }) {
  const hasImg = Boolean(source && source.width > 0 && source.height > 0);
  if (hasImg) {
    g.custom(name, { x, y, w, h, pad: 1 }, (ctx) => {
      ctx.save();
      traceRoundRect(ctx, x, y, w, h, RADIUS.paper);
      ctx.clip();
      ctx.fillStyle = COLORS.paper;
      ctx.fillRect(x, y, w, h);
      const scale = Math.min(w / source.width, h / source.height);
      const dw = source.width * scale;
      const dh = source.height * scale;
      const dx = x + (w - dw) / 2;
      const dy = y + (h - dh) / 2;
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(source, dx, dy, dw, dh);
      ctx.restore();
    });
    return;
  }

  // Gorsel verilmezse sematik mimari cizim
  g.custom(name, { x, y, w, h, pad: 1 }, (ctx) => {
    traceRoundRect(ctx, x, y, w, h, RADIUS.paper);
    ctx.fillStyle = COLORS.placeholder;
    ctx.fill();
    ctx.strokeStyle = 'rgba(18, 55, 42, 0.16)';
    ctx.lineWidth = 1;

    if (fallbackKind === 'kesit') {
      const codes = ['K3', 'K2', 'K1', 'Z'];
      const cx = x + w * 0.48;
      const rx = w * 0.30;
      const ry = h * 0.085;
      const step = h * 0.19;
      const topY = y + h * 0.21;
      codes.forEach((code, idx) => {
        const cy = topY + idx * step;
        ctx.beginPath();
        ctx.moveTo(cx, cy - ry);
        ctx.lineTo(cx + rx, cy);
        ctx.lineTo(cx, cy + ry);
        ctx.lineTo(cx - rx, cy);
        ctx.closePath();
        ctx.fillStyle = COLORS.paper;
        ctx.fill();
        ctx.stroke();

        ctx.beginPath();
        ctx.moveTo(cx, cy + ry);
        ctx.lineTo(cx + rx, cy);
        ctx.strokeStyle = FLOORS[code].color;
        ctx.lineWidth = 3;
        ctx.stroke();
        ctx.strokeStyle = 'rgba(18, 55, 42, 0.16)';
        ctx.lineWidth = 1;
      });
    } else if (fallbackKind === 'plan') {
      const pad = 24;
      const px = x + pad;
      const py = y + pad;
      const pw = w - pad * 2;
      const ph = h - pad * 2;
      ctx.strokeRect(px, py, pw, ph);
      ctx.beginPath();
      ctx.moveTo(px + pw * 0.28, py);
      ctx.lineTo(px + pw * 0.28, py + ph);
      ctx.moveTo(px, py + ph * 0.46);
      ctx.lineTo(px + pw, py + ph * 0.46);
      ctx.moveTo(px + pw * 0.62, py + ph * 0.46);
      ctx.lineTo(px + pw * 0.62, py + ph);
      ctx.stroke();
      ctx.fillStyle = 'rgba(44, 93, 138, 0.14)';
      ctx.fillRect(px + pw * 0.62, py + ph * 0.46, pw * 0.38, ph * 0.54);
      ctx.beginPath();
      ctx.setLineDash([5, 4]);
      ctx.strokeStyle = COLORS.ink;
      ctx.lineWidth = 2;
      ctx.moveTo(px + pw * 0.14, py + ph * 0.24);
      ctx.lineTo(px + pw * 0.14, py + ph * 0.46);
      ctx.lineTo(px + pw * 0.76, py + ph * 0.46);
      ctx.lineTo(px + pw * 0.76, py + ph * 0.70);
      ctx.stroke();
      ctx.setLineDash([]);
    } else {
      ctx.beginPath();
      ctx.moveTo(x + 1, y + 1);
      ctx.lineTo(x + w - 1, y + h - 1);
      ctx.moveTo(x + w - 1, y + 1);
      ctx.lineTo(x + 1, y + h - 1);
      ctx.stroke();
    }
  });

  if (fallbackLabel) {
    g.text(`${name}_not`, {
      text: fallbackLabel,
      x: x + 12,
      y: y + h - 26,
      w: w - 24,
      size: 11,
      lineHeight: 15,
      family: 'mono',
      color: COLORS.inkSecondary,
      align: 'center',
    });
  }
}

// ---------------------------------------------------------------------------
// Surec Belgesi 02: Moodboard (1920 x 1200, asimetrik pano duzeni)
// ---------------------------------------------------------------------------

function buildMoodboardDoc({ binaKesit = null, katPlan = null, acibadem = null } = {}) {
  const W = 1920;
  const H = 1200;
  const doc = new DocBuilder(W, H, { background: COLORS.bg });

  // =========================================================================
  // 01. UST BASLIK SERIDI (y: 0..92)
  // =========================================================================
  doc.section('01_ust_baslik', (g) => {
    g.akilli('logo_isareti', logo({ size: 32, ters: false }), { x: 48, y: 30 });
    g.text('baslik', {
      text: 'AKILLI KLİNİK · MOODBOARD',
      x: 92,
      y: 26,
      w: 560,
      size: 24,
      lineHeight: 28,
      weight: 'bold',
      family: 'display',
      tracking: -6,
      color: COLORS.ink,
    });
    g.text('alt_baslik', {
      text: 'Yönlendirme tabelası ve klinik belge dili · stok fotoğraf yok, asimetrik görsel pano',
      x: 92,
      y: 56,
      w: 760,
      size: 13,
      lineHeight: 17,
      color: COLORS.inkSecondary,
    });
    g.text('meta', {
      text: '1920 × 1200 · SÜREÇ BELGESİ 02 · 2026',
      x: 1380,
      y: 30,
      w: 492,
      h: 32,
      size: 12,
      lineHeight: 16,
      weight: 'bold',
      family: 'mono',
      tracking: 25,
      color: COLORS.inkSecondary,
      align: 'right',
      valign: 'middle',
    });
    g.line('alt_cizgi', {
      x1: 48,
      y1: 90.5,
      x2: W - 48,
      y2: 90.5,
      stroke: COLORS.ink,
      strokeWidth: 1.5,
    });
  }, { layerColor: 'gray' });

  // =========================================================================
  // 02. SOL BOLGE (x: 48..548, w: 500) — Renk, Tipografi, Kagit/Cizgi Dokusu
  // =========================================================================
  doc.section('02_sol_renk_tipografi_doku', (g) => {
    const sx = 48;
    const sw = 500;

    // A1. Renk seritleri (y: 108..466)
    g.group('renk_seritleri', (cg) => {
      drawPanelTag(cg, 'renk', { num: '01', title: 'RENK ŞERİTLERİ', right: 'ORANSAL KULLANIM', x: sx, y: 108, w: sw });

      // Ana yuzey ve murekkep oransal bantlari (y: 130..274)
      const baseSwatches = [
        { slug: 'kagit', name: 'Kâğıt', hex: COLORS.bg, w: 90, textColor: COLORS.ink, stroke: COLORS.lineDark },
        { slug: 'pembe', name: 'Pembe', hex: COLORS.hero, w: 96, textColor: COLORS.ink, stroke: null },
        { slug: 'belge', name: 'Belge', hex: COLORS.paper, w: 66, textColor: COLORS.ink, stroke: COLORS.lineDark },
        { slug: 'yer_tutucu', name: 'Taş', hex: COLORS.placeholder, w: 72, textColor: COLORS.ink, stroke: COLORS.lineStrong },
        { slug: 'murekkep', name: 'Mürekkep', hex: COLORS.ink, w: 110, textColor: COLORS.paper, stroke: null },
        { slug: 'ikincil', name: 'İkincil', hex: COLORS.inkSecondary, w: 66, textColor: COLORS.paper, stroke: null },
      ];
      let bx = sx;
      const band1Y = 130;
      const band1H = 144;
      baseSwatches.forEach((b) => {
        cg.rect(`bant_${b.slug}`, {
          x: bx,
          y: band1Y,
          w: b.w,
          h: band1H,
          fill: b.hex,
          stroke: b.stroke,
          strokeWidth: b.stroke ? 1 : 0,
        });
        cg.text(`ad_${b.slug}`, {
          text: b.name,
          x: bx + 8,
          y: band1Y + 12,
          w: b.w - 14,
          size: 11.5,
          lineHeight: 15,
          weight: 'semibold',
          color: b.textColor,
        });
        cg.text(`hex_${b.slug}`, {
          text: b.hex,
          x: bx + 8,
          y: band1Y + band1H - 26,
          w: b.w - 12,
          size: 9.5,
          lineHeight: 13,
          family: 'mono',
          color: b.textColor,
        });
        bx += b.w;
      });

      // Kat renkleri seritleri (y: 288..410) — yalniz kat/bolum anlaminda
      const floorList = ['Z', 'K1', 'K2', 'K3'];
      const fw = Math.floor((sw - 18) / 4); // 120
      const band2Y = 288;
      const band2H = 118;
      floorList.forEach((code, idx) => {
        const fl = FLOORS[code];
        const fx = sx + idx * (fw + 6);
        const wActual = idx === 3 ? sx + sw - fx : fw;
        cg.rect(`kat_${code}`, {
          x: fx,
          y: band2Y,
          w: wActual,
          h: band2H,
          r: RADIUS.paper,
          fill: fl.color,
        });
        cg.text(`kat_kod_${code}`, {
          text: fl.code,
          x: fx + 10,
          y: band2Y + 10,
          w: wActual - 20,
          size: 18,
          lineHeight: 22,
          weight: 'bold',
          family: 'mono',
          color: fl.textColor,
        });
        cg.text(`kat_ad_${code}`, {
          text: fl.label,
          x: fx + 10,
          y: band2Y + 34,
          w: wActual - 20,
          size: 12,
          lineHeight: 16,
          weight: 'semibold',
          color: fl.textColor,
        });
        cg.text(`kat_hex_${code}`, {
          text: fl.color,
          x: fx + 10,
          y: band2Y + band2H - 24,
          w: wActual - 20,
          size: 10.5,
          lineHeight: 14,
          family: 'mono',
          color: fl.textColor,
        });
      });

      // Tek uyari rengi seridi (y: 420..464)
      const emY = 420;
      cg.rect('uyari_kutu', {
        x: sx,
        y: emY,
        w: sw,
        h: 44,
        r: RADIUS.paper,
        fill: COLORS.paper,
        stroke: COLORS.lineStrong,
        strokeWidth: 1,
      });
      cg.rect('uyari_renk', {
        x: sx + 8,
        y: emY + 8,
        w: 28,
        h: 28,
        r: RADIUS.paper,
        fill: COLORS.emergency,
      });
      cg.text('uyari_hex', {
        text: COLORS.emergency,
        x: sx + 46,
        y: emY,
        w: 76,
        h: 44,
        size: 11.5,
        lineHeight: 15,
        weight: 'bold',
        family: 'mono',
        color: COLORS.emergency,
        valign: 'middle',
      });
      cg.text('uyari_aciklama', {
        text: 'Yalnız "Acil durumda 112" notunda; süs rengi değil.',
        x: sx + 126,
        y: emY,
        w: sw - 138,
        h: 44,
        size: 12,
        lineHeight: 16,
        color: COLORS.inkSecondary,
        valign: 'middle',
      });
    });

    // A2. Tipografi ornekleri (y: 484..872)
    g.group('tipografi_ornekleri', (tg) => {
      drawPanelTag(tg, 'tipo', { num: '02', title: 'TİPOGRAFİ', right: 'WINDOWS SİSTEM FONTLARI', x: sx, y: 484, w: sw });
      const boxY = 506;
      const boxH = 366;
      tg.rect('zemin', {
        x: sx,
        y: boxY,
        w: sw,
        h: boxH,
        r: RADIUS.paper,
        fill: COLORS.paper,
        stroke: COLORS.lineDark,
        strokeWidth: 1,
      });

      // Bahnschrift
      tg.text('bahn_etiket', {
        text: 'BAHNSCHRIFT · BAŞLIK VE TABELA',
        x: sx + 18,
        y: boxY + 14,
        w: sw - 36,
        size: 10.5,
        lineHeight: 14,
        weight: 'bold',
        family: 'mono',
        tracking: 30,
        color: COLORS.inkSecondary,
      });
      tg.text('bahn_ornek', {
        text: 'Aa 204 · 9 bölüm, 4 kat.',
        x: sx + 18,
        y: boxY + 34,
        w: sw - 36,
        size: 34,
        lineHeight: 38,
        weight: 'bold',
        family: 'display',
        tracking: -10,
        color: COLORS.ink,
      });
      tg.text('bahn_not', {
        text: 'Sıkı satır aralığı, büyük oda ve kat rakamları',
        x: sx + 18,
        y: boxY + 78,
        w: sw - 36,
        size: 12,
        lineHeight: 16,
        color: COLORS.inkSecondary,
      });
      tg.line('ayirici_1', {
        x1: sx + 18,
        y1: boxY + 108.5,
        x2: sx + sw - 18,
        y2: boxY + 108.5,
        stroke: COLORS.line,
        strokeWidth: 1,
      });

      // Segoe UI
      tg.text('segoe_etiket', {
        text: 'SEGOE UI · GÖVDE VE AÇIKLAMA',
        x: sx + 18,
        y: boxY + 122,
        w: sw - 36,
        size: 10.5,
        lineHeight: 14,
        weight: 'bold',
        family: 'mono',
        tracking: 30,
        color: COLORS.inkSecondary,
      });
      tg.text('segoe_ornek', {
        text: 'Kardiyoloji 2. katta, 204 numaralı oda.',
        x: sx + 18,
        y: boxY + 144,
        w: sw - 36,
        size: 19,
        lineHeight: 24,
        weight: 'semibold',
        color: COLORS.ink,
      });
      tg.text('segoe_govde', {
        text: 'Asansör ve merdiven her katta kuzey-batı köşededir. Kan alma 08:00–11:00 saatleri arasında aç karnına yapılır.',
        x: sx + 18,
        y: boxY + 174,
        w: sw - 36,
        size: 13.5,
        lineHeight: 20,
        color: COLORS.inkSecondary,
      });
      tg.line('ayirici_2', {
        x1: sx + 18,
        y1: boxY + 230.5,
        x2: sx + sw - 18,
        y2: boxY + 230.5,
        stroke: COLORS.line,
        strokeWidth: 1,
      });

      // Consolas
      tg.text('cons_etiket', {
        text: 'CONSOLAS · ODA, SAAT VE TABLO VERİSİ',
        x: sx + 18,
        y: boxY + 244,
        w: sw - 36,
        size: 10.5,
        lineHeight: 14,
        weight: 'bold',
        family: 'mono',
        tracking: 30,
        color: COLORS.inkSecondary,
      });
      tg.text('cons_ornek', {
        text: 'K2 · ODA 204 · 13:30 · SIRA 14',
        x: sx + 18,
        y: boxY + 268,
        w: sw - 36,
        size: 18,
        lineHeight: 22,
        weight: 'bold',
        family: 'mono',
        color: COLORS.ink,
      });
      tg.text('cons_tablo', {
        text: 'LDL 148 mg/dL (0–130)  ·  30.12.2026  ·  35 m',
        x: sx + 18,
        y: boxY + 300,
        w: sw - 36,
        size: 12.5,
        lineHeight: 18,
        family: 'mono',
        color: COLORS.inkSecondary,
      });
      tg.text('cons_not', {
        text: 'Eş genişlikli rakamlar tablo hizası ve saat sütunları için',
        x: sx + 18,
        y: boxY + 328,
        w: sw - 36,
        size: 12,
        lineHeight: 16,
        color: COLORS.inkSecondary,
      });
    });

    // A3. Kagit ve cizgi dokusu (y: 892..1160)
    g.group('kagit_cizgi_dokusu', (dg) => {
      drawPanelTag(dg, 'doku', { num: '03', title: 'KÂĞIT VE ÇİZGİ DOKUSU', right: 'GÖLGE YOK · R ≤ 4 PX', x: sx, y: 892, w: sw });
      const dy = 914;
      const dh = 246;
      dg.custom('doku_tuvali', { x: sx, y: dy, w: sw, h: dh, pad: 1 }, (ctx) => {
        traceRoundRect(ctx, sx, dy, sw, dh, RADIUS.paper);
        ctx.fillStyle = COLORS.paper;
        ctx.fill();

        // Sabit tohumlu kagit lif/kum dokusu
        const rng = createRng(20261222);
        for (let i = 0; i < 1600; i++) {
          const px = sx + 2 + rng() * (sw - 4);
          const py = dy + 2 + rng() * (dh - 4);
          const alpha = 0.02 + rng() * 0.05;
          ctx.fillStyle = rng() > 0.5 ? `rgba(18, 55, 42, ${alpha.toFixed(3)})` : `rgba(140, 128, 108, ${alpha.toFixed(3)})`;
          ctx.fillRect(px, py, rng() > 0.7 ? 2 : 1, 1);
        }

        // Ince milimetrik kagit izgarasi (sol yari)
        ctx.strokeStyle = 'rgba(18, 55, 42, 0.06)';
        ctx.lineWidth = 1;
        for (let gx = sx + 20; gx < sx + 240; gx += 20) {
          ctx.beginPath();
          ctx.moveTo(gx + 0.5, dy + 16);
          ctx.lineTo(gx + 0.5, dy + dh - 16);
          ctx.stroke();
        }
        for (let gy = dy + 20; gy < dy + dh - 16; gy += 20) {
          ctx.beginPath();
          ctx.moveTo(sx + 16, gy + 0.5);
          ctx.lineTo(sx + 244, gy + 0.5);
          ctx.stroke();
        }

        // Cizgi kalinligi ve kesik cizgi ornekleri (sag yari)
        const lx = sx + 266;
        const lw = sw - 284;
        const specs = [
          { y: dy + 44, stroke: COLORS.line, width: 1, dash: null },
          { y: dy + 82, stroke: COLORS.lineStrong, width: 1, dash: null },
          { y: dy + 120, stroke: COLORS.ink, width: 1.5, dash: null },
          { y: dy + 158, stroke: COLORS.lineDark, width: 1, dash: [5, 4] },
        ];
        specs.forEach((sp) => {
          ctx.beginPath();
          if (sp.dash) ctx.setLineDash(sp.dash);
          ctx.moveTo(lx, sp.y);
          ctx.lineTo(lx + lw, sp.y);
          ctx.strokeStyle = sp.stroke;
          ctx.lineWidth = sp.width;
          ctx.stroke();
          ctx.setLineDash([]);
        });

        // Kose yaricapi ornekleri (0, 2, 4 px)
        [0, 2, 4].forEach((rad, i) => {
          const rx = lx + i * 74;
          const ry = dy + 188;
          traceRoundRect(ctx, rx, ry, 58, 38, rad);
          ctx.fillStyle = COLORS.bg;
          ctx.fill();
          ctx.strokeStyle = COLORS.ink;
          ctx.lineWidth = 1;
          ctx.stroke();
        });

        // Dis cerceve
        traceRoundRect(ctx, sx + 0.5, dy + 0.5, sw - 1, dh - 1, RADIUS.paper);
        ctx.strokeStyle = COLORS.lineDark;
        ctx.lineWidth = 1;
        ctx.stroke();
      });

      // Metin katmanlari (doku aciklamalari)
      dg.text('doku_sol_etiket', {
        text: 'MAT KÂĞIT\n20 px kılavuz dokusu',
        x: sx + 22,
        y: dy + dh - 48,
        w: 210,
        size: 11,
        lineHeight: 15,
        family: 'mono',
        color: COLORS.ink,
      });
      const lineLabels = [
        { y: dy + 24, t: '1 px · %16 satır çizgisi' },
        { y: dy + 62, t: '1 px · %25 bölüm ayırıcı' },
        { y: dy + 100, t: '1.5 px · tablo üst çizgisi' },
        { y: dy + 138, t: 'Kesik · randevu fişi koparma' },
      ];
      lineLabels.forEach((ll, i) => {
        dg.text(`cizgi_not_${i}`, {
          text: ll.t,
          x: sx + 266,
          y: ll.y,
          w: sw - 284,
          size: 10.5,
          lineHeight: 14,
          family: 'mono',
          color: COLORS.inkSecondary,
        });
      });
      ['0 px', '2 px', '4 px'].forEach((lbl, i) => {
        dg.text(`kose_${i}`, {
          text: lbl,
          x: sx + 266 + i * 74,
          y: dy + 188,
          w: 58,
          h: 38,
          size: 11,
          lineHeight: 14,
          weight: 'bold',
          family: 'mono',
          color: COLORS.ink,
          align: 'center',
          valign: 'middle',
        });
      });
    });
  }, { layerColor: 'yellow' });

  // =========================================================================
  // 03. ORTA BOLGE (x: 572..1332, w: 760) — 3D Render'lar + Tabela + Fis
  // =========================================================================
  doc.section('03_orta_3d_tabela_fis', (g) => {
    const cx = 572;
    const cw = 760;

    // B1. 3D Bina Kesiti (y: 108..658)
    g.group('bina_kesit_panosu', (bg) => {
      drawPanelTag(bg, 'kesit', { num: '04', title: '3D BİNA KESİTİ', right: 'SÜS DEĞİL BİLGİ', x: cx, y: 108, w: cw });
      const fy = 130;
      const fh = 528;
      bg.rect('cerceve', {
        x: cx,
        y: fy,
        w: cw,
        h: fh,
        r: RADIUS.paper,
        fill: COLORS.paper,
        stroke: COLORS.lineDark,
        strokeWidth: 1,
      });
      drawImageContain(bg, 'gorsel_bina_kesit', binaKesit, {
        x: cx + 10,
        y: fy + 10,
        w: cw - 150,
        h: fh - 20,
        fallbackKind: 'kesit',
        fallbackLabel: '3D Bina Kesiti',
      });

      // Sag ic kenarda 4 kat rozeti dikey seridi
      const rx = cx + cw - 128;
      bg.line('rozet_ayirici', {
        x1: rx - 12,
        y1: fy + 24,
        x2: rx - 12,
        y2: fy + fh - 24,
        stroke: COLORS.line,
        strokeWidth: 1,
      });
      ['K3', 'K2', 'K1', 'Z'].forEach((code, idx) => {
        const fl = FLOORS[code];
        const ry = fy + 66 + idx * 108;
        bg.akilli(`rozet_${code}`, katRozeti({ kat: code, w: 30, h: 24 }), { x: rx, y: ry });
        bg.text(`kat_ad_${code}`, {
          text: fl.label,
          x: rx + 38,
          y: ry,
          w: 78,
          h: 24,
          size: 12.5,
          lineHeight: 16,
          weight: 'bold',
          family: 'display',
          color: COLORS.ink,
          valign: 'middle',
        });
        bg.text(`kat_kisa_${code}`, {
          text: fl.short,
          x: rx,
          y: ry + 30,
          w: 116,
          size: 10.5,
          lineHeight: 14,
          color: COLORS.inkSecondary,
        });
      });
    });

    // B2-sol ust: 3D Kat 2 Rota Plani (x: 572, y: 678..942, w: 436)
    const leftW = 436;
    g.group('kat_plani_panosu', (pg) => {
      drawPanelTag(pg, 'plan', { num: '05', title: '2. KAT ROTA PLANI', right: 'ASANSÖR → 204', x: cx, y: 678, w: leftW });
      const py = 700;
      const ph = 240;
      pg.rect('cerceve', {
        x: cx,
        y: py,
        w: leftW,
        h: ph,
        r: RADIUS.paper,
        fill: COLORS.paper,
        stroke: COLORS.lineDark,
        strokeWidth: 1,
      });
      drawImageContain(pg, 'gorsel_kat_plan', katPlan, {
        x: cx + 6,
        y: py + 6,
        w: leftW - 12,
        h: ph - 12,
        fallbackKind: 'plan',
        fallbackLabel: '3D Kat 2 Rota',
      });
    });

    // B2-sol alt: Kendi cizdigimiz yonlendirme tabelasi (x: 572, y: 958..1160, w: 436)
    g.group('yonlendirme_tabelasi', (sg) => {
      drawPanelTag(sg, 'tabela', { num: '06', title: 'YÖNLENDİRME TABELASI', right: 'KENDİ ÇİZİMİMİZ', x: cx, y: 958, w: leftW });
      const ty = 980;
      const th = 180;
      sg.rect('govde', {
        x: cx,
        y: ty,
        w: leftW,
        h: th,
        r: RADIUS.paper,
        fill: COLORS.paper,
        stroke: COLORS.ink,
        strokeWidth: 1.5,
      });
      // Ust koyu tabela bandi
      sg.rect('ust_bant', {
        x: cx,
        y: ty,
        w: leftW,
        h: 34,
        r: [RADIUS.paper, RADIUS.paper, 0, 0],
        fill: COLORS.ink,
      });
      sg.text('ust_bant_yazi', {
        text: '2. KAT · KUZEY KORİDOR',
        x: cx + 16,
        y: ty,
        w: 240,
        h: 34,
        size: 11.5,
        lineHeight: 15,
        weight: 'bold',
        family: 'mono',
        tracking: 30,
        color: COLORS.paper,
        valign: 'middle',
      });
      sg.text('ust_bant_asansor', {
        text: '← ASANSÖR',
        x: cx + leftW - 120,
        y: ty,
        w: 104,
        h: 34,
        size: 11,
        lineHeight: 15,
        weight: 'bold',
        family: 'mono',
        color: COLORS.inkOnDarkMuted,
        align: 'right',
        valign: 'middle',
      });

      // Sol K2 renk seridi
      sg.rect('k2_serit', {
        x: cx,
        y: ty + 34,
        w: 10,
        h: th - 34,
        fill: FLOORS.K2.color,
      });

      // Ana oda satiri: buyuk Bahnschrift 204 + Kardiyoloji + yon oku
      sg.text('oda_204_no', {
        text: '204',
        x: cx + 24,
        y: ty + 46,
        w: 84,
        size: 40,
        lineHeight: 44,
        weight: 'bold',
        family: 'display',
        color: COLORS.ink,
      });
      sg.text('oda_204_ad', {
        text: 'Kardiyoloji',
        x: cx + 114,
        y: ty + 50,
        w: 200,
        size: 20,
        lineHeight: 24,
        weight: 'bold',
        family: 'display',
        color: COLORS.ink,
      });
      sg.text('oda_204_alt', {
        text: 'Uzm. Dr. Mehmet Özkan',
        x: cx + 114,
        y: ty + 74,
        w: 210,
        size: 12,
        lineHeight: 16,
        color: COLORS.inkSecondary,
      });
      sg.text('oda_204_ok', {
        text: '35 m →',
        x: cx + leftW - 96,
        y: ty + 52,
        w: 80,
        size: 15,
        lineHeight: 20,
        weight: 'bold',
        family: 'mono',
        color: FLOORS.K2.color,
        align: 'right',
      });

      sg.line('orta_cizgi', {
        x1: cx + 24,
        y1: ty + 104.5,
        x2: cx + leftW - 16,
        y2: ty + 104.5,
        stroke: COLORS.lineStrong,
        strokeWidth: 1,
      });

      // Alt ikincil oda satirlari
      sg.text('alt_odalar_1', {
        text: '205  EKG / Efor Testi',
        x: cx + 24,
        y: ty + 116,
        w: 220,
        size: 12.5,
        lineHeight: 17,
        weight: 'semibold',
        family: 'mono',
        color: COLORS.ink,
      });
      sg.text('alt_odalar_2', {
        text: '208  Çocuk Sağlığı  ·  211  Dermatoloji',
        x: cx + 24,
        y: ty + 142,
        w: leftW - 40,
        size: 12,
        lineHeight: 16,
        family: 'mono',
        color: COLORS.inkSecondary,
      });
    });

    // B2-sag: Randevu fisi parcasi (x: 1028, y: 678..1160, w: 304)
    const fx = 1028;
    const fw = 304;
    g.group('randevu_fisi_parcasi', (fg) => {
      drawPanelTag(fg, 'fis', { num: '07', title: 'RANDEVU FİŞİ', x: fx, y: 678, w: fw });
      const fy = 700;
      const fh = 460;
      const tearY = 984;

      fg.rect('fis_zemin', {
        x: fx,
        y: fy,
        w: fw,
        h: fh,
        r: RADIUS.paper,
        fill: COLORS.paper,
        stroke: COLORS.lineDark,
        strokeWidth: 1,
      });
      fg.rect('fis_k2_bant', {
        x: fx,
        y: fy,
        w: fw,
        h: 5,
        r: [RADIUS.paper, RADIUS.paper, 0, 0],
        fill: FLOORS.K2.color,
      });

      fg.text('fis_ust', {
        text: 'SIRADAKİ RANDEVU',
        x: fx + 18,
        y: fy + 18,
        w: 160,
        size: 11,
        lineHeight: 14,
        weight: 'bold',
        family: 'mono',
        tracking: 25,
        color: COLORS.inkSecondary,
      });
      fg.text('fis_sira', {
        text: 'SIRA: 14',
        x: fx + fw - 96,
        y: fy + 18,
        w: 78,
        size: 11.5,
        lineHeight: 14,
        weight: 'bold',
        family: 'mono',
        color: COLORS.ink,
        align: 'right',
      });

      fg.text('fis_tarih', {
        text: CLINIC.todayShort,
        x: fx + 18,
        y: fy + 44,
        w: 180,
        size: 30,
        lineHeight: 34,
        weight: 'bold',
        family: 'display',
        tracking: -10,
        color: COLORS.ink,
      });
      fg.text('fis_saat', {
        text: '13:30',
        x: fx + fw - 104,
        y: fy + 48,
        w: 86,
        size: 22,
        lineHeight: 26,
        weight: 'bold',
        family: 'mono',
        color: COLORS.ink,
        align: 'right',
      });

      fg.text('fis_bolum', {
        text: 'Kardiyoloji',
        x: fx + 18,
        y: fy + 92,
        w: fw - 36,
        size: 16,
        lineHeight: 20,
        weight: 'bold',
        color: COLORS.ink,
      });
      fg.text('fis_hekim', {
        text: 'Uzm. Dr. Mehmet Özkan',
        x: fx + 18,
        y: fy + 114,
        w: fw - 36,
        size: 13,
        lineHeight: 18,
        color: COLORS.inkSecondary,
      });

      fg.line('fis_ic_cizgi', {
        x1: fx + 18,
        y1: fy + 144.5,
        x2: fx + fw - 18,
        y2: fy + 144.5,
        stroke: COLORS.line,
        strokeWidth: 1,
      });

      fg.akilli('fis_rozet', katRozeti({ kat: 'K2', w: 30, h: 24 }), { x: fx + 18, y: fy + 160 });
      fg.text('fis_oda', {
        text: '2. Kat · Oda 204',
        x: fx + 56,
        y: fy + 160,
        w: fw - 74,
        h: 24,
        size: 14,
        lineHeight: 18,
        weight: 'bold',
        family: 'mono',
        color: COLORS.ink,
        valign: 'middle',
      });
      fg.text('fis_kayit', {
        text: 'Kayıt: Zemin Kat Z01\nAsansör: Kuzey-batı · 35 m\n15 dk önce kimliğinizle gelin.',
        x: fx + 18,
        y: fy + 196,
        w: fw - 36,
        size: 12.5,
        lineHeight: 20,
        color: COLORS.inkSecondary,
      });

      // Koparma cizgisi ve yarim daire centikler
      fg.line('koparma_cizgisi', {
        x1: fx + 10,
        y1: tearY + 0.5,
        x2: fx + fw - 10,
        y2: tearY + 0.5,
        stroke: COLORS.lineDark,
        strokeWidth: 1,
        dash: [5, 4],
      });
      fg.custom('koparma_centikler', { x: fx - 8, y: tearY - 8, w: fw + 16, h: 16, pad: 2 }, (ctx) => {
        const r = 6;
        ctx.beginPath();
        ctx.arc(fx, tearY + 0.5, r, -Math.PI / 2, Math.PI / 2);
        ctx.fillStyle = COLORS.bg;
        ctx.fill();
        ctx.strokeStyle = COLORS.lineDark;
        ctx.lineWidth = 1;
        ctx.stroke();

        ctx.beginPath();
        ctx.arc(fx + fw, tearY + 0.5, r, Math.PI / 2, (Math.PI * 3) / 2);
        ctx.fillStyle = COLORS.bg;
        ctx.fill();
        ctx.strokeStyle = COLORS.lineDark;
        ctx.lineWidth = 1;
        ctx.stroke();
      });

      // Alt kocan + cizgili barkod
      fg.text('kocan_etiket', {
        text: 'KLİNİK BELGE KOÇANI',
        x: fx + 18,
        y: tearY + 18,
        w: fw - 36,
        size: 10.5,
        lineHeight: 14,
        weight: 'bold',
        family: 'mono',
        tracking: 30,
        color: COLORS.inkSecondary,
      });
      fg.text('kocan_kod', {
        text: 'AKL-2026-K2-204-014',
        x: fx + 18,
        y: tearY + 38,
        w: fw - 36,
        size: 13,
        lineHeight: 18,
        weight: 'bold',
        family: 'mono',
        color: COLORS.ink,
      });
      fg.custom('barkod', { x: fx + 18, y: tearY + 68, w: fw - 36, h: 56, pad: 1 }, (ctx) => {
        const pattern = [2, 1, 3, 1, 1, 2, 1, 4, 1, 2, 1, 1, 3, 2, 1, 2, 1, 3, 1, 1, 2, 3, 1, 2, 1, 1, 3, 1, 2, 1, 2, 1, 3, 1, 2];
        let bx = fx + 18;
        ctx.fillStyle = COLORS.ink;
        pattern.forEach((wUnit, idx) => {
          const barW = wUnit * 2.4;
          if (idx % 2 === 0 && bx + barW <= fx + fw - 18) {
            ctx.fillRect(bx, tearY + 68, barW, 54);
          }
          bx += barW + 1.5;
        });
      });
      fg.text('kocan_not', {
        text: '30.12.2026 · 13:30 · ODA 204',
        x: fx + 18,
        y: tearY + 132,
        w: fw - 36,
        size: 11,
        lineHeight: 15,
        family: 'mono',
        color: COLORS.inkSecondary,
        align: 'center',
      });
    });
  }, { layerColor: 'blue' });

  // =========================================================================
  // 04. SAG BOLGE (x: 1356..1872, w: 516) — His Kelimeleri, Kacinilanlar, Ref
  // =========================================================================
  doc.section('04_sag_his_kacinilan_referans', (g) => {
    const rx = 1356;
    const rw = 516;

    // C1. His kelimeleri (y: 108..444)
    g.group('his_kelimeleri', (hg) => {
      drawPanelTag(hg, 'his', { num: '08', title: 'HİS KELİMELERİ', right: 'SAKİN DEĞİL "NET"', x: rx, y: 108, w: rw });

      // Koyu tipografik vurgu kutusu
      const darkY = 130;
      const darkH = 174;
      hg.rect('koyu_zemin', {
        x: rx,
        y: darkY,
        w: rw,
        h: darkH,
        r: RADIUS.paper,
        fill: COLORS.ink,
      });
      hg.text('kelime_net', {
        text: 'NET',
        x: rx + 22,
        y: darkY + 16,
        w: 160,
        size: 56,
        lineHeight: 58,
        weight: 'bold',
        family: 'display',
        tracking: -14,
        color: COLORS.paper,
      });
      hg.text('kelime_duzenli', {
        text: 'DÜZENLİ',
        x: rx + 190,
        y: darkY + 22,
        w: 304,
        size: 38,
        lineHeight: 42,
        weight: 'bold',
        family: 'display',
        tracking: -8,
        color: COLORS.inkOnDarkMuted,
        align: 'right',
      });
      hg.text('kelime_acik_okunakli', {
        text: 'AÇIK  ·  OKUNAKLI',
        x: rx + 22,
        y: darkY + 80,
        w: rw - 44,
        size: 28,
        lineHeight: 32,
        weight: 'bold',
        family: 'display',
        color: COLORS.paper,
      });
      hg.text('his_karsit_not', {
        text: '"Sakin, zarif, akıllı" gibi soyut sıfatlar değil; ölçülebilir yönlendirme nitelikleri.',
        x: rx + 22,
        y: darkY + 124,
        w: rw - 44,
        size: 11.5,
        lineHeight: 16,
        family: 'mono',
        color: COLORS.inkOnDarkMuted,
      });

      // 4 kelimenin kisa karsiliklari (y: 312..444)
      const defs = [
        { k: 'NET', v: 'Her öğenin tek bir görevi var; süs ve fazlalık yok.' },
        { k: 'AÇIK', v: 'Kat, oda numarası ve saat ilk bakışta seçilir.' },
        { k: 'DÜZENLİ', v: '12 kolon, ince çizgiler ve hizalı veri sütunları.' },
        { k: 'OKUNAKLI', v: 'Yüksek kontrast, büyük Bahnschrift tabela rakamları.' },
      ];
      let dy = 312;
      defs.forEach((d, idx) => {
        hg.text(`tanim_k_${idx}`, {
          text: d.k,
          x: rx,
          y: dy,
          w: 92,
          h: 33,
          size: 11.5,
          lineHeight: 15,
          weight: 'bold',
          family: 'mono',
          color: COLORS.ink,
          valign: 'middle',
        });
        hg.text(`tanim_v_${idx}`, {
          text: d.v,
          x: rx + 96,
          y: dy,
          w: rw - 96,
          h: 33,
          size: 12.5,
          lineHeight: 17,
          color: COLORS.inkSecondary,
          valign: 'middle',
        });
        dy += 33;
        hg.line(`tanim_cizgi_${idx}`, {
          x1: rx,
          y1: dy + 0.5,
          x2: rx + rw,
          y2: dy + 0.5,
          stroke: idx === defs.length - 1 ? COLORS.lineStrong : COLORS.line,
          strokeWidth: 1,
        });
      });
    });

    // C2. Kacinilanlar (icerik yuksekligine gore)
    const bans = [
      'Slogan ağırlıklı açılış şablonları ve boş sıfatlar ("sakin", "zahmetsiz")',
      'Mor, neon, gradyan, cam efekti (glassmorphism) ve yumuşak gölgeler',
      'Her bilgiyi ayrı kart veya renkli etiket hapı (pill) içine hapsetmek',
      'Uydurma istatistik ("18.000+ hasta", "%96"), yıldızlı yorum ve ödül afişi',
      'Görselin üstünde süzülen bilgi kutuları ve stok hastane fotoğrafları',
    ];
    const ky = 484;
    let kacinBottom = 690;
    g.group('kacinilanlar', (kg) => {
      drawPanelTag(kg, 'kacin', { num: '09', title: 'KAÇINILANLAR', right: 'TASARIM SINIRLARI', x: rx, y: 462, w: rw });
      let estBy = ky + 14;
      bans.forEach((b) => {
        const m = kg.measureText({ text: b, w: rw - 54, size: 13, lineHeight: 19 });
        estBy += m.height + 10;
      });
      const kh = Math.round(estBy - ky + 6);
      kacinBottom = ky + kh;

      kg.rect('zemin', {
        x: rx,
        y: ky,
        w: rw,
        h: kh,
        r: RADIUS.paper,
        fill: COLORS.paper,
        stroke: COLORS.lineDark,
        strokeWidth: 1,
      });

      let by = ky + 14;
      bans.forEach((b, i) => {
        kg.text(`yasak_x_${i}`, {
          text: '×',
          x: rx + 16,
          y: by,
          w: 18,
          size: 15,
          lineHeight: 20,
          weight: 'bold',
          family: 'mono',
          color: COLORS.ink,
        });
        const m = kg.text(`yasak_metin_${i}`, {
          text: b,
          x: rx + 38,
          y: by,
          w: rw - 54,
          size: 13,
          lineHeight: 19,
          color: COLORS.ink,
        });
        by = m.bottom + 10;
        if (i < bans.length - 1) {
          kg.line(`yasak_cizgi_${i}`, {
            x1: rx + 16,
            y1: by - 4.5,
            x2: rx + rw - 16,
            y2: by - 4.5,
            stroke: COLORS.line,
            strokeWidth: 1,
          });
        }
      });
    });

    // C3. Referans inceleme — Acibadem (kacinilanlardan kazanilan alan gorsele verilir)
    g.group('referans_acibadem', (ag) => {
      const refTagY = kacinBottom + 20;
      drawPanelTag(ag, 'ref', { num: '10', title: 'REFERANS · ACIBADEM.COM.TR', right: '22.12.2026', x: rx, y: refTagY, w: rw });
      const ay = refTagY + 22;
      const noteH = 92;
      const noteY = 1160 - noteH;
      const imgH = noteY - 12 - ay;
      ag.rect('cerceve', {
        x: rx,
        y: ay,
        w: rw,
        h: imgH,
        r: RADIUS.paper,
        fill: COLORS.paper,
        stroke: COLORS.lineDark,
        strokeWidth: 1,
      });
      drawImageContain(ag, 'gorsel_acibadem', acibadem, {
        x: rx + 4,
        y: ay + 4,
        w: rw - 8,
        h: imgH - 8,
        fallbackKind: 'ref',
        fallbackLabel: 'acibadem.com.tr · İlk ekran (1440×900)',
      });

      // Altta iki sutunlu kisa karsilastirma notu (y: 1068..1160)
      const halfW = Math.floor((rw - 16) / 2);
      ag.rect('not_zemin', {
        x: rx,
        y: noteY,
        w: rw,
        h: noteH,
        r: RADIUS.paper,
        fill: COLORS.paper,
        stroke: COLORS.lineStrong,
        strokeWidth: 1,
      });
      ag.line('not_orta', {
        x1: rx + halfW + 8,
        y1: noteY + 12,
        x2: rx + halfW + 8,
        y2: noteY + 80,
        stroke: COLORS.line,
        strokeWidth: 1,
      });

      ag.text('alinan_etiket', {
        text: 'OLUMLU REFERANS',
        x: rx + 14,
        y: noteY + 12,
        w: halfW - 18,
        size: 10.5,
        lineHeight: 14,
        weight: 'bold',
        family: 'mono',
        color: COLORS.ink,
      });
      ag.text('alinan_metin', {
        text: 'Tutarlı kurumsal dil; randevu ve tetkik sonucu ilk ekranda.',
        x: rx + 14,
        y: noteY + 32,
        w: halfW - 18,
        size: 12,
        lineHeight: 17,
        color: COLORS.inkSecondary,
      });

      ag.text('fark_etiket', {
        text: 'BİZDEKİ YÖN',
        x: rx + halfW + 20,
        y: noteY + 12,
        w: halfW - 18,
        size: 10.5,
        lineHeight: 14,
        weight: 'bold',
        family: 'mono',
        color: COLORS.ink,
      });
      ag.text('fark_metin', {
        text: 'Slogan ve kalabalık kısayollar yerine 3D kesit, kat rengi ve oda numarası.',
        x: rx + halfW + 20,
        y: noteY + 32,
        w: halfW - 18,
        size: 12,
        lineHeight: 17,
        color: COLORS.inkSecondary,
      });
    });
  }, { layerColor: 'green' });

  return doc;
}

module.exports = { buildMoodboardDoc };
