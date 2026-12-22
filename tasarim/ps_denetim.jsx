// Gercek Photoshop'ta teslim PSD'lerini acar, Layer Comps'u uygular, goruntu ve olcumleri yazar.
// Kullanim: Photoshop.exe ps_denetim.jsx  (once asagidaki klasorleri kontrol et)
#target photoshop
(function () {
  var kok = Folder('~/Desktop/GA1_Final');
  var cik = Folder(kok + '/calisma/onizleme/ps'); if (!cik.exists) cik.create();
  var log = File(cik + '/sonuc.txt'); log.encoding = 'UTF8'; log.open('w');
  app.displayDialogs = DialogModes.NO;
  app.preferences.rulerUnits = Units.PIXELS;
  function png(doc, ad) {
    var k = doc.duplicate(ad, true), o = new ExportOptionsSaveForWeb();
    o.format = SaveDocumentType.PNG; o.PNG8 = false;
    if (k.height.as('px') > 3000) k.resizeImage(undefined, UnitValue(3000, 'px'));
    k.exportDocument(File(cik + '/' + ad + '.png'), ExportType.SAVEFORWEB, o); k.close(SaveOptions.DONOTSAVECHANGES);
  }
  var klasorler = kok.getFiles(function (f) { return f instanceof Folder && /^\d+-/.test(f.name); });
  var alt = klasorler[0].getFiles(function (f) { return f instanceof Folder; });
  for (var i = 0; i < alt.length; i++) {
    var psd = alt[i].getFiles('*.psd');
    for (var j = 0; j < psd.length; j++) {
      var ad = decodeURI(psd[j].name).replace('.psd', '');
      try {
        var d = app.open(psd[j]);
        log.writeln(ad + ': acildi ' + d.width.as('px') + 'x' + d.height.as('px') + ' ' + d.resolution + ' ppi, ' + d.mode + ', ust grup ' + d.layers.length + ', kilavuz ' + d.guides.length + ', comp ' + d.layerComps.length);
        png(d, ad);
        for (var c = 0; c < d.layerComps.length; c++) { d.layerComps[c].apply(); png(d, ad + '_' + d.layerComps[c].name); log.writeln('  comp uygulandi: ' + d.layerComps[c].name); }
        d.close(SaveOptions.DONOTSAVECHANGES);
      } catch (e) { log.writeln(ad + ': HATA ' + e); }
    }
  }
  log.writeln('BITTI'); log.close();
})();
