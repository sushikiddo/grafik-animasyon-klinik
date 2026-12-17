'use strict';

const fs = require('node:fs');
const path = require('node:path');
const { loadImage } = require('@napi-rs/canvas');
const { COLORS, FLOORS, RADIUS } = require('./tokens');
const { traceRoundRect } = require('./icons');

const RENDER_SPECS = {
  'bina-kesit': {
    file: 'bina-kesit.png',
    layerName: '3d_bina_kesit',
    width: 1600,
    height: 1400,
    defaults: {
      kat_K3: [1100, 290],
      kat_K2: [1120, 565],
      kat_K1: [1120, 840],
      kat_Z: [1100, 1110],
      asansor: [540, 420],
    },
  },
  'kat-2-rota': {
    file: 'kat-2-rota.png',
    layerName: '3d_kat_2_rota',
    width: 1600,
    height: 1000,
    defaults: {
      asansor: [420, 310],
      oda_204: [1090, 620],
      oda_208: [980, 290],
      oda_211: [1220, 430],
      kat_K2: [800, 500],
    },
  },
  'kat-2-rota-mobil': {
    file: 'kat-2-rota-mobil.png',
    layerName: '3d_kat_2_rota_mobil',
    width: 800,
    height: 640,
    defaults: {
      asansor: [200, 195],
      oda_204: [575, 420],
      kat_K2: [400, 320],
    },
  },
};

async function tryLoadImage(filePath) {
  if (!fs.existsSync(filePath)) return null;
  try {
    const buf = fs.readFileSync(filePath);
    return await loadImage(buf);
  } catch (err) {
    console.warn(`Uyari: 3D gorsel yuklenemedi (${filePath}): ${err.message}`);
    return null;
  }
}

function tryLoadJson(filePath) {
  if (!fs.existsSync(filePath)) return {};
  try {
    const raw = fs.readFileSync(filePath, 'utf8');
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch (err) {
    console.warn(`Uyari: 3D koordinat JSON okunamadi (${filePath}): ${err.message}`);
    return {};
  }
}

async function load3dAssets(rootDir) {
  const dir = path.join(rootDir, 'cikti', '3d');
  const coords = tryLoadJson(path.join(dir, 'bina-kesit.json'));
  const images = {};

  for (const [key, spec] of Object.entries(RENDER_SPECS)) {
    images[key] = await tryLoadImage(path.join(dir, spec.file));
  }

  return { dir, coords, images };
}

function parsePoint(raw) {
  if (Array.isArray(raw) && raw.length >= 2 && Number.isFinite(Number(raw[0])) && Number.isFinite(Number(raw[1]))) {
    return [Number(raw[0]), Number(raw[1])];
  }
  if (raw && typeof raw === 'object' && Number.isFinite(Number(raw.x)) && Number.isFinite(Number(raw.y))) {
    return [Number(raw.x), Number(raw.y)];
  }
  return null;
}

function drawSchematicPlaceholder(ctx, key, x, y, w, h, compact) {
  traceRoundRect(ctx, x, y, w, h, RADIUS.paper);
  ctx.fillStyle = COLORS.placeholder;
  ctx.fill();

  ctx.save();
  ctx.strokeStyle = COLORS.lineStrong;
  ctx.lineWidth = 1;
  traceRoundRect(ctx, x + 0.5, y + 0.5, w - 1, h - 1, RADIUS.paper);
  ctx.stroke();
  ctx.restore();

  // Mimari maket ipucu: cok ince izometrik veya kat plani taslak cizgileri
  ctx.save();
  ctx.strokeStyle = 'rgba(28, 31, 30, 0.14)';
  ctx.lineWidth = 1;

  if (key === 'bina-kesit') {
    const codes = ['K3', 'K2', 'K1', 'Z'];
    const cx = x + w * 0.5;
    const rx = w * 0.30;
    const ry = h * 0.085;
    const step = h * 0.195;
    const topY = y + h * 0.20;
    codes.forEach((code, idx) => {
      const cy = topY + idx * step;
      ctx.beginPath();
      ctx.moveTo(cx, cy - ry);
      ctx.lineTo(cx + rx, cy);
      ctx.lineTo(cx, cy + ry);
      ctx.lineTo(cx - rx, cy);
      ctx.closePath();
      ctx.fillStyle = COLORS.paper;
      ctx.fill();
      ctx.stroke();

      // On kenarda kat rengi ince serit
      ctx.beginPath();
      ctx.moveTo(cx, cy + ry);
      ctx.lineTo(cx + rx, cy);
      ctx.strokeStyle = FLOORS[code].color;
      ctx.lineWidth = 2.5;
      ctx.stroke();
      ctx.strokeStyle = 'rgba(28, 31, 30, 0.14)';
      ctx.lineWidth = 1;
    });
  } else {
    const pad = compact ? 16 : 56;
    const px = x + pad;
    const py = y + pad;
    const pw = w - pad * 2;
    const ph = h - pad * 2;
    ctx.strokeRect(px, py, pw, ph);
    // Basit koridor ve oda bolmeleri
    ctx.beginPath();
    ctx.moveTo(px + pw * 0.28, py);
    ctx.lineTo(px + pw * 0.28, py + ph);
    ctx.moveTo(px, py + ph * 0.45);
    ctx.lineTo(px + pw, py + ph * 0.45);
    ctx.moveTo(px + pw * 0.62, py + ph * 0.45);
    ctx.lineTo(px + pw * 0.62, py + ph);
    ctx.stroke();

    // K2 204 odasi hafif vurgu
    ctx.fillStyle = 'rgba(44, 93, 138, 0.12)';
    ctx.fillRect(px + pw * 0.62, py + ph * 0.45, pw * 0.38, ph * 0.55);

    // Asansorden 204'e kesik rota cizgisi
    ctx.beginPath();
    ctx.setLineDash([5, 4]);
    ctx.strokeStyle = 'rgba(28, 31, 30, 0.55)';
    ctx.lineWidth = compact ? 1.5 : 2;
    ctx.moveTo(px + pw * 0.14, py + ph * 0.22);
    ctx.lineTo(px + pw * 0.14, py + ph * 0.45);
    ctx.lineTo(px + pw * 0.72, py + ph * 0.45);
    ctx.lineTo(px + pw * 0.72, py + ph * 0.66);
    ctx.stroke();
    ctx.setLineDash([]);
  }
  ctx.restore();
}

// 3D render'i en-boy oranini koruyarak (contain) yerlestirir.
// Dosya yoksa ayni boyutta yer tutucu cizer ve varsayilan koordinatlari dondurur.
function place3dRender(g, assets3d, key, { x, y, w, h, layerName = null, compact = false }) {
  const spec = RENDER_SPECS[key];
  if (!spec) {
    throw new Error(`Bilinmeyen 3D render anahtari: "${key}"`);
  }

  const img = assets3d && assets3d.images ? assets3d.images[key] : null;
  const jsonMap = assets3d && assets3d.coords && typeof assets3d.coords[key] === 'object'
    ? assets3d.coords[key]
    : {};

  const srcW = img && img.width ? img.width : spec.width;
  const srcH = img && img.height ? img.height : spec.height;
  const scale = Math.min(w / srcW, h / srcH);
  const drawW = srcW * scale;
  const drawH = srcH * scale;
  const drawX = x + (w - drawW) / 2;
  const drawY = y + (h - drawH) / 2;
  const finalName = layerName || spec.layerName;

  if (img) {
    g.imageCanvas(finalName, {
      x: drawX,
      y: drawY,
      w: drawW,
      h: drawH,
      source: img,
    });
  } else {
    g.custom(finalName, { x: drawX, y: drawY, w: drawW, h: drawH, pad: 1 }, (ctx) => {
      drawSchematicPlaceholder(ctx, key, drawX, drawY, drawW, drawH, compact);
    });
    g.text(`${finalName}_etiket`, {
      text: '3D render bekleniyor',
      x: drawX + 8,
      y: drawY + drawH / 2 - (compact ? 7 : 12),
      w: drawW - 16,
      size: compact ? 10 : 13,
      lineHeight: compact ? 13 : 17,
      weight: 'semibold',
      color: COLORS.inkSecondary,
      align: 'center',
    });
    if (!compact) {
      g.text(`${finalName}_dosya`, {
        text: `cikti/3d/${spec.file} (${spec.width}x${spec.height})`,
        x: drawX + 8,
        y: drawY + drawH / 2 + 8,
        w: drawW - 16,
        size: 11,
        lineHeight: 15,
        family: 'mono',
        color: COLORS.inkSecondary,
        align: 'center',
      });
    }
  }

  function point(coordKey, fallbackPx = null) {
    const raw = parsePoint(jsonMap[coordKey]) || parsePoint(spec.defaults[coordKey]) || parsePoint(fallbackPx) || [srcW / 2, srcH / 2];
    const px = drawX + raw[0] * scale;
    const py = drawY + raw[1] * scale;
    const pad = compact ? 6 : 12;
    return {
      x: Math.max(drawX + pad, Math.min(drawX + drawW - pad, px)),
      y: Math.max(drawY + pad, Math.min(drawY + drawH - pad, py)),
      fromJson: Boolean(parsePoint(jsonMap[coordKey])),
    };
  }

  return {
    loaded: Boolean(img),
    x: drawX,
    y: drawY,
    w: drawW,
    h: drawH,
    scale,
    point,
  };
}

module.exports = {
  RENDER_SPECS,
  load3dAssets,
  place3dRender,
};
