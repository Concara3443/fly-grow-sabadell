// Comun a los tres paneles. Al cambiarlo, subir ?v= en las tres paginas.
const $ = (id) => document.getElementById(id);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
let idioma = 'es';
const _ = (es, ca) => (idioma === 'ca' ? ca : es);
function elegirIdioma() {
  let g; try { g = localStorage.getItem('fygIdioma'); } catch {}
  idioma = (new URLSearchParams(location.search).get('l') || g) === 'ca' ? 'ca' : 'es';
  document.documentElement.lang = idioma;
}
function cambiarIdioma() {
  try { localStorage.setItem('fygIdioma', idioma === 'ca' ? 'es' : 'ca'); } catch {}
  history.replaceState(null, '', location.pathname + location.hash);
  location.reload();
}
// el codigo del correo llega tras la #: se cambia por una cookie de sesion y sale de la barra de direcciones
async function entrarConEnlace(api, ruta) {
  const m = /^#([a-f0-9]{64})$/.exec(location.hash);
  if (!m) return;
  history.replaceState(null, '', location.pathname + location.search);
  try { await api('POST', ruta, null, m[1]); } catch {}
}
function crearApi(base) {
  return async (metodo, ruta, cuerpo, codigo) => {
    const bin = cuerpo instanceof Blob;
    const res = await fetch(base + ruta, {
      method: metodo, cache: 'no-store', body: cuerpo && !bin ? JSON.stringify(cuerpo) : cuerpo || undefined,
      headers: { ...(codigo ? { Authorization: 'Bearer ' + codigo } : {}), ...(cuerpo ? { 'Content-Type': bin ? 'application/pdf' : 'application/json' } : {}) },
    });
    if (!res.ok) throw Object.assign(new Error((await res.json().catch(() => ({}))).error || ''), { status: res.status });
    return (res.headers.get('Content-Type') || '').includes('json') ? res.json() : res.blob();
  };
}
function toast(texto, mal) {
  document.querySelector('.toast')?.remove();
  const d = document.createElement('div');
  d.className = 'toast' + (mal ? ' mal' : ''); d.setAttribute('role', mal ? 'alert' : 'status'); d.textContent = texto;
  document.body.append(d);
  setTimeout(() => d.remove(), mal ? 7000 : 3500);
}
const fecha = (v, op) => new Intl.DateTimeFormat(idioma, op || { day: 'numeric', month: 'long' }).format(new Date(/^\d{4}-\d\d-\d\d$/.test(v) ? v + 'T12:00:00' : v));
const cuando = (v) => fecha(v, { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });

const GRADOS = ['Gestió Aeronàutica', 'Enginyeria Informàtica', 'Enginyeria de Dades', 'Enginyeria Química', 'Enginyeria Electrònica de Telecomunicació', 'Enginyeria de Sistemes de Telecomunicació', 'Intel·ligència Artificial'];
const CURSOS = { 1: ['1º', '1r'], 2: ['2º', '2n'], 3: ['3º', '3r'], 4: ['4º', '4t'], master: ['Máster', 'Màster'], titulado: ['Ya titulado', 'Ja titulat'] };
const BUSCA = { practicas: ['Prácticas', 'Pràctiques'], empleo: ['Empleo', 'Feina'], ambas: ['Prácticas o empleo', 'Pràctiques o feina'] };
const AREAS = { operaciones: ['Operaciones de vuelo', 'Operacions de vol'], aeropuertos: ['Aeropuertos y handling', 'Aeroports i handling'], navegacion: ['Navegación aérea', 'Navegació aèria'], mantenimiento: ['Mantenimiento', 'Manteniment'], comercial: ['Comercial', 'Comercial'], logistica: ['Carga y logística', 'Càrrega i logística'], calidad: ['Calidad y seguridad', 'Qualitat i seguretat'], datos: ['Datos y sistemas', 'Dades i sistemes'] };
const nom = (mapa, k) => (mapa[k] ? _(...mapa[k]) : k || '');
const areasDe = (c) => (c.areas || '').split(',').filter(Boolean);
const opciones = (mapa, sel, vacio) => (vacio ? `<option value="">${esc(vacio)}</option>` : '') + Object.keys(mapa).map((k) => `<option value="${k}" ${k === String(sel ?? '') ? 'selected' : ''}>${esc(nom(mapa, k))}</option>`).join('');

function cabecera({ donde, inicio, der }) {
  return `<header class="cab"><div class="cab-in"><a href="${inicio}"><img src="/assets/logo-white-s.png" alt="Fly &amp; Grow Sabadell"></a><span class="donde">${esc(donde)}</span><div class="der">${der}</div></div></header>`;
}
const botonIdioma = () => `<button type="button" data-idioma lang="${_('ca', 'es')}">${_('Català', 'Castellano')}</button>`;
document.addEventListener('click', (e) => { if (e.target.closest('[data-idioma]')) cambiarIdioma(); });
const pestanas = (lista, actual) => `<nav class="tabs"><div>${lista.map(([k, t, n]) => `<a href="#${k}" ${k === actual ? 'aria-current="page"' : ''}>${esc(t)}${n ? `<span class="num">${n}</span>` : ''}</a>`).join('')}</div></nav>`;

const detalleDe = (c) => { try { return { experiencia: [], formacion: [], idiomas: [], certificados: [], competencias: [], ...JSON.parse(c.detalle || '{}') }; } catch { return { experiencia: [], formacion: [], idiomas: [], certificados: [], competencias: [] }; } };
const periodo = (x) => [x.desde, x.hasta].filter(Boolean).join(' - ');
// ficha de candidato, igual para empresa, organizacion y la vista previa del estudiante
function fichaHtml(c, acciones = '') {
  const t = detalleDe(c);
  const bloque = (titulo, l) => (l.length ? `<h3 class="sec">${titulo}</h3><ul class="curr">${l.join('')}</ul>` : '');
  const f = [[_('Estudios', 'Estudis'), `${c.grado}, ${nom(CURSOS, c.curso)}`], [_('Busca', 'Busca'), nom(BUSCA, c.busca)],
    [_('Áreas', 'Àrees'), areasDe(c).map((a) => nom(AREAS, a)).join(', ')], [_('Inglés', 'Anglès'), c.ingles],
    [_('Idiomas', 'Idiomes'), [...t.idiomas.map((x) => (x.nivel ? `${x.idioma} (${x.nivel})` : x.idioma)), c.idiomas].filter(Boolean).join(', ')],
    [_('Competencias', 'Competències'), t.competencias.join(', ')], [_('Certificados', 'Certificats'), t.certificados.join('\n')],
    [_('Presentación', 'Presentació'), c.presentacion]].filter((x) => x[1]);
  return `<h2>${esc(c.nombre)}</h2>${acciones}<dl class="dat">${f.map(([k, v]) => `<dt>${k}</dt><dd>${esc(v)}</dd>`).join('')}
    <dt>${_('Correo', 'Correu')}</dt><dd><a href="mailto:${esc(c.email)}">${esc(c.email)}</a></dd>
    ${/^https:\/\//i.test(c.linkedin || '') ? `<dt>LinkedIn</dt><dd><a href="${esc(c.linkedin)}" target="_blank" rel="noopener noreferrer">${_('Ver perfil', 'Veure perfil')}</a></dd>` : ''}</dl>
    ${bloque(_('Experiencia', 'Experiència'), t.experiencia.map((x) => `<li><b>${esc(x.puesto)}</b>${x.empresa ? `, ${esc(x.empresa)}` : ''}<small>${esc(periodo(x))}</small>${x.descripcion ? `<p>${esc(x.descripcion)}</p>` : ''}</li>`))}
    ${bloque(_('Formación', 'Formació'), t.formacion.map((x) => `<li><b>${esc(x.titulo)}</b>${x.centro ? `, ${esc(x.centro)}` : ''}<small>${esc(periodo(x))}</small></li>`))}`;
}
// ficha de empresa tal como la lee el estudiante
const fichaEmpresaHtml = (e, extra = '') => `<div><h3>${esc(e.nombre || _('Nombre de la empresa', "Nom de l'empresa"))} ${extra}</h3>${e.descripcion ? `<p>${esc(e.descripcion)}</p>` : ''}${e.oferta ? `<p style="margin-top:6px"><b>${_('Busca', 'Busca')}</b> ${esc(e.oferta)}</p>` : ''}${/^https?:\/\//i.test(e.web || '') ? `<a class="peq" href="${esc(e.web)}" target="_blank" rel="noopener noreferrer">${_('Web', 'Web')}</a>` : ''}</div>`;
// abre el CV dentro de la pagina; en movil los navegadores no ensenan PDF incrustados, asi que se descarga
let urlCv;
async function verCv(caja, pedir, nombre, siempre) {
  caja.textContent = _('Cargando CV', 'Carregant el CV');
  try {
    const blob = await pedir();
    if (urlCv) URL.revokeObjectURL(urlCv);
    urlCv = URL.createObjectURL(blob);
    const a = `<a class="b s p" href="${urlCv}" download="${esc(nombre)}">${_('Descargar CV', 'Descarregar el CV')}</a>`;
    caja.innerHTML = (siempre || matchMedia('(min-width:940px)').matches) && navigator.pdfViewerEnabled !== false ? `${a}<iframe src="${urlCv}#view=FitH&navpanes=0" title="CV"></iframe>` : a;
  } catch { caja.textContent = _('No se ha podido abrir el CV.', "No s'ha pogut obrir el CV."); }
}
const nombreCv = (c) => `CV ${String(c.nombre).replace(/[^\p{L}\p{N} .-]/gu, '').trim()}.pdf`;
const plano = (s) => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

// paquetes de /empresas/. Si cambian alli, cambiarlos aqui
const SERVICIOS = {
  stand: ['Stand toda la jornada', 'Estand tota la jornada', 'De 15:00 a 20:00 en el hall de la planta -1, con mesa, sillas y cartelería.', 'De 15:00 a 20:00 al hall de la planta -1, amb taula, cadires i cartelleria.'],
  ponencia: ['Ponencia de hasta 30 minutos', 'Ponència de fins a 30 minuts', 'En el Aula 12, con 160 plazas, proyector, micrófono y audio.', "A l'Aula 12, amb 160 places, projector, micròfon i àudio."],
  entrevistas: ['Entrevistas Express', 'Entrevistes Express', 'Entrevistas de 5 a 10 minutos en un espacio privado.', 'Entrevistes de 5 a 10 minuts en un espai privat.'],
  logo: ['Logo en photocall y redes', 'Logo al photocall i a les xarxes', 'En el photocall y en las redes del congreso.', 'Al photocall i a les xarxes del congrés.'],
  mencion: ['Mención en apertura y clausura', 'Menció a obertura i cloenda', '', ''],
};
const PAQUETES = { Despegue: [175, ['stand']], 'Conexión': [250, ['stand', 'entrevistas', 'logo', 'mencion']], Altitud: [275, ['stand', 'ponencia']], 'Primera Clase': [400, ['stand', 'ponencia', 'entrevistas', 'logo', 'mencion']] };
const PAGO = { pendiente: ['Pendiente de factura', 'Pendent de factura'], facturado: ['Factura enviada', 'Factura enviada'], pagado: ['Pagado', 'Pagat'] };
const incluye = (e, s) => (PAQUETES[e.paquete]?.[1] || []).includes(s) || (s === 'entrevistas' && !!e.entrevistas);
const logisticaDe = (e) => (typeof e.logistica === 'string' ? JSON.parse(e.logistica || '{}') : e.logistica || {});
// que falta por entregar segun el paquete: [clave, hecho, texto]. Lo ven igual la empresa y la organizacion
function preparativos(e) {
  const l = logisticaDe(e);
  return [['factura', l.razon && l.nif && l.direccion, _('Datos de facturación', 'Dades de facturació')], ['asistentes', l.asistentes, _('Quién asistirá', 'Qui hi assistirà')],
    ['telefono', l.telefono, _('Teléfono para el día del congreso', 'Telèfon per al dia del congrés')], ['stand', l.corriente, _('Necesidades del stand', "Necessitats de l'estand")],
    ...(incluye(e, 'logo') ? [['logo', e.logo_en, 'Logo']] : []), ...(incluye(e, 'ponencia') ? [['ponencia', l.ponencia && l.ponente, _('Título y ponente', 'Títol i ponent')]] : []),
    ...(incluye(e, 'entrevistas') ? [['entrevistadores', l.entrevistadores, _('Quién hará las entrevistas', 'Qui farà les entrevistes')], ['ficha', e.descripcion && e.oferta, _('Ficha para los estudiantes', 'Fitxa per als estudiants')]] : [])].map(([k, h, t]) => [k, !!h, t]);
}
const listaPrep = (e) => `<ul class="prep">${preparativos(e).map(([, h, t]) => `<li class="${h ? 'si' : ''}">${esc(t)}<span class="e ${h ? 'aprobado' : 'pendiente'}">${h ? _('Hecho', 'Fet') : _('Falta', 'Falta')}</span></li>`).join('')}</ul>`;

// aviso legal de sesion: sin pedirlo, la cookie se borra al cerrar el navegador
const politica = () => `${_('/', '/ca/')}privacidad/#cookies`;
function avisoSesion(recordada, clave) {
  let no; try { no = sessionStorage.getItem(clave); } catch {}
  if (recordada || no) return '';
  return `<div class="recordar" role="region" aria-label="${_('Sesión', 'Sessió')}"><div><b>${_('¿Recordar este dispositivo?', 'Recordar aquest dispositiu?')}</b><span>${_('Guardaremos una cookie de sesión durante 60 días. Si no, se borra al cerrar el navegador. Di que no si el dispositivo no es tuyo.', 'Desarem una galeta de sessió durant 60 dies. Si no, s’esborra en tancar el navegador. Digues que no si el dispositiu no és teu.')} <a href="${politica()}" target="_blank">${_('Más información', 'Més informació')}</a></span></div><div class="fila"><button type="button" class="b s p" data-recordar="no">No</button><button type="button" class="b p" data-recordar="si">${_('Sí, recordar', 'Sí, recordar')}</button></div></div>`;
}
async function responderSesion(b, api, ruta, clave) {
  if (b.dataset.recordar === 'si') { try { await api('POST', ruta); toast(_('Dispositivo recordado', 'Dispositiu recordat')); } catch { return toast(_('No se ha podido guardar.', "No s'ha pogut desar."), true); } } else { try { sessionStorage.setItem(clave, '1'); } catch {} }
  b.closest('.recordar').remove();
}
const ayudaHtml = (grupos) => grupos.map(([t, l]) => `<section class="blo"><header><h2>${t}</h2></header><div class="ayuda">${l.map(([p, x]) => `<details><summary>${p}</summary><p>${x}</p></details>`).join('')}</div></section>`).join('');
const barras = (t, l, mapa) => (l.length ? `<section class="blo"><header><h2>${t}</h2></header><div class="in barras">${l.map((x) => `<div><span>${esc(mapa ? nom(mapa, x.k) : x.k)}</span><i style="width:${Math.max(2, Math.round(100 * x.n / Math.max(...l.map((y) => y.n))))}%"></i><b>${Number(x.n)}</b></div>`).join('')}</div></section>` : '');
function informeHtml(x) {
  const k = (n, t) => `<div><b>${n}</b>${t}</div>`;
  const tot = x.turnos.hecha + x.turnos.ausente + x.turnos.prevista;
  return `<div class="informe"><div class="tit"><div><h1>${_('Informe de', 'Informe de')} ${esc(x.empresa.nombre)}</h1><p class="gris">${esc(x.edicion)}, ${esc(fecha(x.fecha, { day: 'numeric', month: 'long', year: 'numeric' }))}</p></div><button type="button" class="b s noimp" data-imprimir>${_('Guardar en PDF', 'Desar en PDF')}</button></div>
  <section class="blo"><header><h2>${_('El congreso', 'El congrés')}</h2></header><div class="kv">${k(x.inscritos, _('inscritos', 'inscrits'))}${x.asistentes ? k(x.asistentes, _('asistentes', 'assistents')) + k((x.inscritos ? Math.round(100 * x.asistentes / x.inscritos) : 0) + ' %', _('de asistencia', "d'assistència")) : ''}${x.empresa.paquete ? k(esc(x.empresa.paquete), _('paquete', 'paquet')) : ''}</div></section>
  ${x.empresa.entrevistas ? `<section class="blo"><header><h2>${_('Las entrevistas', 'Les entrevistes')}</h2></header><div class="kv">${k(x.candidatos, _('candidatos les eligieron', 'candidats els van triar'))}${k(x.cv, _('CV consultados', 'CV consultats'))}${k(x.seleccion, _('seleccionados', 'seleccionats'))}${k(`${x.turnos.hecha}/${tot}`, _('entrevistas hechas', 'entrevistes fetes'))}</div></section>
  ${barras(_('Candidatos por curso', 'Candidats per curs'), x.cursos, CURSOS)}${barras(_('Qué buscan', 'Què busquen'), x.busca, BUSCA)}${barras(_('Áreas que les interesan', 'Àrees que els interessen'), x.areas, AREAS)}${barras(_('Titulaciones', 'Titulacions'), x.grados)}` : ''}</div>`;
}
document.addEventListener('click', (e) => { if (e.target.closest('[data-imprimir]')) print(); });
