'use strict';

const { COLORS, FLOORS, CLINIC, RADIUS, SPACE, webColX, webSpanW } = require('./lib/tokens');
const { DocBuilder } = require('./lib/doc');
const { butonBileseni, girdi } = require('./lib/bilesenler');
const { drawKroki } = require('./lib/kroki');
const {
  placeFloorBadge,
  drawSectionTitle,
  drawBreadcrumb,
  drawEmergencyNote,
  addWebHeader,
  addWebFooter,
} = require('./web');

// ---------------------------------------------------------------------------
// Web ic sayfa 2: Iletisim ve Ulasim (1440 px, 12 kolon izgara)
// ---------------------------------------------------------------------------

function buildIletisimDoc(assets3d = null) {
  void assets3d;
  const W = SPACE.webWidth;      // 1440
  const M = SPACE.webMargin;     // 80
  const CW = SPACE.webContainer; // 1280
  const R = M + CW;              // 1360

  const doc = new DocBuilder(W, 2800, { background: COLORS.bg });
  let cursorY = 0;

  // =========================================================================
  // 01. UST BAR (ORTAK FONKSIYON)
  // =========================================================================
  cursorY = addWebHeader(doc, { activeNav: 'iletisim' });

  // =========================================================================
  // 02. SAYFA BASLIGI + TEMEL ILETISIM SERIDI (Kolon 1-12)
  // =========================================================================
  let heroBottom = cursorY + 260;
  doc.section('02_sayfa_basligi', (g) => {
    const topY = cursorY + 32;
    const bcEnd = drawBreadcrumb(g, [
      { slug: 'ana_sayfa', label: 'Ana Sayfa' },
      { slug: 'iletisim', label: 'İletişim' },
    ], { x: M, y: topY });

    const h1 = g.text('sayfa_basligi', {
      text: 'İletişim ve ulaşım',
      x: M,
      y: bcEnd + 20,
      w: webSpanW(1, 8),
      size: 46,
      lineHeight: 52,
      weight: 'bold',
      family: 'display',
      tracking: -14,
      color: COLORS.ink,
    });

    const lead = g.text('giris_aciklama', {
      text: 'Tek bina, 4 kat. Danışma ve hasta kayıt bankosu zemin katta Z01 numaralı noktadadır.',
      x: M,
      y: h1.bottom + 14,
      w: webSpanW(1, 7),
      size: 15.5,
      lineHeight: 24,
      color: COLORS.ink,
    });

    // 3 sutunlu somut iletisim seridi (Kolon 1-4 / 5-8 / 9-12)
    const stripY = lead.bottom + 32;
    g.line('serit_ust_cizgi', {
      x1: M,
      y1: stripY + 0.75,
      x2: R,
      y2: stripY + 0.75,
      stroke: COLORS.ink,
      strokeWidth: 1.5,
    });

    const infoBlocks = [
      {
        slug: 'adres',
        col: 1,
        label: 'ADRES',
        value: CLINIC.address,
        mono: false,
      },
      {
        slug: 'telefon',
        col: 5,
        label: 'TELEFON VE E-POSTA',
        value: `${CLINIC.phone}\n${CLINIC.email}`,
        mono: true,
      },
      {
        slug: 'danisma',
        col: 9,
        label: 'DANIŞMA VE KAYIT',
        value: 'Zemin Kat · Banko Z01\nKimliğinizle 15 dk önce başvurun',
        badge: 'Z',
        mono: false,
      },
    ];

    let maxBlockBottom = stripY + 90;
    g.group('iletisim_ozet', (ig) => {
      infoBlocks.forEach((blk, idx) => {
        const bx = webColX(blk.col);
        const bw = webSpanW(blk.col, 4);
        if (idx > 0) {
          ig.line(`ayirici_${blk.slug}`, {
            x1: bx - 12,
            y1: stripY + 14,
            x2: bx - 12,
            y2: stripY + 96,
            stroke: COLORS.line,
            strokeWidth: 1,
          });
        }
        ig.text(`etiket_${blk.slug}`, {
          text: blk.label,
          x: bx,
          y: stripY + 18,
          w: bw,
          size: 12,
          lineHeight: 14,
          weight: 'bold',
          family: 'mono',
          tracking: 40,
          color: COLORS.ink,
        });
        if (blk.badge) {
          placeFloorBadge(ig, `rozet_${blk.slug}`, { code: blk.badge, x: bx, y: stripY + 42 });
          const valM = ig.text(`deger_${blk.slug}`, {
            text: blk.value,
            x: bx + 40,
            y: stripY + 40,
            w: bw - 40,
            size: 14,
            lineHeight: 22,
            weight: 'semibold',
            color: COLORS.ink,
          });
          maxBlockBottom = Math.max(maxBlockBottom, valM.bottom);
        } else {
          const valM = ig.text(`deger_${blk.slug}`, {
            text: blk.value,
            x: bx,
            y: stripY + 40,
            w: bw,
            size: blk.mono ? 14 : 14.5,
            lineHeight: 22,
            weight: blk.mono ? 'bold' : 'semibold',
            family: blk.mono ? 'mono' : 'sans',
            color: COLORS.ink,
          });
          maxBlockBottom = Math.max(maxBlockBottom, valM.bottom);
        }
      });
    });

    heroBottom = maxBlockBottom + 24;
    g.line('bolum_alt_cizgi', {
      x1: M,
      y1: heroBottom - 0.5,
      x2: R,
      y2: heroBottom - 0.5,
      stroke: COLORS.lineStrong,
      strokeWidth: 1,
    });
    g.zemin('zemin_pembe', { x: 0, y: cursorY, w: W, h: heroBottom - cursorY, fill: COLORS.hero });
  }, { layerColor: 'blue' });
  cursorY = heroBottom;

  // =========================================================================
  // 03. SAAT TABLOSU, ULASIM VE HARITA (Kolon 1-5 / Kolon 6-12)
  // =========================================================================
  let ulasimBottom = cursorY + 660;
  doc.section('03_saatler_ve_ulasim', (g) => {
    const startY = cursorY + 64;
    const titleEnd = drawSectionTitle(g, {
      code: '01',
      title: 'Çalışma saatleri ve ulaşım',
      x: M,
      y: startY,
      maxW: 760,
    });

    const contentY = titleEnd + 36;
    const leftW = webSpanW(1, 5); // 519
    let iy = contentY;

    // Calisma saatleri tablosu
    g.text('saatler_baslik', {
      text: 'ÇALIŞMA SAATLERİ',
      x: M,
      y: iy,
      w: leftW,
      size: 12,
      lineHeight: 14,
      weight: 'bold',
      family: 'mono',
      tracking: 40,
      color: COLORS.inkSecondary,
    });
    iy += 22;
    g.line('saatler_ust_cizgi', {
      x1: M,
      y1: iy + 0.75,
      x2: M + leftW,
      y2: iy + 0.75,
      stroke: COLORS.ink,
      strokeWidth: 1.5,
    });

    const hoursRows = [
      { slug: 'hafta_ici', day: 'Pazartesi – Cuma', val: '08:00 – 20:00' },
      { slug: 'cumartesi', day: 'Cumartesi', val: '09:00 – 14:00' },
      { slug: 'pazar', day: 'Pazar', val: 'Kapalı', muted: true },
      { slug: 'kan_alma', day: 'Kan Alma / Laboratuvar (Z04)', val: '08:00 – 11:00', badge: 'Z' },
    ];
    hoursRows.forEach((hr) => {
      if (hr.badge) {
        placeFloorBadge(g, `rozet_${hr.slug}`, { code: hr.badge, x: M, y: iy + 9 });
      }
      g.text(`saat_${hr.slug}_gun`, {
        text: hr.day,
        x: M + (hr.badge ? 40 : 0),
        y: iy,
        w: 310,
        h: 42,
        size: 14,
        lineHeight: 18,
        weight: hr.muted ? 'regular' : 'semibold',
        color: hr.muted ? COLORS.inkSecondary : COLORS.ink,
        valign: 'middle',
      });
      g.text(`saat_${hr.slug}_deger`, {
        text: hr.val,
        x: M + leftW - 150,
        y: iy,
        w: 150,
        h: 42,
        size: 13.5,
        lineHeight: 18,
        weight: hr.muted ? 'regular' : 'bold',
        family: 'mono',
        color: hr.muted ? COLORS.inkSecondary : COLORS.ink,
        align: 'right',
        valign: 'middle',
      });
      iy += 42;
      g.line(`saat_${hr.slug}_cizgi`, {
        x1: M,
        y1: iy + 0.5,
        x2: M + leftW,
        y2: iy + 0.5,
        stroke: COLORS.line,
        strokeWidth: 1,
      });
    });

    // Ulasim ve sigorta bilgileri
    iy += 32;
    g.text('ulasim_baslik', {
      text: 'ULAŞIM VE SİGORTA',
      x: M,
      y: iy,
      w: leftW,
      size: 12,
      lineHeight: 14,
      weight: 'bold',
      family: 'mono',
      tracking: 40,
      color: COLORS.inkSecondary,
    });
    iy += 22;
    g.line('ulasim_ust_cizgi', {
      x1: M,
      y1: iy + 0.5,
      x2: M + leftW,
      y2: iy + 0.5,
      stroke: COLORS.lineStrong,
      strokeWidth: 1,
    });

    const transitRows = [
      {
        slug: 'otopark',
        key: 'OTOPARK',
        body: 'Otopark girişi binanın arkasındadır (tek bina, arka sokaktan giriş). Hastalar için ilk 2 saat ücretsizdir.',
      },
      {
        slug: 'otobus',
        key: 'TOPLU TAŞIMA',
        body: CLINIC.transitBusNote,
      },
      {
        slug: 'sigorta',
        key: 'SİGORTA',
        body: CLINIC.insuranceNote,
      },
    ];
    transitRows.forEach((tr) => {
      const top = iy + 14;
      g.text(`ulasim_${tr.slug}_etiket`, {
        text: tr.key,
        x: M,
        y: top + 2,
        w: 108,
        size: 12,
        lineHeight: 15,
        weight: 'bold',
        family: 'mono',
        tracking: 25,
        color: COLORS.inkSecondary,
      });
      const b = g.text(`ulasim_${tr.slug}_metin`, {
        text: tr.body,
        x: M + 116,
        y: top,
        w: leftW - 116,
        size: 13.5,
        lineHeight: 20,
        color: COLORS.ink,
      });
      iy = b.bottom + 14;
      g.line(`ulasim_${tr.slug}_cizgi`, {
        x1: M,
        y1: iy + 0.5,
        x2: M + leftW,
        y2: iy + 0.5,
        stroke: COLORS.line,
        strokeWidth: 1,
      });
    });

    // Tek kirmizi uyari: 112 notu
    const emEnd = drawEmergencyNote(g, {
      x: M,
      y: iy + 28,
      w: leftW,
      groupName: 'iletisim_112_notu',
    });

    // Sag (Kolon 6-12): sematik konum krokisi + kat ozet seridi
    const mapX = webColX(6);
    const mapW = webSpanW(6, 7); // 737
    const mapH = 420;
    drawKroki(g, {
      x: mapX,
      y: contentY,
      w: mapW,
      h: mapH,
      name: 'kroki_iletisim',
    });

    // Harita altinda bina kat ozeti
    const floorStripY = contentY + mapH + 20;
    g.text('bina_kat_ozet_baslik', {
      text: 'TEK BİNA · 4 KAT YÖNLENDİRME ÖZETİ',
      x: mapX,
      y: floorStripY,
      w: mapW,
      size: 12,
      lineHeight: 14,
      weight: 'bold',
      family: 'mono',
      tracking: 35,
      color: COLORS.inkSecondary,
    });

    let flY = floorStripY + 24;
    g.group('bina_kat_rehberi', (fg) => {
      ['Z', 'K1', 'K2', 'K3'].forEach((code) => {
        const floor = FLOORS[code];
        placeFloorBadge(fg, `rozet_${code}`, { code, x: mapX, y: flY });
        fg.text(`ad_${code}`, {
          text: floor.label,
          x: mapX + 40,
          y: flY,
          w: 64,
          h: 24,
          size: 13,
          lineHeight: 16,
          weight: 'semibold',
          color: COLORS.ink,
          valign: 'middle',
        });
        fg.text(`bolum_${code}`, {
          text: floor.legend,
          x: mapX + 112,
          y: flY,
          w: mapW - 112,
          h: 24,
          size: 12.5,
          lineHeight: 16,
          color: COLORS.inkSecondary,
          valign: 'middle',
        });
        flY += 32;
      });
    }, { opened: false });

    ulasimBottom = Math.max(emEnd, flY) + 68;
    g.line('bolum_alt_cizgi', {
      x1: M,
      y1: ulasimBottom - 0.5,
      x2: R,
      y2: ulasimBottom - 0.5,
      stroke: COLORS.lineStrong,
      strokeWidth: 1,
    });
  }, { layerColor: 'green' });
  cursorY = ulasimBottom;

  // =========================================================================
  // 04. YAZISMA FORMU (Kolon 1-4 bilgi / Kolon 5-12 girdi bilesenleri)
  // =========================================================================
  let formBottom = cursorY + 560;
  doc.section('04_yazisma_formu', (g) => {
    const startY = cursorY + 64;
    const titleEnd = drawSectionTitle(g, {
      code: '02',
      title: 'Bize yazın',
      x: M,
      y: startY,
      maxW: 720,
    });

    const contentY = titleEnd + 36;
    const leftW = webSpanW(1, 4); // 411

    g.line('bilgi_ust_cizgi', {
      x1: M,
      y1: contentY + 0.5,
      x2: M + leftW,
      y2: contentY + 0.5,
      stroke: COLORS.lineStrong,
      strokeWidth: 1,
    });

    const guideTitle = g.text('yanit_baslik', {
      text: 'Yanıt süresi',
      x: M,
      y: contentY + 18,
      w: leftW,
      size: 16,
      lineHeight: 22,
      weight: 'bold',
      family: 'display',
      color: COLORS.ink,
    });
    const guideBody = g.text('yanit_metin', {
      text: 'Yazışma formundan gelen sorular hafta içi 08:30–18:00 saatleri arasında danışma ekibi tarafından yanıtlanır.',
      x: M,
      y: guideTitle.bottom + 8,
      w: leftW,
      size: 13.5,
      lineHeight: 21,
      color: COLORS.inkSecondary,
    });

    g.line('tibbi_not_cizgi', {
      x1: M,
      y1: guideBody.bottom + 20,
      x2: M + leftW,
      y2: guideBody.bottom + 20,
      stroke: COLORS.line,
      strokeWidth: 1,
    });
    const medTitle = g.text('tibbi_not_baslik', {
      text: 'Tıbbi danışma notu',
      x: M,
      y: guideBody.bottom + 36,
      w: leftW,
      size: 16,
      lineHeight: 22,
      weight: 'bold',
      family: 'display',
      color: COLORS.ink,
    });
    g.text('tibbi_not_metin', {
      text: 'Bu form üzerinden tanı veya ilaç önerisi verilmez. Muayene ve tetkik için randevu alabilir veya danışmayı arayabilirsiniz.',
      x: M,
      y: medTitle.bottom + 8,
      w: leftW,
      size: 13.5,
      lineHeight: 21,
      color: COLORS.inkSecondary,
    });

    // Sag form (Kolon 5-12)
    const fCol1X = webColX(5);
    const fCol1W = webSpanW(5, 4); // 411
    const fCol2X = webColX(9);
    const fCol2W = webSpanW(9, 4); // 411
    const fFullW = webSpanW(5, 8); // 845
    let fy = contentY;

    // Ad + Telefon
    g.text('etiket_ad', {
      text: 'AD SOYAD',
      x: fCol1X,
      y: fy,
      w: fCol1W,
      size: 12,
      lineHeight: 14,
      weight: 'bold',
      family: 'mono',
      tracking: 35,
      color: COLORS.inkSecondary,
    });
    g.text('etiket_telefon', {
      text: 'TELEFON',
      x: fCol2X,
      y: fy,
      w: fCol2W,
      size: 12,
      lineHeight: 14,
      weight: 'bold',
      family: 'mono',
      tracking: 35,
      color: COLORS.inkSecondary,
    });
    fy += 20;
    g.akilli('girdi_iletisim_ad', girdi({
      tur: 'metin',
      durum: 'odak',
      etiket: 'Adınız ve soyadınız',
      w: fCol1W,
      h: 48,
    }), { x: fCol1X, y: fy });
    g.akilli('girdi_iletisim_telefon', girdi({
      tur: 'metin',
      durum: 'normal',
      etiket: '0 (5XX) XXX XX XX',
      w: fCol2W,
      h: 48,
    }), { x: fCol2X, y: fy });

    // Konu secimi
    fy += 68;
    g.text('etiket_konu', {
      text: 'KONU',
      x: fCol1X,
      y: fy,
      w: fFullW,
      size: 12,
      lineHeight: 14,
      weight: 'bold',
      family: 'mono',
      tracking: 35,
      color: COLORS.inkSecondary,
    });
    fy += 20;
    g.akilli('girdi_iletisim_konu', girdi({
      tur: 'secim',
      durum: 'normal',
      etiket: 'Konu seçin · Randevu / Tahlil Sonucu / Ulaşım / Diğer',
      w: fFullW,
      h: 48,
    }), { x: fCol1X, y: fy });

    // Mesaj
    fy += 68;
    g.text('etiket_mesaj', {
      text: 'MESAJINIZ',
      x: fCol1X,
      y: fy,
      w: fFullW,
      size: 12,
      lineHeight: 14,
      weight: 'bold',
      family: 'mono',
      tracking: 35,
      color: COLORS.inkSecondary,
    });
    fy += 20;
    g.akilli('girdi_iletisim_mesaj', girdi({
      tur: 'metin',
      durum: 'normal',
      etiket: 'Sorunuzu veya talebinizi kısaca yazın',
      w: fFullW,
      h: 108,
    }), { x: fCol1X, y: fy });

    // KVKK onay kutusu
    fy += 126;
    g.akilli('girdi_iletisim_kvkk', girdi({
      tur: 'onay',
      durum: 'normal',
      etiket: 'KVKK aydınlatma metnini okudum, tarafıma dönüş yapılmasını onaylıyorum.',
      w: fFullW,
      h: 44,
    }), { x: fCol1X, y: fy });

    // Gonder dugmesi
    fy += 60;
    g.akilli('buton_iletisim_gonder', butonBileseni({
      tur: 'birincil',
      durum: 'normal',
      etiket: 'Mesajı Gönder',
      w: 186,
      h: 48,
      fontSize: 14,
    }), { x: fCol1X, y: fy });

    formBottom = fy + 48 + 72;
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
  // 05. SIK SORULAN 4 SOMUT SORU (DUZ LISTE — KART/AKORDEON DEGIL, Kolon 1-12)
  // =========================================================================
  let faqBottom = cursorY + 460;
  doc.section('05_sik_sorulanlar', (g) => {
    const startY = cursorY + 64;
    const titleEnd = drawSectionTitle(g, {
      code: '03',
      title: 'Sık sorulan sorular',
      x: M,
      y: startY,
      maxW: 720,
    });

    const listY = titleEnd + 36;
    const qX = webColX(1);
    const qW = webSpanW(1, 5); // 519
    const aX = webColX(6);
    const aW = webSpanW(6, 7); // 737

    const faqs = [
      {
        num: '01',
        q: 'Kan tahlili için aç gelmek gerekir mi?',
        a: 'Kan alma birimi (Z04) 08:00–11:00 saatleri arasında çalışır. Açlık kan şekeri ve kolesterol testleri için 8–10 saat açlık gerekir; su içebilirsiniz.',
      },
      {
        num: '02',
        q: 'Randevuya geç kalırsam ne olur?',
        a: 'Randevunuzdan 15 dakika önce zemin kat danışmada (Z01) kayıt yaptırmanız gerekir. 15 dakikayı aşan gecikmelerde sıranız bir sonraki uygun saate aktarılır.',
      },
      {
        num: '03',
        q: 'Kontrol muayenesi ücretsiz mi?',
        a: 'Aynı bölümde ilk muayeneden sonraki 10 gün içinde yapılan sonuç değerlendirme ve kontrol muayenesi ücretsizdir.',
      },
      {
        num: '04',
        q: 'Otopark ve engelli erişimi nasıl sağlanır?',
        a: 'Otopark girişi binanın arkasındadır ve hastalar için ilk 2 saat ücretsizdir. Zemin kat girişi düz ayaktır; kuzey-batı köşedeki asansör tüm katlara çıkar.',
      },
    ];

    let qy = listY;
    g.line('soru_ust_cizgi', {
      x1: M,
      y1: qy + 0.75,
      x2: R,
      y2: qy + 0.75,
      stroke: COLORS.ink,
      strokeWidth: 1.5,
    });

    g.group('soru_listesi', (sg) => {
      faqs.forEach((fq, idx) => {
        const top = qy + 20;
        sg.group(`soru_${fq.num}`, (qg) => {
          qg.text('numara', {
            text: fq.num,
            x: qX,
            y: top + 1,
            w: 36,
            size: 12.5,
            lineHeight: 18,
            weight: 'bold',
            family: 'mono',
            color: COLORS.inkSecondary,
          });
          const qm = qg.text('soru', {
            text: fq.q,
            x: qX + 42,
            y: top,
            w: qW - 42,
            size: 16,
            lineHeight: 22,
            weight: 'semibold',
            color: COLORS.ink,
          });
          const am = qg.text('yanit', {
            text: fq.a,
            x: aX,
            y: top,
            w: aW,
            size: 14,
            lineHeight: 22,
            color: COLORS.inkSecondary,
          });
          const nextY = Math.max(qm.bottom, am.bottom) + 20;
          qg.line('alt_cizgi', {
            x1: M,
            y1: nextY + 0.5,
            x2: R,
            y2: nextY + 0.5,
            stroke: idx === faqs.length - 1 ? COLORS.lineStrong : COLORS.line,
            strokeWidth: 1,
          });
          qy = nextY;
        }, { opened: false });
      });
    });

    faqBottom = qy + 80;
  }, { layerColor: 'gray' });
  cursorY = faqBottom;

  // =========================================================================
  // 06. ALT BILGI (ORTAK FONKSIYON)
  // =========================================================================
  cursorY = addWebFooter(doc, cursorY, '06_alt_bilgi');
  doc.height = Math.round(cursorY);
  return doc;
}

module.exports = { buildIletisimDoc };
