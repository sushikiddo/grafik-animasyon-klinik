"""Gercek Photoshop'ta PSD'leri gezerek ekran kaydi alir (Windows, 1920x1080 ana ekran, etkilesimli oturum).

Cikti klasorunde imlec.png durur (videoya islenen fare imleci).

py -3 kayit.py <psd klasoru> <sureler.json> <cikti klasoru> [sahne ...]
Fareyi gercekten oynatir: kayit surerken bilgisayar kullanilmaz. Fare sol ust koseye itilirse kayit durur.
Photoshop acik ve ekrani kaplamis olmali; Renk ve Ozellikler panelleri kapali, Katman Kompozisyonlari paneli dock'ta.
"""
import base64, ctypes, ctypes.wintypes, json, math, subprocess, sys, threading, time
from pathlib import Path

PSD, SURELER, CIKTI = Path(sys.argv[1]), json.loads(Path(sys.argv[2]).read_text()), Path(sys.argv[3])
U = ctypes.windll.user32; U.SetProcessDPIAware()
YAVAS = 2      # sahne bu kat yavas oynanip hizlandirilir: Photoshop'un cizim hizi videoda iki katina cikar
SOL, UST, SAG, ALT = 40, 88, 1516, 1022           # Photoshop tuval alani (ekran pikseli)
MX, MY = (SOL + SAG) / 2, (UST + ALT) / 2

# Photoshop iki betik arasinda islevleri tutmaz; ortak bolum her komutla birlikte gider
ORTAK = '''var K=stringIDToTypeID,NO=DialogModes.NO;app.displayDialogs=NO;app.preferences.rulerUnits=Units.PIXELS;
function yaz(a,s,f){var d=new ActionDescriptor(),n=new ActionDescriptor(),r=new ActionReference();r.putProperty(K("property"),K(a));r.putEnumerated(K("document"),K("ordinal"),K("targetEnum"));d.putReference(K("null"),r);f(n);d.putObject(K("to"),K(s),n);executeAction(K("set"),d,NO)}
function M(x,y,z){if(z)yaz("zoom","document",function(n){n.putUnitDouble(K("zoom"),K("percentUnit"),z)});else z=1;yaz("center","center",function(n){n.putUnitDouble(K("horizontal"),K("distanceUnit"),x*z);n.putUnitDouble(K("vertical"),K("distanceUnit"),y*z)})}
function birak(){var d=new ActionDescriptor(),r=new ActionReference();r.putEnumerated(K("layer"),K("ordinal"),K("targetEnum"));d.putReference(K("null"),r);executeAction(K("selectNoLayers"),d,NO)}
function kilavuz(ac){var d=new ActionDescriptor(),r=new ActionReference();r.putProperty(K("property"),K("guidesVisibility"));r.putEnumerated(K("document"),K("ordinal"),K("targetEnum"));d.putReference(K("null"),r);d.putBoolean(K("to"),ac);executeAction(K("set"),d,NO)}
function sec(yol){var p=yol.split("/"),l=app.activeDocument;for(var i=0;i<p.length;i++)l=l.layers.getByName(p[i]);app.activeDocument.activeLayer=l}
'''


class Ps:
    """Photoshop'a COM ile tek satirlik betik gonderir; PowerShell surekli acik kalir."""
    def __init__(s):
        s.p = subprocess.Popen(['powershell', '-NoProfile', '-Command', '''$p=New-Object -ComObject Photoshop.Application
            while($null -ne ($l=[Console]::In.ReadLine())){try{$r=$p.DoJavaScript([Text.Encoding]::UTF8.GetString([Convert]::FromBase64String($l)));[Console]::Out.WriteLine("+"+("$r" -replace "\\s+"," "))}catch{[Console]::Out.WriteLine("-"+($_ -replace "\\s+"," "))}}'''],
            stdin=subprocess.PIPE, stdout=subprocess.PIPE, text=True, encoding='ascii', errors='replace', bufsize=1, creationflags=0x08000000)
        s('app.currentTool="moveTool"')

    def __call__(s, js):
        s.p.stdin.write(base64.b64encode((ORTAK + js).encode()).decode() + '\n'); r = s.p.stdout.readline().rstrip()
        if not r.startswith('+'): raise RuntimeError(f'Photoshop: {r}  <- {js[:120]}')
        return r[1:]


def fare_yeri():
    p = ctypes.wintypes.POINT(); U.GetCursorPos(ctypes.byref(p)); return p.x, p.y


class Sahne:
    def __init__(s, ps, psd, kilavuz=False, isit=()):
        s.ps = ps; s.iz = []
        if ps('app.documents.length?app.activeDocument.name:""') != f'{psd}.psd':
            ps('while(app.documents.length)app.activeDocument.close(SaveOptions.DONOTSAVECHANGES);app.open(File("%s"));' % (PSD / f'{psd}.psd').as_posix())
            time.sleep(1)
            s.prova()
        s.w, s.h = map(float, ps('app.activeDocument.width.value+" "+app.activeDocument.height.value').split())
        ps('birak()'); s.kilavuz(kilavuz)
        s.x, s.y = s.w / 2, s.h / 2; s.z = min((SAG - SOL - 60) / s.w, (ALT - UST - 60) / s.h)
        # Photoshop her yakinlik duzeyini ilk kez cizerken bekletir: sahnenin gezecegi yerler kayittan once bir kez cizdirilir
        for x, y, z in isit:
            for k in (.2, .26, .34, .5, .67, z):
                if s.z < k <= z: ps('M(%.2f,%.2f,%.5f);app.refresh()' % (x, y, k))
        s.gor(); ps('app.refresh()'); s.konum(700, 960)

    def prova(s):
        """Gorunum > Prova Ayari > Monitor RGB: dosyadaki renkler ekrana aynen gelir"""
        for x, y in ((377, 12), (420, 34), (592, 225)): s.tik(x, y, .2)

    def gor(s): s.ps('M(%.2f,%.2f,%.5f)' % (s.x, s.y, s.z))

    def basla(s, ad):
        s.ad, s.sure = ad, SURELER[ad]; s.dosya = CIKTI / f'_{ad}.mp4'; time.sleep(1)
        # ddagrab siyah-beyaz imlecleri beyaz kutu cizer; fare yeri kaydedilip imlec sonradan islenir
        s.ff = subprocess.Popen(['ffmpeg', '-hide_banner', '-y', '-filter_complex', 'ddagrab=output_idx=0:framerate=60:draw_mouse=0,hwdownload,format=bgra',
                                 '-c:v', 'h264_nvenc', '-preset', 'p4', '-qp', '12', '-pix_fmt', 'yuv420p', '-progress', 'pipe:1', '-stats_period', '0.1', str(s.dosya)],
                                stdin=subprocess.PIPE, stdout=subprocess.PIPE, stderr=subprocess.DEVNULL, text=True, creationflags=0x08000000); Sahne.acik = s.ff
        # kaydin baslangic ani: ilk ilerleme satirindaki sure geri sayilir
        for l in s.ff.stdout:
            if l.startswith('out_time_us=') and l[12:].strip().isdigit() and int(l[12:]) > 300000:
                s.bas = time.time() - int(l[12:]) / 1e6; break
        threading.Thread(target=lambda: [None for _ in s.ff.stdout], daemon=True).start()
        s.t0 = time.time(); s.iz = [(s.t0, *fare_yeri())]

    def bek(s, sn):
        """sn: videodaki sure"""
        son = time.time() + sn * YAVAS
        while (k := son - time.time()) > 0:
            if fare_yeri() == (0, 0): s.ff.communicate('q'); raise SystemExit('Fare sol ust koseye itildi, kayit durduruldu.')
            time.sleep(min(k, 0.05))

    def an(s, oran):
        fark = (s.t0 + s.sure * oran * YAVAS - time.time()) / YAVAS
        if fark < -0.4: print(f'  {s.ad} %{oran * 100:.0f}: {-fark:.1f} sn geride', flush=True)
        s.bek(max(0, fark))

    def sn(s, saniye): s.an(saniye / s.sure)      # sahnenin bu saniyesine kadar bekler (sesteki duraklamalardan olculdu)

    def bitir(s):
        s.an(1); s.bek(0.3); s.ff.communicate('q')
        # imlec yerleri videonun 60 karesine dagitilir
        komut, i = [], 0
        for n in range(int(s.sure * 60) + 1):
            while i + 1 < len(s.iz) and (s.iz[i + 1][0] - s.t0) / YAVAS <= n / 60: i += 1
            if n == 0 or s.iz[i][1:] != son: son = s.iz[i][1:]; komut.append(f'{n / 60:.4f} overlay x {son[0]}, overlay y {son[1]};')
        (CIKTI / 'imlec.txt').write_text('\n'.join(komut))
        subprocess.run(['ffmpeg', '-v', 'error', '-y', '-ss', f'{s.t0 - s.bas:.3f}', '-i', s.dosya.name, '-i', 'imlec.png', '-filter_complex',
                        f'[0:v]setpts=(PTS-STARTPTS)/{YAVAS},fps=60,sendcmd=f=imlec.txt[v];[v][1:v]overlay=x={s.iz[0][1]}:y={s.iz[0][2]}:eval=frame,crop=1920:1040:0:0,pad=1920:1080:0:20:0x323232,format=yuv420p',
                        '-t', f'{s.sure:.3f}', '-an', '-c:v', 'libx264', '-preset', 'fast', '-crf', '16', f'{s.ad}.mp4'], check=True, cwd=CIKTI, creationflags=0x08000000)
        s.dosya.unlink(); print(f'{s.ad}: {s.sure:.1f} sn', flush=True)

    # --- fare
    def konum(s, x, y, goster=True):
        U.SetCursorPos(round(x), round(y)); s.iz.append((time.time(), round(x), round(y)) if goster else (time.time(), -99, -99))

    def git(s, x, y, sn=0.7):
        x0, y0 = fare_yeri(); t = time.time()
        while (u := (time.time() - t) / (sn * YAVAS)) < 1:
            e = u * u * (3 - 2 * u); s.konum(x0 + (x - x0) * e, y0 + (y - y0) * e); time.sleep(0.008)
        s.konum(x, y)

    def tik(s, x, y, sn=0.7):
        s.git(x, y, sn); time.sleep(.2); U.mouse_event(2, 0, 0, 0, 0); time.sleep(0.08); U.mouse_event(4, 0, 0, 0, 0); time.sleep(.5)

    def isaret(s, dx, dy, sn=0.8): s.git(MX + (dx - s.x) * s.z, MY + (dy - s.y) * s.z, sn)

    # --- gorunum
    def yakin(s, dx, dy, z, sn=1.6):
        """Belgedeki (dx,dy) noktasini tuvalin ortasina, z olcegine getirir. Olcek degismiyorsa sayfa boslukla suruklenir."""
        if abs(z / s.z - 1) < 0.01: return s.surukle((dx - s.x) * s.z, (dy - s.y) * s.z, sn)
        x0, y0, z0, u, t = s.x, s.y, s.z, 0, time.time()
        while True:
            u, t = min(1, u + min(.04, (time.time() - t) / (sn * YAVAS))), time.time(); e = u * u * (3 - 2 * u); s.z = z0 * (z / z0) ** e
            k = (1 / z0 - 1 / s.z) / (1 / z0 - 1 / z)   # hedef nokta ekranda duz ilerler
            s.x, s.y = x0 + (dx - x0) * k, y0 + (dy - y0) * k; s.gor()
            if u >= 1: break

    def surukle(s, px, py, sn):
        """Sayfayi bosluk tusu + fareyle ekranda (px,py) piksel kaydirir; uzun yol esit parcalara bolunur."""
        n = max(1, math.ceil(max(abs(px) / 1300, abs(py) / 860))); a, b = px / n, py / n
        geri = fare_yeri()
        for _ in range(n):
            s.konum(MX + a / 2, MY + b / 2, False); time.sleep(.05); U.keybd_event(0x20, 0x39, 0, 0); time.sleep(.06); U.mouse_event(2, 0, 0, 0, 0); t = time.time()
            while (u := (time.time() - t) / (sn * YAVAS / n)) < 1:
                e = u * u * (3 - 2 * u); s.konum(MX + a / 2 - a * e, MY + b / 2 - b * e, False); time.sleep(.006)
            s.konum(MX - a / 2, MY - b / 2, False); time.sleep(.06); U.mouse_event(4, 0, 0, 0, 0); time.sleep(.04); U.keybd_event(0x20, 0x39, 2, 0); time.sleep(.04)
        s.x += px / s.z; s.y += py / s.z; s.konum(*geri)

    def panel(s, ac):
        """Katman Kompozisyonlari paneli acik mi panelin gri tonundan (77,77,77) okunur; degilse dock simgesine tiklanir."""
        dc = U.GetDC(0); renk = [ctypes.windll.gdi32.GetPixel(dc, *n) for n in ((1450, 290), (1380, 290))]; U.ReleaseDC(0, dc)
        if all(abs((r >> k & 255) - 77) < 5 for r in renk for k in (0, 8, 16)) != ac: s.tik(1552, 162, .3)

    def comp(s, i):
        """Satir panelde tiklanip secilir, kompozisyon betikle uygulanir (paneldeki uygula simgesi 1292 katmanda 40 sn donduruyor)."""
        s.panel(True); s.tik(1340, COMP[i], .35); s.ps('app.activeDocument.layerComps[%d].apply()' % i)

    def katman(s, yol): s.ps('sec("%s")' % yol)
    def kilavuz(s, ac): s.ps('kilavuz(%s)' % str(ac).lower())


def giris(p):
    yer = [(1200, 800, .6), (980, 610, .95), (3700, 800, .6), (3060, 560, .95)]
    s = Sahne(p, 'mockup', isit=yer); s.basla('giris')
    for o, y in zip((3, 9.3, 14, 21.6), yer): s.sn(o); s.yakin(*y, 2.4)
    s.sn(31.3); s.yakin(2450, 800, 0.29, 2.4); s.bitir()

def moodboard(p):
    s = Sahne(p, 'moodboard', isit=[(1500, 860, 1.6), (420, 300, 1.5), (950, 390, 1.35), (950, 930, 1.6)]); s.basla('moodboard')
    s.an(.12); s.yakin(1500, 860, 1.6, 1.8); s.an(.46); s.yakin(420, 300, 1.5, 2); s.an(.55); s.yakin(420, 690, 1.5)
    s.an(.63); s.yakin(950, 390, 1.35, 1.6); s.an(.78); s.yakin(950, 930, 1.6, 1.4); s.an(.94); s.yakin(960, 600, 0.75, 1); s.bitir()

def wireframe(p):
    s = Sahne(p, 'wireframe', isit=[(800, 560, .85), (800, 1600, .85), (3000, 1000, .3), (5300, 440, .8)]); s.basla('wireframe')
    s.an(.12); s.isaret(700, 500); s.isaret(2200, 500, .9); s.isaret(3700, 500, .9); s.isaret(5200, 300, .9)
    s.an(.38); s.yakin(800, 560, 0.85, 2); s.an(.60); s.yakin(800, 1600, 0.85, 2.6); s.an(.78); s.yakin(3000, 1000, .3, 1.3); s.yakin(5300, 440, 0.8, 1.6); s.bitir()

def stil(p):
    s = Sahne(p, 'stil_rehberi', isit=[(720, y, .98) for y in (420, 1130, 1960, 2640, 3180, 3750, 4280)]); s.basla('stil')
    s.bek(1); s.yakin(720, 420, 0.98, 1.8); s.sn(4); s.yakin(720, 1130, 0.98)
    for o, x in ((8.4, 230), (9.7, 550), (11, 900), (12.4, 1200)): s.sn(o); s.isaret(x, 1310, .8)      # kat renkleri soylendikce
    for o, y in ((14.4, 1960), (16.1, 2640), (17.2, 3180), (18.2, 3750), (19.2, 4280)): s.sn(o); s.yakin(720, y, 0.98, .85)
    s.bitir()

def web(p):
    s = Sahne(p, 'web', isit=[(720, y, .95) for y in (450, 1140, 1950, 2750, 3560, 5250)]); s.basla('web')
    s.sn(2.5); s.isaret(700, 400); s.isaret(2250, 400, .8); s.isaret(3800, 400, .8)
    s.sn(7.4); s.yakin(720, 450, 0.95, 2.2); s.sn(14.8); s.kilavuz(True)       # 'Mavi cizgiler...'
    s.sn(18.2); s.git(1667, 320, .8); s.git(1667, 640, 2.2)                     # numarali gruplar
    s.sn(22.4); s.katman('web_ana_sayfa/02_giris/' + GIRIS_ILK); s.git(1700, 330, .6); s.git(1700, 900, 3)   # giris grubu acilir
    s.sn(28.6); s.ps('birak()'); s.kilavuz(False); s.isaret(900, 350, 1); s.sn(30.4)
    for y in (1140, 1950, 2750, 3560, 5250): s.yakin(720, y, 0.95, .9); s.bek(.2)
    s.bitir()

def comps(p):
    s = Sahne(p, 'web'); s.yakin(720, 450, 0.95, .5)
    s.ps('var c=app.activeDocument.layerComps;for(var i=1;i<5;i++){c[i%4].apply();app.refresh()}'); s.panel(True); s.basla('comps')     # ilk gecis yavas
    s.git(1330, 180); s.an(.15); s.comp(0); s.an(.25); s.comp(1); s.isaret(700, 200, .8)
    s.an(.42); s.comp(2); s.isaret(170, 520, .8)
    s.an(.58); s.comp(3); s.yakin(720, 1120, 0.95, 1.2); s.isaret(500, 1280, .9); s.bitir()
    s.comp(0); s.yakin(720, 450, .95, .3); s.panel(False)

def icsayfa(p):
    s = Sahne(p, 'web', isit=[(2260, y, .95) for y in (450, 1050, 1750, 2100, 2700, 3500)] + [(3800, 700, .95), (3800, 1500, .95)]); s.yakin(2260, 1500, 0.3, .5); s.basla('icsayfa')
    s.yakin(2260, 450, 0.95, 2); s.sn(4); s.isaret(1700, 230, .7)
    for o, y in ((6.4, 1050), (7.9, 1750), (9.7, 2700), (11, 3500)): s.sn(o); s.yakin(2260, y, .95, .9)
    s.sn(13.1); s.yakin(3800, 700, .95, 1.4); s.an(.86); s.yakin(3800, 1500, .95); s.bitir()

def mobil(p):
    s = Sahne(p, 'mobil', True); s.basla('mobil')
    s.an(.20); s.kilavuz(False); s.an(.22); s.yakin(260, 300, 1.8, 1.8); s.an(.33); s.isaret(70, 215, .6); s.isaret(120, 330, .8)
    s.an(.47); s.yakin(685, 420, 1.6, 1.5); s.an(.62); s.yakin(1110, 400, 1.7, 1.5); s.an(.82); s.yakin(685, 422, 1.05, 1.4); s.bitir()

def mockup(p):
    ekran, ac = 'mockup_web/cihaz_dizustu/ekran_web_anasayfa', 'executeAction(K("placedLayerEditContents"),new ActionDescriptor(),NO);'
    s = Sahne(p, 'mockup', isit=[(1200, 800, .58)]); s.katman(ekran); s.ps(ac); time.sleep(2); s.prova()    # icerik onceden acilir ki rengi dogru gorunsun
    # ayni sayfanin menusu acik hali gizli katman olarak konur; kayitta gorunur yapilip kaydedilir (diskteki PSD'ye yazilmaz)
    s.ps("""var so=app.activeDocument,w=so.width.value,h=so.height.value,j=app.open(File("%s"));j.crop([0,0,j.width.value,Math.round(j.width.value*h/w)]);
        j.resizeImage(UnitValue(w,"px"),UnitValue(h,"px"));j.layers[0].duplicate(so,ElementPlacement.PLACEATBEGINNING);j.close(SaveOptions.DONOTSAVECHANGES);
        app.activeDocument=so;so.layers[0].name="menu_acik";so.layers[0].visible=false;app.activeDocument=app.documents.getByName("mockup.psd");birak()""" % (PSD / 'web-comp-02_menu_acik.jpg').as_posix())
    s.gor(); s.konum(700, 960); s.basla('mockup')
    s.sn(1.2); s.yakin(1200, 800, 0.58, 1.8); s.sn(5.2); s.katman(ekran); s.git(1650, 330, .8)
    s.sn(6.8); s.ps(ac); s.sn(8.2); s.ps('app.activeDocument.layers[0].visible=true')
    s.sn(9.3); s.ps('app.activeDocument.save();app.activeDocument=app.documents.getByName("mockup.psd");birak()'); s.bitir()
    s.ps('while(app.documents.length)app.activeDocument.close(SaveOptions.DONOTSAVECHANGES)')     # degisen icerik sonraki sahneye kalmasin

def kapanis(p):
    s = Sahne(p, 'web'); s.basla('kapanis'); s.bek(2); s.yakin(2260, 1400, .34, 5); s.bitir()


def goruntu(p):
    """Teslimdeki katman yapisi goruntuleri: web-katman_yapisi.png ve mobil-katman_yapisi.png"""
    for ad, yer in (('web', (2260, 1370, .325)), ('mobil', None)):
        p('while(app.documents.length)app.activeDocument.close(SaveOptions.DONOTSAVECHANGES)'); s = Sahne(p, ad, True)
        if yer: s.x, s.y, s.z = yer; s.gor()
        s.panel(bool(yer))
        p('app.refresh()'); s.konum(1000, 1060); time.sleep(3)
        subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'gdigrab', '-draw_mouse', '0', '-video_size', '1920x1040', '-offset_x', '0', '-offset_y', '0', '-i', 'desktop',
                        '-frames:v', '1', str(CIKTI / f'{ad}-katman_yapisi.png')], check=True, creationflags=0x08000000)
        if yer: s.panel(False)


GIRIS_ILK = 'ana_baslik'                                   # 02_giris icindeki bir katman (panelde grubu acmak icin)
COMP = [203, 226, 249, 272]   # Katman Kompozisyonlari satirlari

if __name__ == '__main__':

    CIKTI.mkdir(parents=True, exist_ok=True); ps = Ps(); Sahne.acik = None
    try:
        for ad in sys.argv[4:] or SURELER: globals()[ad](ps)
    finally:
        if Sahne.acik and Sahne.acik.poll() is None: Sahne.acik.kill()     # hata olursa kayit acik kalmasin
