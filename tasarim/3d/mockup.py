"""Mockup sahneleri: dizustu (web) ve kapi tabelasina yasli telefon (mobil).
Kullanim: blender -b -P mockup.py -- <web|mobil> <ekran.jpg> <cikti.png> [genislik] [ornek]
Ciktinin yanina ayni adla .json yazar: ekranin dort kosesi (piksel; sol ust, sag ust, sag alt, sol alt).
"""
import bpy, json, math, os, sys
from mathutils import Vector
from bpy_extras.object_utils import world_to_camera_view

a = sys.argv[sys.argv.index('--') + 1:]
TUR, EKRAN, CIKTI = a[0], os.path.abspath(a[1]), os.path.abspath(a[2])
GEN = int(a[3]) if len(a) > 3 else 2400
ORNEK = int(a[4]) if len(a) > 4 else 256

bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene


def lin(h):
    c = [int(h[i:i + 2], 16) / 255 for i in (1, 3, 5)]
    return tuple(x / 12.92 if x <= .04045 else ((x + .055) / 1.055) ** 2.4 for x in c) + (1,)


def mat(ad, renk, puruz=.6, metal=0):
    m = bpy.data.materials.new(ad)
    m.use_nodes = True
    b = m.node_tree.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = lin(renk)
    b.inputs['Roughness'].default_value = puruz
    b.inputs['Metallic'].default_value = metal
    return m


def ekran_mat(yol):
    m = bpy.data.materials.new('ekran')
    m.use_nodes = True
    n = m.node_tree.nodes
    n.clear()
    t = n.new('ShaderNodeTexImage')
    t.image = bpy.data.images.load(yol)
    e = n.new('ShaderNodeEmission')
    e.inputs['Strength'].default_value = 1
    o = n.new('ShaderNodeOutputMaterial')
    m.node_tree.links.new(t.outputs['Color'], e.inputs['Color'])
    m.node_tree.links.new(e.outputs['Emission'], o.inputs['Surface'])
    return m


def ekle(ad, mesh_v, mesh_f, m, ata=None):
    me = bpy.data.meshes.new(ad)
    me.from_pydata(mesh_v, [], mesh_f)
    ob = bpy.data.objects.new(ad, me)
    sc.collection.objects.link(ob)
    me.materials.append(m)
    ob.parent = ata
    return ob


def levha(ad, w, h, d, r, m, konum=(0, 0, 0), ata=None, pah=.012, dik=False):
    """Yuvarlak koseli levha: w x h (r kose), kalinlik d. dik=True ise xz duzleminde durur."""
    k = []
    for cx, cy, b in ((w/2-r, h/2-r, 0), (-w/2+r, h/2-r, 90), (-w/2+r, -h/2+r, 180), (w/2-r, -h/2+r, 270)):
        for i in range(13):
            t = math.radians(b + i * 7.5)
            k.append((cx + r * math.cos(t), cy + r * math.sin(t)))
    n = len(k)
    v = [(x, y, -d/2) for x, y in k] + [(x, y, d/2) for x, y in k]
    f = [tuple(reversed(range(n))), tuple(range(n, 2*n))] + [(i, (i+1) % n, n+(i+1) % n, n+i) for i in range(n)]
    ob = ekle(ad, v, f, m, ata)
    ob.location = konum
    if dik:
        ob.rotation_euler.x = math.pi / 2
    b = ob.modifiers.new('pah', 'BEVEL')
    b.width, b.segments, b.limit_method, b.angle_limit = pah, 4, 'ANGLE', math.radians(50)
    for p in ob.data.polygons:
        p.use_smooth = True
    ob.modifiers.new('norm', 'WEIGHTED_NORMAL').keep_sharp = True
    return ob


def ekran(w, h, r, y, z, ata):
    """Yuvarlak koseli ekran; donus: nesne ve dort dis kose (yerel)."""
    v = []
    for cx, cz, b in ((w/2-r, h/2-r, 0), (-w/2+r, h/2-r, 90), (-w/2+r, -h/2+r, 180), (w/2-r, -h/2+r, 270)):
        for i in range(13):
            t = math.radians(b + i * 7.5)
            v.append((cx + r * math.cos(t), y, z + cz + r * math.sin(t)))
    ob = ekle('ekran', v, [tuple(range(len(v)))], ekran_mat(EKRAN), ata)
    uv = ob.data.uv_layers.new(name='uv')
    for l in ob.data.loops:
        q = v[l.vertex_index]
        uv.data[l.index].uv = (q[0] / w + .5, (q[2] - z) / h + .5)
    return ob, [(-w/2, y, z+h/2), (w/2, y, z+h/2), (w/2, y, z-h/2), (-w/2, y, z-h/2)]


def bos(ad, konum, rot=(0, 0, 0), ata=None):
    e = bpy.data.objects.new(ad, None)
    sc.collection.objects.link(e)
    e.location, e.rotation_euler, e.parent = konum, rot, ata
    return e


def yazi(metin, boy, konum, m, ata=None):
    c = bpy.data.curves.new('yazi', 'FONT')
    c.body, c.size, c.extrude = metin, boy, .002
    c.align_x, c.align_y = 'LEFT', 'BOTTOM'
    f = 'C:/Windows/Fonts/bahnschrift.ttf'
    if os.path.exists(f):
        c.font = bpy.data.fonts.load(f)
    o = bpy.data.objects.new('yazi', c)
    sc.collection.objects.link(o)
    o.location, o.rotation_euler, o.parent = konum, (math.pi/2, 0, 0), ata
    c.materials.append(m)
    return o


def isik(ad, konum, hedef, guc, boyut, renk=(1, 1, 1)):
    l = bpy.data.lights.new(ad, 'AREA')
    l.energy, l.size, l.color = guc, boyut, renk
    o = bpy.data.objects.new(ad, l)
    sc.collection.objects.link(o)
    o.location = konum
    o.rotation_euler = (Vector(hedef) - Vector(konum)).to_track_quat('-Z', 'Y').to_euler()


# Kagit renkli kesintisiz fon
fon = mat('fon', '#E2DED5', .9)
pr = [(-14, 0)] + [(5 + 3*math.sin(math.radians(t)), 3 - 3*math.cos(math.radians(t))) for t in range(0, 91, 6)] + [(8, 14)]
v = [(x, y, z) for y, z in pr for x in (-20, 20)]
o = ekle('fon', v, [(2*i, 2*i+1, 2*i+3, 2*i+2) for i in range(len(pr)-1)], fon)
for p in o.data.polygons:
    p.use_smooth = True

metal = mat('govde', '#B9B8B4', .32, .85)
koyu = mat('koyu', '#141615', .45)
cam = mat('cerceve', '#08090A', .18)

if TUR == 'web':
    ana = bos('dizustu', (0, 0, 0), (0, 0, math.radians(7)))
    levha('taban', 3.12, 2.18, .11, .11, metal, (0, 0, .075), ana)
    levha('klavye_yuvasi', 2.72, .98, .012, .05, koyu, (0, .34, .1285), ana, .003)
    tus = mat('tus', '#232625', .55)
    for s in range(6):
        y = .34 + .405 - s * .162
        dizi = [.178] * 14 if s < 5 else [.178, .178, .178, .22, .95, .22, .178, .178, .178]
        x = -(sum(dizi) + .012 * (len(dizi)-1)) / 2
        for w in dizi:
            levha('tus', w, .145 if s else .1, .016, .02, tus, (x + w/2, y, .139), ana, .004)
            x += w + .012
    levha('dokunmatik', 1.12, .68, .006, .04, mat('dokunmatik', '#AEADA9', .28, .7), (0, -.62, .1305), ana, .002)
    kapak = bos('kapak', (0, 1.07, .13), (math.radians(-19), 0, 0), ana)
    levha('kapak_dis', 3.12, 2.06, .06, .11, metal, (0, .03, 1.05), kapak, dik=True)
    levha('kapak_cam', 3.06, 2.0, .012, .09, cam, (0, -.003, 1.05), kapak, .003, True)
    e, dis = ekran(2.9, 2.9*900/1440, .02, -.0105, 1.07, kapak)
    hedef, kon, mercek = (.02, .3, .86), (-2.3, -8.6, 3.3), 66
else:
    mavi, kagit = mat('tabela', '#2C5D8A', .55), mat('yazi', '#F4F1EA', .7)
    tab = bos('tabela', (.62, .62, 0), (0, 0, math.radians(8)))
    levha('tabela_govde', 1.9, 1.3, .26, .03, mavi, (0, 0, .65), tab, .012, True)
    yazi('204', .78, (-.28, -.134, .47), kagit, tab)
    yazi('Kardiyoloji', .17, (-.26, -.134, .2), kagit, tab)
    yazi('K2', .2, (.62, -.134, 1.02), kagit, tab)
    ana = bos('telefon', (-.5, -.02, .012), (math.radians(-13), 0, math.radians(8)))
    levha('govde', .80, 1.69, .082, .125, mat('telefon', '#2A2D2C', .3, .8), (0, 0, .845), ana, .016, True)
    levha('on_cam', .775, 1.665, .008, .115, cam, (0, -.041, .845), ana, .003, True)
    e, dis = ekran(.732, .732*844/390, .075, -.0465, .845, ana)
    hedef, kon, mercek = (.3, .2, .80), (-1.5, -6.8, 1.75), 84

isik('ana', (-5, -4, 7), (0, 0, .6), 600, 4.5, (1, .99, .975))
isik('dolgu', (6, -5, 4), (0, 0, .8), 170, 6, (.93, .96, 1))
isik('arka', (2, 5, 7), (0, 0, .8), 180, 4)
w = bpy.data.worlds.new('dunya')
sc.world = w
w.use_nodes = True
w.node_tree.nodes['Background'].inputs[0].default_value = lin('#EFEBE2')
w.node_tree.nodes['Background'].inputs[1].default_value = .45

c = bpy.data.cameras.new('kamera')
c.lens = mercek
k = bpy.data.objects.new('kamera', c)
sc.collection.objects.link(k)
k.location = kon
k.rotation_euler = (Vector(hedef) - Vector(kon)).to_track_quat('-Z', 'Y').to_euler()
c.dof.use_dof = False
sc.camera = k

r = sc.render
r.engine = 'CYCLES'
r.resolution_x, r.resolution_y, r.resolution_percentage = GEN, GEN * 2 // 3, 100
r.image_settings.file_format = 'PNG'
r.filepath = CIKTI
sc.view_settings.view_transform = 'Standard'
sc.cycles.samples = ORNEK
sc.cycles.use_denoising = True
try:
    p = bpy.context.preferences.addons['cycles'].preferences
    p.compute_device_type = 'OPTIX'
    p.get_devices()
    for d in p.devices:
        d.use = d.type == 'OPTIX'
    sc.cycles.device = 'GPU'
except Exception as x:
    print('GPU yok:', x)

bpy.context.view_layer.update()
kose = []
for v in dis:
    q = world_to_camera_view(sc, k, e.matrix_world @ Vector(v))
    kose.append([round(q.x * r.resolution_x, 2), round((1 - q.y) * r.resolution_y, 2)])
with open(os.path.splitext(CIKTI)[0] + '.json', 'w') as f:
    json.dump({'genislik': r.resolution_x, 'yukseklik': r.resolution_y, 'ekran': kose}, f)
bpy.ops.render.render(write_still=True)
print('BITTI', CIKTI, kose)
