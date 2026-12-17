'use strict';

const fs = require('node:fs');
const path = require('node:path');
const { GlobalFonts } = require('@napi-rs/canvas');
const { FONT_SPECS } = require('./tokens');

let loadedFonts = null;

function resolveFontDir() {
  if (process.env.FONT_DIR && process.env.FONT_DIR.trim()) {
    return process.env.FONT_DIR.trim();
  }
  if (process.env.WINDIR && process.env.WINDIR.trim()) {
    return path.join(process.env.WINDIR.trim(), 'Fonts');
  }
  return 'C:\\Windows\\Fonts';
}

function loadFonts() {
  if (loadedFonts) {
    return loadedFonts;
  }

  const fontDir = resolveFontDir();
  if (!fs.existsSync(fontDir)) {
    throw new Error(
      `Font klasoru bulunamadi: "${fontDir}".\n` +
      `Bu betik Windows fontlarini (C:\\Windows\\Fonts: Bahnschrift, Segoe UI, Consolas) kullanir.\n` +
      `Farkli bir konumda ise FONT_DIR ortam degiskenini ayarlayip tekrar calistirin.`
    );
  }

  const missingRequired = [];
  const registerErrors = [];
  const registeredAliases = new Map();
  const registry = {};

  for (const [key, spec] of Object.entries(FONT_SPECS)) {
    const foundFile = spec.files.find((file) => fs.existsSync(path.join(fontDir, file)));
    if (!foundFile) {
      if (spec.required) {
        missingRequired.push(
          `  - ${spec.psName}: ${spec.files.map((f) => path.join(fontDir, f)).join(' veya ')}`
        );
      }
      continue;
    }

    const fullPath = path.join(fontDir, foundFile);
    const alias = spec.alias || spec.psName;
    const regKey = `${fullPath.toLowerCase()}::${alias}`;

    // Degisken fontu (bahnschrift.ttf) ayni alias altinda birden fazla kaydetme
    let ok = true;
    if (!registeredAliases.has(regKey)) {
      const fontKey = GlobalFonts.registerFromPath(fullPath, alias);
      ok = Boolean(fontKey);
      registeredAliases.set(regKey, ok);
    } else {
      ok = registeredAliases.get(regKey);
    }

    if (!ok) {
      if (spec.required) {
        registerErrors.push(`  - ${spec.psName} (${fullPath}) yuklenemedi.`);
      } else {
        console.warn(`Uyari: Istege bagli font yuklenemedi: ${fullPath}`);
      }
      continue;
    }

    registry[key] = {
      psName: spec.psName,
      alias,
      cssWeight: spec.cssWeight,
      path: fullPath,
    };
  }

  if (missingRequired.length > 0 || registerErrors.length > 0) {
    const lines = ['Gerekli font dosyalari eksik veya yuklenemedi.'];
    if (missingRequired.length > 0) {
      lines.push('Bulunamayan dosyalar:', ...missingRequired);
    }
    if (registerErrors.length > 0) {
      lines.push('Kayit hatalari:', ...registerErrors);
    }
    lines.push(
      `Kontrol edilen klasor: ${fontDir}`,
      'Cozum: Betigi Windows uzerinde calistirin veya TTF dosyalarinin bulundugu klasoru FONT_DIR olarak verin.'
    );
    throw new Error(lines.join('\n'));
  }

  // Eksik istege bagli fontlari yedek agirliga yonlendir
  for (const [key, spec] of Object.entries(FONT_SPECS)) {
    if (!registry[key] && spec.fallback && registry[spec.fallback]) {
      console.warn(
        `Uyari: "${spec.files.join(' / ')}" bulunamadi; "${key}" yerine "${registry[spec.fallback].psName}" kullanilacak.`
      );
      registry[key] = registry[spec.fallback];
    }
  }

  loadedFonts = registry;
  return loadedFonts;
}

function getFont(weight = 'regular', family = 'sans') {
  const fonts = loadFonts();
  if (family === 'display') {
    if (weight === 'bold') return fonts.displayBold || fonts.display || fonts.bold;
    if (weight === 'semibold') return fonts.displaySemibold || fonts.display || fonts.semibold;
    return fonts.display || fonts.regular;
  }
  if (family === 'mono') {
    if (weight === 'bold' || weight === 'semibold') return fonts.monoBold || fonts.mono || fonts.bold;
    return fonts.mono || fonts.regular;
  }
  return fonts[weight] || fonts.regular;
}

module.exports = {
  loadFonts,
  getFont,
  resolveFontDir,
};
