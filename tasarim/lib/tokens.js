'use strict';

// Akilli Klinik v2 tasarim tokenlari (YON.md)
// Dil: yonlendirme tabelasi + klinik belge.
// Golge, gradyan, cam, neon, mor ve hap (pill) yok.

const COLORS = {
  // Zemin ve kagit yuzeyleri
  bg: '#F4F1EA',           // Ana kagit zemini
  paper: '#FAF8F3',        // Belge / randevu fisi yuzeyi (1 px cizgiyle ayrilir)
  paperAlt: '#ECE8DF',     // Hafif vurgu satiri / yer tutucu zemini
  placeholder: '#E7E3D9',  // Fotograf ve 3D render yer tutucu

  // Murekkep ve metin
  ink: '#1C1F1E',          // Ana metin, birincil dugme, koyu alt bilgi
  inkSecondary: '#5B5F5C', // Ikincil metin (~5.8:1 kontrast #F4F1EA uzerinde)
  inkSubtle: '#8B8D89',    // Yalniz kucuk ayirici/tire glifleri (PSD metin katmani duz renk ister)
  inkOnDark: '#F4F1EA',
  inkOnDarkMuted: '#B8B5AE', // #F4F1EA'nin #1C1F1E uzerinde ~%72 karisimi (duz hex, Photopea uyumlu)

  // Ince cizgiler (#1C1F1E %15-%25 ve guclu ayirici)
  line: 'rgba(28, 31, 30, 0.16)',
  lineStrong: 'rgba(28, 31, 30, 0.25)',
  lineDark: 'rgba(28, 31, 30, 0.48)',
  lineOnDark: 'rgba(244, 241, 234, 0.18)',

  // Tek uyari rengi: YALNIZ "acil durumda 112" notunda kullanilir
  emergency: '#B3261E',

  // Kat renkleri: YALNIZ kat/bolum anlaminda (rozet, serit, harita)
  floorZ: '#8C8A84',       // Zemin - tas gri
  floorK1: '#2F6B4F',      // 1. Kat - yesil
  floorK2: '#2C5D8A',      // 2. Kat - mavi
  floorK3: '#B8862A',      // 3. Kat - hardal

  // doc.js varsayilanlari icin uyumluluk adlari
  primary: '#1C1F1E',
  accent: '#1C1F1E',
  border: 'rgba(28, 31, 30, 0.20)',
  surfaceTint: '#E7E3D9',
  white: '#FAF8F3',
};

// YON.md ile birebir bina verisi (web ve mobilde tek kaynak)
// textColor: kucuk kare rozetlerde WCAG AA okunurlugu icin
const FLOORS = {
  Z: {
    code: 'Z',
    label: 'Zemin',
    color: COLORS.floorZ,
    textColor: COLORS.ink,
    short: 'Danışma · Kayıt (Z01)\nLaboratuvar (Z04)',
    legend: 'Danışma ve kayıt (Z01), Laboratuvar (Z04), Bekleme',
  },
  K1: {
    code: 'K1',
    label: '1. Kat',
    color: COLORS.floorK1,
    textColor: COLORS.paper,
    short: 'Dahiliye (101–103)\nKadın Hast. · Göz (108)',
    legend: 'Dahiliye (101–103), Kadın Hast. (106), Göz (108)',
  },
  K2: {
    code: 'K2',
    label: '2. Kat',
    color: COLORS.floorK2,
    textColor: COLORS.paper,
    short: 'Kardiyoloji (204–205)\nÇocuk Sağlığı · Dermatoloji',
    legend: 'Kardiyoloji (204–205), Çocuk (208–209), Dermatoloji (211)',
  },
  K3: {
    code: 'K3',
    label: '3. Kat',
    color: COLORS.floorK3,
    textColor: COLORS.ink,
    short: 'Görüntüleme (301–303)\nFizik Tedavi (306)',
    legend: 'Görüntüleme: röntgen, USG (301–303), Fizik Tedavi (306)',
  },
};

const CLINIC = {
  name: 'Akıllı Klinik',
  phone: '0 (242) 555 01 48',
  email: 'bilgi@akilliklinik.example',
  address: 'Şirinyalı Mah. Lara Cad. No: 142, Muratpaşa / Antalya',
  addressShort: 'Lara Cad. No: 142, Muratpaşa / Antalya',
  todayLabel: '30 Aralık Çarşamba',
  todayShort: '30 ARALIK',
  todayNumeric: '30.12.2026',
  sampleDate: '28.12.2026',
  sampleTime: '28.12.2026 09:12',
  approvalTime: '28.12.2026 14:40',
  transitBusNote: 'Otobüs: Lara Cad. üzerindeki durakta inin; ana giriş cadde tarafındadır.',
  insuranceNote: 'SGK ve anlaşmalı özel sigortalar; poliçenizi danışmaya sorun.',
  emergencyNote: "Acil durumda 112'yi arayın; kliniğimizde acil servis yoktur.",
};

// Windows fontlari ve PSD PostScript adlari (BRIEF.md)
// Not: bahnschrift.ttf degisken fonttur; tek "Bahnschrift" alias'i altinda bir kez
// kaydedilip cssWeight (400/600/700) verilir. @napi-rs/canvas/Skia bazi surumlerde
// degisken font agirlik eksenini (wght) uygulamazsa, tasarimdaki hiyerarsi oncelikle
// punto boyutu ve harf araligi (tracking) ile kurulmustur.
const FONT_SPECS = {
  regular: {
    files: ['segoeui.ttf'],
    alias: 'SegoeUI',
    psName: 'SegoeUI',
    required: true,
    cssWeight: 400,
  },
  semibold: {
    files: ['seguisb.ttf'],
    alias: 'SegoeUI-Semibold',
    psName: 'SegoeUI-Semibold',
    required: true,
    cssWeight: 400,
  },
  bold: {
    files: ['segoeuib.ttf'],
    alias: 'SegoeUI-Bold',
    psName: 'SegoeUI-Bold',
    required: true,
    cssWeight: 400,
  },
  display: {
    files: ['bahnschrift.ttf'],
    alias: 'Bahnschrift',
    psName: 'Bahnschrift',
    required: false,
    fallback: 'regular',
    cssWeight: 400,
  },
  displaySemibold: {
    files: ['bahnschrift.ttf'],
    alias: 'Bahnschrift',
    psName: 'Bahnschrift-SemiBold',
    required: false,
    fallback: 'semibold',
    cssWeight: 600,
  },
  displayBold: {
    files: ['bahnschrift.ttf'],
    alias: 'Bahnschrift',
    psName: 'Bahnschrift-Bold',
    required: false,
    fallback: 'bold',
    cssWeight: 700,
  },
  mono: {
    files: ['consola.ttf'],
    alias: 'Consolas',
    psName: 'Consolas',
    required: false,
    fallback: 'regular',
    cssWeight: 400,
  },
  monoBold: {
    files: ['consolab.ttf'],
    alias: 'Consolas-Bold',
    psName: 'Consolas-Bold',
    required: false,
    fallback: 'bold',
    cssWeight: 400,
  },
};

// Kose yaricapi en fazla 4 px (fis/kagit/rozet 2 px)
const RADIUS = {
  none: 0,
  paper: 2,
  btn: 4,
};

// 12 sutun, 1440 px, kenar 80 px (YON.md)
const SPACE = {
  webWidth: 1440,
  webMargin: 80,
  webContainer: 1280,
  webCols: 12,
  webGutter: 24,
  mobileWidth: 390,
  mobileHeight: 844,
  mobileMargin: 20,
  mobileContent: 350,
  mobileCols: 4,
  mobileGutter: 16,
};

// 12 kolonlu web izgarasi icin piksel hizalama yardimcilari (1-tabanli kolon no)
const WEB_COL_W = (SPACE.webContainer - SPACE.webGutter * (SPACE.webCols - 1)) / SPACE.webCols;

function webColX(col) {
  return Math.round(SPACE.webMargin + (col - 1) * (WEB_COL_W + SPACE.webGutter));
}

function webColEnd(col) {
  return Math.round(SPACE.webMargin + col * WEB_COL_W + (col - 1) * SPACE.webGutter);
}

function webSpanW(startCol, span) {
  return webColEnd(startCol + span - 1) - webColX(startCol);
}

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
  FLOORS,
  CLINIC,
  FONT_SPECS,
  RADIUS,
  SPACE,
  webColX,
  webColEnd,
  webSpanW,
  hexToRgb,
  rgba,
};
