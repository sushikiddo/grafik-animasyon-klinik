'use strict';

// Akilli Klinik tasarim tokenlari (renk, tipografi, bosluk, yaricap, golge)
// Kontrast degerleri WCAG AA (normal metin >= 4.5:1) hedeflenerek secilmistir.

const COLORS = {
  // Zemin ve yuzeyler
  bg: '#F7F4EE',          // Sicak kirik beyaz ana zemin
  bgAlt: '#EFEAE0',       // Alternatif bolum zemini (acik kum)
  surface: '#FFFFFF',     // Kart yuzeyi
  surfaceTint: '#E6EEEC', // Yumusak petrol tonlu yer tutucu
  surfaceSand: '#EAE3D6', // Sicak kum tonlu yer tutucu
  border: '#DFD8CA',      // Ince ayirici cizgi
  borderStrong: '#C8BFAF',

  // Ana marka rengi (koyu petrol yesili)
  primary: '#0F4C4A',     // Ana koyu petrol (beyaz uzerinde ~10:1)
  primaryDark: '#0A3534', // Footer ve koyu vurgu
  primaryMid: '#1E6B67',  // Ikincil petrol (beyaz uzerinde ~6:1)
  primarySoft: '#E2EFEA', // Rozet ve ikon kutusu zemini

  // Vurgu rengi (sicak mercan / terakota - yalniz birincil eylem ve kucuk detaylar)
  accent: '#BC5034',      // Beyaz metinle ~4.85:1 kontrast (WCAG AA)
  accentSoft: '#FBECE7',  // Yumusak mercan ikon/rozet zemini
  accentText: '#9E3E25',  // Acik zeminde mercan metin (~6:1)
  accentOnDark: '#F29B82',// Koyu petrol zeminde mercan metin (~4.75:1)

  // Metin tonlari
  ink: '#1A2423',         // Ana koyu antrasit metin
  inkSecondary: '#475654',// Ikincil govde metni
  inkMuted: '#5D6C6A',    // Yardimci aciklama ve etiket
  inkOnDark: '#F7F4EE',   // Koyu zeminde ana metin
  inkOnDarkMuted: '#C4D9D7',

  // Durum renkleri (sakin, klinik tonlar)
  ok: '#1E6B52',
  okSoft: '#E3F2EC',
  warn: '#8F5810',
  warnSoft: '#FBF0DF',
  star: '#C57B27',

  // Telefon maketi
  phoneBody: '#151B1A',
  phoneRim: '#2E3D3B',
  white: '#FFFFFF',
};

// Windows Segoe UI ailesi ve PSD PostScript adlari
const FONT_SPECS = {
  regular: {
    files: ['segoeui.ttf'],
    psName: 'SegoeUI',
    required: true,
    cssWeight: 400,
  },
  semibold: {
    files: ['seguisb.ttf'],
    psName: 'SegoeUI-Semibold',
    required: true,
    cssWeight: 400, // Benzersiz alias altinda kaydedildigi icin 400 kullanilir
  },
  bold: {
    files: ['segoeuib.ttf'],
    psName: 'SegoeUI-Bold',
    required: true,
    cssWeight: 400,
  },
  light: {
    files: ['segoeuil.ttf', 'segoeuisl.ttf'],
    psName: 'SegoeUI-Light',
    required: false,
    fallback: 'regular',
    cssWeight: 400,
  },
};

const RADIUS = {
  xs: 6,
  sm: 8,
  md: 12,
  lg: 20,
  xl: 28,
  pill: 999,
};

const SPACE = {
  unit: 8,
  webWidth: 1440,
  webContainer: 1200,
  webMargin: 120,
  webGutter: 24,
  mobileWidth: 390,
  mobileHeight: 844,
  mobileMargin: 20,
  mobileContent: 350,
};

const SHADOWS = {
  card: { color: 'rgba(15, 42, 40, 0.06)', blur: 20, offsetX: 0, offsetY: 8 },
  float: { color: 'rgba(15, 42, 40, 0.12)', blur: 28, offsetX: 0, offsetY: 12 },
  phone: { color: 'rgba(6, 24, 23, 0.34)', blur: 36, offsetX: 0, offsetY: 18 },
  subtle: { color: 'rgba(15, 42, 40, 0.05)', blur: 10, offsetX: 0, offsetY: 3 },
};

function hexToRgb(hex) {
  if (typeof hex !== 'string') {
    return { r: 0, g: 0, b: 0 };
  }
  const clean = hex.trim().replace(/^#/, '');
  if (clean.length === 3) {
    return {
      r: parseInt(clean[0] + clean[0], 16),
      g: parseInt(clean[1] + clean[1], 16),
      b: parseInt(clean[2] + clean[2], 16),
    };
  }
  if (clean.length === 6) {
    return {
      r: parseInt(clean.slice(0, 2), 16),
      g: parseInt(clean.slice(2, 4), 16),
      b: parseInt(clean.slice(4, 6), 16),
    };
  }
  const rgbaMatch = hex.match(/rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)/i);
  if (rgbaMatch) {
    return {
      r: Number(rgbaMatch[1]),
      g: Number(rgbaMatch[2]),
      b: Number(rgbaMatch[3]),
    };
  }
  return { r: 0, g: 0, b: 0 };
}

function rgba(hex, alpha) {
  const { r, g, b } = hexToRgb(hex);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

module.exports = {
  COLORS,
  FONT_SPECS,
  RADIUS,
  SPACE,
  SHADOWS,
  hexToRgb,
  rgba,
};
