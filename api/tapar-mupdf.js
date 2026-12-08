// Script de MuPDF (no de Node): mutool run tapar-mupdf.js entrada.pdf salida.pdf <cajas JSON>. Lo llama tapar.js.
// Borra de verdad lo que hay debajo de cada caja (texto, imagen y dibujo) y deja el resto del PDF como estaba.
var a = scriptArgs;
var doc = Document.openDocument(a[0], "application/pdf");
var cajas = JSON.parse(a[2]);
var n = doc.countPages();
for (var i = 0; i < n; i++) {
  var mias = cajas.filter(function (c) { return c.p === i; });
  if (!mias.length) continue;
  var pag = doc.loadPage(i);
  var b = pag.getBounds();
  var W = b[2] - b[0], H = b[3] - b[1];
  mias.forEach(function (c) {
    var r = pag.createAnnotation("Redact");
    r.setRect([b[0] + c.x * W, b[1] + c.y * H, b[0] + (c.x + c.w) * W, b[1] + (c.y + c.h) * H]);
  });
  pag.applyRedactions(true, 2); // caja negra; imagenes: quitar solo los pixeles tapados
}
doc.save(a[1], "garbage=4,compress,sanitize");
