'use strict';

const { COLORS } = require('./tokens');

function traceRoundRect(ctx, x, y, w, h, radius) {
  let tl, tr, br, bl;
  if (Array.isArray(radius)) {
    [tl, tr, br, bl] = radius;
  } else {
    tl = tr = br = bl = radius || 0;
  }
  const maxR = Math.min(w / 2, h / 2);
  tl = Math.max(0, Math.min(tl, maxR));
  tr = Math.max(0, Math.min(tr, maxR));
  br = Math.max(0, Math.min(br, maxR));
  bl = Math.max(0, Math.min(bl, maxR));

  ctx.beginPath();
  ctx.moveTo(x + tl, y);
  ctx.lineTo(x + w - tr, y);
  if (tr > 0) ctx.arcTo(x + w, y, x + w, y + tr, tr);
  ctx.lineTo(x + w, y + h - br);
  if (br > 0) ctx.arcTo(x + w, y + h, x + w - br, y + h, br);
  ctx.lineTo(x + bl, y + h);
  if (bl > 0) ctx.arcTo(x, y + h, x, y + h - bl, bl);
  ctx.lineTo(x, y + tl);
  if (tl > 0) ctx.arcTo(x, y, x + tl, y, tl);
  ctx.closePath();
}

// Akilli Klinik logo isareti: yuvarlatilmis petrol kare icinde sade tibbi arti ve sicak mercan nokta
function drawLogoMark(ctx, x, y, size, { inverted = false } = {}) {
  ctx.save();
  ctx.translate(x, y);
  const s = size / 36;
  ctx.scale(s, s);

  traceRoundRect(ctx, 0, 0, 36, 36, 10);
  ctx.fillStyle = inverted ? COLORS.surface : COLORS.primary;
  ctx.fill();

  // Ince ic kemer cizgisi (klinik mimarisi hissi)
  ctx.strokeStyle = inverted ? 'rgba(15, 76, 74, 0.16)' : 'rgba(247, 244, 238, 0.18)';
  ctx.lineWidth = 1.25;
  traceRoundRect(ctx, 3.5, 3.5, 29, 29, 7);
  ctx.stroke();

  // Sade yuvarlatilmis arti
  ctx.fillStyle = inverted ? COLORS.primary : COLORS.inkOnDark;
  traceRoundRect(ctx, 15, 9, 6, 18, 2.2);
  ctx.fill();
  traceRoundRect(ctx, 9, 15, 18, 6, 2.2);
  ctx.fill();

  // Kucuk mercan vurgu noktasi (akilli/canli detay)
  ctx.beginPath();
  ctx.arc(25.5, 10.5, 2.7, 0, Math.PI * 2);
  ctx.fillStyle = inverted ? COLORS.accent : COLORS.accentOnDark;
  ctx.fill();

  ctx.restore();
}

// 24x24 izgarada tutarli cizgi ikonlar
const ICON_PATHS = {
  stethoscope(ctx) {
    ctx.beginPath();
    ctx.moveTo(6, 3);
    ctx.lineTo(6, 9);
    ctx.arc(10, 9, 4, Math.PI, 0, true);
    ctx.lineTo(14, 3);
    ctx.moveTo(4.5, 3);
    ctx.lineTo(7, 3);
    ctx.moveTo(13, 3);
    ctx.lineTo(15.5, 3);
    ctx.moveTo(10, 13);
    ctx.lineTo(10, 16);
    ctx.arc(14, 16, 4, Math.PI, 0, true);
    ctx.lineTo(18, 13);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(18, 11, 2.2, 0, Math.PI * 2);
    ctx.stroke();
  },

  heart(ctx) {
    ctx.beginPath();
    ctx.moveTo(12, 20.5);
    ctx.bezierCurveTo(12, 20.5, 4, 15.2, 4, 9.6);
    ctx.bezierCurveTo(4, 6.6, 6.3, 4.5, 9, 4.5);
    ctx.bezierCurveTo(10.6, 4.5, 11.6, 5.4, 12, 6.4);
    ctx.bezierCurveTo(12.4, 5.4, 13.4, 4.5, 15, 4.5);
    ctx.bezierCurveTo(17.7, 4.5, 20, 6.6, 20, 9.6);
    ctx.bezierCurveTo(20, 15.2, 12, 20.5, 12, 20.5);
    ctx.stroke();
  },

  baby(ctx) {
    ctx.beginPath();
    ctx.arc(12, 12.5, 7.5, 0, Math.PI * 2);
    ctx.stroke();
    // Ust sac buklesi
    ctx.beginPath();
    ctx.moveTo(12, 5);
    ctx.quadraticCurveTo(14.5, 2.5, 13, 7);
    ctx.stroke();
    // Gozler
    ctx.beginPath();
    ctx.arc(9.5, 11.8, 0.8, 0, Math.PI * 2);
    ctx.arc(14.5, 11.8, 0.8, 0, Math.PI * 2);
    ctx.fill();
    // Kucuk tebessum
    ctx.beginPath();
    ctx.arc(12, 14, 2.4, 0.15 * Math.PI, 0.85 * Math.PI);
    ctx.stroke();
  },

  eye(ctx) {
    ctx.beginPath();
    ctx.moveTo(2.5, 12);
    ctx.quadraticCurveTo(12, 4.5, 21.5, 12);
    ctx.quadraticCurveTo(12, 19.5, 2.5, 12);
    ctx.closePath();
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(12, 12, 3, 0, Math.PI * 2);
    ctx.stroke();
  },

  leaf(ctx) {
    ctx.beginPath();
    ctx.moveTo(5, 19);
    ctx.bezierCurveTo(5, 10, 11, 5, 19.5, 4.5);
    ctx.bezierCurveTo(19, 13, 14, 19, 5, 19);
    ctx.closePath();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(5, 19);
    ctx.lineTo(13.5, 10.5);
    ctx.stroke();
  },

  flask(ctx) {
    ctx.beginPath();
    ctx.moveTo(9, 3.5);
    ctx.lineTo(15, 3.5);
    ctx.moveTo(10, 3.5);
    ctx.lineTo(10, 9.5);
    ctx.lineTo(5, 18.2);
    ctx.quadraticCurveTo(4.2, 20, 6.2, 20);
    ctx.lineTo(17.8, 20);
    ctx.quadraticCurveTo(19.8, 20, 19, 18.2);
    ctx.lineTo(14, 9.5);
    ctx.lineTo(14, 3.5);
    ctx.moveTo(7.4, 14.5);
    ctx.lineTo(16.6, 14.5);
    ctx.stroke();
  },

  calendar(ctx) {
    traceRoundRect(ctx, 3.5, 5, 17, 15.5, 2.5);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(3.5, 9.8);
    ctx.lineTo(20.5, 9.8);
    ctx.moveTo(8, 3);
    ctx.lineTo(8, 6.5);
    ctx.moveTo(16, 3);
    ctx.lineTo(16, 6.5);
    ctx.stroke();
  },

  clock(ctx) {
    ctx.beginPath();
    ctx.arc(12, 12, 8.5, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(12, 7.5);
    ctx.lineTo(12, 12);
    ctx.lineTo(15.2, 14);
    ctx.stroke();
  },

  video(ctx) {
    traceRoundRect(ctx, 3, 6.5, 12.5, 11, 2.2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(15.5, 10);
    ctx.lineTo(20.5, 7.2);
    ctx.lineTo(20.5, 16.8);
    ctx.lineTo(15.5, 14);
    ctx.closePath();
    ctx.stroke();
  },

  fileText(ctx) {
    ctx.beginPath();
    ctx.moveTo(6.5, 3.5);
    ctx.lineTo(14, 3.5);
    ctx.lineTo(18.5, 8);
    ctx.lineTo(18.5, 19);
    ctx.quadraticCurveTo(18.5, 20.5, 17, 20.5);
    ctx.lineTo(6.5, 20.5);
    ctx.quadraticCurveTo(5, 20.5, 5, 19);
    ctx.lineTo(5, 5);
    ctx.quadraticCurveTo(5, 3.5, 6.5, 3.5);
    ctx.closePath();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(14, 3.5);
    ctx.lineTo(14, 8);
    ctx.lineTo(18.5, 8);
    ctx.moveTo(8.5, 12);
    ctx.lineTo(15, 12);
    ctx.moveTo(8.5, 15.8);
    ctx.lineTo(13, 15.8);
    ctx.stroke();
  },

  pill(ctx) {
    ctx.save();
    ctx.translate(12, 12);
    ctx.rotate(-Math.PI / 4);
    traceRoundRect(ctx, -8, -4, 16, 8, 4);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, -4);
    ctx.lineTo(0, 4);
    ctx.stroke();
    ctx.restore();
  },

  bell(ctx) {
    ctx.beginPath();
    ctx.moveTo(6.2, 15.5);
    ctx.lineTo(6.2, 10.5);
    ctx.arc(12, 10.5, 5.8, Math.PI, 0, false);
    ctx.lineTo(17.8, 15.5);
    ctx.lineTo(19.5, 17.5);
    ctx.lineTo(4.5, 17.5);
    ctx.closePath();
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(12, 19.3, 1.5, 0, Math.PI);
    ctx.stroke();
  },

  mapPin(ctx) {
    ctx.beginPath();
    ctx.arc(12, 9.8, 6.2, Math.PI * 0.85, Math.PI * 0.15, false);
    ctx.lineTo(12, 21);
    ctx.closePath();
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(12, 9.8, 2.2, 0, Math.PI * 2);
    ctx.stroke();
  },

  navigation(ctx) {
    ctx.beginPath();
    ctx.moveTo(4, 11.2);
    ctx.lineTo(20, 4);
    ctx.lineTo(12.8, 20);
    ctx.lineTo(11, 13);
    ctx.closePath();
    ctx.stroke();
  },

  phone(ctx) {
    ctx.beginPath();
    ctx.moveTo(6.8, 4);
    ctx.lineTo(9.8, 4);
    ctx.lineTo(11.1, 8.2);
    ctx.lineTo(8.9, 9.8);
    ctx.quadraticCurveTo(10.6, 13.4, 14.2, 15.1);
    ctx.lineTo(15.8, 12.9);
    ctx.lineTo(20, 14.2);
    ctx.lineTo(20, 17.2);
    ctx.quadraticCurveTo(20, 20, 16.8, 20);
    ctx.quadraticCurveTo(4, 19, 4, 7.2);
    ctx.quadraticCurveTo(4, 4, 6.8, 4);
    ctx.stroke();
  },

  mail(ctx) {
    traceRoundRect(ctx, 3.5, 5.5, 17, 13, 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(4.5, 7);
    ctx.lineTo(12, 12.8);
    ctx.lineTo(19.5, 7);
    ctx.stroke();
  },

  search(ctx) {
    ctx.beginPath();
    ctx.arc(10.8, 10.8, 6.2, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(15.4, 15.4);
    ctx.lineTo(20, 20);
    ctx.stroke();
  },

  chevronDown(ctx) {
    ctx.beginPath();
    ctx.moveTo(6.5, 9.5);
    ctx.lineTo(12, 15);
    ctx.lineTo(17.5, 9.5);
    ctx.stroke();
  },

  chevronRight(ctx) {
    ctx.beginPath();
    ctx.moveTo(9.5, 6.5);
    ctx.lineTo(15, 12);
    ctx.lineTo(9.5, 17.5);
    ctx.stroke();
  },

  arrowRight(ctx) {
    ctx.beginPath();
    ctx.moveTo(5, 12);
    ctx.lineTo(19, 12);
    ctx.moveTo(13.5, 6.5);
    ctx.lineTo(19, 12);
    ctx.lineTo(13.5, 17.5);
    ctx.stroke();
  },

  plus(ctx) {
    ctx.beginPath();
    ctx.moveTo(12, 5.5);
    ctx.lineTo(12, 18.5);
    ctx.moveTo(5.5, 12);
    ctx.lineTo(18.5, 12);
    ctx.stroke();
  },

  minus(ctx) {
    ctx.beginPath();
    ctx.moveTo(5.5, 12);
    ctx.lineTo(18.5, 12);
    ctx.stroke();
  },

  check(ctx) {
    ctx.beginPath();
    ctx.moveTo(5.5, 12.5);
    ctx.lineTo(10, 17);
    ctx.lineTo(18.5, 7.5);
    ctx.stroke();
  },

  shield(ctx) {
    ctx.beginPath();
    ctx.moveTo(12, 3);
    ctx.lineTo(19, 5.8);
    ctx.lineTo(19, 11.4);
    ctx.quadraticCurveTo(19, 17.2, 12, 21);
    ctx.quadraticCurveTo(5, 17.2, 5, 11.4);
    ctx.lineTo(5, 5.8);
    ctx.closePath();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(9, 12.2);
    ctx.lineTo(11.1, 14.3);
    ctx.lineTo(15.2, 9.8);
    ctx.stroke();
  },

  home(ctx) {
    ctx.beginPath();
    ctx.moveTo(4, 10.8);
    ctx.lineTo(12, 4);
    ctx.lineTo(20, 10.8);
    ctx.lineTo(20, 19.2);
    ctx.quadraticCurveTo(20, 20.5, 18.6, 20.5);
    ctx.lineTo(5.4, 20.5);
    ctx.quadraticCurveTo(4, 20.5, 4, 19.2);
    ctx.closePath();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(9.6, 20.5);
    ctx.lineTo(9.6, 14);
    ctx.lineTo(14.4, 14);
    ctx.lineTo(14.4, 20.5);
    ctx.stroke();
  },

  user(ctx) {
    ctx.beginPath();
    ctx.arc(12, 8.2, 3.8, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(5, 19.8);
    ctx.quadraticCurveTo(5, 14.8, 12, 14.8);
    ctx.quadraticCurveTo(19, 14.8, 19, 19.8);
    ctx.stroke();
  },

  ticket(ctx) {
    ctx.beginPath();
    ctx.moveTo(4, 7.5);
    ctx.lineTo(20, 7.5);
    ctx.lineTo(20, 10.2);
    ctx.arc(20, 12, 1.8, -Math.PI / 2, Math.PI / 2, true);
    ctx.lineTo(20, 16.5);
    ctx.lineTo(4, 16.5);
    ctx.lineTo(4, 13.8);
    ctx.arc(4, 12, 1.8, Math.PI / 2, -Math.PI / 2, true);
    ctx.closePath();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(10, 7.5);
    ctx.lineTo(10, 16.5);
    ctx.stroke();
  },

  image(ctx) {
    traceRoundRect(ctx, 3.5, 4.5, 17, 15, 2.5);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(8.8, 9.5, 1.6, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(4.2, 16.8);
    ctx.lineTo(9.2, 12.2);
    ctx.lineTo(13, 15.6);
    ctx.lineTo(15.6, 13.2);
    ctx.lineTo(19.8, 16.8);
    ctx.stroke();
  },

  star(ctx, { filled = true } = {}) {
    ctx.beginPath();
    const cx = 12;
    const cy = 12;
    const outer = 8.5;
    const inner = 3.8;
    for (let i = 0; i < 10; i++) {
      const r = i % 2 === 0 ? outer : inner;
      const a = -Math.PI / 2 + (i * Math.PI) / 5;
      const px = cx + Math.cos(a) * r;
      const py = cy + Math.sin(a) * r;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    if (filled) ctx.fill();
    else ctx.stroke();
  },

  signal(ctx) {
    const heights = [4.5, 7.5, 10.5, 13.5];
    for (let i = 0; i < 4; i++) {
      const h = heights[i];
      traceRoundRect(ctx, 3.5 + i * 4.5, 19 - h, 2.8, h, 1);
      ctx.fill();
    }
  },

  wifi(ctx) {
    ctx.beginPath();
    ctx.arc(12, 18, 9.5, Math.PI * 1.22, Math.PI * 1.78);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(12, 18, 6, Math.PI * 1.22, Math.PI * 1.78);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(12, 18, 1.5, 0, Math.PI * 2);
    ctx.fill();
  },

  battery(ctx) {
    traceRoundRect(ctx, 2.5, 7.5, 16.5, 9, 2.4);
    ctx.stroke();
    traceRoundRect(ctx, 4.6, 9.6, 11.4, 4.8, 1);
    ctx.fill();
    traceRoundRect(ctx, 20.2, 10.2, 1.8, 3.6, 0.8);
    ctx.fill();
  },

  smartphone(ctx) {
    traceRoundRect(ctx, 6.5, 2.8, 11, 18.4, 2.4);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(10.5, 17.8);
    ctx.lineTo(13.5, 17.8);
    ctx.stroke();
  },

  download(ctx) {
    ctx.beginPath();
    ctx.moveTo(12, 4.5);
    ctx.lineTo(12, 14.5);
    ctx.moveTo(8, 10.8);
    ctx.lineTo(12, 14.8);
    ctx.lineTo(16, 10.8);
    ctx.moveTo(5, 18.5);
    ctx.lineTo(19, 18.5);
    ctx.stroke();
  },
};

function drawIcon(ctx, name, x, y, size, color, strokeWidth = 1.85, opts = {}) {
  const fn = ICON_PATHS[name];
  if (!fn) {
    throw new Error(`Bilinmeyen ikon adi: "${name}"`);
  }
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(size / 24, size / 24);
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = strokeWidth;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  fn(ctx, opts);
  ctx.restore();
}

module.exports = {
  traceRoundRect,
  drawLogoMark,
  drawIcon,
};
