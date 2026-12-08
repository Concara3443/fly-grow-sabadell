// Tarea diaria (systemd timer flyandgrow-recordatorios):
//  1. reenvia los correos que quedaron en cola (Resend fallo o se lleno el cupo del dia)
//  2. borra los perfiles de Entrevistas Express caducados (y todos al llegar la fecha de borrado)
//  3. si hoy toca, manda recordatorio / encuesta a todos los inscritos (una sola vez por persona y tipo)
// Uso: node recordatorios.js            -> tarea normal
//      node recordatorios.js --dry-run  -> dice que haria, sin mandar nada
const store = require('./store');
const entrevistas = require('./entrevistas');
const { aviso } = require('./avisos');
const { recordatorio, avisoEmpresasEntrevistas } = require('./emails');
const { sendWithRetry } = require('./mailer');

const FROM_EMAIL = process.env.FROM_EMAIL || 'Fly & Grow <onboarding@resend.dev>';
const REPLY_TO_EMAIL = process.env.REPLY_TO_EMAIL || (process.env.NOTIFY_EMAIL || '1707653@uab.cat').split(',')[0].trim();
const DRY = process.argv.includes('--dry-run');

// Cada campana se reparte en varios dias: el plan gratis de Resend permite 100 correos/dia
// (cada destinatario cuenta) y hay que dejar sitio a las inscripciones y avisos del propio dia.
// Quien no lo recibe un dia, lo recibe al siguiente dentro de la ventana.
const CAMPANAS = [
  // solo a quien marco Entrevistas Express y aun no tiene el perfil completo: cierra el 25 de abril
  { tipo: 'cierre', desde: '2027-04-21', hasta: '2027-04-23', soloEntrevistas: true },
  { tipo: 'dia', desde: '2027-05-01', hasta: '2027-05-04' },
  { tipo: 'encuesta', desde: '2027-05-06', hasta: '2027-05-09' },
];
// Nota: tope fijo por ejecucion, no mide lo ya gastado hoy; con plan Pro de Resend subir MAX_POR_DIA
const MAX_POR_DIA = Number(process.env.MAX_POR_DIA || 70);

const hoy = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Madrid' }).format(new Date());
const pausa = (ms) => new Promise((r) => setTimeout(r, ms));

// correos que no salieron (avisos al equipo y confirmaciones): se reintentan hasta 7 dias. Un 4xx no se arregla solo
async function reintentarAvisos() {
  const pendientes = store.readAll('avisos-pendientes');
  if (!pendientes.length || DRY) return;
  const fuera = new Set();
  for (const p of pendientes.slice(0, MAX_POR_DIA)) {
    try {
      await sendWithRetry(p.payload);
      fuera.add(p.fecha);
    } catch (err) {
      console.error('sigue sin salir:', p.payload.subject, err.message);
      const perdido = (err.status >= 400 && err.status < 500 && err.status !== 429) || Date.now() - Date.parse(p.fecha) > 7 * 86400000;
      if (perdido) { fuera.add(p.fecha); await aviso('sistema', 'Correo que no ha podido salir', `${p.payload.subject}, para ${p.payload.to}`); }
    }
    await pausa(600);
  }
  // se vuelve a leer: puede haber entrado alguno mientras tanto
  store.rewrite('avisos-pendientes', store.readAll('avisos-pendientes').filter((p) => !fuera.has(p.fecha)));
  console.log(`correos pendientes: ${pendientes.length}, resueltos ${fuera.size}`);
}

async function campana(tipo, soloEntrevistas) {
  const yaEnviados = new Set(store.readAll('enviados').filter((e) => e.tipo === tipo).map((e) => e.email.toLowerCase()));
  const faltan = store.inscritos().filter((r) => !yaEnviados.has(r.email.toLowerCase()) && (!soloEntrevistas || r.speedcheck));
  const listos = soloEntrevistas ? await entrevistas.conPerfil() : new Set();
  const quedan = faltan.filter((r) => !listos.has(r.email.toLowerCase()));
  const destino = quedan.slice(0, MAX_POR_DIA);
  console.log(`${tipo}: ${quedan.length} por enviar (${yaEnviados.size} ya enviados); hoy salen ${destino.length}`);
  if (quedan.length > MAX_POR_DIA && hoy() === CAMPANAS.find((c) => c.tipo === tipo).hasta) {
    console.error(`${tipo}: ultimo dia de la ventana y quedan ${quedan.length - MAX_POR_DIA} sin enviar: ampliar la ventana`);
  }
  for (const r of destino) {
    if (DRY) continue;
    let extra = {};
    try { extra = await entrevistas.datosCorreo(r.email); } catch (err) { console.error('datos del correo:', err.message); }
    const { subject, html, text } = recordatorio({ nombre: r.nombre, speedcheck: r.speedcheck, lang: r.lang, tipo, ...extra });
    try {
      await sendWithRetry({ from: FROM_EMAIL, to: r.email, reply_to: REPLY_TO_EMAIL, subject, html, text });
      store.append('enviados', { tipo, email: r.email });
    } catch (err) {
      console.error(`${tipo}: no sale a ${r.email}:`, err.message, '(se reintenta en la proxima ejecucion)');
    }
    await pausa(600); // limite de Resend: 2 envios por segundo
  }
}

// a los perfiles aprobados: que empresas hay y enlace para elegirlas. De 4 a 2 dias antes de que acabe el plazo de la edicion
async function avisoEmpresas() {
  const ed = await entrevistas.edicionActiva();
  if (!ed) return;
  const antes = (n) => new Date(Date.parse(ed.elegir) - n * 86400000).toISOString().slice(0, 10);
  if (hoy() < antes(4) || hoy() > antes(2)) return;
  const empresas = await entrevistas.empresasDe(ed.id);
  if (!empresas.length) return console.error('empresas: no hay ninguna publicada en el panel, no se avisa a nadie');
  const tipo = `empresas-${ed.id}`;
  const ya = new Set(store.readAll('enviados').filter((e) => e.tipo === tipo).map((e) => e.email));
  const faltan = (await entrevistas.aprobados(ed.id)).filter((c) => !ya.has(c.email));
  console.log(`${tipo}: ${faltan.length} por enviar; hoy salen ${Math.min(faltan.length, MAX_POR_DIA)}`);
  for (const c of faltan.slice(0, MAX_POR_DIA)) {
    if (DRY) continue;
    try {
      const m = avisoEmpresasEntrevistas({ nombre: c.nombre, empresas, elegir: ed.elegir, url: await entrevistas.enlaceEstudiante(c), lang: c.lang });
      await sendWithRetry({ from: FROM_EMAIL, to: c.email, reply_to: REPLY_TO_EMAIL, ...m });
      store.append('enviados', { tipo, email: c.email });
    } catch (err) {
      console.error(`${tipo}: no sale a`, c.email, ':', err.message);
    }
    await pausa(600);
  }
}

// el dia siguiente a que acabe el plazo de elegir, si nadie lo ha hecho, el horario se genera y se publica solo
// y se avisa al equipo para que lo revise. Antes de la campana 'dia' de la misma ejecucion, asi el recordatorio lleva las horas
async function horarioSolo() {
  const ed = await entrevistas.edicionActiva();
  if (!ed || hoy() <= ed.elegir || hoy() > ed.fecha || ed.horario) return;
  const [{ n }] = await entrevistas.q('SELECT COUNT(*) AS n FROM turnos t JOIN empresas e ON e.id = t.empresa_id WHERE e.edicion_id = ?', [ed.id]);
  if (Number(n)) return; // ya hay horario hecho a mano: no se toca
  if (DRY) return console.log('horario: se generaria hoy');
  const r = await require('./evento').generarHorario(ed);
  if (!r.puestas) return;
  await entrevistas.q('UPDATE ediciones SET horario = 1 WHERE id = ?', [ed.id]);
  console.log('horario generado y publicado:', r);
  await aviso('sistema', 'Horario generado: revísalo', `${r.puestas} entrevistas con hora${r.fuera ? ` y ${r.fuera} sin hueco` : ''}. Ya lo ven estudiantes y empresas. Panel del equipo, Horario.`);
}

(async () => {
  await reintentarAvisos();
  if (!DRY) {
    try {
      console.log('entrevistas: perfiles borrados:', await entrevistas.purgar());
    } catch (err) {
      console.error('entrevistas: no se ha podido borrar lo caducado:', err.message);
      await aviso('sistema', 'Fallo en la tarea diaria', err.message);
      process.exitCode = 1; // que el servicio salga en rojo, pero los recordatorios se mandan igual
    }
  }
  try { await avisoEmpresas(); } catch (err) { console.error('empresas:', err.message); process.exitCode = 1; }
  try { await horarioSolo(); } catch (err) { console.error('horario:', err.message); await aviso('sistema', 'No se ha podido generar el horario', err.message); process.exitCode = 1; }
  const c = CAMPANAS.find((x) => hoy() >= x.desde && hoy() <= x.hasta);
  if (c) await campana(c.tipo, c.soloEntrevistas);
  else console.log(`hoy (${hoy()}) no toca ningun recordatorio`);
})().catch((err) => { console.error(err); process.exitCode = 1; }).finally(() => entrevistas.cerrar());
