// Envio de correo con reintentos. Compartido por la API y por la tarea diaria (recordatorios.js).
// Dos proveedores, cada uno reserva del otro (Brevo, si BREVO_API_KEY y BREVO_ACTIVO=si):
//  - Brevo, primero para lo imprescindible (via 'brevo'): accesos de estudiantes y empresas, cambios pedidos, informe.
//  - Resend, primero para todo lo demas: confirmaciones, avisos, campanas, encuesta, correo manual.
// Por Brevo va con diseno (HTML) y texto. En el plan gratis Brevo cambia los enlaces del HTML por los suyos de seguimiento
// (comprobado el 2026-12-02): aceptado por Guillermo el 2026-12-02 para no perder el diseno. Esta dicho en la privacidad.
const { aviso } = require('./avisos');

const RESEND_API_KEY = process.env.RESEND_API_KEY;
const reserva = () => process.env.BREVO_ACTIVO === 'si' && !!process.env.BREVO_API_KEY;

async function pedir(nombre, url, headers, cuerpo) {
  const res = await fetch(url, { method: 'POST', signal: AbortSignal.timeout(20_000), headers: { ...headers, 'Content-Type': 'application/json' }, body: JSON.stringify(cuerpo) });
  if (res.ok) return;
  const err = new Error(`${nombre} respondió ${res.status}: ${(await res.text().catch(() => '')).slice(0, 300)}`);
  err.status = res.status;
  throw err;
}
async function porResend(p) {
  if (!RESEND_API_KEY) throw new Error('RESEND_API_KEY no configurada');
  await pedir('Resend', 'https://api.resend.com/emails', { Authorization: `Bearer ${RESEND_API_KEY}` }, p);
}
const direccion = (s) => { const m = /^(.*?)\s*<([^>]+)>$/.exec(s); return m ? { name: m[1], email: m[2] } : { email: s }; };
const lista = (v) => (Array.isArray(v) ? v : [v]).map(direccion);
async function porBrevo(p) {
  await pedir('Brevo', 'https://api.brevo.com/v3/smtp/email', { 'api-key': process.env.BREVO_API_KEY }, {
    sender: direccion(p.from), to: lista(p.to), subject: p.subject,
    ...(p.html ? { htmlContent: p.html } : {}),
    textContent: p.text || String(p.html).replace(/<br\s*\/?>|<\/(p|div|h\d|li)>/gi, '\n').replace(/<[^>]+>/g, '').replace(/&nbsp;/g, ' ').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&').trim(),
    ...(p.reply_to ? { replyTo: direccion(Array.isArray(p.reply_to) ? p.reply_to[0] : p.reply_to) } : {}),
    ...(p.attachments ? { attachment: p.attachments.map((a) => ({ name: a.filename, content: a.content })) } : {}),
  });
}

// un 400 o 422 es culpa del mensaje o de la direccion: no se arregla repitiendo ni cambiando de proveedor
const delMensaje = (err) => err.status === 400 || err.status === 422;
const permanente = (err) => err.status >= 400 && err.status < 500 && err.status !== 429;
async function sendWithRetry(payload, via = 'resend', tries = 3) {
  if (via === 'brevo' && reserva()) {
    try { return await porBrevo(payload); } catch (err) {
      if (delMensaje(err) && err.status !== 400) throw err;
      console.error('Brevo no ha podido, sale por Resend:', err.message);
      aviso('sistema', 'Brevo no puede enviar', 'Los accesos están saliendo por Resend.');
    }
  }
  for (let i = 1; ; i++) {
    try {
      return await porResend(payload);
    } catch (err) {
      if (delMensaje(err)) throw err;
      if (i < tries && !permanente(err)) { await new Promise((r) => setTimeout(r, i * 1500)); continue; }
      if (!reserva() || via === 'brevo') throw err;
      try { await porBrevo(payload); } catch (err2) { console.error(err2.message); throw err; }
      console.error('Resend no ha podido, sale por Brevo:', err.message);
      aviso('sistema', 'Resend no puede enviar', 'Los correos están saliendo por Brevo.');
      return undefined;
    }
  }
}

module.exports = { sendWithRetry, reserva };
