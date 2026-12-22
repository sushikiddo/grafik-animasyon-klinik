'use strict';

const { COLORS, FLOORS, CLINIC, RADIUS, SPACE } = require('./lib/tokens');
const { DocBuilder } = require('./lib/doc');
const { logo } = require('./lib/bilesenler');

// ---------------------------------------------------------------------------
// mobil.js, mobil-menu.js ve mobil-randevu.js dosyalarindan birebir dugme koordinatlari
// ---------------------------------------------------------------------------

const MOBIL_KOORD = {
  // mobil.js (390x844)
  ekran1: {
    hamburger: { x: 20, y: 47, w: 44, h: 44 },     // 02_ust_bar -> buton_menu_ac
    detayiAc: { x: 211, y: 396, w: 143, h: 16 },   // 03_randevu_fisi -> rota_link
  },
  // mobil-menu.js (390x844)
  ekran2: {
    kapat: { x: 326, y: 46, w: 44, h: 44 },        // 02_menu_ust_bar -> buton_menu_kapat
    k2Satir: { x: 20, y: 508, w: 350, h: 52 },     // 04_bolumler_katlar -> kat_K2 (404 + 2*52)
    randevuAl: { x: 20, y: 730, w: 350, h: 48 },   // 05_alt_eylemler -> buton_mobil_menu_randevu
  },
  // mobil-randevu.js (390x844)
  ekran3: {
    geri: { x: 20, y: 46, w: 44, h: 44 },          // 02_ust_bar -> buton_geri
  },
};

function resolveImage(src) {
  if (!src) return null;
  if (typeof src.build === 'function') {
    return src.build().composite;
  }
  return src.width > 0 && src.height > 0 ? src : null;
}

// Ok ucu dahil yonlu baglanti cizer (dugmenin tam ustunden nokta ile baslar)
function drawFlowArrow(g, slug, {
  points,
  color = COLORS.ink,
  dashed = false,
  label = null,
  labelX = 0,
  labelY = 0,
  labelW = 160,
  num = null,
  highlightRect = null,
}) {
  g.group(`ok_${slug}`, (ag) => {
    // Kaynak dugme uzerinde ince vurgu cercevesi
    if (highlightRect) {
      ag.rect('dugme_vurgu', {
        x: highlightRect.x - 2,
        y: highlightRect.y - 2,
        w: highlightRect.w + 4,
        h: highlightRect.h + 4,
        r: RADIUS.paper,
        stroke: color,
        strokeWidth: 2,
      });
    }

    // Kirikli cizgi + ok ucu
    let minX = Infinity;
    let minY = Infinity;
    let maxX = -Infinity;
    let maxY = -Infinity;
    for (const [px, py] of points) {
      if (px < minX) minX = px;
      if (py < minY) minY = py;
      if (px > maxX) maxX = px;
      if (py > maxY) maxY = py;
    }
    const w = Math.max(1, maxX - minX);
    const h = Math.max(1, maxY - minY);

    ag.custom('cizgi_ve_uc', { x: minX, y: minY, w, h, pad: 14 }, (ctx) => {
      ctx.save();
      // Ok govdesi (beyaz alt cizgiyle ekran uzerinde kontrast korur)
      ctx.beginPath();
      ctx.moveTo(points[0][0], points[0][1]);
      for (let i = 1; i < points.length; i++) {
        ctx.lineTo(points[i][0], points[i][1]);
      }
      ctx.strokeStyle = COLORS.paper;
      ctx.lineWidth = 4.5;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(points[0][0], points[0][1]);
      for (let i = 1; i < points.length; i++) {
        ctx.lineTo(points[i][0], points[i][1]);
      }
      ctx.strokeStyle = color;
      ctx.lineWidth = 2;
      if (dashed) ctx.setLineDash([6, 4]);
      ctx.stroke();
      ctx.setLineDash([]);

      // Baslangic noktasi (dugmenin tam ustunde)
      const [sx, sy] = points[0];
      ctx.beginPath();
      ctx.arc(sx, sy, 5.5, 0, Math.PI * 2);
      ctx.fillStyle = color;
      ctx.fill();
      ctx.strokeStyle = COLORS.paper;
      ctx.lineWidth = 2;
      ctx.stroke();

      // Ok ucu
      const [pxPrev, pyPrev] = points[points.length - 2];
      const [ex, ey] = points[points.length - 1];
      const angle = Math.atan2(ey - pyPrev, ex - pxPrev);
      const headLen = 11;
      const spread = Math.PI / 6;
      ctx.beginPath();
      ctx.moveTo(ex, ey);
      ctx.lineTo(ex - headLen * Math.cos(angle - spread), ey - headLen * Math.sin(angle - spread));
      ctx.lineTo(ex - headLen * Math.cos(angle + spread), ey - headLen * Math.sin(angle + spread));
      ctx.closePath();
      ctx.fillStyle = color;
      ctx.fill();
      ctx.restore();
    });

    // Ok etiketi
    if (label) {
      const tagH = 28;
      ag.rect('etiket_kutu', {
        x: labelX,
        y: labelY,
        w: labelW,
        h: tagH,
        r: RADIUS.paper,
        fill: COLORS.paper,
        stroke: color,
        strokeWidth: 1.2,
      });
      const textStart = num ? labelX + 26 : labelX + 8;
      if (num) {
        ag.rect('numara_kutu', {
          x: labelX,
          y: labelY,
          w: 22,
          h: tagH,
          r: [RADIUS.paper, 0, 0, RADIUS.paper],
          fill: color,
        });
        ag.text('numara_yazi', {
          text: num,
          x: labelX,
          y: labelY,
          w: 22,
          h: tagH,
          size: 11,
          lineHeight: 14,
          weight: 'bold',
          family: 'mono',
          color: COLORS.paper,
          align: 'center',
          valign: 'middle',
        });
      }
      ag.text('etiket_yazi', {
        text: label,
        x: textStart,
        y: labelY,
        w: labelW - (textStart - labelX) - 6,
        h: tagH,
        size: 11.5,
        lineHeight: 15,
        weight: 'semibold',
        color: COLORS.ink,
        align: 'center',
        valign: 'middle',
      });
    }
  }, { opened: false });
}

function drawScreenPlaceholder(g, slug, { x, y, w, h, title, buttons = [] }) {
  g.rect(`yer_tutucu_${slug}`, {
    x,
    y,
    w,
    h,
    r: RADIUS.paper,
    fill: COLORS.paper,
    stroke: COLORS.lineDark,
    strokeWidth: 1,
  });
  g.text(`yer_tutucu_baslik_${slug}`, {
    text: title,
    x: x + 16,
    y: y + 18,
    w: w - 32,
    size: 13,
    lineHeight: 17,
    weight: 'bold',
    family: 'mono',
    color: COLORS.inkSecondary,
    align: 'center',
  });
  buttons.forEach((b, i) => {
    g.rect(`yer_dugme_${slug}_${i}`, {
      x: b.x,
      y: b.y,
      w: b.w,
      h: b.h,
      r: RADIUS.paper,
      fill: COLORS.paperAlt,
      stroke: COLORS.lineStrong,
      strokeWidth: 1,
    });
    g.text(`yer_dugme_yazi_${slug}_${i}`, {
      text: b.label,
      x: b.x + 4,
      y: b.y,
      w: b.w - 8,
      h: b.h,
      size: 10.5,
      lineHeight: 14,
      weight: 'semibold',
      color: COLORS.ink,
      align: 'center',
      valign: 'middle',
    });
  });
}

// ---------------------------------------------------------------------------
// Surec Belgesi 05: Mobil Ekran Akisi (1920 x 1140)
// ---------------------------------------------------------------------------

function buildMobilAkisDoc({ ekran1 = null, ekran2 = null, ekran3 = null } = {}) {
  const W = 1920;
  const H = 1140;
  const doc = new DocBuilder(W, H, { background: COLORS.bg });

  const img1 = resolveImage(ekran1);
  const img2 = resolveImage(ekran2);
  const img3 = resolveImage(ekran3);

  // Ekran yerlesimi (ortada Ana Ekran, solda Acik Menu, sagda Randevu Detayi -> sifir ok cakismasi)
  const scale = 0.85;
  const sw = Math.round(SPACE.mobileWidth * scale);  // 332
  const sh = Math.round(SPACE.mobileHeight * scale); // 717
  const screenY = 214;

  const s2 = { x: 452, y: screenY, w: sw, h: sh };   // Ekran 2: Acik Menu
  const s1 = { x: 992, y: screenY, w: sw, h: sh };   // Ekran 1: Ana Ekran
  const s3 = { x: 1532, y: screenY, w: sw, h: sh };  // Ekran 3: Randevu Detayi

  // Kesik cizgili "sonraki ekran" kutulari (sol kenarda, Ekran 2'nin K2 ve Randevu Al dugmeleriyle hizali)
  const nextBoxX = 48;
  const nextBoxW = 256;
  const nextKard = { x: nextBoxX, y: 556, w: nextBoxW, h: 152 };
  const nextRand = { x: nextBoxX, y: 758, w: nextBoxW, h: 152 };

  // Dugme koordinatlarini pano uzayina cevir
  function mapRect(screen, r) {
    return {
      x: Math.round(screen.x + r.x * scale),
      y: Math.round(screen.y + r.y * scale),
      w: Math.round(r.w * scale),
      h: Math.round(r.h * scale),
    };
  }

  const rHamburger = mapRect(s1, MOBIL_KOORD.ekran1.hamburger);
  const rDetayiAc = mapRect(s1, MOBIL_KOORD.ekran1.detayiAc);
  const rKapat = mapRect(s2, MOBIL_KOORD.ekran2.kapat);
  const rK2 = mapRect(s2, MOBIL_KOORD.ekran2.k2Satir);
  const rRandevuAl = mapRect(s2, MOBIL_KOORD.ekran2.randevuAl);
  const rGeri = mapRect(s3, MOBIL_KOORD.ekran3.geri);

  // =========================================================================
  // 01. UST BASLIK
  // =========================================================================
  doc.section('01_ust_baslik', (g) => {
    g.akilli('logo_isareti', logo({ size: 32, ters: false }), { x: 48, y: 28 });
    g.text('baslik', {
      text: 'AKILLI KLİNİK · MOBİL EKRAN AKIŞI (PROTOTİP HARİTASI)',
      x: 92,
      y: 24,
      w: 920,
      size: 24,
      lineHeight: 28,
      weight: 'bold',
      family: 'display',
      tracking: -6,
      color: COLORS.ink,
    });
    g.text('alt_baslik', {
      text: 'Üç mobil ekran (mobil.psd · 390×844) arasındaki dokunma geçişleri ve sonraki ekran bağlantıları',
      x: 92,
      y: 54,
      w: 920,
      size: 13,
      lineHeight: 17,
      color: COLORS.inkSecondary,
    });
    g.text('meta', {
      text: '1920 × 1140 · SÜREÇ BELGESİ 05 · 2026',
      x: W - 48 - 420,
      y: 28,
      w: 420,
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
      y1: 88.5,
      x2: W - 48,
      y2: 88.5,
      stroke: COLORS.ink,
      strokeWidth: 1.5,
    });
  }, { layerColor: 'gray' });

  // =========================================================================
  // 02. AKIS OKLARI (ekranlardan ONCE eklendigi icin en USTTE cizilir!)
  // =========================================================================
  doc.section('02_akis_oklari', (g) => {
    // 1. Hamburger (Ekran 1) -> Acik Menu (Ekran 2): sol kenardan telefon disina cikip yukaridan dolanir
    const hamStartX = rHamburger.x - 2;
    const hamStartY = rHamburger.y + 6;
    const hamRailX = s1.x - 16;
    const s2TargetX = s2.x + s2.w - 48;
    drawFlowArrow(g, 'hamburger_menu', {
      num: '1',
      points: [
        [hamStartX, hamStartY],
        [hamRailX, hamStartY],
        [hamRailX, 134],
        [s2TargetX, 134],
        [s2TargetX, s2.y - 2],
      ],
      color: COLORS.ink,
      label: 'Hamburger → Menü açılır',
      labelX: Math.round((s2TargetX + hamRailX) / 2 - 104),
      labelY: 120,
      labelW: 208,
      highlightRect: rHamburger,
    });

    // 2. "Detayi ac" (Ekran 1) -> Randevu Detayi (Ekran 3)
    const detX = rDetayiAc.x + rDetayiAc.w + 2;
    const detY = Math.round(rDetayiAc.y + rDetayiAc.h / 2);
    drawFlowArrow(g, 'detayi_ac_randevu', {
      num: '2',
      points: [
        [detX, detY],
        [s3.x - 2, detY],
      ],
      color: FLOORS.K2.color,
      label: 'Detayı aç → Randevu detayı',
      labelX: s1.x + s1.w + 8,
      labelY: detY - 40,
      labelW: 192,
      highlightRect: rDetayiAc,
    });

    // 3. Kapat X (Ekran 2) -> Ana Ekran (Ekran 1): sag kenardan baslar, ikon gorunur
    const kapStartX = rKapat.x + rKapat.w + 2;
    const kapCy = Math.round(rKapat.y + rKapat.h / 2);
    drawFlowArrow(g, 'kapat_ana_ekran', {
      num: '3',
      points: [
        [kapStartX, kapCy],
        [s1.x - 2, kapCy],
      ],
      color: COLORS.ink,
      label: 'Kapat (×) → Ana ekran',
      labelX: s2.x + s2.w + 18,
      labelY: kapCy + 14,
      labelW: 172,
      highlightRect: rKapat,
    });

    // 4. Geri <- (Ekran 3) -> Ana Ekran (Ekran 1): sol kenardan baslar, ikon gorunur
    const geriStartX = rGeri.x - 2;
    const geriCy = Math.round(rGeri.y + rGeri.h / 2);
    drawFlowArrow(g, 'geri_ana_ekran', {
      num: '4',
      points: [
        [geriStartX, geriCy],
        [s1.x + s1.w + 2, geriCy],
      ],
      color: COLORS.ink,
      label: 'Geri (←) → Ana ekran',
      labelX: s1.x + s1.w + 18,
      labelY: geriCy - 40,
      labelW: 172,
      highlightRect: rGeri,
    });

    // 5. Menude K2 satiri (Ekran 2) -> Kardiyoloji (sol kenardan baslar, K2 rozeti gorunur)
    const k2StartX = rK2.x - 2;
    const k2StartY = Math.round(rK2.y + rK2.h / 2);
    const k2EndY = Math.round(nextKard.y + nextKard.h / 2);
    drawFlowArrow(g, 'k2_kardiyoloji', {
      num: '5',
      points: [
        [k2StartX, k2StartY],
        [378, k2StartY],
        [378, k2EndY],
        [nextKard.x + nextKard.w + 2, k2EndY],
      ],
      color: FLOORS.K2.color,
      dashed: true,
      label: 'K2 → Kardiyoloji',
      labelX: 308,
      labelY: k2EndY - 54,
      labelW: 140,
      highlightRect: rK2,
    });

    // 6. Menude Randevu Al dugmesi (Ekran 2) -> Randevu Formu (sol kenardan baslar)
    const randStartX = rRandevuAl.x - 2;
    const randStartY = Math.round(rRandevuAl.y + rRandevuAl.h / 2);
    const randEndY = Math.round(nextRand.y + nextRand.h / 2);
    drawFlowArrow(g, 'randevu_al_form', {
      num: '6',
      points: [
        [randStartX, randStartY],
        [378, randStartY],
        [378, randEndY],
        [nextRand.x + nextRand.w + 2, randEndY],
      ],
      color: COLORS.ink,
      dashed: true,
      label: 'Randevu Al',
      labelX: 318,
      labelY: randEndY - 54,
      labelW: 120,
      highlightRect: rRandevuAl,
    });
  }, { layerColor: 'blue' });

  // =========================================================================
  // 03. UC MOBIL EKRAN + IKI KESIK CIZGILI "SONRAKI EKRAN" KUTUSU
  // =========================================================================
  doc.section('03_ekranlar', (g) => {
    const screens = [
      {
        slug: 'ekran2_menu',
        box: s2,
        img: img2,
        code: 'EKRAN 2 · mobil-ekran2.jpg',
        title: 'Açık Menü',
        fallbackButtons: [
          { ...rKapat, label: '×' },
          { ...rK2, label: 'K2 · 2. Kat · Kardiyoloji' },
          { ...rRandevuAl, label: 'Randevu Al' },
        ],
      },
      {
        slug: 'ekran1_ana',
        box: s1,
        img: img1,
        code: 'EKRAN 1 · BAŞLANGIÇ · mobil-ekran1.jpg',
        title: 'Ana Ekran',
        fallbackButtons: [
          { ...rHamburger, label: '≡' },
          { ...rDetayiAc, label: 'Detayı aç →' },
        ],
      },
      {
        slug: 'ekran3_randevu',
        box: s3,
        img: img3,
        code: 'EKRAN 3 · mobil-ekran3.jpg',
        title: 'Randevu Detayı',
        fallbackButtons: [
          { ...rGeri, label: '←' },
        ],
      },
    ];

    screens.forEach((sc) => {
      g.group(sc.slug, (sg) => {
        sg.text('ust_kod', {
          text: sc.code,
          x: sc.box.x,
          y: sc.box.y - 42,
          w: sc.box.w,
          size: 10.5,
          lineHeight: 14,
          weight: 'bold',
          family: 'mono',
          tracking: 20,
          color: COLORS.inkSecondary,
        });
        sg.text('ust_ad', {
          text: sc.title,
          x: sc.box.x,
          y: sc.box.y - 25,
          w: sc.box.w,
          size: 16,
          lineHeight: 20,
          weight: 'bold',
          family: 'display',
          color: COLORS.ink,
        });

        // Ince telefon dis cercevesi
        sg.rect('kasa', {
          x: sc.box.x - 4,
          y: sc.box.y - 4,
          w: sc.box.w + 8,
          h: sc.box.h + 8,
          r: RADIUS.btn,
          fill: COLORS.ink,
        });

        if (sc.img) {
          sg.imageCanvas('ekran_goruntusu', {
            x: sc.box.x,
            y: sc.box.y,
            w: sc.box.w,
            h: sc.box.h,
            source: sc.img,
            r: RADIUS.paper,
          });
        } else {
          drawScreenPlaceholder(sg, sc.slug, {
            x: sc.box.x,
            y: sc.box.y,
            w: sc.box.w,
            h: sc.box.h,
            title: `${sc.title} (390×844)`,
            buttons: sc.fallbackButtons,
          });
        }
      });
    });

    // Kesik cizgili "sonraki ekran" kutulari
    const nextScreens = [
      {
        slug: 'sonraki_kardiyoloji',
        box: nextKard,
        accent: FLOORS.K2.color,
        tag: 'SONRAKİ EKRAN · BÖLÜM',
        title: 'Kardiyoloji · K2 · Oda 204',
        body: 'Belirtiler, işlemler (EKG/efor), hekim saatleri ve 2. kat rota görünümü.',
      },
      {
        slug: 'sonraki_randevu_formu',
        box: nextRand,
        accent: COLORS.ink,
        tag: 'SONRAKİ EKRAN · İŞLEM',
        title: 'Randevu Formu',
        body: 'Bölüm ve saat seçimi, hasta bilgileri, KVKK onayı ve SMS ile randevu fişi oluşturma.',
      },
    ];

    nextScreens.forEach((ns) => {
      g.group(ns.slug, (ng) => {
        ng.rect('cerceve', {
          x: ns.box.x,
          y: ns.box.y,
          w: ns.box.w,
          h: ns.box.h,
          r: RADIUS.paper,
          fill: COLORS.paper,
          stroke: ns.accent,
          strokeWidth: 1.5,
          dash: [7, 5],
        });
        ng.rect('sol_serit', {
          x: ns.box.x,
          y: ns.box.y,
          w: 5,
          h: ns.box.h,
          r: [RADIUS.paper, 0, 0, RADIUS.paper],
          fill: ns.accent,
        });
        ng.text('etiket', {
          text: ns.tag,
          x: ns.box.x + 18,
          y: ns.box.y + 18,
          w: ns.box.w - 30,
          size: 10.5,
          lineHeight: 14,
          weight: 'bold',
          family: 'mono',
          tracking: 25,
          color: COLORS.inkSecondary,
        });
        ng.text('baslik', {
          text: ns.title,
          x: ns.box.x + 18,
          y: ns.box.y + 40,
          w: ns.box.w - 30,
          size: 17,
          lineHeight: 21,
          weight: 'bold',
          family: 'display',
          color: COLORS.ink,
        });
        ng.text('aciklama', {
          text: ns.body,
          x: ns.box.x + 18,
          y: ns.box.y + 70,
          w: ns.box.w - 30,
          size: 12.5,
          lineHeight: 18,
          color: COLORS.inkSecondary,
        });
      });
    });
  }, { layerColor: 'green' });

  // =========================================================================
  // 04. ALT GECIS OZETI VE LEJANT (y: 966..1104)
  // =========================================================================
  doc.section('04_akis_ozeti', (g) => {
    const sy = 968;
    const shBox = 128;
    g.line('ust_cizgi', {
      x1: 48,
      y1: sy,
      x2: W - 48,
      y2: sy,
      stroke: COLORS.lineStrong,
      strokeWidth: 1,
    });

    const summary = [
      { n: '1', t: 'Hamburger (üst sol) → Açık Menü' },
      { n: '2', t: 'Detayı aç (randevu fişi) → Randevu Detayı' },
      { n: '3', t: 'Kapat × (üst sağ) → Ana Ekran' },
      { n: '4', t: 'Geri ← (üst sol) → Ana Ekran' },
      { n: '5', t: 'K2 satırı (menü kat listesi) → Kardiyoloji' },
      { n: '6', t: 'Randevu Al (menü alt düğme) → Randevu Formu' },
    ];

    g.text('ozet_baslik', {
      text: 'GEÇİŞ TABLOSU · MOBİL EKRANLAR (390×844)',
      x: 48,
      y: sy + 16,
      w: 1120,
      size: 11,
      lineHeight: 14,
      weight: 'bold',
      family: 'mono',
      tracking: 25,
      color: COLORS.inkSecondary,
    });
    g.text('olcut_notu', {
      text: `${CLINIC.name} · Dokunma ≥ 44 px · Gövde ≥ 14 px · Küçük ≥ 12 px`,
      x: W - 48 - 540,
      y: sy + 16,
      w: 540,
      size: 11,
      lineHeight: 14,
      family: 'mono',
      color: COLORS.inkSecondary,
      align: 'right',
    });

    const colW = 590;
    summary.forEach((item, idx) => {
      const col = idx % 3;
      const row = Math.floor(idx / 3);
      const ix = 48 + col * (colW + 24);
      const iy = sy + 44 + row * 34;
      g.rect(`oz_no_kutu_${item.n}`, { x: ix, y: iy + 3, w: 20, h: 20, r: RADIUS.paper, fill: COLORS.ink });
      g.text(`oz_no_${item.n}`, {
        text: item.n,
        x: ix,
        y: iy + 3,
        w: 20,
        h: 20,
        size: 11,
        lineHeight: 14,
        weight: 'bold',
        family: 'mono',
        color: COLORS.paper,
        align: 'center',
        valign: 'middle',
      });
      g.text(`oz_metin_${item.n}`, {
        text: item.t,
        x: ix + 28,
        y: iy,
        w: colW - 32,
        h: 26,
        size: 12.5,
        lineHeight: 16,
        family: 'mono',
        color: COLORS.ink,
        valign: 'middle',
      });
    });

    // Alt sinir
    void shBox;
  }, { layerColor: 'gray' });

  return doc;
}

module.exports = { buildMobilAkisDoc };
