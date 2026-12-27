'use strict';

const fs = require('node:fs');
const path = require('node:path');
const { createHash, randomUUID } = require('node:crypto');
const { createCanvas, ImageData } = require('@napi-rs/canvas');
const { initializeCanvas, writePsdBuffer } = require('ag-psd');
const { COLORS, hexToRgb } = require('./tokens');
const { getFont } = require('./fonts');
const { traceRoundRect, drawIcon, drawLogoMark } = require('./icons');
const { Plan } = require('./psPlan');

// ag-psd'ye @napi-rs/canvas ureticilerini tanit
initializeCanvas(createCanvas, (width, height) => new ImageData(width, height));

const scratchCanvas = createCanvas(16, 16);
const scratchCtx = scratchCanvas.getContext('2d');

function assertAsciiName(name) {
  if (typeof name !== 'string' || name.length === 0) {
    throw new Error('Katman veya grup adi bos olamaz.');
  }
  if (!/^[\x20-\x7E]+$/.test(name)) {
    throw new Error(`Katman/grup adi yalniz ASCII karakter icermelidir: "${name}"`);
  }
  if (/^layer(?:[ _-]*\d+)?$|(?:^|[ _-])copy(?:[ _-]*\d+)?$/i.test(name)) {
    throw new Error(`Katman/grup adi ayirt edici olmalidir: "${name}"`);
  }
}

function applyFont(ctx, { size, weight = 'regular', family = 'sans', tracking = 0 }) {
  const font = getFont(weight, family);
  ctx.font = `${font.cssWeight} ${size}px "${font.alias}"`;
  if ('letterSpacing' in ctx) {
    ctx.letterSpacing = tracking ? `${((tracking * size) / 1000).toFixed(2)}px` : '0px';
  }
  return font;
}

function wrapText(ctx, text, maxWidth, maxLines) {
  const str = String(text ?? '');
  const paragraphs = str.split('\n');
  const lines = [];

  for (const para of paragraphs) {
    if (para === '') {
      lines.push('');
      continue;
    }
    if (!maxWidth || maxWidth <= 0) {
      lines.push(para);
      continue;
    }
    const words = para.split(/\s+/).filter(Boolean);
    let current = '';

    for (const word of words) {
      const candidate = current ? `${current} ${word}` : word;
      if (ctx.measureText(candidate).width <= maxWidth) {
        current = candidate;
      } else {
        if (current) {
          lines.push(current);
        }
        // Tek kelime bile maxWidth'i asiyorsa karakter bazli bol
        if (ctx.measureText(word).width > maxWidth) {
          let chunk = '';
          for (const ch of word) {
            if (ctx.measureText(chunk + ch).width <= maxWidth || !chunk) {
              chunk += ch;
            } else {
              lines.push(chunk);
              chunk = ch;
            }
          }
          current = chunk;
        } else {
          current = word;
        }
      }
    }
    if (current) {
      lines.push(current);
    }
  }

  if (maxLines && lines.length > maxLines) {
    const trimmed = lines.slice(0, maxLines);
    let last = trimmed[maxLines - 1];
    while (last.length > 1 && maxWidth && ctx.measureText(`${last}…`).width > maxWidth) {
      last = last.slice(0, -1).trimEnd();
    }
    trimmed[maxLines - 1] = `${last}…`;
    return trimmed;
  }
  return lines.length > 0 ? lines : [''];
}

function measureTextBlock({
  text,
  w = null,
  size = 16,
  lineHeight = Math.round(size * 1.45),
  weight = 'regular',
  family = 'sans',
  maxLines = null,
  tracking = 0,
}) {
  const font = applyFont(scratchCtx, { size, weight, family, tracking });
  const lines = wrapText(scratchCtx, text, w, maxLines);
  const sample = scratchCtx.measureText('AgŞĞİÇÖÜgpy');
  const capSample = scratchCtx.measureText('HKM');
  const ascent = sample.fontBoundingBoxAscent || sample.actualBoundingBoxAscent || size * 0.8;
  const descent = sample.fontBoundingBoxDescent || sample.actualBoundingBoxDescent || size * 0.25;
  const capHeight = capSample.actualBoundingBoxAscent || size * 0.7;
  let maxLineW = 0;
  for (const line of lines) {
    maxLineW = Math.max(maxLineW, scratchCtx.measureText(line).width);
  }
  return {
    font,
    lines,
    ascent,
    descent,
    capHeight,
    lineHeight,
    width: maxLineW,
    height: lines.length * lineHeight,
  };
}

class GroupBuilder {
  constructor(name, { opened = true, layerColor = 'none', opacity = 1, hidden = false, comps = null } = {},
    components = new Map()) {
    assertAsciiName(name);
    this.components = components;
    this.node = {
      name,
      opened,
      layerColor,
      opacity,
      blendMode: 'pass through',
      children: [],
      ...(hidden && { hidden }),
      ...(comps !== null && { visibleIn: [...comps] }),
    };
  }

  // Alt grup (katmanlar iceride asagidan yukariya ressam sirasiyla eklenir)
  group(name, fn, opts = {}) {
    const child = new GroupBuilder(name, opts, this.components);
    fn(child);
    this.node.children.push(child.node);
    return child.node;
  }

  akilli(name, bilesen, { x, y }) {
    assertAsciiName(name);
    const { key, w, h, ciz } = bilesen;
    assertAsciiName(key);
    if (![w, h].every((size) => Number.isFinite(size) && size > 0)) {
      throw new Error(`Bilesen olculeri pozitif olmalidir: "${key}"`);
    }

    if (!this.components.has(key)) {
      const doc = new DocBuilder(Math.ceil(w), Math.ceil(h), { background: null });
      doc.section('bilesen', ciz);
      const { psd, composite } = doc.build();
      const data = writePsdBuffer(psd, { noBackground: true });
      const digest = createHash('sha256').update(data).digest();
      // Icerik tabanli UUID (v8). Ayni ic PSD farkli belgelerde ayni kimligi alir.
      digest[6] = (digest[6] & 0x0f) | 0x80;
      digest[8] = (digest[8] & 0x3f) | 0x80;
      const id = digest.subarray(0, 16).toString('hex')
        .replace(/^(........)(....)(....)(....)/, '$1-$2-$3-$4-');
      this.components.set(key, {
        canvas: composite,
        psd,
        file: { id, name: `${key}.psd`, type: '8BPB', creator: '8BIM', data },
      });
    }
    const { canvas, file } = this.components.get(key);
    const left = Math.round(x);
    const top = Math.round(y);
    const right = left + canvas.width;
    const bottom = top + canvas.height;
    const layer = {
      name,
      left,
      top,
      canvas,
      cizim: { tip: 'bilesen', key },
      placedLayer: {
        id: file.id,
        placed: randomUUID(),
        type: 'raster',
        width: canvas.width,
        height: canvas.height,
        transform: [left, top, right, top, right, bottom, left, bottom],
      },
    };
    this.node.children.push(layer);
    return layer;
  }

  // Sinirli boyutta canvas uretip belge koordinatlarinda cizim yapar
  // cizim: Photoshop'ta yerel katman olarak kurmak icin oge tarifi (lib/psPlan.js); yoksa piksel katmani olur
  custom(name, { x, y, w, h, pad = 2 }, drawFn, { opacity = 1, cizim = null } = {}) {
    assertAsciiName(name);
    const padL = typeof pad === 'number' ? pad : pad.left || 0;
    const padT = typeof pad === 'number' ? pad : pad.top || 0;
    const padR = typeof pad === 'number' ? pad : pad.right || 0;
    const padB = typeof pad === 'number' ? pad : pad.bottom || 0;

    const left = Math.floor(x - padL);
    const top = Math.floor(y - padT);
    const right = Math.ceil(x + w + padR);
    const bottom = Math.ceil(y + h + padB);
    const cw = Math.max(1, right - left);
    const ch = Math.max(1, bottom - top);

    const canvas = createCanvas(cw, ch);
    const ctx = canvas.getContext('2d');
    ctx.save();
    ctx.translate(-left, -top);
    drawFn(ctx);
    ctx.restore();

    const layer = {
      name,
      left,
      top,
      canvas,
      ...(opacity < 1 ? { opacity } : {}),
      ...(cizim && { cizim }),
    };
    this.node.children.push(layer);
    return layer;
  }

  rect(name, {
    x,
    y,
    w,
    h,
    r = 0,
    fill = null,
    stroke = null,
    strokeWidth = 1,
    dash = null,
    shadow = null,
    opacity = 1,
  }) {
    const sPad = stroke ? Math.ceil(strokeWidth) + 1 : 0;
    const blur = shadow ? Math.ceil(shadow.blur || 0) : 0;
    const ox = shadow ? shadow.offsetX || 0 : 0;
    const oy = shadow ? shadow.offsetY || 0 : 0;
    const pad = {
      left: Math.max(sPad, blur + Math.max(0, -ox)) + 1,
      top: Math.max(sPad, blur + Math.max(0, -oy)) + 1,
      right: Math.max(sPad, blur + Math.max(0, ox)) + 1,
      bottom: Math.max(sPad, blur + Math.max(0, oy)) + 1,
    };

    return this.custom(name, { x, y, w, h, pad }, (ctx) => {
      if (shadow && fill) {
        ctx.save();
        ctx.shadowColor = shadow.color;
        ctx.shadowBlur = shadow.blur || 0;
        ctx.shadowOffsetX = shadow.offsetX || 0;
        ctx.shadowOffsetY = shadow.offsetY || 0;
        traceRoundRect(ctx, x, y, w, h, r);
        ctx.fillStyle = fill;
        ctx.fill();
        ctx.restore();
      } else if (fill) {
        traceRoundRect(ctx, x, y, w, h, r);
        ctx.fillStyle = fill;
        ctx.fill();
      }

      if (stroke) {
        ctx.save();
        const inset = strokeWidth / 2;
        const innerR = Array.isArray(r)
          ? r.map((v) => Math.max(0, v - inset))
          : Math.max(0, r - inset);
        traceRoundRect(ctx, x + inset, y + inset, Math.max(0, w - strokeWidth), Math.max(0, h - strokeWidth), innerR);
        ctx.strokeStyle = stroke;
        ctx.lineWidth = strokeWidth;
        if (dash) ctx.setLineDash(dash);
        ctx.stroke();
        ctx.restore();
      }
    }, { opacity, cizim: shadow ? null : { tip: 'kutu', x, y, w, h, r, fill, stroke, strokeWidth, dash } });
  }

  // Boyu bolum bitince belli olan zemin: grubun en altina girer
  zemin(name, o) {
    this.rect(name, o);
    this.node.children.unshift(this.node.children.pop());
  }

  circle(name, {
    cx,
    cy,
    r,
    fill = null,
    stroke = null,
    strokeWidth = 1,
    shadow = null,
    opacity = 1,
  }) {
    return this.rect(name, {
      x: cx - r,
      y: cy - r,
      w: r * 2,
      h: r * 2,
      r,
      fill,
      stroke,
      strokeWidth,
      shadow,
      opacity,
    });
  }

  line(name, { x1, y1, x2, y2, stroke = COLORS.border, strokeWidth = 1, dash = null, cap = 'butt', opacity = 1 }) {
    const minX = Math.min(x1, x2);
    const minY = Math.min(y1, y2);
    const w = Math.max(1, Math.abs(x2 - x1));
    const h = Math.max(1, Math.abs(y2 - y1));
    const pad = Math.ceil(strokeWidth) + 2;
    return this.custom(name, { x: minX, y: minY, w, h, pad }, (ctx) => {
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.strokeStyle = stroke;
      ctx.lineWidth = strokeWidth;
      ctx.lineCap = cap;
      if (dash) ctx.setLineDash(dash);
      ctx.stroke();
    }, { opacity, cizim: { tip: 'cizgi', points: [[x1, y1], [x2, y2]], stroke, strokeWidth, dash, cap, join: 'miter' } });
  }

  polyline(name, {
    points,
    stroke = COLORS.ink,
    strokeWidth = 1,
    dash = null,
    cap = 'square',
    join = 'miter',
    opacity = 1,
  }) {
    if (!Array.isArray(points) || points.length < 2) {
      throw new Error(`polyline "${name}" en az 2 nokta gerektirir.`);
    }
    let minX = Infinity;
    let minY = Infinity;
    let maxX = -Infinity;
    let maxY = -Infinity;
    for (const [px, py] of points) {
      if (px < minX) minX = px;
      if (py < minY) minY = py;
      if (px > maxX) maxX = px;
      if (py > maxY) maxY = py;
    }
    const w = Math.max(1, maxX - minX);
    const h = Math.max(1, maxY - minY);
    const pad = Math.ceil(strokeWidth) + 2;
    return this.custom(name, { x: minX, y: minY, w, h, pad }, (ctx) => {
      ctx.beginPath();
      ctx.moveTo(points[0][0], points[0][1]);
      for (let i = 1; i < points.length; i++) {
        ctx.lineTo(points[i][0], points[i][1]);
      }
      ctx.strokeStyle = stroke;
      ctx.lineWidth = strokeWidth;
      ctx.lineCap = cap;
      ctx.lineJoin = join;
      if (dash) ctx.setLineDash(dash);
      ctx.stroke();
    }, { opacity, cizim: { tip: 'cizgi', points, stroke, strokeWidth, dash, cap, join } });
  }

  icon(name, { icon, x, y, size = 20, color = COLORS.ink, strokeWidth = 1.5, filled, opacity = 1 }) {
    return this.custom(name, { x, y, w: size, h: size, pad: 4 }, (ctx) => {
      drawIcon(ctx, icon, x, y, size, color, strokeWidth, filled !== undefined ? { filled } : {});
    }, { opacity });
  }

  logoMark(name, { x, y, size = 36, inverted = false }) {
    return this.custom(name, { x, y, w: size, h: size, pad: 2 }, (ctx) => {
      drawLogoMark(ctx, x, y, size, { inverted });
    });
  }

  imageCanvas(name, { x, y, w, h, source, r = 0, opacity = 1 }) {
    return this.custom(name, { x, y, w, h, pad: 1 }, (ctx) => {
      ctx.save();
      if (r) {
        traceRoundRect(ctx, x, y, w, h, r);
        ctx.clip();
      }
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(source, x, y, w, h);
      ctx.restore();
    }, { opacity });
  }

  measureText(opts) {
    return measureTextBlock(opts);
  }

  // Gercek PSD metin katmani + ayni gorunumlu raster piksel verisi
  text(name, {
    text,
    x,
    y,
    w = null,
    h = null,
    size = 16,
    lineHeight = Math.round(size * 1.45),
    weight = 'regular',
    family = 'sans',
    color = COLORS.ink,
    align = 'left',
    valign = 'top',
    maxLines = null,
    tracking = 0,
    opacity = 1,
  }) {
    assertAsciiName(name);
    const m = measureTextBlock({ text, w, size, lineHeight, weight, family, maxLines, tracking });

    let anchorX = x;
    let minX = x;
    let maxX = x + m.width;
    if (align === 'center') {
      anchorX = w != null ? x + w / 2 : x;
      minX = anchorX - m.width / 2;
      maxX = anchorX + m.width / 2;
    } else if (align === 'right') {
      anchorX = w != null ? x + w : x;
      minX = anchorX - m.width;
      maxX = anchorX;
    }

    let firstBaselineY;
    if (valign === 'middle' && h != null) {
      if (m.lines.length === 1) {
        // Segoe UI'nin ust boslugu fazla oldugu icin buyuk harf yuksekligine gore ortala
        firstBaselineY = y + (h + m.capHeight) / 2;
      } else {
        const totalBlockH = (m.lines.length - 1) * lineHeight + m.capHeight;
        firstBaselineY = y + (h - totalBlockH) / 2 + m.capHeight;
      }
    } else {
      const halfLeading = (lineHeight - (m.ascent + m.descent)) / 2;
      firstBaselineY = y + halfLeading + m.ascent;
    }
    const lastBaselineY = firstBaselineY + (m.lines.length - 1) * lineHeight;

    // Turkce aksanli harflerin (G, S, I, C, O, U) kesilmemesi icin genis pay
    const padX = Math.ceil(size * 0.45) + 6;
    const padTop = Math.ceil(size * 0.5) + 6;
    const padBottom = Math.ceil(size * 0.45) + 6;

    const left = Math.floor(minX - padX);
    const top = Math.floor(firstBaselineY - m.ascent - padTop);
    const right = Math.ceil(maxX + padX);
    const bottom = Math.ceil(lastBaselineY + m.descent + padBottom);
    const cw = Math.max(1, right - left);
    const ch = Math.max(1, bottom - top);

    const canvas = createCanvas(cw, ch);
    const ctx = canvas.getContext('2d');
    applyFont(ctx, { size, weight, family, tracking });
    ctx.fillStyle = color;
    ctx.textAlign = align;
    ctx.textBaseline = 'alphabetic';

    m.lines.forEach((line, idx) => {
      const by = firstBaselineY + idx * lineHeight;
      ctx.fillText(line, anchorX - left, by - top);
    });

    const style = {
      font: { name: m.font.psName },
      fontSize: size,
      autoLeading: false,
      leading: lineHeight,
      fillColor: hexToRgb(color),
      fillFlag: true,
    };
    if (tracking) {
      style.tracking = tracking;
    }

    const layer = {
      name,
      left,
      top,
      canvas,
      text: {
        text: m.lines.join('\n'),
        transform: [1, 0, 0, 1, anchorX, firstBaselineY],
        antiAlias: 'smooth',
        orientation: 'horizontal',
        style,
        paragraphStyle: {
          justification: align,
        },
      },
      cizim: {
        tip: 'yazi', metin: m.lines, x: anchorX, y: firstBaselineY, size, lineHeight, font: m.font.psName, color, align, tracking,
      },
      ...(opacity < 1 ? { opacity } : {}),
    };
    this.node.children.push(layer);

    return {
      layer,
      lines: m.lines,
      width: m.width,
      height: m.height,
      bottom: y + m.height,
    };
  }

  // Buton alt grubu (arka plan + istege bagli ikon + metin ayri katmanlar)
  button(name, {
    x,
    y,
    w,
    h,
    label,
    fill = COLORS.ink,
    stroke = null,
    strokeWidth = 1.5,
    textColor = COLORS.paper,
    fontSize = 14,
    weight = 'semibold',
    family = 'sans',
    r = 4,
    icon = null,
    iconSize = 16,
    iconPosition = 'left',
    iconGap = 8,
    shadow = null,
    opened = false,
  }) {
    const groupName = name.startsWith('buton_') ? name : `buton_${name}`;
    return this.group(groupName, (g) => {
      g.rect('arkaplan', { x, y, w, h, r, fill, stroke, strokeWidth, shadow });
      const textM = g.measureText({ text: label, size: fontSize, lineHeight: fontSize + 4, weight, family });
      if (icon) {
        const totalW = iconSize + iconGap + textM.width;
        const startX = x + (w - totalW) / 2;
        if (iconPosition === 'right') {
          g.text('etiket', {
            text: label,
            x: startX,
            y,
            h,
            size: fontSize,
            lineHeight: fontSize + 4,
            weight,
            family,
            color: textColor,
            align: 'left',
            valign: 'middle',
          });
          g.icon('ikon', {
            icon,
            x: startX + textM.width + iconGap,
            y: y + (h - iconSize) / 2,
            size: iconSize,
            color: textColor,
            strokeWidth: 1.5,
          });
        } else {
          g.icon('ikon', {
            icon,
            x: startX,
            y: y + (h - iconSize) / 2,
            size: iconSize,
            color: textColor,
            strokeWidth: 1.5,
          });
          g.text('etiket', {
            text: label,
            x: startX + iconSize + iconGap,
            y,
            h,
            size: fontSize,
            lineHeight: fontSize + 4,
            weight,
            family,
            color: textColor,
            align: 'left',
            valign: 'middle',
          });
        }
      } else {
        g.text('etiket', {
          text: label,
          x,
          y,
          w,
          h,
          size: fontSize,
          lineHeight: fontSize + 4,
          weight,
          family,
          color: textColor,
          align: 'center',
          valign: 'middle',
        });
      }
    }, { opened });
  }

  // Fotograf yer tutucusu (foto_yer_tutucu_<slug> + sade ikon + "Fotograf" etiketi)
  photoPlaceholder(slug, {
    x,
    y,
    w,
    h,
    r = 2,
    fill = COLORS.placeholder,
    border = COLORS.lineStrong,
    icon = 'image',
    iconSize = 24,
    label = 'Fotoğraf',
    sublabel = null,
    compact = false,
  }) {
    const baseName = slug.startsWith('foto_yer_tutucu_') ? slug : `foto_yer_tutucu_${slug}`;
    const shortSlug = baseName.replace(/^foto_yer_tutucu_/, '');
    assertAsciiName(baseName);

    this.custom(baseName, { x, y, w, h, pad: 2 }, (ctx) => {
      traceRoundRect(ctx, x, y, w, h, r);
      ctx.fillStyle = fill;
      ctx.fill();

      // Ince ic cerceve cizgisi
      if (!compact && w >= 140 && h >= 100) {
        const inset = 10;
        const innerR = Array.isArray(r)
          ? r.map((v) => Math.max(0, v - inset))
          : Math.max(0, r - inset);
        ctx.save();
        traceRoundRect(ctx, x + inset, y + inset, w - inset * 2, h - inset * 2, innerR);
        ctx.strokeStyle = 'rgba(18, 55, 42, 0.10)';
        ctx.lineWidth = 1;
        ctx.stroke();
        ctx.restore();
      }

      if (border) {
        const inset = 0.5;
        const innerR = Array.isArray(r)
          ? r.map((v) => Math.max(0, v - inset))
          : Math.max(0, r - inset);
        traceRoundRect(ctx, x + inset, y + inset, w - 1, h - 1, innerR);
        ctx.strokeStyle = border;
        ctx.lineWidth = 1;
        ctx.stroke();
      }
    });

    if (compact) {
      this.icon(`ikon_foto_${shortSlug}`, {
        icon,
        x: x + (w - iconSize) / 2,
        y: y + (h - iconSize) / 2,
        size: iconSize,
        color: COLORS.inkSecondary,
        strokeWidth: 1.5,
      });
      return;
    }

    const totalH = iconSize + 10 + 18 + (sublabel ? 18 : 0);
    const startY = y + (h - totalH) / 2;

    this.icon(`ikon_foto_${shortSlug}`, {
      icon,
      x: x + (w - iconSize) / 2,
      y: startY,
      size: iconSize,
      color: COLORS.inkSecondary,
      strokeWidth: 1.5,
    });

    this.text(`etiket_foto_${shortSlug}`, {
      text: label,
      x,
      y: startY + iconSize + 8,
      w,
      size: 13,
      lineHeight: 18,
      weight: 'semibold',
      color: COLORS.inkSecondary,
      align: 'center',
    });

    if (sublabel) {
      this.text(`aciklama_foto_${shortSlug}`, {
        text: sublabel,
        x,
        y: startY + iconSize + 26,
        w,
        size: 12,
        lineHeight: 16,
        weight: 'regular',
        color: COLORS.inkSecondary,
        align: 'center',
      });
    }
  }
}

function drawTree(ctx, children, compId) {
  if (!children) return;
  // ag-psd psdWriter.js: children[0] en alt, children[n-1] en ust (ressam sirasi)
  for (const child of children) {
    const setting = child.comps?.settings.find(({ compList }) => compList.includes(compId));
    if (setting ? !setting.enabled : child.hidden) continue;
    if (child.children) {
      drawTree(ctx, child.children, compId);
    } else if (child.canvas) {
      ctx.save();
      ctx.globalAlpha = child.opacity !== undefined ? child.opacity : 1;
      ctx.drawImage(child.canvas, child.left || 0, child.top || 0);
      ctx.restore();
    }
  }
}

function countTree(children, stats = { layers: 0, groups: 0, textLayers: 0 }) {
  if (!children) return stats;
  for (const child of children) {
    if (child.children) {
      stats.groups += 1;
      countTree(child.children, stats);
    } else {
      stats.layers += 1;
      if (child.text) stats.textLayers += 1;
    }
  }
  return stats;
}

class DocBuilder {
  constructor(width, height, { background = COLORS.bg } = {}) {
    this.width = Math.round(width);
    this.height = Math.round(height);
    this.background = background;
    this.sections = [];
    this.components = new Map();
  }

  // Bolumler sayfa sirasiyla (yukaridan asagiya) eklenir.
  // PSD panelinde de yukaridan asagiya gorunmesi icin kayitta ters cevrilir;
  // bu yuzden bolumlerin birbiri ustune binmemesi (ya da usttekinin one cikmasi) gerekir.
  section(name, fn, opts = {}) {
    const grp = new GroupBuilder(name, opts, this.components);
    fn(grp);
    this.sections.push(grp.node);
    return grp.node;
  }

  build({ render = true } = {}) {
    // En altta 00_zemin, ustunde sayfanin en alt bolumunden en ust bolumune dogru
    // (Photoshop katman panelinde 01_header en ustte gorunur)
    const children = this.sections.slice().reverse();
    if (this.background !== null) {
      const canvas = createCanvas(this.width, this.height);
      const ctx = canvas.getContext('2d');
      ctx.fillStyle = this.background;
      ctx.fillRect(0, 0, this.width, this.height);
      children.unshift({
        name: '00_zemin', left: 0, top: 0, canvas,
        cizim: { tip: 'kutu', x: 0, y: 0, w: this.width, h: this.height, r: 0, fill: this.background },
      });
    }

    const composite = render ? createCanvas(this.width, this.height) : undefined;
    if (composite) drawTree(composite.getContext('2d'), children);
    const files = [...this.components.values()].map(({ file }) => [file.id, file]);
    const linkedFiles = [...new Map(files).values()];

    const psd = {
      width: this.width,
      height: this.height,
      channels: 3,
      bitsPerChannel: 8,
      colorMode: 3, // RGB
      imageResources: {
        resolutionInfo: {
          horizontalResolution: 72,
          horizontalResolutionUnit: 'PPI',
          widthUnit: 'Inches',
          verticalResolution: 72,
          verticalResolutionUnit: 'PPI',
          heightUnit: 'Inches',
        },
        pixelAspectRatio: { aspect: 1 },
      },
      canvas: composite,
      children,
      ...(linkedFiles.length > 0 && { linkedFiles }),
    };

    const stats = countTree(children);
    return { psd, composite, stats };
  }

  save(psdPath, pngPath) {
    fs.mkdirSync(path.dirname(psdPath), { recursive: true });
    fs.mkdirSync(path.dirname(pngPath), { recursive: true });

    const { psd, composite, stats } = this.build();
    const pngBuffer = composite.toBuffer('image/png');
    fs.writeFileSync(pngPath, pngBuffer);

    const psdBuffer = writePsdBuffer(psd, { noBackground: true });
    fs.writeFileSync(psdPath, psdBuffer);

    const ad = path.basename(psdPath, '.psd');
    const plan = new Plan(path.join(path.dirname(psdPath), 'ps', ad));
    plan.yaz({
      ad,
      w: this.width,
      h: this.height,
      panolar: [{ x: 0, w: this.width, h: this.height, agac: plan.agac(psd.children, 0, this.components) }],
      jpgler: [{ ad: `${ad}.jpg`, pano: 0 }],
    });

    return {
      width: this.width,
      height: this.height,
      psdBytes: psdBuffer.length,
      pngBytes: pngBuffer.length,
      stats,
      composite,
    };
  }
}

module.exports = {
  DocBuilder,
  GroupBuilder,
  measureTextBlock,
  assertAsciiName,
  drawTree,
};
