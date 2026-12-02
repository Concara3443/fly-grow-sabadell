// Cuentas y sesiones de la organizacion (/admin). Contrasenas con scrypt; sesion en cookie HttpOnly de 12 horas.
// Las cuentas antiguas (htpasswd de nginx) valen una vez: al entrar se pasan aqui.
const crypto = require('crypto');
const fs = require('fs');
const path = require('path');
const { execFile } = require('child_process');
const { promisify } = require('util');

const scrypt = promisify(crypto.scrypt);
const OPC = { N: 32768, r: 8, p: 1, maxmem: 64 * 1024 * 1024 };
const HTPASSWD = process.env.HTPASSWD || path.join(__dirname, '..', '..', 'flyandgrow-auth', 'htpasswd');
const HORAS = 12;
const sha = (s) => crypto.createHash('sha256').update(s).digest('hex');
const fallo = (status, error) => Object.assign(new Error(error), { status });
const USUARIO = /^[a-z0-9._-]{3,32}$/;

const TABLAS = [
  'CREATE TABLE IF NOT EXISTS cuentas (usuario VARCHAR(32) PRIMARY KEY, clave VARCHAR(200) NOT NULL, creada DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP) ENGINE=InnoDB',
  `CREATE TABLE IF NOT EXISTS sesiones_panel (token_hash CHAR(64) PRIMARY KEY, usuario VARCHAR(32) NOT NULL, exp DATETIME NOT NULL,
    FOREIGN KEY (usuario) REFERENCES cuentas(usuario) ON DELETE CASCADE) ENGINE=InnoDB`,
  // cuentas antiguas ya pasadas o eliminadas: su contrasena de nginx no vuelve a valer
  'CREATE TABLE IF NOT EXISTS cuentas_migradas (usuario VARCHAR(32) PRIMARY KEY) ENGINE=InnoDB',
];

async function cifrar(clave) {
  const sal = crypto.randomBytes(16);
  return `s1$${sal.toString('hex')}$${(await scrypt(clave, sal, 32, OPC)).toString('hex')}`;
}
async function coincide(clave, guardada) {
  const [v, sal, h] = String(guardada).split('$');
  if (v !== 's1' || !h) return false;
  return crypto.timingSafeEqual(await scrypt(clave, Buffer.from(sal, 'hex'), 32, OPC), Buffer.from(h, 'hex'));
}
// mismo tiempo exista o no el usuario
const RELLENO = `s1$${'0'.repeat(32)}$${'0'.repeat(64)}`;

// cuenta antigua de nginx ($apr1$ o $6$, via openssl)
async function antigua(usuario, clave) {
  let hash;
  try { hash = fs.readFileSync(HTPASSWD, 'utf8').split('\n').find((l) => l.startsWith(`${usuario}:`))?.slice(usuario.length + 1).trim(); } catch { return false; }
  const m = /^\$(apr1|6)\$([./0-9A-Za-z]{1,16})\$/.exec(hash || '');
  if (!m || /[\r\n]/.test(clave)) return false;
  return new Promise((ok) => {
    const p = execFile('openssl', ['passwd', `-${m[1]}`, '-salt', m[2], '-stdin'], { timeout: 5000 }, (err, out) => {
      const a = Buffer.from(String(out || '').trim());
      const b = Buffer.from(hash);
      ok(!err && a.length === b.length && crypto.timingSafeEqual(a, b));
    });
    p.stdin.on('error', () => {});
    p.stdin.end(`${clave}\n`);
  });
}

// intentos fallidos cada 15 minutos: 5 por usuario e IP, 30 por IP y 60 por usuario en total (ataques repartidos)
const fallos = new Map();
setInterval(() => fallos.clear(), 15 * 60_000).unref();
const suma = (k) => fallos.set(k, (fallos.get(k) || 0) + 1);
let enCurso = 0;

module.exports = (q) => {
  const bloqueado = (u, ip) => (fallos.get(`${u}|${ip}`) || 0) >= 5 || (fallos.get(`ip|${ip}`) || 0) >= 30 || (fallos.get(`u|${u}`) || 0) >= 60;
  const codigo = (req) => (/(?:^|;\s*)fyg_o=([a-f0-9]{64})(?:;|$)/.exec(req.headers.cookie || '') || [])[1];
  const galleta = (t, seg) => `fyg_o=${t}; Path=/admin; Max-Age=${seg}; HttpOnly; Secure; SameSite=Strict`;
  function revisar(clave) {
    if (typeof clave !== 'string' || clave.length < 10 || clave.length > 128 || /[\r\n]/.test(clave)) throw fallo(400, 'La contraseña necesita al menos 10 caracteres.');
  }

  async function entrar(usuario, clave, ip) {
    const u = String(usuario || '').trim().toLowerCase();
    if (typeof clave !== 'string' || clave.length > 128 || !USUARIO.test(u)) throw fallo(401, 'Usuario o contraseña incorrectos');
    if (bloqueado(u, ip)) throw fallo(429, 'Demasiados intentos. Espera 15 minutos.');
    if (enCurso >= 4) throw fallo(429, 'Prueba otra vez dentro de un momento.');
    // se cuenta antes de comprobar: intentos simultaneos no se cuelan
    const claves = [`${u}|${ip}`, `ip|${ip}`, `u|${u}`];
    claves.forEach(suma);
    enCurso++;
    let bien;
    try {
      const [c] = await q('SELECT clave FROM cuentas WHERE usuario = ?', [u]);
      bien = await coincide(clave, c ? c.clave : RELLENO) && !!c;
      if (!c && !(await q('SELECT 1 FROM cuentas_migradas WHERE usuario = ?', [u])).length && await antigua(u, clave)) {
        await q('INSERT IGNORE INTO cuentas (usuario, clave) VALUES (?, ?)', [u, await cifrar(clave)]);
        await q('INSERT IGNORE INTO cuentas_migradas (usuario) VALUES (?)', [u]);
        bien = true;
      }
    } finally { enCurso--; }
    if (!bien) throw fallo(401, 'Usuario o contraseña incorrectos');
    claves.forEach((k) => fallos.set(k, Math.max(0, (fallos.get(k) || 1) - 1)));
    const t = crypto.randomBytes(32).toString('hex');
    await q('DELETE FROM sesiones_panel WHERE exp < UTC_TIMESTAMP()');
    await q(`INSERT INTO sesiones_panel (token_hash, usuario, exp) VALUES (?, ?, UTC_TIMESTAMP() + INTERVAL ${HORAS} HOUR)`, [sha(t), u]);
    return t;
  }

  // quien hace la peticion, o null
  async function quien(req) {
    const t = codigo(req);
    if (!t) return null;
    const [s] = await q('SELECT usuario FROM sesiones_panel WHERE token_hash = ? AND exp > UTC_TIMESTAMP()', [sha(t)]);
    return s ? s.usuario : null;
  }

  return {
    entrar,
    quien,
    cookie: (t) => galleta(t, HORAS * 3600),
    async salir(req) {
      const t = codigo(req);
      if (t) await q('DELETE FROM sesiones_panel WHERE token_hash = ?', [sha(t)]);
      return galleta('', 0);
    },
    lista: async () => (await q('SELECT usuario FROM cuentas ORDER BY usuario')).map((x) => x.usuario),
    async crear(usuario, clave) {
      const u = String(usuario || '').trim().toLowerCase();
      if (!USUARIO.test(u)) throw fallo(400, 'Usuario: de 3 a 32 letras minúsculas, números, punto o guion.');
      revisar(clave);
      const r = await q('INSERT IGNORE INTO cuentas (usuario, clave) VALUES (?, ?)', [u, await cifrar(clave)]);
      if (!r.affectedRows) throw fallo(409, 'Ese usuario ya existe.');
      await q('INSERT IGNORE INTO cuentas_migradas (usuario) VALUES (?)', [u]);
    },
    async borrar(usuario, yo) {
      if (usuario === yo) throw fallo(400, 'No puedes borrar tu propia cuenta.');
      if (!(await q('DELETE FROM cuentas WHERE usuario = ?', [usuario])).affectedRows) throw fallo(404, 'Ese usuario no existe.');
    },
    // cambiar la propia: pide la actual y cierra las demas sesiones
    async cambiar(req, yo, actual, nueva) {
      if (bloqueado(yo, 'cambio')) throw fallo(429, 'Demasiados intentos. Espera 15 minutos.');
      const [c] = await q('SELECT clave FROM cuentas WHERE usuario = ?', [yo]);
      if (typeof actual !== 'string' || actual.length > 128 || !c || !(await coincide(actual, c.clave))) {
        suma(`${yo}|cambio`);
        throw fallo(400, 'La contraseña actual no es correcta.');
      }
      revisar(nueva);
      await q('UPDATE cuentas SET clave = ? WHERE usuario = ?', [await cifrar(nueva), yo]);
      await q('DELETE FROM sesiones_panel WHERE usuario = ? AND token_hash <> ?', [yo, sha(codigo(req) || '')]);
    },
  };
};
module.exports.TABLAS = TABLAS;
