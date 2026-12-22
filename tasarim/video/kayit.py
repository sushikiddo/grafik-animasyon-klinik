"""Photopea'da PSD'leri gezerek gercek ekran kaydi alir (basliksiz Chrome, 1920x1080).

python3 kayit.py <sureler.json> <cikti klasoru> <sahne> [sahne...]
sureler.json: {"giris": 30.3, ...} saniye. goster.html sunucusu 127.0.0.1:8791'de acik olmali.
Koordinatlar belge pikselidir; gorunum donusumu acilistaki ekrandan olculur.
"""
import base64, json, math, subprocess, sys, time
from pathlib import Path
from playwright.sync_api import sync_playwright

ANLATIM = {s['id']: s for s in json.loads(Path(__file__).with_name('anlatim.json').read_text())}
SURE = json.loads(Path(sys.argv[1]).read_text())
CIKTI = Path(sys.argv[2]); CIKTI.mkdir(parents=True, exist_ok=True)
G, Y, FPS = 1920, 1080, 30
SOL, UST, SAG = 38, 97, 1608  # tuval alani
ORTU = '''
(() => { const s=document.createElement('style');s.textContent=`
#im{position:fixed;left:0;top:0;width:22px;height:30px;z-index:9;pointer-events:none;transform:translate(960px,700px)}
#et{position:fixed;left:64px;top:980px;z-index:8;pointer-events:none;background:#F4F1EA;color:#1C1F1E;font:600 26px/1 'DIN Alternate','Helvetica Neue',sans-serif;
padding:18px 24px 18px 18px;border-radius:4px;display:flex;gap:16px;align-items:center;opacity:0;transition:opacity .35s}
#et b{background:#1C1F1E;color:#F4F1EA;padding:7px 9px;border-radius:2px;font-size:20px}`;document.head.append(s);
document.body.insertAdjacentHTML('beforeend','<svg id=im viewBox="0 0 22 30"><path d="M2 2v21l5-5 4 9 4-2-4-8h7z" fill="#fff" stroke="#111" stroke-width="1.6"/></svg><div id=et></div>');
window.im=(x,y)=>{document.getElementById('im').style.transform=`translate(${x-2}px,${y-2}px)`};
window.et=(n,t)=>{const e=document.getElementById('et');if(t){e.innerHTML='<b></b><span></span>';e.children[0].textContent=n;e.children[1].textContent=t}e.style.opacity=t?1:0}})()'''


class Sahne:
    def __init__(s, pw, dosya, w):
        s.b = pw.chromium.launch(channel='chrome', headless=True)
        s.pg = s.b.new_page(viewport={'width': int(G * 1.5), 'height': int(Y * 1.5)}, device_scale_factor=1.5)
        # Photopea oturumlarin bir kisminda reklam sutunu acip tuvali daraltiyor; o oturum kayda uygun degil
        for _ in range(8):
            s.pg.goto(f'http://127.0.0.1:8791/goster.html?f={dosya}.psd')
            s.pg.wait_for_function("document.title==='hazir'", timeout=25000)
            s.pg.wait_for_timeout(7000)  # yazi tipi uyarilari kaybolsun, reklam varsa yuklensin
            if s.gri(1900, 40, 2, 2)[0] >= 60: break
        else:
            raise SystemExit(f'{dosya}: 8 denemede de reklam sutunu geldi')
        s.pg.evaluate(ORTU); s.fare = (960, 700); s.etiket = False
        s.olc(w)

    def ekran(s):
        return s.pg.screenshot(type='png', scale='css', clip={'x': 0, 'y': 0, 'width': G, 'height': Y})

    def gri(s, x, y, w, h):
        return subprocess.run(['ffmpeg', '-v', 'error', '-i', '-', '-vf', f'crop={w}:{h}:{x}:{y},format=gray', '-f', 'rawvideo', '-'],
                              input=s.ekran(), capture_output=True, check=True).stdout

    def olc(s, w):
        W, H = SAG - SOL, Y - UST - 4
        d = s.gri(SOL, UST, W, H)
        kol = [sum(d[y * W + x] > 200 for y in range(0, H, 4)) for x in range(W)]
        sat = [sum(d[y * W + x] > 200 for x in range(0, W, 4)) for y in range(H)]
        xs = [x for x, n in enumerate(kol) if n > 12]; ys = [y for y, n in enumerate(sat) if n > 25]
        s.k = (xs[-1] + 1 - xs[0]) / w; s.ox = SOL + xs[0]; s.oy = UST + ys[0]
        print(f'olcek {s.k:.4f} baslangic {s.ox},{s.oy}', flush=True)

    # --- zaman ve kayit
    def basla(s, ad, tiklama=True):
        s.ad, s.kareler = ad, []
        s.cdp = s.pg.context.new_cdp_session(s.pg)
        def al(e):
            s.kareler.append((e['metadata']['timestamp'], e['data']))
            s.cdp.send('Page.screencastFrameAck', {'sessionId': e['sessionId']})
        s.cdp.on('Page.screencastFrame', al)
        s.cdp.send('Page.startScreencast', {'format': 'jpeg', 'quality': 92})
        s.pg.wait_for_timeout(300)
        s.t0, s.sure = time.time(), SURE[ad]
        no = list(ANLATIM).index(ad) + 1
        s.pg.evaluate('([n,t])=>et(n,t)', [f'{no:02d}', ANLATIM[ad]['baslik']]); s.etiket = True

    def bek(s, sn=0.0):
        son = time.time() + sn
        while True:
            if s.etiket and time.time() - s.t0 > 4:
                s.pg.evaluate('()=>et()'); s.etiket = False
            kalan = son - time.time()
            if kalan <= 0: break
            s.pg.wait_for_timeout(min(kalan * 1000, 200))

    def an(s, oran):
        """Sahne suresinin verilen oranina kadar bekle; gecikmisse bildir."""
        fark = s.t0 + s.sure * oran - time.time()
        if fark < -0.6: print(f'  {s.ad} %{oran * 100:.0f}: {-fark:.1f} sn geride', flush=True)
        s.bek(max(0, fark))

    def bitir(s):
        s.an(1); s.cdp.send('Page.stopScreencast'); s.pg.wait_for_timeout(200); s.cdp.detach()
        kl = CIKTI / f'_{s.ad}'; kl.mkdir(exist_ok=True)
        # wall clock ile ayni saat: metadata.timestamp Unix saniyesi
        onceki = [k for k in s.kareler if k[0] <= s.t0][-1:]
        ks = onceki + [k for k in s.kareler if s.t0 < k[0] < s.t0 + s.sure]
        liste = []
        for i, (t, d) in enumerate(ks):
            (kl / f'{i:05d}.jpg').write_bytes(base64.b64decode(d))
            son = ks[i + 1][0] if i + 1 < len(ks) else s.t0 + s.sure
            liste.append(f"file '{i:05d}.jpg'\nduration {max(0.001, son - max(t, s.t0)):.4f}")
        (kl / 'l.txt').write_text('\n'.join(liste) + f"\nfile '{len(ks) - 1:05d}.jpg'\n")
        subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'concat', '-i', kl / 'l.txt', '-vf', f'crop={G}:{Y}:0:0,fps={FPS},format=yuv420p',
                        '-t', f'{s.sure:.3f}', '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '16', CIKTI / f'{s.ad}.mp4'], check=True)
        print(f'{s.ad}: {len(ks)} kare, {s.sure:.1f} sn', flush=True)

    # --- fare
    def git(s, x, y, sn=0.7):
        x0, y0 = s.fare; n = max(2, int(sn * 30)); t = time.time()
        for i in range(1, n + 1):
            u = i / n; e = u * u * (3 - 2 * u); a, b = x0 + (x - x0) * e, y0 + (y - y0) * e
            s.pg.mouse.move(a, b); s.pg.evaluate('([x,y])=>im(x,y)', [a, b])
            g = t + sn * u - time.time()
            if g > 0: s.bek(g)
        s.fare = (x, y)

    def tik(s, x, y, sn=0.7, kez=1): s.git(x, y, sn); s.bek(0.15); s.pg.mouse.click(x, y, click_count=kez, delay=60); s.bek(0.3)
    def isaret(s, dx, dy, sn=0.8): s.git(s.ox + dx * s.k, s.oy + dy * s.k, sn)

    # --- gorunum
    def yakin(s, dx, dy, k, sn=1.6, cx=None, cy=None):
        """Belgedeki (dx,dy) noktasini ekranda (cx,cy)'ye, k olcegine getirir."""
        cx = cx or (SOL + SAG) / 2; cy = cy or (UST + Y) / 2
        ox, oy = cx - dx * k, cy - dy * k
        if abs(math.log(k / s.k)) > 0.01:
            # iki gorunumde de ayni yerde duran nokta: yakinlastirma tek harekette biter
            ax = s.ox + s.k * (s.ox - ox) / (k - s.k); ay = s.oy + s.k * (s.oy - oy) / (k - s.k)
            ax, ay = min(max(ax, SOL + 40), SAG - 60), min(max(ay, UST + 20), Y - 40)
            s.git(ax, ay, 0.4)
            n = max(4, int(sn * 14)); oran = (k / s.k) ** (1 / n); d = (oran - 1 if oran > 1 else 1 / oran - 1) / 0.008
            s.pg.keyboard.down('Control'); t = time.time()
            for i in range(n):
                s.pg.mouse.wheel(0, -d if oran > 1 else d); g = t + sn * (i + 1) / n - time.time()
                if g > 0: s.bek(g)
            s.pg.keyboard.up('Control')
            s.ox, s.oy, s.k = ax - (ax - s.ox) * k / s.k, ay - (ay - s.oy) * k / s.k, k
        s.kay(s.ox - ox, s.oy - oy, 0.6 if math.hypot(s.ox - ox, s.oy - oy) > 4 else 0)

    def kay(s, sx, sy, sn=1.5):
        """Icerigi ekranda (sx,sy) piksel sola/yukari kaydirir."""
        if not sn: return
        if not (SOL < s.fare[0] < SAG and UST < s.fare[1] < Y): s.git(820, 600, 0.4)
        n = max(4, int(sn * 20)); t = time.time(); on = 0
        for i in range(1, n + 1):
            u = i / n; e = u * u * (3 - 2 * u)
            s.pg.mouse.wheel(sx * 1.5 * (e - on), sy * 1.5 * (e - on)); on = e
            g = t + sn * u - time.time()
            if g > 0: s.bek(g)
        s.ox -= sx; s.oy -= sy

    def kapat(s): s.b.close()


def giris(p):
    s = Sahne(p, 'mockup', 4900); s.basla('giris')
    s.bek(3); s.yakin(1200, 800, 0.62, 2.4); s.an(.42); s.yakin(3700, 800, 0.62, 2.4); s.an(.80); s.yakin(2450, 800, 0.31, 2)
    s.bitir(); s.kapat()

def moodboard(p):
    s = Sahne(p, 'moodboard', 1920); s.basla('moodboard')
    s.an(.12); s.yakin(1614, 860, 1.7, 1.8); s.an(.46); s.yakin(300, 300, 1.5, 2); s.an(.55); s.yakin(300, 690, 1.5, .1)
    s.an(.63); s.yakin(950, 390, 1.35, 1.6); s.an(.78); s.yakin(950, 930, 1.6, 1.4); s.an(.94); s.yakin(960, 600, 0.8, 1)
    s.bitir(); s.kapat()

def wireframe(p):
    s = Sahne(p, 'wireframe', 5990); s.basla('wireframe')
    s.an(.12); s.isaret(700, 500); s.isaret(2200, 500, .9); s.isaret(3700, 500, .9); s.isaret(5200, 300, .9)
    s.an(.38); s.yakin(720, 620, 0.85, 2); s.an(.62); s.kay(0, 1050, 3); s.an(.84); s.yakin(5300, 420, 0.75, 1.8)
    s.bitir(); s.kapat()

def stil(p):
    s = Sahne(p, 'stil_rehberi', 1440); s.basla('stil')
    s.bek(1); s.yakin(720, 420, 1.0, 1.8); s.an(.17); s.yakin(720, 1130, 1.0); s.an(.28)
    for x in (230, 550, 900, 1200): s.isaret(x, 1310, .9); s.bek(.45)
    s.an(.55); s.yakin(720, 1960, 1.0); s.an(.63); s.yakin(720, 2640, 1.0); s.an(.72); s.yakin(720, 3180, 1.0)
    s.an(.80); s.yakin(720, 3750, 1.0); s.an(.88); s.yakin(720, 4280, 1.0)
    s.bitir(); s.kapat()

def web(p):
    s = Sahne(p, 'web', 4520); s.basla('web')
    s.an(.06); s.isaret(700, 250); s.isaret(2250, 250, .8); s.isaret(3800, 250, .8)
    s.an(.17); s.yakin(720, 420, 0.95, 2.2)                  # kilavuzlar
    s.an(.38); s.git(1760, 395, .8); s.git(1760, 615, 1.8)    # numarali gruplar
    s.an(.50); s.tik(1705, 422, .6)                           # 02_giris acilir
    s.an(.55); s.git(1790, 470, .6); s.git(1790, 1000, 3)
    s.an(.71); s.isaret(900, 350, 1); s.an(.78)
    for y in (1140, 1950, 2750, 3560, 5250): s.yakin(720, y, 0.95); s.bek(.55)
    s.bitir(); s.kapat()

def comps(p):
    s = Sahne(p, 'web', 4520)
    s.yakin(720, 440, 0.86, 1, cx=670, cy=520); s.basla('comps')
    s.tik(368, 15, .8); s.tik(402, 524, .7); s.git(1450, 120, .6)
    s.an(.20); s.tik(1320, 146); s.an(.34); s.tik(1320, 175); s.an(.41); s.isaret(1000, 200, .8)
    s.an(.51); s.tik(1320, 203); s.isaret(170, 520, .8)
    s.an(.67); s.yakin(720, 1120, 0.86, cx=670, cy=520); s.tik(1320, 232); s.an(.78); s.isaret(500, 1280, .9)
    s.bitir(); s.kapat()

def icsayfa(p):
    s = Sahne(p, 'web', 4520); s.basla('icsayfa')
    s.yakin(2260, 400, 0.95, 2); s.an(.30); s.isaret(1700, 230, .7); s.an(.36); s.yakin(2260, 1050, .95)
    for o, y in ((.45, 1750), (.52, 2100), (.59, 2700), (.66, 3500)): s.an(o); s.yakin(2260, y, .95)
    s.an(.74); s.yakin(3800, 700, .95, 1.5); s.an(.90); s.yakin(3800, 1500, .95)
    s.bitir(); s.kapat()

def mobil(p):
    s = Sahne(p, 'mobil', 1370); s.basla('mobil')
    s.bek(2.5); s.an(.22); s.yakin(195, 330, 1.9, 1.8); s.an(.33); s.isaret(70, 215, .6); s.isaret(120, 330, .8)
    s.an(.47); s.yakin(685, 420, 1.6, 1.5); s.an(.62); s.yakin(1175, 400, 1.7, 1.5); s.an(.82); s.yakin(685, 422, 1.1, 1.4)
    s.bitir(); s.kapat()

def mockup(p):
    s = Sahne(p, 'mockup', 4900); s.basla('mockup')
    s.an(.12); s.yakin(1200, 800, 0.58, 1.6); s.an(.45); s.git(1730, 423, .8); s.an(.55); s.tik(1742, 423, .4, 2)
    s.bitir(); s.kapat()

def kapanis(p):
    s = Sahne(p, 'web', 4520); s.basla('kapanis')
    s.bek(2); s.isaret(2260, 1500, 1.5); s.an(.4); s.yakin(720, 330, .8, 3)
    s.bitir(); s.kapat()


if __name__ == '__main__':
    with sync_playwright() as pw:
        for ad in sys.argv[3:]:
            globals()[ad](pw)
