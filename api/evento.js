// El dia del congreso: entrada con QR, certificados, horario de entrevistas e informe por empresa.
// entrevistas.js lo monta pasandole su contexto (base de datos, sesiones...).
const crypto = require('crypto');
const fs = require('fs');
const path = require('path');
const QRCode = require('qrcode');
const { PDFDocument, StandardFonts, rgb } = require('pdf-lib');
const store = require('./store');
const correos = require('./emails');

const BASE = process.env.PUBLIC_URL || 'https://flyandgrow.es';
const CODIGO = /^[a-f0-9]{20}$/;
const HORA = /^([01]\d|2[0-3]):[0-5]\d$/;
const min = (h) => Number(h.slice(0, 2)) * 60 + Number(h.slice(3));
const hhmm = (m) => `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;

// codigo de entrada de un inscrito: no se guarda, sale del correo y la clave del servidor
function codigoEntrada(ed, email) {
  if (!/^[0-9a-f]{64}$/.test(process.env.CV_KEY || '')) return '';
  return crypto.createHmac('sha256', Buffer.from(process.env.CV_KEY, 'hex')).update(`entrada:${ed}:${String(email).trim().toLowerCase()}`).digest('hex').slice(0, 20);
}
const urlQr = (c) => `${BASE}/admin/?c=${c}#entrada`;

// huecos de la edicion: de ee_inicio a ee_fin cada ee_min minutos
function horas(ed) {
  const r = [];
  for (let m = min(ed.ee_inicio); m + ed.ee_min <= min(ed.ee_fin); m += ed.ee_min) r.push(hhmm(m));
  return r;
}

// Reparte las entrevistas en huecos sin que nadie este en dos sitios a la vez (coloreado de aristas de un grafo bipartito, König):
// si ninguna mesa ni candidato pasa del numero de huecos, siempre caben todas.
function repartir(pares, huecos) {
  const color = new Map(); // nodo -> [arista por color]
  const de = (n) => { if (!color.has(n)) color.set(n, new Array(huecos).fill(null)); return color.get(n); };
  const libre = (n) => de(n).indexOf(null);
  const fuera = [];
  const dentro = [];
  for (const par of pares) {
    const u = `m${par.empresa}-${par.mesa}`;
    const v = `c${par.candidato}`;
    const a = libre(u);
    const b = libre(v);
    if (a < 0 || b < 0) { fuera.push(par); continue; }
    if (a !== b && de(v)[a]) {
      // camino alterno a/b desde v: se intercambian los dos colores y a queda libre en v
      const camino = [];
      let n = v;
      let c = a;
      while (de(n)[c]) { const e = de(n)[c]; camino.push(e); n = e.u === n ? e.v : e.u; c = c === a ? b : a; }
      for (const e of camino) { if (de(e.u)[e.c] === e) de(e.u)[e.c] = null; if (de(e.v)[e.c] === e) de(e.v)[e.c] = null; }
      for (const e of camino) { e.c = e.c === a ? b : a; de(e.u)[e.c] = e; de(e.v)[e.c] = e; }
    }
    const e = { u, v, c: a, par };
    de(u)[a] = e; de(v)[a] = e; dentro.push(e);
  }
  return { dentro: dentro.map((e) => ({ ...e.par, hueco: e.c })), fuera };
}

const MESES = { es: (f) => new Intl.DateTimeFormat('es', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }).format(new Date(f)), ca: (f) => new Intl.DateTimeFormat('ca', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }).format(new Date(f)) };
let logo;
async function certificadoPdf({ nombre, edicion, fecha, codigo, lang }) {
  const ca = lang === 'ca';
  const pdf = await PDFDocument.create();
  pdf.setTitle(ca ? `Certificat d'assistència, ${edicion}` : `Certificado de asistencia, ${edicion}`);
  const p = pdf.addPage([841.89, 595.28]);
  const n = await pdf.embedFont(StandardFonts.Helvetica);
  const g = await pdf.embedFont(StandardFonts.HelveticaBold);
  // las fuentes estandar no tienen todas las letras: lo que no exista va sin acento, y si no, fuera
  const apto = (s, f) => Array.from(s).map((x) => { for (const y of [x, x.normalize('NFD').replace(/[̀-ͯ]/g, '')]) { try { f.encodeText(y); return y; } catch { /* siguiente */ } } return ''; }).join('');
  const azul = rgb(0.133, 0.239, 0.345);
  const gris = rgb(0.32, 0.39, 0.45);
  p.drawRectangle({ x: 0, y: 0, width: 26, height: 595.28, color: azul });
  logo ||= fs.readFileSync(path.join(__dirname, '..', 'assets', 'logo-cert.png'));
  const img = await pdf.embedPng(logo);
  p.drawImage(img, { x: 90, y: 470, width: 210, height: 210 * img.height / img.width });
  const t = (s, x, y, size, f, color) => p.drawText(apto(s, f), { x, y, size, font: f, color });
  t(ca ? "Certificat d'assistència" : 'Certificado de asistencia', 90, 380, 34, g, azul);
  t(ca ? "L'organització de Fly & Grow Sabadell certifica que" : 'La organización de Fly & Grow Sabadell certifica que', 90, 330, 15, n, gris);
  let size = 30;
  while (size > 14 && g.widthOfTextAtSize(apto(nombre, g), size) > 660) size -= 1;
  t(nombre, 90, 282, size, g, azul);
  t(ca ? `ha assistit a ${edicion}, congrés aeronàutic universitari` : `ha asistido a ${edicion}, congreso aeronáutico universitario`, 90, 240, 15, n, gris);
  t(ca ? `celebrat el ${MESES.ca(fecha)} al Campus Sabadell de la UAB.` : `celebrado el ${MESES.es(fecha)} en el Campus Sabadell de la UAB.`, 90, 218, 15, n, gris);
  t(`${ca ? 'Comprovació' : 'Comprobación'}: ${BASE.replace(/^https?:\/\//, '')}/certificado/#${codigo}`, 90, 80, 10, n, gris);
  const qr = await pdf.embedPng(await QRCode.toBuffer(`${BASE}/certificado/#${codigo}`, { margin: 0, width: 240 }));
  p.drawImage(qr, { x: 670, y: 70, width: 90, height: 90 });
  return Buffer.from(await pdf.save());
}

const TABLAS = [
  "ALTER TABLE ediciones ADD COLUMN IF NOT EXISTS ee_inicio CHAR(5) NOT NULL DEFAULT '19:30', ADD COLUMN IF NOT EXISTS ee_fin CHAR(5) NOT NULL DEFAULT '20:30', ADD COLUMN IF NOT EXISTS ee_min TINYINT UNSIGNED NOT NULL DEFAULT 10, ADD COLUMN IF NOT EXISTS horario TINYINT(1) NOT NULL DEFAULT 0, ADD COLUMN IF NOT EXISTS qr ENUM('no','entrevistas','entrada') NOT NULL DEFAULT 'no'",
  // qr: apagado | identifica a quien tiene entrevista | entrada al congreso. Se cambia en Ajustes
  'ALTER TABLE empresas ADD COLUMN IF NOT EXISTS mesas TINYINT UNSIGNED NOT NULL DEFAULT 1',
  `CREATE TABLE IF NOT EXISTS turnos (
    id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    empresa_id INT UNSIGNED NOT NULL, candidato_id INT UNSIGNED NOT NULL,
    mesa TINYINT UNSIGNED NOT NULL, inicio CHAR(5) NOT NULL,
    estado ENUM('prevista','hecha','ausente') NOT NULL DEFAULT 'prevista',
    UNIQUE KEY hueco (empresa_id, mesa, inicio), UNIQUE KEY persona (candidato_id, inicio), UNIQUE KEY pareja (empresa_id, candidato_id),
    FOREIGN KEY (empresa_id) REFERENCES empresas(id) ON DELETE CASCADE,
    FOREIGN KEY (candidato_id) REFERENCES candidatos(id) ON DELETE CASCADE) ENGINE=InnoDB`,
  `CREATE TABLE IF NOT EXISTS asistencia (
    edicion_id INT UNSIGNED NOT NULL, email VARCHAR(200) NOT NULL,
    entrada_en DATETIME NOT NULL, por VARCHAR(40) NULL,
    PRIMARY KEY (edicion_id, email), FOREIGN KEY (edicion_id) REFERENCES ediciones(id)) ENGINE=InnoDB`,
];

module.exports = { TABLAS, codigoEntrada, horas, repartir, certificadoPdf };

// codigo que se ensena a una persona: depende del modo de la edicion
module.exports.qrDe = (ed, email, conTurnos) => (ed && (ed.qr === 'entrada' || (ed.qr === 'entrevistas' && conTurnos)) ? codigoEntrada(ed.id, email) : '');

module.exports.rutas = ({ q, fallo, leerJson, idDe, hoy, limite, candidato, empresa, edicionActiva, mandar, VISIBLE }) => {
  const edicionDe = async (v) => (idDe(v) ? (await q('SELECT * FROM ediciones WHERE id = ?', [idDe(v)]))[0] : null) || edicionActiva();
  const usuario = (req) => String(req.headers['x-flyandgrow-user'] || '').slice(0, 40);

  // inscrito que corresponde a un codigo, en la edicion activa
  async function porCodigo(c) {
    const ed = await edicionActiva();
    const r = ed && CODIGO.test(c || '') && store.inscritos().find((x) => codigoEntrada(ed.id, x.email) === c);
    return r ? { ed, r, email: r.email.trim().toLowerCase() } : null;
  }
  async function asistente(c) {
    const x = await porCodigo(c);
    if (!x) return null;
    const [a] = await q('SELECT entrada_en FROM asistencia WHERE edicion_id = ? AND email = ?', [x.ed.id, x.email]);
    return a && hoy() >= x.ed.fecha ? x : null;
  }

  async function datosHorario(ed) {
    return {
      edicion: { id: ed.id, nombre: ed.nombre, fecha: ed.fecha, ee_inicio: ed.ee_inicio, ee_fin: ed.ee_fin, ee_min: ed.ee_min, horario: ed.horario },
      horas: horas(ed),
      empresas: await q("SELECT id, nombre, mesas FROM empresas WHERE edicion_id = ? AND entrevistas = 1 AND estado = 'confirmada' ORDER BY nombre", [ed.id]),
      turnos: await q('SELECT t.id, t.empresa_id, t.candidato_id, t.mesa, t.inicio, t.estado, c.nombre FROM turnos t JOIN candidatos c ON c.id = t.candidato_id JOIN empresas e ON e.id = t.empresa_id WHERE e.edicion_id = ?', [ed.id]),
      // entrevistas pedidas por las empresas y todavia validas
      pedidas: await q(`SELECT e.id AS empresa_id, c.id AS candidato_id, c.nombre FROM marcas m JOIN empresas e ON e.id = m.empresa_id JOIN candidatos c ON c.id = m.candidato_id AND ${VISIBLE}
        WHERE e.edicion_id = ? ORDER BY m.fecha, c.id`, [ed.id]),
    };
  }

  async function informe(id) {
    const [e] = await q('SELECT e.*, d.nombre AS edicion, d.fecha AS fecha_edicion FROM empresas e JOIN ediciones d ON d.id = e.edicion_id WHERE e.id = ?', [id]);
    if (!e) throw fallo(404, 'No disponible');
    const uno = async (sql, p = [id]) => Number((await q(sql, p))[0].n);
    const grupo = (col) => q(`SELECT c.${col} AS k, COUNT(*) AS n FROM empresas e JOIN candidatos c ON ${VISIBLE} WHERE e.id = ? GROUP BY c.${col} ORDER BY n DESC`, [id]);
    const turnos = Object.fromEntries((await q('SELECT estado, COUNT(*) AS n FROM turnos WHERE empresa_id = ? GROUP BY estado', [id])).map((x) => [x.estado, Number(x.n)]));
    const areas = {};
    for (const c of await q(`SELECT c.areas FROM empresas e JOIN candidatos c ON ${VISIBLE} WHERE e.id = ?`, [id])) for (const a of c.areas.split(',').filter(Boolean)) areas[a] = (areas[a] || 0) + 1;
    return {
      empresa: { nombre: e.nombre, paquete: e.paquete, entrevistas: e.entrevistas }, edicion: e.edicion, fecha: e.fecha_edicion,
      inscritos: store.inscritos().length,
      asistentes: await uno('SELECT COUNT(*) AS n FROM asistencia WHERE edicion_id = ?', [e.edicion_id]),
      candidatos: e.entrevistas ? await uno(`SELECT COUNT(*) AS n FROM empresas e JOIN candidatos c ON ${VISIBLE} WHERE e.id = ?`) : 0,
      cv: await uno('SELECT COUNT(DISTINCT candidato_id) AS n FROM accesos WHERE empresa = ? AND candidato_id IN (SELECT id FROM candidatos WHERE edicion_id = ?)', [e.nombre, e.edicion_id]),
      seleccion: await uno('SELECT COUNT(*) AS n FROM marcas WHERE empresa_id = ?'),
      turnos: { prevista: turnos.prevista || 0, hecha: turnos.hecha || 0, ausente: turnos.ausente || 0 },
      cursos: e.entrevistas ? await grupo('curso') : [], busca: e.entrevistas ? await grupo('busca') : [], grados: e.entrevistas ? await grupo('grado') : [],
      areas: Object.entries(areas).sort((a, b) => b[1] - a[1]).map(([k, n]) => ({ k, n })),
    };
  }
  async function ponerEstado(where, params, estado) {
    if (!['prevista', 'hecha', 'ausente'].includes(estado)) throw fallo(400, 'Estado no valido');
    if (!(await q(`SELECT 1 FROM turnos WHERE ${where}`, params)).length) throw fallo(404, 'No disponible');
    await q(`UPDATE turnos SET estado = ? WHERE ${where}`, [estado, ...params]);
    return { ok: true };
  }

  return {
    // imagen del QR: va en el correo de confirmacion y en el panel del estudiante
    'GET /qr.png': async (req, res, url) => {
      limite(req, 300);
      const c = url.searchParams.get('c') || '';
      if (!CODIGO.test(c)) throw fallo(404, 'No disponible');
      const png = await QRCode.toBuffer(urlQr(c), { width: 440, margin: 2, errorCorrectionLevel: 'M' });
      res.writeHead(200, { 'Content-Type': 'image/png', 'Cache-Control': 'public, max-age=604800', 'X-Robots-Tag': 'noindex' });
      res.end(png);
    },
    'GET /certificado': async (req, res, url) => {
      limite(req);
      const c = url.searchParams.get('c') || '';
      const x = await asistente(c);
      if (!x) throw fallo(404, 'No hay ningún certificado con ese código');
      if (!url.searchParams.get('pdf')) return { nombre: x.r.nombre, edicion: x.ed.nombre, fecha: x.ed.fecha };
      const pdf = await certificadoPdf({ nombre: x.r.nombre, edicion: x.ed.nombre, fecha: x.ed.fecha, codigo: c, lang: x.r.lang });
      res.writeHead(200, { 'Content-Type': 'application/pdf', 'Content-Length': pdf.length, 'Cache-Control': 'no-store', 'Content-Disposition': 'attachment; filename="certificado-flyandgrow.pdf"' });
      res.end(pdf);
    },

    // ---------- entrada ----------
    'GET /admin/api/entrevistas/entrada': async () => {
      const ed = await edicionActiva();
      return { edicion: ed.nombre, fecha: ed.fecha, qr: ed.qr, dentro: await q('SELECT email, entrada_en, por FROM asistencia WHERE edicion_id = ? ORDER BY entrada_en DESC', [ed.id]) };
    },
    'POST /admin/api/entrevistas/entrada': async (req) => {
      const d = await leerJson(req);
      const ed = await edicionActiva();
      const r = d.codigo ? (await porCodigo(d.codigo))?.r : store.inscritos().find((x) => x.email.trim().toLowerCase() === String(d.email || '').trim().toLowerCase());
      if (!r) throw fallo(404, 'No está inscrito');
      const email = r.email.trim().toLowerCase();
      const turnos = await q('SELECT t.inicio, t.mesa, t.estado, p.nombre AS empresa FROM turnos t JOIN empresas p ON p.id = t.empresa_id JOIN candidatos c ON c.id = t.candidato_id WHERE c.edicion_id = ? AND c.email = ? ORDER BY t.inicio', [ed.id, email]);
      // leer un codigo solo registra la entrada si ese modo esta activo; marcar a mano desde Inscritos, siempre
      if (d.codigo && ed.qr === 'no') throw fallo(409, 'Los códigos QR están apagados');
      if (d.codigo && ed.qr === 'entrevistas') return { nombre: r.nombre, uni: r.uni, email, turnos };
      const a = await q('INSERT IGNORE INTO asistencia (edicion_id, email, entrada_en, por) VALUES (?, ?, UTC_TIMESTAMP(), ?)', [ed.id, email, usuario(req)]);
      const [fila] = await q('SELECT entrada_en FROM asistencia WHERE edicion_id = ? AND email = ?', [ed.id, email]);
      return { nombre: r.nombre, uni: r.uni, email, ya: !a.affectedRows, hora: fila.entrada_en, turnos };
    },
    'DELETE /admin/api/entrevistas/entrada': async (req, res, url) => {
      const ed = await edicionActiva();
      await q('DELETE FROM asistencia WHERE edicion_id = ? AND email = ?', [ed.id, url.searchParams.get('email') || '']);
      return { ok: true };
    },

    // ---------- horario ----------
    'GET /admin/api/entrevistas/horario': async (req, res, url) => datosHorario(await edicionDe(url.searchParams.get('ed'))),
    'PUT /admin/api/entrevistas/horario': async (req) => {
      const d = await leerJson(req);
      const ed = await edicionDe(d.ed);
      const m = Number(d.ee_min);
      if (!HORA.test(d.ee_inicio) || !HORA.test(d.ee_fin) || !Number.isInteger(m) || m < 5 || m > 60 || min(d.ee_fin) - min(d.ee_inicio) < m) throw fallo(400, 'Revisa las horas y la duración');
      await q('UPDATE ediciones SET ee_inicio = ?, ee_fin = ?, ee_min = ?, horario = ? WHERE id = ?', [d.ee_inicio, d.ee_fin, m, d.horario === true ? 1 : 0, ed.id]);
      // lo que ya no cae en ningun hueco se quita
      const validas = horas({ ee_inicio: d.ee_inicio, ee_fin: d.ee_fin, ee_min: m });
      const r = await q(`DELETE t FROM turnos t JOIN empresas e ON e.id = t.empresa_id WHERE e.edicion_id = ? AND t.estado = 'prevista' AND t.inicio NOT IN (${validas.map(() => '?').join(',')})`, [ed.id, ...validas]);
      return { quitadas: r.affectedRows };
    },
    'POST /admin/api/entrevistas/horario/generar': async (req) => {
      const ed = await edicionDe((await leerJson(req)).ed);
      const d = await datosHorario(ed);
      if (d.turnos.some((t) => t.estado !== 'prevista')) throw fallo(409, 'Ya hay entrevistas hechas. Cambia los huecos a mano.');
      const n = d.horas.length;
      const pares = [];
      const fuera = [];
      for (const e of d.empresas) {
        const suyas = d.pedidas.filter((x) => x.empresa_id === e.id);
        // primero las que pidio antes; lo que no cabe en sus mesas se queda fuera
        suyas.forEach((x, i) => (i < n * e.mesas ? pares.push({ empresa: e.id, mesa: (i % e.mesas) + 1, candidato: x.candidato_id }) : fuera.push({ empresa: e.id, candidato: x.candidato_id })));
      }
      const r = repartir(pares, n);
      await q("DELETE t FROM turnos t JOIN empresas e ON e.id = t.empresa_id WHERE e.edicion_id = ? AND t.estado = 'prevista'", [ed.id]);
      for (const x of r.dentro) await q('INSERT INTO turnos (empresa_id, candidato_id, mesa, inicio) VALUES (?, ?, ?, ?)', [x.empresa, x.candidato, x.mesa, d.horas[x.hueco]]);
      return { puestas: r.dentro.length, fuera: fuera.length + r.fuera.length };
    },
    // poner (candidato) o vaciar un hueco a mano
    'PUT /admin/api/entrevistas/horario/turno': async (req) => {
      const d = await leerJson(req);
      const [e] = await q("SELECT id, edicion_id, mesas FROM empresas WHERE id = ? AND entrevistas = 1 AND estado = 'confirmada'", [idDe(d.empresa)]);
      if (!e) throw fallo(404, 'No disponible');
      const ed = await edicionDe(e.edicion_id);
      const mesa = idDe(d.mesa);
      if (!horas(ed).includes(d.inicio) || mesa < 1 || mesa > e.mesas) throw fallo(400, 'Ese hueco no existe');
      const cand = idDe(d.candidato);
      if (cand) {
        const [c] = await q("SELECT nombre FROM candidatos WHERE id = ? AND edicion_id = ? AND estado = 'aprobado'", [cand, ed.id]);
        if (!c) throw fallo(400, 'Ese perfil no está aprobado');
        if (!(await q('SELECT 1 FROM marcas WHERE empresa_id = ? AND candidato_id = ?', [e.id, cand])).length) throw fallo(400, 'La empresa no ha pedido esa entrevista');
        const [otro] = await q('SELECT e.nombre FROM turnos t JOIN empresas e ON e.id = t.empresa_id WHERE t.candidato_id = ? AND t.inicio = ? AND t.empresa_id <> ?', [cand, d.inicio, e.id]);
        if (otro) throw fallo(409, `${c.nombre} ya está con ${otro.nombre} a esa hora`);
      }
      if ((await q("SELECT 1 FROM turnos WHERE empresa_id = ? AND ((mesa = ? AND inicio = ?) OR candidato_id = ?) AND estado <> 'prevista'", [e.id, mesa, d.inicio, cand])).length) throw fallo(409, 'Esa entrevista ya está cerrada');
      await q('DELETE FROM turnos WHERE empresa_id = ? AND ((mesa = ? AND inicio = ?) OR candidato_id = ?)', [e.id, mesa, d.inicio, cand]);
      if (cand) await q('INSERT INTO turnos (empresa_id, candidato_id, mesa, inicio) VALUES (?, ?, ?, ?)', [e.id, cand, mesa, d.inicio]);
      return { ok: true };
    },
    'PUT /admin/api/entrevistas/horario/estado': async (req) => { const d = await leerJson(req); return ponerEstado('id = ?', [idDe(d.id)], d.estado); },
    'PUT /entrevistas/empresa/turno': async (req) => { const { e } = await empresa(req); const d = await leerJson(req); return ponerEstado('id = ? AND empresa_id = ?', [idDe(d.id), e.id], d.estado); },

    // ---------- informe ----------
    'GET /admin/api/entrevistas/informe': async (req, res, url) => informe(idDe(url.searchParams.get('id'))),
    'GET /entrevistas/empresa/informe': async (req) => {
      const { e, ed } = await empresa(req, false);
      if (hoy() <= ed.fecha) throw fallo(403, 'El informe se publica al acabar el congreso');
      return informe(e.id);
    },
    'POST /admin/api/entrevistas/empresa/informe': async (req) => {
      const [e] = await q("SELECT e.nombre, e.email, e.lang, d.nombre AS edicion, d.fecha FROM empresas e JOIN ediciones d ON d.id = e.edicion_id WHERE e.id = ? AND e.estado = 'confirmada'", [idDe((await leerJson(req)).id)]);
      if (!e) throw fallo(404, 'No disponible');
      if (hoy() <= e.fecha) throw fallo(400, 'La empresa podrá verlo a partir del día siguiente al congreso');
      await mandar(e.email, correos.informeEmpresa({ empresa: e.nombre, edicion: e.edicion, url: `${BASE}/entrevistas/empresa/${e.lang === 'ca' ? '?l=ca' : ''}#informe`, lang: e.lang }));
      return { ok: true };
    },
  };
};
