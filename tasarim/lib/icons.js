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

// Akilli Klinik logo isareti: tabela gibi kare icinde keskin tibbi arti
// Sus noktasi veya yuvarlak kapsul yok; yalniz yonlendirme dili.
function drawLogoMark(ctx, x, y, size, { inverted = false } = {}) {
  ctx.save();
  ctx.translate(x, y);
  const s = size / 32;
  ctx.scale(s, s);

  traceRoundRect(ctx, 0, 0, 32, 32, 2);
  ctx.fillStyle = inverted ? COLORS.paper : COLORS.ink;
  ctx.fill();

  // Keskin arti (kol kalinligi 4.5, uzunluk 16)
  ctx.fillStyle = inverted ? COLORS.ink : COLORS.paper;
  ctx.fillRect(13.75, 8, 4.5, 16);
  ctx.fillRect(8, 13.75, 16, 4.5);

  ctx.restore();
}

// 24x24 izgarada az sayida, yalniz islevsel cizgi ikon (1.5 px varsayilan)
const ICON_PATHS = {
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

  rotate3d(ctx) {
    ctx.beginPath();
    ctx.ellipse(12, 12.5, 8.5, 4.2, 0, Math.PI * 0.15, Math.PI * 1.85);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(16.8, 11.4);
    ctx.lineTo(20, 13.6);
    ctx.lineTo(17.5, 16.4);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(12, 4.5);
    ctx.lineTo(12, 8.3);
    ctx.stroke();
  },

  calendar(ctx) {
    traceRoundRect(ctx, 3.5, 5, 17, 15.5, 1.5);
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

  fileText(ctx) {
    traceRoundRect(ctx, 5, 3.5, 13.5, 17, 1.5);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(8.5, 9);
    ctx.lineTo(15, 9);
    ctx.moveTo(8.5, 12.8);
    ctx.lineTo(15, 12.8);
    ctx.moveTo(8.5, 16.5);
    ctx.lineTo(12.5, 16.5);
    ctx.stroke();
  },

  flask(ctx) {
    ctx.beginPath();
    ctx.moveTo(9, 3.5);
    ctx.lineTo(15, 3.5);
    ctx.moveTo(10, 3.5);
    ctx.lineTo(10, 9.5);
    ctx.lineTo(5.2, 18.6);
    ctx.lineTo(18.8, 18.6);
    ctx.lineTo(14, 9.5);
    ctx.lineTo(14, 3.5);
    ctx.moveTo(7.4, 14.5);
    ctx.lineTo(16.6, 14.5);
    ctx.stroke();
  },

  pill(ctx) {
    ctx.save();
    ctx.translate(12, 12);
    ctx.rotate(-Math.PI / 4);
    traceRoundRect(ctx, -7.5, -3.5, 15, 7, 3.5);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, -3.5);
    ctx.lineTo(0, 3.5);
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

  home(ctx) {
    ctx.beginPath();
    ctx.moveTo(4, 10.8);
    ctx.lineTo(12, 4);
    ctx.lineTo(20, 10.8);
    ctx.lineTo(20, 20);
    ctx.lineTo(4, 20);
    ctx.closePath();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(9.6, 20);
    ctx.lineTo(9.6, 14);
    ctx.lineTo(14.4, 14);
    ctx.lineTo(14.4, 20);
    ctx.stroke();
  },

  user(ctx) {
    ctx.beginPath();
    ctx.arc(12, 8.2, 3.6, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(5.2, 19.8);
    ctx.quadraticCurveTo(5.2, 14.8, 12, 14.8);
    ctx.quadraticCurveTo(18.8, 14.8, 18.8, 19.8);
    ctx.stroke();
  },

  chevronRight(ctx) {
    ctx.beginPath();
    ctx.moveTo(9.5, 6.5);
    ctx.lineTo(15, 12);
    ctx.lineTo(9.5, 17.5);
    ctx.stroke();
  },

  chevronLeft(ctx) {
    ctx.beginPath();
    ctx.moveTo(14.5, 6.5);
    ctx.lineTo(9, 12);
    ctx.lineTo(14.5, 17.5);
    ctx.stroke();
  },

  chevronDown(ctx) {
    ctx.beginPath();
    ctx.moveTo(6.5, 9.5);
    ctx.lineTo(12, 15);
    ctx.lineTo(17.5, 9.5);
    ctx.stroke();
  },

  menu(ctx) {
    ctx.beginPath();
    ctx.moveTo(4, 7);
    ctx.lineTo(20, 7);
    ctx.moveTo(4, 12);
    ctx.lineTo(20, 12);
    ctx.moveTo(4, 17);
    ctx.lineTo(20, 17);
    ctx.stroke();
  },

  close(ctx) {
    ctx.beginPath();
    ctx.moveTo(6, 6);
    ctx.lineTo(18, 18);
    ctx.moveTo(18, 6);
    ctx.lineTo(6, 18);
    ctx.stroke();
  },

  check(ctx) {
    ctx.beginPath();
    ctx.moveTo(5.5, 12.5);
    ctx.lineTo(10, 17);
    ctx.lineTo(18.5, 7.5);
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

  image(ctx) {
    traceRoundRect(ctx, 3.5, 4.5, 17, 15, 1.5);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(8.8, 9.5, 1.5, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(4.2, 16.8);
    ctx.lineTo(9.2, 12.2);
    ctx.lineTo(13, 15.6);
    ctx.lineTo(15.6, 13.2);
    ctx.lineTo(19.8, 16.8);
    ctx.stroke();
  },

  signal(ctx) {
    const heights = [4.5, 7.5, 10.5, 13.5];
    for (let i = 0; i < 4; i++) {
      const h = heights[i];
      ctx.fillRect(3.5 + i * 4.5, 19 - h, 2.6, h);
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
    ctx.arc(12, 18, 1.4, 0, Math.PI * 2);
    ctx.fill();
  },

  battery(ctx) {
    traceRoundRect(ctx, 2.5, 7.5, 16.5, 9, 1.5);
    ctx.stroke();
    ctx.fillRect(4.8, 9.8, 11.2, 4.4);
    ctx.fillRect(20.2, 10.3, 1.6, 3.4);
  },
};

function drawIcon(ctx, name, x, y, size, color, strokeWidth = 1.5, opts = {}) {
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
  ctx.lineCap = 'square';
  ctx.lineJoin = 'miter';
  fn(ctx, opts);
  ctx.restore();
}

module.exports = {
  traceRoundRect,
  drawLogoMark,
  drawIcon,
};
