// Entrevistas Express: perfiles y CV de estudiantes, empresas que los consultan y revision de la organizacion.
// MariaDB local (solo socket). Conexion y clave de los CV en DATA_DIR/db.env (600).
// - Todo cuelga de una edicion (tabla ediciones): fechas y nombre se cambian en el panel, no aqui.
// - Estudiante y empresa entran con un enlace a su correo. El codigo va tras la # (no llega a los logs) y en la base solo hay su hash.
//   Al abrirlo se cambia por una cookie de sesion (HttpOnly) para que ese dispositivo quede dentro.
// - Un perfil pasa por: borrador > pendiente > aprobado (o "cambios", con motivo). Si cambia el contenido vuelve a pendiente.
// - Una empresa solo ve perfiles aprobados que la han aceptado (uno a uno, o "auto" para las que se confirman tarde).
// - Una ficha por empresa: entra sola desde el formulario de /empresas/ y con entrevistas = 1 la ven los estudiantes y puede entrar.
// - CV cifrados (AES-256-GCM). Cada apertura queda en accesos. En ediciones.borrado se elimina todo (purgar, tarea diaria).
const crypto = require('crypto');
const path = require('path');
const store = require('./store');
const correos = require('./emails');
const { sendWithRetry } = require('./mailer');
const { leerCv } = require('./leercv');
const evento = require('./evento');

try { process.loadEnvFile(path.join(store.DATA_DIR, 'db.env')); } catch { /* sin db.env: estas rutas dan 503, el resto de la API sigue */ }

const CONSENT_VERSION = '2026-12-3';
const SESION_DIAS = 60;
const CV_MAX = 4 * 1024 * 1024;
const ENLACE_DIAS = 7;
const ENLACES_DIA = Number(process.env.ENLACES_DIA || 60); // protege el cupo diario de Resend (100)
const BASE = process.env.PUBLIC_URL || 'https://flyandgrow.es';
const FROM_EMAIL = process.env.FROM_EMAIL || 'Fly & Grow <onboarding@resend.dev>';
const REPLY_TO_EMAIL = process.env.REPLY_TO_EMAIL || (process.env.NOTIFY_EMAIL || '1707653@uab.cat').split(',')[0].trim();
const BUSCA = ['practicas', 'empleo', 'ambas'];
const CURSOS = ['1', '2', '3', '4', 'master', 'titulado'];
const AREAS = ['operaciones', 'aeropuertos', 'navegacion', 'mantenimiento', 'comercial', 'logistica', 'calidad', 'datos'];
const INGLES = ['', 'A2', 'B1', 'B2', 'C1', 'C2'];

const EMAIL_UAB = /^[a-z0-9._%+-]+@([a-z0-9-]+\.)*uab\.cat$/;
const LINKEDIN = () => !!(process.env.LINKEDIN_CLIENT_ID && process.env.LINKEDIN_CLIENT_SECRET);
const LI_VUELTA = `${BASE}/api/entrevistas/linkedin/vuelta`;
const hoy = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Madrid' }).format(new Date());
const sha = (s) => crypto.createHash('sha256').update(s).digest('hex');
const nuevoToken = () => crypto.randomBytes(32).toString('hex');
const fallo = (status, error) => Object.assign(new Error(error), { status });

// ---------- base de datos ----------
const TABLAS = [
  `CREATE TABLE IF NOT EXISTS ediciones (
    id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    nombre VARCHAR(80) NOT NULL,
    fecha DATE NOT NULL, cierre DATE NOT NULL, elegir DATE NOT NULL, borrado DATE NOT NULL,
    activa TINYINT(1) NOT NULL DEFAULT 0) ENGINE=InnoDB`,
  `INSERT INTO ediciones (nombre, fecha, cierre, elegir, borrado, activa)
    SELECT 'Fly & Grow Sabadell 2027', '2027-05-05', '2027-04-25', '2027-05-03', '2027-06-05', 1
    FROM DUAL WHERE NOT EXISTS (SELECT 1 FROM ediciones)`,
  `CREATE TABLE IF NOT EXISTS candidatos (
    id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    edicion_id INT UNSIGNED NOT NULL,
    email VARCHAR(200) NOT NULL,
    lang CHAR(2) NOT NULL DEFAULT 'es',
    token_hash CHAR(64) NULL UNIQUE, token_exp DATETIME NULL, enlace_en DATETIME NULL,
    nombre VARCHAR(120) NULL, grado VARCHAR(160) NULL, curso VARCHAR(40) NULL, busca VARCHAR(40) NULL,
    areas VARCHAR(200) NOT NULL DEFAULT '', ingles VARCHAR(4) NOT NULL DEFAULT '', idiomas VARCHAR(160) NOT NULL DEFAULT '',
    detalle MEDIUMTEXT NULL,
    presentacion VARCHAR(1200) NULL, linkedin VARCHAR(200) NULL,
    cv MEDIUMBLOB NULL, cv_en DATETIME NULL,
    auto TINYINT(1) NOT NULL DEFAULT 0,
    estado ENUM('borrador','pendiente','aprobado','cambios') NOT NULL DEFAULT 'borrador',
    version INT UNSIGNED NOT NULL DEFAULT 0,
    motivo VARCHAR(600) NULL, revisado_por VARCHAR(40) NULL, revisado_en DATETIME NULL,
    consent_en DATETIME NULL, consent_version VARCHAR(20) NULL,
    creado_en DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    UNIQUE KEY edicion_email (edicion_id, email),
    FOREIGN KEY (edicion_id) REFERENCES ediciones(id)) ENGINE=InnoDB`,
  `CREATE TABLE IF NOT EXISTS empresas (
    id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    edicion_id INT UNSIGNED NOT NULL,
    nombre VARCHAR(120) NOT NULL, contacto VARCHAR(120) NOT NULL DEFAULT '', email VARCHAR(200) NOT NULL, lang CHAR(2) NOT NULL DEFAULT 'es',
    estado ENUM('solicitud','hablando','confirmada','descartada') NOT NULL DEFAULT 'solicitud',
    paquete VARCHAR(40) NOT NULL DEFAULT '', mensaje VARCHAR(2000) NOT NULL DEFAULT '', notas VARCHAR(2000) NOT NULL DEFAULT '',
    entrevistas TINYINT(1) NOT NULL DEFAULT 0,
    pago ENUM('pendiente','facturado','pagado') NOT NULL DEFAULT 'pendiente',
    logistica MEDIUMTEXT NULL, logo MEDIUMBLOB NULL, logo_tipo VARCHAR(4) NULL, logo_en DATETIME NULL,
    descripcion VARCHAR(600) NOT NULL DEFAULT '', oferta VARCHAR(600) NOT NULL DEFAULT '', web VARCHAR(200) NOT NULL DEFAULT '',
    token_hash CHAR(64) NULL UNIQUE, enlace_en DATETIME NULL,
    aceptado_en DATETIME NULL,
    creado_en DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (edicion_id) REFERENCES ediciones(id)) ENGINE=InnoDB`,
  // solicitudes de la web ya pasadas a empresas (para no repetirlas si luego se borra la ficha)
  `CREATE TABLE IF NOT EXISTS importadas (origen CHAR(64) PRIMARY KEY) ENGINE=InnoDB`,
  `CREATE TABLE IF NOT EXISTS marcas (
    empresa_id INT UNSIGNED NOT NULL, candidato_id INT UNSIGNED NOT NULL,
    fecha DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (empresa_id, candidato_id),
    FOREIGN KEY (empresa_id) REFERENCES empresas(id) ON DELETE CASCADE,
    FOREIGN KEY (candidato_id) REFERENCES candidatos(id) ON DELETE CASCADE) ENGINE=InnoDB`,
  // si = 1: el estudiante la ha elegido; si = 0: la ha quitado (cuenta cuando tiene auto = 1)
  `CREATE TABLE IF NOT EXISTS elecciones (
    candidato_id INT UNSIGNED NOT NULL, empresa_id INT UNSIGNED NOT NULL, si TINYINT(1) NOT NULL,
    fecha DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (candidato_id, empresa_id),
    FOREIGN KEY (empresa_id) REFERENCES empresas(id) ON DELETE CASCADE,
    FOREIGN KEY (candidato_id) REFERENCES candidatos(id) ON DELETE CASCADE) ENGINE=InnoDB`,
  `CREATE TABLE IF NOT EXISTS sesiones (
    token_hash CHAR(64) PRIMARY KEY,
    candidato_id INT UNSIGNED NULL, empresa_id INT UNSIGNED NULL,
    exp DATETIME NOT NULL,
    FOREIGN KEY (candidato_id) REFERENCES candidatos(id) ON DELETE CASCADE,
    FOREIGN KEY (empresa_id) REFERENCES empresas(id) ON DELETE CASCADE) ENGINE=InnoDB`,
  // quien abre cada CV (empresa u organizacion). Guarda el nombre para que conste aunque se borre la empresa
  `CREATE TABLE IF NOT EXISTS accesos (
    id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    empresa VARCHAR(120) NOT NULL, candidato_id INT UNSIGNED NOT NULL, usuario VARCHAR(40) NULL,
    fecha DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (candidato_id) REFERENCES candidatos(id) ON DELETE CASCADE) ENGINE=InnoDB`,
  'ALTER TABLE candidatos ADD COLUMN IF NOT EXISTS linkedin_sub VARCHAR(80) NULL',
  'ALTER TABLE sesiones ADD COLUMN IF NOT EXISTS recordada TINYINT(1) NOT NULL DEFAULT 0',
  ...evento.TABLAS,
];

let pool;
let listo;
async function q(sql, params = []) {
  if (!process.env.DB_NAME || !/^[0-9a-f]{64}$/.test(process.env.CV_KEY || '')) throw fallo(503, 'Servicio no disponible');
  pool ||= require('mysql2/promise').createPool({
    socketPath: process.env.DB_SOCKET, user: process.env.DB_USER, password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME, connectionLimit: 5, timezone: 'Z', dateStrings: ['DATE'],
  });
  listo ||= (async () => { for (const t of TABLAS) await pool.query(t); })();
  try { await listo; } catch (err) { listo = null; throw err; }
  return (await pool.execute(sql, params))[0];
}
const cerrar = async () => { if (pool) await pool.end(); pool = listo = null; };
const edicionActiva = async () => (await q('SELECT * FROM ediciones WHERE activa = 1 LIMIT 1'))[0];

// ---------- cifrado de los CV: iv(12) + tag(16) + datos, atado al id del candidato ----------
const clave = () => Buffer.from(process.env.CV_KEY, 'hex');
function cifrar(buf, id) {
  const iv = crypto.randomBytes(12);
  const c = crypto.createCipheriv('aes-256-gcm', clave(), iv).setAAD(Buffer.from(String(id)));
  const datos = Buffer.concat([c.update(buf), c.final()]);
  return Buffer.concat([iv, c.getAuthTag(), datos]);
}
function descifrar(buf, id) {
  const d = crypto.createDecipheriv('aes-256-gcm', clave(), buf.subarray(0, 12)).setAAD(Buffer.from(String(id)));
  d.setAuthTag(buf.subarray(12, 28));
  return Buffer.concat([d.update(buf.subarray(28)), d.final()]);
}

// ---------- utilidades ----------
function leer(req, max) {
  return new Promise((resolve, reject) => {
    const trozos = [];
    let n = 0;
    req.on('data', (t) => {
      n += t.length;
      if (n <= max) return trozos.push(t);
      req.pause();
      reject(fallo(413, 'Archivo demasiado grande'));
    });
    req.on('end', () => resolve(Buffer.concat(trozos)));
    req.on('error', reject);
  });
}
async function leerJson(req) {
  const b = await leer(req, 40_000);
  let o;
  try { o = JSON.parse(b.toString('utf8')); } catch { throw fallo(400, 'JSON invalido'); }
  if (!o || typeof o !== 'object') throw fallo(400, 'JSON invalido');
  return o;
}
const texto = (v, max, obligatorio = true) => {
  const s = typeof v === 'string' ? v.trim() : '';
  // los saltos de linea solo valen en campos largos
  if (s.length > max || (obligatorio && !s) || /[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/.test(s) || (max <= 200 && /[\r\n\t]/.test(s))) throw fallo(400, 'Faltan campos o son invalidos');
  return s;
};
const token = (req) => {
  const m = /^Bearer ([a-f0-9]{64})$/.exec(req.headers.authorization || '');
  if (!m) throw fallo(401, 'Enlace no valido');
  return sha(m[1]);
};
const correoOk = (s) => /^[^\s@<>"']+@[^\s@<>"']+\.[^\s@<>"']+$/.test(s);
const webOk = (s) => !s || /^https?:\/\/[^\s"'<>]+$/i.test(s);
const idDe = (v) => Number.parseInt(v, 10) || 0;

// enlace (cabecera Authorization) o cookie de sesion. tipo: candidato | empresa
const COOKIE = { candidato: 'fyg_e', empresa: 'fyg_m' };
function cookie(req, tipo, vuelta = false) {
  // la cookie viaja sola: que otra web no pueda hacer cambios con ella
  const origen = req.headers['sec-fetch-site'];
  if (!vuelta && origen && origen !== 'same-origin' && origen !== 'none') return null;
  const m = new RegExp(`(?:^|;\\s*)${COOKIE[tipo]}=([a-f0-9]{64})(?:;|$)`).exec(req.headers.cookie || '');
  return m ? sha(m[1]) : null;
}
async function quien(req, tipo) {
  if (!req.headers.authorization) {
    const h = cookie(req, tipo);
    const [x] = h ? await q(`SELECT ${tipo}_id AS id FROM sesiones WHERE token_hash = ? AND exp > UTC_TIMESTAMP() AND ${tipo}_id IS NOT NULL`, [h]) : [];
    if (!x) throw fallo(401, 'Enlace no valido');
    return x.id;
  }
  const [x] = tipo === 'candidato'
    ? await q('SELECT id FROM candidatos WHERE token_hash = ? AND token_exp > UTC_TIMESTAMP()', [token(req)])
    : await q('SELECT id FROM empresas WHERE token_hash = ?', [token(req)]);
  if (!x) throw fallo(401, 'Enlace no valido');
  return x.id;
}
async function candidato(req) {
  const [c] = await q(`SELECT id, edicion_id, email, lang, nombre, grado, curso, busca, areas, ingles, idiomas, detalle, presentacion, linkedin,
    auto, estado, motivo, cv_en, consent_en, linkedin_sub IS NOT NULL AS li FROM candidatos WHERE id = ?`, [await quien(req, 'candidato')]);
  if (!c) throw fallo(401, 'Enlace no valido');
  const [ed] = await q('SELECT * FROM ediciones WHERE id = ?', [c.edicion_id]);
  if (hoy() >= ed.borrado) throw fallo(401, 'Enlace no valido');
  return { c, ed };
}
async function empresa(req, aceptada = true) {
  const [e] = await q(`SELECT id, edicion_id, nombre, descripcion, oferta, web, aceptado_en, entrevistas, paquete, pago, logistica, logo_en
    FROM empresas WHERE id = ? AND estado = 'confirmada'`, [await quien(req, 'empresa')]);
  if (!e) throw fallo(401, 'Enlace no valido');
  const [ed] = await q('SELECT * FROM ediciones WHERE id = ?', [e.edicion_id]);
  if (hoy() >= ed.borrado) throw fallo(401, 'Enlace no valido');
  if (aceptada && !e.entrevistas) throw fallo(403, 'Sin entrevistas');
  if (aceptada && !e.aceptado_en) throw fallo(403, 'Faltan aceptar las condiciones');
  return { e, ed };
}
// sin dias: cookie de sesion (se borra al cerrar el navegador). Solo se alarga si la persona pide que se recuerde el dispositivo
const ponerCookie = (res, tipo, valor, dias) => res.setHeader('Set-Cookie', `${COOKIE[tipo]}=${valor}; Path=/api/entrevistas; ${dias === null ? '' : `Max-Age=${dias * 86400}; `}HttpOnly; Secure; SameSite=Lax`);
async function nuevaSesion(res, tipo, id) {
  const t = nuevoToken();
  await q(`INSERT INTO sesiones (token_hash, ${tipo}_id, exp) VALUES (?, ?, UTC_TIMESTAMP() + INTERVAL 1 DAY)`, [sha(t), id]);
  ponerCookie(res, tipo, t, null);
}
async function abrirSesion(req, res, tipo) {
  token(req); // solo se abre desde el enlace del correo
  const { c, e } = tipo === 'candidato' ? await candidato(req) : await empresa(req, false);
  await nuevaSesion(res, tipo, (c || e).id);
  return { ok: true };
}
// "recordar este dispositivo": lo pide la persona. Cambia el codigo de la sesion
async function recordarSesion(req, res, tipo) {
  const h = cookie(req, tipo);
  const id = await quien(req, tipo);
  if (!h) throw fallo(401, 'Sin sesion');
  const t = nuevoToken();
  await q(`UPDATE sesiones SET token_hash = ?, recordada = 1, exp = UTC_TIMESTAMP() + INTERVAL ${SESION_DIAS} DAY WHERE token_hash = ? AND ${tipo}_id = ?`, [sha(t), h, id]);
  ponerCookie(res, tipo, t, SESION_DIAS);
  return { ok: true };
}
async function recordada(req, tipo) {
  const h = cookie(req, tipo);
  return h ? !!(await q('SELECT recordada FROM sesiones WHERE token_hash = ?', [h]))[0]?.recordada : false;
}
async function cerrarSesion(req, res, url, tipo) {
  if (url.searchParams.get('todas')) {
    const id = await quien(req, tipo);
    await q(`DELETE FROM sesiones WHERE ${tipo}_id = ?`, [id]);
    await q(`UPDATE ${tipo === 'candidato' ? 'candidatos' : 'empresas'} SET token_hash = NULL WHERE id = ?`, [id]); // y los enlaces que queden en el correo
  } else {
    const h = cookie(req, tipo);
    if (h) await q('DELETE FROM sesiones WHERE token_hash = ?', [h]);
  }
  ponerCookie(res, tipo, '', 0);
  return { ok: true };
}
// quien tiene que corregir algo puede hacerlo despues del cierre
const editable = (c, ed) => hoy() <= ed.cierre || (c.estado === 'cambios' && hoy() <= ed.elegir);

// candidatos va como c y empresas como e; la empresa es de la misma edicion
const ACEPTA = `COALESCE((SELECT x.si FROM elecciones x WHERE x.candidato_id = c.id AND x.empresa_id = e.id), c.auto) = 1`;
const VISIBLE = `e.entrevistas = 1 AND e.estado = 'confirmada' AND c.edicion_id = e.edicion_id AND c.consent_en IS NOT NULL AND c.cv IS NOT NULL AND c.estado = 'aprobado' AND ${ACEPTA}`;

// limite por IP en memoria. Amplio porque todo el campus puede salir por la misma IP
const porIp = new Map();
setInterval(() => porIp.clear(), 3600_000).unref();
function limite(req, max = 40) {
  const ip = String(req.headers['x-forwarded-for'] || '').split(',').pop().trim();
  const n = (porIp.get(ip) || 0) + 1;
  porIp.set(ip, n);
  if (n > max) throw fallo(429, 'Demasiadas solicitudes');
}

function mandarCv(res, fila, nombre) {
  const pdf = descifrar(fila.cv, fila.id);
  res.writeHead(200, {
    'Content-Type': 'application/pdf', 'Content-Length': pdf.length, 'Cache-Control': 'no-store',
    'X-Content-Type-Options': 'nosniff', 'Content-Disposition': `attachment; filename="${nombre}"`,
  });
  res.end(pdf);
}
const mandar = (to, m) => sendWithRetry({ from: FROM_EMAIL, to, reply_to: REPLY_TO_EMAIL, ...m });
const urlEstudiante = (lang, t = '') => `${BASE}/entrevistas/${lang === 'ca' ? '?l=ca' : ''}${t ? `#${t}` : ''}`;
const urlEmpresa = (lang, t) => `${BASE}/entrevistas/empresa/${lang === 'ca' ? '?l=ca' : ''}#${t}`;

async function enlaceEstudiante(c) {
  const t = nuevoToken();
  await q(`UPDATE candidatos SET token_hash = ?, token_exp = UTC_TIMESTAMP() + INTERVAL ${ENLACE_DIAS} DAY WHERE id = ?`, [sha(t), c.id]);
  return urlEstudiante(c.lang, t);
}
// crea un acceso nuevo (el anterior deja de valer) y lo manda por correo
async function accesoEmpresa(id) {
  const [e] = await q("SELECT e.id, e.nombre, e.email, e.lang, e.entrevistas, d.nombre AS edicion, d.fecha FROM empresas e JOIN ediciones d ON d.id = e.edicion_id WHERE e.id = ? AND e.estado = 'confirmada'", [id]);
  if (!e) throw fallo(404, 'La empresa tiene que estar confirmada');
  const t = nuevoToken();
  await q('UPDATE empresas SET token_hash = ?, enlace_en = UTC_TIMESTAMP() WHERE id = ?', [sha(t), id]);
  const enlace = urlEmpresa(e.lang, t);
  try {
    await mandar(e.email, correos.accesoEmpresa({ entrevistas: !!e.entrevistas, empresa: e.nombre, edicion: e.edicion, fecha: e.fecha, url: enlace, lang: e.lang }));
    return { enlace, enviado: true };
  } catch (err) {
    console.error('Error enviando acceso de empresa:', err.message);
    return { enlace, enviado: false };
  }
}

function ficha(d) {
  const areas = Array.isArray(d.areas) ? AREAS.filter((a) => d.areas.includes(a)) : [];
  const f = {
    nombre: texto(d.nombre, 120), grado: texto(d.grado, 160), curso: String(d.curso), busca: String(d.busca),
    areas: areas.join(','), ingles: String(d.ingles ?? ''), idiomas: texto(d.idiomas, 160, false),
    presentacion: texto(d.presentacion, 1200, false), linkedin: texto(d.linkedin, 200, false),
    detalle: detalle(d.detalle),
  };
  if (!BUSCA.includes(f.busca) || !CURSOS.includes(f.curso) || !INGLES.includes(f.ingles)) throw fallo(400, 'Faltan campos o son invalidos');
  if (f.linkedin && !/^https:\/\/([a-z]{2,3}\.)?linkedin\.com\/[^\s"'<>]+$/i.test(f.linkedin)) throw fallo(400, 'LinkedIn no valido');
  return f;
}
// experiencia, formacion, etc.: lista cerrada de campos, todos texto con limite. Se guarda como JSON
const DETALLE = {
  experiencia: [8, { puesto: 120, empresa: 120, desde: 30, hasta: 30, descripcion: 600 }, 'puesto'],
  formacion: [6, { titulo: 160, centro: 120, desde: 30, hasta: 30 }, 'titulo'],
  idiomas: [8, { idioma: 40, nivel: 40 }, 'idioma'],
};
function detalle(d) {
  const r = {};
  for (const [k, [max, campos, clave]] of Object.entries(DETALLE)) {
    r[k] = (Array.isArray(d?.[k]) ? d[k] : []).slice(0, max)
      .map((x) => Object.fromEntries(Object.entries(campos).map(([c, n]) => [c, texto(x?.[c], n, false)]))).filter((x) => x[clave]);
  }
  for (const [k, max] of [['certificados', 10], ['competencias', 15]]) r[k] = (Array.isArray(d?.[k]) ? d[k] : []).slice(0, max).map((x) => texto(x, 100, false)).filter(Boolean);
  return JSON.stringify(r);
}
function fichaEmpresa(d) {
  const web = texto(d.web, 200, false);
  if (!webOk(web)) throw fallo(400, 'La web tiene que empezar por https://');
  return { descripcion: texto(d.descripcion, 600, false), oferta: texto(d.oferta, 600, false), web };
}
const LOGISTICA = { telefono: 40, asistentes: 800, corriente: 2, stand: 600, ponencia: 160, ponente: 200, resumen: 800, entrevistadores: 200, razon: 160, nif: 20, direccion: 300, factura: 200, notas: 800 };
const logistica = (d) => JSON.stringify(Object.fromEntries(Object.entries(LOGISTICA).map(([k, n]) => [k, texto(d[k], n, false)])));
// siempre se sirve como descarga: un SVG puede llevar codigo
function tipoLogo(b) {
  const ini = b.subarray(0, 600).toString('latin1');
  if (b.subarray(0, 8).toString('hex') === '89504e470d0a1a0a') return 'png';
  if (ini.startsWith('%PDF-')) return 'pdf';
  if (/^\s*(<\?xml[\s\S]*?)?(<!--[\s\S]*?-->\s*)*(<!DOCTYPE svg[\s\S]*?>\s*)?<svg[\s>]/i.test(ini.replace(/^\xef\xbb\xbf/, ''))) return 'svg';
  throw fallo(400, 'El logo tiene que ser PNG, SVG o PDF');
}
async function mandarLogo(res, id) {
  const [f] = await q('SELECT logo, logo_tipo FROM empresas WHERE id = ? AND logo IS NOT NULL', [id]);
  if (!f) throw fallo(404, 'Sin logo');
  res.writeHead(200, { 'Content-Type': 'application/octet-stream', 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff', 'Content-Disposition': `attachment; filename="logo.${f.logo_tipo}"` });
  res.end(f.logo);
}
const PAGOS = ['pendiente', 'facturado', 'pagado'];
const ESTADOS = ['solicitud', 'hablando', 'confirmada', 'descartada'];
const PAQUETES = ['', 'Despegue', 'Conexión', 'Altitud', 'Primera Clase', 'Por decidir'];
// ficha completa, la que maneja la organizacion
function fichaPanel(d) {
  const email = texto(d.email, 200).toLowerCase();
  if (!correoOk(email)) throw fallo(400, 'El correo no es válido');
  if (!ESTADOS.includes(d.estado) || !PAQUETES.includes(d.paquete ?? '')) throw fallo(400, 'Faltan campos o son invalidos');
  if (d.entrevistas === true && d.estado !== 'confirmada') throw fallo(400, 'Para publicarla en las entrevistas tiene que estar confirmada');
  return { nombre: texto(d.nombre, 120), contacto: texto(d.contacto, 120, false), email, lang: d.lang === 'ca' ? 'ca' : 'es', estado: d.estado, paquete: d.paquete ?? '', notas: texto(d.notas, 2000, false), pago: PAGOS.includes(d.pago) ? d.pago : 'pendiente', entrevistas: d.entrevistas === true ? 1 : 0, mesas: Math.min(10, Math.max(1, idDe(d.mesas) || 1)), ...fichaEmpresa(d) };
}
// las solicitudes de la web se guardan primero en el JSONL (no se pierden si falla la base) y de ahi pasan a fichas
async function importarSolicitudes() {
  const ed = await edicionActiva();
  if (!ed) return;
  for (const s of store.readAll('empresas')) {
    const r = await q('INSERT IGNORE INTO importadas (origen) VALUES (?)', [sha(`${s.fecha}|${s.email}`)]);
    if (!r.affectedRows) continue;
    try {
      await q('INSERT INTO empresas (edicion_id, nombre, contacto, email, lang, paquete, mensaje, creado_en) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
        [ed.id, s.empresa, s.contacto, s.email.toLowerCase(), s.lang === 'ca' ? 'ca' : 'es', s.paquete, s.mensaje || '', new Date(s.fecha)]);
    } catch (err) {
      await q('DELETE FROM importadas WHERE origen = ?', [sha(`${s.fecha}|${s.email}`)]);
      throw err;
    }
  }
}
function datosEdicion(d) {
  const v = [texto(d.nombre, 80)];
  for (const k of ['cierre', 'elegir', 'fecha', 'borrado']) {
    const f = texto(d[k], 10);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(f) || Number.isNaN(Date.parse(f)) || new Date(f).toISOString().slice(0, 10) !== f) throw fallo(400, 'Fecha no valida');
    if (k !== 'cierre' && f < v[v.length - 1]) throw fallo(400, 'El orden es cierre de perfiles, elección de empresas, congreso y borrado');
    v.push(f);
  }
  return v; // nombre, cierre, elegir, fecha, borrado
}

// ---------- rutas ----------
const RUTAS = {
  // responde igual exista o no el perfil
  'POST /entrevistas/enlace': async (req) => {
    limite(req);
    const d = await leerJson(req);
    const email = texto(d.email, 200).toLowerCase();
    if (!EMAIL_UAB.test(email)) throw fallo(400, 'Hace falta un correo UAB');
    const l = d.lang === 'ca' ? 'ca' : 'es';
    const ed = await edicionActiva();
    if (!ed || hoy() >= ed.borrado) throw fallo(410, 'Cerrado');
    const [prev] = await q('SELECT id, enlace_en > UTC_TIMESTAMP() - INTERVAL 5 MINUTE AS reciente FROM candidatos WHERE edicion_id = ? AND email = ?', [ed.id, email]);
    // pasado el cierre solo entra quien ya tenia perfil (para consultarlo, elegir o borrarlo)
    if ((!prev && hoy() > ed.cierre) || prev?.reciente) return { ok: true };
    const [{ n }] = await q('SELECT COUNT(*) AS n FROM candidatos WHERE enlace_en > UTC_TIMESTAMP() - INTERVAL 1 DAY');
    if (n >= ENLACES_DIA) throw fallo(429, 'Demasiadas solicitudes');
    const t = nuevoToken();
    await q(`INSERT INTO candidatos (edicion_id, email, lang, token_hash, token_exp, enlace_en)
      VALUES (?, ?, ?, ?, UTC_TIMESTAMP() + INTERVAL ${ENLACE_DIAS} DAY, UTC_TIMESTAMP())
      ON DUPLICATE KEY UPDATE lang = VALUES(lang), token_hash = VALUES(token_hash), token_exp = VALUES(token_exp), enlace_en = VALUES(enlace_en)`,
    [ed.id, email, l, sha(t)]);
    try {
      await mandar(email, correos.enlaceEntrevistas({ url: urlEstudiante(l, t), edicion: ed.nombre, lang: l }));
    } catch (err) {
      console.error('Error enviando enlace de entrevistas:', err.message);
      await q('UPDATE candidatos SET enlace_en = NULL WHERE edicion_id = ? AND email = ?', [ed.id, email]); // para que pueda reintentar ya
      throw fallo(502, 'No se pudo enviar el correo');
    }
    return { ok: true };
  },

  // fechas de la edicion activa, para la pantalla de entrada
  'GET /entrevistas/edicion': async () => {
    const ed = await edicionActiva();
    return ed ? { nombre: ed.nombre, fecha: ed.fecha, cierre: ed.cierre, abierta: hoy() <= ed.cierre, linkedin: LINKEDIN() } : {};
  },

  'GET /entrevistas/perfil': async (req) => {
    const { c, ed } = await candidato(req);
    const accesos = await q('SELECT empresa, MAX(fecha) AS fecha FROM accesos WHERE candidato_id = ? GROUP BY empresa ORDER BY fecha DESC', [c.id]);
    const empresas = await q(`SELECT e.id, e.nombre, e.descripcion, e.oferta, e.web, ${ACEPTA} AS elegida,
      EXISTS (SELECT 1 FROM marcas m WHERE m.empresa_id = e.id AND m.candidato_id = c.id) AS quiere
      FROM candidatos c JOIN empresas e ON e.edicion_id = c.edicion_id AND e.entrevistas = 1 WHERE c.id = ? ORDER BY e.nombre`, [c.id]);
    const { id, edicion_id, ...perfil } = c;
    return {
      inscrito: store.inscritos().some((x) => x.email.trim().toLowerCase() === c.email),
      entrada: evento.qrDe(ed, c.email, (await q('SELECT 1 FROM turnos WHERE candidato_id = ? LIMIT 1', [c.id])).length > 0), qr: ed.qr,
      certificado: hoy() >= ed.fecha && (await q('SELECT 1 FROM asistencia WHERE edicion_id = ? AND email = ?', [ed.id, c.email])).length ? evento.codigoEntrada(ed.id, c.email) : '',
      linkedin: LINKEDIN(), recordada: await recordada(req, 'candidato'),
      turnos: ed.horario ? await q('SELECT t.inicio, t.mesa, t.estado, e.nombre AS empresa FROM turnos t JOIN empresas e ON e.id = t.empresa_id WHERE t.candidato_id = ? ORDER BY t.inicio', [c.id]) : [],
      perfil, accesos, empresas, editable: editable(c, ed), eligiendo: hoy() <= ed.elegir,
      edicion: { nombre: ed.nombre, fecha: ed.fecha, cierre: ed.cierre, elegir: ed.elegir, borrado: ed.borrado },
    };
  },

  'PUT /entrevistas/perfil': async (req) => {
    const { c, ed } = await candidato(req);
    const d = await leerJson(req);
    if (!editable(c, ed)) throw fallo(409, 'Cerrado');
    if (d.consentimiento !== true) throw fallo(400, 'Falta el consentimiento');
    const f = ficha(d);
    const cambia = Object.keys(f).some((k) => f[k] !== (c[k] ?? ''));
    await q(`UPDATE candidatos SET ${Object.keys(f).map((k) => `${k} = ?`).join(', ')},
      consent_en = COALESCE(consent_en, UTC_TIMESTAMP()), consent_version = ?${cambia ? `,
      version = version + 1, estado = IF(cv IS NULL, 'borrador', 'pendiente')` : ''} WHERE id = ?`,
    [...Object.values(f), CONSENT_VERSION, c.id]);
    return { ok: true };
  },

  // LinkedIn (OpenID Connect): da nombre e identificador, no la experiencia. Sirve para conectar la cuenta y para entrar despues
  'GET /entrevistas/linkedin': async (req, res) => {
    if (!LINKEDIN()) throw fallo(404, 'No disponible');
    limite(req);
    const estado = nuevoToken();
    res.setHeader('Set-Cookie', `fyg_li=${estado}; Path=/api/entrevistas/linkedin; Max-Age=600; HttpOnly; Secure; SameSite=Lax`);
    res.writeHead(302, { Location: `https://www.linkedin.com/oauth/v2/authorization?${new URLSearchParams({ response_type: 'code', client_id: process.env.LINKEDIN_CLIENT_ID, redirect_uri: LI_VUELTA, state: estado, scope: 'openid profile' })}`, 'Cache-Control': 'no-store' });
    res.end();
  },
  'GET /entrevistas/linkedin/vuelta': async (req, res, url) => {
    if (!LINKEDIN()) throw fallo(404, 'No disponible');
    const ir = (r) => { res.writeHead(302, { Location: `${BASE}/entrevistas/?li=${r}`, 'Cache-Control': 'no-store' }); res.end(); };
    const st = /(?:^|;\s*)fyg_li=([a-f0-9]{64})(?:;|$)/.exec(req.headers.cookie || '');
    const limpiar = 'fyg_li=; Path=/api/entrevistas/linkedin; Max-Age=0; HttpOnly; Secure; SameSite=Lax';
    res.setHeader('Set-Cookie', limpiar);
    if (!st || st[1] !== url.searchParams.get('state') || !url.searchParams.get('code')) return ir('error');
    let u;
    try {
      const t = await fetch('https://www.linkedin.com/oauth/v2/accessToken', { method: 'POST', signal: AbortSignal.timeout(8000), headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams({ grant_type: 'authorization_code', code: url.searchParams.get('code'), redirect_uri: LI_VUELTA, client_id: process.env.LINKEDIN_CLIENT_ID, client_secret: process.env.LINKEDIN_CLIENT_SECRET }).toString() });
      if (!t.ok) throw new Error(`token ${t.status}`);
      const i = await fetch('https://api.linkedin.com/v2/userinfo', { signal: AbortSignal.timeout(8000), headers: { Authorization: `Bearer ${(await t.json()).access_token}` } });
      if (!i.ok) throw new Error(`userinfo ${i.status}`);
      u = await i.json(); // el token de LinkedIn no se guarda
    } catch (err) { console.error('LinkedIn:', err.message); return ir('error'); }
    const sub = String(u.sub || '').slice(0, 80);
    if (!sub) return ir('error');
    // con sesion abierta: conecta la cuenta. Sin sesion: entra quien ya la habia conectado
    const h = cookie(req, 'candidato', true);
    const [yo] = h ? await q('SELECT candidato_id AS id FROM sesiones WHERE token_hash = ? AND exp > UTC_TIMESTAMP() AND candidato_id IS NOT NULL', [h]) : [];
    const ed = await edicionActiva();
    if (yo) {
      if ((await q('SELECT 1 FROM candidatos WHERE linkedin_sub = ? AND id <> ? AND edicion_id = (SELECT edicion_id FROM (SELECT id, edicion_id FROM candidatos) x WHERE x.id = ?)', [sub, yo.id, yo.id])).length) return ir('usada');
      await q('UPDATE candidatos SET linkedin_sub = ?, nombre = COALESCE(NULLIF(nombre, \'\'), ?) WHERE id = ?', [sub, String(u.name || '').slice(0, 120), yo.id]);
      return ir('ok');
    }
    const [c] = ed && hoy() < ed.borrado ? await q('SELECT id FROM candidatos WHERE linkedin_sub = ? AND edicion_id = ?', [sub, ed.id]) : [];
    if (!c) return ir('no');
    await nuevaSesion(res, 'candidato', c.id);
    res.setHeader('Set-Cookie', [limpiar, res.getHeader('Set-Cookie')]);
    return ir('dentro');
  },
  'DELETE /entrevistas/linkedin': async (req) => {
    const { c } = await candidato(req);
    await q('UPDATE candidatos SET linkedin_sub = NULL WHERE id = ?', [c.id]);
    return { ok: true };
  },

  // propuesta de experiencia, formacion... a partir de un PDF (CV o LinkedIn). No se guarda nada
  'POST /entrevistas/leer': async (req) => {
    const { c, ed } = await candidato(req);
    if (!editable(c, ed)) throw fallo(409, 'Cerrado');
    limite(req);
    let pdf = await leer(req, CV_MAX);
    if (!pdf.length) {
      const [f] = await q('SELECT id, cv FROM candidatos WHERE id = ? AND cv IS NOT NULL', [c.id]);
      if (!f) throw fallo(404, 'Sin CV');
      pdf = descifrar(f.cv, f.id);
    }
    if (pdf.subarray(0, 5).toString('latin1') !== '%PDF-') throw fallo(400, 'Tiene que ser un PDF');
    return leerCv(pdf);
  },

  'POST /entrevistas/sesion': (req, res) => abrirSesion(req, res, 'candidato'),
  'POST /entrevistas/sesion/recordar': (req, res) => recordarSesion(req, res, 'candidato'),
  'POST /entrevistas/empresa/sesion/recordar': (req, res) => recordarSesion(req, res, 'empresa'),
  'DELETE /entrevistas/sesion': (req, res, url) => cerrarSesion(req, res, url, 'candidato'),
  'POST /entrevistas/empresa/sesion': (req, res) => abrirSesion(req, res, 'empresa'),
  'DELETE /entrevistas/empresa/sesion': (req, res, url) => cerrarSesion(req, res, url, 'empresa'),

  'PUT /entrevistas/cv': async (req) => {
    const { c, ed } = await candidato(req);
    if (!editable(c, ed)) throw fallo(409, 'Cerrado');
    if (!c.consent_en) throw fallo(409, 'Falta el consentimiento');
    const pdf = await leer(req, CV_MAX);
    if (pdf.length < 100 || pdf.subarray(0, 5).toString('latin1') !== '%PDF-') throw fallo(400, 'El CV tiene que ser un PDF');
    await q(`UPDATE candidatos SET cv = ?, cv_en = UTC_TIMESTAMP(), estado = 'pendiente', version = version + 1 WHERE id = ?`, [cifrar(pdf, c.id), c.id]);
    return { ok: true };
  },

  'GET /entrevistas/cv': async (req, res) => {
    const { c } = await candidato(req);
    const [f] = await q('SELECT id, cv FROM candidatos WHERE id = ? AND cv IS NOT NULL', [c.id]);
    if (!f) throw fallo(404, 'Sin CV');
    mandarCv(res, f, 'cv.pdf');
  },

  // elegir o quitar una empresa, o { auto } para las que se confirmen mas tarde. Quitar se puede siempre
  'PUT /entrevistas/eleccion': async (req) => {
    const { c, ed } = await candidato(req);
    if (!c.consent_en) throw fallo(409, 'Falta el consentimiento');
    const d = await leerJson(req);
    const si = d.si === true ? 1 : 0;
    if (si && hoy() > ed.elegir) throw fallo(409, 'Cerrado');
    if (d.auto === true) {
      // activar o desactivar no cambia lo ya decidido sobre las empresas publicadas
      await q(`INSERT IGNORE INTO elecciones (candidato_id, empresa_id, si) SELECT c.id, e.id, c.auto
        FROM candidatos c JOIN empresas e ON e.edicion_id = c.edicion_id AND e.entrevistas = 1 WHERE c.id = ?`, [c.id]);
      await q('UPDATE candidatos SET auto = ? WHERE id = ?', [si, c.id]);
      return { ok: true };
    }
    const id = idDe(d.id);
    if (!(await q('SELECT 1 FROM empresas WHERE id = ? AND edicion_id = ? AND entrevistas = 1', [id, ed.id])).length) throw fallo(404, 'No disponible');
    await q('INSERT INTO elecciones (candidato_id, empresa_id, si) VALUES (?, ?, ?) ON DUPLICATE KEY UPDATE si = VALUES(si)', [c.id, id, si]);
    if (!si) {
      await q('DELETE FROM marcas WHERE candidato_id = ? AND empresa_id = ?', [c.id, id]);
      await q("DELETE FROM turnos WHERE candidato_id = ? AND empresa_id = ? AND estado = 'prevista'", [c.id, id]);
    }
    return { ok: true };
  },

  // retirar el consentimiento = borrar perfil, CV, elecciones, marcas y accesos (en cascada)
  'DELETE /entrevistas/perfil': async (req, res) => {
    const { c } = await candidato(req);
    await q('DELETE FROM candidatos WHERE id = ?', [c.id]);
    ponerCookie(res, 'candidato', '', 0);
    return { ok: true };
  },

  // ---------- empresa ----------
  'POST /entrevistas/empresa/enlace': async (req) => {
    limite(req);
    const email = texto((await leerJson(req)).email, 200);
    const [e] = await q(`SELECT e.id FROM empresas e JOIN ediciones d ON d.id = e.edicion_id
      WHERE d.activa = 1 AND e.estado = 'confirmada' AND e.email = ? AND (e.enlace_en IS NULL OR e.enlace_en < UTC_TIMESTAMP() - INTERVAL 5 MINUTE) ORDER BY e.id LIMIT 1`, [email]);
    if (e) await accesoEmpresa(e.id);
    return { ok: true };
  },

  'GET /entrevistas/empresa': async (req) => {
    const { e, ed } = await empresa(req, false);
    const base = { empresa: { nombre: e.nombre, descripcion: e.descripcion, oferta: e.oferta, web: e.web, paquete: e.paquete, pago: e.pago, entrevistas: e.entrevistas, logo_en: e.logo_en, logistica: JSON.parse(e.logistica || '{}') }, aceptado: !!e.aceptado_en, recordada: await recordada(req, 'empresa'), informe: hoy() > ed.fecha, turnos: [], edicion: { nombre: ed.nombre, fecha: ed.fecha, elegir: ed.elegir, borrado: ed.borrado } };
    if (ed.horario && e.entrevistas && e.aceptado_en) base.turnos = await q('SELECT t.id, t.inicio, t.mesa, t.estado, t.candidato_id, c.nombre FROM turnos t JOIN candidatos c ON c.id = t.candidato_id WHERE t.empresa_id = ? ORDER BY t.inicio, t.mesa', [e.id]);
    if (!e.entrevistas || !e.aceptado_en) return { ...base, candidatos: [] };
    base.candidatos = await q(`SELECT c.id, c.nombre, c.email, c.grado, c.curso, c.busca, c.areas, c.ingles, c.idiomas, c.detalle, c.presentacion, c.linkedin,
      m.candidato_id IS NOT NULL AS marcado FROM empresas e JOIN candidatos c ON ${VISIBLE}
      LEFT JOIN marcas m ON m.candidato_id = c.id AND m.empresa_id = e.id WHERE e.id = ? ORDER BY c.nombre`, [e.id]);
    return base;
  },

  'POST /entrevistas/empresa/aceptar': async (req) => {
    const { e } = await empresa(req, false);
    await q('UPDATE empresas SET aceptado_en = COALESCE(aceptado_en, UTC_TIMESTAMP()) WHERE id = ?', [e.id]);
    return { ok: true };
  },

  // datos que necesita la organizacion: asistentes, stand, ponencia, facturacion
  'PUT /entrevistas/empresa/logistica': async (req) => {
    const { e } = await empresa(req, false);
    await q('UPDATE empresas SET logistica = ? WHERE id = ?', [logistica(await leerJson(req)), e.id]);
    return { ok: true };
  },
  'PUT /entrevistas/empresa/logo': async (req) => {
    const { e } = await empresa(req, false);
    const b = await leer(req, CV_MAX);
    await q('UPDATE empresas SET logo = ?, logo_tipo = ?, logo_en = UTC_TIMESTAMP() WHERE id = ?', [b, tipoLogo(b), e.id]);
    return { ok: true };
  },
  'GET /entrevistas/empresa/logo': async (req, res) => {
    const { e } = await empresa(req, false);
    await mandarLogo(res, e.id);
  },
  'GET /admin/api/entrevistas/logo': async (req, res, url) => mandarLogo(res, idDe(url.searchParams.get('id'))),

  'PUT /entrevistas/empresa': async (req) => {
    const { e } = await empresa(req, false);
    await q('UPDATE empresas SET descripcion = ?, oferta = ?, web = ? WHERE id = ?', [...Object.values(fichaEmpresa(await leerJson(req))), e.id]);
    return { ok: true };
  },

  'GET /entrevistas/empresa/cv': async (req, res, url) => {
    const { e } = await empresa(req);
    const [f] = await q(`SELECT c.id, c.cv FROM empresas e JOIN candidatos c ON ${VISIBLE} WHERE e.id = ? AND c.id = ?`, [e.id, idDe(url.searchParams.get('id'))]);
    if (!f) throw fallo(404, 'No disponible');
    await q('INSERT INTO accesos (empresa, candidato_id, fecha) VALUES (?, ?, UTC_TIMESTAMP())', [e.nombre, f.id]);
    mandarCv(res, f, `cv-${f.id}.pdf`);
  },

  'PUT /entrevistas/empresa/marca': async (req) => {
    const { e } = await empresa(req);
    const d = await leerJson(req);
    const id = idDe(d.id);
    if (!d.marca) {
      await q('DELETE FROM marcas WHERE empresa_id = ? AND candidato_id = ?', [e.id, id]);
      await q("DELETE FROM turnos WHERE empresa_id = ? AND candidato_id = ? AND estado = 'prevista'", [e.id, id]);
      return { ok: true };
    }
    if (!(await q(`SELECT 1 FROM empresas e JOIN candidatos c ON ${VISIBLE} WHERE e.id = ? AND c.id = ?`, [e.id, id])).length) throw fallo(404, 'No disponible');
    await q('INSERT IGNORE INTO marcas (empresa_id, candidato_id) VALUES (?, ?)', [e.id, id]);
    return { ok: true };
  },

  // ---------- panel (server.js ya ha comprobado la cabecera que pone nginx) ----------
  'GET /admin/api/entrevistas': async (req, res, url) => {
    await importarSolicitudes();
    const ediciones = await q('SELECT * FROM ediciones ORDER BY fecha DESC');
    const pedida = idDe(url.searchParams.get('ed'));
    const edicion = ediciones.find((x) => x.id === pedida) || ediciones.find((x) => x.activa);
    return {
      ediciones, edicion,
      candidatos: await q(`SELECT c.id, c.nombre, c.email, c.grado, c.curso, c.busca, c.areas, c.ingles, c.idiomas, c.detalle, c.presentacion, c.linkedin, c.auto,
        c.linkedin_sub IS NOT NULL AS li, c.estado, c.version, c.motivo, c.revisado_por, c.revisado_en, c.cv_en, c.creado_en,
        (SELECT GROUP_CONCAT(e.nombre ORDER BY e.nombre SEPARATOR ', ') FROM empresas e WHERE e.entrevistas = 1 AND e.edicion_id = c.edicion_id AND ${ACEPTA}) AS elige,
        (SELECT GROUP_CONCAT(e.nombre ORDER BY e.nombre SEPARATOR ', ') FROM marcas m JOIN empresas e ON e.id = m.empresa_id WHERE m.candidato_id = c.id) AS elegido
        FROM candidatos c WHERE c.edicion_id = ? AND c.consent_en IS NOT NULL ORDER BY c.nombre`, [edicion.id]),
      empresas: await q(`SELECT e.id, e.nombre, e.contacto, e.email, e.lang, e.estado, e.paquete, e.mensaje, e.notas, e.entrevistas, e.pago, e.mesas, e.logistica, e.logo_en, e.descripcion, e.oferta, e.web, e.aceptado_en, e.enlace_en, e.creado_en,
        (SELECT COUNT(*) FROM candidatos c WHERE ${VISIBLE}) AS candidatos,
        (SELECT COUNT(*) FROM marcas m WHERE m.empresa_id = e.id) AS marcas FROM empresas e WHERE e.edicion_id = ? ORDER BY e.creado_en DESC, e.id DESC`, [edicion.id]),
    };
  },

  'GET /admin/api/entrevistas/cv': async (req, res, url) => {
    const [f] = await q('SELECT id, cv FROM candidatos WHERE id = ? AND cv IS NOT NULL AND consent_en IS NOT NULL', [idDe(url.searchParams.get('id'))]);
    if (!f) throw fallo(404, 'Sin CV');
    await q("INSERT INTO accesos (empresa, candidato_id, usuario, fecha) VALUES ('Organización', ?, ?, UTC_TIMESTAMP())", [f.id, String(req.headers['x-flyandgrow-user'] || '').slice(0, 40)]);
    mandarCv(res, f, `cv-${f.id}.pdf`);
  },

  // la version evita aprobar algo que el estudiante ha cambiado mientras se revisaba
  'POST /admin/api/entrevistas/revisar': async (req) => {
    const d = await leerJson(req);
    const id = idDe(d.id);
    if (!['aprobado', 'cambios'].includes(d.estado)) throw fallo(400, 'Estado no valido');
    const motivo = d.estado === 'cambios' ? texto(d.motivo, 600) : null;
    const r = await q(`UPDATE candidatos SET estado = ?, motivo = ?, revisado_por = ?, revisado_en = UTC_TIMESTAMP()
      WHERE id = ? AND version = ? AND cv IS NOT NULL AND consent_en IS NOT NULL`,
    [d.estado, motivo, String(req.headers['x-flyandgrow-user'] || '').slice(0, 40), id, idDe(d.version)]);
    if (!r.affectedRows) throw fallo(409, 'El perfil ha cambiado. Vuelve a abrirlo.');
    const [c] = await q('SELECT c.id, c.email, c.nombre, c.lang, d.nombre AS edicion, d.elegir FROM candidatos c JOIN ediciones d ON d.id = c.edicion_id WHERE c.id = ?', [id]);
    try {
      // el enlace del correo es la entrada normal (sin codigo): no corta la sesion que tenga abierta
      await mandar(c.email, correos.revisionPerfil({ nombre: c.nombre, estado: d.estado, motivo, elegir: c.elegir, url: urlEstudiante(c.lang), lang: c.lang }));
      return { ok: true, enviado: true };
    } catch (err) {
      console.error('Error enviando revision:', err.message);
      return { ok: true, enviado: false };
    }
  },

  'DELETE /admin/api/entrevistas/candidato': async (req, res, url) => {
    await q('DELETE FROM candidatos WHERE id = ?', [idDe(url.searchParams.get('id'))]);
    return { ok: true };
  },

  'POST /admin/api/entrevistas/empresa': async (req) => {
    const d = await leerJson(req);
    const f = fichaPanel(d);
    const [ed] = await q('SELECT id, borrado FROM ediciones WHERE id = ?', [idDe(d.edicion)]);
    if (!ed || hoy() >= ed.borrado) throw fallo(400, 'Edición no válida');
    const k = Object.keys(f);
    const r = await q(`INSERT INTO empresas (edicion_id, ${k.join(', ')}) VALUES (?${', ?'.repeat(k.length)})`, [ed.id, ...Object.values(f)]);
    return { id: r.insertId };
  },

  'PUT /admin/api/entrevistas/empresa': async (req) => {
    const d = await leerJson(req);
    const f = fichaPanel(d);
    const id = idDe(d.id);
    await q(`UPDATE empresas SET ${Object.keys(f).map((k) => `${k} = ?`).join(', ')} WHERE id = ?`, [...Object.values(f), id]);
    // horas previstas que ya no tienen sitio: menos mesas, sin entrevistas o ya no confirmada
    await q("DELETE t FROM turnos t JOIN empresas e ON e.id = t.empresa_id WHERE e.id = ? AND t.estado = 'prevista' AND (t.mesa > e.mesas OR e.entrevistas = 0 OR e.estado <> 'confirmada')", [id]);
    return { id };
  },

  // reenviar desde el panel corta tambien las sesiones abiertas
  'POST /admin/api/entrevistas/empresa/acceso': async (req) => {
    const id = idDe((await leerJson(req)).id);
    await q('DELETE FROM sesiones WHERE empresa_id = ?', [id]);
    return accesoEmpresa(id);
  },

  'DELETE /admin/api/entrevistas/empresa': async (req, res, url) => {
    await q('DELETE FROM empresas WHERE id = ?', [idDe(url.searchParams.get('id'))]);
    return { ok: true };
  },

  'POST /admin/api/entrevistas/edicion': async (req) => {
    const r = await q('INSERT INTO ediciones (nombre, cierre, elegir, fecha, borrado) VALUES (?, ?, ?, ?, ?)', datosEdicion(await leerJson(req)));
    return { id: r.insertId };
  },

  'PUT /admin/api/entrevistas/edicion': async (req) => {
    const d = await leerJson(req);
    await q('UPDATE ediciones SET nombre = ?, cierre = ?, elegir = ?, fecha = ?, borrado = ?, qr = ? WHERE id = ?', [...datosEdicion(d), ['no', 'entrevistas', 'entrada'].includes(d.qr) ? d.qr : 'no', idDe(d.id)]);
    if (d.activar === true) await q('UPDATE ediciones SET activa = (id = ?)', [idDe(d.id)]);
    return { ok: true };
  },
};

Object.assign(RUTAS, evento.rutas({ q, fallo, leerJson, idDe, hoy, limite, candidato, empresa, edicionActiva, mandar, VISIBLE }));

// devuelve true si la ruta era de este modulo
async function manejar(req, res) {
  const url = new URL(req.url, 'http://x');
  const ruta = RUTAS[`${req.method} ${url.pathname}`];
  if (!ruta) return false;
  // segundo cierre: ninguna ruta del panel se ejecuta sin la cabecera que pone nginx tras la contrasena
  if (url.pathname.startsWith('/admin/') && req.headers['x-flyandgrow-admin'] !== '1') return false;
  let status = 200;
  let cuerpo;
  try {
    cuerpo = await ruta(req, res, url);
  } catch (err) {
    if (!err.status) console.error('entrevistas:', err.message);
    status = err.status || 500;
    cuerpo = { error: err.status ? err.message : 'Error interno' };
  }
  if (res.headersSent) return true;
  if (status === 413) res.setHeader('Connection', 'close');
  res.writeHead(status, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' });
  res.end(JSON.stringify(cuerpo));
  return true;
}

// tarea diaria: perfiles sin terminar con el enlace caducado, y todo lo de las ediciones que han llegado a su fecha de borrado
async function purgar(dia = hoy()) {
  await q('DELETE FROM sesiones WHERE exp < UTC_TIMESTAMP()');
  const a = await q('DELETE c FROM candidatos c JOIN ediciones d ON d.id = c.edicion_id WHERE d.borrado <= ?', [dia]);
  const b = await q('DELETE e FROM empresas e JOIN ediciones d ON d.id = e.edicion_id WHERE d.borrado <= ?', [dia]);
  const d = await q('DELETE a FROM asistencia a JOIN ediciones d ON d.id = a.edicion_id WHERE d.borrado <= ?', [dia]);
  const c = await q('DELETE FROM candidatos WHERE (consent_en IS NULL OR cv IS NULL) AND (token_exp IS NULL OR token_exp < UTC_TIMESTAMP())');
  return a.affectedRows + b.affectedRows + c.affectedRows + d.affectedRows;
}

// inscripcion del congreso con Entrevistas Express marcado: deja el perfil empezado y devuelve su enlace directo (o null)
async function prepararPerfil({ email, nombre, uni, lang }) {
  const e = email.trim().toLowerCase();
  const ed = await edicionActiva();
  if (!ed || hoy() > ed.cierre || !EMAIL_UAB.test(e)) return null;
  const t = nuevoToken();
  const grado = /gesti\S* aero/i.test(uni.normalize('NFD').replace(/[\u0300-\u036f]/g, '')) ? 'Gestió Aeronàutica' : uni;
  await q(`INSERT INTO candidatos (edicion_id, email, lang, nombre, grado, token_hash, token_exp, enlace_en)
    VALUES (?, ?, ?, ?, ?, ?, UTC_TIMESTAMP() + INTERVAL ${ENLACE_DIAS} DAY, UTC_TIMESTAMP())
    ON DUPLICATE KEY UPDATE token_hash = VALUES(token_hash), token_exp = VALUES(token_exp)`, [ed.id, e, lang, nombre, grado, sha(t)]);
  return urlEstudiante(lang, t);
}

// aviso de empresas publicadas (recordatorios.js): perfiles aprobados y nombres de las empresas
const aprobados = (ed) => q("SELECT id, email, nombre, lang FROM candidatos WHERE edicion_id = ? AND estado = 'aprobado' ORDER BY id", [ed]);
const empresasDe = async (ed) => (await q('SELECT nombre FROM empresas WHERE edicion_id = ? AND entrevistas = 1 ORDER BY nombre', [ed])).map((e) => e.nombre);

// para los correos: codigo de entrada (confirmacion), entrevistas de una persona (recordatorio) y certificado (encuesta)
async function entradaDe(email) {
  const ed = await edicionActiva();
  return evento.qrDe(ed, email, false);
}
async function datosCorreo(email) {
  const ed = await edicionActiva();
  const e = email.trim().toLowerCase();
  if (!ed) return {};
  const [a] = await q('SELECT 1 FROM asistencia WHERE edicion_id = ? AND email = ?', [ed.id, e]);
  const turnos = ed.horario ? await q('SELECT t.inicio, t.mesa, p.nombre AS empresa FROM turnos t JOIN empresas p ON p.id = t.empresa_id JOIN candidatos c ON c.id = t.candidato_id WHERE c.edicion_id = ? AND c.email = ? ORDER BY t.inicio', [ed.id, e]) : [];
  return {
    entrada: evento.qrDe(ed, e, turnos.length > 0),
    certificado: a ? evento.codigoEntrada(ed.id, e) : '',
    turnos,
  };
}

module.exports = { manejar, entradaDe, datosCorreo, prepararPerfil, purgar, cerrar, edicionActiva, aprobados, empresasDe, enlaceEstudiante, q, cifrar, descifrar };
