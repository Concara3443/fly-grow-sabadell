const http = require('http');
const fs = require('fs');
const path = require('path');

const PORT = process.env.PORT || 3010;
// avisos al equipo: admite varias direcciones separadas por comas
const NOTIFY_EMAIL = (process.env.NOTIFY_EMAIL || '1707653@uab.cat').split(',').map((e) => e.trim()).filter(Boolean);
const FROM_EMAIL = process.env.FROM_EMAIL || 'Fly & Grow <onboarding@resend.dev>';
const REPLY_TO_EMAIL = process.env.REPLY_TO_EMAIL || NOTIFY_EMAIL[0];
// mismos .ics (con avisos el dia antes y 3 h antes) y enlaces de Google Calendar que usa la web
const ICS_BASE64 = {
  es: fs.readFileSync(path.join(__dirname, '..', 'assets', 'flyandgrow-2027.ics')).toString('base64'),
  ca: fs.readFileSync(path.join(__dirname, '..', 'assets', 'flyandgrow-2027-ca.ics')).toString('base64'),
};
const { confirmacion, empresaCopia, correoManual } = require('./emails');
const { sendWithRetry, reserva } = require('./mailer');
const store = require('./store');
const entrevistas = require('./entrevistas');
const { aviso } = require('./avisos');
const URLS = require('./urls');
// el contador publico "Ya somos X inscritos" solo se ensena a partir de este numero
const PUBLIC_COUNT_MIN = Number(process.env.PUBLIC_COUNT_MIN || 100);

function escapeHtml(s) {
  return String(s).replace(/[&<>"']/g, (c) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  }[c]));
}

function isValidEmail(s) {
  return typeof s === 'string' && s.length <= 200 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s);
}

// en una sola linea: los nombres acaban en asuntos de correo y hojas de calculo
const unaLinea = (s) => typeof s !== 'string' || !/[\u0000-\u001f\u007f]/.test(s);
function isNonEmptyString(s, maxLen) {
  return typeof s === 'string' && s.trim().length > 0 && s.length <= maxLen;
}

function correoConfirmacion({ nombre, email, speedcheck, lang, codigo, perfil, entrada }) {
  const l = lang === 'ca' ? 'ca' : 'es';
  const { subject, html, text } = confirmacion({ nombre, speedcheck, lang: l, codigo, perfil, entrada });
  return { from: FROM_EMAIL, to: email, reply_to: REPLY_TO_EMAIL, subject, html, text, attachments: [{ filename: 'flyandgrow-2027.ics', content: ICS_BASE64[l] }] };
}

const PAQUETES = ['Despegue', 'Conexión', 'Altitud', 'Primera Clase', 'Por decidir'];

// cualquier envio: 3 intentos (ver mailer.js)
const resendSend = (payload) => sendWithRetry({ from: FROM_EMAIL, ...payload });

// aviso al equipo: si tras los reintentos no sale, queda en cola y el script diario lo reenvia hasta que llegue
async function notifyTeam(payload) {
  const full = { from: FROM_EMAIL, to: NOTIFY_EMAIL, ...payload };
  try {
    await sendWithRetry(full);
  } catch (err) {
    store.append('avisos-pendientes', { payload: full, error: err.message });
    throw err;
  }
}

// solicitud de una empresa desde /empresas/: aviso al organizador (responder = la empresa)
async function sendEmpresaEmail({ empresa, contacto, email, paquete, mensaje, lang }) {
  const html = `
    <h2>Solicitud de empresa para Fly & Grow Sabadell 2027</h2>
    <p><b>Empresa:</b> ${escapeHtml(empresa)}</p>
    <p><b>Contacto:</b> ${escapeHtml(contacto)}</p>
    <p><b>Email:</b> ${escapeHtml(email)}</p>
    <p><b>Paquete:</b> ${escapeHtml(paquete)}</p>
    <p><b>Idioma de la web:</b> ${lang === 'ca' ? 'catalán' : 'castellano'}</p>
    ${mensaje ? `<p><b>Mensaje:</b><br>${escapeHtml(mensaje).replace(/\n/g, '<br>')}</p>` : ''}
  `;
  await notifyTeam({ reply_to: email, subject: `Empresa: ${empresa} (${paquete})`, html });
}

// copia para la empresa
async function sendEmpresaCopia({ empresa, contacto, email, paquete, lang }) {
  const { subject, html, text } = empresaCopia({ empresa, contacto, paquete, lang });
  await resendSend({ to: email, reply_to: REPLY_TO_EMAIL, subject, html, text });
}

// correo escrito desde el panel. Remitentes: cualquier direccion del dominio verificado en Resend
const REMITENTES = { contacto: 'Fly & Grow Sabadell <contacto@flyandgrow.es>', inscripciones: 'Fly & Grow Sabadell <inscripciones@flyandgrow.es>' };
const RESPUESTAS = [...new Set(['contacto@flyandgrow.es', REPLY_TO_EMAIL, 'flyandgrow.sabadell@gmail.com', NOTIFY_EMAIL[0]])];
function cuerpoManual({ subject, mensaje, formato, diseno }) {
  const html = formato === 'html' ? mensaje : `<p>${escapeHtml(mensaje).replace(/\n/g, '<br>')}</p>`;
  const texto = formato === 'html' ? mensaje.replace(/<style[\s\S]*?<\/style>/gi, '').replace(/<br\s*\/?>|<\/p>|<\/div>/gi, '\n').replace(/<[^>]+>/g, '').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').trim() : mensaje;
  return { html: diseno ? correoManual({ titulo: subject, cuerpo: html }) : html, text: texto || subject };
}

function readJsonBody(req, maxBytes) {
  return new Promise((resolve, reject) => {
    let body = '';
    req.setEncoding('utf8'); // sin esto, una tilde partida entre dos trozos llega rota
    let tooBig = false;
    req.on('data', (chunk) => {
      body += chunk;
      if (body.length > maxBytes) {
        tooBig = true;
        req.destroy();
      }
    });
    req.on('end', () => {
      if (tooBig) return reject(new Error('demasiado grande'));
      try {
        resolve(JSON.parse(body));
      } catch {
        reject(new Error('JSON invalido'));
      }
    });
    req.on('error', reject);
  });
}

// limites en memoria: por IP (amplios, todo el campus sale por pocas) y de correos a una misma direccion
const cuentas = new Map();
setInterval(() => cuentas.clear(), 3600_000).unref();
function pasa(clave, max) {
  const n = (cuentas.get(clave) || 0) + 1;
  cuentas.set(clave, n);
  return n <= max;
}
const ipDe = (req) => String(req.headers['x-forwarded-for'] || '').split(',').pop().trim();
// nadie puede usar el formulario para llenar el buzon de otra persona ni para gastar el cupo de Resend
const enviosA = new Map();
let enviosHoy = [];
function puedeEnviar(email, maxDia = Number(process.env.MAX_FORM_DIA || (reserva() ? 280 : 85))) {
  const ya = Date.now();
  const k = email.trim().toLowerCase();
  enviosHoy = enviosHoy.filter((x) => ya - x < 86400_000);
  const suyos = (enviosA.get(k) || []).filter((x) => ya - x < 86400_000);
  if (suyos.length >= 3) return 'repetido';
  if (enviosHoy.length >= maxDia) return 'lleno';
  if (enviosA.size > 5000) enviosA.clear();
  enviosA.set(k, [...suyos, ya]);
  enviosHoy.push(ya);
  return 'si';
}

async function atender(req, res) {
  const sendJson = (status, obj) => {
    res.writeHead(status, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' });
    res.end(JSON.stringify(obj));
  };

  // una sola forma de leer la ruta: si URL() la entiende distinta de como llega (barras invertidas, ..), fuera.
  // Sin esto, /a\..\admin/api/... pasaba el control de /admin/ y despues se trataba como /admin/api/...
  const cruda = req.url.split('?')[0];
  let ruta = '';
  try { ruta = new URL(req.url, 'http://x').pathname; } catch { /* se rechaza abajo */ }
  if (ruta !== cruda || !/^\/[\w./-]*$/.test(cruda) || cruda.includes('..') || cruda.includes('//')) return sendJson(404, { error: 'not found' });

  if (req.method === 'POST' && req.url === '/inscripcion') {
    let data;
    try {
      data = await readJsonBody(req, 10_000);
    } catch (err) {
      return sendJson(400, { error: err.message });
    }
    const { nombre, email, uni, speedcheck, lang } = data || {};
    if (data?.web) return sendJson(200, { ok: true }); // campo trampa: las personas no lo ven
    if (!pasa(`i:${ipDe(req)}`, 120)) return sendJson(429, { error: 'Demasiadas solicitudes' });
    const ref = typeof data?.ref === 'string' && /^[a-f0-9]{7}$/.test(data.ref) ? data.ref : '';
    if (!isNonEmptyString(nombre, 120) || !isValidEmail(email) || !isNonEmptyString(uni, 160) || !unaLinea(nombre) || !unaLinea(uni)) {
      return sendJson(400, { error: 'Faltan campos o son invalidos' });
    }
    // primero se guarda: si luego falla algun correo, la inscripcion no se pierde
    try {
      store.append('inscripciones', { nombre: nombre.trim(), email: email.trim(), uni: uni.trim(), speedcheck: !!speedcheck, lang: lang === 'ca' ? 'ca' : 'es', ref });
    } catch (err) {
      console.error('Error guardando inscripcion:', err.message);
      return sendJson(500, { error: 'No se pudo guardar' });
    }
    // sin correo al equipo por cada inscripcion: aviso al movil y panel
    aviso('inscripciones', 'Nueva inscripción', `${nombre.trim()}, ${uni.trim()}.${speedcheck ? ' Quiere entrevistas.' : ''} Van ${store.inscritos().length}.`, `${URLS.equipo}#inscritos`);
    // se guarda siempre; si ya se le ha escrito varias veces hoy, no se le manda otro correo
    const cupo = puedeEnviar(email);
    if (cupo === 'repetido') return sendJson(200, { ok: true, codigo: store.codigo(email) });
    let perfil = null;
    let entrada = '';
    try { entrada = await entrevistas.entradaDe(email); } catch (err) { console.error('Error con el codigo de entrada:', err.message); }
    if (speedcheck) {
      try { perfil = await entrevistas.prepararPerfil({ email, nombre: nombre.trim(), uni: uni.trim(), lang: lang === 'ca' ? 'ca' : 'es' }); } catch (err) { console.error('Error preparando el perfil:', err.message); }
    }
    // si no sale hoy (fallo o cupo lleno), queda en cola y lo manda la tarea diaria
    const correo = correoConfirmacion({ nombre, email: email.trim(), speedcheck: !!speedcheck, lang, codigo: store.codigo(email), perfil, entrada });
    let salio = false;
    try {
      if (cupo === 'lleno') throw new Error('cupo de correos del día lleno');
      await resendSend(correo);
      salio = true;
    } catch (err) {
      store.append('avisos-pendientes', { payload: correo, error: err.message });
      console.error('Confirmacion en cola:', err.message);
      aviso('sistema', 'Una confirmación sale mañana', err.message.slice(0, 120));
    }
    return sendJson(200, { ok: true, codigo: store.codigo(email), correo: salio });
  }

  if (req.method === 'POST' && req.url === '/empresa') {
    let data;
    try {
      data = await readJsonBody(req, 10_000);
    } catch (err) {
      return sendJson(400, { error: err.message });
    }
    const { empresa, contacto, email, paquete, mensaje, lang } = data || {};
    if (data?.web) return sendJson(200, { ok: true });
    if (!pasa(`e:${ipDe(req)}`, 15)) return sendJson(429, { error: 'Demasiadas solicitudes' });
    if (!isNonEmptyString(empresa, 120) || !isNonEmptyString(contacto, 120) || !isValidEmail(email)
      || !PAQUETES.includes(paquete) || (mensaje && !isNonEmptyString(mensaje, 2000)) || !unaLinea(empresa) || !unaLinea(contacto)) {
      return sendJson(400, { error: 'Faltan campos o son invalidos' });
    }
    try {
      store.append('empresas', { empresa: empresa.trim(), contacto: contacto.trim(), email: email.trim(), paquete, mensaje: mensaje || '', lang: lang === 'ca' ? 'ca' : 'es' });
    } catch (err) {
      console.error('Error guardando solicitud de empresa:', err.message);
      return sendJson(500, { error: 'No se pudo guardar' });
    }
    aviso('empresas', `Solicitud: ${empresa.trim()}`, `${paquete}. ${contacto.trim()}, ${email.trim()}.${mensaje ? ` ${mensaje}` : ''}`, `${URLS.equipo}#empresas`);
    try {
      await sendEmpresaEmail({ empresa, contacto, email, paquete, mensaje, lang });
    } catch (err) {
      console.error('Error enviando aviso de empresa:', err.message);
    }
    if (puedeEnviar(email) === 'si') try {
      await sendEmpresaCopia({ empresa, contacto, email, paquete, lang });
    } catch (err) {
      console.error('Error enviando copia a empresa', email, ':', err.message);
    }
    return sendJson(200, { ok: true });
  }

  if (req.method === 'GET' && req.url === '/stats') {
    const n = store.inscritos().length;
    return sendJson(200, n >= PUBLIC_COUNT_MIN ? { inscritos: n } : {});
  }

  // /admin/*: solo con sesion de la organizacion. req.panel = usuario; nadie puede ponerlo desde fuera
  if (req.url.startsWith('/admin/')) {
    const sitio = req.headers['sec-fetch-site'];
    if (req.method !== 'GET' && sitio && sitio !== 'same-origin') return sendJson(403, { error: 'not allowed' });
    try {
      if (req.method === 'POST' && ruta === '/admin/api/entrar') {
        const d = await readJsonBody(req, 2_000);
        const t = await entrevistas.cuentas.entrar(d?.usuario, d?.clave, ipDe(req));
        res.setHeader('Set-Cookie', entrevistas.cuentas.cookie(t));
        aviso('sistema', 'Entrada al panel', `${String(d.usuario).trim().toLowerCase()} desde ${ipDe(req)}.`);
        return sendJson(200, { ok: true });
      }
      if (req.method === 'POST' && ruta === '/admin/api/salir') {
        res.setHeader('Set-Cookie', await entrevistas.cuentas.salir(req));
        return sendJson(200, { ok: true });
      }
      req.panel = await entrevistas.cuentas.quien(req);
    } catch (err) {
      if (!err.status) console.error('panel:', err.message);
      if (err.status === 429) aviso('sistema', 'Intentos de entrar al panel', `Bloqueados desde ${ipDe(req)}.`);
      return sendJson(err.status || 500, { error: err.status ? err.message : 'No se ha podido comprobar el acceso' });
    }
    if (!req.panel) return sendJson(401, { error: 'Hay que entrar' });
  }

  // Entrevistas Express: /entrevistas/* y /admin/api/entrevistas* (estas, ya pasado el control de arriba)
  if (await entrevistas.manejar(req, res)) return;

  if (ruta === '/admin/api/usuarios') {
    const c = entrevistas.cuentas;
    try {
      if (req.method === 'POST') { const d = await readJsonBody(req, 2_000); await c.crear(d?.usuario, d?.password); }
      if (req.method === 'PUT') { const d = await readJsonBody(req, 2_000); await c.cambiar(req, req.panel, d?.actual, d?.nueva); }
      if (req.method === 'DELETE') await c.borrar(new URL(req.url, 'http://x').searchParams.get('u') || '', req.panel);
      return sendJson(200, { usuarios: await c.lista(), yo: req.panel });
    } catch (err) {
      return sendJson(err.status || 400, { error: err.status ? err.message : 'No se ha podido completar' });
    }
  }

  if (req.method === 'DELETE' && req.url.startsWith('/admin/api/inscrito?')) {
    const n = store.borrarInscrito(new URL(req.url, 'http://x').searchParams.get('email') || '');
    return sendJson(n ? 200 : 404, n ? { ok: true } : { error: 'No está inscrito' });
  }

  if (req.method === 'GET' && req.url === '/admin/api/datos') {
    const ins = store.inscritos().map((r) => ({ ...r, codigo: store.codigo(r.email) }));
    return sendJson(200, { inscritos: ins, referidos: store.referidos() });
  }

  if (req.method === 'GET' && req.url === '/admin/api/correo') return sendJson(200, { remitentes: REMITENTES, respuestas: RESPUESTAS });

  if (req.method === 'POST' && (req.url === '/admin/enviar' || req.url === '/admin/api/correo/vista')) {
    let data;
    try {
      data = await readJsonBody(req, 90_000);
    } catch (err) {
      return sendJson(400, { error: err.message });
    }
    const { to, subject, mensaje, de = 'inscripciones', responder = RESPUESTAS[0] } = data || {};
    if (!isNonEmptyString(subject, 200) || !isNonEmptyString(mensaje, 60_000)) return sendJson(400, { error: 'Faltan el asunto o el mensaje' });
    const cuerpo = cuerpoManual({ subject, mensaje, formato: data.formato === 'html' ? 'html' : 'texto', diseno: data.diseno === true });
    if (req.url !== '/admin/enviar') return sendJson(200, cuerpo);
    if (!isValidEmail(to) || !Object.hasOwn(REMITENTES, de) || !RESPUESTAS.includes(responder)) return sendJson(400, { error: 'Revisa el destinatario y el remitente' });
    try {
      await resendSend({ from: REMITENTES[de], to, reply_to: responder, subject, ...cuerpo });
      return sendJson(200, { ok: true });
    } catch (err) {
      console.error('Error enviando manual:', err.message);
      return sendJson(502, { error: 'No se pudo enviar el correo' });
    }
  }

  sendJson(404, { error: 'not found' });
}

// un fallo no previsto en una peticion no tira el servicio
const server = http.createServer((req, res) => atender(req, res).catch((err) => {
  console.error('peticion:', req.method, err.message);
  aviso('sistema', 'Error en la web', err.message.slice(0, 200));
  if (!res.headersSent) res.writeHead(500, { 'Content-Type': 'application/json' });
  res.end('{"error":"Error interno"}');
}));

server.headersTimeout = 15_000;
server.requestTimeout = 60_000;
server.listen(PORT, '127.0.0.1', () => {
  console.log(`flyandgrow-api escuchando en 127.0.0.1:${PORT}`);
});
