'use strict';

const { COLORS, RADIUS, SPACE, SHADOWS, rgba } = require('./lib/tokens');
const { DocBuilder } = require('./lib/doc');

function buildMobileDoc() {
  const W = SPACE.mobileWidth;   // 390
  const H = SPACE.mobileHeight;  // 844
  const M = SPACE.mobileMargin;  // 20
  const CW = SPACE.mobileContent; // 350

  const doc = new DocBuilder(W, H, { background: COLORS.bg });

  // 1. Durum cubugu (iOS)
  doc.section('status_bar', (g) => {
    g.text('saat', {
      text: '09:41',
      x: 24,
      y: 10,
      h: 28,
      size: 14,
      lineHeight: 16,
      weight: 'semibold',
      color: COLORS.ink,
      valign: 'middle',
    });
    g.rect('dinamik_ada', {
      x: 141,
      y: 10,
      w: 108,
      h: 28,
      r: 14,
      fill: '#141918',
    });
    g.icon('ikon_sinyal', { icon: 'signal', x: 304, y: 16, size: 15, color: COLORS.ink });
    g.icon('ikon_wifi', { icon: 'wifi', x: 324, y: 16, size: 15, color: COLORS.ink, strokeWidth: 2 });
    g.icon('ikon_pil', { icon: 'battery', x: 344, y: 15, size: 18, color: COLORS.ink, strokeWidth: 1.7 });
  }, { layerColor: 'gray' });

  // 2. Ust bar (logo + bildirim)
  doc.section('ust_bar', (g) => {
    g.logoMark('logo_isareti', { x: M, y: 58, size: 30 });
    g.text('logo_yazisi', {
      text: 'Akıllı Klinik',
      x: M + 38,
      y: 58,
      h: 30,
      size: 15.5,
      lineHeight: 20,
      weight: 'bold',
      color: COLORS.primary,
      valign: 'middle',
    });

    g.group('buton_bildirim', (b) => {
      b.circle('arkaplan', {
        cx: W - M - 19,
        cy: 73,
        r: 19,
        fill: COLORS.surface,
        stroke: COLORS.border,
        strokeWidth: 1,
        shadow: SHADOWS.subtle,
      });
      b.icon('ikon_zil', {
        icon: 'bell',
        x: W - M - 28,
        y: 64,
        size: 18,
        color: COLORS.ink,
        strokeWidth: 1.8,
      });
      b.circle('okunmamis_nokta', {
        cx: W - M - 11,
        cy: 65,
        r: 3.5,
        fill: COLORS.accent,
        stroke: COLORS.surface,
        strokeWidth: 1.5,
      });
    }, { opened: false });
  }, { layerColor: 'seafoam' });

  // 3. Selamlama
  doc.section('selamlama', (g) => {
    g.text('baslik_selamlama', {
      text: 'Günaydın, Ayşe',
      x: M,
      y: 106,
      size: 22,
      lineHeight: 28,
      weight: 'bold',
      color: COLORS.ink,
    });
    g.text('alt_baslik_selamlama', {
      text: 'Bugün 1 randevunuz ve 1 hatırlatmanız var.',
      x: M,
      y: 136,
      size: 13,
      lineHeight: 18,
      weight: 'regular',
      color: COLORS.inkSecondary,
    });
  });

  // 4. Siradaki randevu karti (ana odak)
  doc.section('siradaki_randevu', (g) => {
    const cy = 168;
    const ch = 196;

    g.rect('kart_arkaplan', {
      x: M,
      y: cy,
      w: CW,
      h: ch,
      r: RADIUS.lg,
      fill: COLORS.primary,
      shadow: SHADOWS.float,
    });

    // Ust rozetler
    g.rect('rozet_etiket_bg', {
      x: M + 16,
      y: cy + 16,
      w: 136,
      h: 24,
      r: RADIUS.pill,
      fill: rgba(COLORS.white, 0.1),
    });
    g.text('rozet_etiket_yazi', {
      text: 'SIRADAKİ RANDEVU',
      x: M + 16,
      y: cy + 16,
      w: 136,
      h: 24,
      size: 9.5,
      lineHeight: 12,
      weight: 'bold',
      color: COLORS.accentOnDark,
      align: 'center',
      valign: 'middle',
      tracking: 55,
    });

    g.rect('rozet_sira_bg', {
      x: M + CW - 16 - 92,
      y: cy + 16,
      w: 92,
      h: 24,
      r: RADIUS.pill,
      fill: rgba(COLORS.white, 0.14),
    });
    g.text('rozet_sira_yazi', {
      text: 'Sıra No: 14',
      x: M + CW - 16 - 92,
      y: cy + 16,
      w: 92,
      h: 24,
      size: 11,
      lineHeight: 14,
      weight: 'semibold',
      color: COLORS.white,
      align: 'center',
      valign: 'middle',
    });

    // Doktor bilgisi
    g.photoPlaceholder('dr_selin_mobil', {
      x: M + 16,
      y: cy + 52,
      w: 46,
      h: 46,
      r: 23,
      fill: COLORS.primaryMid,
      border: rgba(COLORS.white, 0.24),
      icon: 'user',
      iconSize: 22,
      compact: true,
    });

    g.text('doktor_adi', {
      text: 'Uzm. Dr. Selin Kaya',
      x: M + 74,
      y: cy + 55,
      size: 15.5,
      lineHeight: 20,
      weight: 'bold',
      color: COLORS.white,
    });
    g.text('doktor_bolum', {
      text: 'Kardiyoloji · 2. Kat, Oda 204',
      x: M + 74,
      y: cy + 77,
      size: 12,
      lineHeight: 16,
      weight: 'regular',
      color: COLORS.inkOnDarkMuted,
    });

    // Ayirici cizgi
    g.line('ayirici_cizgi', {
      x1: M + 16,
      y1: cy + 110,
      x2: M + CW - 16,
      y2: cy + 110,
      stroke: rgba(COLORS.white, 0.14),
      strokeWidth: 1,
    });

    // Tarih ve bekleme suresi
    g.icon('ikon_takvim', {
      icon: 'calendar',
      x: M + 16,
      y: cy + 122,
      size: 15,
      color: COLORS.accentOnDark,
      strokeWidth: 1.9,
    });
    g.text('randevu_tarih', {
      text: 'Bugün, 14:30',
      x: M + 37,
      y: cy + 120,
      h: 19,
      size: 12.5,
      lineHeight: 16,
      weight: 'semibold',
      color: COLORS.white,
      valign: 'middle',
    });

    g.icon('ikon_saat', {
      icon: 'clock',
      x: M + 194,
      y: cy + 122,
      size: 15,
      color: COLORS.inkOnDarkMuted,
      strokeWidth: 1.9,
    });
    g.text('bekleme_suresi', {
      text: '~10 dk bekleme',
      x: M + 215,
      y: cy + 120,
      h: 19,
      size: 12,
      lineHeight: 16,
      weight: 'regular',
      color: COLORS.inkOnDarkMuted,
      valign: 'middle',
    });

    // Islem butonlari
    g.button('goruntulu_katil', {
      x: M + 16,
      y: cy + 148,
      w: 154,
      h: 36,
      r: 10,
      fill: COLORS.accent,
      textColor: COLORS.white,
      fontSize: 12,
      weight: 'semibold',
      icon: 'video',
      iconSize: 15,
      iconGap: 7,
      label: 'Görüntülü Katıl',
    });

    g.button('yol_tarifi', {
      x: M + 180,
      y: cy + 148,
      w: 154,
      h: 36,
      r: 10,
      fill: rgba(COLORS.white, 0.14),
      stroke: rgba(COLORS.white, 0.22),
      textColor: COLORS.white,
      fontSize: 12,
      weight: 'semibold',
      icon: 'navigation',
      iconSize: 14,
      iconGap: 7,
      label: 'Yol Tarifi',
    });
  }, { layerColor: 'green' });

  // 5. Hizli islemler (4'lu izgara)
  doc.section('hizli_islemler', (g) => {
    g.text('baslik_hizli_islemler', {
      text: 'Hızlı İşlemler',
      x: M,
      y: 382,
      size: 15,
      lineHeight: 20,
      weight: 'bold',
      color: COLORS.ink,
    });

    const items = [
      { slug: 'randevu_al', icon: 'calendar', label: 'Randevu\nAl', bg: COLORS.accentSoft, fg: COLORS.accentText },
      { slug: 'tahlil_sonuclari', icon: 'flask', label: 'Tahlil\nSonuçları', bg: COLORS.primarySoft, fg: COLORS.primary },
      { slug: 'e_recete', icon: 'fileText', label: 'E-Reçete', bg: COLORS.primarySoft, fg: COLORS.primary },
      { slug: 'ilac_hatirlatici', icon: 'pill', label: 'İlaç\nHatırlatıcı', bg: COLORS.primarySoft, fg: COLORS.primary },
    ];

    const cardW = 80;
    const cardH = 92;
    const gap = 10;
    const startY = 410;

    items.forEach((item, i) => {
      const ix = M + i * (cardW + gap);
      g.group(`islem_${item.slug}`, (c) => {
        c.rect('kart', {
          x: ix,
          y: startY,
          w: cardW,
          h: cardH,
          r: 16,
          fill: COLORS.surface,
          stroke: COLORS.border,
          strokeWidth: 1,
          shadow: SHADOWS.subtle,
        });
        c.rect('ikon_kutusu', {
          x: ix + (cardW - 38) / 2,
          y: startY + 13,
          w: 38,
          h: 38,
          r: 11,
          fill: item.bg,
        });
        c.icon('ikon', {
          icon: item.icon,
          x: ix + (cardW - 19) / 2,
          y: startY + 13 + 9.5,
          size: 19,
          color: item.fg,
          strokeWidth: 1.85,
        });
        c.text('etiket', {
          text: item.label,
          x: ix + 4,
          y: startY + 55,
          w: cardW - 8,
          h: 30,
          size: 11,
          lineHeight: 13.5,
          weight: 'semibold',
          color: COLORS.ink,
          align: 'center',
          valign: 'middle',
        });
      }, { opened: false });
    });
  });

  // 6. Ilac hatirlatma karti
  doc.section('ilac_hatirlatma', (g) => {
    const iy = 520;
    const ih = 76;

    g.rect('kart_arkaplan', {
      x: M,
      y: iy,
      w: CW,
      h: ih,
      r: 16,
      fill: COLORS.surface,
      stroke: COLORS.border,
      strokeWidth: 1,
      shadow: SHADOWS.subtle,
    });
    g.rect('ikon_kutusu', {
      x: M + 14,
      y: iy + 16,
      w: 44,
      h: 44,
      r: RADIUS.md,
      fill: COLORS.warnSoft,
    });
    g.icon('ikon_ilac', {
      icon: 'pill',
      x: M + 26,
      y: iy + 28,
      size: 20,
      color: COLORS.warn,
      strokeWidth: 1.9,
    });

    g.text('etiket_saat', {
      text: 'SONRAKİ DOZ · 20:00',
      x: M + 70,
      y: iy + 13,
      size: 10,
      lineHeight: 14,
      weight: 'bold',
      color: COLORS.warn,
      tracking: 45,
    });
    g.text('ilac_adi', {
      text: 'D3 Vitamini 1000 IU',
      x: M + 70,
      y: iy + 29,
      size: 13.5,
      lineHeight: 18,
      weight: 'semibold',
      color: COLORS.ink,
    });
    g.text('ilac_aciklama', {
      text: '1 damla · Yemekten sonra',
      x: M + 70,
      y: iy + 48,
      size: 11,
      lineHeight: 15,
      weight: 'regular',
      color: COLORS.inkMuted,
    });

    g.button('alindi', {
      x: M + CW - 14 - 62,
      y: iy + 24,
      w: 62,
      h: 28,
      r: RADIUS.pill,
      fill: COLORS.primarySoft,
      textColor: COLORS.primary,
      fontSize: 11,
      weight: 'semibold',
      label: 'Alındı',
    });
  }, { layerColor: 'yellow' });

  // 7. Son sonuclar listesi
  doc.section('son_sonuclar', (g) => {
    g.text('baslik_son_sonuclar', {
      text: 'Son Sonuçlar',
      x: M,
      y: 612,
      size: 15,
      lineHeight: 20,
      weight: 'bold',
      color: COLORS.ink,
    });
    g.text('link_tumunu_gor', {
      text: 'Tümünü gör',
      x: M + CW - 100,
      y: 613,
      w: 100,
      size: 12,
      lineHeight: 18,
      weight: 'semibold',
      color: COLORS.primary,
      align: 'right',
    });

    const results = [
      {
        slug: 'hemogram',
        title: 'Tam Kan Sayımı (Hemogram)',
        meta: '14 Aralık · Biyokimya',
        badge: 'Normal',
        badgeW: 60,
        badgeBg: COLORS.okSoft,
        badgeFg: COLORS.ok,
      },
      {
        slug: 'tsh',
        title: 'Tiroid Paneli (TSH)',
        meta: '28 Kasım · Endokrinoloji',
        badge: 'Hazır',
        badgeW: 52,
        badgeBg: COLORS.primarySoft,
        badgeFg: COLORS.primary,
      },
    ];

    results.forEach((res, i) => {
      const ry = 640 + i * 58;
      g.group(`sonuc_${res.slug}`, (r) => {
        r.rect('kart', {
          x: M,
          y: ry,
          w: CW,
          h: 50,
          r: 14,
          fill: COLORS.surface,
          stroke: COLORS.border,
          strokeWidth: 1,
        });
        r.rect('ikon_kutusu', {
          x: M + 10,
          y: ry + 9,
          w: 32,
          h: 32,
          r: 9,
          fill: res.badgeBg,
        });
        r.icon('ikon_dosya', {
          icon: 'fileText',
          x: M + 18,
          y: ry + 17,
          size: 16,
          color: res.badgeFg,
          strokeWidth: 1.8,
        });
        r.text('baslik', {
          text: res.title,
          x: M + 52,
          y: ry + 8,
          size: 12.5,
          lineHeight: 17,
          weight: 'semibold',
          color: COLORS.ink,
        });
        r.text('tarih_bolum', {
          text: res.meta,
          x: M + 52,
          y: ry + 26,
          size: 11,
          lineHeight: 15,
          weight: 'regular',
          color: COLORS.inkMuted,
        });
        const bx = M + CW - 12 - res.badgeW;
        r.rect('durum_rozeti_bg', {
          x: bx,
          y: ry + 14,
          w: res.badgeW,
          h: 22,
          r: RADIUS.pill,
          fill: res.badgeBg,
        });
        r.text('durum_rozeti_yazi', {
          text: res.badge,
          x: bx,
          y: ry + 14,
          w: res.badgeW,
          h: 22,
          size: 10.5,
          lineHeight: 14,
          weight: 'semibold',
          color: res.badgeFg,
          align: 'center',
          valign: 'middle',
        });
      }, { opened: false });
    });
  });

  // 8. Alt sekme menusu
  doc.section('alt_menu', (g) => {
    const barY = 766;
    const barH = H - barY; // 78

    g.rect('arkaplan', {
      x: 0,
      y: barY,
      w: W,
      h: barH,
      fill: COLORS.surface,
    });
    g.line('ust_cizgi', {
      x1: 0,
      y1: barY + 0.5,
      x2: W,
      y2: barY + 0.5,
      stroke: COLORS.border,
      strokeWidth: 1,
    });

    const tabs = [
      { slug: 'ana_sayfa', icon: 'home', label: 'Ana Sayfa', active: true },
      { slug: 'randevular', icon: 'calendar', label: 'Randevular', active: false },
      { slug: 'sonuclar', icon: 'flask', label: 'Sonuçlar', active: false },
      { slug: 'profil', icon: 'user', label: 'Profil', active: false },
    ];

    const tabW = W / tabs.length;
    tabs.forEach((tab, i) => {
      const tx = i * tabW;
      const cx = tx + tabW / 2;
      g.group(`sekme_${tab.slug}`, (t) => {
        if (tab.active) {
          t.rect('aktif_kapsul', {
            x: cx - 23,
            y: barY + 10,
            w: 46,
            h: 26,
            r: 13,
            fill: COLORS.primarySoft,
          });
        }
        t.icon('ikon', {
          icon: tab.icon,
          x: cx - 9.5,
          y: barY + 13.5,
          size: 19,
          color: tab.active ? COLORS.primary : COLORS.inkMuted,
          strokeWidth: tab.active ? 2 : 1.75,
        });
        t.text('etiket', {
          text: tab.label,
          x: tx,
          y: barY + 39,
          w: tabW,
          size: 10.5,
          lineHeight: 14,
          weight: tab.active ? 'semibold' : 'regular',
          color: tab.active ? COLORS.primary : COLORS.inkMuted,
          align: 'center',
        });
      }, { opened: false });
    });

    g.rect('ana_ekran_cubugu', {
      x: (W - 128) / 2,
      y: H - 13,
      w: 128,
      h: 4.5,
      r: 3,
      fill: COLORS.ink,
      opacity: 0.22,
    });
  }, { layerColor: 'seafoam' });

  return doc;
}

module.exports = { buildMobileDoc };
