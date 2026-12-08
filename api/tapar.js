// Tapar partes de un CV de verdad. Vista previa: paginas a PNG con pdftoppm (PPM -> PNG con zlib).
// Tapado: MuPDF (mutool, paquete mupdf-tools) borra lo que hay debajo de cada caja; el resto sigue siendo texto.
const fs = require('fs');
const os = require('os');
const path = require('path');
const zlib = require('zlib');
const { spawn } = require('child_process');
const { PDFDocument } = require('pdf-lib');

const MAX_PAG = 10;
const fallo = (status, error) => Object.assign(new Error(error), { status });

// paginas del PDF como PPM (RGB), con limites de memoria y tiempo como en leercv.js
function rasterizar(pdf, dpi) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'tapar-'));
  return new Promise((ok, mal) => {
    const p = spawn('/usr/bin/prlimit', ['--as=700000000', '--cpu=20', '--nofile=64', '/usr/bin/pdftoppm', '-q', '-r', String(dpi), '-l', String(MAX_PAG), '-', path.join(dir, 'p')], { env: { PATH: '/usr/bin' }, stdio: ['pipe', 'ignore', 'ignore'] });
    const t = setTimeout(() => p.kill('SIGKILL'), 30000);
    p.stdin.on('error', () => {});
    p.stdin.end(pdf);
    p.on('error', mal);
    p.on('close', (code) => {
      clearTimeout(t);
      try {
        const fs2 = fs.readdirSync(dir).filter((f) => f.endsWith('.ppm')).sort((a, b) => Number(a.match(/(\d+)\.ppm$/)[1]) - Number(b.match(/(\d+)\.ppm$/)[1]));
        const pags = fs2.map((f) => ppm(fs.readFileSync(path.join(dir, f))));
        if (code !== 0 || !pags.length) throw fallo(400, 'No se ha podido leer el PDF');
        ok(pags);
      } catch (err) { mal(err.status ? err : fallo(400, 'No se ha podido leer el PDF')); } finally { fs.rmSync(dir, { recursive: true, force: true }); }
    });
  });
}
function ppm(b) {
  // P6\n<ancho> <alto>\n255\n<datos>
  const m = /^P6\s+(\d+)\s+(\d+)\s+255\s/.exec(b.subarray(0, 40).toString('latin1'));
  if (!m) throw fallo(400, 'No se ha podido leer el PDF');
  const w = Number(m[1]), h = Number(m[2]);
  return { w, h, px: b.subarray(m[0].length, m[0].length + w * h * 3) };
}
function png({ w, h, px }) {
  const fila = w * 3;
  const crudo = Buffer.alloc((fila + 1) * h);
  for (let y = 0; y < h; y++) px.copy(crudo, y * (fila + 1) + 1, y * fila, (y + 1) * fila);
  const trozo = (tipo, datos) => {
    const t = Buffer.from(tipo, 'latin1');
    const len = Buffer.alloc(4); len.writeUInt32BE(datos.length);
    const crc = Buffer.alloc(4); crc.writeUInt32BE(zlib.crc32(Buffer.concat([t, datos])));
    return Buffer.concat([len, t, datos, crc]);
  };
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(w, 0); ihdr.writeUInt32BE(h, 4); ihdr[8] = 8; ihdr[9] = 2;
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), trozo('IHDR', ihdr), trozo('IDAT', zlib.deflateSync(crudo, { level: 6 })), trozo('IEND', Buffer.alloc(0))]);
}

// para verlas en el panel: PNG pequenos
async function paginas(pdf) {
  return (await rasterizar(pdf, 60)).map((p) => ({ w: p.w, h: p.h, img: `data:image/png;base64,${png(p).toString('base64')}` }));
}

// cajas: [{ p, x, y, w, h }] en fracciones de la pagina (0 a 1).
// Redaccion real con MuPDF: quita el texto, las imagenes y los dibujos que hay debajo de cada caja y pone una caja
// negra; el resto del CV sigue siendo texto. Despues se vacian los metadatos del original.
function mutool(entrada, salida, cajas) {
  return new Promise((ok, mal) => {
    const p = spawn('/usr/bin/prlimit', ['--as=900000000', '--cpu=30', '--nofile=64', '/usr/bin/mutool', 'run', path.join(__dirname, 'tapar-mupdf.js'), entrada, salida, JSON.stringify(cajas)], { env: { PATH: '/usr/bin' }, stdio: ['ignore', 'ignore', 'pipe'] });
    let err = '';
    p.stderr.on('data', (d) => { if (err.length < 2000) err += d; });
    const t = setTimeout(() => p.kill('SIGKILL'), 40000);
    p.on('error', mal);
    p.on('close', (code) => { clearTimeout(t); code === 0 ? ok() : mal(fallo(400, 'No se ha podido tapar el PDF')); if (code !== 0) console.error('tapar:', err.trim().slice(0, 300)); });
  });
}
async function tapar(pdf, cajas) {
  if (!Array.isArray(cajas) || !cajas.length || cajas.length > 200) throw fallo(400, 'Marca al menos una zona');
  const limpias = cajas.map((c) => {
    const n = [c?.x, c?.y, c?.w, c?.h].map(Number);
    if (!Number.isInteger(c?.p) || c.p < 0 || c.p >= MAX_PAG || n.some((v) => !Number.isFinite(v) || v < 0 || v > 1)) throw fallo(400, 'Zona no válida');
    return { p: c.p, x: n[0], y: n[1], w: Math.min(n[2], 1 - n[0]), h: Math.min(n[3], 1 - n[1]) };
  });
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'tapar-'));
  try {
    fs.writeFileSync(path.join(dir, 'a.pdf'), pdf);
    await mutool(path.join(dir, 'a.pdf'), path.join(dir, 'b.pdf'), limpias);
    const doc = await PDFDocument.load(fs.readFileSync(path.join(dir, 'b.pdf')), { updateMetadata: false });
    doc.setTitle('CV'); doc.setAuthor(''); doc.setSubject(''); doc.setKeywords([]); doc.setProducer(''); doc.setCreator('');
    doc.catalog.delete(require('pdf-lib').PDFName.of('Metadata'));
    return Buffer.from(await doc.save({ useObjectStreams: true }));
  } finally { fs.rmSync(dir, { recursive: true, force: true }); }
}

module.exports = { paginas, tapar, MAX_PAG };
