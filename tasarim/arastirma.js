'use strict';

const { COLORS, CLINIC, RADIUS, SPACE, webColX, webSpanW } = require('./lib/tokens');
const { DocBuilder } = require('./lib/doc');
const { logo } = require('./lib/bilesenler');
const { traceRoundRect } = require('./lib/icons');

// ---------------------------------------------------------------------------
// Yardimcilar (yalniz bu belgeye ozel, Yazar C dosyalarina bagimli degil)
// ---------------------------------------------------------------------------

function drawSectionHeader(g, { code, title, x, y, maxW = 820, rightNote = null, containerRight = 1360 }) {
  const box = 34;
  g.group(`bolum_basligi_${code}`, (h) => {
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
      size: 28,
      lineHeight: 32,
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
        size: 12.5,
        lineHeight: 16,
        family: 'mono',
        color: COLORS.inkSecondary,
        align: 'right',
        valign: 'middle',
      });
    }
  });
  return y + box;
}

function drawScreenshotBox(g, slug, source, { x, y, w, h, url, dateLabel }) {
  const hasImg = Boolean(source && source.width > 0 && source.height > 0);
  g.group(`ekran_${slug}`, (eg) => {
    eg.rect('cerceve_zemin', {
      x,
      y,
      w,
      h,
      r: RADIUS.paper,
      fill: COLORS.placeholder,
      stroke: COLORS.lineDark,
      strokeWidth: 1,
    });

    if (hasImg) {
      // Ustten hizali cover/contain: 1440x900 oranini koru, bozma
      eg.custom(`gorsel_${slug}`, { x: x + 1, y: y + 1, w: w - 2, h: h - 2, pad: 1 }, (ctx) => {
        const iw = w - 2;
        const ih = h - 2;
        ctx.save();
        traceRoundRect(ctx, x + 1, y + 1, iw, ih, Math.max(0, RADIUS.paper - 1));
        ctx.clip();
        const scale = Math.min(iw / source.width, ih / source.height);
        const dw = source.width * scale;
        const dh = source.height * scale;
        const dx = x + 1 + (iw - dw) / 2;
        const dy = y + 1 + (ih - dh) / 2;
        ctx.fillStyle = COLORS.paper;
        ctx.fillRect(x + 1, y + 1, iw, ih);
        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = 'high';
        ctx.drawImage(source, dx, dy, dw, dh);
        ctx.restore();
      });
    } else {
      // Gorsel verilmezse sematik ekran yer tutucusu
      eg.custom(`yer_tutucu_${slug}`, { x: x + 1, y: y + 1, w: w - 2, h: h - 2, pad: 1 }, (ctx) => {
        ctx.strokeStyle = 'rgba(28, 31, 30, 0.16)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(x + 12, y + 36);
        ctx.lineTo(x + w - 12, y + 36);
        ctx.moveTo(x + 1, y + 1);
        ctx.lineTo(x + w - 1, y + h - 1);
        ctx.moveTo(x + w - 1, y + 1);
        ctx.lineTo(x + 1, y + h - 1);
        ctx.stroke();
      });
      eg.text(`yer_tutucu_url_${slug}`, {
        text: url,
        x: x + 16,
        y: y + h / 2 - 18,
        w: w - 32,
        size: 14,
        lineHeight: 18,
        weight: 'bold',
        family: 'mono',
        color: COLORS.ink,
        align: 'center',
      });
      eg.text(`yer_tutucu_not_${slug}`, {
        text: `Ekran görüntüsü bekleniyor (${dateLabel})`,
        x: x + 16,
        y: y + h / 2 + 4,
        w: w - 32,
        size: 12,
        lineHeight: 16,
        color: COLORS.inkSecondary,
        align: 'center',
      });
    }
  }, { opened: false });
}

// ---------------------------------------------------------------------------
// Surec Belgesi 01: Arastirma ve Rakip Incelemesi (1440 px)
// ---------------------------------------------------------------------------

function buildArastirmaDoc({ acibadem = null, memorial = null, medicalpark = null } = {}) {
  const W = SPACE.webWidth;      // 1440
  const M = SPACE.webMargin;     // 80
  const CW = SPACE.webContainer; // 1280
  const R = M + CW;              // 1360

  const doc = new DocBuilder(W, 2900, { background: COLORS.bg });
  let cursorY = 0;

  // =========================================================================
  // 01. BELGE UST BASLIGI
  // =========================================================================
  doc.section('01_belge_basligi', (g) => {
    const h = 92;
    g.rect('arkaplan', { x: 0, y: 0, w: W, h, fill: COLORS.bg });
    g.akilli('logo_isareti', logo({ size: 36, ters: false }), { x: M, y: 28 });
    g.text('belge_baslik', {
      text: `${CLINIC.name} · Araştırma ve Örnek Site İncelemesi`,
      x: M + 48,
      y: 24,
      w: 820,
      size: 24,
      lineHeight: 28,
      weight: 'bold',
      family: 'display',
      tracking: -8,
      color: COLORS.ink,
    });
    g.text('belge_alt_baslik', {
      text: 'Konu, amaç, hedef kitle, üç örnek hastane sitesi incelemesi ve tasarım kararı',
      x: M + 48,
      y: 54,
      w: 820,
      size: 13,
      lineHeight: 18,
      color: COLORS.inkSecondary,
    });
    g.text('belge_meta', {
      text: 'SÜREÇ BELGESİ 01 · 22.12.2026',
      x: R - 320,
      y: 28,
      w: 320,
      h: 36,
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
      x1: 0,
      y1: h - 0.5,
      x2: W,
      y2: h - 0.5,
      stroke: COLORS.ink,
      strokeWidth: 1.5,
    });
    cursorY = h;
  }, { layerColor: 'gray' });

  // =========================================================================
  // 02. KONU, AMAC VE HEDEF KITLE (Kolon 1-4 / 5-8 / 9-12)
  // =========================================================================
  let bolum1Alt = cursorY + 340;
  doc.section('02_konu_amac_hedef', (g) => {
    const startY = cursorY + 52;
    const titleEnd = drawSectionHeader(g, {
      code: '01',
      title: 'Konu, amaç ve hedef kitle',
      x: M,
      y: startY,
      rightNote: 'Kaynak: arastirma/NOTLAR.md',
      containerRight: R,
    });

    const rowY = titleEnd + 30;
    g.line('ust_cizgi', {
      x1: M,
      y1: rowY + 0.75,
      x2: R,
      y2: rowY + 0.75,
      stroke: COLORS.ink,
      strokeWidth: 1.5,
    });

    const pillars = [
      {
        slug: 'konu',
        col: 1,
        label: 'KONU',
        title: 'Akıllı Klinik',
        body: 'Muratpaşa / Antalya adresinde 9 bölüm, 4 kat ve tek binadan oluşan ayaktan sağlık kliniği için web sitesi ve mobil uygulama tasarımı.',
      },
      {
        slug: 'amac',
        col: 5,
        label: 'AMAÇ',
        title: 'Gelmeden yolunu bilmek',
        body: 'Hasta kliniğe gelmeden önce randevusunu, gideceği katı, muayene odasını ve asansörden odaya giden yolu bilsin; tahlil sonucunu açık bir belge olarak görsün.',
      },
      {
        slug: 'hedef_kitle',
        col: 9,
        label: 'HEDEF KİTLE',
        title: 'Randevulu hastalar ve yakınları',
        body: 'Antalya içinde randevulu gelen yetişkin hastalar ve hasta yakınları; özellikle telefondan bakan, binayı ilk kez ziyaret eden ve içeride yönünü arayan kullanıcılar.',
      },
    ];

    let maxBottom = rowY + 150;
    pillars.forEach((p, idx) => {
      const px = webColX(p.col);
      const pw = webSpanW(p.col, 4);
      g.group(`cerceve_${p.slug}`, (pg) => {
        if (idx > 0) {
          pg.line('sol_ayirici', {
            x1: px - 12,
            y1: rowY + 18,
            x2: px - 12,
            y2: rowY + 166,
            stroke: COLORS.line,
            strokeWidth: 1,
          });
        }
        pg.text('etiket', {
          text: p.label,
          x: px,
          y: rowY + 20,
          w: pw,
          size: 11,
          lineHeight: 14,
          weight: 'bold',
          family: 'mono',
          tracking: 40,
          color: COLORS.inkSecondary,
        });
        const t = pg.text('baslik', {
          text: p.title,
          x: px,
          y: rowY + 40,
          w: pw,
          size: 20,
          lineHeight: 24,
          weight: 'bold',
          family: 'display',
          color: COLORS.ink,
        });
        const b = pg.text('metin', {
          text: p.body,
          x: px,
          y: t.bottom + 10,
          w: pw,
          size: 14,
          lineHeight: 21,
          color: COLORS.inkSecondary,
        });
        maxBottom = Math.max(maxBottom, b.bottom);
      }, { opened: false });
    });

    // Yontem siniri notu: yapilmamis anket/gorusme yazilmaz, durustce belirtilir
    const noteY = maxBottom + 24;
    const noteText = 'İnceleme yöntemi: Bu çalışma üç örnek sağlık kuruluşunun web sitesinin ilk ekran görüntüsü (1440×900, 22.12.2026) ve klinik iş akışı üzerinden yapılmıştır. Saha anketi, hasta görüşmesi veya odak grup çalışması yürütülmemiştir.';
    const noteM = g.measureText({ text: noteText, w: CW - 168, size: 13, lineHeight: 19 });
    const noteH = Math.max(52, noteM.height + 22);

    g.group('yontem_notu', (ng) => {
      ng.rect('kutu', {
        x: M,
        y: noteY,
        w: CW,
        h: noteH,
        r: RADIUS.paper,
        fill: COLORS.paper,
        stroke: COLORS.lineStrong,
        strokeWidth: 1,
      });
      ng.text('etiket', {
        text: 'YÖNTEM NOTU',
        x: M + 18,
        y: noteY,
        w: 120,
        h: noteH,
        size: 11,
        lineHeight: 15,
        weight: 'bold',
        family: 'mono',
        tracking: 30,
        color: COLORS.ink,
        valign: 'middle',
      });
      ng.text('metin', {
        text: noteText,
        x: M + 148,
        y: noteY,
        w: CW - 168,
        h: noteH,
        size: 13,
        lineHeight: 19,
        color: COLORS.inkSecondary,
        valign: 'middle',
      });
    }, { opened: false });

    bolum1Alt = noteY + noteH + 56;
    g.line('bolum_alt_cizgi', {
      x1: M,
      y1: bolum1Alt - 0.5,
      x2: R,
      y2: bolum1Alt - 0.5,
      stroke: COLORS.lineStrong,
      strokeWidth: 1,
    });
  }, { layerColor: 'blue' });
  cursorY = bolum1Alt;

  // =========================================================================
  // 03. ORNEK SITELER INCELEMESI (3 site — sol 6 kolon ekran, sag 6 kolon analiz)
  // =========================================================================
  let bolum2Alt = cursorY + 1320;
  doc.section('03_ornek_siteler', (g) => {
    const startY = cursorY + 52;
    const titleEnd = drawSectionHeader(g, {
      code: '02',
      title: 'Örnek siteler incelemesi',
      x: M,
      y: startY,
      rightNote: 'İlk ekran · 1440×900 · 22.12.2026',
      containerRight: R,
    });

    const sites = [
      {
        slug: 'acibadem',
        num: '01',
        name: 'Acıbadem Sağlık Grubu',
        url: 'acibadem.com.tr',
        date: '22.12.2026 · 1440×900 · İlk ekran',
        image: acibadem,
        strong: [
          'Randevu alma ve tetkik sonucu sorgulama bağlantıları ilk ekranda doğrudan görünüyor.',
          'Lacivert ağırlıklı kurumsal renk ve tipografi dili sayfa genelinde tutarlı ilerliyor.',
        ],
        weak: [
          'Ana başlıktaki slogan hastaya somut bir yönlendirme veya işlem bilgisi vermiyor.',
          "'Randevu Al' eylemi yan yana bölgede iki kez tekrar ediyor; odak noktası dağılıyor.",
        ],
        summary: 'Hızlı işlem bağlantıları güçlü; ancak ilk ekranda bina içi yönlendirme bilgisi bulunmuyor.',
      },
      {
        slug: 'memorial',
        num: '02',
        name: 'Memorial Sağlık Grubu',
        url: 'memorial.com.tr',
        date: '22.12.2026 · 1440×900 · İlk ekran',
        image: memorial,
        strong: [
          'Arama kutusu ilk ekranda belirgin konumda; bölüm ve hekim araması hızlı başlıyor.',
          'Randevu ve e-sonuç kısayolları arama alanının hemen altında toplanmış.',
        ],
        weak: [
          'Dört kısayol kartının renk ve görsel dili birbirinden farklı; görsel bütünlük zayıflıyor.',
          'Aynı randevu düğmesi ilk ekranda iki farklı noktada tekrarlanıyor.',
        ],
        summary: 'Arama odaklı giriş pratik; kart dilindeki tutarsızlık ve bina rehberi eksikliği öne çıkıyor.',
      },
      {
        slug: 'medicalpark',
        num: '03',
        name: 'Medical Park',
        url: 'medicalpark.com.tr',
        date: '22.12.2026 · 1440×900 · İlk ekran',
        image: medicalpark,
        strong: [
          'Telefon numarası, arama kutusu ve randevu bağlantısı üst barda bir arada duruyor.',
          'Temel klinik iletişim araçlarına üst çubuktan tek adımda erişilebiliyor.',
        ],
        weak: [
          'İlk ekranın geniş bölümünü ödül duyurusu ve açılır asistan penceresi kaplıyor.',
          'Hastanın asıl işi (bölüm, saat, oda, sonuç) tanıtım öğelerinin gerisinde kalıyor.',
        ],
        summary: 'Üst bar erişimi iyi; ödül afişi ve asistan penceresi ilk ekranı gereksiz dolduruyor.',
      },
    ];

    const shotX = webColX(1);
    const shotW = webSpanW(1, 6); // 628
    const shotH = 392;            // 628 / 392 = 1.602 (1440x900 oranina birebir)
    const infoX = webColX(7);
    const infoW = webSpanW(7, 6); // 628

    let sy = titleEnd + 32;
    g.line('liste_ust_cizgi', {
      x1: M,
      y1: sy + 0.75,
      x2: R,
      y2: sy + 0.75,
      stroke: COLORS.ink,
      strokeWidth: 1.5,
    });

    sites.forEach((site, idx) => {
      const rowTop = sy + 28;
      g.group(`site_${site.slug}`, (sg) => {
        drawScreenshotBox(sg, site.slug, site.image, {
          x: shotX,
          y: rowTop,
          w: shotW,
          h: shotH,
          url: site.url,
          dateLabel: '1440×900 · 22.12.2026',
        });

        // Sag analiz sutunu
        sg.text('sira_ve_adres', {
          text: `${site.num} · ${site.url.toUpperCase()}`,
          x: infoX,
          y: rowTop,
          w: 320,
          size: 12,
          lineHeight: 16,
          weight: 'bold',
          family: 'mono',
          tracking: 30,
          color: COLORS.ink,
        });
        sg.text('tarih', {
          text: site.date,
          x: infoX + 320,
          y: rowTop,
          w: infoW - 320,
          size: 11.5,
          lineHeight: 16,
          family: 'mono',
          color: COLORS.inkSecondary,
          align: 'right',
        });

        const h2 = sg.text('site_adi', {
          text: site.name,
          x: infoX,
          y: rowTop + 22,
          w: infoW,
          size: 24,
          lineHeight: 28,
          weight: 'bold',
          family: 'display',
          color: COLORS.ink,
        });

        sg.line('baslik_alt_cizgi', {
          x1: infoX,
          y1: h2.bottom + 12,
          x2: R,
          y2: h2.bottom + 12,
          stroke: COLORS.lineStrong,
          strokeWidth: 1,
        });

        // Guclu yonler
        let iy = h2.bottom + 24;
        sg.text('guclu_etiket', {
          text: 'GÜÇLÜ YÖNLER',
          x: infoX,
          y: iy,
          w: infoW,
          size: 11,
          lineHeight: 14,
          weight: 'bold',
          family: 'mono',
          tracking: 35,
          color: COLORS.ink,
        });
        iy += 22;
        site.strong.forEach((item, j) => {
          sg.text(`guclu_isaret_${j}`, {
            text: '+',
            x: infoX,
            y: iy,
            w: 18,
            size: 14,
            lineHeight: 20,
            weight: 'bold',
            family: 'mono',
            color: COLORS.ink,
          });
          const m = sg.text(`guclu_metin_${j}`, {
            text: item,
            x: infoX + 20,
            y: iy,
            w: infoW - 20,
            size: 13.5,
            lineHeight: 20,
            color: COLORS.ink,
          });
          iy = m.bottom + 8;
        });

        // Zayif yonler
        iy += 12;
        sg.text('zayif_etiket', {
          text: 'ZAYIF YÖNLER',
          x: infoX,
          y: iy,
          w: infoW,
          size: 11,
          lineHeight: 14,
          weight: 'bold',
          family: 'mono',
          tracking: 35,
          color: COLORS.inkSecondary,
        });
        iy += 22;
        site.weak.forEach((item, j) => {
          sg.text(`zayif_isaret_${j}`, {
            text: '−',
            x: infoX,
            y: iy,
            w: 18,
            size: 14,
            lineHeight: 20,
            weight: 'bold',
            family: 'mono',
            color: COLORS.inkSecondary,
          });
          const m = sg.text(`zayif_metin_${j}`, {
            text: item,
            x: infoX + 20,
            y: iy,
            w: infoW - 20,
            size: 13.5,
            lineHeight: 20,
            color: COLORS.inkSecondary,
          });
          iy = m.bottom + 8;
        });

        // Kisa cikarim seridi
        const sumY = Math.max(iy + 12, rowTop + shotH - 54);
        sg.rect('cikarim_zemin', {
          x: infoX,
          y: sumY,
          w: infoW,
          h: 54,
          r: RADIUS.paper,
          fill: COLORS.paper,
          stroke: COLORS.lineStrong,
          strokeWidth: 1,
        });
        sg.text('cikarim_metin', {
          text: site.summary,
          x: infoX + 14,
          y: sumY,
          w: infoW - 28,
          h: 54,
          size: 12.5,
          lineHeight: 18,
          weight: 'semibold',
          color: COLORS.ink,
          valign: 'middle',
        });

        const rowBottom = Math.max(rowTop + shotH, sumY + 54) + 28;
        sg.line('satir_alt_cizgi', {
          x1: M,
          y1: rowBottom + 0.5,
          x2: R,
          y2: rowBottom + 0.5,
          stroke: idx === sites.length - 1 ? COLORS.lineStrong : COLORS.line,
          strokeWidth: 1,
        });
        sy = rowBottom;
      });
    });

    bolum2Alt = sy + 44;
  }, { layerColor: 'green' });
  cursorY = bolum2Alt;

  // =========================================================================
  // 04. ORTAK BOSLUK VE TASARIM KARARI (Kolon 1-12)
  // =========================================================================
  let bolum3Alt = cursorY + 480;
  doc.section('04_ortak_bosluk_ve_karar', (g) => {
    const startY = cursorY + 20;
    const titleEnd = drawSectionHeader(g, {
      code: '03',
      title: 'Ortak boşluk ve tasarım kararı',
      x: M,
      y: startY,
      containerRight: R,
    });

    const boxY = titleEnd + 30;
    const gapTitle = 'Üç sitenin de ilk ekranında hastaya bina içinde nereye gideceğini anlatan bir bilgi yok.';
    const gapBody = 'İncelenen siteler randevu ve tetkik sonucu bağlantısı veriyor; ancak hastanın kliniğe geldiğinde hangi kata çıkacağı, hangi odada muayene olacağı, asansörden odaya nasıl ulaşacağı ve o gün hangi hekimlerin çalıştığı ilk ekranda yer almıyor. Akıllı Klinik tasarımı doğrudan bu boşluğa odaklanır.';
    const boxH = 148;

    g.group('ortak_bosluk_kutusu', (bg) => {
      bg.rect('zemin', {
        x: M,
        y: boxY,
        w: CW,
        h: boxH,
        r: RADIUS.paper,
        fill: COLORS.paper,
        stroke: COLORS.ink,
        strokeWidth: 1.5,
      });
      bg.rect('sol_serit', {
        x: M,
        y: boxY,
        w: 6,
        h: boxH,
        r: [RADIUS.paper, 0, 0, RADIUS.paper],
        fill: COLORS.ink,
      });
      bg.text('etiket', {
        text: 'ORTAK BOŞLUK',
        x: M + 28,
        y: boxY + 18,
        w: 240,
        size: 11,
        lineHeight: 14,
        weight: 'bold',
        family: 'mono',
        tracking: 40,
        color: COLORS.inkSecondary,
      });
      const gt = bg.text('baslik', {
        text: gapTitle,
        x: M + 28,
        y: boxY + 38,
        w: CW - 56,
        size: 24,
        lineHeight: 28,
        weight: 'bold',
        family: 'display',
        tracking: -8,
        color: COLORS.ink,
      });
      bg.text('aciklama', {
        text: gapBody,
        x: M + 28,
        y: gt.bottom + 10,
        w: CW - 56,
        size: 14,
        lineHeight: 21,
        color: COLORS.inkSecondary,
      });
    });

    // 4 somut tasarim karari (2 sutun x 2 satir, cizgili tablo yapisi)
    const decTop = boxY + boxH + 34;
    g.text('kararlar_etiket', {
      text: 'TASARIM KARARLARI',
      x: M,
      y: decTop,
      w: CW,
      size: 11,
      lineHeight: 14,
      weight: 'bold',
      family: 'mono',
      tracking: 40,
      color: COLORS.inkSecondary,
    });

    const decisions = [
      {
        num: '01',
        title: 'Yönlendirme tabelası ve klinik belge dili',
        body: 'Slogan ve ödül afişi yerine kat renk kodları (Z, K1, K2, K3), kapı tabelaları, randevu fişi ve örnek tahlil sonuç belgesi kullanılır.',
      },
      {
        num: '02',
        title: 'Bilgi veren 3D bina kesiti ve kat planı',
        body: 'Ana sayfa girişinde 4 katlı bina kesiti ve oda eşleştirmesi; yol bulma ve Kardiyoloji sayfasında asansörden Oda 204\'e giden 3D rota yer alır.',
      },
      {
        num: '03',
        title: 'Tekrar etmeyen, net eylem hiyerarşisi',
        body: 'Üst bar ve girişte çift buton tekrarına düşmeden net Randevu Al / Sonuç Sorgula ayrımı; bugün açık bölümler tablosunda tek tıkla kat süzme.',
      },
      {
        num: '04',
        title: 'Telefonda ilk bakışta randevu fişi',
        body: 'Mobil ana ekranda tarih, saat, sıra numarası, K2 / Oda 204 rozeti ve mini kat planı kaydırmadan okunur; tüm dokunma alanları en az 44 px tutulur.',
      },
    ];

    const colW = webSpanW(1, 6); // 628
    let rowY = decTop + 24;
    g.line('karar_ust_cizgi', {
      x1: M,
      y1: rowY + 0.75,
      x2: R,
      y2: rowY + 0.75,
      stroke: COLORS.ink,
      strokeWidth: 1.5,
    });

    for (let rIdx = 0; rIdx < 2; rIdx++) {
      const leftItem = decisions[rIdx * 2];
      const rightItem = decisions[rIdx * 2 + 1];
      let rowBottom = rowY + 96;

      [
        { item: leftItem, x: webColX(1) },
        { item: rightItem, x: webColX(7) },
      ].forEach(({ item, x }) => {
        g.group(`karar_${item.num}`, (kg) => {
          const top = rowY + 18;
          kg.text('numara', {
            text: item.num,
            x,
            y: top + 1,
            w: 32,
            size: 13,
            lineHeight: 18,
            weight: 'bold',
            family: 'mono',
            color: COLORS.ink,
          });
          const t = kg.text('baslik', {
            text: item.title,
            x: x + 38,
            y: top,
            w: colW - 38,
            size: 16,
            lineHeight: 21,
            weight: 'semibold',
            color: COLORS.ink,
          });
          const b = kg.text('aciklama', {
            text: item.body,
            x: x + 38,
            y: t.bottom + 6,
            w: colW - 38,
            size: 13.5,
            lineHeight: 20,
            color: COLORS.inkSecondary,
          });
          rowBottom = Math.max(rowBottom, b.bottom + 18);
        }, { opened: false });
      });

      g.line(`karar_satir_cizgi_${rIdx}`, {
        x1: M,
        y1: rowBottom + 0.5,
        x2: R,
        y2: rowBottom + 0.5,
        stroke: rIdx === 1 ? COLORS.lineStrong : COLORS.line,
        strokeWidth: 1,
      });
      rowY = rowBottom;
    }

    bolum3Alt = rowY + 56;
  }, { layerColor: 'yellow' });
  cursorY = bolum3Alt;

  // =========================================================================
  // 05. ALT NOT
  // =========================================================================
  doc.section('05_alt_not', (g) => {
    const h = 64;
    g.line('ust_cizgi', {
      x1: M,
      y1: cursorY + 0.5,
      x2: R,
      y2: cursorY + 0.5,
      stroke: COLORS.lineStrong,
      strokeWidth: 1,
    });
    g.text('sol_not', {
      text: `${CLINIC.name} · Grafik ve Animasyon Tasarımı · Araştırma ve Rakip İncelemesi`,
      x: M,
      y: cursorY,
      w: 760,
      h,
      size: 12,
      lineHeight: 16,
      color: COLORS.inkSecondary,
      valign: 'middle',
    });
    g.text('sag_not', {
      text: 'arastirma/NOTLAR.md · 22.12.2026',
      x: R - 320,
      y: cursorY,
      w: 320,
      h,
      size: 12,
      lineHeight: 16,
      family: 'mono',
      color: COLORS.inkSecondary,
      align: 'right',
      valign: 'middle',
    });
    cursorY += h;
  }, { layerColor: 'gray' });

  doc.height = Math.round(cursorY);
  return doc;
}

module.exports = { buildArastirmaDoc };
