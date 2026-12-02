// Inscripciones y solicitudes guardadas en ficheros JSONL (una linea por registro), fuera del root web.
// Ficheros planos, sin base de datos; vale de sobra para cientos de inscritos de un congreso.
const fs = require('fs');
const path = require('path');

// por defecto, carpeta hermana del repo: fly-grow-sabadell -> fly-grow-sabadell-data (staging tiene la suya)
const REPO = path.join(__dirname, '..');
const DATA_DIR = process.env.DATA_DIR || path.join(REPO, '..', `${path.basename(REPO)}-data`);
fs.mkdirSync(DATA_DIR, { recursive: true, mode: 0o700 });

const file = (name) => path.join(DATA_DIR, `${name}.jsonl`);

function append(name, obj) {
  fs.appendFileSync(file(name), JSON.stringify({ fecha: new Date().toISOString(), ...obj }) + '\n', { mode: 0o600 });
}

function readAll(name) {
  if (!fs.existsSync(file(name))) return [];
  return fs.readFileSync(file(name), 'utf8').split('\n').filter(Boolean).map((l) => JSON.parse(l));
}

// una persona por email: si se inscribe dos veces, cuenta la ultima version de sus datos y la primera fecha
function inscritos() {
  const byEmail = new Map();
  for (const r of readAll('inscripciones')) {
    const k = r.email.trim().toLowerCase();
    const prev = byEmail.get(k);
    byEmail.set(k, { ...r, fecha: prev ? prev.fecha : r.fecha });
  }
  return [...byEmail.values()];
}

// reescribe un fichero entero (para vaciar la cola de avisos ya reenviados)
function rewrite(name, rows) {
  // a un temporal y renombrar: un corte a medias no deja el fichero roto
  fs.writeFileSync(`${file(name)}.tmp`, rows.map((r) => JSON.stringify(r) + '\n').join(''), { mode: 0o600 });
  fs.renameSync(`${file(name)}.tmp`, file(name));
}

// derecho de supresion: quita a una persona de las inscripciones y de los correos ya enviados
function borrarInscrito(email) {
  const k = String(email).trim().toLowerCase();
  let n = 0;
  for (const f of ['inscripciones', 'enviados']) {
    const filas = readAll(f);
    const quedan = filas.filter((r) => r.email.trim().toLowerCase() !== k);
    if (quedan.length !== filas.length) { n += filas.length - quedan.length; rewrite(f, quedan); }
  }
  const cola = readAll('avisos-pendientes');
  const sigue = cola.filter((p) => String(p.payload?.to).trim().toLowerCase() !== k);
  if (sigue.length !== cola.length) rewrite('avisos-pendientes', sigue);
  return n;
}

// codigo personal de invitacion: corto, estable para el mismo email y no revela el email
const crypto = require('crypto');
const codigo = (email) => crypto.createHash('sha256').update(`fyg2027:${String(email).trim().toLowerCase()}`).digest('hex').slice(0, 7);

// ranking de invitaciones: cuantos inscritos llegaron con el enlace de cada persona
function referidos() {
  const lista = inscritos();
  const porCodigo = new Map(lista.map((r) => [codigo(r.email), r]));
  const cuenta = new Map();
  for (const r of lista) {
    if (r.ref && porCodigo.has(r.ref) && r.ref !== codigo(r.email)) cuenta.set(r.ref, (cuenta.get(r.ref) || 0) + 1);
  }
  return [...cuenta].map(([c, n]) => ({ nombre: porCodigo.get(c).nombre, email: porCodigo.get(c).email, codigo: c, invitados: n }))
    .sort((a, b) => b.invitados - a.invitados);
}

module.exports = { DATA_DIR, append, readAll, rewrite, borrarInscrito, inscritos, codigo, referidos };
