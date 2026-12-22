'use strict';

const { COLORS, FLOORS, CLINIC, RADIUS } = require('./lib/tokens');
const { DocBuilder } = require('./lib/doc');
const { katRozeti, logo } = require('./lib/bilesenler');

// ---------------------------------------------------------------------------
// Site haritasi dugum cizicileri
// Tasarlanan 3 sayfa: dolu (COLORS.ink); otekiler: kesik cizgili kutu.
// ---------------------------------------------------------------------------

function drawNodeBox(g, slug, {
  x,
  y,
  w,
  h,
  title,
  subtitle = null,
  tag = null,
  filled = false,
  floorCode = null,
}) {
  g.group(`dugum_${slug}`, (ng) => {
    ng.rect('kutu', {
      x,
      y,
      w,
      h,
      r: RADIUS.paper,
      fill: filled ? COLORS.ink : COLORS.paper,
      stroke: filled ? COLORS.ink : COLORS.lineDark,
      strokeWidth: filled ? 1.5 : 1.2,
      dash: filled ? null : [6, 4],
    });

    if (floorCode && FLOORS[floorCode]) {
      ng.rect('kat_serit', {
        x,
        y,
        w: 5,
        h,
        r: [RADIUS.paper, 0, 0, RADIUS.paper],
        fill: FLOORS[floorCode].color,
      });
    }

    const padX = floorCode ? 16 : 12;
    const textW = w - padX - 12;

    if (tag) {
      ng.text('etiket', {
        text: tag,
        x: x + padX,
        y: y + 10,
        w: textW,
        size: 9.5,
        lineHeight: 13,
        weight: 'bold',
        family: 'mono',
        tracking: 25,
        color: filled ? COLORS.inkOnDarkMuted : COLORS.inkSecondary,
      });
    }

    const titleY = tag ? y + 26 : (subtitle ? y + 14 : y);
    const titleH = subtitle || tag ? 24 : h;
    ng.text('baslik', {
      text: title,
      x: x + padX,
      y: titleY,
      w: textW,
      h: titleH,
      size: filled ? 16 : 14.5,
      lineHeight: 20,
      weight: 'bold',
      family: 'display',
      color: filled ? COLORS.paper : COLORS.ink,
      valign: subtitle || tag ? 'top' : 'middle',
    });

    if (subtitle) {
      ng.text('alt_bilgi', {
        text: subtitle,
        x: x + padX,
        y: titleY + 23,
        w: textW,
        size: 11.5,
        lineHeight: 15,
        color: filled ? COLORS.inkOnDarkMuted : COLORS.inkSecondary,
      });
    }
  }, { opened: false });
}

// ---------------------------------------------------------------------------
// Surec Belgesi 03: Site Haritasi ve Bilgi Mimarisi (1920 x 1200)
// ---------------------------------------------------------------------------

function buildSiteHaritasiDoc() {
  const W = 1920;
  const H = 1200;
  const doc = new DocBuilder(W, H, { background: COLORS.bg });

  // =========================================================================
  // 01. UST BASLIK SERIDI (y: 0..92)
  // =========================================================================
  doc.section('01_ust_baslik', (g) => {
    g.akilli('logo_isareti', logo({ size: 32, ters: false }), { x: 48, y: 30 });
    g.text('baslik', {
      text: 'AKILLI KLİNİK · SİTE HARİTASI VE BİLGİ MİMARİSİ',
      x: 92,
      y: 26,
      w: 820,
      size: 24,
      lineHeight: 28,
      weight: 'bold',
      family: 'display',
      tracking: -6,
      color: COLORS.ink,
    });
    g.text('alt_baslik', {
      text: 'Bilgi mimarisi üç bileşeni (kullanıcı · içerik · bağlam) ve sayfa hiyerarşisi şeması',
      x: 92,
      y: 56,
      w: 820,
      size: 13,
      lineHeight: 17,
      color: COLORS.inkSecondary,
    });
    g.text('meta', {
      text: '1920 × 1200 · SÜREÇ BELGESİ 03 · 2026',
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
  // 02. SOL PANEL — BILGI MIMARISI UC BASLIK CERCEVESI (x: 48..488, w: 440)
  // =========================================================================
  doc.section('02_bilgi_mimarisi_cercevesi', (g) => {
    const lx = 48;
    const lw = 440;

    g.text('bolum_etiket', {
      text: '01 / BİLGİ MİMARİSİ ÇERÇEVESİ',
      x: lx,
      y: 112,
      w: lw,
      size: 11.5,
      lineHeight: 15,
      weight: 'bold',
      family: 'mono',
      tracking: 30,
      color: COLORS.ink,
    });
    g.text('kaynak_notu', {
      text: 'Canbazoğlu (2013), s. 18–21 · 3.1.2 Bilgi Mimarisi üç bileşeni',
      x: lx,
      y: 132,
      w: lw,
      size: 12,
      lineHeight: 16,
      color: COLORS.inkSecondary,
    });

    // Uc daire semasi (Kullanici / Icerik / Baglam)
    const vennY = 160;
    const vennH = 264;
    g.rect('venn_kutu', {
      x: lx,
      y: vennY,
      w: lw,
      h: vennH,
      r: RADIUS.paper,
      fill: COLORS.paper,
      stroke: COLORS.lineDark,
      strokeWidth: 1,
    });

    const cx = lx + lw / 2;
    const cy = vennY + 144;
    const r = 74;
    const circles = [
      { x: cx, y: cy - 42, fill: 'rgba(28, 31, 30, 0.05)' },
      { x: cx - 48, y: cy + 32, fill: 'rgba(44, 93, 138, 0.06)' },
      { x: cx + 48, y: cy + 32, fill: 'rgba(47, 107, 79, 0.06)' },
    ];
    g.custom('venn_daireler', { x: lx, y: vennY, w: lw, h: vennH, pad: 1 }, (ctx) => {
      circles.forEach((c) => {
        ctx.beginPath();
        ctx.arc(c.x, c.y, r, 0, Math.PI * 2);
        ctx.fillStyle = c.fill;
        ctx.fill();
        ctx.strokeStyle = COLORS.ink;
        ctx.lineWidth = 1.4;
        ctx.stroke();
      });
    });

    g.text('venn_kullanici', {
      text: 'KULLANICI',
      x: cx - 60,
      y: cy - 82,
      w: 120,
      size: 11.5,
      lineHeight: 15,
      weight: 'bold',
      family: 'mono',
      color: COLORS.ink,
      align: 'center',
    });
    g.text('venn_icerik', {
      text: 'İÇERİK',
      x: cx - 108,
      y: cy + 44,
      w: 92,
      size: 11.5,
      lineHeight: 15,
      weight: 'bold',
      family: 'mono',
      color: COLORS.ink,
      align: 'center',
    });
    g.text('venn_baglam', {
      text: 'BAĞLAM',
      x: cx + 16,
      y: cy + 44,
      w: 92,
      size: 11.5,
      lineHeight: 15,
      weight: 'bold',
      family: 'mono',
      color: COLORS.ink,
      align: 'center',
    });
    g.text('venn_merkez', {
      text: 'BİLGİ\nMİMARİSİ',
      x: cx - 44,
      y: cy - 8,
      w: 88,
      size: 10,
      lineHeight: 13,
      weight: 'bold',
      family: 'mono',
      color: COLORS.ink,
      align: 'center',
    });

    // Uc baslik kisa cerceve (y: 444..904)
    const pillars = [
      {
        slug: 'kullanici',
        num: '01',
        title: 'KULLANICI',
        body: 'Antalya içinde randevulu gelen yetişkin hastalar ve hasta yakınları. Telefondan bakan, binayı tanımayan; randevu saati, kat/oda numarası ve tahlil sonucuna en az adımla ulaşmak isteyen ziyaretçiler.',
      },
      {
        slug: 'icerik',
        num: '02',
        title: 'İÇERİK',
        body: '9 bölüm ve kat/oda eşleştirmesi (Z, K1, K2, K3), bugünkü açık saatler, hekim çalışma günleri, 3D bina kesiti ve kat planı rotası, örnek tahlil sonuç belgesi, muayene hazırlığı ve ulaşım bilgileri.',
      },
      {
        slug: 'baglam',
        num: '03',
        title: 'BAĞLAM',
        body: 'Tek bina, 4 katlı ayaktan klinik (acil servis yok, 112 notu). Zemin kat Z01 kayıt akışı, kuzey-batı köşede asansör/merdiven düzeni ve web + mobil eşgüdümlü yönlendirme ihtiyacı.',
      },
    ];

    let py = 446;
    g.line('cerceve_ust', {
      x1: lx,
      y1: py + 0.75,
      x2: lx + lw,
      y2: py + 0.75,
      stroke: COLORS.ink,
      strokeWidth: 1.5,
    });
    pillars.forEach((p, idx) => {
      const top = py + 20;
      g.group(`bilesen_${p.slug}`, (pg) => {
        pg.text('kod', {
          text: `${p.num} · ${p.title}`,
          x: lx,
          y: top,
          w: lw,
          size: 12,
          lineHeight: 16,
          weight: 'bold',
          family: 'mono',
          tracking: 30,
          color: COLORS.ink,
        });
        const b = pg.text('aciklama', {
          text: p.body,
          x: lx,
          y: top + 24,
          w: lw,
          size: 13.5,
          lineHeight: 21,
          color: COLORS.inkSecondary,
        });
        const nextY = b.bottom + 20;
        pg.line('alt_cizgi', {
          x1: lx,
          y1: nextY + 0.5,
          x2: lx + lw,
          y2: nextY + 0.5,
          stroke: idx === pillars.length - 1 ? COLORS.lineStrong : COLORS.line,
          strokeWidth: 1,
        });
        py = nextY;
      }, { opened: false });
    });

    // Lejant kutusu (cerceve altina dengeli yerlesir)
    const legY = Math.round(py + 28);
    const legH = 204;
    g.group('gosterim_lejanti', (lg) => {
      lg.rect('zemin', {
        x: lx,
        y: legY,
        w: lw,
        h: legH,
        r: RADIUS.paper,
        fill: COLORS.paper,
        stroke: COLORS.lineDark,
        strokeWidth: 1,
      });
      lg.text('baslik', {
        text: 'GÖSTERİM / LEJANT',
        x: lx + 18,
        y: legY + 16,
        w: lw - 36,
        size: 11,
        lineHeight: 14,
        weight: 'bold',
        family: 'mono',
        tracking: 30,
        color: COLORS.inkSecondary,
      });

      // Dolu kutu ornegi
      lg.rect('ornek_dolu', {
        x: lx + 18,
        y: legY + 44,
        w: 44,
        h: 24,
        r: RADIUS.paper,
        fill: COLORS.ink,
      });
      lg.text('aciklama_dolu', {
        text: 'Tasarlanan web sayfası (3 sayfa: Ana Sayfa, Kardiyoloji, İletişim)',
        x: lx + 74,
        y: legY + 42,
        w: lw - 92,
        size: 12.5,
        lineHeight: 17,
        weight: 'semibold',
        color: COLORS.ink,
      });

      // Kesik cizgili kutu ornegi
      lg.rect('ornek_cizgili', {
        x: lx + 18,
        y: legY + 86,
        w: 44,
        h: 24,
        r: RADIUS.paper,
        fill: COLORS.paper,
        stroke: COLORS.lineDark,
        strokeWidth: 1.2,
        dash: [6, 4],
      });
      lg.text('aciklama_cizgili', {
        text: 'Bilgi mimarisinde yer alan, bu teslimde çizilmeyen sayfa',
        x: lx + 74,
        y: legY + 84,
        w: lw - 92,
        size: 12.5,
        lineHeight: 17,
        color: COLORS.inkSecondary,
      });

      // Kat renk rozetleri
      lg.line('lejant_ayirici', {
        x1: lx + 18,
        y1: legY + 128.5,
        x2: lx + lw - 18,
        y2: legY + 128.5,
        stroke: COLORS.line,
        strokeWidth: 1,
      });
      lg.text('kat_baslik', {
        text: 'KAT RENK KODLARI (BÖLÜM ŞERİTLERİ)',
        x: lx + 18,
        y: legY + 138,
        w: lw - 36,
        size: 10,
        lineHeight: 14,
        weight: 'bold',
        family: 'mono',
        tracking: 25,
        color: COLORS.inkSecondary,
      });
      ['Z', 'K1', 'K2', 'K3'].forEach((code, i) => {
        const bx = lx + 18 + i * 102;
        lg.akilli(`rozet_${code}`, katRozeti({ kat: code, w: 30, h: 24 }), { x: bx, y: legY + 162 });
        lg.text(`etiket_${code}`, {
          text: FLOORS[code].label,
          x: bx + 36,
          y: legY + 162,
          w: 62,
          h: 24,
          size: 12,
          lineHeight: 16,
          color: COLORS.ink,
          valign: 'middle',
        });
      });
    });

    // Dikey bolge ayiricisi
    g.line('panel_ayirici', {
      x1: 516.5,
      y1: 112,
      x2: 516.5,
      y2: 1148,
      stroke: COLORS.lineStrong,
      strokeWidth: 1,
    });
  }, { layerColor: 'yellow' });

  // =========================================================================
  // 03. SAG PANEL — HIYERARSI SEMASI (x: 546..1872, w: 1326)
  // =========================================================================
  doc.section('03_hiyerarsi_semasi', (g) => {
    const rx = 546;
    const rw = 1326;

    g.text('bolum_etiket', {
      text: '02 / SAYFA HİYERARŞİSİ ŞEMASI',
      x: rx,
      y: 112,
      w: 500,
      size: 11.5,
      lineHeight: 15,
      weight: 'bold',
      family: 'mono',
      tracking: 30,
      color: COLORS.ink,
    });
    g.text('kapsam_ozeti', {
      text: '3 DOLU KUTU (TASARLANDI) · 13 ÇİZGİLİ KUTU · 9 BÖLÜM / 4 KAT',
      x: rx + rw - 520,
      y: 112,
      w: 520,
      size: 11,
      lineHeight: 15,
      family: 'mono',
      color: COLORS.inkSecondary,
      align: 'right',
    });

    // Kok dugum: Ana Sayfa (DOLU — tasarlanan sayfa 1/3)
    const rootW = 360;
    const rootH = 82;
    const rootX = rx + Math.round((rw - rootW) / 2); // 1029
    const rootY = 152;
    const rootCx = rootX + rootW / 2; // 1209

    // Seviye 1: 6 ana dal (w = 204, gap = 20 -> 6*204 + 5*20 = 1324)
    const l1Y = 296;
    const l1H = 88;
    const l1W = 204;
    const l1Gap = 20;
    const l1Nodes = [
      { slug: 'bolumler', title: 'Bölümler', subtitle: '9 bölüm · katlara göre', filled: false },
      { slug: 'hekimler', title: 'Hekimler', subtitle: 'Çalışma günleri · Oda', filled: false },
      { slug: 'yol_bulma', title: 'Binada Yol Bulma', subtitle: '3D kesit · Kat rotaları', filled: false },
      { slug: 'sonuc_sorgula', title: 'Sonuç Sorgula', subtitle: 'Tahlil belgesi · PDF', filled: false },
      { slug: 'iletisim', title: 'İletişim', subtitle: 'Saatler · Kroki · Form', tag: 'TASARLANDI · 03', filled: true },
      { slug: 'randevu_al', title: 'Randevu Al', subtitle: 'Bölüm · Saat · Onay', filled: false },
    ].map((node, i) => {
      const x = rx + i * (l1W + l1Gap);
      return { ...node, x, cx: x + l1W / 2 };
    });

    // Seviye 2: 4 kat sutunu (w = 314, gap = 23 -> 4*314 + 3*23 = 1325)
    const floorCols = [
      {
        code: 'Z',
        title: 'Zemin Kat',
        depts: [
          { slug: 'laboratuvar', title: 'Kan Alma / Laboratuvar', subtitle: 'Oda Z04 · 08:00–11:00', filled: false },
        ],
        extraNote: 'Ortak alanlar: Danışma ve Kayıt (Z01)\nBekleme Salonu · Düz ayak giriş',
      },
      {
        code: 'K1',
        title: '1. Kat',
        depts: [
          { slug: 'dahiliye', title: 'Dahiliye', subtitle: 'Oda 101–103 · Uzm. Dr. A. Yılmaz', filled: false },
          { slug: 'kadin_hast', title: 'Kadın Hastalıkları', subtitle: 'Oda 106 · Op. Dr. Z. Arslan', filled: false },
          { slug: 'goz', title: 'Göz Hastalıkları', subtitle: 'Oda 108 · Op. Dr. B. Demir', filled: false },
        ],
      },
      {
        code: 'K2',
        title: '2. Kat',
        depts: [
          {
            slug: 'kardiyoloji',
            title: 'Kardiyoloji',
            subtitle: 'Oda 204–205 · Uzm. Dr. M. Özkan',
            tag: 'TASARLANDI · 02',
            filled: true,
          },
          { slug: 'cocuk_sagligi', title: 'Çocuk Sağlığı', subtitle: 'Oda 208–209 · Uzm. Dr. E. Çelik', filled: false },
          { slug: 'dermatoloji', title: 'Dermatoloji', subtitle: 'Oda 211 · Uzm. Dr. D. Aydın', filled: false },
        ],
      },
      {
        code: 'K3',
        title: '3. Kat',
        depts: [
          { slug: 'goruntuleme', title: 'Görüntüleme (Röntgen / USG)', subtitle: 'Oda 301–303 · Uzm. Dr. H. Koç', filled: false },
          { slug: 'fizik_tedavi', title: 'Fizik Tedavi', subtitle: 'Oda 306 · Uzm. Dr. A. Şahin', filled: false },
        ],
      },
    ];

    const colW = 314;
    const colGap = 23;
    const floorHeadY = 470;
    const floorHeadH = 44;
    const deptStartY = 532;
    const deptH = 82;
    const deptGap = 16;

    // 1) Baglanti cizgileri (en altta cizilsin diye once eklenir)
    g.group('baglanti_cizgileri', (cg) => {
      const trunkY = 264;
      // Kok -> yatay ana hat
      cg.line('kok_dikey', { x1: rootCx, y1: rootY + rootH, x2: rootCx, y2: trunkY, stroke: COLORS.ink, strokeWidth: 1.5 });
      cg.line('seviye1_yatay', {
        x1: l1Nodes[0].cx,
        y1: trunkY,
        x2: l1Nodes[l1Nodes.length - 1].cx,
        y2: trunkY,
        stroke: COLORS.ink,
        strokeWidth: 1.5,
      });
      l1Nodes.forEach((n) => {
        cg.line(`dal_${n.slug}`, { x1: n.cx, y1: trunkY, x2: n.cx, y2: l1Y, stroke: COLORS.ink, strokeWidth: 1.5 });
      });

      // Bolumler -> 4 kat kolonu baglantisi
      const bolCx = l1Nodes[0].cx;
      const floorRailY = 432;
      const firstFloorCx = rx + colW / 2;
      const lastFloorCx = rx + 3 * (colW + colGap) + colW / 2;

      cg.line('bolumler_dikey', { x1: bolCx, y1: l1Y + l1H, x2: bolCx, y2: floorRailY, stroke: COLORS.ink, strokeWidth: 1.5 });
      cg.line('katlar_yatay', { x1: Math.min(bolCx, firstFloorCx), y1: floorRailY, x2: lastFloorCx, y2: floorRailY, stroke: COLORS.ink, strokeWidth: 1.5 });

      floorCols.forEach((fc, idx) => {
        const fx = rx + idx * (colW + colGap);
        const fCx = fx + colW / 2;
        cg.line(`kat_dal_${fc.code}`, { x1: fCx, y1: floorRailY, x2: fCx, y2: floorHeadY, stroke: COLORS.ink, strokeWidth: 1.5 });

        // Kat basligindan her bolum kutusuna dikey sol ray
        const railX = fx + 12;
        const lastDeptMidY = deptStartY + (fc.depts.length - 1) * (deptH + deptGap) + deptH / 2;
        cg.line(`kat_ray_${fc.code}`, {
          x1: railX,
          y1: floorHeadY + floorHeadH,
          x2: railX,
          y2: lastDeptMidY,
          stroke: COLORS.lineDark,
          strokeWidth: 1.2,
        });
        fc.depts.forEach((d, di) => {
          const midY = deptStartY + di * (deptH + deptGap) + deptH / 2;
          cg.line(`bolum_bag_${d.slug}`, {
            x1: railX,
            y1: midY,
            x2: fx + 26,
            y2: midY,
            stroke: COLORS.lineDark,
            strokeWidth: 1.2,
          });
        });
      });
    }, { opened: false });

    // 2) Kok dugum
    drawNodeBox(g, 'ana_sayfa', {
      x: rootX,
      y: rootY,
      w: rootW,
      h: rootH,
      tag: 'TASARLANDI · 01 · web.psd',
      title: 'Ana Sayfa',
      subtitle: '3D Bina Kesiti · Bugün Tablosu · Yol · Sonuç · Hekimler',
      filled: true,
    });

    // 3) Seviye 1 dugumleri
    g.group('seviye_1_sayfalar', (s1) => {
      l1Nodes.forEach((n) => {
        drawNodeBox(s1, n.slug, {
          x: n.x,
          y: l1Y,
          w: l1W,
          h: l1H,
          tag: n.tag || null,
          title: n.title,
          subtitle: n.subtitle,
          filled: n.filled,
        });
      });
    });

    // 4) Seviye 2: 9 bolum katlara gore
    g.group('bolumler_katlara_gore', (bg) => {
      floorCols.forEach((fc, idx) => {
        const fx = rx + idx * (colW + colGap);
        const floor = FLOORS[fc.code];

        bg.group(`kat_grubu_${fc.code}`, (fg) => {
          // Kat baslik seridi
          fg.rect('kat_baslik_kutu', {
            x: fx,
            y: floorHeadY,
            w: colW,
            h: floorHeadH,
            r: RADIUS.paper,
            fill: COLORS.paper,
            stroke: COLORS.lineDark,
            strokeWidth: 1,
          });
          fg.rect('kat_ust_serit', {
            x: fx,
            y: floorHeadY,
            w: colW,
            h: 4,
            r: [RADIUS.paper, RADIUS.paper, 0, 0],
            fill: floor.color,
          });
          fg.akilli(`kat_rozeti_${fc.code}`, katRozeti({ kat: fc.code, w: 30, h: 24 }), {
            x: fx + 10,
            y: floorHeadY + 12,
          });
          fg.text('kat_baslik_yazi', {
            text: `${fc.title} (${fc.depts.length} bölüm)`,
            x: fx + 48,
            y: floorHeadY + 4,
            w: colW - 58,
            h: floorHeadH - 4,
            size: 13.5,
            lineHeight: 18,
            weight: 'bold',
            family: 'display',
            color: COLORS.ink,
            valign: 'middle',
          });

          // Bolum kutulari (soldan 26 px iceride, ray baglantili)
          fc.depts.forEach((d, di) => {
            const dy = deptStartY + di * (deptH + deptGap);
            drawNodeBox(fg, d.slug, {
              x: fx + 26,
              y: dy,
              w: colW - 26,
              h: deptH,
              tag: d.tag || null,
              title: d.title,
              subtitle: d.subtitle,
              filled: d.filled,
              floorCode: fc.code,
            });
          });

          if (fc.extraNote) {
            const noteY = deptStartY + fc.depts.length * (deptH + deptGap) + 6;
            fg.rect('ortak_alan_kutu', {
              x: fx + 26,
              y: noteY,
              w: colW - 26,
              h: 64,
              r: RADIUS.paper,
              fill: COLORS.paperAlt,
              stroke: COLORS.lineStrong,
              strokeWidth: 1,
            });
            fg.text('ortak_alan_yazi', {
              text: fc.extraNote,
              x: fx + 38,
              y: noteY,
              w: colW - 50,
              h: 64,
              size: 11.5,
              lineHeight: 17,
              color: COLORS.inkSecondary,
              valign: 'middle',
            });
          }
        });
      });
    });

    // 5) Alt serit: Mobil ekran eslestirmesi + Alt bilgi baglantilari (y: 896..1148)
    const botY = 900;
    g.line('alt_bolum_cizgi', {
      x1: rx,
      y1: botY + 0.5,
      x2: rx + rw,
      y2: botY + 0.5,
      stroke: COLORS.lineStrong,
      strokeWidth: 1,
    });

    // Sol yari: Mobil uygulama 3 ekran (x: 546..1346, w: 800)
    g.group('mobil_uygulama_eslestirme', (mg) => {
      mg.text('baslik', {
        text: 'MOBİL UYGULAMA EKRANLARI · mobil.psd (390×844)',
        x: rx,
        y: botY + 20,
        w: 760,
        size: 11,
        lineHeight: 15,
        weight: 'bold',
        family: 'mono',
        tracking: 30,
        color: COLORS.inkSecondary,
      });
      const mScreens = [
        { slug: 'mobil_ana', tag: 'TASARLANDI · M1', title: 'Mobil Ana Ekran', subtitle: 'Randevu fişi · K2 mini plan · İşlemler', filled: true },
        { slug: 'mobil_menu', tag: 'TASARLANDI · M2', title: 'Mobil Açık Menü', subtitle: 'Ana bağlantılar · Kat listesi · Tel/Randevu', filled: true },
        { slug: 'mobil_randevu', tag: 'TASARLANDI · M3', title: 'Randevu Detayı', subtitle: 'Oda 204 · 3D rota · Hazırlık · Eylemler', filled: true },
      ];
      const mw = 254;
      const mgap = 18;
      mScreens.forEach((ms, i) => {
        drawNodeBox(mg, ms.slug, {
          x: rx + i * (mw + mgap),
          y: botY + 48,
          w: mw,
          h: 92,
          tag: ms.tag,
          title: ms.title,
          subtitle: ms.subtitle,
          filled: ms.filled,
        });
      });
      mg.text('alt_not', {
        text: 'Mobil ekranlar web sitesiyle aynı kat renk kodlarını (Z, K1, K2, K3) ve aynı Smart Object bileşenlerini kullanır.',
        x: rx,
        y: botY + 156,
        w: 798,
        size: 12.5,
        lineHeight: 18,
        color: COLORS.inkSecondary,
      });
    });

    // Sag yari: Alt bilgi ve yasal sayfalar (x: 1380..1872, w: 492)
    g.group('alt_bilgi_baglantilari', (fg) => {
      const fx = 1380;
      const fw = 492;
      fg.text('baslik', {
        text: 'ALT BİLGİ VE YARDIMCI BAĞLANTILAR (ÇİZGİLİ)',
        x: fx,
        y: botY + 20,
        w: fw,
        size: 11,
        lineHeight: 15,
        weight: 'bold',
        family: 'mono',
        tracking: 30,
        color: COLORS.inkSecondary,
      });
      const aux = [
        { slug: 'kvkk', title: 'KVKK Aydınlatma Metni', x: fx, y: botY + 48, w: 238 },
        { slug: 'hasta_haklari', title: 'Hasta Hakları', x: fx + 254, y: botY + 48, w: 238 },
        { slug: 'cerez', title: 'Çerez Politikası', x: fx, y: botY + 106, w: 238 },
        { slug: 'sigorta', title: 'Anlaşmalı Sigortalar', x: fx + 254, y: botY + 106, w: 238 },
      ];
      aux.forEach((a) => {
        drawNodeBox(fg, a.slug, {
          x: a.x,
          y: a.y,
          w: a.w,
          h: 46,
          title: a.title,
          filled: false,
        });
      });
      fg.text('acil_not', {
        text: `Sabit uyarı notu: ${CLINIC.emergencyNote}`,
        x: fx,
        y: botY + 168,
        w: fw,
        size: 12,
        lineHeight: 17,
        weight: 'semibold',
        color: COLORS.emergency,
      });
    });
  }, { layerColor: 'blue' });

  return doc;
}

module.exports = { buildSiteHaritasiDoc };
