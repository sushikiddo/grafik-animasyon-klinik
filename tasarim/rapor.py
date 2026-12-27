"""Final raporunu (.docx) vize raporunun bicim dosyalarini kullanarak kurar; ek kutuphane istemez, ffmpeg ister.

python3 -I tasarim/rapor.py <sablon.docx> <cikti klasoru> <vesikalik.jpg> <kimlik.json> <hedef.docx> [youtube linki]
kimlik.json: {"no", "ad", "tel"}; kisisel veri oldugu icin repoda tutulmaz.
sketch-eskiz.jpg ya da link yoksa yerine isaretli bir not koyar, EKSIK diye bildirir ve 1 ile cikar.
"""
import json, re, subprocess, sys, tempfile, zipfile
from datetime import datetime, timezone
from pathlib import Path
from xml.sax.saxutils import escape

sablon, cikti, vesika, kimlik, hedef = map(Path, sys.argv[1:6])
link = sys.argv[6] if len(sys.argv) > 6 else None
gecici = Path(tempfile.mkdtemp())
eksik, medya, govde, baglar = [], [], [], []
LACIVERT, TAM, YARIM = '1F3A5F', 9638, 4819  # dxa


def boyut(yol):
    s = subprocess.run(['ffprobe', '-v', 'error', '-show_entries', 'stream=width,height', '-of', 'csv=p=0', yol],
                       capture_output=True, text=True, check=True).stdout.strip().split(',')
    return int(s[0]), int(s[1])


def kirp(ad, y=None, h=None, w=None, x=0, en=1400):
    """cikti/ad dosyasini (istenirse kirparak) en fazla `en` piksel genislige indirir."""
    kaynak = cikti / ad
    W, H = boyut(kaynak)
    w, y = w or W, y or 0
    h = min(h or H, H - y)
    out = gecici / f'{kaynak.stem}_{x}_{y}.jpg'
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', kaynak, '-vf',
                    f'crop={w}:{h}:{x}:{y},scale={min(w, en)}:-2', '-q:v', '3', out], check=True)
    return out


def calis(metin, *, b=False, i=False, u=False, renk=None, sz=22):
    return (f'<w:r><w:rPr><w:rFonts w:ascii="Calibri" w:cs="Calibri" w:eastAsia="Calibri" w:hAnsi="Calibri"/>'
            f'{"<w:b/><w:bCs/>" if b else ""}{"<w:i/><w:iCs/>" if i else ""}'
            f'{f"""<w:color w:val="{renk}"/>""" if renk else ""}<w:sz w:val="{sz}"/><w:szCs w:val="{sz}"/>{"<w:u w:val=\'single\'/>" if u else ""}</w:rPr>'
            f'<w:t xml:space="preserve">{escape(metin)}</w:t></w:r>')


def bag(adres):  # tiklanabilir dis baglanti
    if adres not in baglar:
        baglar.append(adres)
    return f'<w:hyperlink r:id="rIdL{baglar.index(adres) + 1}">{calis(adres, renk="0563C1", u=True)}</w:hyperlink>'


def zengin(metin, **k):  # **kalin** parcalar
    return ''.join(calis(p, b=n % 2 == 1, **k) for n, p in enumerate(metin.split('**')) if p)


def par(ic, pPr=''):
    return f'<w:p><w:pPr>{pPr}</w:pPr>{ic}</w:p>'


def p(metin): govde.append(par(zengin(metin), '<w:spacing w:after="120"/>'))
def h1(metin, yeni=True):
    govde.append(par(calis_baslik(metin), f'<w:pStyle w:val="Heading1"/><w:keepNext/>{"<w:pageBreakBefore/>" if yeni else ""}'))
def h2(metin): govde.append(par(calis(metin, b=True, renk=LACIVERT, sz=24), '<w:pStyle w:val="Heading2"/><w:keepNext/><w:spacing w:before="200" w:after="80"/>'))
def calis_baslik(metin): return f'<w:r><w:t xml:space="preserve">{escape(metin)}</w:t></w:r>'
def madde(metin):
    govde.append(par(zengin(metin), '<w:pStyle w:val="ListParagraph"/><w:numPr><w:ilvl w:val="0"/><w:numId w:val="2"/></w:numPr><w:spacing w:after="60"/>'))


def resim(yol, cm_en, aciklama, cm_boy=None):
    W, H = boyut(yol)
    en = cm_en
    if cm_boy and en * H / W > cm_boy:
        en = cm_boy * W / H
    medya.append(yol)
    n, cx, cy = len(medya), int(en * 360000), int(en * 360000 * H / W)
    a = 'xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main"'
    t = escape(aciklama, {'"': '&quot;'})
    return (f'<w:r><w:drawing><wp:inline distT="0" distB="0" distL="0" distR="0"><wp:extent cx="{cx}" cy="{cy}"/>'
            f'<wp:docPr id="{n}" name="gorsel{n}" descr="{t}"/><wp:cNvGraphicFramePr><a:graphicFrameLocks {a} noChangeAspect="1"/></wp:cNvGraphicFramePr>'
            f'<a:graphic {a}><a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/picture">'
            f'<pic:pic xmlns:pic="http://schemas.openxmlformats.org/drawingml/2006/picture"><pic:nvPicPr><pic:cNvPr id="{n}" name="gorsel{n}" descr="{t}"/><pic:cNvPicPr/></pic:nvPicPr>'
            f'<pic:blipFill><a:blip r:embed="rIdG{n}"/><a:stretch><a:fillRect/></a:stretch></pic:blipFill>'
            f'<pic:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="{cx}" cy="{cy}"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom>'
            f'<a:ln w="6350"><a:solidFill><a:srgbClr val="BBBBBB"/></a:solidFill></a:ln></pic:spPr></pic:pic></a:graphicData></a:graphic></wp:inline></w:drawing></w:r>')


def altyazi(metin): return par(calis(metin, i=True, renk='555555', sz=18), '<w:spacing w:before="60" w:after="160"/><w:jc w:val="center"/>')


def bagla():
    """Onceki paragrafi (baslik/aciklama) arkasindan gelen gorselden ayirma."""
    if govde and govde[-1].startswith('<w:p>') and '<w:keepNext/>' not in govde[-1] and 'ListParagraph' not in govde[-1]:
        govde[-1] = govde[-1].replace('<w:pPr>', '<w:pPr><w:keepNext/>', 1)


def gorsel(yol, aciklama, cm=16.8, boy=None):
    bagla()
    govde.append(par(resim(yol, cm, aciklama, boy), '<w:keepNext/><w:jc w:val="center"/>'))
    govde.append(altyazi(aciklama))


def tablo(satirlar, enler, kenar='none', baslik=False):
    """satirlar: hucre basina hazir paragraf XML'i"""
    k = ''.join(f'<w:{y} w:val="{kenar}" w:color="BBBBBB" w:sz="{4 if kenar == "single" else 0}" w:space="0"/>'
                for y in ('top', 'left', 'bottom', 'right', 'insideH', 'insideV'))
    x = (f'<w:tbl><w:tblPr><w:tblW w:type="dxa" w:w="{sum(enler)}"/><w:tblBorders>{k}</w:tblBorders><w:tblLayout w:type="fixed"/></w:tblPr>'
         f'<w:tblGrid>{"".join(f"""<w:gridCol w:w="{e}"/>""" for e in enler)}</w:tblGrid>')
    for n, s in enumerate(satirlar):
        dolgu = '<w:shd w:val="clear" w:color="auto" w:fill="E9EDF2"/>' if baslik and n == 0 else ''
        x += '<w:tr><w:trPr><w:cantSplit/></w:trPr>' + ''.join(
            f'<w:tc><w:tcPr><w:tcW w:type="dxa" w:w="{e}"/>{dolgu}</w:tcPr>{h}</w:tc>' for e, h in zip(enler, s)) + '</w:tr>'
    govde.append(x + '</w:tbl>' + par('', '<w:spacing w:after="60"/>'))


def yanyana(ciftler, cm=8.1, boy=None):
    bagla()
    en = TAM // len(ciftler)
    tablo([[par(resim(y, cm, a, boy), '<w:jc w:val="center"/>') + altyazi(a) for y, a in ciftler]], [en] * len(ciftler))


def veri(satirlar, enler):
    tablo([[par(calis(h, b=n == 0, sz=20), '<w:spacing w:before="40" w:after="40"/>') for h in s] for n, s in enumerate(satirlar)], enler, 'single', True)


# ---- Kapak
kim = json.loads(kimlik.read_text(encoding='utf-8-sig'))
if not link:
    eksik.append('YouTube linki')
govde += [
    par(calis('GRAFİK ANİMASYON 1', b=True, renk=LACIVERT, sz=52), '<w:spacing w:before="1200"/><w:jc w:val="center"/>'),
    par(calis('Final Proje Raporu', renk='444444', sz=32), '<w:spacing w:after="120"/><w:jc w:val="center"/>'),
    par(calis('Akıllı Klinik · Web ve Mobil Arayüz Tasarımı', renk='666666', sz=24),
        f'<w:pBdr><w:bottom w:val="single" w:color="{LACIVERT}" w:sz="12" w:space="8"/></w:pBdr><w:spacing w:after="800"/><w:jc w:val="center"/>'),
]
bilgi = [('Öğrenci No', kim['no']), ('Adı Soyadı', kim['ad']), ('Cep Tel No', kim['tel']),
         ('YouTube Linki', link or '[VİDEO YÜKLENİNCE EKLENECEK]'), ('Seçilen Konu', 'Akıllı Klinik'),
         ('Hedef Kitle', 'Antalya’da randevulu gelen yetişkin hastalar ve hasta yakınları; özellikle telefondan bakan ve binayı ilk kez ziyaret edenler')]
ic = ''.join(par(calis(a, b=True, renk=LACIVERT), '<w:spacing w:after="20"/>') + par(bag(d) if d == link else calis(d), '<w:spacing w:after="140"/>') for a, d in bilgi)
tablo([[par(resim(vesika, 3.6, 'Vesikalık fotoğraf'), '<w:jc w:val="center"/>'), ic]], [2900, 6738])
govde.append(par(calis('Aralık 2026', renk='666666'), '<w:spacing w:before="600"/><w:jc w:val="center"/>'))

# ---- 1
h1('1. Konu, amaç ve tasarım fikri')
p('Akıllı Klinik, 9 bölümü ve 4 katı olan tek binalık, hayali bir ayaktan sağlık kliniğidir. Projede bu klinik için üç web sayfası ve üç mobil ekran tasarlandı.')
p('**Amaç:** Hasta kliniğe gelmeden önce randevusunu, hangi kata ve odaya gideceğini, asansörden odaya nasıl yürüyeceğini bilsin; tahlil sonucunu da açık bir belge olarak görebilsin.')
p('**Tasarım fikri:** “Kliniğe gelmeden yolunuzu bilin.” Görsel dil iki kaynaktan geliyor: binalardaki yönlendirme tabelaları ve klinik belgeleri (randevu fişi, tahlil kâğıdı). Giriş alanı ve sayfa başlıkları pembe, içerik zemini kâğıt rengi, yazılar ve düğmeler koyu çam yeşili. Kat renkleri süs olarak değil, yalnızca kat kodu olarak kullanıldı: Z gri, K1 yeşil, K2 mavi, K3 hardal. Kırmızı yalnız acil durum notunda var.')
p('Hekim adları, saatler, telefon ve adres örnek veridir. Tasarımda gerçek olmayan başarı istatistiği, ödül ya da hasta yorumu kullanılmadı.')

# ---- 2
h1('2. Araştırma', yeni=False)
p('Üç hastane grubunun web sitesinin ilk ekranı (1440×900, 22.12.2026) incelendi. Anket ya da hasta görüşmesi yapılmadı; bulgular yalnızca bu ekran incelemesine dayanır.')
madde('**Acıbadem:** Randevu ve tetkik sonucu ilk ekranda. Altı kısayol ve iki düğme aynı ağırlıkta olduğu için öncelik belirsiz.')
madde('**Memorial:** Arama kutusu belirgin. Kartların renk ve görsel dili birbirinden farklı, sabit düğmeler içeriğin üstüne biniyor.')
madde('**Medical Park:** Telefon, arama ve randevu üst barda bir arada. İlk ekranı ödül duyurusu ve asistan penceresi kaplıyor.')
p('**Ortak boşluk:** Üç sitenin de ilk ekranında hastaya bina içinde nereye gideceğini anlatan bir bilgi yok. Tasarım bu boşluğun üzerine kuruldu.')
gorsel(kirp('arastirma.jpg', 515, 1450), 'arastirma.jpg · Üç örnek sitenin incelemesi', boy=9)
h2('Moodboard')
p('Renk oranları, tipografi, kâğıt ve çizgi dokusu, 3D bina kesiti, yönlendirme tabelası ve randevu fişi aynı panoda toplandı. Kaçınılacaklar da yazıldı: slogan ağırlıklı açılış, gradyan, stok hastane fotoğrafı, uydurma istatistik.')
gorsel(kirp('moodboard.jpg'), 'moodboard.jpg · Renk, tipografi, doku ve his kelimeleri')

# ---- 3
h1('3. Wireframe', yeni=False)
h2('Site haritası')
p('Bilgi mimarisi, Canbazoğlu’nun (2013) aktardığı kullanıcı, içerik ve bağlam üçlüsüyle kuruldu. Bölümler alfabetik değil, bulundukları kata göre gruplandı. Koyu kutular tasarlanan sayfaları, kesik çizgili kutular bu teslimde çizilmeyen sayfaları gösterir.')
gorsel(kirp('site_haritasi.jpg'), 'site_haritasi.jpg · Bilgi mimarisi ve sayfa hiyerarşisi', cm=13.5)
h2('Eskiz')
if (cikti / 'sketch-eskiz.jpg').exists():
    p('Ana sayfa ve Kardiyoloji iç sayfası, 960.gs’nin 12 sütunlu çizim şablonunun çıktısı üzerine elle çizildi.')
    gorsel(kirp('sketch-eskiz.jpg'), 'sketch-eskiz.jpg · 960.gs çizim şablonu üzerinde el çizimi', boy=9.5)
else:
    eksik.append('sketch-eskiz.jpg')
    p('**[EL ÇİZİMİ ESKİZ BURAYA GELECEK]**')
h2('Wireframe')
p('Renge geçmeden önce altı ekranın yapısı yalnızca gri tonlarla kuruldu. Görsellerin yerine çapraz çizgili kutular, gövde metninin yerine çizgiler kondu. On numaralı not, her yerleşim kararının gerekçesini wireframe’in üzerinde gösterir.')
gorsel(kirp('wireframe.jpg'), 'wireframe.jpg · Üç web sayfası, üç mobil ekran ve gerekçe notları', cm=13.5)

# ---- 4
h1('4. Stil rehberi')
p('Web ve mobilin ortak kuralları tek belgede toplandı. Logo, düğme, form elemanı ve kapı tabelası gibi tekrar eden parçalar Smart Object olarak hazırlandı.')
madde('**Renk:** Karşılama pembesi #F4BFC6, kâğıt #FBF3EF, belge #FFFAF7, mürekkep #12372A; kat kodları #8C8A84, #2F6B4F, #2C5D8A, #B8862A.')
madde('**Tipografi:** Başlık ve tabela rakamları Bahnschrift, gövde Segoe UI, oda, saat ve tablo verisi Consolas.')
madde('**Izgara:** Web 1440 px, 12 kolon, 80 px kenar, 24 px oluk. Mobil 390 px, 4 kolon, 20 px kenar, 16 px oluk.')
madde('**Düğme ve form:** Düğmeler normal, hover ve pasif; form elemanları normal, odak ve seçili durumlarıyla hazırlandı. Ana düğme ve form alanı yüksekliği 48 px.')
yanyana([(kirp('stil_rehberi.jpg', 0, 2340, en=1100), 'Logo, renk paleti ve tipografi'), (kirp('stil_rehberi.jpg', 2350, 2540, en=1100), 'Düğmeler, formlar, ikonlar ve kat tabelaları')])

# ---- 5
h1('5. Web arayüzü')
p('web.psd içinde üç sayfa ayrı artboard olarak duruyor. Her biri 1440 px genişliğinde, 72 ppi, RGB ve 12 kolonlu kılavuz çizgili.')
h2('Ana sayfa')
gorsel(kirp('web-anasayfa.jpg', 0, 730), 'Giriş: Slogan yerine binanın kat kesiti. Hangi bölümün hangi katta olduğu ilk ekranda okunuyor.')
yanyana([(kirp('web-anasayfa.jpg', 760, 760), 'Bugün açık bölümler: 9 bölümün oda, hekim ve ilk boş saati tek tabloda; kata göre süzülüyor.'),
         (kirp('web-anasayfa.jpg', 1560, 800), 'Binada yol bulma: Asansörden Oda 204’e 35 metrelik rota, dört adımlık tarifle birlikte.')])
yanyana([(kirp('web-anasayfa.jpg', 2390, 700), 'Tahlil sonucu: Sonuç belgesinin örneği. Aralık dışı değerler renkle değil etiketle işaretli.'),
         (kirp('web-anasayfa.jpg', 3130, 900), 'Hekimlerimiz: Portre yerine kapı tabelası, çalışma günleri ve oda numarası.')])
yanyana([(kirp('web-anasayfa.jpg', 4110, 800), 'Mobil uygulama: Uygulamanın verdiği dört bilgi ve ana ekran görünümü.'),
         (kirp('web-anasayfa.jpg', 4960, 916), 'Ulaşım ve iletişim: Adres, saatler, şematik kroki ve “acil servis yoktur” uyarısı.')])
h2('İç sayfa 1: Kardiyoloji')
p('Başlık konumu söyler: Kardiyoloji · K2 · Oda 204. Ne zaman gelineceği, yapılan işlemler ve süreleri, hekimin haftalık saatleri, muayeneye hazırlık, kat içi yol tarifi ve randevu formu sırayla gelir. Hasta okuduğu sayfadan ayrılmadan randevu alabilir.')
yanyana([(kirp('web-icsayfa1.jpg', 0, 2044, en=1100), 'Bölüm bilgisi, işlemler ve hekim saatleri'), (kirp('web-icsayfa1.jpg', 2044, 2044, en=1100), 'Hazırlık, yol tarifi ve randevu formu')])
h2('İç sayfa 2: İletişim')
p('Çalışma saatleri, ulaşım krokisi, kat yönlendirme özeti, yazışma formu ve sık sorulan sorular tek sayfada. Kroki şematiktir, ölçekli harita değildir.')
gorsel(kirp('web-icsayfa2.jpg', en=1200), 'web-icsayfa2.jpg · İletişim ve ulaşım', boy=17)
h2('Layer Comps')
p('Ana sayfanın dört durumu Layer Comps ile kaydedildi: 01_varsayilan, 02_menu_acik, 03_buton_hover ve 04_kat_2_secili.')
gorsel(kirp('web-comp-02_menu_acik.jpg', 0, 560), '02_menu_acik · Bölümler menüsü katlara göre açılıyor', cm=13.5)
yanyana([(kirp('web-comp-03_buton_hover.jpg', 120, 380, 720), '03_buton_hover · Birincil düğmenin üzerine gelindiğinde'),
         (kirp('web-comp-04_kat_2_secili.jpg', 760, 740), '04_kat_2_secili · Tablo 2. kata süzülüyor, kat planı açılıyor')])
h2('Katman yapısı')
p('Her artboard’da bölümler numaralı ve renk etiketli gruplarda: 01_ust_bar, 02_giris, 03_bugun, 04_yol_bulma… web.psd içinde 3 artboard, 197 grup ve 1095 katman var; katmanların 87’si Smart Object. Bütün katmanlar adlandırıldı.')
gorsel(kirp('web-katman_yapisi.jpg', en=1700), 'web.psd · Artboard’lar, 12 kolon kılavuzu, Layer Comps ve Layers panelleri (Photoshop)', cm=13)

# ---- 6
h1('6. Mobil arayüz')
p('mobil.psd üç artboard içerir. Her ekran 390×844 px, 72 ppi, RGB. Dokunma alanları en az 44 px.')
yanyana([(kirp('mobil-ekran1.jpg'), 'Ana ekran: Sıradaki randevu, kat rengi, oda ve mini kat planı kaydırmadan görünüyor.'),
         (kirp('mobil-ekran2.jpg'), 'Açık menü: Sayfa bağlantıları, katlara göre bölümler, telefon ve Randevu Al.'),
         (kirp('mobil-ekran3.jpg'), 'Randevu detayı: Asansörden odaya rota, hazırlık listesi ve iki eylem.')], cm=4.7)
h2('Ekran akışı')
p('Akış şeması hangi dokunuşun hangi ekrana götürdüğünü gösterir. Kesik çizgili kutular sonraki aşamada tasarlanacak ekranlardır.')
gorsel(kirp('mobil-akis.jpg'), 'mobil-akis.jpg · Üç ekran arasındaki geçişler', cm=13)
h2('Katman yapısı')
gorsel(kirp('mobil-katman_yapisi.jpg', en=1700), 'mobil.psd · Üç artboard, 4 kolon kılavuzu ve adlandırılmış gruplar (Photoshop)', cm=13.5)

# ---- 7
h1('7. Sunum', yeni=False)
p('Mockup sahneleri hazır şablon kullanılmadan Blender’da modellendi. mockup.psd içinde ekran görüntüleri Smart Object’tir; içerik değiştirildiğinde sahnedeki ekran da güncellenir.')
yanyana([(kirp('mockup-web.jpg'), 'mockup-web.jpg · Ana sayfa dizüstü bilgisayarda'),
         (kirp('mockup-mobil.jpg'), 'mockup-mobil.jpg · Ana ekran telefonda')])
govde.append(par(zengin('**Anlatım videosu:** ') + (bag(link) if link else calis('[VİDEO YÜKLENİNCE EKLENECEK]')), '<w:spacing w:after="120"/>'))

# ---- 8
h1('8. Kaynaklar ve araçlar')
h2('Görseller')
veri([['Görsel', 'Kaynak'],
      ['Bina kesiti, kat planı, mockup sahneleri', 'Bu proje için Blender 5.3’te modellendi ve render alındı. Hazır model ya da şablon kullanılmadı.'],
      ['Örnek site ekran görüntüleri', 'acibadem.com.tr, memorial.com.tr, medicalpark.com.tr; 22.12.2026. Yalnızca inceleme amacıyla kullanıldı.'],
      ['İkonlar, logo, kroki, kapı tabelası', 'Bu proje için kodla çizildi.'],
      ['Eskiz şablonu', '960.gs, 12 sütunlu çizim şablonu'],
      ['Stok fotoğraf', 'Kullanılmadı.']], [3400, 6238])
h2('Fontlar')
p('Bahnschrift, Segoe UI ve Consolas. Üçü de Windows ile gelen sistem fontlarıdır.')
h2('Yazılımlar')
p('Adobe Photoshop 2027 (PSD dosyaları, Smart Object’ler, Layer Comps ve ekran JPG’leri; katmanlar ExtendScript betikleriyle kuruldu), Blender 5.3 (3D), Node.js (yerleşim planı ve süreç görselleri), FFmpeg (video işleme).')
h2('Yazılı kaynak')
p('Canbazoğlu, E. (2013). The role of iPad in dentistry patient education and consultations. Bahçeşehir Üniversitesi, YÖK Tez No: 365626. Analiz, bilgi mimarisi, eskiz, wireframe ve mockup sırası bu tezdeki süreçten uyarlandı.')

# ---- Paket
with zipfile.ZipFile(sablon) as z:
    belge = z.read('word/document.xml').decode()
    iliski = z.read('word/_rels/document.xml.rels').decode()
    bas = belge[:belge.index('<w:body>') + 8]
    son = belge[belge.rindex('<w:sectPr>'):]
    iliski = re.sub(r'<Relationship [^>]*relationships/(image|hyperlink)"[^>]*/>', '', iliski)
    iliski = iliski.replace('</Relationships>', ''.join(
        f'<Relationship Id="rIdG{n}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/image" Target="media/g{n}.jpg"/>'
        for n in range(1, len(medya) + 1)) + ''.join(
        f'<Relationship Id="rIdL{n}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/hyperlink" Target="{escape(a)}" TargetMode="External"/>'
        for n, a in enumerate(baglar, 1)) + '</Relationships>')
    with zipfile.ZipFile(hedef, 'w', zipfile.ZIP_DEFLATED) as o:
        for ad in z.namelist():
            if ad.endswith('/') or ad.startswith('word/media/') or ad in ('word/document.xml', 'word/_rels/document.xml.rels'):
                continue
            veri_ = z.read(ad)
            if ad == 'docProps/core.xml':
                simdi = datetime.now(timezone.utc).strftime('%Y-%m-%dT%H:%M:%SZ').encode()
                veri_ = re.sub(rb'>\d{4}-\d\d-\d\dT[^<]*<', b'>' + simdi + b'<', veri_.replace('Vize'.encode(), b'Final'))
            o.writestr(ad, veri_)
        o.writestr('word/document.xml', bas + ''.join(govde) + son)
        o.writestr('word/_rels/document.xml.rels', iliski)
        for n, y in enumerate(medya, 1):
            o.write(y, f'word/media/g{n}.jpg')
print(f'{hedef.name}: {len(medya)} gorsel, {hedef.stat().st_size / 1048576:.1f} MB')
if eksik:
    print('EKSIK: ' + ', '.join(eksik))
    sys.exit(1)
