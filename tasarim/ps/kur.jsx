// Photoshop'ta belgeyi yerel katmanlarla kurar: sekil, yazi, Smart Object, grup, artboard, kilavuz, Layer Comps.
// Girdi: ayni klasordeki kur_is.txt; her satir bir plan klasoru (node ciz.js / belgeler.js -> cikti/ps/<ad>).
// Cikti: plan klasorunun iki ust klasorunde <ad>.psd ve JPG'ler; ayrinti kur_sonuc.txt
#target photoshop
(function () {
  var K = stringIDToTypeID, PX = K('pixelsUnit'), NO = DialogModes.NO;
  var burasi = File($.fileName).parent;
  var log = File(burasi + '/kur_sonuc.txt'); log.encoding = 'UTF8'; log.open('w');
  app.displayDialogs = NO; app.preferences.rulerUnits = Units.PIXELS; app.preferences.typeUnits = TypeUnits.PIXELS;

  function oku(f) { f.encoding = 'UTF8'; f.open('r'); var s = f.read(); f.close(); return s; }
  function hedef(sinif) { var r = new ActionReference(); r.putEnumerated(K(sinif || 'layer'), K('ordinal'), K('targetEnum')); return r; }
  function rgb(c) { var d = new ActionDescriptor(); d.putDouble(K('red'), c[0]); d.putDouble(K('grain'), c[1]); d.putDouble(K('blue'), c[2]); return d; }
  function duz(c) { var d = new ActionDescriptor(); d.putObject(K('color'), K('RGBColor'), rgb(c)); return d; }
  function al(anahtar) { var r = new ActionReference(); r.putProperty(K('property'), K(anahtar)); r.putEnumerated(K('layer'), K('ordinal'), K('targetEnum')); return executeActionGet(r); }
  function kimlik() { return al('layerID').getInteger(K('layerID')); }

  function sec(ids) {
    var d = new ActionDescriptor(), r = new ActionReference();
    for (var i = ids.length - 1; i >= 0; i--) r.putIdentifier(K('layer'), ids[i]);
    d.putReference(K('null'), r); d.putBoolean(K('makeVisible'), false); executeAction(K('select'), d, NO);
  }

  function ayarla(o) {
    // Photoshop ad ile saydamligi ayni komutta verince yalniz adi uygular; her ozellik ayri yazilir
    function yaz(doldur) { var d = new ActionDescriptor(), n = new ActionDescriptor(); d.putReference(K('null'), hedef()); doldur(n); d.putObject(K('to'), K('layer'), n); executeAction(K('set'), d, NO); }
    yaz(function (n) { n.putString(K('name'), o.ad); });
    if (o.o < 1) yaz(function (n) { n.putUnitDouble(K('opacity'), K('percentUnit'), o.o * 100); });
    if (o.renk) yaz(function (n) { n.putEnumerated(K('color'), K('color'), K(o.renk == 'yellow' ? 'yellowColor' : o.renk)); });
  }

  function gorunur(ids, acik) {
    if (!ids.length) return;
    var d = new ActionDescriptor(), l = new ActionList();
    for (var i = 0; i < ids.length; i++) { var r = new ActionReference(); r.putIdentifier(K('layer'), ids[i]); l.putReference(r); }
    d.putList(K('null'), l); executeAction(K(acik ? 'show' : 'hide'), d, NO);
  }

  function cizgiBicimi(o, dolgu) {
    var b = new ActionDescriptor(); b.putInteger(K('strokeStyleVersion'), 2);
    b.putBoolean(K('strokeEnabled'), !!o.s); b.putBoolean(K('fillEnabled'), !!dolgu);
    if (!o.s) return b;
    b.putUnitDouble(K('strokeStyleLineWidth'), PX, o.k);
    b.putEnumerated(K('strokeStyleLineCapType'), K('strokeStyleLineCapType'), K({ butt: 'strokeStyleButtCap', round: 'strokeStyleRoundCap', square: 'strokeStyleSquareCap' }[o.uc || 'butt']));
    b.putEnumerated(K('strokeStyleLineJoinType'), K('strokeStyleLineJoinType'), K({ miter: 'strokeStyleMiterJoin', round: 'strokeStyleRoundJoin', bevel: 'strokeStyleBevelJoin' }[o.bi || 'miter']));
    b.putEnumerated(K('strokeStyleLineAlignment'), K('strokeStyleLineAlignment'), K(o.t == 'k' ? 'strokeStyleAlignInside' : 'strokeStyleAlignCenter'));
    var l = new ActionList(); for (var i = 0; o.ks && i < o.ks.length; i++) l.putUnitDouble(K('noneUnit'), o.ks[i] / o.k); // kesik uzunlugu cizgi kalinligi cinsinden
    b.putList(K('strokeStyleLineDashSet'), l);
    b.putObject(K('strokeStyleContent'), K('solidColorLayer'), duz(o.s)); b.putDouble(K('strokeStyleResolution'), 72);
    return b;
  }

  function sekilYap(o, dolgu, bicim) {
    var d = new ActionDescriptor(), r = new ActionReference(), u = new ActionDescriptor();
    r.putClass(K('contentLayer')); d.putReference(K('null'), r);
    u.putObject(K('type'), K('solidColorLayer'), duz(dolgu || [255, 255, 255])); if (bicim) u.putObject(K('shape'), K('rectangle'), bicim);
    u.putObject(K('strokeStyle'), K('strokeStyle'), cizgiBicimi(o, dolgu)); d.putObject(K('using'), K('contentLayer'), u); executeAction(K('make'), d, NO);
  }

  function kutu(o) {
    var q = new ActionDescriptor(), k = ['topLeft', 'topRight', 'bottomRight', 'bottomLeft']; q.putInteger(K('unitValueQuadVersion'), 1);
    q.putUnitDouble(K('top'), PX, o.y); q.putUnitDouble(K('left'), PX, o.x); q.putUnitDouble(K('bottom'), PX, o.y + o.h); q.putUnitDouble(K('right'), PX, o.x + o.w);
    for (var i = 0; i < 4; i++) q.putUnitDouble(K(k[i]), PX, o.r[i]);
    sekilYap(o, o.d, q);
  }

  function cizgi(doc, o) {
    var p = new SubPathInfo(), n = []; p.closed = false; p.operation = ShapeOperation.SHAPEADD;
    for (var i = 0; i < o.n.length; i++) { var q = new PathPointInfo(); q.kind = PointKind.CORNERPOINT; q.anchor = q.leftDirection = q.rightDirection = o.n[i]; n.push(q); }
    p.entireSubPath = n; var yol = doc.pathItems.add('gecici_yol', [p]); yol.select(); sekilYap(o, null, null); yol.remove();
  }

  function yazi(doc, o) {
    var d = new ActionDescriptor(), r = new ActionReference(), t = new ActionDescriptor(), p = new ActionDescriptor(), s = new ActionDescriptor(), a = new ActionDescriptor(), n = o.m.length + 1;
    r.putClass(K('textLayer')); d.putReference(K('null'), r); t.putString(K('textKey'), o.m);
    p.putUnitDouble(K('horizontal'), K('percentUnit'), o.x / doc.width.value * 100); p.putUnitDouble(K('vertical'), K('percentUnit'), o.y / doc.height.value * 100);
    t.putObject(K('textClickPoint'), K('paint'), p); t.putEnumerated(K('antiAlias'), K('antiAliasType'), K('antiAliasSmooth'));
    s.putString(K('fontPostScriptName'), o.f == 'Bahnschrift' ? 'Bahnschrift-Regular' : o.f); s.putUnitDouble(K('size'), PX, o.b);
    s.putBoolean(K('autoLeading'), false); s.putUnitDouble(K('leading'), PX, o.sa); if (o.iz) s.putInteger(K('tracking'), o.iz); s.putObject(K('color'), K('RGBColor'), rgb(o.c));
    a.putEnumerated(K('align'), K('alignmentType'), K(o.hz));
    function aralik(ad, icerik) { var x = new ActionDescriptor(), l = new ActionList(); x.putInteger(K('from'), 0); x.putInteger(K('to'), n); x.putObject(K(ad), K(ad), icerik); l.putObject(K(ad + 'Range'), x); t.putList(K(ad + 'Range'), l); }
    aralik('textStyle', s); aralik('paragraphStyle', a); d.putObject(K('using'), K('textLayer'), t); executeAction(K('make'), d, NO);
  }

  function tasi(x, y) {
    if (!x && !y) return;
    var d = new ActionDescriptor(), o = new ActionDescriptor(); d.putReference(K('null'), hedef()); o.putUnitDouble(K('horizontal'), PX, x); o.putUnitDouble(K('vertical'), PX, y);
    d.putObject(K('to'), K('offset'), o); executeAction(K('move'), d, NO);
  }
  // Ayni kaynak ikinci kez gerekince kopyalanir; Smart Object kopyalari ayni kaynaga bagli kalir
  function kopya(doc, e) { var y = e.katman.duplicate(doc.activeLayer, ElementPlacement.PLACEBEFORE); doc.activeLayer = y; }

  // Piksel katmani "yerlestir" ile yeniden orneklenip bozulur; PNG acilip katmani birebir aktarilir
  function piksel(doc, b, o) {
    var e = b.png[o.png], yer;
    if (e) { kopya(doc, e); tasi(o.x - e.x, o.y - e.y); return; }
    var g = app.open(File(b.klasor + '/' + o.png)), w = g.width.value, h = g.height.value; g.activeLayer.duplicate(doc.activeLayer, ElementPlacement.PLACEBEFORE); g.close(SaveOptions.DONOTSAVECHANGES); app.activeDocument = doc;
    yer = doc.activeLayer.bounds; tasi(o.x - yer[0].value, o.y - yer[1].value); yer = doc.activeLayer.bounds;
    if (yer[2].value - yer[0].value != w || yer[3].value - yer[1].value != h || yer[0].value != o.x || yer[1].value != o.y) throw new Error('piksel katmani yerine oturmadi ' + yer + ' / ' + [o.x, o.y, w, h]);
    b.png[o.png] = { katman: doc.activeLayer, x: o.x, y: o.y };
  }

  // Smart Object'in kose noktalari: saydam kenarlardan bagimsiz gercek yeri ve olcusu
  function kose() { var l = al('smartObjectMore').getObjectValue(K('smartObjectMore')).getList(K('transform')); return [l.getDouble(0), l.getDouble(1), l.getDouble(4), l.getDouble(5)]; }
  // Perspektifli Smart Object: Photoshop'un donusum komutu betikten dort kose kabul etmiyor. Koseleri hazir katman
  // perspektif.psd'den (mockup.js) alinir, icerigi Photoshop'ta kurulan bilesenle degistirilir.
  function perspektifli(doc, b, o) {
    var g = app.open(File(b.klasor + '/perspektif.psd')), kat = null, y, d = new ActionDescriptor(), i;
    function bul(s) { for (var j = 0; j < s.layers.length; j++) { if (s.layers[j].typename == 'LayerSet') bul(s.layers[j]); else if (s.layers[j].name == o.ad) kat = s.layers[j]; } }
    bul(g); kat.duplicate(doc.activeLayer, ElementPlacement.PLACEBEFORE); g.close(SaveOptions.DONOTSAVECHANGES); app.activeDocument = doc;
    d.putPath(K('null'), b.dosya[o.k].dosya); executeAction(K('placedLayerReplaceContents'), d, NO);
    function uclar() { return al('smartObjectMore').getObjectValue(K('smartObjectMore')).getList(K('nonAffineTransform')); }
    y = uclar(); tasi(Math.round(o.q[0][0] - y.getDouble(0)), Math.round(o.q[0][1] - y.getDouble(1))); y = uclar();
    for (i = 0; i < 8; i++) if (Math.abs(y.getDouble(i) - o.q[i >> 1][i % 2]) > 1) throw new Error('perspektif kosesi tutmadi: ' + i + ' ' + y.getDouble(i));
  }
  function bilesen(doc, b, o) {
    if (o.q) return perspektifli(doc, b, o);
    var e = b.so[o.k], k;
    if (e) kopya(doc, e);
    else { var d = new ActionDescriptor(); d.putPath(K('null'), b.dosya[o.k].dosya); d.putEnumerated(K('freeTransformCenterState'), K('quadCenterState'), K('QCSAverage')); executeAction(K('placeEvent'), d, NO); }
    k = kose(); if (k[0] != Math.round(k[0]) || k[1] != Math.round(k[1])) throw new Error('Smart Object yarim piksele dustu ' + k);
    tasi(o.x - k[0], o.y - k[1]); k = kose();
    if (Math.abs(k[2] - k[0] - b.dosya[o.k].w) > 0.01 || Math.abs(k[3] - k[1] - b.dosya[o.k].h) > 0.01 || Math.abs(k[0] - o.x) > 0.01 || Math.abs(k[1] - o.y) > 0.01) throw new Error('Smart Object yerine oturmadi ' + k + ' / ' + [o.x, o.y, b.dosya[o.k].w, b.dosya[o.k].h]);
    if (!e) b.so[o.k] = { katman: doc.activeLayer };
  }

  function grupla(ids) {
    sec(ids); var d = new ActionDescriptor(), r = new ActionReference(); r.putClass(K('layerSection')); d.putReference(K('null'), r); d.putReference(K('from'), hedef());
    executeAction(K('make'), d, NO);
    // Panelde acik kalan gruba sonraki katmanlar da girer; her grup hemen kapatilir
    var k = new ActionDescriptor(), g = new ActionReference(); g.putProperty(K('property'), K('layerSectionExpanded')); g.putEnumerated(K('layer'), K('ordinal'), K('targetEnum'));
    k.putReference(K('null'), g); k.putBoolean(K('to'), false); executeAction(K('set'), k, NO);
  }

  function pano(p) {
    var d = new ActionDescriptor(), r = new ActionReference(), u = new ActionDescriptor(), a = new ActionDescriptor(); r.putClass(K('artboardSection')); d.putReference(K('null'), r);
    u.putString(K('name'), p.ad); d.putObject(K('using'), K('artboardSection'), u);
    a.putDouble(K('top'), 0); a.putDouble(K('left'), p.x); a.putDouble(K('bottom'), p.h); a.putDouble(K('right'), p.x + p.w); d.putObject(K('artboardRect'), K('classFloatRect'), a);
    executeAction(K('make'), d, NO); return kimlik();
  }

  // Ogeleri alttan uste kurar, dogrudan cocuklarin kimliklerini dondurur
  function kur(doc, agac, b) {
    var ids = [];
    for (var i = 0; i < agac.length; i++) {
      var o = agac[i];
      try {
        if (o.t == 'g') grupla(kur(doc, o.c, b));
        else if (o.t == 'k') kutu(o);
        else if (o.t == 'c') cizgi(doc, o);
        else if (o.t == 'y') yazi(doc, o);
        else if (o.t == 'p') piksel(doc, b, o);
        else if (o.t == 's') bilesen(doc, b, o);
        ayarla(o);
      } catch (e) { throw new Error((o.ad || '?') + ' (' + o.t + '): ' + e.message + (e.line ? ' [' + e.line + ']' : '')); }
      var id = kimlik(); ids.push(id); b.sayi++;
      if (o.gizli) b.gizli.push(id);
      if (o.comps) b.compli.push([id, ' ' + o.comps.join(' ') + ' ']);
    }
    return ids;
  }

  // Yeni belgeyle gelen bos katman; Photoshop onu ilk yaziya cevirmisse adi degismistir, o zaman dokunulmaz
  function bosKatman() { return [kimlik(), al('name').getString(K('name'))]; }
  function bosuSil(b) {
    var r = new ActionReference(), s = new ActionReference(), d = new ActionDescriptor(); r.putProperty(K('property'), K('name')); r.putIdentifier(K('layer'), b[0]);
    try { if (executeActionGet(r).getString(K('name')) != b[1]) return; } catch (e) { return; }
    s.putIdentifier(K('layer'), b[0]); d.putReference(K('null'), s); executeAction(K('delete'), d, NO);
  }

  function yeniBelge(ad, w, h) { return app.documents.add(UnitValue(w, 'px'), UnitValue(h, 'px'), 72, ad, NewDocumentMode.RGB, DocumentFill.TRANSPARENT, 1); }
  function bellek(klasor, dosya) { return { klasor: klasor, png: {}, so: {}, dosya: dosya, sayi: 0, gizli: [], compli: [] }; }
  // doc.saveAs "yuvalanmis gruplar" bilgi penceresinde takilir; ayni kayit eylemle penceresiz yapilir
  function kaydet(doc, dosya) {
    app.activeDocument = doc; var d = new ActionDescriptor(), b = new ActionDescriptor(); b.putBoolean(K('maximizeCompatibility'), true);
    d.putObject(K('as'), K('photoshop35Format'), b); d.putPath(K('in'), dosya); d.putBoolean(K('lowerCase'), true); executeAction(K('save'), d, NO);
  }
  // Belge kurulumu tek gecmis adiminda yapilir; her katman icin ayri adim tutmak bellegi sisirir
  function tekAdim(doc, is) { $.global.__is = is; $.global.__hata = null; doc.suspendHistory('Kurulum', 'try{$.global.__is()}catch(e){$.global.__hata=e}'); if ($.global.__hata) throw $.global.__hata; }

  function belge(klasor) {
    $.hiresTimer; var P = eval('(' + oku(File(klasor + '/plan.json')) + ')'), cikis = Folder(klasor).parent.parent, dosya = {}, k;
    for (k in P.bilesenler) {
      // Photoshop ortaya yerlestirir: tek sayili olcu yarim piksele duser ve kenar cizgisi silinir, tuval cifte tamamlanir
      var c = P.bilesenler[k]; c.w += c.w % 2; c.h += c.h % 2; var cd = yeniBelge(c.ad, c.w, c.h), cb = bellek(klasor, dosya), ilk = bosKatman();
      tekAdim(cd, function () { kur(cd, c.agac, cb); gorunur(cb.gizli, false); bosuSil(ilk); });
      dosya[k] = { dosya: File(klasor + '/' + c.ad + '.psd'), w: c.w, h: c.h }; kaydet(cd, dosya[k].dosya); cd.close(SaveOptions.DONOTSAVECHANGES);
    }
    var tBil = $.hiresTimer / 1e6, d = yeniBelge(P.ad, P.w, P.h), b = bellek(klasor, dosya), bos = bosKatman(), i, j;
    tekAdim(d, function () {
      var A = []; if (P.artboard) for (i = 0; i < P.panolar.length; i++) A.push(pano(P.panolar[i]));
      for (i = 0; i < P.panolar.length; i++) { if (P.artboard) sec([A[i]]); b.png = {}; kur(d, P.panolar[i].agac, b); }
      bosuSil(bos); gorunur(b.gizli, false);
      for (i = 0; i < P.panolar.length; i++) for (j = 0; P.panolar[i].kilavuz && j < P.panolar[i].kilavuz.length; j++) d.guides.add(Direction.VERTICAL, UnitValue(P.panolar[i].kilavuz[j], 'px'));
      function durum(ad) { var ac = [], kapa = []; for (var x = 0; x < b.compli.length; x++) (b.compli[x][1].indexOf(' ' + ad + ' ') >= 0 ? ac : kapa).push(b.compli[x][0]); gorunur(ac, true); gorunur(kapa, false); }
      if (P.comps && P.comps.length) {
        for (i = 0; i < P.comps.length; i++) { durum(P.comps[i]); d.layerComps.add(P.comps[i], '', false, false, true); }
        d.layerComps.getByName(P.comps[0]).apply();
      }
    });
    var tKur = $.hiresTimer / 1e6; kaydet(d, File(cikis + '/' + P.ad + '.psd')); var tKay = $.hiresTimer / 1e6;
    var birlesik = {};
    for (i = 0; P.jpgler && i < P.jpgler.length; i++) {
      var q = P.jpgler[i], p = P.panolar[q.pano], ck = q.comp || (P.comps && P.comps[0]) || '-';
      if (!birlesik[ck]) { app.activeDocument = d; if (q.comp) d.layerComps.getByName(q.comp).apply(); birlesik[ck] = d.duplicate('birlesik_' + ck, true); }
      app.activeDocument = birlesik[ck]; var y = birlesik[ck].duplicate('kirpik', true); y.crop([UnitValue(p.x, 'px'), UnitValue(0, 'px'), UnitValue(p.x + p.w, 'px'), UnitValue(p.h, 'px')]); y.flatten();
      var js = new JPEGSaveOptions(); js.quality = 12; js.embedColorProfile = true; y.saveAs(File(cikis + '/' + q.ad), js, true, Extension.LOWERCASE); y.close(SaveOptions.DONOTSAVECHANGES);
    }
    for (k in birlesik) birlesik[k].close(SaveOptions.DONOTSAVECHANGES);
    d.close(SaveOptions.DONOTSAVECHANGES); app.purge(PurgeTarget.ALLCACHES);
    return P.ad + ': ' + b.sayi + ' oge | bilesen ' + tBil.toFixed(1) + ' sn, kurulum ' + tKur.toFixed(1) + ' sn, kayit ' + tKay.toFixed(1) + ' sn, jpg ' + ($.hiresTimer / 1e6).toFixed(1) + ' sn';
  }

  var acik = app.documents.length, isler = oku(File(burasi + '/kur_is.txt')).replace(/^\uFEFF/, '').split(/[\r\n]+/), sonuc = [];
  for (var n = 0; n < isler.length; n++) {
    if (!isler[n]) continue;
    try { sonuc.push(belge(isler[n])); } catch (e) { while (app.documents.length > acik) app.activeDocument.close(SaveOptions.DONOTSAVECHANGES); sonuc.push('HATA ' + isler[n] + ' ' + e.message + ' [' + e.line + ']'); }
    log.writeln(sonuc[sonuc.length - 1]);
  }
  log.writeln('BITTI'); log.close();
  return sonuc.join('\n');
})();
