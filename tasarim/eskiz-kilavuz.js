'use strict';

// Eskiz kilavuzu: 960.gs sablonunun GERCEK karelerine oturan, ogrencinin bakip kagida elle
// gecirecegi cizim. Teslim dosyasi degildir.
// Olculer arastirma/960_sketch_12_col.png (2000x1525) uzerinden alindi: 12 kolon, 24 satir.

const { createCanvas } = require('@napi-rs/canvas');

const UST = 230;
const KOLON0 = 104; const KOLON = 110; const OLUK = 14.5;
const SATIR0 = 121; const SATIR = 54.8;
const KALEM = '#1F4FA3';
const FONT = '"Bahnschrift", "Arial", sans-serif';

const sol = (c) => KOLON0 + KOLON * (c - 1) + OLUK;
const sag = (c) => KOLON0 + KOLON * c - OLUK;
const yy = (r) => UST + SATIR0 + SATIR * r;

function kalem(ctx) {
  const cizgi = (x1, y1, x2, y2, k = 4) => {
    ctx.lineWidth = k; ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
  };
  const yazi = (t, x, y, boy = 26, hiza = 'left') => {
    ctx.font = `600 ${boy}px ${FONT}`; ctx.textAlign = hiza; ctx.textBaseline = 'middle'; ctx.fillText(t, x, y);
  };
  const kutu = (c1, c2, r1, r2, etiket, boy = 26) => {
    ctx.lineWidth = 4; ctx.strokeRect(sol(c1), yy(r1), sag(c2) - sol(c1), yy(r2) - yy(r1));
    if (etiket) yazi(etiket, (sol(c1) + sag(c2)) / 2, (yy(r1) + yy(r2)) / 2, boy, 'center');
  };
  return {
    ctx, cizgi, yazi, kutu,
    // gorsel alani: caprazli kutu
    gorsel(c1, c2, r1, r2, etiket) {
      kutu(c1, c2, r1, r2);
      cizgi(sol(c1), yy(r1), sag(c2), yy(r2), 2.5);
      cizgi(sag(c2), yy(r1), sol(c1), yy(r2), 2.5);
      ctx.font = `600 26px ${FONT}`;
      const w = ctx.measureText(etiket).width + 24;
      const x = (sol(c1) + sag(c2)) / 2; const y = (yy(r1) + yy(r2)) / 2;
      ctx.save(); ctx.fillStyle = '#fff'; ctx.fillRect(x - w / 2, y - 20, w, 40); ctx.restore();
      yazi(etiket, x, y, 26, 'center');
    },
    // govde metni: yatay cizgiler; oran son cizginin boyu
    metin(c1, c2, satirlar, oran = 0.6) {
      satirlar.forEach((r, i) => {
        const x = sol(c1); const w = sag(c2) - x;
        cizgi(x, yy(r), x + w * (i === satirlar.length - 1 && satirlar.length > 1 ? oran : 1), yy(r), 3);
      });
    },
    baslik(no, t, r) {
      ctx.fillRect(sol(1), yy(r) + 11, 34, 34);
      ctx.save(); ctx.fillStyle = '#fff'; yazi(no, sol(1) + 17, yy(r) + 29, 24, 'center'); ctx.restore();
      yazi(t, sol(1) + 48, yy(r) + 29, 32);
    },
    dugme(c1, c2, r1, r2, t) { kutu(c1, c2, r1, r2, t, 24); },
    ayir(r) { cizgi(KOLON0, yy(r), KOLON0 + KOLON * 12, yy(r), 2); },
  };
}

function ustBar(k) {
  k.kutu(1, 1, 0.15, 0.85, '+', 34);
  k.yazi('Akıllı Klinik', sol(2) - 12, yy(0.5), 24);
  ['Bölümler', 'Hekimler', 'Yol Bulma', 'Sonuç', 'İletişim'].forEach((t, i) => k.yazi(t, sol(4) + i * 132, yy(0.5), 22));
  k.dugme(11, 12, 0.12, 0.88, 'Randevu Al');
  k.ayir(1);
}

function altBilgi(k) {
  k.kutu(1, 12, 23.1, 23.95);
  k.yazi('Akıllı Klinik', sol(1) + 14, yy(23.52), 24);
  ['Klinik', 'Hasta işlemleri', 'Yasal'].forEach((t, i) => k.yazi(t, sol(6) + i * 230, yy(23.52), 22));
}

function anasayfa(k) {
  ustBar(k);
  k.yazi('9 bölüm, 4 kat, tek bina.', sol(1), yy(1.75), 40);
  k.yazi('Randevunuzu alın, hangi', sol(1), yy(2.6), 40);
  k.yazi('odaya gideceğinizi bilin.', sol(1), yy(3.45), 40);
  k.metin(1, 5, [4.15, 4.5]);
  k.dugme(1, 2, 4.9, 5.7, 'Randevu Al');
  k.dugme(3, 4, 4.9, 5.7, 'Sonuç Sorgula');
  k.gorsel(6, 10, 1.4, 5.7, '3D bina kesiti');
  ['K3', 'K2', 'K1', 'Z'].forEach((t, i) => {
    k.kutu(11, 11, 1.4 + i * 1.12, 2.15 + i * 1.12, t);
    k.metin(12, 12, [1.65 + i * 1.12, 1.95 + i * 1.12]);
  });
  k.ayir(6);

  k.baslik('1', 'Bugün açık bölümler', 6);
  k.metin(1, 12, [7.1], 1);
  ['Bölüm', 'Kat / Oda', 'Hekim', 'Saat', 'İlk boş'].forEach((t, i) => k.yazi(t, sol([1, 4, 6, 9, 11][i]), yy(7.42), 22));
  k.metin(1, 12, [7.75], 1);
  [0, 1, 2].forEach((i) => {
    const r = 8.1 + i * 0.7;
    k.metin(1, 2, [r]); k.metin(4, 4, [r]); k.metin(6, 7, [r]); k.metin(9, 9, [r]);
    k.yazi('Al →', sol(12), yy(r), 24);
  });
  k.ayir(10);

  k.baslik('2', 'Binada yol bulma', 10);
  ['1', '2', '3'].forEach((t, i) => { k.yazi(t, sol(1), yy(11.3 + i * 0.6), 28); k.metin(2, 4, [11.3 + i * 0.6]); });
  k.gorsel(5, 12, 10.2, 12.85, '2. kat planı: asansör → 204');
  k.ayir(13);

  k.baslik('3', 'Tahlil sonucunuz', 13);
  k.kutu(1, 7, 14, 15.85);
  [14.35, 14.75, 15.15, 15.55].forEach((r) => {
    k.cizgi(sol(1) + 20, yy(r), sag(3), yy(r), 3); k.cizgi(sol(4), yy(r), sag(4), yy(r), 3); k.cizgi(sol(6), yy(r), sag(7) - 20, yy(r), 3);
  });
  k.metin(8, 12, [14.1, 14.5, 14.9]);
  k.dugme(8, 9, 15.15, 15.85, 'Sonuç Sorgula');
  k.ayir(16);

  k.baslik('4', 'Hekimlerimiz', 16);
  k.kutu(1, 1, 17, 17.85, '101'); k.metin(2, 4, [17.25, 17.6]);
  k.kutu(6, 6, 17.15, 17.75, 'K1');
  for (let i = 0; i < 6; i++) k.ctx.strokeRect(sol(8) + i * 54, yy(17.15), 42, 33);
  k.yazi('Randevu →', sol(11), yy(17.45), 24);
  k.ayir(18);

  k.baslik('5', 'Mobil uygulama', 18);
  k.gorsel(5, 6, 18.15, 19.85, 'telefon');
  k.metin(8, 12, [18.5, 18.9, 19.3, 19.7]);
  k.ayir(20);

  k.baslik('6', 'Ulaşım ve iletişim', 20);
  k.metin(1, 5, [21.2, 21.6, 22, 22.4], 0.7);
  k.gorsel(6, 12, 20.2, 22.85, 'kroki');
  altBilgi(k);
}

function kardiyoloji(k) {
  ustBar(k);
  k.yazi('Ana Sayfa / Bölümler / Kardiyoloji', sol(1), yy(1.4), 22);
  k.yazi('Kardiyoloji · K2 · Oda 204', sol(1), yy(2.2), 44);
  k.metin(1, 7, [2.8]);
  k.dugme(1, 2, 3.1, 3.85, 'Randevu Al');
  k.dugme(3, 4, 3.1, 3.85, 'Yol Tarifi');
  ['Konum', 'Hekim', 'Günler', 'İlk boş'].forEach((t, i) => {
    k.yazi(t, sol(9), yy(1.5 + i * 0.65), 22); k.metin(11, 12, [1.5 + i * 0.65]);
  });
  k.ayir(4);

  k.baslik('1', 'Ne zaman gelinir?', 4);
  k.metin(1, 7, [5.3, 5.7, 6.1, 6.5], 0.8);
  k.metin(8, 12, [5.3, 5.6]);
  k.kutu(8, 12, 5.95, 6.75, 'Acil durumda 112', 24);
  k.ayir(7);

  k.baslik('2', 'Yapılan işlemler', 7);
  k.metin(1, 12, [8.1], 1);
  ['Muayene', 'EKG', 'Efor testi'].forEach((t, i) => {
    const r = 8.45 + i * 0.6;
    k.yazi(t, sol(1), yy(r), 24); k.metin(4, 7, [r]); k.yazi(i ? '205' : '204', sol(9), yy(r), 24); k.metin(11, 12, [r]);
  });
  k.ayir(10);

  k.baslik('3', 'Hekim ve saatler', 10);
  k.kutu(1, 2, 11.1, 12.8, '204', 48);
  k.yazi('Dr. Mehmet Özkan', sol(3), yy(11.4), 25);
  k.metin(3, 5, [12, 12.4]);
  ['Salı', 'Çarşamba', 'Perşembe', 'Cuma'].forEach((t, i) => {
    k.yazi(t, sol(7), yy(10.6 + i * 0.65), 24); k.metin(10, 12, [10.6 + i * 0.65]);
  });
  k.ayir(13);

  k.baslik('4', 'Muayeneye hazırlık', 13);
  [0, 1, 2].forEach((i) => {
    const r = 14.3 + i * 0.6;
    k.yazi(String(i + 1), sol(1), yy(r), 26); k.metin(2, 6, [r]);
    k.yazi(String(i + 4), sol(7), yy(r), 26); k.metin(8, 12, [r]);
  });
  k.ayir(16);

  k.baslik('5', 'Oda 204 yol tarifi', 16);
  ['1', '2', '3'].forEach((t, i) => { k.yazi(t, sol(1), yy(17.3 + i * 0.6), 28); k.metin(2, 4, [17.3 + i * 0.6]); });
  k.gorsel(5, 12, 16.2, 18.85, '2. kat planı');
  k.ayir(19);

  k.baslik('6', 'Randevu formu', 19);
  k.metin(1, 4, [20.4, 20.8, 21.2]);
  k.kutu(5, 8, 19.3, 20.1, 'Ad Soyad', 24); k.kutu(9, 12, 19.3, 20.1, 'Telefon', 24);
  k.kutu(5, 8, 20.35, 21.15, 'İşlem', 24); k.kutu(9, 12, 20.35, 21.15, 'Tarih / saat', 24);
  k.ctx.strokeRect(sol(5), yy(21.4), 28, 28); k.metin(6, 9, [21.65]);
  k.dugme(5, 7, 22, 22.8, 'Randevuyu Onayla');
  altBilgi(k);
}

function sayfa(sablon, sira, ad, ciz) {
  const c = createCanvas(sablon.width, sablon.height + UST);
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, c.width, c.height);
  ctx.drawImage(sablon, 0, UST);
  ctx.fillStyle = '#1C1F1E'; ctx.fillRect(0, 0, c.width, 150);

  const k = kalem(ctx);
  ctx.fillStyle = '#F4F1EA';
  k.yazi(`KILAVUZ ${sira}/2 · ${ad}`, 60, 52, 46);
  ctx.font = `400 26px ${FONT}`;
  ctx.fillText('Teslim edilmez. Mavi çizgileri boş 960.gs çıktısına kalemle geçir; soldaki sayılar satırı, üsttekiler kolonu gösterir.', 60, 108);

  ctx.fillStyle = '#B3261E';
  for (let i = 1; i <= 12; i++) k.yazi(String(i), KOLON0 + KOLON * (i - 0.5), 205, 26, 'center');
  for (let r = 0; r < 24; r++) k.yazi(String(r + 1), 34, yy(r + 0.5), 22, 'center');

  ctx.fillStyle = KALEM; ctx.strokeStyle = KALEM; ctx.lineCap = 'round';
  k.yazi(ad, 1722, UST + 127, 30, 'center');
  ['Akıllı Klinik', '12 kolon', 'Çapraz kutu = görsel', 'Düz çizgi = metin', 'Kutu içi yazı = buton', 'K1 K2 K3 Z = kat kodu'].forEach((t, i) => k.yazi(t, 1545, UST + 190 + i * 46.6, 25));
  ciz(k);
  return c;
}

function eskizKilavuzlari(sablon) {
  return {
    anasayfa: sayfa(sablon, 1, 'Ana sayfa', anasayfa),
    kardiyoloji: sayfa(sablon, 2, 'Kardiyoloji', kardiyoloji),
  };
}

module.exports = { eskizKilavuzlari };
