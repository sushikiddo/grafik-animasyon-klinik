'use strict';

// Teslim klasorunu kurar. Kullanim: node tasarim/paket.js <ciktiKlasoru> <hedefKlasor>
// hedefKlasor OgrenciNo-Ad_Soyad klasorudur. Eksik dosyalari listeler; hepsi varsa cikis kodu 0.

const fs = require('node:fs');
const path = require('node:path');

const YAPI = {
  '01-Arastirma': ['arastirma.jpg', 'moodboard.psd', 'moodboard.jpg'],
  '02-Wireframe': ['site_haritasi.jpg', 'sketch-eskiz.jpg', 'wireframe.jpg', 'wireframe.psd'],
  '03-Stil_Rehberi': ['stil_rehberi.psd', 'stil_rehberi.jpg'],
  '04-Web_Arayuz': ['web.psd', 'web-anasayfa.jpg', 'web-icsayfa1.jpg', 'web-icsayfa2.jpg', 'web-katman_yapisi.jpg',
    'web-comp-01_varsayilan.jpg', 'web-comp-02_menu_acik.jpg', 'web-comp-03_buton_hover.jpg', 'web-comp-04_kat_2_secili.jpg'],
  '05-Mobil_Arayuz': ['mobil.psd', 'mobil-ekran1.jpg', 'mobil-ekran2.jpg', 'mobil-ekran3.jpg', 'mobil-katman_yapisi.jpg', 'mobil-akis.jpg'],
  '06-Sunum': ['mockup-web.jpg', 'mockup-mobil.jpg', 'mockup.psd'],
};

const [kaynak, hedef] = process.argv.slice(2).map((p) => path.resolve(p));
const eksik = [];
for (const [klasor, dosyalar] of Object.entries(YAPI)) {
  fs.mkdirSync(path.join(hedef, klasor), { recursive: true });
  for (const d of dosyalar) {
    if (!/^[\x21-\x7E]+$/.test(d)) throw new Error(`ASCII olmayan ad: ${d}`);
    const k = path.join(kaynak, d);
    if (fs.existsSync(k)) fs.copyFileSync(k, path.join(hedef, klasor, d));
    else eksik.push(`${klasor}/${d}`);
  }
}
console.log(eksik.length ? `EKSIK:\n  ${eksik.join('\n  ')}` : 'Tamam, eksik yok.');
process.exitCode = eksik.length ? 1 : 0;
