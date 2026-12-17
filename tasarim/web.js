'use strict';

const { COLORS, RADIUS, SPACE, SHADOWS, rgba } = require('./lib/tokens');
const { DocBuilder } = require('./lib/doc');

function drawSectionHeader(g, { x, y, eyebrow, title, subtitle = null, dark = false, link = null, containerRight = 1320 }) {
  g.text('ust_baslik', {
    text: eyebrow,
    x,
    y,
    size: 12,
    lineHeight: 16,
    weight: 'bold',
    color: dark ? COLORS.accentOnDark : COLORS.accentText,
    tracking: 85,
  });

  const h2 = g.text('baslik', {
    text: title,
    x,
    y: y + 24,
    w: link ? 780 : 680,
    size: 36,
    lineHeight: 44,
    weight: 'bold',
    color: dark ? COLORS.inkOnDark : COLORS.ink,
  });

  if (subtitle) {
    g.text('alt_baslik', {
      text: subtitle,
      x,
      y: h2.bottom + 10,
      w: 560,
      size: 16,
      lineHeight: 24,
      weight: 'regular',
      color: dark ? COLORS.inkOnDarkMuted : COLORS.inkSecondary,
    });
  }

  if (link) {
    const lm = g.measureText({ text: link, size: 14, lineHeight: 20, weight: 'semibold' });
    const iconSize = 16;
    const gap = 8;
    const lx = containerRight - lm.width - gap - iconSize;
    const ly = y + 36;
    g.text('link_yazi', {
      text: link,
      x: lx,
      y: ly,
      h: 24,
      size: 14,
      lineHeight: 20,
      weight: 'semibold',
      color: dark ? COLORS.inkOnDark : COLORS.primary,
      valign: 'middle',
    });
    g.icon('link_ok', {
      icon: 'arrowRight',
      x: containerRight - iconSize,
      y: ly + (24 - iconSize) / 2,
      size: iconSize,
      color: dark ? COLORS.inkOnDark : COLORS.primary,
      strokeWidth: 1.9,
    });
  }

  return h2;
}

function buildWebDoc(mobilePreviewCanvas = null) {
  const W = SPACE.webWidth;     // 1440
  const H = 4400;               // 3800-4600 araliginda
  const M = SPACE.webMargin;    // 120
  const CW = SPACE.webContainer;// 1200
  const G = SPACE.webGutter;    // 24
  const R = M + CW;             // 1320

  const doc = new DocBuilder(W, H, { background: COLORS.bg });

  // =========================================================================
  // 01. HEADER (0..88)
  // =========================================================================
  doc.section('01_header', (g) => {
    g.rect('arkaplan', { x: 0, y: 0, w: W, h: 88, fill: COLORS.bg });
    g.line('alt_cizgi', { x1: 0, y1: 87.5, x2: W, y2: 87.5, stroke: COLORS.border, strokeWidth: 1 });

    // Logo
    g.group('logo', (l) => {
      l.logoMark('logo_isareti', { x: M, y: 26, size: 36 });
      l.text('logo_yazisi', {
        text: 'Akıllı Klinik',
        x: M + 46,
        y: 26,
        h: 36,
        size: 20,
        lineHeight: 24,
        weight: 'bold',
        color: COLORS.primary,
        valign: 'middle',
      });
    });

    // Navigasyon menusu (tam ortalanmis)
    const navItems = [
      { slug: 'hizmetler', label: 'Hizmetler' },
      { slug: 'doktorlar', label: 'Doktorlar' },
      { slug: 'online_islemler', label: 'Online İşlemler' },
      { slug: 'hakkimizda', label: 'Hakkımızda' },
      { slug: 'iletisim', label: 'İletişim' },
    ];
    const navGap = 32;
    const navWidths = navItems.map((it) => g.measureText({ text: it.label, size: 14, lineHeight: 20, weight: 'semibold' }).width);
    const totalNavW = navWidths.reduce((a, b) => a + b, 0) + navGap * (navItems.length - 1);
    let nx = Math.round((W - totalNavW) / 2) - 12;

    g.group('menu', (m) => {
      navItems.forEach((it, i) => {
        m.text(`menu_${it.slug}`, {
          text: it.label,
          x: nx,
          y: 24,
          h: 40,
          size: 14,
          lineHeight: 20,
          weight: 'semibold',
          color: COLORS.ink,
          valign: 'middle',
        });
        nx += navWidths[i] + navGap;
      });
    });

    // Sag eylem butonlari
    g.button('giris_yap', {
      x: R - 138 - 12 - 108,
      y: 23,
      w: 108,
      h: 42,
      r: RADIUS.md,
      fill: COLORS.bg,
      stroke: COLORS.borderStrong,
      textColor: COLORS.ink,
      fontSize: 14,
      weight: 'semibold',
      label: 'Giriş Yap',
    });

    g.button('randevu_al', {
      x: R - 138,
      y: 23,
      w: 138,
      h: 42,
      r: RADIUS.md,
      fill: COLORS.accent,
      textColor: COLORS.white,
      fontSize: 14,
      weight: 'semibold',
      label: 'Randevu Al',
    });
  }, { layerColor: 'seafoam' });

  // =========================================================================
  // 02. HERO (88..716)
  // =========================================================================
  doc.section('02_hero', (g) => {
    // Konum rozeti
    const pillText = 'MURATPAŞA, ANTALYA · AİLE VE POLİKLİNİK';
    const pillM = g.measureText({ text: pillText, size: 11, lineHeight: 14, weight: 'bold', tracking: 65 });
    const pillW = Math.ceil(pillM.width) + 46;
    g.group('rozet_konum', (p) => {
      p.rect('arkaplan', { x: M, y: 152, w: pillW, h: 30, r: RADIUS.pill, fill: COLORS.primarySoft });
      p.icon('ikon_konum', { icon: 'mapPin', x: M + 12, y: 160, size: 14, color: COLORS.primary, strokeWidth: 2 });
      p.text('etiket', {
        text: pillText,
        x: M + 31,
        y: 152,
        h: 30,
        size: 11,
        lineHeight: 14,
        weight: 'bold',
        color: COLORS.primary,
        valign: 'middle',
        tracking: 65,
      });
    }, { opened: false });

    // Ana baslik
    const h1 = g.text('baslik_hero', {
      text: 'Sağlığınız için sakin, hızlı ve akıllı bir klinik.',
      x: M,
      y: 204,
      w: 560,
      size: 52,
      lineHeight: 60,
      weight: 'bold',
      color: COLORS.ink,
    });

    // Kisa aciklama
    const lead = g.text('aciklama_hero', {
      text: 'Antalya’da uzman hekim kadromuzla yüz yüze muayene olun; online randevu, tahlil sonuçları, e-reçete ve görüntülü görüşmeyi tek yerden takip edin.',
      x: M,
      y: h1.bottom + 20,
      w: 504,
      size: 17,
      lineHeight: 28,
      weight: 'regular',
      color: COLORS.inkSecondary,
    });

    // Butonlar
    const btnY = lead.bottom + 28;
    g.button('hemen_randevu_al', {
      x: M,
      y: btnY,
      w: 210,
      h: 52,
      r: 14,
      fill: COLORS.accent,
      textColor: COLORS.white,
      fontSize: 15,
      weight: 'semibold',
      icon: 'arrowRight',
      iconSize: 17,
      iconPosition: 'right',
      iconGap: 8,
      label: 'Hemen Randevu Al',
    });

    g.button('online_islemler', {
      x: M + 224,
      y: btnY,
      w: 180,
      h: 52,
      r: 14,
      fill: COLORS.surface,
      stroke: COLORS.borderStrong,
      textColor: COLORS.primary,
      fontSize: 15,
      weight: 'semibold',
      label: 'Online İşlemler',
    });

    // Kisa guven notu
    const trustY = btnY + 74;
    g.icon('ikon_guven', { icon: 'shield', x: M, y: trustY + 2, size: 16, color: COLORS.primary, strokeWidth: 1.9 });
    g.text('not_guven', {
      text: 'SGK anlaşmalı  ·  Pzt–Cmt 08:00–20:00  ·  Aynı gün sonuç',
      x: M + 24,
      y: trustY,
      h: 20,
      size: 13.5,
      lineHeight: 20,
      weight: 'regular',
      color: COLORS.inkSecondary,
      valign: 'middle',
    });

    // Sag fotograf yer tutucusu
    g.photoPlaceholder('hero_klinik', {
      x: 756,
      y: 132,
      w: 564,
      h: 520,
      r: RADIUS.xl,
      fill: COLORS.surfaceTint,
      border: '#CCD8D4',
      icon: 'image',
      iconSize: 32,
      label: 'Fotoğraf',
      sublabel: 'Klinik karşılama alanı · 564 × 520 px',
    });

    // Ust-sag kucuk goruntulu muayene bilgi karti
    g.group('kart_goruntulu_muayene', (c) => {
      c.rect('arkaplan', {
        x: 1086,
        y: 156,
        w: 210,
        h: 64,
        r: 16,
        fill: COLORS.primary,
        shadow: SHADOWS.float,
      });
      c.rect('ikon_kutusu', {
        x: 1100,
        y: 170,
        w: 36,
        h: 36,
        r: 10,
        fill: rgba(COLORS.white, 0.12),
      });
      c.icon('ikon_video', {
        icon: 'video',
        x: 1109,
        y: 179,
        size: 18,
        color: COLORS.accentOnDark,
        strokeWidth: 1.9,
      });
      c.text('baslik', {
        text: 'Görüntülü Muayene',
        x: 1146,
        y: 171,
        size: 12.5,
        lineHeight: 16,
        weight: 'semibold',
        color: COLORS.white,
      });
      c.text('alt_baslik', {
        text: 'Bugün 6 uygun saat',
        x: 1146,
        y: 189,
        size: 11,
        lineHeight: 15,
        weight: 'regular',
        color: COLORS.inkOnDarkMuted,
      });
    });

    // Alt-sol uzerine binen bekleme suresi bilgi karti
    g.group('kart_bekleme_suresi', (c) => {
      const kx = 712;
      const ky = 508;
      c.rect('arkaplan', {
        x: kx,
        y: ky,
        w: 296,
        h: 120,
        r: RADIUS.lg,
        fill: COLORS.surface,
        stroke: COLORS.border,
        strokeWidth: 1,
        shadow: SHADOWS.float,
      });
      c.circle('durum_noktasi', {
        cx: kx + 24,
        cy: ky + 27,
        r: 4.5,
        fill: COLORS.ok,
      });
      c.text('etiket', {
        text: 'BUGÜNKÜ BEKLEME SÜRESİ',
        x: kx + 36,
        y: ky + 19,
        h: 16,
        size: 10.5,
        lineHeight: 14,
        weight: 'bold',
        color: COLORS.ok,
        valign: 'middle',
        tracking: 60,
      });
      const statRes = c.text('deger', {
        text: '~12 dk',
        x: kx + 20,
        y: ky + 43,
        size: 32,
        lineHeight: 38,
        weight: 'bold',
        color: COLORS.primary,
      });
      c.text('birim', {
        text: 'ortalama',
        x: kx + 20 + Math.ceil(statRes.width) + 10,
        y: ky + 58,
        size: 13.5,
        lineHeight: 18,
        weight: 'regular',
        color: COLORS.inkMuted,
      });
      c.text('aciklama', {
        text: '14 aktif oda · Canlı sıra takibi açık',
        x: kx + 20,
        y: ky + 87,
        size: 12,
        lineHeight: 16,
        weight: 'regular',
        color: COLORS.inkSecondary,
      });
    });
  }, { layerColor: 'green' });

  // =========================================================================
  // 03. HIZLI RANDEVU ARAMA CUBUGU (716..848)
  // =========================================================================
  doc.section('03_hizli_randevu', (g) => {
    const by = 724;
    const bh = 100;
    g.rect('cubuk_arkaplan', {
      x: M,
      y: by,
      w: CW,
      h: bh,
      r: RADIUS.lg,
      fill: COLORS.surface,
      stroke: COLORS.border,
      strokeWidth: 1,
      shadow: SHADOWS.card,
    });

    const fields = [
      { slug: 'bolum', x: M + 28, w: 316, label: 'BÖLÜM', value: 'Dahiliye (İç Hastalıkları)', icon: 'chevronDown' },
      { slug: 'doktor', x: M + 376, w: 316, label: 'DOKTOR', value: 'Tüm uzman hekimler', icon: 'chevronDown' },
      { slug: 'tarih', x: M + 724, w: 248, label: 'TARİH', value: 'Yarın, 18 Aralık', icon: 'calendar' },
    ];

    fields.forEach((f, idx) => {
      g.group(`alan_${f.slug}`, (a) => {
        a.text('etiket', {
          text: f.label,
          x: f.x,
          y: by + 24,
          size: 10.5,
          lineHeight: 14,
          weight: 'bold',
          color: COLORS.inkMuted,
          tracking: 70,
        });
        a.text('deger', {
          text: f.value,
          x: f.x,
          y: by + 45,
          w: f.w - 28,
          size: 15,
          lineHeight: 22,
          weight: 'semibold',
          color: COLORS.ink,
          maxLines: 1,
        });
        a.icon('ikon', {
          icon: f.icon,
          x: f.x + f.w - 18,
          y: by + 47,
          size: 18,
          color: COLORS.inkMuted,
          strokeWidth: 1.8,
        });
      });

      if (idx < fields.length - 1) {
        const lx = f.x + f.w + 16;
        g.line(`ayirici_${idx + 1}`, {
          x1: lx,
          y1: by + 24,
          x2: lx,
          y2: by + bh - 24,
          stroke: COLORS.border,
          strokeWidth: 1,
        });
      }
    });

    g.button('randevu_ara', {
      x: R - 24 - 176,
      y: by + 22,
      w: 176,
      h: 56,
      r: 14,
      fill: COLORS.primary,
      textColor: COLORS.white,
      fontSize: 15,
      weight: 'semibold',
      icon: 'search',
      iconSize: 17,
      iconGap: 8,
      label: 'Randevu Ara',
    });
  });

  // =========================================================================
  // 04. HIZMETLER / BOLUMLER (848..1480)
  // =========================================================================
  doc.section('04_hizmetler', (g) => {
    drawSectionHeader(g, {
      x: M,
      y: 912,
      eyebrow: 'POLİKLİNİK BÖLÜMLERİMİZ',
      title: 'İhtiyacınız olan bakım, tek çatı altında.',
      link: 'Tüm bölümleri incele',
      containerRight: R,
    });

    const services = [
      {
        slug: 'dahiliye',
        icon: 'stethoscope',
        title: 'Dahiliye',
        desc: 'Genel sağlık kontrolleri, kronik hastalık takibi ve ayrıntılı kan tahlili değerlendirmeleri.',
      },
      {
        slug: 'kardiyoloji',
        icon: 'heart',
        title: 'Kardiyoloji',
        desc: 'EKG, efor testi, tansiyon takibi ve koruyucu kalp-damar sağlığı muayeneleri.',
      },
      {
        slug: 'cocuk_sagligi',
        icon: 'baby',
        title: 'Çocuk Sağlığı',
        desc: 'Yenidoğandan ergenliğe gelişim takibi, aşı planlaması ve çocuk hastalıkları tedavisi.',
      },
      {
        slug: 'goz_hastaliklari',
        icon: 'eye',
        title: 'Göz Hastalıkları',
        desc: 'Bilgisayarlı görme muayenesi, göz tansiyonu ölçümü ve kontakt lens danışmanlığı.',
      },
      {
        slug: 'dermatoloji',
        icon: 'leaf',
        title: 'Dermatoloji',
        desc: 'Cilt, saç ve tırnak hastalıkları, alerji testleri ve düzenli ben kontrolleri.',
      },
      {
        slug: 'laboratuvar',
        icon: 'flask',
        title: 'Laboratuvar',
        desc: 'Klinik içi kan ve biyokimya analizleri; sonuçlarınız aynı gün uygulamada.',
      },
    ];

    const colW = (CW - G * 2) / 3; // 384
    const cardH = 192;
    const startY = 1020;

    services.forEach((srv, i) => {
      const col = i % 3;
      const row = Math.floor(i / 3);
      const sx = M + col * (colW + G);
      const sy = startY + row * (cardH + G);

      g.group(`kart_${srv.slug}`, (c) => {
        c.rect('arkaplan', {
          x: sx,
          y: sy,
          w: colW,
          h: cardH,
          r: RADIUS.lg,
          fill: COLORS.surface,
          stroke: COLORS.border,
          strokeWidth: 1,
        });
        c.rect('ikon_kutusu', {
          x: sx + 24,
          y: sy + 24,
          w: 44,
          h: 44,
          r: RADIUS.md,
          fill: COLORS.primarySoft,
        });
        c.icon('ikon', {
          icon: srv.icon,
          x: sx + 35,
          y: sy + 35,
          size: 22,
          color: COLORS.primary,
          strokeWidth: 1.85,
        });
        c.text('baslik', {
          text: srv.title,
          x: sx + 24,
          y: sy + 82,
          w: colW - 48,
          size: 19,
          lineHeight: 26,
          weight: 'semibold',
          color: COLORS.ink,
        });
        c.text('aciklama', {
          text: srv.desc,
          x: sx + 24,
          y: sy + 112,
          w: colW - 48,
          size: 14,
          lineHeight: 21,
          weight: 'regular',
          color: COLORS.inkSecondary,
          maxLines: 2,
        });
        const ld = c.text('link_detay', {
          text: 'Detaylı bilgi',
          x: sx + 24,
          y: sy + 158,
          h: 20,
          size: 13,
          lineHeight: 18,
          weight: 'semibold',
          color: COLORS.primary,
          valign: 'middle',
        });
        c.icon('link_ok', {
          icon: 'arrowRight',
          x: sx + 24 + Math.ceil(ld.width) + 7,
          y: sy + 161,
          size: 14,
          color: COLORS.primary,
          strokeWidth: 1.9,
        });
      }, { opened: false });
    });
  });

  // =========================================================================
  // 05. NASIL CALISIR (1480..1916)
  // =========================================================================
  doc.section('05_nasil_calisir', (g) => {
    const sy = 1480;
    const sh = 436;
    g.rect('arkaplan', { x: 0, y: sy, w: W, h: sh, fill: COLORS.bgAlt });
    g.line('ust_cizgi', { x1: 0, y1: sy + 0.5, x2: W, y2: sy + 0.5, stroke: COLORS.border });
    g.line('alt_cizgi', { x1: 0, y1: sy + sh - 0.5, x2: W, y2: sy + sh - 0.5, stroke: COLORS.border });

    drawSectionHeader(g, {
      x: M,
      y: sy + 60,
      eyebrow: 'NASIL ÇALIŞIR?',
      title: 'Dört adımda zahmetsiz muayene.',
    });

    // Adim kartlarini birbirine baglayan kesikli cizgi
    g.line('baglanti_cizgisi', {
      x1: M + 140,
      y1: sy + 206,
      x2: R - 140,
      y2: sy + 206,
      stroke: COLORS.borderStrong,
      strokeWidth: 1.5,
      dash: [6, 6],
    });

    const steps = [
      {
        num: '01',
        slug: 'randevu_sec',
        title: 'Randevunu Seç',
        desc: 'Webden veya uygulamadan bölüm, doktor ve uygun saati saniyeler içinde belirle.',
      },
      {
        num: '02',
        slug: 'sira_takip',
        title: 'Sıranı Takip Et',
        desc: 'Kliniğe gelmeden tahmini bekleme süreni gör, bekleme salonunda vakit kaybetme.',
      },
      {
        num: '03',
        slug: 'muayene_ol',
        title: 'Muayene Ol',
        desc: 'Antalya polikliniğimizde yüz yüze ya da evinden görüntülü görüşmeyle hekiminle buluş.',
      },
      {
        num: '04',
        slug: 'sonuc_gor',
        title: 'Sonucunu Gör',
        desc: 'Tahlil sonuçların, e-reçeten ve ilaç hatırlatmaların otomatik olarak telefonuna gelsin.',
      },
    ];

    const colW = (CW - G * 3) / 4; // 282
    const cardY = sy + 168;
    const cardH = 204;

    steps.forEach((st, i) => {
      const x = M + i * (colW + G);
      g.group(`adim_${st.num}_${st.slug}`, (c) => {
        c.rect('kart', {
          x,
          y: cardY,
          w: colW,
          h: cardH,
          r: 16,
          fill: COLORS.surface,
          stroke: COLORS.border,
          strokeWidth: 1,
        });
        c.rect('numara_kutusu', {
          x: x + 22,
          y: cardY + 22,
          w: 40,
          h: 40,
          r: 10,
          fill: i === 0 ? COLORS.accent : COLORS.primary,
        });
        c.text('numara', {
          text: st.num,
          x: x + 22,
          y: cardY + 22,
          w: 40,
          h: 40,
          size: 14,
          lineHeight: 16,
          weight: 'bold',
          color: COLORS.white,
          align: 'center',
          valign: 'middle',
        });
        c.text('baslik', {
          text: st.title,
          x: x + 22,
          y: cardY + 78,
          w: colW - 44,
          size: 18,
          lineHeight: 24,
          weight: 'semibold',
          color: COLORS.ink,
        });
        c.text('aciklama', {
          text: st.desc,
          x: x + 22,
          y: cardY + 108,
          w: colW - 44,
          size: 13.5,
          lineHeight: 21,
          weight: 'regular',
          color: COLORS.inkSecondary,
        });
      }, { opened: false });
    });
  }, { layerColor: 'yellow' });

  // =========================================================================
  // 06. DIJITAL OZELLIKLER & MOBIL UYGULAMA (1916..2564)
  // =========================================================================
  doc.section('06_dijital_mobil', (g) => {
    const bx = 80;
    const by = 1972;
    const bw = 1280;
    const bh = 536;

    g.rect('kapsayici_kart', {
      x: bx,
      y: by,
      w: bw,
      h: bh,
      r: RADIUS.xl,
      fill: COLORS.primary,
    });

    // Sol kolon: baslik + 6 dijital ozellik + magaza butonlari
    drawSectionHeader(g, {
      x: bx + 68,
      y: by + 56,
      eyebrow: 'AKILLI KLİNİK MOBİL',
      title: 'Tüm sağlık kayıtlarınız\ncebinizde, düzenli.',
      dark: true,
    });

    const features = [
      { slug: 'online_randevu', icon: 'calendar', title: 'Online Randevu', desc: '7/24 anında oluştur ve değiştir' },
      { slug: 'tahlil_sonuclari', icon: 'flask', title: 'Tahlil Sonuçları', desc: 'PDF ve geçmiş karşılaştırma' },
      { slug: 'e_recete', icon: 'fileText', title: 'E-Reçete', desc: 'Reçete kodları tek ekranda' },
      { slug: 'ilac_hatirlatici', icon: 'pill', title: 'İlaç Hatırlatıcı', desc: 'Saatinde nazik bildirimler' },
      { slug: 'goruntulu_gorusme', icon: 'video', title: 'Görüntülü Görüşme', desc: 'Evden güvenli kontrol muayenesi' },
      { slug: 'sira_takibi', icon: 'ticket', title: 'Canlı Sıra Takibi', desc: 'Kalan kişi ve tahmini süre' },
    ];

    const fx0 = bx + 68;
    const fy0 = by + 196;
    const fColW = 290;
    const fGapX = 24;
    const fRowH = 74;

    features.forEach((ft, i) => {
      const col = i % 2;
      const row = Math.floor(i / 2);
      const fx = fx0 + col * (fColW + fGapX);
      const fy = fy0 + row * fRowH;

      g.group(`ozellik_${ft.slug}`, (f) => {
        f.rect('ikon_kutusu', {
          x: fx,
          y: fy + 2,
          w: 38,
          h: 38,
          r: 10,
          fill: rgba(COLORS.white, 0.1),
        });
        f.icon('ikon', {
          icon: ft.icon,
          x: fx + 9.5,
          y: fy + 11.5,
          size: 19,
          color: COLORS.accentOnDark,
          strokeWidth: 1.85,
        });
        f.text('baslik', {
          text: ft.title,
          x: fx + 50,
          y: fy,
          size: 15,
          lineHeight: 20,
          weight: 'semibold',
          color: COLORS.white,
        });
        f.text('aciklama', {
          text: ft.desc,
          x: fx + 50,
          y: fy + 22,
          size: 13,
          lineHeight: 18,
          weight: 'regular',
          color: COLORS.inkOnDarkMuted,
        });
      }, { opened: false });
    });

    // Magaza butonlari
    g.button('app_store', {
      x: fx0,
      y: by + 436,
      w: 184,
      h: 48,
      r: RADIUS.md,
      fill: COLORS.primaryDark,
      stroke: rgba(COLORS.white, 0.22),
      textColor: COLORS.white,
      fontSize: 13.5,
      weight: 'semibold',
      icon: 'download',
      iconSize: 16,
      label: 'App Store’dan İndir',
    });

    g.button('google_play', {
      x: fx0 + 198,
      y: by + 436,
      w: 188,
      h: 48,
      r: RADIUS.md,
      fill: COLORS.primaryDark,
      stroke: rgba(COLORS.white, 0.22),
      textColor: COLORS.white,
      fontSize: 13.5,
      weight: 'semibold',
      icon: 'smartphone',
      iconSize: 16,
      label: 'Google Play’den Al',
    });

    // Sag kolon: telefon cercevesi (icinde gercek mobil ekran onizlemesi)
    const screenH = 459;
    const screenW = Math.round((screenH * SPACE.mobileWidth) / SPACE.mobileHeight); // 212
    const bezel = 10;
    const phoneW = screenW + bezel * 2; // 232
    const phoneH = screenH + bezel * 2; // 479
    const phoneX = 948;
    const phoneY = by + Math.round((bh - phoneH) / 2);

    g.group('telefon_cercevesi', (p) => {
      // Arka ince dekoratif cerceve (parlama yok, yalniz mimari cizgi)
      p.rect('arka_cerceve', {
        x: phoneX - 24,
        y: phoneY + 24,
        w: phoneW + 48,
        h: phoneH - 48,
        r: 40,
        stroke: rgba(COLORS.white, 0.14),
        strokeWidth: 1,
      });

      // Yan tuslar
      p.rect('tus_guc', {
        x: phoneX + phoneW - 1,
        y: phoneY + 124,
        w: 3.5,
        h: 52,
        r: 2,
        fill: COLORS.phoneRim,
      });
      p.rect('tus_ses_ust', {
        x: phoneX - 2.5,
        y: phoneY + 104,
        w: 3.5,
        h: 34,
        r: 2,
        fill: COLORS.phoneRim,
      });
      p.rect('tus_ses_alt', {
        x: phoneX - 2.5,
        y: phoneY + 148,
        w: 3.5,
        h: 34,
        r: 2,
        fill: COLORS.phoneRim,
      });

      // Govde
      p.rect('govde', {
        x: phoneX,
        y: phoneY,
        w: phoneW,
        h: phoneH,
        r: 36,
        fill: COLORS.phoneBody,
        stroke: COLORS.phoneRim,
        strokeWidth: 2,
        shadow: SHADOWS.phone,
      });

      // Ekran
      if (mobilePreviewCanvas) {
        p.imageCanvas('ekran_mobil_onizleme', {
          x: phoneX + bezel,
          y: phoneY + bezel,
          w: screenW,
          h: screenH,
          r: 27,
          source: mobilePreviewCanvas,
        });
      } else {
        p.rect('ekran_yer_tutucu', {
          x: phoneX + bezel,
          y: phoneY + bezel,
          w: screenW,
          h: screenH,
          r: 27,
          fill: COLORS.bg,
        });
      }

      // Ince ic ekran cercevesi
      p.rect('ekran_kenarligi', {
        x: phoneX + bezel,
        y: phoneY + bezel,
        w: screenW,
        h: screenH,
        r: 27,
        stroke: rgba(COLORS.white, 0.08),
        strokeWidth: 1,
      });
    });
  }, { layerColor: 'blue' });

  // =========================================================================
  // 07. DOKTORLAR (2564..3108)
  // =========================================================================
  doc.section('07_doktorlar', (g) => {
    drawSectionHeader(g, {
      x: M,
      y: 2620,
      eyebrow: 'HEKİM KADROMUZ',
      title: 'Alanında deneyimli, sizi dinleyen doktorlar.',
      link: 'Tüm hekimlerimiz',
      containerRight: R,
    });

    const doctors = [
      { slug: 'dr_selin', name: 'Uzm. Dr. Selin Kaya', dept: 'Kardiyoloji', exp: '14 yıl deneyim · Akdeniz Üni.', tone: COLORS.surfaceTint },
      { slug: 'dr_mehmet', name: 'Uzm. Dr. Mehmet Arslan', dept: 'Dahiliye', exp: '18 yıl deneyim · Ege Üni.', tone: COLORS.surfaceSand },
      { slug: 'dr_elif', name: 'Uzm. Dr. Elif Demir', dept: 'Çocuk Sağlığı', exp: '11 yıl deneyim · Hacettepe Üni.', tone: COLORS.surfaceTint },
      { slug: 'dr_kerem', name: 'Op. Dr. Kerem Yılmaz', dept: 'Göz Hastalıkları', exp: '15 yıl deneyim · İstanbul Üni.', tone: COLORS.surfaceSand },
    ];

    const colW = (CW - G * 3) / 4; // 282
    const cardH = 336;
    const cardY = 2720;

    doctors.forEach((dr, i) => {
      const dx = M + i * (colW + G);
      g.group(`kart_${dr.slug}`, (c) => {
        c.rect('arkaplan', {
          x: dx,
          y: cardY,
          w: colW,
          h: cardH,
          r: RADIUS.lg,
          fill: COLORS.surface,
          stroke: COLORS.border,
          strokeWidth: 1,
        });
        c.photoPlaceholder(dr.slug, {
          x: dx + 1,
          y: cardY + 1,
          w: colW - 2,
          h: 222,
          r: [19, 19, 0, 0],
          fill: dr.tone,
          border: null,
          icon: 'user',
          iconSize: 28,
          label: 'Fotoğraf',
          sublabel: '280 × 222 px',
        });
        c.text('ad_soyad', {
          text: dr.name,
          x: dx + 18,
          y: cardY + 240,
          w: colW - 36,
          size: 16.5,
          lineHeight: 22,
          weight: 'bold',
          color: COLORS.ink,
          maxLines: 1,
        });
        c.text('bolum', {
          text: dr.dept,
          x: dx + 18,
          y: cardY + 266,
          w: colW - 36,
          size: 13.5,
          lineHeight: 18,
          weight: 'semibold',
          color: COLORS.primary,
        });
        c.text('deneyim', {
          text: dr.exp,
          x: dx + 18,
          y: cardY + 290,
          w: colW - 36,
          size: 12,
          lineHeight: 16,
          weight: 'regular',
          color: COLORS.inkMuted,
        });
      }, { opened: false });
    });
  });

  // =========================================================================
  // 08. RAKAMLAR / GUVEN BANDI (3108..3304)
  // =========================================================================
  doc.section('08_rakamlar', (g) => {
    const sy = 3108;
    const sh = 196;
    g.rect('arkaplan', { x: 0, y: sy, w: W, h: sh, fill: COLORS.bgAlt });
    g.line('ust_cizgi', { x1: 0, y1: sy + 0.5, x2: W, y2: sy + 0.5, stroke: COLORS.border });
    g.line('alt_cizgi', { x1: 0, y1: sy + sh - 0.5, x2: W, y2: sy + sh - 0.5, stroke: COLORS.border });

    const stats = [
      { slug: 'hasta', value: '18.000+', label: 'Kayıtlı hasta', sub: '2019’dan beri Antalya’da' },
      { slug: 'hekim', value: '24', label: 'Uzman hekim', sub: '12 farklı poliklinik dalı' },
      { slug: 'memnuniyet', value: '%96', label: 'Memnuniyet oranı', sub: 'Muayene sonrası anketler' },
      { slug: 'bekleme', value: '12 dk', label: 'Ortalama bekleme', sub: 'Canlı sıra takibi ile' },
    ];

    const colW = CW / 4; // 300
    stats.forEach((st, i) => {
      const sx = M + i * colW;
      g.group(`rakam_${st.slug}`, (r) => {
        r.text('deger', {
          text: st.value,
          x: sx,
          y: sy + 44,
          w: colW,
          size: 42,
          lineHeight: 48,
          weight: 'bold',
          color: COLORS.primary,
          align: 'center',
        });
        r.text('etiket', {
          text: st.label,
          x: sx,
          y: sy + 102,
          w: colW,
          size: 15,
          lineHeight: 20,
          weight: 'semibold',
          color: COLORS.ink,
          align: 'center',
        });
        r.text('aciklama', {
          text: st.sub,
          x: sx,
          y: sy + 126,
          w: colW,
          size: 12.5,
          lineHeight: 17,
          weight: 'regular',
          color: COLORS.inkMuted,
          align: 'center',
        });
      });

      if (i < stats.length - 1) {
        g.line(`ayirici_${i + 1}`, {
          x1: sx + colW,
          y1: sy + 56,
          x2: sx + colW,
          y2: sy + sh - 56,
          stroke: COLORS.borderStrong,
          strokeWidth: 1,
        });
      }
    });
  }, { layerColor: 'yellow' });

  // =========================================================================
  // 09. HASTA YORUMLARI (3304..3688)
  // =========================================================================
  doc.section('09_yorumlar', (g) => {
    drawSectionHeader(g, {
      x: M,
      y: 3360,
      eyebrow: 'HASTA YORUMLARI',
      title: 'Antalya’dan hastalarımız ne diyor?',
    });

    const reviews = [
      {
        slug: 'yorum_1',
        quote: '“Tahlil sonuçlarım aynı gün akşam uygulamaya düştü, tekrar kliniğe gitmek zorunda kalmadım. Dr. Selin Hanım çok ilgiliydi.”',
        author: 'Ayşe K.',
        dept: 'Kardiyoloji · Muratpaşa',
      },
      {
        slug: 'yorum_2',
        quote: '“Oğlumun kontrolü için sabah randevu aldık, canlı sıra takibi sayesinde tam saatinde girdik. Çocuk dostu, sakin bir ortam.”',
        author: 'Murat T.',
        dept: 'Çocuk Sağlığı · Konyaaltı',
      },
      {
        slug: 'yorum_3',
        quote: '“Reçete yenileme ve ilaç hatırlatıcı özelliği annem için büyük kolaylık oldu. Görüntülü görüşme de sorunsuz çalıştı.”',
        author: 'Zeynep A.',
        dept: 'Dahiliye · Lara',
      },
    ];

    const colW = (CW - G * 2) / 3; // 384
    const cardH = 192;
    const cardY = 3456;

    reviews.forEach((rv, i) => {
      const rx = M + i * (colW + G);
      g.group(rv.slug, (c) => {
        c.rect('arkaplan', {
          x: rx,
          y: cardY,
          w: colW,
          h: cardH,
          r: RADIUS.lg,
          fill: COLORS.surface,
          stroke: COLORS.border,
          strokeWidth: 1,
        });

        // 5 yildiz (kartin icinde tek bir ikon grubu)
        c.group('yildizlar', (s) => {
          for (let k = 0; k < 5; k++) {
            s.icon(`yildiz_${k + 1}`, {
              icon: 'star',
              x: rx + 24 + k * 19,
              y: cardY + 24,
              size: 15,
              color: COLORS.star,
              filled: true,
            });
          }
        }, { opened: false });

        c.text('metin', {
          text: rv.quote,
          x: rx + 24,
          y: cardY + 52,
          w: colW - 48,
          size: 14.5,
          lineHeight: 22.5,
          weight: 'regular',
          color: COLORS.ink,
          maxLines: 3,
        });

        c.text('yazar', {
          text: rv.author,
          x: rx + 24,
          y: cardY + 138,
          size: 14,
          lineHeight: 18,
          weight: 'bold',
          color: COLORS.ink,
        });
        c.text('bolum', {
          text: rv.dept,
          x: rx + 24,
          y: cardY + 158,
          size: 12,
          lineHeight: 16,
          weight: 'regular',
          color: COLORS.inkMuted,
        });
      }, { opened: false });
    });
  });

  // =========================================================================
  // 10. SSS & ILETISIM / KONUM BANDI (3688..4096)
  // =========================================================================
  doc.section('10_sss_iletisim', (g) => {
    const sy = 3688;
    const leftW = 680;
    const rightX = M + leftW + 40; // 840
    const rightW = CW - leftW - 40; // 480

    // Sol: Sikca Sorulan Sorular
    g.group('sikca_sorulan_sorular', (s) => {
      s.text('ust_baslik', {
        text: 'SIKÇA SORULAN SORULAR',
        x: M,
        y: sy + 36,
        size: 12,
        lineHeight: 16,
        weight: 'bold',
        color: COLORS.accentText,
        tracking: 85,
      });
      s.text('baslik', {
        text: 'Aklınızdaki temel sorular.',
        x: M,
        y: sy + 58,
        size: 32,
        lineHeight: 40,
        weight: 'bold',
        color: COLORS.ink,
      });

      const faqs = [
        {
          slug: 'iptal',
          q: 'Randevumu online olarak iptal edebilir miyim?',
          a: 'Randevu saatinizden en az 2 saat önce web sitemizden veya mobil uygulamadan ücretsiz iptal ya da saat değişikliği yapabilirsiniz.',
          open: true,
        },
        {
          slug: 'sigorta',
          q: 'SGK ve özel sağlık sigortaları geçerli mi?',
          a: '',
          open: false,
        },
        {
          slug: 'tahlil_sure',
          q: 'Tahlil sonuçları ne kadar sürede çıkar?',
          a: '',
          open: false,
        },
      ];

      let fy = sy + 114;
      faqs.forEach((fq) => {
        const fh = fq.open ? 108 : 58;
        s.group(`soru_${fq.slug}`, (q) => {
          q.rect('kart', {
            x: M,
            y: fy,
            w: leftW,
            h: fh,
            r: 14,
            fill: COLORS.surface,
            stroke: fq.open ? COLORS.borderStrong : COLORS.border,
            strokeWidth: 1,
          });
          q.text('soru_yazi', {
            text: fq.q,
            x: M + 22,
            y: fy + (fq.open ? 18 : 0),
            w: leftW - 74,
            h: fq.open ? 24 : fh,
            size: 15,
            lineHeight: 22,
            weight: 'semibold',
            color: COLORS.ink,
            valign: 'middle',
          });
          q.icon('ikon', {
            icon: fq.open ? 'minus' : 'plus',
            x: M + leftW - 40,
            y: fy + (fq.open ? 21 : 20),
            size: 18,
            color: COLORS.primary,
            strokeWidth: 2,
          });
          if (fq.open) {
            q.text('cevap_yazi', {
              text: fq.a,
              x: M + 22,
              y: fy + 48,
              w: leftW - 60,
              size: 13.5,
              lineHeight: 20.5,
              weight: 'regular',
              color: COLORS.inkSecondary,
            });
          }
        }, { opened: false });
        fy += fh + 12;
      });
    });

    // Sag: Iletisim ve Konum karti
    g.group('iletisim_konum', (c) => {
      const cy = sy + 44;
      const ch = 318;
      c.rect('kart', {
        x: rightX,
        y: cy,
        w: rightW,
        h: ch,
        r: RADIUS.lg,
        fill: COLORS.surface,
        stroke: COLORS.border,
        strokeWidth: 1,
        shadow: SHADOWS.card,
      });

      c.photoPlaceholder('harita_konum', {
        x: rightX + 18,
        y: cy + 18,
        w: rightW - 36,
        h: 92,
        r: RADIUS.md,
        fill: COLORS.surfaceTint,
        border: '#CCD8D4',
        icon: 'mapPin',
        iconSize: 22,
        label: 'Fotoğraf',
        sublabel: 'Klinik konumu / harita önizlemesi',
      });

      const infoRows = [
        { slug: 'adres', icon: 'mapPin', text: 'Şirinyalı Mah. Lara Cad. No: 142, Muratpaşa / Antalya' },
        { slug: 'telefon', icon: 'phone', text: '+90 (242) 555 01 48' },
        { slug: 'saat', icon: 'clock', text: 'Pazartesi – Cumartesi · 08:00 – 20:00' },
      ];

      infoRows.forEach((row, i) => {
        const ry = cy + 130 + i * 36;
        c.icon(`ikon_${row.slug}`, {
          icon: row.icon,
          x: rightX + 20,
          y: ry + 2,
          size: 16,
          color: COLORS.primary,
          strokeWidth: 1.9,
        });
        c.text(`yazi_${row.slug}`, {
          text: row.text,
          x: rightX + 44,
          y: ry,
          w: rightW - 64,
          h: 22,
          size: 13.5,
          lineHeight: 19,
          weight: i === 1 ? 'semibold' : 'regular',
          color: COLORS.ink,
          valign: 'middle',
        });
      });

      c.button('yol_tarifi_al', {
        x: rightX + 18,
        y: cy + 252,
        w: 214,
        h: 46,
        r: RADIUS.md,
        fill: COLORS.primary,
        textColor: COLORS.white,
        fontSize: 14,
        weight: 'semibold',
        icon: 'navigation',
        iconSize: 15,
        label: 'Yol Tarifi Al',
      });

      c.button('bizi_arayin', {
        x: rightX + 244,
        y: cy + 252,
        w: 218,
        h: 46,
        r: RADIUS.md,
        fill: COLORS.bg,
        stroke: COLORS.borderStrong,
        textColor: COLORS.ink,
        fontSize: 14,
        weight: 'semibold',
        icon: 'phone',
        iconSize: 15,
        label: 'Bizi Arayın',
      });
    });
  });

  // =========================================================================
  // 11. FOOTER (4096..4400)
  // =========================================================================
  doc.section('11_footer', (g) => {
    const fy = 4096;
    const fh = H - fy; // 304
    g.rect('arkaplan', { x: 0, y: fy, w: W, h: fh, fill: COLORS.primaryDark });

    // Kolon 1: Marka
    g.logoMark('logo_isareti', { x: M, y: fy + 52, size: 34, inverted: true });
    g.text('logo_yazisi', {
      text: 'Akıllı Klinik',
      x: M + 44,
      y: fy + 52,
      h: 34,
      size: 19,
      lineHeight: 24,
      weight: 'bold',
      color: COLORS.white,
      valign: 'middle',
    });
    g.text('marka_aciklama', {
      text: 'Antalya’da dijital kolaylıkları sakin klinik bakımıyla buluşturan modern aile ve poliklinik.',
      x: M,
      y: fy + 102,
      w: 320,
      size: 13.5,
      lineHeight: 22,
      weight: 'regular',
      color: COLORS.inkOnDarkMuted,
    });

    // Kolon 2: Klinik
    const cols = [
      {
        slug: 'klinik',
        x: M + 420,
        title: 'Klinik',
        links: ['Hizmetler', 'Doktorlarımız', 'Hakkımızda', 'İletişim'],
      },
      {
        slug: 'online',
        x: M + 660,
        title: 'Online İşlemler',
        links: ['Online Randevu', 'Tahlil Sonuçları', 'E-Reçete', 'Görüntülü Görüşme'],
      },
      {
        slug: 'iletisim',
        x: M + 920,
        title: 'İletişim',
        links: ['+90 (242) 555 01 48', 'bilgi@akilliklinik.com.tr', 'Şirinyalı Mah. Muratpaşa', 'Antalya, Türkiye'],
      },
    ];

    cols.forEach((col) => {
      g.group(`kolon_${col.slug}`, (k) => {
        k.text('baslik', {
          text: col.title,
          x: col.x,
          y: fy + 56,
          size: 13,
          lineHeight: 18,
          weight: 'bold',
          color: COLORS.white,
        });
        col.links.forEach((lnk, i) => {
          k.text(`link_${i + 1}`, {
            text: lnk,
            x: col.x,
            y: fy + 88 + i * 28,
            size: 13.5,
            lineHeight: 20,
            weight: 'regular',
            color: COLORS.inkOnDarkMuted,
          });
        });
      });
    });

    // Alt cizgi ve telif
    g.line('alt_cizgi', {
      x1: M,
      y1: fy + 238,
      x2: R,
      y2: fy + 238,
      stroke: rgba(COLORS.white, 0.14),
      strokeWidth: 1,
    });

    g.text('telif', {
      text: '© 2026 Akıllı Klinik. Tüm hakları saklıdır.',
      x: M,
      y: fy + 258,
      size: 12.5,
      lineHeight: 18,
      weight: 'regular',
      color: COLORS.inkOnDarkMuted,
    });

    g.text('yasal_linkler', {
      text: 'KVKK Aydınlatma Metni   ·   Gizlilik Politikası',
      x: R - 340,
      y: fy + 258,
      w: 340,
      size: 12.5,
      lineHeight: 18,
      weight: 'regular',
      color: COLORS.inkOnDarkMuted,
      align: 'right',
    });
  }, { layerColor: 'gray' });

  return doc;
}

module.exports = { buildWebDoc };
