"""Akilli Klinik 3D mimari maket modeli, render'lari ve glTF ciktisi.

Blender 5.x (arka planda, ekransiz) icin tek dosyalik betik:
    blender -b --factory-startup -P tasarim/3d/bina.py -- --out cikti/3d [--hizli]

Uretilen dosyalar:
    - <out>/bina-kesit.png       (1600x1400, RGBA, saydam zemin)
    - <out>/kat-2-rota.png       (1600x1000, RGBA, saydam zemin)
    - <out>/kat-2-rota-mobil.png (800x640, RGBA, saydam zemin)
    - <out>/bina-kesit.json      (sol-ust (0,0) piksel koordinatlari)
    - <out>/bina.glb             (Three.js icin glTF 2.0 ikili model)
"""

from __future__ import annotations

import argparse
import json
import math
import os
import sys
import traceback

try:
    import addon_utils
    import bmesh
    import bpy
    from bpy_extras.object_utils import world_to_camera_view
    from mathutils import Euler, Vector
except ImportError as exc:
    sys.stderr.write(
        "HATA: Bu betik Blender icinden calistirilmalidir "
        "(blender -b --factory-startup -P tasarim/3d/bina.py -- ...).\n"
        f"Detay: {exc}\n"
    )
    sys.exit(1)


# ---------------------------------------------------------------------------
# Bina olculeri ve renk paleti (YON.md ve BRIEF-3D.md ile birebir)
# ---------------------------------------------------------------------------

BINA_GENISLIK = 22.0   # X: -11.0 (Bati) .. +11.0 (Dogu)
BINA_DERINLIK = 13.0   # Y: -6.5 (Guney) .. +6.5 (Kuzey)
X_MIN = -BINA_GENISLIK * 0.5
X_MAX = BINA_GENISLIK * 0.5
Y_MIN = -BINA_DERINLIK * 0.5
Y_MAX = BINA_DERINLIK * 0.5

DOSEME_KALINLIK = 0.42
SERIT_YUKSEKLIK = 0.28
SERIT_TASMA = 0.03

DUVAR_YUKSEKLIK = 1.26     # ~%40 kesit duvar (gercek kat ~3.2 m)
IC_DUVAR_YUKSEKLIK = 1.16
DIS_DUVAR_KALINLIK = 0.26
IC_DUVAR_KALINLIK = 0.16
CEKIRDEK_KALINLIK = 0.20

KAT_ADIM = 9.6             # Acilmis katlar arasi dikey mesafe (m)

# Orta koridor (K1, K2, K3)
KORIDOR_Y0 = -1.3
KORIDOR_Y1 = 1.5
KORIDOR_Y_ORTA = 0.1

# Kuzey-Bati asansor / merdiven cekirdegi (tum katlarda sabit)
CEK_X0 = X_MIN + DIS_DUVAR_KALINLIK * 0.5
CEK_X1 = -5.6
CEK_Y0 = KORIDOR_Y1
CEK_Y1 = Y_MAX - DIS_DUVAR_KALINLIK * 0.5
ASANSOR_X0 = CEK_X0 + 0.18
ASANSOR_X1 = -8.25
MERDIVEN_X0 = -8.05
MERDIVEN_X1 = CEK_X1 - 0.12
ASANSOR_MERKEZ_X = -9.55
ASANSOR_MERKEZ_Y = 4.05

RENKLER = {
    "duvar": "#EDE9E0",
    "doseme": "#DAD5CA",
    "cekirdek": "#CFCAC0",
    "mobilya_a": "#C6C1B7",
    "mobilya_b": "#B3AEA3",
    "murekkep": "#1C1F1E",
    "kat_Z": "#8C8A84",
    "kat_K1": "#2F6B4F",
    "kat_K2": "#2C5D8A",
    "kat_K3": "#B8862A",
    "dunya": "#F8F6F1",
}

# Tek kaynak bina tablosu (YON.md)
BINA_KATLAR = [
    {
        "kod": "Z",
        "ad": "Zemin",
        "renk": RENKLER["kat_Z"],
        "indeks": 0,
        "odalar": {
            "Z01": {"ad": "Danisma ve kayit", "kutu": (-5.6, -0.2, 1.5, 6.5)},
            "Z04": {"ad": "Laboratuvar / kan alma", "kutu": (2.4, 11.0, 1.5, 6.5)},
        },
        "ek_noktalar": {
            "bekleme_Z": (-2.0, -3.5),
            "giris_Z": (5.5, -5.8),
        },
    },
    {
        "kod": "K1",
        "ad": "1. Kat",
        "renk": RENKLER["kat_K1"],
        "indeks": 1,
        "odalar": {
            "101": {"ad": "Dahiliye", "kutu": (-5.6, -0.1, 1.5, 6.5)},
            "102": {"ad": "Dahiliye", "kutu": (-0.1, 5.4, 1.5, 6.5)},
            "103": {"ad": "Dahiliye", "kutu": (5.4, 11.0, 1.5, 6.5)},
            "106": {"ad": "Kadin Hastaliklari", "kutu": (-11.0, -1.2, -6.5, -1.3)},
            "108": {"ad": "Goz", "kutu": (2.4, 11.0, -6.5, -1.3)},
        },
        "ek_noktalar": {},
    },
    {
        "kod": "K2",
        "ad": "2. Kat",
        "renk": RENKLER["kat_K2"],
        "indeks": 2,
        "odalar": {
            "204": {"ad": "Kardiyoloji", "kutu": (-0.6, 5.6, -6.5, -1.3)},
            "205": {"ad": "EKG / efor", "kutu": (5.6, 11.0, -6.5, -1.3)},
            "208": {"ad": "Cocuk Sagligi", "kutu": (-5.6, -0.2, 1.5, 6.5)},
            "209": {"ad": "Cocuk Sagligi", "kutu": (-0.2, 5.4, 1.5, 6.5)},
            "211": {"ad": "Dermatoloji", "kutu": (5.4, 11.0, 1.5, 6.5)},
        },
        "ek_noktalar": {},
    },
    {
        "kod": "K3",
        "ad": "3. Kat",
        "renk": RENKLER["kat_K3"],
        "indeks": 3,
        "odalar": {
            "301": {"ad": "Goruntuleme (rontgen)", "kutu": (-5.6, 0.8, 1.5, 6.5)},
            "302": {"ad": "Goruntuleme (ultrason)", "kutu": (0.8, 6.0, 1.5, 6.5)},
            "303": {"ad": "Goruntuleme (ultrason)", "kutu": (6.0, 11.0, 1.5, 6.5)},
            "306": {"ad": "Fizik Tedavi", "kutu": (-4.0, 11.0, -6.5, -1.3)},
        },
        "ek_noktalar": {},
    },
]

# K2 rotasi: asansor onunden 204 (Kardiyoloji) odasinin icine
K2_ROTA_NOKTALARI = [
    (ASANSOR_MERKEZ_X, 1.95),
    (ASANSOR_MERKEZ_X, KORIDOR_Y_ORTA),
    (2.50, KORIDOR_Y_ORTA),
    (2.50, -2.85),
]

ONEMLI_ODALAR = {
    "Z01", "Z04",
    "101", "106", "108",
    "204", "205", "208", "211",
    "301", "306",
}


# ---------------------------------------------------------------------------
# Yardimci fonksiyonlar (renk, CLI, koleksiyon)
# ---------------------------------------------------------------------------

def bilgi(mesaj: str) -> None:
    print(f"[bina3d] {mesaj}", flush=True)


def srgb_to_linear(c: float) -> float:
    return c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4


def hex_to_srgb_tuple(hex_renk: str) -> tuple[float, float, float]:
    h = hex_renk.strip().lstrip("#")
    if len(h) == 3:
        h = "".join(ch * 2 for ch in h)
    return (
        int(h[0:2], 16) / 255.0,
        int(h[2:4], 16) / 255.0,
        int(h[4:6], 16) / 255.0,
    )


def hex_to_linear(hex_renk: str) -> tuple[float, float, float, float]:
    r, g, b = hex_to_srgb_tuple(hex_renk)
    return (srgb_to_linear(r), srgb_to_linear(g), srgb_to_linear(b), 1.0)


def hex_karistir(hex_a: str, hex_b: str, oran_b: float) -> str:
    ra, ga, ba = hex_to_srgb_tuple(hex_a)
    rb, gb, bb = hex_to_srgb_tuple(hex_b)
    t = max(0.0, min(1.0, oran_b))
    r = round((ra * (1.0 - t) + rb * t) * 255)
    g = round((ga * (1.0 - t) + gb * t) * 255)
    b = round((ba * (1.0 - t) + bb * t) * 255)
    return f"#{r:02X}{g:02X}{b:02X}"


def argumanlari_oku() -> argparse.Namespace:
    argv = sys.argv
    if "--" in argv:
        argv = argv[argv.index("--") + 1:]
    else:
        argv = []
    parser = argparse.ArgumentParser(description="Akilli Klinik 3D render ve glTF uretici")
    parser.add_argument("--out", default="cikti/3d", help="Cikti klasoru")
    parser.add_argument("--hizli", action="store_true", help="Dusuk ornekli hizli deneme render")
    return parser.parse_args(argv)


def koleksiyon_olustur(ad: str, ust: bpy.types.Collection | None = None) -> bpy.types.Collection:
    col = bpy.data.collections.new(ad)
    hedef = ust if ust is not None else bpy.context.scene.collection
    hedef.children.link(col)
    return col


def nesne_ekle(obj: bpy.types.Object, koleksiyon: bpy.types.Collection) -> bpy.types.Object:
    koleksiyon.objects.link(obj)
    return obj


def eklenti_ac_guvenli(ad: str) -> None:
    try:
        addon_utils.enable(ad, default_set=False, persistent=False)
    except Exception as exc:
        bilgi(f"Uyari: '{ad}' eklentisi acilamadi (zaten yerlesik olabilir): {exc}")


# ---------------------------------------------------------------------------
# Sahne temizligi, render ayarlari, isik ve malzemeler
# ---------------------------------------------------------------------------

def sahneyi_temizle() -> bpy.types.Scene:
    scene = bpy.context.scene
    for obj in list(bpy.data.objects):
        bpy.data.objects.remove(obj, do_unlink=True)
    for col in list(bpy.data.collections):
        bpy.data.collections.remove(col)
    for blok_havuzu in (
        bpy.data.meshes,
        bpy.data.materials,
        bpy.data.cameras,
        bpy.data.lights,
        bpy.data.worlds,
        bpy.data.linestyles if hasattr(bpy.data, "linestyles") else (),
    ):
        for blok in list(blok_havuzu):
            try:
                blok_havuzu.remove(blok)
            except Exception:
                pass
    scene.unit_settings.system = "METRIC"
    scene.unit_settings.scale_length = 1.0
    if hasattr(scene.unit_settings, "length_unit"):
        scene.unit_settings.length_unit = "METERS"
    return scene


def cycles_cihaz_sec(scene: bpy.types.Scene) -> str:
    scene.render.engine = "CYCLES"
    eklenti_ac_guvenli("cycles")
    try:
        prefs = bpy.context.preferences.addons["cycles"].preferences
    except Exception as exc:
        bilgi(f"Uyari: Cycles tercihleri okunamadi, CPU kullanilacak: {exc}")
        scene.cycles.device = "CPU"
        return "CPU"

    for backend in ("OPTIX", "CUDA"):
        try:
            prefs.compute_device_type = backend
            prefs.get_devices()
            gpu_cihazlar = [d for d in prefs.devices if d.type == backend]
            if gpu_cihazlar:
                for d in prefs.devices:
                    d.use = (d.type == backend)
                scene.cycles.device = "GPU"
                bilgi(f"Cycles GPU aktif: {backend} ({', '.join(d.name for d in gpu_cihazlar)})")
                return backend
        except Exception as exc:
            bilgi(f"{backend} denenirken atlandi: {exc}")

    scene.cycles.device = "CPU"
    try:
        prefs.compute_device_type = "NONE"
    except Exception:
        pass
    bilgi("Uygun GPU bulunamadi; Cycles CPU kullanilacak.")
    return "CPU"


def render_ayarla(scene: bpy.types.Scene, hizli: bool) -> None:
    cycles_cihaz_sec(scene)
    cycles = scene.cycles

    cycles.samples = 16 if hizli else 128
    if hasattr(cycles, "use_adaptive_sampling"):
        cycles.use_adaptive_sampling = True
        cycles.adaptive_threshold = 0.03 if hizli else 0.012
        cycles.adaptive_min_samples = 8 if hizli else 32

    if hasattr(cycles, "max_bounces"):
        cycles.max_bounces = 6
        cycles.diffuse_bounces = 3
        cycles.glossy_bounces = 2
        cycles.transmission_bounces = 0
        cycles.volume_bounces = 0
        cycles.transparent_max_bounces = 4
    if hasattr(cycles, "caustics_reflective"):
        cycles.caustics_reflective = False
        cycles.caustics_refractive = False
    if hasattr(cycles, "sample_clamp_indirect"):
        cycles.sample_clamp_indirect = 8.0
    if hasattr(cycles, "seed"):
        cycles.seed = 42

    # Denoise
    if hasattr(cycles, "use_denoising"):
        cycles.use_denoising = True
        for denoiser_adi in ("OPENIMAGEDENOISE", "OPTIX"):
            try:
                cycles.denoiser = denoiser_adi
                if hasattr(cycles, "denoising_input_passes"):
                    cycles.denoising_input_passes = "RGB_ALBEDO_NORMAL"
                if denoiser_adi == "OPENIMAGEDENOISE" and hasattr(cycles, "denoising_prefilter"):
                    cycles.denoising_prefilter = "FAST" if hizli else "ACCURATE"
                bilgi(f"Denoiser: {denoiser_adi}")
                break
            except Exception:
                continue

    # Saydam zemin ve PNG RGBA
    render = scene.render
    render.film_transparent = True
    render.resolution_percentage = 100
    render.image_settings.file_format = "PNG"
    render.image_settings.color_mode = "RGBA"
    render.image_settings.color_depth = "8"
    render.image_settings.compression = 15
    if hasattr(render, "use_file_extension"):
        render.use_file_extension = True

    # Renk yonetimi: PSD ile hex uyumu icin Standard
    try:
        scene.display_settings.display_device = "sRGB"
        scene.view_settings.view_transform = "Standard"
        scene.view_settings.look = "None"
        scene.view_settings.exposure = 0.0
        scene.view_settings.gamma = 1.0
    except Exception as exc:
        bilgi(f"Uyari: Standard view_transform ayarlanamadi: {exc}")


def isik_ve_dunya_kur(scene: bpy.types.Scene, col_sahne: bpy.types.Collection) -> None:
    world = bpy.data.worlds.new("MaketDunya")
    scene.world = world
    if hasattr(world, "use_nodes"):
        world.use_nodes = True
    nodes = world.node_tree.nodes
    links = world.node_tree.links
    nodes.clear()
    bg = nodes.new("ShaderNodeBackground")
    bg.inputs["Color"].default_value = hex_to_linear(RENKLER["dunya"])
    bg.inputs["Strength"].default_value = 0.56
    out = nodes.new("ShaderNodeOutputWorld")
    links.new(bg.outputs["Background"], out.inputs["Surface"])

    # Tek yumusak gunes (kameraya gore yan acidan hacim ve yumusak golge verir)
    sun_data = bpy.data.lights.new("MaketGunes", type="SUN")
    sun_data.energy = 1.85
    sun_data.color = (1.0, 0.985, 0.96)
    sun_data.angle = math.radians(8.5)
    sun_obj = bpy.data.objects.new("MaketGunes", sun_data)
    sun_obj.location = (20.0, -24.0, 46.0)
    sun_obj.rotation_euler = Euler((math.radians(46.0), 0.0, math.radians(-26.0)), "XYZ")
    nesne_ekle(sun_obj, col_sahne)


def mat_malzeme_olustur(
    ad: str,
    hex_renk: str,
    roughness: float = 0.90,
    specular: float = 0.07,
    ao_gucu: float = 0.34,
    ao_mesafe: float = 0.90,
) -> tuple[bpy.types.Material, tuple[float, float, float, float]]:
    mat = bpy.data.materials.new(ad)
    if hasattr(mat, "use_nodes"):
        mat.use_nodes = True
    nodes = mat.node_tree.nodes
    links = mat.node_tree.links
    nodes.clear()

    lineer = hex_to_linear(hex_renk)

    out = nodes.new("ShaderNodeOutputMaterial")
    out.location = (420, 0)

    bsdf = nodes.new("ShaderNodeBsdfPrincipled")
    bsdf.location = (120, 0)
    bsdf.inputs["Base Color"].default_value = lineer
    bsdf.inputs["Roughness"].default_value = roughness
    bsdf.inputs["Metallic"].default_value = 0.0
    if "Specular IOR Level" in bsdf.inputs:
        bsdf.inputs["Specular IOR Level"].default_value = specular
    elif "Specular" in bsdf.inputs:
        bsdf.inputs["Specular"].default_value = specular
    if "Coat Weight" in bsdf.inputs:
        bsdf.inputs["Coat Weight"].default_value = 0.0
    links.new(bsdf.outputs["BSDF"], out.inputs["Surface"])

    # Temas golgesi (AO) - sadece Cycles render'i icin; GLB oncesi duz renge cekilir
    if ao_gucu > 0.0:
        try:
            ao = nodes.new("ShaderNodeAmbientOcclusion")
            ao.location = (-360, 120)
            ao.samples = 8
            if hasattr(ao, "only_local"):
                ao.only_local = False
            ao.inputs["Color"].default_value = lineer
            ao.inputs["Distance"].default_value = ao_mesafe

            mix = nodes.new("ShaderNodeMix")
            mix.location = (-120, 80)
            mix.data_type = "RGBA"
            mix.blend_type = "MULTIPLY"
            mix.clamp_result = True
            mix.inputs["Factor"].default_value = ao_gucu
            soket_a = next(s for s in mix.inputs if s.name == "A" and s.type == "RGBA")
            soket_b = next(s for s in mix.inputs if s.name == "B" and s.type == "RGBA")
            soket_out = next(s for s in mix.outputs if s.name == "Result" and s.type == "RGBA")
            soket_a.default_value = lineer
            links.new(ao.outputs["Color"], soket_b)
            links.new(soket_out, bsdf.inputs["Base Color"])
        except Exception as exc:
            bilgi(f"Uyari: AO dugumu baglanamadi ({ad}): {exc}")

    return mat, lineer


def malzemeleri_kur() -> tuple[dict[str, bpy.types.Material], dict[str, tuple[float, float, float, float]]]:
    mats: dict[str, bpy.types.Material] = {}
    ham_renkler: dict[str, tuple[float, float, float, float]] = {}

    tanimlar = [
        ("mat_duvar", RENKLER["duvar"], 0.92, 0.06, 0.36, 0.95),
        ("mat_doseme", RENKLER["doseme"], 0.90, 0.07, 0.38, 1.05),
        ("mat_cekirdek", RENKLER["cekirdek"], 0.90, 0.07, 0.34, 0.85),
        ("mat_mobilya_a", RENKLER["mobilya_a"], 0.86, 0.08, 0.30, 0.65),
        ("mat_mobilya_b", RENKLER["mobilya_b"], 0.86, 0.08, 0.30, 0.65),
        ("mat_murekkep", RENKLER["murekkep"], 0.96, 0.04, 0.0, 0.0),
        ("mat_kat_Z", RENKLER["kat_Z"], 0.86, 0.08, 0.16, 0.50),
        ("mat_kat_K1", RENKLER["kat_K1"], 0.84, 0.08, 0.16, 0.50),
        ("mat_kat_K2", RENKLER["kat_K2"], 0.84, 0.08, 0.16, 0.50),
        ("mat_kat_K3", RENKLER["kat_K3"], 0.84, 0.08, 0.16, 0.50),
        ("mat_oda_204_vurgu", hex_karistir(RENKLER["doseme"], RENKLER["kat_K2"], 0.32), 0.90, 0.06, 0.28, 0.90),
    ]
    for ad, hex_r, rough, spec, ao_g, ao_m in tanimlar:
        mat, lin = mat_malzeme_olustur(ad, hex_r, rough, spec, ao_g, ao_m)
        mats[ad] = mat
        ham_renkler[ad] = lin
    return mats, ham_renkler


def glb_icin_ao_temizle(
    mats: dict[str, bpy.types.Material],
    ham_renkler: dict[str, tuple[float, float, float, float]],
) -> None:
    """glTF aktariminda Three.js PBR uyumu icin AO linklerini kaldirir."""
    for ad, mat in mats.items():
        if not mat.node_tree:
            continue
        bsdf = next((n for n in mat.node_tree.nodes if n.type == "BSDF_PRINCIPLED"), None)
        if bsdf is None:
            continue
        inp = bsdf.inputs["Base Color"]
        for link in list(inp.links):
            mat.node_tree.links.remove(link)
        inp.default_value = ham_renkler[ad]


# ---------------------------------------------------------------------------
# BMesh geometri yardimcilari (kapali, temiz, boolean'siz)
# ---------------------------------------------------------------------------

def kutu_ekle(
    bm: bmesh.types.BMesh,
    x0: float,
    x1: float,
    y0: float,
    y1: float,
    z0: float,
    z1: float,
) -> None:
    if x1 <= x0 + 1e-5 or y1 <= y0 + 1e-5 or z1 <= z0 + 1e-5:
        return
    v0 = bm.verts.new((x0, y0, z0))
    v1 = bm.verts.new((x1, y0, z0))
    v2 = bm.verts.new((x1, y1, z0))
    v3 = bm.verts.new((x0, y1, z0))
    v4 = bm.verts.new((x0, y0, z1))
    v5 = bm.verts.new((x1, y0, z1))
    v6 = bm.verts.new((x1, y1, z1))
    v7 = bm.verts.new((x0, y1, z1))
    bm.faces.new((v0, v3, v2, v1))  # alt
    bm.faces.new((v4, v5, v6, v7))  # ust
    bm.faces.new((v0, v1, v5, v4))  # guney (-Y)
    bm.faces.new((v2, v3, v7, v6))  # kuzey (+Y)
    bm.faces.new((v0, v4, v7, v3))  # bati (-X)
    bm.faces.new((v1, v2, v6, v5))  # dogu (+X)


def prizma_2d_ekle(
    bm: bmesh.types.BMesh,
    noktalar: list[tuple[float, float]],
    z0: float,
    z1: float,
) -> None:
    """Saat yonunun tersine 2B cokgenden kapali prizma uretir."""
    n = len(noktalar)
    if n < 3 or z1 <= z0 + 1e-5:
        return
    alt = [bm.verts.new((x, y, z0)) for x, y in noktalar]
    ust = [bm.verts.new((x, y, z1)) for x, y in noktalar]
    bm.faces.new(list(reversed(alt)))
    bm.faces.new(ust)
    for i in range(n):
        j = (i + 1) % n
        bm.faces.new((alt[i], alt[j], ust[j], ust[i]))


def silindir_ekle(
    bm: bmesh.types.BMesh,
    cx: float,
    cy: float,
    r: float,
    z0: float,
    z1: float,
    segment: int = 24,
) -> None:
    noktalar = [
        (cx + r * math.cos(2.0 * math.pi * i / segment), cy + r * math.sin(2.0 * math.pi * i / segment))
        for i in range(segment)
    ]
    prizma_2d_ekle(bm, noktalar, z0, z1)


def halka_ekle(
    bm: bmesh.types.BMesh,
    cx: float,
    cy: float,
    r_ic: float,
    r_dis: float,
    z0: float,
    z1: float,
    segment: int = 32,
) -> None:
    for i in range(segment):
        a0 = 2.0 * math.pi * i / segment
        a1 = 2.0 * math.pi * (i + 1) / segment
        pts = [
            (cx + r_ic * math.cos(a0), cy + r_ic * math.sin(a0)),
            (cx + r_dis * math.cos(a0), cy + r_dis * math.sin(a0)),
            (cx + r_dis * math.cos(a1), cy + r_dis * math.sin(a1)),
            (cx + r_ic * math.cos(a1), cy + r_ic * math.sin(a1)),
        ]
        prizma_2d_ekle(bm, pts, z0, z1)


def duvar_x(
    bm: bmesh.types.BMesh,
    x0: float,
    x1: float,
    y_orta: float,
    kalinlik: float,
    z0: float,
    z1: float,
    kapilar: list[tuple[float, float]] | None = None,
) -> None:
    y_a = y_orta - kalinlik * 0.5
    y_b = y_orta + kalinlik * 0.5
    if not kapilar:
        kutu_ekle(bm, x0, x1, y_a, y_b, z0, z1)
        return
    imlec = x0
    for kx0, kx1 in sorted(kapilar):
        a = max(x0, kx0)
        b = min(x1, kx1)
        if a > imlec:
            kutu_ekle(bm, imlec, a, y_a, y_b, z0, z1)
        imlec = max(imlec, b)
    if x1 > imlec:
        kutu_ekle(bm, imlec, x1, y_a, y_b, z0, z1)


def duvar_y(
    bm: bmesh.types.BMesh,
    x_orta: float,
    y0: float,
    y1: float,
    kalinlik: float,
    z0: float,
    z1: float,
    kapilar: list[tuple[float, float]] | None = None,
) -> None:
    x_a = x_orta - kalinlik * 0.5
    x_b = x_orta + kalinlik * 0.5
    if not kapilar:
        kutu_ekle(bm, x_a, x_b, y0, y1, z0, z1)
        return
    imlec = y0
    for ky0, ky1 in sorted(kapilar):
        a = max(y0, ky0)
        b = min(y1, ky1)
        if a > imlec:
            kutu_ekle(bm, x_a, x_b, imlec, a, z0, z1)
        imlec = max(imlec, b)
    if y1 > imlec:
        kutu_ekle(bm, x_a, x_b, imlec, y1, z0, z1)


def bmesh_nesneye_cevir(
    bm: bmesh.types.BMesh,
    ad: str,
    mat: bpy.types.Material,
    koleksiyon: bpy.types.Collection,
    ust: bpy.types.Object | None = None,
) -> bpy.types.Object | None:
    if len(bm.verts) == 0:
        bm.free()
        return None
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    mesh = bpy.data.meshes.new(ad)
    bm.to_mesh(mesh)
    bm.free()
    mesh.materials.append(mat)
    mesh.update()
    obj = bpy.data.objects.new(ad, mesh)
    nesne_ekle(obj, koleksiyon)
    if ust is not None:
        obj.parent = ust
    return obj


# ---------------------------------------------------------------------------
# Sade mimari maket mobilya bloklari
# ---------------------------------------------------------------------------

def mobilya_bekleme_sirasi(
    bm_a: bmesh.types.BMesh,
    bm_b: bmesh.types.BMesh,
    cx: float,
    cy: float,
    uzunluk: float,
    z: float,
    eksen: str = "X",
    sirt_yonu: int = 1,
) -> None:
    der = 0.58
    oturum_h = 0.42
    sirt_h = 0.78
    sirt_k = 0.12
    if eksen == "X":
        x0, x1 = cx - uzunluk * 0.5, cx + uzunluk * 0.5
        y0, y1 = cy - der * 0.5, cy + der * 0.5
        kutu_ekle(bm_a, x0, x1, y0, y1, z, z + oturum_h)
        sy0 = y1 - sirt_k if sirt_yonu > 0 else y0
        sy1 = y1 if sirt_yonu > 0 else y0 + sirt_k
        kutu_ekle(bm_b, x0, x1, sy0, sy1, z + oturum_h, z + sirt_h)
    else:
        x0, x1 = cx - der * 0.5, cx + der * 0.5
        y0, y1 = cy - uzunluk * 0.5, cy + uzunluk * 0.5
        kutu_ekle(bm_a, x0, x1, y0, y1, z, z + oturum_h)
        sx0 = x1 - sirt_k if sirt_yonu > 0 else x0
        sx1 = x1 if sirt_yonu > 0 else x0 + sirt_k
        kutu_ekle(bm_b, sx0, sx1, y0, y1, z + oturum_h, z + sirt_h)


def mobilya_masa(
    bm_a: bmesh.types.BMesh,
    bm_b: bmesh.types.BMesh,
    cx: float,
    cy: float,
    w: float,
    d: float,
    z: float,
    sandalye_sayisi: int = 2,
    eksen: str = "X",
) -> None:
    kutu_ekle(bm_a, cx - w * 0.5, cx + w * 0.5, cy - d * 0.5, cy + d * 0.5, z, z + 0.72)
    kutu_ekle(bm_b, cx - w * 0.5 - 0.02, cx + w * 0.5 + 0.02, cy - d * 0.5 - 0.02, cy + d * 0.5 + 0.02, z + 0.72, z + 0.77)
    if sandalye_sayisi >= 1:
        if eksen == "X":
            kutu_ekle(bm_b, cx - 0.24, cx + 0.24, cy + d * 0.5 + 0.14, cy + d * 0.5 + 0.58, z, z + 0.52)
        else:
            kutu_ekle(bm_b, cx + w * 0.5 + 0.14, cx + w * 0.5 + 0.58, cy - 0.24, cy + 0.24, z, z + 0.52)
    if sandalye_sayisi >= 2:
        if eksen == "X":
            kutu_ekle(bm_b, cx - 0.52, cx - 0.08, cy - d * 0.5 - 0.54, cy - d * 0.5 - 0.12, z, z + 0.48)
            kutu_ekle(bm_b, cx + 0.08, cx + 0.52, cy - d * 0.5 - 0.54, cy - d * 0.5 - 0.12, z, z + 0.48)
        else:
            kutu_ekle(bm_b, cx - w * 0.5 - 0.54, cx - w * 0.5 - 0.12, cy - 0.24, cy + 0.24, z, z + 0.48)


def mobilya_sedye(
    bm_a: bmesh.types.BMesh,
    bm_b: bmesh.types.BMesh,
    cx: float,
    cy: float,
    z: float,
    eksen: str = "X",
    uzunluk: float = 1.90,
    genislik: float = 0.78,
) -> None:
    if eksen == "X":
        x0, x1 = cx - uzunluk * 0.5, cx + uzunluk * 0.5
        y0, y1 = cy - genislik * 0.5, cy + genislik * 0.5
        kutu_ekle(bm_a, x0 + 0.10, x1 - 0.10, y0 + 0.08, y1 - 0.08, z, z + 0.58)
        kutu_ekle(bm_b, x0, x1, y0, y1, z + 0.58, z + 0.72)
        kutu_ekle(bm_a, x0 + 0.04, x0 + 0.42, y0 + 0.06, y1 - 0.06, z + 0.72, z + 0.84)
    else:
        x0, x1 = cx - genislik * 0.5, cx + genislik * 0.5
        y0, y1 = cy - uzunluk * 0.5, cy + uzunluk * 0.5
        kutu_ekle(bm_a, x0 + 0.08, x1 - 0.08, y0 + 0.10, y1 - 0.10, z, z + 0.58)
        kutu_ekle(bm_b, x0, x1, y0, y1, z + 0.58, z + 0.72)
        kutu_ekle(bm_a, x0 + 0.06, x1 - 0.06, y1 - 0.42, y1 - 0.04, z + 0.72, z + 0.84)


def mobilya_muayene_odasi(
    bm_a: bmesh.types.BMesh,
    bm_b: bmesh.types.BMesh,
    x0: float,
    x1: float,
    y0: float,
    y1: float,
    z: float,
    kuzey_taraf: bool = True,
) -> None:
    if kuzey_taraf:
        mobilya_masa(bm_a, bm_b, x0 + 1.55, y1 - 1.45, 1.55, 0.78, z, sandalye_sayisi=2, eksen="X")
        mobilya_sedye(bm_a, bm_b, x1 - 1.05, y1 - 1.55, z, eksen="Y")
        kutu_ekle(bm_a, x0 + 0.20, x0 + 0.68, y0 + 0.45, y0 + 2.05, z, z + 0.96)
    else:
        mobilya_masa(bm_a, bm_b, x1 - 1.55, y0 + 1.45, 1.55, 0.78, z, sandalye_sayisi=2, eksen="X")
        mobilya_sedye(bm_a, bm_b, x0 + 1.05, y0 + 1.55, z, eksen="Y")
        kutu_ekle(bm_a, x0 + 0.20, x0 + 0.68, y1 - 2.05, y1 - 0.45, z, z + 0.96)


def cekirdek_ekle(
    bm_duvar: bmesh.types.BMesh,
    bm_cek: bmesh.types.BMesh,
    z_ust: float,
) -> None:
    duvar_z1 = z_ust + DUVAR_YUKSEKLIK
    # Cekirdek zemini (cok hafif yuksek)
    kutu_ekle(bm_cek, CEK_X0, CEK_X1, CEK_Y0, CEK_Y1, z_ust, z_ust + 0.04)

    # Asansor ile merdiven arasi bolme
    duvar_y(bm_duvar, -8.15, CEK_Y0, CEK_Y1, CEKIRDEK_KALINLIK, z_ust, duvar_z1)
    # Cekirdek dogu duvari
    duvar_y(bm_duvar, CEK_X1, CEK_Y0, CEK_Y1, CEKIRDEK_KALINLIK, z_ust, duvar_z1)
    # Cekirdek guney (koridor) duvari: asansor kapisi + merdiven girisi
    duvar_x(
        bm_duvar,
        CEK_X0,
        CEK_X1,
        CEK_Y0,
        CEKIRDEK_KALINLIK,
        z_ust,
        duvar_z1,
        kapilar=[(-10.30, -8.80), (-7.75, -6.10)],
    )

    # Asansor kabin tabani ve yan dikmeleri
    kutu_ekle(bm_cek, ASANSOR_X0 + 0.16, ASANSOR_X1 - 0.16, 2.35, CEK_Y1 - 0.28, z_ust + 0.04, z_ust + 0.14)

    # Sade merdiven basamaklari (tek kollu, guneyden kuzeye yukselir)
    basamak_sayisi = 9
    my0 = CEK_Y0 + 0.45
    my1 = CEK_Y1 - 0.75
    der = (my1 - my0) / basamak_sayisi
    max_h = DUVAR_YUKSEKLIK - 0.10
    for i in range(basamak_sayisi):
        h = max_h * (i + 1) / basamak_sayisi
        kutu_ekle(bm_cek, MERDIVEN_X0 + 0.05, MERDIVEN_X1 - 0.05, my0 + i * der, my0 + (i + 1) * der, z_ust + 0.04, z_ust + 0.04 + h)
    # Ust sahanlik
    kutu_ekle(bm_cek, MERDIVEN_X0 + 0.05, MERDIVEN_X1 - 0.05, my1, CEK_Y1 - 0.12, z_ust + 0.04, z_ust + 0.04 + max_h)


# ---------------------------------------------------------------------------
# Kat bazli plan ureticileri
# ---------------------------------------------------------------------------

def kat_Z_ic(bm_d, bm_ic, bm_a, bm_b, z: float) -> None:
    ic_z1 = z + IC_DUVAR_YUKSEKLIK
    # Z01 Danisma (kuzey-orta; onu koridora/hole acik, sadece yan duvarlar ve banko)
    duvar_y(bm_ic, -0.2, 1.5, Y_MAX - 0.13, IC_DUVAR_KALINLIK, z, ic_z1)
    # Z01 L-banko
    kutu_ekle(bm_a, -5.0, -0.8, 1.65, 2.38, z, z + 1.02)
    kutu_ekle(bm_b, -5.04, -0.76, 1.62, 2.42, z + 1.02, z + 1.07)
    kutu_ekle(bm_a, -5.0, -4.25, 2.38, 4.40, z, z + 0.78)
    kutu_ekle(bm_b, -3.7, -3.1, 2.60, 3.05, z, z + 0.50)
    kutu_ekle(bm_b, -2.1, -1.5, 2.60, 3.05, z, z + 0.50)
    # Arka evrak dolabi
    kutu_ekle(bm_a, -4.9, -0.9, 5.75, 6.22, z, z + 1.00)

    # Z04 Laboratuvar / kan alma (kuzey-dogu)
    duvar_y(bm_ic, 2.4, 1.5, Y_MAX - 0.13, IC_DUVAR_KALINLIK, z, ic_z1)
    duvar_x(bm_ic, 2.4, X_MAX - 0.13, 1.5, IC_DUVAR_KALINLIK, z, ic_z1, kapilar=[(5.0, 6.3)])
    # Ic paravan
    duvar_y(bm_ic, 6.9, 3.2, Y_MAX - 0.13, IC_DUVAR_KALINLIK, z, ic_z1)
    # Lab uzun tezgah + kan alma koltuklari
    kutu_ekle(bm_a, 7.2, 10.6, 5.45, 6.20, z, z + 0.88)
    kutu_ekle(bm_a, 9.85, 10.6, 2.10, 5.45, z, z + 0.88)
    kutu_ekle(bm_b, 8.0, 9.2, 3.2, 4.1, z, z + 0.82)
    mobilya_bekleme_sirasi(bm_a, bm_b, 4.4, 5.4, 2.4, z, eksen="X", sirt_yonu=1)
    kutu_ekle(bm_b, 3.0, 3.9, 3.2, 3.9, z, z + 0.72)

    # Bekleme salonu (guney acik alan)
    mobilya_bekleme_sirasi(bm_a, bm_b, -7.2, -2.5, 3.8, z, eksen="X", sirt_yonu=1)
    mobilya_bekleme_sirasi(bm_a, bm_b, -7.2, -4.6, 3.8, z, eksen="X", sirt_yonu=-1)
    mobilya_bekleme_sirasi(bm_a, bm_b, -1.5, -2.5, 3.8, z, eksen="X", sirt_yonu=1)
    mobilya_bekleme_sirasi(bm_a, bm_b, -1.5, -4.6, 3.8, z, eksen="X", sirt_yonu=-1)
    # Orta sehpalar
    kutu_ekle(bm_b, -7.9, -6.5, -3.85, -3.25, z, z + 0.36)
    kutu_ekle(bm_b, -2.2, -0.8, -3.85, -3.25, z, z + 0.36)
    # Sira / kayit kiosklari (ana girise yakin)
    kutu_ekle(bm_b, 2.6, 3.1, -4.0, -3.4, z, z + 1.08)
    kutu_ekle(bm_b, 2.6, 3.1, -2.8, -2.2, z, z + 1.08)
    # Yapisal tasiyici kolonlar
    for kx in (-4.4, 1.4, 7.6):
        kutu_ekle(bm_d, kx - 0.18, kx + 0.18, -1.5, -1.14, z, z + DUVAR_YUKSEKLIK)


def kat_K1_ic(bm_d, bm_ic, bm_a, bm_b, z: float) -> None:
    ic_z1 = z + IC_DUVAR_YUKSEKLIK
    # Kuzey koridor duvari (101, 102, 103)
    duvar_x(
        bm_ic,
        CEK_X1,
        X_MAX - 0.13,
        KORIDOR_Y1,
        IC_DUVAR_KALINLIK,
        z,
        ic_z1,
        kapilar=[(-3.4, -2.3), (2.1, 3.2), (7.6, 8.7)],
    )
    duvar_y(bm_ic, -0.1, KORIDOR_Y1, Y_MAX - 0.13, IC_DUVAR_KALINLIK, z, ic_z1)
    duvar_y(bm_ic, 5.4, KORIDOR_Y1, Y_MAX - 0.13, IC_DUVAR_KALINLIK, z, ic_z1)

    mobilya_muayene_odasi(bm_a, bm_b, -5.6, -0.1, KORIDOR_Y1, Y_MAX - 0.13, z, kuzey_taraf=True)
    mobilya_muayene_odasi(bm_a, bm_b, -0.1, 5.4, KORIDOR_Y1, Y_MAX - 0.13, z, kuzey_taraf=True)
    mobilya_muayene_odasi(bm_a, bm_b, 5.4, X_MAX - 0.13, KORIDOR_Y1, Y_MAX - 0.13, z, kuzey_taraf=True)

    # Guney: 106 Kadin Hastaliklari, bekleme nisi, 108 Goz
    duvar_x(bm_ic, X_MIN + 0.13, -1.2, KORIDOR_Y0, IC_DUVAR_KALINLIK, z, ic_z1, kapilar=[(-5.4, -4.2)])
    duvar_y(bm_ic, -1.2, Y_MIN + 0.13, KORIDOR_Y0, IC_DUVAR_KALINLIK, z, ic_z1)
    duvar_y(bm_ic, -6.2, Y_MIN + 0.13, -3.2, IC_DUVAR_KALINLIK, z, ic_z1)  # 106 ic paravan
    mobilya_sedye(bm_a, bm_b, -9.2, -4.4, z, eksen="Y")
    mobilya_masa(bm_a, bm_b, -3.4, -4.6, 1.7, 0.85, z, sandalye_sayisi=2, eksen="X")
    kutu_ekle(bm_a, -10.5, -8.2, -6.15, -5.70, z, z + 0.92)

    # Bekleme nisi (-1.2 .. 2.4)
    mobilya_bekleme_sirasi(bm_a, bm_b, 0.6, -4.9, 2.8, z, eksen="X", sirt_yonu=-1)
    mobilya_bekleme_sirasi(bm_a, bm_b, 0.6, -2.9, 2.4, z, eksen="X", sirt_yonu=1)

    # 108 Goz (2.4 .. 11.0)
    duvar_x(bm_ic, 2.4, X_MAX - 0.13, KORIDOR_Y0, IC_DUVAR_KALINLIK, z, ic_z1, kapilar=[(5.0, 6.2)])
    duvar_y(bm_ic, 2.4, Y_MIN + 0.13, KORIDOR_Y0, IC_DUVAR_KALINLIK, z, ic_z1)
    mobilya_masa(bm_a, bm_b, 4.4, -4.7, 1.6, 0.80, z, sandalye_sayisi=2, eksen="X")
    # Goz muayene koltugu + optik unite
    kutu_ekle(bm_b, 8.6, 9.6, -5.2, -4.1, z, z + 0.78)
    kutu_ekle(bm_a, 7.6, 8.4, -4.3, -3.5, z, z + 0.98)
    kutu_ekle(bm_a, 8.5, 9.8, -6.20, -6.02, z, z + 1.05)


def kat_K2_ic(bm_d, bm_ic, bm_a, bm_b, z: float) -> None:
    ic_z1 = z + IC_DUVAR_YUKSEKLIK
    # Kuzey: 208, 209 (Cocuk Sagligi), 211 (Dermatoloji)
    duvar_x(
        bm_ic,
        CEK_X1,
        X_MAX - 0.13,
        KORIDOR_Y1,
        IC_DUVAR_KALINLIK,
        z,
        ic_z1,
        kapilar=[(-3.5, -2.4), (2.0, 3.1), (7.6, 8.7)],
    )
    duvar_y(bm_ic, -0.2, KORIDOR_Y1, Y_MAX - 0.13, IC_DUVAR_KALINLIK, z, ic_z1)
    duvar_y(bm_ic, 5.4, KORIDOR_Y1, Y_MAX - 0.13, IC_DUVAR_KALINLIK, z, ic_z1)

    mobilya_muayene_odasi(bm_a, bm_b, -5.6, -0.2, KORIDOR_Y1, Y_MAX - 0.13, z, kuzey_taraf=True)
    mobilya_muayene_odasi(bm_a, bm_b, -0.2, 5.4, KORIDOR_Y1, Y_MAX - 0.13, z, kuzey_taraf=True)
    mobilya_muayene_odasi(bm_a, bm_b, 5.4, X_MAX - 0.13, KORIDOR_Y1, Y_MAX - 0.13, z, kuzey_taraf=True)

    # Guney-bati acik bekleme alani (-11.0 .. -0.6)
    mobilya_bekleme_sirasi(bm_a, bm_b, -8.0, -4.8, 3.6, z, eksen="X", sirt_yonu=-1)
    mobilya_bekleme_sirasi(bm_a, bm_b, -8.0, -2.8, 3.2, z, eksen="X", sirt_yonu=1)
    mobilya_bekleme_sirasi(bm_a, bm_b, -3.2, -4.8, 3.2, z, eksen="X", sirt_yonu=-1)

    # 204 Kardiyoloji (-0.6 .. 5.6) - kapi tam x=2.50, rota hedefi (2.50, -2.85) bos birakilir
    duvar_x(bm_ic, -0.6, X_MAX - 0.13, KORIDOR_Y0, IC_DUVAR_KALINLIK, z, ic_z1, kapilar=[(1.90, 3.10), (7.60, 8.80)])
    duvar_y(bm_ic, -0.6, Y_MIN + 0.13, KORIDOR_Y0, IC_DUVAR_KALINLIK, z, ic_z1)
    duvar_y(bm_ic, 5.6, Y_MIN + 0.13, KORIDOR_Y0, IC_DUVAR_KALINLIK, z, ic_z1)
    # 204 mobilyalari (rotadan ayri)
    mobilya_sedye(bm_a, bm_b, 0.55, -4.95, z, eksen="Y")
    mobilya_masa(bm_a, bm_b, 4.15, -4.85, 1.55, 0.80, z, sandalye_sayisi=2, eksen="X")
    kutu_ekle(bm_a, -0.36, 0.12, -2.95, -1.75, z, z + 0.94)

    # 205 EKG / efor (5.6 .. 11.0)
    mobilya_sedye(bm_a, bm_b, 9.65, -4.75, z, eksen="Y")
    # Efor kosu bandi blogu
    kutu_ekle(bm_a, 6.25, 8.05, -5.65, -4.75, z, z + 0.24)
    kutu_ekle(bm_b, 6.25, 6.62, -5.65, -4.75, z + 0.24, z + 1.05)
    # EKG cihazi
    kutu_ekle(bm_b, 8.35, 8.95, -3.55, -2.95, z, z + 0.92)


def kat_K3_ic(bm_d, bm_ic, bm_a, bm_b, z: float) -> None:
    ic_z1 = z + IC_DUVAR_YUKSEKLIK
    # Kuzey: 301 Rontgen, 302-303 Ultrason
    duvar_x(
        bm_ic,
        CEK_X1,
        X_MAX - 0.13,
        KORIDOR_Y1,
        IC_DUVAR_KALINLIK,
        z,
        ic_z1,
        kapilar=[(-3.1, -1.7), (2.8, 3.9), (7.8, 8.9)],
    )
    duvar_y(bm_ic, 0.8, KORIDOR_Y1, Y_MAX - 0.13, IC_DUVAR_KALINLIK, z, ic_z1)
    duvar_y(bm_ic, 6.0, KORIDOR_Y1, Y_MAX - 0.13, IC_DUVAR_KALINLIK, z, ic_z1)

    # 301 Rontgen (masasi + dikey gantry + kumanda paravani)
    kutu_ekle(bm_a, -3.4, -1.2, 4.1, 5.1, z, z + 0.78)
    kutu_ekle(bm_b, -2.6, -1.9, 5.2, 6.05, z, z + 1.18)
    duvar_y(bm_ic, -0.7, 3.5, Y_MAX - 0.13, IC_DUVAR_KALINLIK, z, ic_z1)
    kutu_ekle(bm_b, -0.45, 0.50, 4.8, 5.9, z, z + 0.82)

    # 302 ve 303 Ultrason
    for rx0, rx1 in ((0.8, 6.0), (6.0, X_MAX - 0.13)):
        mobilya_sedye(bm_a, bm_b, rx1 - 1.25, 4.65, z, eksen="Y")
        kutu_ekle(bm_b, rx0 + 0.9, rx0 + 1.75, 4.6, 5.4, z, z + 1.02)
        kutu_ekle(bm_a, rx0 + 0.4, rx0 + 1.9, 2.2, 2.75, z, z + 0.76)

    # Guney-bati bekleme holu (-11.0 .. -4.0)
    mobilya_bekleme_sirasi(bm_a, bm_b, -7.6, -4.6, 3.8, z, eksen="X", sirt_yonu=-1)
    mobilya_bekleme_sirasi(bm_a, bm_b, -7.6, -2.7, 3.4, z, eksen="X", sirt_yonu=1)

    # 306 Fizik Tedavi (-4.0 .. 11.0)
    duvar_x(bm_ic, -4.0, X_MAX - 0.13, KORIDOR_Y0, IC_DUVAR_KALINLIK, z, ic_z1, kapilar=[(-1.8, -0.4), (5.2, 6.5)])
    duvar_y(bm_ic, -4.0, Y_MIN + 0.13, KORIDOR_Y0, IC_DUVAR_KALINLIK, z, ic_z1)
    # 3 tedavi sedyesi (dogu taraf)
    for sx in (5.0, 7.2, 9.4):
        mobilya_sedye(bm_a, bm_b, sx, -4.75, z, eksen="Y")
    # Paralel bar + terapist masasi (bati taraf)
    kutu_ekle(bm_b, -2.9, 1.4, -5.45, -5.33, z + 0.78, z + 0.88)
    kutu_ekle(bm_b, -2.9, 1.4, -4.55, -4.43, z + 0.78, z + 0.88)
    for px in (-2.9, 1.3):
        kutu_ekle(bm_a, px, px + 0.10, -5.45, -5.33, z, z + 0.88)
        kutu_ekle(bm_a, px, px + 0.10, -4.55, -4.43, z, z + 0.88)
    mobilya_masa(bm_a, bm_b, 2.7, -3.2, 1.45, 0.75, z, sandalye_sayisi=1, eksen="X")


def kat_insa_et(
    kat_veri: dict,
    mats: dict[str, bpy.types.Material],
    col_kat: bpy.types.Collection,
) -> tuple[bpy.types.Object, list[bpy.types.Object]]:
    kod = kat_veri["kod"]
    z_taban = kat_veri["indeks"] * KAT_ADIM

    kok = bpy.data.objects.new(f"kat_{kod}", None)
    kok.empty_display_type = "PLAIN_AXES"
    kok.empty_display_size = 0.5
    kok.location = (0.0, 0.0, z_taban)
    nesne_ekle(kok, col_kat)

    z_ust = DOSEME_KALINLIK
    dis_z1 = z_ust + DUVAR_YUKSEKLIK
    dis_k = DIS_DUVAR_KALINLIK

    bm_doseme = bmesh.new()
    bm_serit = bmesh.new()
    bm_duvar = bmesh.new()
    bm_ic = bmesh.new()
    bm_cek = bmesh.new()
    bm_mob_a = bmesh.new()
    bm_mob_b = bmesh.new()

    # Ana doseme levhasi
    kutu_ekle(bm_doseme, X_MIN, X_MAX, Y_MIN, Y_MAX, 0.0, z_ust)

    # Kat renginde dis kenar seridi (4 kenar)
    sz0 = (DOSEME_KALINLIK - SERIT_YUKSEKLIK) * 0.5
    sz1 = sz0 + SERIT_YUKSEKLIK
    t = SERIT_TASMA
    kutu_ekle(bm_serit, X_MIN - t, X_MAX + t, Y_MIN - t, Y_MIN, sz0, sz1)  # Guney
    kutu_ekle(bm_serit, X_MIN - t, X_MAX + t, Y_MAX, Y_MAX + t, sz0, sz1)  # Kuzey
    kutu_ekle(bm_serit, X_MIN - t, X_MIN, Y_MIN, Y_MAX, sz0, sz1)          # Bati
    kutu_ekle(bm_serit, X_MAX, X_MAX + t, Y_MIN, Y_MAX, sz0, sz1)          # Dogu

    # Dis duvarlar (Z katinda ana giris ve arka otopark girisi acik)
    guney_kapilar = [(4.0, 7.2)] if kod == "Z" else None
    kuzey_kapilar = [(0.1, 2.1)] if kod == "Z" else None
    duvar_x(bm_duvar, X_MIN, X_MAX, Y_MIN + dis_k * 0.5, dis_k, z_ust, dis_z1, kapilar=guney_kapilar)
    duvar_x(bm_duvar, X_MIN, X_MAX, Y_MAX - dis_k * 0.5, dis_k, z_ust, dis_z1, kapilar=kuzey_kapilar)
    duvar_y(bm_duvar, X_MIN + dis_k * 0.5, Y_MIN + dis_k, Y_MAX - dis_k, dis_k, z_ust, dis_z1)
    duvar_y(bm_duvar, X_MAX - dis_k * 0.5, Y_MIN + dis_k, Y_MAX - dis_k, dis_k, z_ust, dis_z1)

    # Ortak kuzey-bati asansor/merdiven cekirdegi
    cekirdek_ekle(bm_duvar, bm_cek, z_ust)

    # Kata ozel bolme ve mobilyalar
    if kod == "Z":
        kat_Z_ic(bm_duvar, bm_ic, bm_mob_a, bm_mob_b, z_ust)
    elif kod == "K1":
        kat_K1_ic(bm_duvar, bm_ic, bm_mob_a, bm_mob_b, z_ust)
    elif kod == "K2":
        kat_K2_ic(bm_duvar, bm_ic, bm_mob_a, bm_mob_b, z_ust)
    elif kod == "K3":
        kat_K3_ic(bm_duvar, bm_ic, bm_mob_a, bm_mob_b, z_ust)

    nesneler: list[bpy.types.Object] = []
    parcalar = [
        (bm_doseme, f"doseme_{kod}", mats["mat_doseme"]),
        (bm_serit, f"serit_{kod}", mats[f"mat_kat_{kod}"]),
        (bm_duvar, f"duvar_dis_{kod}", mats["mat_duvar"]),
        (bm_ic, f"duvar_ic_{kod}", mats["mat_duvar"]),
        (bm_cek, f"cekirdek_{kod}", mats["mat_cekirdek"]),
        (bm_mob_a, f"mobilya_a_{kod}", mats["mat_mobilya_a"]),
        (bm_mob_b, f"mobilya_b_{kod}", mats["mat_mobilya_b"]),
    ]
    for bm, ad, mat in parcalar:
        obj = bmesh_nesneye_cevir(bm, ad, mat, col_kat, ust=kok)
        if obj is not None:
            nesneler.append(obj)

    return kok, nesneler


def asansor_saft_hatlari_olustur(
    mats: dict[str, bpy.types.Material],
    col_saft: bpy.types.Collection,
) -> bpy.types.Object | None:
    """Acilmis kesitte asansor cekirdegini dikey baglayan ince kose cubuklari."""
    bm = bmesh.new()
    z1 = 3 * KAT_ADIM + DOSEME_KALINLIK + DUVAR_YUKSEKLIK + 1.4
    r = 0.04
    koseler = [
        (ASANSOR_X0 + 0.08, 2.25),
        (ASANSOR_X1 - 0.08, 2.25),
        (ASANSOR_X0 + 0.08, CEK_Y1 - 0.22),
        (ASANSOR_X1 - 0.08, CEK_Y1 - 0.22),
    ]
    # Katlar arasi kesikli ince cubuklar (her ara boslukta)
    for kat_i in range(3):
        a = kat_i * KAT_ADIM + DOSEME_KALINLIK + DUVAR_YUKSEKLIK + 0.25
        b = (kat_i + 1) * KAT_ADIM - 0.20
        cur = a
        cizgi = 0.55
        bosluk = 0.35
        while cur < b:
            son = min(cur + cizgi, b)
            for cx, cy in koseler:
                kutu_ekle(bm, cx - r, cx + r, cy - r, cy + r, cur, son)
            cur += cizgi + bosluk

    # En ust kattan yukari kisa bitis hatlari
    for cx, cy in koseler:
        kutu_ekle(bm, cx - r, cx + r, cy - r, cy + r, z1 - 1.2, z1)

    return bmesh_nesneye_cevir(bm, "asansor_saft_hatlari", mats["mat_murekkep"], col_saft)


def k2_rota_ve_vurgu_olustur(
    mats: dict[str, bpy.types.Material],
    col_rota: bpy.types.Collection,
) -> list[bpy.types.Object]:
    z_k2 = 2 * KAT_ADIM + DOSEME_KALINLIK
    nesneler: list[bpy.types.Object] = []

    # 204 odasi K2 renginde hafif vurgu zemini
    bm_v = bmesh.new()
    kutu_ekle(bm_v, -0.50, 5.50, -6.35, -1.40, z_k2 + 0.006, z_k2 + 0.022)
    obj_v = bmesh_nesneye_cevir(bm_v, "oda_204_vurgu", mats["mat_oda_204_vurgu"], col_rota)
    if obj_v is not None:
        nesneler.append(obj_v)

    # Kesikli rota cizgisi (murekkep siyahi)
    bm_r = bmesh.new()
    z0 = z_k2 + 0.030
    z1 = z_k2 + 0.072
    yarim_gen = 0.145
    cizgi_uz = 0.72
    bosluk_uz = 0.34

    # Son segment ok basi icin biraz erken biter
    noktalar = [Vector((x, y, 0.0)) for x, y in K2_ROTA_NOKTALARI]
    for i in range(len(noktalar) - 1):
        p0 = noktalar[i]
        p1 = noktalar[i + 1]
        vec = p1 - p0
        uz = vec.length
        if uz < 1e-4:
            continue
        yon = vec.normalized()
        dik = Vector((-yon.y, yon.x, 0.0))
        bas_ofset = 0.36 if i == 0 else 0.0
        bit_ofset = 0.68 if i == len(noktalar) - 2 else 0.0
        cur = bas_ofset
        while cur < uz - bit_ofset:
            son = min(cur + cizgi_uz, uz - bit_ofset)
            if son - cur > 0.08:
                a = p0 + yon * cur
                b = p0 + yon * son
                pts = [
                    (a.x - dik.x * yarim_gen, a.y - dik.y * yarim_gen),
                    (b.x - dik.x * yarim_gen, b.y - dik.y * yarim_gen),
                    (b.x + dik.x * yarim_gen, b.y + dik.y * yarim_gen),
                    (a.x + dik.x * yarim_gen, a.y + dik.y * yarim_gen),
                ]
                prizma_2d_ekle(bm_r, pts, z0, z1)
            cur += cizgi_uz + bosluk_uz

    # Kose dolgulari (90 derece donuslerde temiz birlesim)
    for k in noktalar[1:-1]:
        silindir_ekle(bm_r, k.x, k.y, yarim_gen * 1.05, z0, z1, segment=16)

    # Baslangic isareti (asansor onu): dolu nokta + ince halka
    bx, by = K2_ROTA_NOKTALARI[0]
    silindir_ekle(bm_r, bx, by, 0.24, z0, z1 + 0.01, segment=24)
    halka_ekle(bm_r, bx, by, 0.38, 0.48, z0, z1, segment=28)

    # Bitis isareti (Oda 204): ok basi + hedef halkasi
    ex, ey = K2_ROTA_NOKTALARI[-1]
    son_yon = (noktalar[-1] - noktalar[-2]).normalized()
    son_dik = Vector((-son_yon.y, son_yon.x, 0.0))
    ok_uc = Vector((ex, ey, 0.0))
    ok_taban = ok_uc - son_yon * 0.62
    ok_pts = [
        (ok_uc.x, ok_uc.y),
        (ok_taban.x - son_dik.x * 0.38, ok_taban.y - son_dik.y * 0.38),
        (ok_taban.x + son_dik.x * 0.38, ok_taban.y + son_dik.y * 0.38),
    ]
    prizma_2d_ekle(bm_r, ok_pts, z0, z1 + 0.015)
    halka_ekle(bm_r, ex, ey - 0.52, 0.24, 0.36, z0, z1 + 0.01, segment=28)

    obj_r = bmesh_nesneye_cevir(bm_r, "rota_K2_204", mats["mat_murekkep"], col_rota)
    if obj_r is not None:
        nesneler.append(obj_r)

    return nesneler


# ---------------------------------------------------------------------------
# Kenar cizgisi (Freestyle + yedek geometrik kenar cizgisi)
# ---------------------------------------------------------------------------

def freestyle_kur(
    scene: bpy.types.Scene,
    col_haric: bpy.types.Collection,
) -> tuple[bool, object | None]:
    view_layer = bpy.context.view_layer
    if not (hasattr(scene.render, "use_freestyle") and hasattr(view_layer, "freestyle_settings")):
        return False, None
    try:
        scene.render.use_freestyle = True
        if hasattr(scene.render, "line_thickness_mode"):
            scene.render.line_thickness_mode = "ABSOLUTE"
        if hasattr(scene.render, "line_thickness"):
            scene.render.line_thickness = 1.25

        if hasattr(view_layer, "use_freestyle"):
            view_layer.use_freestyle = True
        fs = view_layer.freestyle_settings
        if hasattr(fs, "as_render_pass"):
            fs.as_render_pass = False
        if hasattr(fs, "crease_angle"):
            fs.crease_angle = math.radians(134.0)

        for ls in list(fs.linesets):
            fs.linesets.remove(ls)
        lineset = fs.linesets.new("MurekkepKenar")
        lineset.select_silhouette = True
        lineset.select_border = True
        lineset.select_crease = True
        if hasattr(lineset, "select_external_contour"):
            lineset.select_external_contour = True
        if hasattr(lineset, "select_edge_mark"):
            lineset.select_edge_mark = False
        if hasattr(lineset, "select_by_collection"):
            lineset.select_by_collection = True
            lineset.collection = col_haric
            if hasattr(lineset, "collection_negation"):
                lineset.collection_negation = "EXCLUSIVE"

        linestyle = lineset.linestyle
        r, g, b, _ = hex_to_linear(RENKLER["murekkep"])
        linestyle.color = (r, g, b)
        linestyle.alpha = 0.88
        linestyle.thickness = 1.20
        bilgi("Freestyle kenar cizgisi etkinlestirildi.")
        return True, linestyle
    except Exception as exc:
        bilgi(f"Uyari: Freestyle kurulamadi, geometrik yedek kullanilacak: {exc}")
        try:
            scene.render.use_freestyle = False
        except Exception:
            pass
        return False, None


def geometrik_kenar_yedek_ekle(
    nesneler: list[bpy.types.Object],
    mat_murekkep: bpy.types.Material,
    col_haric: bpy.types.Collection,
) -> list[bpy.types.Object]:
    """Freestyle yoksa bina mesh'lerinin keskin kenarlarina ince tel kopya ekler."""
    yedekler: list[bpy.types.Object] = []
    for obj in nesneler:
        if obj.type != "MESH":
            continue
        kopya = bpy.data.objects.new(f"kenar_{obj.name}", obj.data.copy())
        kopya.parent = obj.parent
        kopya.matrix_local = obj.matrix_local.copy()
        kopya.data.materials.clear()
        kopya.data.materials.append(mat_murekkep)
        mod = kopya.modifiers.new("Wireframe", "WIREFRAME")
        mod.thickness = 0.028
        mod.offset = 0.004
        mod.use_replace = True
        mod.use_even_offset = True
        nesne_ekle(kopya, col_haric)
        yedekler.append(kopya)
    return yedekler


# ---------------------------------------------------------------------------
# Kamera ve 2B koordinat projeksiyonu
# ---------------------------------------------------------------------------

def orto_kamera_olustur(
    ad: str,
    rot_deg: tuple[float, float, float],
    col_sahne: bpy.types.Collection,
) -> bpy.types.Object:
    cam_data = bpy.data.cameras.new(ad)
    cam_data.type = "ORTHO"
    cam_data.sensor_fit = "AUTO"
    cam_data.clip_start = 0.1
    cam_data.clip_end = 500.0
    cam_obj = bpy.data.objects.new(ad, cam_data)
    rot_euler = Euler(tuple(math.radians(a) for a in rot_deg), "XYZ")
    cam_obj.rotation_euler = rot_euler
    cam_obj.location = rot_euler.to_matrix() @ Vector((0.0, 0.0, 120.0))
    nesne_ekle(cam_obj, col_sahne)
    return cam_obj


def kamera_sigdir(
    cam_obj: bpy.types.Object,
    noktalar: list[tuple[float, float, float]],
    res_x: int,
    res_y: int,
    dolgu_x: float = 1.14,
    dolgu_y: float = 1.10,
) -> None:
    bpy.context.view_layer.update()
    inv = cam_obj.matrix_world.inverted()
    xs, ys, zs = [], [], []
    for p in noktalar:
        lp = inv @ Vector(p)
        xs.append(lp.x)
        ys.append(lp.y)
        zs.append(lp.z)
    cx = (min(xs) + max(xs)) * 0.5
    cy = (min(ys) + max(ys)) * 0.5
    # Kamera her zaman en yakin noktanin 80 m onunde dursun (clip kesmesin)
    cz = max(zs) + 80.0
    cam_obj.location += cam_obj.matrix_world.to_3x3() @ Vector((cx, cy, cz))

    span_x = (max(xs) - min(xs)) * dolgu_x
    span_y = (max(ys) - min(ys)) * dolgu_y
    aspect = res_x / res_y
    if res_x >= res_y:
        cam_obj.data.ortho_scale = max(span_x, span_y * aspect)
    else:
        cam_obj.data.ortho_scale = max(span_y, span_x / aspect)
    bpy.context.view_layer.update()


def kat_kose_noktalari(kat_indeks: int, ust_ek: float = 0.0) -> list[tuple[float, float, float]]:
    z0 = kat_indeks * KAT_ADIM
    z1 = z0 + DOSEME_KALINLIK + DUVAR_YUKSEKLIK + ust_ek
    return [
        (x, y, z)
        for x in (X_MIN - SERIT_TASMA, X_MAX + SERIT_TASMA)
        for y in (Y_MIN - SERIT_TASMA, Y_MAX + SERIT_TASMA)
        for z in (z0, z1)
    ]


def piksel_koordinati(
    scene: bpy.types.Scene,
    cam_obj: bpy.types.Object,
    dunya_nokta: tuple[float, float, float],
) -> list[float]:
    co = world_to_camera_view(scene, cam_obj, Vector(dunya_nokta))
    olcek = scene.render.resolution_percentage / 100.0
    w = scene.render.resolution_x * olcek
    h = scene.render.resolution_y * olcek
    return [round(co.x * w, 1), round((1.0 - co.y) * h, 1)]


def koordinatlari_topla(
    scene: bpy.types.Scene,
    cam_obj: bpy.types.Object,
    yalniz_kat: str | None = None,
    rota_ekle: bool = False,
) -> dict[str, list[float]]:
    bpy.context.view_layer.update()
    sonuc: dict[str, list[float]] = {}
    for kat in BINA_KATLAR:
        kod = kat["kod"]
        if yalniz_kat is not None and kod != yalniz_kat:
            continue
        z_taban = kat["indeks"] * KAT_ADIM
        z_serit = z_taban + DOSEME_KALINLIK * 0.5
        z_oda = z_taban + DOSEME_KALINLIK + 0.35

        # Etiket baglama noktasi: kameraya gore sag-ust (Kuzey-Dogu) doseme kosesi
        sonuc[f"kat_{kod}"] = piksel_koordinati(scene, cam_obj, (X_MAX + SERIT_TASMA, Y_MAX + SERIT_TASMA, z_serit))
        sonuc[f"kat_{kod}_sol"] = piksel_koordinati(scene, cam_obj, (X_MIN - SERIT_TASMA, Y_MIN - SERIT_TASMA, z_serit))

        # Asansor cekirdegi
        sonuc[f"asansor_{kod}"] = piksel_koordinati(scene, cam_obj, (ASANSOR_MERKEZ_X, ASANSOR_MERKEZ_Y, z_oda + 0.25))

        for oda_kod, oda_veri in kat["odalar"].items():
            if oda_kod not in ONEMLI_ODALAR and yalniz_kat is None:
                continue
            ox0, ox1, oy0, oy1 = oda_veri["kutu"]
            sonuc[f"oda_{oda_kod}"] = piksel_koordinati(scene, cam_obj, ((ox0 + ox1) * 0.5, (oy0 + oy1) * 0.5, z_oda))

        for ek_ad, (ex, ey) in kat["ek_noktalar"].items():
            sonuc[ek_ad] = piksel_koordinati(scene, cam_obj, (ex, ey, z_oda))

    # Ana 'asansor' anahtari (bina-kesit'te en ust acik K3, tek katta o kat)
    hedef_asansor = f"asansor_{yalniz_kat}" if yalniz_kat else "asansor_K3"
    if hedef_asansor in sonuc:
        sonuc["asansor"] = sonuc[hedef_asansor]

    if rota_ekle:
        z_rota = 2 * KAT_ADIM + DOSEME_KALINLIK + 0.08
        sonuc["rota_baslangic"] = piksel_koordinati(scene, cam_obj, (*K2_ROTA_NOKTALARI[0], z_rota))
        sonuc["rota_orta"] = piksel_koordinati(
            scene,
            cam_obj,
            ((K2_ROTA_NOKTALARI[1][0] + K2_ROTA_NOKTALARI[2][0]) * 0.5, KORIDOR_Y_ORTA, z_rota),
        )
        sonuc["rota_bitis"] = piksel_koordinati(scene, cam_obj, (*K2_ROTA_NOKTALARI[-1], z_rota))

    return sonuc


def gorunurluk_ayarla(nesneler: list[bpy.types.Object], gorunur: bool) -> None:
    for obj in nesneler:
        obj.hide_render = not gorunur
        obj.hide_viewport = not gorunur


# ---------------------------------------------------------------------------
# glTF (GLB) aktarimi
# ---------------------------------------------------------------------------

def glb_aktar(
    dosya_yolu: str,
    bina_nesneleri: list[bpy.types.Object],
) -> None:
    eklenti_ac_guvenli("io_scene_gltf2")
    if not hasattr(bpy.ops.export_scene, "gltf"):
        raise RuntimeError("bpy.ops.export_scene.gltf bulunamadi (io_scene_gltf2 eklentisi eksik).")

    for obj in bpy.data.objects:
        if not obj.hide_viewport:
            obj.select_set(False)
    for obj in bina_nesneleri:
        obj.hide_viewport = False
        obj.hide_render = False
    bpy.context.view_layer.update()
    for obj in bina_nesneleri:
        obj.select_set(True)
    if bina_nesneleri:
        bpy.context.view_layer.objects.active = bina_nesneleri[0]
    bpy.context.view_layer.update()

    try:
        bpy.ops.export_scene.gltf(
            filepath=dosya_yolu,
            export_format="GLB",
            use_selection=True,
            export_apply=True,
            export_yup=True,
            export_cameras=False,
            export_lights=False,
            export_animations=False,
        )
    except TypeError:
        bpy.ops.export_scene.gltf(
            filepath=dosya_yolu,
            export_format="GLB",
            use_selection=True,
            export_apply=True,
        )


# ---------------------------------------------------------------------------
# Ana akis
# ---------------------------------------------------------------------------

def main() -> None:
    args = argumanlari_oku()
    out_dir = os.path.abspath(args.out)
    os.makedirs(out_dir, exist_ok=True)
    bilgi(f"Cikti klasoru: {out_dir} | hizli={args.hizli} | Blender {bpy.app.version_string}")

    scene = sahneyi_temizle()
    render_ayarla(scene, args.hizli)

    col_sahne = koleksiyon_olustur("Sahne")
    col_bina = koleksiyon_olustur("Bina")
    col_haric = koleksiyon_olustur("FreestyleHaric")

    isik_ve_dunya_kur(scene, col_sahne)
    mats, ham_renkler = malzemeleri_kur()

    # 4 kati insa et
    kat_gruplari: dict[str, list[bpy.types.Object]] = {}
    tum_bina_meshleri: list[bpy.types.Object] = []
    glb_nesneleri: list[bpy.types.Object] = []

    for kat_veri in BINA_KATLAR:
        kod = kat_veri["kod"]
        col_kat = koleksiyon_olustur(f"Kat_{kod}", ust=col_bina)
        kok, parcalar = kat_insa_et(kat_veri, mats, col_kat)
        kat_gruplari[kod] = [kok] + parcalar
        tum_bina_meshleri.extend(parcalar)
        glb_nesneleri.extend([kok] + parcalar)

    # Dikey asansor saft hatlari (Freestyle haric, GLB dahil)
    saft_obj = asansor_saft_hatlari_olustur(mats, col_haric)
    saft_listesi = [saft_obj] if saft_obj is not None else []
    glb_nesneleri.extend(saft_listesi)

    # K2 rotasi ve 204 oda vurgusu (Freestyle haric, GLB haric)
    rota_nesneleri = k2_rota_ve_vurgu_olustur(mats, col_haric)

    # Freestyle veya yedek geometrik kenar cizgisi
    fs_aktif, linestyle = freestyle_kur(scene, col_haric)
    if not fs_aktif:
        yedekler = geometrik_kenar_yedek_ekle(tum_bina_meshleri, mats["mat_murekkep"], col_haric)
        for y in yedekler:
            if y.parent is not None:
                kod = y.parent.name.replace("kat_", "")
                if kod in kat_gruplari:
                    kat_gruplari[kod].append(y)

    koordinatlar: dict[str, dict[str, list[float]]] = {}

    # 1) bina-kesit.png (1600x1400) - 4 kat acilmis izometrik kesit
    for kod, liste in kat_gruplari.items():
        gorunurluk_ayarla(liste, True)
    gorunurluk_ayarla(saft_listesi, True)
    gorunurluk_ayarla(rota_nesneleri, False)

    scene.render.resolution_x = 1600
    scene.render.resolution_y = 1400
    if fs_aktif and linestyle is not None:
        scene.render.line_thickness = 1.25
        linestyle.thickness = 1.20

    cam_kesit = orto_kamera_olustur("CamKesit", (60.0, 0.0, 38.0), col_sahne)
    tum_koseler = []
    for i in range(4):
        tum_koseler.extend(kat_kose_noktalari(i, ust_ek=1.6 if i == 3 else 0.0))
    kamera_sigdir(cam_kesit, tum_koseler, 1600, 1400, dolgu_x=1.18, dolgu_y=1.10)
    scene.camera = cam_kesit
    koordinatlar["bina-kesit"] = koordinatlari_topla(scene, cam_kesit, yalniz_kat=None, rota_ekle=False)

    yol_kesit = os.path.join(out_dir, "bina-kesit.png")
    scene.render.filepath = yol_kesit
    bilgi("Render 1/3: bina-kesit.png (1600x1400)...")
    bpy.ops.render.render(write_still=True)

    # 2) kat-2-rota.png (1600x1000) - yalniz K2 + 204 rota
    for kod, liste in kat_gruplari.items():
        gorunurluk_ayarla(liste, kod == "K2")
    gorunurluk_ayarla(saft_listesi, False)
    gorunurluk_ayarla(rota_nesneleri, True)

    scene.render.resolution_x = 1600
    scene.render.resolution_y = 1000
    if fs_aktif and linestyle is not None:
        scene.render.line_thickness = 1.35
        linestyle.thickness = 1.30

    cam_k2 = orto_kamera_olustur("CamK2Rota", (36.0, 0.0, 26.0), col_sahne)
    kamera_sigdir(cam_k2, kat_kose_noktalari(2), 1600, 1000, dolgu_x=1.12, dolgu_y=1.12)
    scene.camera = cam_k2
    koordinatlar["kat-2-rota"] = koordinatlari_topla(scene, cam_k2, yalniz_kat="K2", rota_ekle=True)

    yol_k2 = os.path.join(out_dir, "kat-2-rota.png")
    scene.render.filepath = yol_k2
    bilgi("Render 2/3: kat-2-rota.png (1600x1000)...")
    bpy.ops.render.render(write_still=True)

    # 3) kat-2-rota-mobil.png (800x640) - mobil icin daha yakin ve dik cerceve
    scene.render.resolution_x = 800
    scene.render.resolution_y = 640
    if fs_aktif and linestyle is not None:
        scene.render.line_thickness = 0.95
        linestyle.thickness = 0.90

    cam_k2_mob = orto_kamera_olustur("CamK2RotaMobil", (30.0, 0.0, 18.0), col_sahne)
    kamera_sigdir(cam_k2_mob, kat_kose_noktalari(2), 800, 640, dolgu_x=1.05, dolgu_y=1.08)
    scene.camera = cam_k2_mob
    koordinatlar["kat-2-rota-mobil"] = koordinatlari_topla(scene, cam_k2_mob, yalniz_kat="K2", rota_ekle=True)

    yol_k2_mob = os.path.join(out_dir, "kat-2-rota-mobil.png")
    scene.render.filepath = yol_k2_mob
    bilgi("Render 3/3: kat-2-rota-mobil.png (800x640)...")
    bpy.ops.render.render(write_still=True)

    # 4) bina-kesit.json
    yol_json = os.path.join(out_dir, "bina-kesit.json")
    with open(yol_json, "w", encoding="utf-8") as f:
        json.dump(koordinatlar, f, ensure_ascii=False, indent=2)
    bilgi(f"Yazildi: {yol_json}")

    # 5) bina.glb (AO linkleri temizlenmis, rota/kamera/isik haric)
    glb_icin_ao_temizle(mats, ham_renkler)
    gorunurluk_ayarla(rota_nesneleri, False)
    yol_glb = os.path.join(out_dir, "bina.glb")
    bilgi("Aktariliyor: bina.glb...")
    glb_aktar(yol_glb, glb_nesneleri)

    # Cikti ozeti
    eksikler = []
    for yol in (yol_kesit, yol_k2, yol_k2_mob, yol_json, yol_glb):
        if os.path.isfile(yol):
            boyut_kb = os.path.getsize(yol) / 1024.0
            bilgi(f"TAMAM: {os.path.basename(yol)} ({boyut_kb:.1f} KB)")
        else:
            eksikler.append(yol)
    if eksikler:
        raise RuntimeError(f"Beklenen dosyalar olusmadi: {eksikler}")
    bilgi("Tum 5 dosya basariyla uretildi.")


if __name__ == "__main__":
    try:
        main()
    except Exception as exc:
        sys.stderr.write(f"\nHATA (bina.py): {exc}\n")
        traceback.print_exc()
        sys.exit(1)
