'use strict';

const { COLORS, FLOORS, CLINIC, RADIUS, SPACE, webColX, webSpanW } = require('./lib/tokens');
const { DocBuilder } = require('./lib/doc');
const { place3dRender } = require('./lib/assets3d');
const { butonBileseni, girdi } = require('./lib/bilesenler');
const { drawKapiTabelasi } = require('./lib/kapiTabelasi');
const {
  clamp,
  placeFloorBadge,
  drawSectionTitle,
  drawBreadcrumb,
  drawFlatPinTag,
  drawEmergencyNote,
  addWebHeader,
  addWebFooter,
} = require('./web');

// ---------------------------------------------------------------------------
// Web ic sayfa 1: Kardiyoloji (1440 px, 12 kolon izgara)
// ---------------------------------------------------------------------------

function buildKardiyolojiDoc(assets3d = null) {
  const W = SPACE.webWidth;      // 1440
  const M = SPACE.webMargin;     // 80
  const CW = SPACE.webContainer; // 1280
  const R = M + CW;              // 1360

  const doc = new DocBuilder(W, 3800, { background: COLORS.bg });
  let cursorY = 0;

  // =========================================================================
  // 01. UST BAR (ORTAK FONKSIYON)
  // =========================================================================
  cursorY = addWebHeader(doc, { activeNav: 'bolumler' });

  // =========================================================================
  // 02. BOLUM BASLIGI + EKMEK KIRINTISI (Kolon 1-8 / Kolon 9-12)
  // =========================================================================
  let heroBottom = cursorY + 340;
  doc.section('02_bolum_basligi', (g) => {
    const topY = cursorY + 32;
    const bcEnd = drawBreadcrumb(g, [
      { slug: 'ana_sayfa', label: 'Ana Sayfa' },
      { slug: 'bolumler', label: 'Bölümler' },
      { slug: 'kardiyoloji', label: 'Kardiyoloji' },
    ], { x: M, y: topY });

    // K2 kat renk seridi (yalniz kat/bolum anlaminda)
    const stripY = bcEnd + 24;
    g.rect('kat_seridi_K2', {
      x: M,
      y: stripY,
      w: CW,
      h: 4,
      fill: FLOORS.K2.color,
    });

    const bodyY = stripY + 28;
    const leftW = webSpanW(1, 7); // 737

    placeFloorBadge(g, 'kat_rozeti_K2', { code: 'K2', x: M, y: bodyY });
    g.text('kat_oda_ust', {
      text: '2. KAT · ODA 204 · EKG / EFOR: ODA 205',
      x: M + 40,
      y: bodyY,
      w: leftW - 40,
      h: 24,
      size: 12,
      lineHeight: 16,
      weight: 'bold',
      family: 'mono',
      tracking: 30,
      color: COLORS.ink,
      valign: 'middle',
    });

    const h1 = g.text('sayfa_basligi', {
      text: 'Kardiyoloji · K2 · Oda 204',
      x: M,
      y: bodyY + 38,
      w: leftW,
      size: 46,
      lineHeight: 52,
      weight: 'bold',
      family: 'display',
      tracking: -14,
      color: COLORS.ink,
    });

    const lead = g.text('giris_aciklama', {
      text: 'Kalp ve damar hastalıkları muayenesi, dinlenme EKG kaydı ve efor testi 2. kattaki 204 ve 205 numaralı odalarda yapılır. Kayıt işlemi zemin katta Z01 bankosunda tamamlanır.',
      x: M,
      y: h1.bottom + 18,
      w: webSpanW(1, 6),
      size: 15.5,
      lineHeight: 24,
      color: COLORS.ink,
    });

    const ctaY = lead.bottom + 28;
    g.akilli('buton_kardiyoloji_randevu', butonBileseni({
      tur: 'birincil',
      durum: 'normal',
      etiket: 'Randevu Al',
      w: 162,
      h: 48,
      fontSize: 14,
    }), { x: M, y: ctaY });
    g.akilli('buton_kardiyoloji_yol_tarifi', butonBileseni({
      tur: 'ikincil',
      durum: 'normal',
      etiket: 'Oda 204 Yol Tarifi',
      w: 190,
      h: 48,
      fontSize: 14,
      icon: 'navigation',
    }), { x: M + 174, y: ctaY });

    // Sag ozet rayi (Kolon 9-12)
    const railX = webColX(9);
    const railW = webSpanW(9, 4); // 411
    let ry = bodyY;
    g.line('ozet_ust_cizgi', {
      x1: railX,
      y1: ry + 0.5,
      x2: R,
      y2: ry + 0.5,
      stroke: COLORS.ink,
      strokeWidth: 1.5,
    });

    const summaryRows = [
      { slug: 'konum', key: 'KONUM', val: '2. Kat (K2) · Oda 204' },
      { slug: 'tetkik', key: 'EKG / EFOR', val: 'Oda 205 (bitişik oda)' },
      { slug: 'hekim', key: 'HEKİM', val: 'Uzm. Dr. Mehmet Özkan' },
      { slug: 'gunler', key: 'GÜNLER', val: 'Salı – Cuma · 08:30–16:30' },
      { slug: 'ilk_bos', key: 'İLK BOŞ', val: `${CLINIC.todayLabel} · 13:30` },
    ];
    summaryRows.forEach((sr) => {
      g.text(`ozet_key_${sr.slug}`, {
        text: sr.key,
        x: railX,
        y: ry,
        w: 112,
        h: 42,
        size: 12,
        lineHeight: 15,
        weight: 'bold',
        family: 'mono',
        tracking: 30,
        color: COLORS.ink,
        valign: 'middle',
      });
      g.text(`ozet_val_${sr.slug}`, {
        text: sr.val,
        x: railX + 116,
        y: ry,
        w: railW - 116,
        h: 42,
        size: 13.5,
        lineHeight: 18,
        weight: sr.slug === 'ilk_bos' ? 'semibold' : 'regular',
        color: COLORS.ink,
        align: 'right',
        valign: 'middle',
      });
      ry += 42;
      g.line(`ozet_cizgi_${sr.slug}`, {
        x1: railX,
        y1: ry + 0.5,
        x2: R,
        y2: ry + 0.5,
        stroke: COLORS.line,
        strokeWidth: 1,
      });
    });

    heroBottom = Math.max(ctaY + 48, ry) + 64;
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
  // 03. NE ZAMAN GELINIR? (BELIRTI LISTESI — TANI KOYMAYAN DIL, Kolon 1-7 / 8-12)
  // =========================================================================
  let belirtiBottom = cursorY + 420;
  doc.section('03_ne_zaman_gelinir', (g) => {
    const startY = cursorY + 64;
    const titleEnd = drawSectionTitle(g, {
      code: '01',
      title: 'Ne zaman gelinir?',
      x: M,
      y: startY,
      maxW: 720,
      rightNote: 'Bilgilendirme amaçlıdır, tanı yerine geçmez',
      containerRight: R,
    });

    const contentY = titleEnd + 36;
    const leftW = webSpanW(1, 7); // 737
    const symptoms = [
      { num: '01', text: 'Göğüste baskı, sıkışma veya yürüyüş ve merdivenle artan ağrı hissedildiğinde' },
      { num: '02', text: 'Çarpıntı, düzensiz kalp atımı veya açıklanamayan baş dönmesi yaşandığında' },
      { num: '03', text: 'Günlük efor sırasında çabuk yorulma ve nefes darlığı oluştuğunda' },
      { num: '04', text: 'Tansiyon ölçümleri düzenli olarak yüksek çıktığında veya ilaç takibi gerektiğinde' },
      { num: '05', text: 'Ayak bileklerinde ve bacaklarda tekrarlayan şişlik görüldüğünde' },
      { num: '06', text: 'Ailede erken yaşta kalp hastalığı öyküsü bulunanların periyodik kontrolünde' },
    ];

    let sy = contentY;
    g.line('belirti_ust_cizgi', {
      x1: M,
      y1: sy + 0.5,
      x2: M + leftW,
      y2: sy + 0.5,
      stroke: COLORS.lineStrong,
      strokeWidth: 1,
    });

    g.group('belirti_listesi', (bg) => {
      symptoms.forEach((item) => {
        const top = sy + 14;
        bg.text(`no_${item.num}`, {
          text: item.num,
          x: M,
          y: top + 1,
          w: 36,
          size: 12.5,
          lineHeight: 18,
          weight: 'bold',
          family: 'mono',
          color: COLORS.inkSecondary,
        });
        const t = bg.text(`madde_${item.num}`, {
          text: item.text,
          x: M + 44,
          y: top,
          w: leftW - 44,
          size: 14.5,
          lineHeight: 22,
          color: COLORS.ink,
        });
        const nextY = t.bottom + 14;
        bg.line(`cizgi_${item.num}`, {
          x1: M,
          y1: nextY + 0.5,
          x2: M + leftW,
          y2: nextY + 0.5,
          stroke: COLORS.line,
          strokeWidth: 1,
        });
        sy = nextY;
      });
    });

    // Sag (Kolon 8-12): degerlendirme notu + 112 acil uyarisi
    const rightX = webColX(8);
    const rightW = webSpanW(8, 5); // 519
    g.line('not_ust_cizgi', {
      x1: rightX,
      y1: contentY + 0.5,
      x2: R,
      y2: contentY + 0.5,
      stroke: COLORS.lineStrong,
      strokeWidth: 1,
    });
    const noteTitle = g.text('degerlendirme_baslik', {
      text: 'Hekim değerlendirmesi hakkında',
      x: rightX,
      y: contentY + 18,
      w: rightW,
      size: 17,
      lineHeight: 22,
      weight: 'bold',
      family: 'display',
      color: COLORS.ink,
    });
    const noteBody = g.text('degerlendirme_metin', {
      text: 'Bu belirtiler tek başına bir hastalık tanısı anlamına gelmez. Hangi tetkikin (EKG, efor testi veya kan tahlili) gerekli olduğuna muayene sonrasında hekim karar verir. Önceki raporlarınızı yanınızda getirmeniz değerlendirmeyi hızlandırır.',
      x: rightX,
      y: noteTitle.bottom + 10,
      w: rightW,
      size: 14,
      lineHeight: 22,
      color: COLORS.inkSecondary,
    });

    const emEnd = drawEmergencyNote(g, {
      x: rightX,
      y: noteBody.bottom + 28,
      w: rightW,
      text: "Ani başlayan şiddetli göğüs ağrısı, soğuk terleme veya bayılma durumunda 112'yi arayın; kliniğimizde acil servis yoktur.",
      groupName: 'kardiyoloji_112_notu',
    });

    belirtiBottom = Math.max(sy, emEnd) + 68;
    g.line('bolum_alt_cizgi', {
      x1: M,
      y1: belirtiBottom - 0.5,
      x2: R,
      y2: belirtiBottom - 0.5,
      stroke: COLORS.lineStrong,
      strokeWidth: 1,
    });
  }, { layerColor: 'yellow' });
  cursorY = belirtiBottom;

  // =========================================================================
  // 04. YAPILAN ISLEMLER TABLOSU (MUAYENE, EKG, EFOR — FIYAT YOK, Kolon 1-12)
  // =========================================================================
  let islemBottom = cursorY + 420;
  doc.section('04_yapilan_islemler', (g) => {
    const startY = cursorY + 64;
    const titleEnd = drawSectionTitle(g, {
      code: '02',
      title: 'Yapılan işlemler',
      x: M,
      y: startY,
      maxW: 720,
      rightNote: 'Süreler ortalama muayene akışına göredir',
      containerRight: R,
    });

    const tableY = titleEnd + 36;
    const cols = {
      name: { x: webColX(1), w: webSpanW(1, 3) },
      scope: { x: webColX(4), w: webSpanW(4, 5) },
      room: { x: webColX(9), w: webSpanW(9, 2) },
      dur: { x: webColX(11), w: webSpanW(11, 2) },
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

    g.group('tablo_baslik', (th) => {
      [
        { slug: 'islem', label: 'İŞLEM', col: cols.name, align: 'left' },
        { slug: 'kapsam', label: 'KAPSAM', col: cols.scope, align: 'left' },
        { slug: 'oda', label: 'KAT / ODA', col: cols.room, align: 'left' },
        { slug: 'sure', label: 'SÜRE', col: cols.dur, align: 'right' },
      ].forEach((hd) => {
        th.text(`sutun_${hd.slug}`, {
          text: hd.label,
          x: hd.col.x,
          y: tableY,
          w: hd.col.w,
          h: headH,
          size: 12,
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

    const procedures = [
      {
        slug: 'muayene',
        name: 'Kardiyoloji Muayenesi',
        scope: 'Tıbbi öykü alma, tansiyon ölçümü, kalp ve akciğer dinleme, düzenli ilaçların gözden geçirilmesi.',
        room: 'Oda 204',
        dur: '20 – 25 dk',
      },
      {
        slug: 'ekg',
        name: 'Elektrokardiyografi (EKG)',
        scope: 'Dinlenme hâlinde 12 derivasyonlu kalp ritmi kaydı; aynı gün hekim tarafından değerlendirilir.',
        room: 'Oda 205',
        dur: '10 dk',
      },
      {
        slug: 'efor',
        name: 'Efor Testi (Treadmill)',
        scope: 'Koşu bandında kontrollü yük altında kalp ritmi ve kan basıncı izlemi; randevu ile yapılır.',
        room: 'Oda 205',
        dur: '30 – 40 dk',
      },
      {
        slug: 'kontrol',
        name: 'Kontrol Muayenesi',
        scope: 'EKG, efor ve laboratuvar sonuçlarının birlikte değerlendirilmesi ve takip planı.',
        room: 'Oda 204',
        dur: '15 dk',
      },
    ];

    const rowH = 68;
    let ry = tableY + headH;
    g.group('islem_satirlari', (tb) => {
      procedures.forEach((pr, idx) => {
        tb.group(`satir_${pr.slug}`, (rg) => {
          rg.text('ad', {
            text: pr.name,
            x: cols.name.x,
            y: ry,
            w: cols.name.w,
            h: rowH,
            size: 14.5,
            lineHeight: 19,
            weight: 'semibold',
            color: COLORS.ink,
            valign: 'middle',
          });
          rg.text('kapsam', {
            text: pr.scope,
            x: cols.scope.x,
            y: ry,
            w: cols.scope.w,
            h: rowH,
            size: 13.5,
            lineHeight: 19,
            color: COLORS.inkSecondary,
            valign: 'middle',
          });
          placeFloorBadge(rg, 'kat_rozeti', {
            code: 'K2',
            x: cols.room.x,
            y: ry + (rowH - 24) / 2,
          });
          rg.text('oda', {
            text: pr.room,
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
          rg.text('sure', {
            text: pr.dur,
            x: cols.dur.x,
            y: ry,
            w: cols.dur.w,
            h: rowH,
            size: 13.5,
            lineHeight: 18,
            weight: 'bold',
            family: 'mono',
            color: COLORS.ink,
            align: 'right',
            valign: 'middle',
          });
          rg.line('alt_cizgi', {
            x1: M,
            y1: ry + rowH + 0.5,
            x2: R,
            y2: ry + rowH + 0.5,
            stroke: idx === procedures.length - 1 ? COLORS.lineStrong : COLORS.line,
            strokeWidth: 1,
          });
        }, { opened: false });
        ry += rowH;
      });
    });

    const foot = g.text('islem_dipnot', {
      text: 'Gerekli görülen kan tahlilleri zemin kattaki Laboratuvar (Z04) biriminde 08:00–11:00 saatleri arasında alınır.',
      x: M,
      y: ry + 16,
      w: CW,
      size: 12.5,
      lineHeight: 18,
      color: COLORS.inkSecondary,
    });

    islemBottom = foot.bottom + 68;
    g.line('bolum_alt_cizgi', {
      x1: M,
      y1: islemBottom - 0.5,
      x2: R,
      y2: islemBottom - 0.5,
      stroke: COLORS.lineStrong,
      strokeWidth: 1,
    });
  }, { layerColor: 'green' });
  cursorY = islemBottom;

  // =========================================================================
  // 05. HEKIM MEHMET OZKAN VE HAFTALIK SAATLERI (Kolon 1-5 / Kolon 6-12)
  // =========================================================================
  let hekimBottom = cursorY + 420;
  doc.section('05_hekim_saatleri', (g) => {
    const startY = cursorY + 64;
    const titleEnd = drawSectionTitle(g, {
      code: '03',
      title: 'Bölüm hekimi ve haftalık saatler',
      x: M,
      y: startY,
      maxW: 800,
    });

    const contentY = titleEnd + 36;
    const leftW = webSpanW(1, 5); // 519

    // Sol: Hekim profili (kart degil, temiz belge blok hizasi)
    g.group('hekim_mehmet_ozkan', (hg) => {
      drawKapiTabelasi(hg, 'kapi_tabelasi_204', {
        kat: 'K2',
        oda: '204',
        x: M,
        y: contentY,
        w: 120,
        h: 120,
      });
      hg.text('ad', {
        text: 'Uzm. Dr. Mehmet Özkan',
        x: M + 144,
        y: contentY + 6,
        w: leftW - 144,
        size: 24,
        lineHeight: 28,
        weight: 'bold',
        family: 'display',
        color: COLORS.ink,
      });
      hg.text('unvan', {
        text: 'Kardiyoloji Uzmanı',
        x: M + 144,
        y: contentY + 38,
        w: leftW - 144,
        size: 14.5,
        lineHeight: 20,
        weight: 'semibold',
        color: COLORS.inkSecondary,
      });
      placeFloorBadge(hg, 'kat_rozeti_K2', {
        code: 'K2',
        x: M + 144,
        y: contentY + 68,
      });
      hg.text('oda_bilgi', {
        text: 'Oda 204 · EKG / Efor: 205',
        x: M + 184,
        y: contentY + 68,
        w: leftW - 184,
        h: 24,
        size: 13,
        lineHeight: 18,
        family: 'mono',
        color: COLORS.ink,
        valign: 'middle',
      });

      hg.line('hekim_ayirici', {
        x1: M,
        y1: contentY + 142.5,
        x2: M + leftW,
        y2: contentY + 142.5,
        stroke: COLORS.line,
        strokeWidth: 1,
      });
      hg.text('ilgi_alanlari_etiket', {
        text: 'ÇALIŞMA ALANLARI',
        x: M,
        y: contentY + 158,
        w: leftW,
        size: 12,
        lineHeight: 14,
        weight: 'bold',
        family: 'mono',
        tracking: 40,
        color: COLORS.inkSecondary,
      });
      hg.text('ilgi_alanlari', {
        text: 'Erişkin kardiyoloji muayenesi, hipertansiyon takibi, ritim değerlendirmesi, EKG ve efor testi yorumlama.',
        x: M,
        y: contentY + 178,
        w: leftW,
        size: 14,
        lineHeight: 22,
        color: COLORS.inkSecondary,
      });
    });

    // Sag (Kolon 6-12): haftalik calisma saatleri tablosu
    const rightX = webColX(6);
    const rightW = webSpanW(6, 7); // 737
    const schedule = [
      { slug: 'pazartesi', day: 'Pazartesi', hours: 'Muayene yok', note: '—', active: false },
      { slug: 'sali', day: 'Salı', hours: '08:30 – 16:30', note: 'Oda 204 · EKG / Efor: 205', active: true },
      { slug: 'carsamba', day: 'Çarşamba (Bugün · 30 Aralık)', hours: '08:30 – 16:30', note: 'İlk boş: 13:30', active: true, today: true },
      { slug: 'persembe', day: 'Perşembe', hours: '08:30 – 16:30', note: 'Oda 204 · EKG / Efor: 205', active: true },
      { slug: 'cuma', day: 'Cuma', hours: '08:30 – 16:30', note: 'Oda 204 · EKG / Efor: 205', active: true },
      { slug: 'cumartesi', day: 'Cumartesi', hours: 'Muayene yok', note: '—', active: false },
    ];

    let wy = contentY;
    g.line('saat_tablo_ust', {
      x1: rightX,
      y1: wy + 0.75,
      x2: R,
      y2: wy + 0.75,
      stroke: COLORS.ink,
      strokeWidth: 1.5,
    });

    const wRowH = 44;
    g.group('haftalik_saatler', (wg) => {
      schedule.forEach((row, idx) => {
        wg.group(`gun_${row.slug}`, (rg) => {
          if (row.today) {
            rg.rect('bugun_vurgu', {
              x: rightX,
              y: wy + 1,
              w: rightW,
              h: wRowH - 1,
              fill: COLORS.paperAlt,
            });
          }
          rg.text('gun_adi', {
            text: row.day,
            x: rightX + (row.today ? 10 : 0),
            y: wy,
            w: 270,
            h: wRowH,
            size: 13.5,
            lineHeight: 18,
            weight: row.today ? 'bold' : (row.active ? 'semibold' : 'regular'),
            color: row.active ? COLORS.ink : COLORS.inkSecondary,
            valign: 'middle',
          });
          rg.text('saat', {
            text: row.hours,
            x: rightX + 290,
            y: wy,
            w: 170,
            h: wRowH,
            size: 13,
            lineHeight: 18,
            weight: row.active ? 'bold' : 'regular',
            family: 'mono',
            color: row.active ? COLORS.ink : COLORS.inkSecondary,
            valign: 'middle',
          });
          rg.text('not', {
            text: row.note,
            x: R - 250,
            y: wy,
            w: 240,
            h: wRowH,
            size: 12.5,
            lineHeight: 18,
            weight: row.today ? 'bold' : 'regular',
            family: 'mono',
            color: row.today ? COLORS.ink : COLORS.inkSecondary,
            align: 'right',
            valign: 'middle',
          });
          rg.line('alt_cizgi', {
            x1: rightX,
            y1: wy + wRowH + 0.5,
            x2: R,
            y2: wy + wRowH + 0.5,
            stroke: idx === schedule.length - 1 ? COLORS.lineStrong : COLORS.line,
            strokeWidth: 1,
          });
        }, { opened: false });
        wy += wRowH;
      });
    });

    hekimBottom = Math.max(contentY + 244, wy) + 68;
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
  // 06. MUAYENEYE HAZIRLIK LISTESI (2 sutunlu numarali liste, Kolon 1-6 / 7-12)
  // =========================================================================
  let hazirlikBottom = cursorY + 340;
  doc.section('06_muayeneye_hazirlik', (g) => {
    const startY = cursorY + 64;
    const titleEnd = drawSectionTitle(g, {
      code: '04',
      title: 'Muayeneye hazırlık',
      x: M,
      y: startY,
      maxW: 720,
    });

    const contentY = titleEnd + 36;
    const col1X = webColX(1);
    const col2X = webColX(7);
    const colW = webSpanW(1, 6); // 628

    const prepLeft = [
      {
        num: '01',
        title: '15 dakika önce danışmaya uğrayın',
        body: 'T.C. kimlik kartınızla zemin kat Z01 bankosunda kayıt yaptırıp sıra numaranızı alın.',
      },
      {
        num: '02',
        title: 'Kullandığınız ilaçların listesini getirin',
        body: 'Düzenli aldığınız tüm ilaçların adlarını ve günlük dozlarını not ederek yanınızda bulundurun.',
      },
      {
        num: '03',
        title: 'Eski EKG ve tahlil belgeleriniz',
        body: 'Son 6 aya ait EKG, ekokardiyografi veya kan tahlili sonuçlarınız varsa muayeneye getirin.',
      },
    ];
    const prepRight = [
      {
        num: '04',
        title: 'Efor testi için uygun kıyafet',
        body: 'Efor testi planlandıysa yürüyüş ayakkabısı ve göğüs elektrotları için iki parçalı rahat kıyafet giyin.',
      },
      {
        num: '05',
        title: 'Test öncesi yeme ve içme',
        body: 'Efor testinden 2 saat önce ağır yemek, kahve ve sigaradan kaçının; su içebilirsiniz.',
      },
      {
        num: '06',
        title: 'İlaçlarınızı hekim onayı olmadan kesmeyin',
        body: 'Hekiminiz özellikle belirtmedikçe tansiyon veya kalp ilaçlarınızı randevu günü bırakmayın.',
      },
    ];

    function drawPrepColumn(groupName, list, x) {
      let py = contentY;
      g.line(`${groupName}_ust_cizgi`, {
        x1: x,
        y1: py + 0.5,
        x2: x + colW,
        y2: py + 0.5,
        stroke: COLORS.lineStrong,
        strokeWidth: 1,
      });
      g.group(groupName, (pg) => {
        list.forEach((item) => {
          const top = py + 16;
          pg.group(`hazirlik_${item.num}`, (hg) => {
            hg.text('numara', {
              text: item.num,
              x,
              y: top + 1,
              w: 36,
              size: 13,
              lineHeight: 18,
              weight: 'bold',
              family: 'mono',
              color: COLORS.inkSecondary,
            });
            const t = hg.text('baslik', {
              text: item.title,
              x: x + 42,
              y: top,
              w: colW - 42,
              size: 15.5,
              lineHeight: 20,
              weight: 'semibold',
              color: COLORS.ink,
            });
            const b = hg.text('aciklama', {
              text: item.body,
              x: x + 42,
              y: t.bottom + 4,
              w: colW - 42,
              size: 13.5,
              lineHeight: 20,
              color: COLORS.inkSecondary,
            });
            const next = b.bottom + 16;
            hg.line('alt_cizgi', {
              x1: x,
              y1: next + 0.5,
              x2: x + colW,
              y2: next + 0.5,
              stroke: COLORS.line,
              strokeWidth: 1,
            });
            py = next;
          }, { opened: false });
        });
      });
      return py;
    }

    const leftEnd = drawPrepColumn('hazirlik_sol', prepLeft, col1X);
    const rightEnd = drawPrepColumn('hazirlik_sag', prepRight, col2X);

    hazirlikBottom = Math.max(leftEnd, rightEnd) + 68;
    g.line('bolum_alt_cizgi', {
      x1: M,
      y1: hazirlikBottom - 0.5,
      x2: R,
      y2: hazirlikBottom - 0.5,
      stroke: COLORS.lineStrong,
      strokeWidth: 1,
    });
  }, { layerColor: 'gray' });
  cursorY = hazirlikBottom;

  // =========================================================================
  // 07. 2. KAT ROTA (kat-2-rota 3D render'i — Kolon 1-4 / Kolon 5-12)
  // =========================================================================
  let rotaBottom = cursorY + 720;
  doc.section('07_kat_rotasi', (g) => {
    const startY = cursorY + 64;
    const titleEnd = drawSectionTitle(g, {
      code: '05',
      title: '2. Kat · Oda 204 yol tarifi',
      x: M,
      y: startY,
      maxW: 720,
      rightNote: 'Asansör kuzey-batı köşededir',
      containerRight: R,
    });

    const contentY = titleEnd + 36;
    const leftW = webSpanW(1, 4); // 411

    const steps = [
      { num: '1', title: 'Zemin katta kayıt (Z01)', body: 'Girişten hemen sonra danışma bankosunda kimliğinizle kaydınızı tamamlayın.' },
      { num: '2', title: 'Asansörle 2. kata (K2) çıkın', body: 'Kuzey-batı köşedeki asansör ve merdiven doğrudan mavi K2 katına çıkar.' },
      { num: '3', title: '35 metre düz ilerleyin', body: 'Asansörden çıkınca koridoru takip edin; Kardiyoloji (Oda 204) sağda, EKG/efor (Oda 205) bitişiğindedir.' },
    ];

    let sy = contentY;
    g.line('adim_ust_cizgi', {
      x1: M,
      y1: sy + 0.5,
      x2: M + leftW,
      y2: sy + 0.5,
      stroke: COLORS.lineStrong,
      strokeWidth: 1,
    });
    g.group('rota_adimlari', (sg) => {
      steps.forEach((st) => {
        const top = sy + 16;
        sg.group(`adim_${st.num}`, (ag) => {
          ag.text('numara', {
            text: st.num,
            x: M,
            y: top,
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
            y: top + 1,
            w: leftW - 36,
            size: 15,
            lineHeight: 20,
            weight: 'semibold',
            color: COLORS.ink,
          });
          const b = ag.text('aciklama', {
            text: st.body,
            x: M + 36,
            y: t.bottom + 4,
            w: leftW - 36,
            size: 13.5,
            lineHeight: 20,
            color: COLORS.inkSecondary,
          });
          const next = b.bottom + 16;
          ag.line('alt_cizgi', {
            x1: M,
            y1: next + 0.5,
            x2: M + leftW,
            y2: next + 0.5,
            stroke: COLORS.line,
            strokeWidth: 1,
          });
          sy = next;
        }, { opened: false });
      });
    });

    // Sag: 3d_kat_2_rota render'i (Kolon 5-12)
    const rightX = webColX(5);
    const rightW = webSpanW(5, 8); // 845
    const stripH = 40;

    g.group('rota_ust_serit', (rs) => {
      rs.line('ust_cizgi', { x1: rightX, y1: contentY + 0.5, x2: R, y2: contentY + 0.5, stroke: COLORS.ink, strokeWidth: 1.5 });
      placeFloorBadge(rs, 'rozet_K2', { code: 'K2', x: rightX, y: contentY + 8 });
      rs.text('baslik', {
        text: '2. Kat · Kardiyoloji (Oda 204) ve EKG / Efor (Oda 205)',
        x: rightX + 40,
        y: contentY,
        w: 480,
        h: stripH,
        size: 14,
        lineHeight: 18,
        weight: 'semibold',
        color: COLORS.ink,
        valign: 'middle',
      });
      rs.text('mesafe', {
        text: 'ASANSÖR → ODA 204 · 35 m',
        x: R - 240,
        y: contentY,
        w: 240,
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
    const mapH = 528;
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
        points: [[ptElev.x, ptElev.y], [ptElev.x, elevTagY + 26]],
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

      const roomTagX = clamp(Math.round(pt204.x - 24), plan.x + 16, plan.x + plan.w - 224);
      let roomTagY = clamp(Math.round(pt204.y + 28), plan.y + 16, plan.y + plan.h - 46);
      if (Math.abs(roomTagY - elevTagY) < 42) {
        roomTagY = clamp(plan.y + plan.h - 48, plan.y + 56, plan.y + plan.h - 46);
      }
      re.polyline('leader_oda_204', {
        points: [[pt204.x, pt204.y], [pt204.x, roomTagY]],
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
    });

    const mapCap = g.text('rota_notu', {
      text: 'Yürüyüş yaklaşık 1 dakika. Tekerlekli sandalye erişimi asansör ve koridor boyunca kesintisizdir.',
      x: rightX,
      y: mapY + mapH + 14,
      w: rightW,
      size: 12.5,
      lineHeight: 18,
      color: COLORS.inkSecondary,
    });

    rotaBottom = Math.max(sy, mapCap.bottom) + 68;
    g.line('bolum_alt_cizgi', {
      x1: M,
      y1: rotaBottom - 0.5,
      x2: R,
      y2: rotaBottom - 0.5,
      stroke: COLORS.lineStrong,
      strokeWidth: 1,
    });
  }, { layerColor: 'blue' });
  cursorY = rotaBottom;

  // =========================================================================
  // 08. BU BOLUMDEN RANDEVU FORMU (GIRDI BILESENLERI — Kolon 1-4 / Kolon 5-12)
  // =========================================================================
  let formBottom = cursorY + 520;
  doc.section('08_bolum_randevu_formu', (g) => {
    const startY = cursorY + 64;
    const titleEnd = drawSectionTitle(g, {
      code: '06',
      title: 'Kardiyoloji randevu formu',
      x: M,
      y: startY,
      maxW: 720,
    });

    const contentY = titleEnd + 36;
    const leftW = webSpanW(1, 4); // 411

    // Sol bilgi kolonu
    g.line('bilgi_ust_cizgi', {
      x1: M,
      y1: contentY + 0.5,
      x2: M + leftW,
      y2: contentY + 0.5,
      stroke: COLORS.lineStrong,
      strokeWidth: 1,
    });
    placeFloorBadge(g, 'form_kat_rozeti', { code: 'K2', x: M, y: contentY + 20 });
    g.text('secili_bolum', {
      text: 'Kardiyoloji · Oda 204',
      x: M + 40,
      y: contentY + 20,
      w: leftW - 40,
      h: 24,
      size: 16,
      lineHeight: 20,
      weight: 'bold',
      family: 'display',
      color: COLORS.ink,
      valign: 'middle',
    });
    const infoText = g.text('form_bilgi_metin', {
      text: `Hekim: Uzm. Dr. Mehmet Özkan\nEn yakın boş saat: ${CLINIC.todayLabel} · 13:30\nRandevu onayı SMS ile telefonunuza gönderilir.`,
      x: M,
      y: contentY + 58,
      w: leftW,
      size: 13.5,
      lineHeight: 22,
      color: COLORS.inkSecondary,
    });
    g.text('telefon_etiket', {
      text: 'TELEFONLA RANDEVU',
      x: M,
      y: infoText.bottom + 24,
      w: leftW,
      size: 12,
      lineHeight: 14,
      weight: 'bold',
      family: 'mono',
      tracking: 40,
      color: COLORS.inkSecondary,
    });
    g.text('telefon_deger', {
      text: CLINIC.phone,
      x: M,
      y: infoText.bottom + 42,
      w: leftW,
      size: 16,
      lineHeight: 22,
      weight: 'bold',
      family: 'mono',
      color: COLORS.ink,
    });

    // Sag form (Kolon 5-12, iki yari kolon 5-8 ve 9-12)
    const fCol1X = webColX(5);
    const fCol1W = webSpanW(5, 4); // 411
    const fCol2X = webColX(9);
    const fCol2W = webSpanW(9, 4); // 411
    const fFullW = webSpanW(5, 8); // 845

    let fy = contentY;

    // Satir 1: Ad Soyad + Telefon
    g.text('etiket_ad_soyad', {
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
    g.akilli('girdi_ad_soyad', girdi({
      tur: 'metin',
      durum: 'odak',
      etiket: 'Ayşe Kaya',
      w: fCol1W,
      h: 48,
    }), { x: fCol1X, y: fy });
    g.akilli('girdi_telefon', girdi({
      tur: 'metin',
      durum: 'normal',
      etiket: '0 (5XX) XXX XX XX',
      w: fCol2W,
      h: 48,
    }), { x: fCol2X, y: fy });

    // Satir 2: Islem secimi + Tarih/Saat secimi
    fy += 68;
    g.text('etiket_islem', {
      text: 'İŞLEM TÜRÜ',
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
    g.text('etiket_tarih_saat', {
      text: 'TARİH VE SAAT',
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
    g.akilli('girdi_islem', girdi({
      tur: 'secim',
      durum: 'normal',
      etiket: 'Kardiyoloji Muayenesi (Oda 204)',
      w: fCol1W,
      h: 48,
    }), { x: fCol1X, y: fy });
    g.akilli('girdi_tarih_saat', girdi({
      tur: 'secim',
      durum: 'normal',
      etiket: `${CLINIC.todayLabel} · 13:30`,
      w: fCol2W,
      h: 48,
    }), { x: fCol2X, y: fy });

    // Satir 3: Kisa not
    fy += 68;
    g.text('etiket_not', {
      text: 'KISA NOT (İSTEĞE BAĞLI)',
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
    g.akilli('girdi_not', girdi({
      tur: 'metin',
      durum: 'normal',
      etiket: 'Varsa önceki EKG veya ilaç bilgisini kısaca belirtebilirsiniz',
      w: fFullW,
      h: 48,
    }), { x: fCol1X, y: fy });

    // Satir 4: KVKK onay kutusu
    fy += 64;
    g.akilli('girdi_kvkk_onay', girdi({
      tur: 'onay',
      durum: 'secili',
      etiket: 'KVKK aydınlatma metnini okudum, randevu kaydım için onaylıyorum.',
      w: fFullW,
      h: 44,
    }), { x: fCol1X, y: fy });

    // Satir 5: Eylem dugmeleri
    fy += 62;
    g.akilli('buton_form_onayla', butonBileseni({
      tur: 'birincil',
      durum: 'normal',
      etiket: 'Randevuyu Onayla',
      w: 210,
      h: 48,
      fontSize: 14,
    }), { x: fCol1X, y: fy });
    g.akilli('buton_form_telefon', butonBileseni({
      tur: 'ikincil',
      durum: 'normal',
      etiket: 'Telefonla Ara',
      w: 170,
      h: 48,
      fontSize: 14,
      icon: 'phone',
    }), { x: fCol1X + 224, y: fy });

    formBottom = fy + 48 + 80;
  }, { layerColor: 'orange' });
  cursorY = formBottom;

  // =========================================================================
  // 09. ALT BILGI (ORTAK FONKSIYON)
  // =========================================================================
  cursorY = addWebFooter(doc, cursorY, '09_alt_bilgi');
  doc.height = Math.round(cursorY);
  return doc;
}

module.exports = { buildKardiyolojiDoc };
