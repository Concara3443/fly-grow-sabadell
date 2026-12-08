elegirIdioma();
const api = crearApi('/api/entrevistas/');
const app = $('app');
let d = null;
let pdf = null, det = null;
const der = () => (d ? '' : `<a href="${SITIO.empresas}${_('', '?l=ca')}">${_('Soy empresa', 'Soc empresa')}</a>`) + botonIdioma() + (d ? `<button type="button" id="salir">${_('Salir', 'Sortir')}</button>` : '');
const inicio = () => WEB + _('/', '/ca/');
const priv = () => `${WEB}${_('/', '/ca/')}privacidad/#entrevistas`;

async function entrada(aviso) {
  const ed = await api('GET', 'edicion').catch(() => ({}));
  app.innerHTML = cabecera({ donde: 'Entrevistas Express', inicio: inicio(), der: der() }) + `
  <main class="ent"><div class="ent-f">
    <h1>${_('Tu perfil para las entrevistas', 'El teu perfil per a les entrevistes')}</h1>
    <p class="gris" style="margin-top:10px">${ed.fecha ? esc(_(`Entrevistas de 5 a 10 minutos con empresas del sector, el ${fecha(ed.fecha)} en el Campus Sabadell.`, `Entrevistes de 5 a 10 minuts amb empreses del sector, el ${fecha(ed.fecha)} al Campus Sabadell.`)) : ''}</p>
    ${aviso ? `<p class="aviso cambios" style="margin:18px 0 0">${esc(aviso)}</p>` : ''}
    <form id="pedir"><div class="c"><label for="email">${_('Correo UAB', 'Correu UAB')}</label>
      <input type="email" id="email" required maxlength="200" autocomplete="email" placeholder="${_('nombre', 'nom')}@uab.cat">
      <small>${ed.cierre && !ed.abierta ? _('El plazo para crear perfiles ha terminado. Si ya tienes uno, entra aquí.', 'El termini per crear perfils ha acabat. Si ja en tens un, entra aquí.') : _('Sirve para crear el perfil y para volver a entrar. Te llegará un enlace, sin contraseña.', 'Serveix per crear el perfil i per tornar a entrar. T’arribarà un enllaç, sense contrasenya.') + (ed.cierre ? ' ' + esc(_(`Tienes hasta el ${fecha(ed.cierre)}.`, `Tens fins al ${fecha(ed.cierre)}.`)) : '')}</small></div>
      <button class="b">${_('Enviar enlace', 'Enviar enllaç')}</button>${ed.linkedin ? `<a class="b s" href="/api/entrevistas/linkedin">${_('Entrar con LinkedIn', 'Entrar amb LinkedIn')}</a><small class="gris">${_('Si ya lo conectaste en tu perfil.', 'Si ja el vas connectar al teu perfil.')}</small>` : ''}</form><p class="gris peq" style="margin-top:14px">${_('Al entrar usamos una cookie propia para mantener tu sesión.', 'En entrar fem servir una galeta pròpia per mantenir la teva sessió.')} <a href="${politica()}">${_('Cookies', 'Galetes')}</a></p>
  </div><div class="ent-img" style="background-image:url(/assets/fotos/equipo-1600.webp)"></div></main>`;
  $('pedir').onsubmit = async (e) => {
    e.preventDefault();
    const b = e.target.querySelector('button'); b.disabled = true;
    const email = $('email').value.trim();
    try {
      await api('POST', 'enlace', { email, lang: idioma });
      e.target.outerHTML = `<div class="aviso aprobado" style="margin-top:26px" role="status"><b>${_('Mira tu correo', 'Mira el teu correu')}</b><p>${esc(_(`Si ${email} puede entrar, el enlace llegará en un par de minutos. Mira también en spam.`, `Si ${email} pot entrar, l'enllaç arribarà en un parell de minuts. Mira també a correu brossa.`))}</p></div><p style="margin-top:16px"><button type="button" class="b s p" id="otroCorreo">${_('Usar otro correo', 'Fer servir un altre correu')}</button></p>`;
    } catch (err) {
      b.disabled = false;
      toast(err.status === 400 ? _('Tiene que ser un correo acabado en uab.cat.', 'Ha de ser un correu acabat en uab.cat.') : err.status === 429 ? _('Hay demasiadas peticiones. Prueba más tarde.', 'Hi ha massa peticions. Prova-ho més tard.') : _('No se ha podido enviar el correo. Prueba de nuevo.', "No s'ha pogut enviar el correu. Torna-ho a provar."), true);
    }
  };
}

const vistas = () => [['inicio', _('Inicio', 'Inici')], ['perfil', _('Mi perfil', 'El meu perfil')], ['empresas', _('Empresas', 'Empreses')], ['entrada', _('Horario', 'Horari')], ['ayuda', _('Ayuda', 'Ajuda')], ['datos', _('Mis datos', 'Les meves dades')]];
const estados = () => ({ borrador: _('Sin enviar', 'Sense enviar'), pendiente: _('En revisión', 'En revisió'), aprobado: _('Aprobado', 'Aprovat'), cambios: _('Hay que corregirlo', 'Cal corregir-lo') });

const elegidas = () => d.empresas.filter((e) => e.elegida);
const hechos = { borrador: ['Borrador guardado. Puedes seguir otro día, durante 30 días.', 'Esborrany desat. Pots seguir un altre dia, durant 30 dies.'], enviado: ['Perfil enviado.', 'Perfil enviat.'], guardado: ['Cambios guardados.', 'Canvis desats.'], elegido: ['Elección guardada.', 'Elecció desada.'], completo: ['Todo hecho. Ahora revisamos tu perfil nosotros.', 'Tot fet. Ara revisem el teu perfil nosaltres.'], inscrito: ['Inscrito en el congreso. Te hemos enviado la confirmación.', "Inscrit al congrés. T'hem enviat la confirmació."] };
let hecho = '';
// que toca ahora: un titulo, una frase y, si hay algo que hacer, su boton
function ahora() {
  const p = d.perfil, n = elegidas().length, quieren = d.empresas.filter((e) => e.quiere), hay = d.empresas.length > 0;
  const x = (t, q, v, b) => ({ t, q, v, b });
  if (p.estado === 'borrador' && !d.editable) return x(_('El plazo para crear perfiles ha terminado', 'El termini per crear perfils ha acabat'), esc(_(`Terminó el ${fecha(d.edicion.cierre)} y tu perfil no llegó a enviarse. Aun así puedes venir al congreso.`, `Va acabar el ${fecha(d.edicion.cierre)} i el teu perfil no es va arribar a enviar. Tot i així pots venir al congrés.`)));
  if (p.estado === 'borrador') return p.nombre || p.detalle ? x(_('Termina tu perfil', 'Acaba el teu perfil'), esc(_(`Lo que guardaste sigue ahí. Tienes hasta el ${fecha(d.edicion.cierre)} para enviarlo.`, `El que vas desar segueix aquí. Tens fins al ${fecha(d.edicion.cierre)} per enviar-lo.`)), 'perfil', _('Seguir con el perfil', 'Seguir amb el perfil')) : x(_('Empieza por tu perfil', 'Comença pel teu perfil'), esc(_(`Tus datos y tu CV. Se tarda unos diez minutos y tienes hasta el ${fecha(d.edicion.cierre)}.`, `Les teves dades i el teu CV. Es triga uns deu minuts i tens fins al ${fecha(d.edicion.cierre)}.`)), 'perfil', _('Crear mi perfil', 'Crear el meu perfil'));
  if (p.estado === 'cambios') return x(_('Corrige tu perfil', 'Corregeix el teu perfil'), esc(p.motivo), 'perfil', _('Corregir', 'Corregir'));
  if (d.turnos.length) return x(_('Ya tienes hora', 'Ja tens hora'), esc(d.turnos.map((k) => `${k.inicio}, ${k.empresa}`).join('. ')), 'entrada', _('Ver horario', 'Veure horari'));
  if (!n && !p.auto && hay && d.eligiendo) return x(_('Te falta elegir empresas', 'Et falta triar empreses'), esc(_(`Si no eliges, no te ve ninguna. Tienes hasta el ${fecha(d.edicion.elegir)}.`, `Si no tries, no et veu cap. Tens fins al ${fecha(d.edicion.elegir)}.`)), 'empresas', _('Elegir empresas', 'Triar empreses'));
  if (!n && !p.auto && !hay && d.eligiendo && p.consent_en) return x(_('Te falta apuntarte a las empresas', 'Et falta apuntar-te a les empreses'), _('Aún no hay ninguna confirmada. Apúntate a las que se añadan y después podrás quitar las que no quieras.', 'Encara no n’hi ha cap de confirmada. Apunta’t a les que s’afegeixin i després podràs treure les que no vulguis.'), 'empresas', _('Apuntarme', 'Apuntar-m’hi'));
  if (quieren.length) return x(_('Te quieren entrevistar', 'Et volen entrevistar'), esc(_(`${quieren.map((k) => k.nombre).join(', ')}. Verás aquí la hora cuando la publiquemos. No tienes que hacer nada.`, `${quieren.map((k) => k.nombre).join(', ')}. Veuràs aquí l'hora quan la publiquem. No has de fer res.`)));
  if (p.estado === 'pendiente') return x(_('No tienes que hacer nada más', 'No has de fer res més'), _('Estamos revisando tu perfil. Solo te escribiremos si hay que cambiar algo.', 'Estem revisant el teu perfil. Només t’escriurem si cal canviar alguna cosa.'));
  if (!hay) return x(_('No tienes que hacer nada más', 'No has de fer res més'), _('Tu perfil está aprobado. Te escribiremos cuando haya empresas para elegir.', 'El teu perfil està aprovat. T’escriurem quan hi hagi empreses per triar.'));
  return n || p.auto ? x(_('No tienes que hacer nada más', 'No has de fer res més'), _('Ahora deciden las empresas. Verás aquí si alguna quiere entrevistarte.', 'Ara decideixen les empreses. Veuràs aquí si alguna et vol entrevistar.')) : x(_('El plazo para elegir ha terminado', 'El termini per triar ha acabat'), _('No elegiste ninguna empresa.', 'No vas triar cap empresa.'));
}
function vistaInicio() {
  const p = d.perfil, a = ahora(), n = elegidas(), enviado = !['borrador', 'cambios'].includes(p.estado);
  const pasos = [
    { t: _('Perfil y CV', 'Perfil i CV'), ok: enviado, x: enviado ? _('Enviado', 'Enviat') : !d.editable ? _('Plazo terminado', 'Termini acabat') : p.estado === 'cambios' ? _('Hay que corregirlo', 'Cal corregir-lo') : _('Sin enviar', 'Sense enviar'), v: 'perfil', l: enviado ? _('Ver o cambiar', 'Veure o canviar') : _('Abrir', 'Obrir') },
    { t: _('Empresas', 'Empreses'), ok: n.length > 0 || !!p.auto, x: n.length ? n.map((e) => e.nombre).join(', ') : p.auto ? _('Apuntado a las que se añadan', "Apuntat a les que s'afegeixin") : d.empresas.length ? _('Ninguna elegida', 'Cap triada') : _('Aún no hay', 'Encara no n’hi ha'), v: p.consent_en ? 'empresas' : '', l: n.length ? _('Cambiar', 'Canviar') : _('Ver empresas', 'Veure empreses') },
    { t: _('Revisión', 'Revisió'), ok: p.estado === 'aprobado', x: p.estado === 'aprobado' ? _('Aprobado', 'Aprovat') : p.estado === 'cambios' ? _('Te hemos pedido un cambio', 'T’hem demanat un canvi') : p.estado === 'pendiente' ? _('La estamos haciendo nosotros', "L'estem fent nosaltres") : _('La hacemos nosotros cuando lo envíes', "La fem nosaltres quan l'enviïs") },
    { t: _('Entrevista', 'Entrevista'), ok: d.turnos.length > 0, x: d.turnos.length ? d.turnos.map((k) => `${k.inicio}, ${k.empresa}`).join('. ') : _(`El ${fecha(d.edicion.fecha)}`, `El ${fecha(d.edicion.fecha)}`), v: d.turnos.length ? 'entrada' : '', l: _('Ver horario', 'Veure horari') },
  ];
  return `${hecho ? `<p class="aviso aprobado" role="status">${_(...hechos[hecho])}</p>` : ''}
  <div class="sig"><div><small>${_('Ahora', 'Ara')}</small><b>${a.t}</b><p>${a.q}</p></div>${a.b ? `<a class="b" href="#${a.v}">${a.b}</a>` : ''}</div>
  ${listaPasos(pasos, pasos.findIndex((x) => !x.ok))}
  ${d.linkedin && !p.li ? `<section class="blo"><header><h2>${_('Entra más rápido con LinkedIn', 'Entra més ràpid amb LinkedIn')}</h2><a class="b s p" href="/api/entrevistas/linkedin">${_('Conectar LinkedIn', 'Connectar LinkedIn')}</a></header><div class="in"><p class="gris">${_('Conéctalo una vez y la próxima vez entras con un botón, sin esperar el enlace por correo. Solo recibimos tu nombre y un identificador.', 'Connecta’l un cop i la propera vegada entres amb un botó, sense esperar l’enllaç per correu. Només rebem el teu nom i un identificador.')}</p></div></section>` : ''}
  ${d.inscrito || porPasos() ? '' : `<div class="aviso pendiente fila" style="justify-content:space-between"><span><b>${_('No estás inscrito en el congreso.', 'No estàs inscrit al congrés.')}</b> ${_('El perfil no cuenta como inscripción.', 'El perfil no compta com a inscripció.')}</span><button type="button" class="b s p" id="inscribir">${_('Inscribirme', 'Inscriure-m’hi')}</button></div>`}
  ${d.certificado ? `<section class="blo"><header><h2>${_('Certificado de asistencia', "Certificat d'assistència")}</h2><a class="b s p" href="${WEB}/certificado/#${d.certificado}">${_('Ver certificado', 'Veure certificat')}</a></header></section>` : ''}`;
}
// hasta enviarlo, el perfil va por pasos y el ultimo es elegir empresas. Despues se ve entero
const PASOS = () => ['CV', _('Tus datos', 'Les teves dades'), _('Experiencia', 'Experiència'), _('Repasar y enviar', 'Repassar i enviar'), _('Empresas', 'Empreses')];
const porPasos = () => d.editable && d.perfil.estado === 'borrador';
let paso = 0, corrido = false;
const barraPasos = (n) => `<ol class="marcha" aria-label="${_('Pasos', 'Passos')}">${PASOS().map((t, i) => `<li class="${i < n ? 'ok' : i === n ? 'ya' : ''}" ${i === n ? 'aria-current="step"' : ''}><i aria-hidden="true"></i><span>${t}</span></li>`).join('')}</ol>`;
function mostrarPaso(n) {
  paso = n;
  document.querySelectorAll('[data-paso]').forEach((x) => { x.hidden = Number(x.dataset.paso) !== n; });
  $('blCv').hidden = n > 0 || !(pdf || d.perfil.cv_en);
  $('marcha').innerHTML = barraPasos(n);
  $('ant').hidden = !n; $('sig').hidden = n === 3; $('guardar').hidden = n !== 3;
  if (n === 3) $('repaso').innerHTML = fichaHtml({ ...d.perfil, ...leerForm(), areas: leerForm().areas.join(','), detalle: JSON.stringify(det) });
  scrollTo(0, 0);
}
// primer campo que no vale en ese paso (o en todos): se abre su paso y se senala
function falla(n) {
  const x = [...document.querySelectorAll('#f :invalid')].find((e) => e.matches('input,select,textarea') && (n === undefined || Number(e.closest('[data-paso]').dataset.paso) === n));
  if (!x) return false;
  mostrarPaso(Number(x.closest('[data-paso]').dataset.paso)); x.reportValidity();
  return true;
}
function vistaPerfil() {
  const p = d.perfil, dis = d.editable ? '' : 'disabled';
  const otra = p.grado && !GRADOS.includes(p.grado);
  const aviso = p.estado === 'cambios' ? `<div class="aviso cambios"><b>${_('La organización te pide un cambio', "L'organització et demana un canvi")}</b><p>${esc(p.motivo)}</p></div>`
    : !d.editable ? `<div class="aviso">${_('El plazo para cambiar el perfil ha terminado.', 'El termini per canviar el perfil ha acabat.')}</div>` : '';
  return `${atras()}${aviso}${porPasos() ? '<div id="marcha"></div>' : ''}${d.editable ? `<section class="blo" data-paso="0"><header><h2>${porPasos() ? _('Sube tu CV', 'Puja el teu CV') : _('Rellenar con un PDF', 'Omplir amb un PDF')}</h2></header><div class="in relleno"><p>${porPasos() ? _('Es el que verán las empresas y con él rellenamos tu perfil. Lo lee nuestro servidor, no se manda a nadie. Si no tienes CV, vale el PDF de tu LinkedIn. Quita antes el DNI, la dirección y la foto.', 'És el que veuran les empreses i amb ell omplim el teu perfil. El llegeix el nostre servidor, no s’envia a ningú. Si no tens CV, val el PDF del teu LinkedIn. Treu abans el DNI, l’adreça i la foto.') : _('Sacamos la experiencia, los estudios y los idiomas. Con Usar mi CV, ese mismo PDF queda como el CV que se envía. Revísalo antes de enviar. El PDF no sale de nuestro servidor.', "En traiem l'experiència, els estudis i els idiomes. Amb Fer servir el meu CV, aquest mateix PDF queda com el CV que s'envia. Revisa-ho abans d'enviar. El PDF no surt del nostre servidor.")}</p><div class="fila"><label class="b ${porPasos() ? '' : 's'}" tabindex="-1">${porPasos() ? _('Subir mi CV', 'Pujar el meu CV') : _('Usar mi CV', 'Fer servir el meu CV')}<input type="file" accept="application/pdf,.pdf" data-leer="cv"></label><label class="b s" tabindex="-1">${porPasos() ? _('Completar con LinkedIn', 'Completar amb LinkedIn') : _('Usar mi LinkedIn', 'Fer servir el meu LinkedIn')}<input type="file" accept="application/pdf,.pdf" data-leer="in"></label>${p.cv_en ? `<button type="button" class="b s" id="leerGuardado">${_('Usar el CV que ya subí', 'Fer servir el CV que ja vaig pujar')}</button>` : ''}</div><p class="gris peq">${_('Para LinkedIn, abre tu perfil en un ordenador, pulsa Recursos y elige Guardar en PDF.', 'Per a LinkedIn, obre el teu perfil en un ordinador, prem Recursos i tria Desa en PDF.')}</p></div></section>` : ''}<form id="f" ${porPasos() ? 'novalidate' : ''}>
  <section class="blo" data-paso="1"><header><h2>${_('Estudios', 'Estudis')}</h2></header><div class="in g2">
    <div class="c"><label for="nombre">${_('Nombre y apellidos', 'Nom i cognoms')}</label><input id="nombre" required maxlength="120" autocomplete="name" value="${esc(p.nombre)}" ${dis}></div>
    <div class="c"><label for="curso">${_('Curso', 'Curs')}</label><select id="curso" required ${dis}>${opciones(CURSOS, p.curso, _('Elige', 'Tria'))}</select></div>
    <div class="c"><label for="grado">${_('Titulación', 'Titulació')}</label><select id="grado" ${dis}>${GRADOS.map((g) => `<option ${g === p.grado ? 'selected' : ''}>${esc(g)}</option>`).join('')}<option value="otra" ${otra ? 'selected' : ''}>${_('Otra', 'Una altra')}</option></select></div>
    <div class="c" id="cOtra" ${otra ? '' : 'hidden'}><label for="otra">${_('¿Cuál?', 'Quina?')}</label><input id="otra" maxlength="160" value="${otra ? esc(p.grado) : ''}" ${dis}></div>
    <div class="c"><label for="ingles">${_('Nivel de inglés', "Nivell d'anglès")}</label><select id="ingles" ${dis}><option value="">${_('Sin indicar', 'Sense indicar')}</option>${['A2', 'B1', 'B2', 'C1', 'C2'].map((x) => `<option ${x === p.ingles ? 'selected' : ''}>${x}</option>`).join('')}</select></div>
  </div></section>
  <section class="blo" data-paso="1"><header><h2>${_('Qué buscas', 'Què busques')}</h2></header><div class="in g2">
    <div class="c ancho"><fieldset><legend>${_('Tipo de oferta', "Tipus d'oferta")}</legend><div class="ops">${Object.keys(BUSCA).map((k) => `<label><input type="radio" name="busca" value="${k}" required ${k === p.busca ? 'checked' : ''} ${dis}><span>${nom(BUSCA, k)}</span></label>`).join('')}</div></fieldset></div>
    <div class="c ancho"><fieldset><legend>${_('Áreas que te interesan (opcional)', "Àrees que t'interessen (opcional)")}</legend><div class="ops">${Object.keys(AREAS).map((k) => `<label><input type="checkbox" name="areas" value="${k}" ${areasDe(p).includes(k) ? 'checked' : ''} ${dis}><span>${nom(AREAS, k)}</span></label>`).join('')}</div></fieldset></div>
    <div class="c ancho"><label for="presentacion">${_('Presentación (opcional)', 'Presentació (opcional)')}</label><textarea id="presentacion" maxlength="1200" ${dis}>${esc(p.presentacion)}</textarea></div>
    <div class="c ancho"><label for="linkedin">LinkedIn (opcional)</label><input type="url" id="linkedin" maxlength="200" placeholder="https://www.linkedin.com/in/" value="${esc(p.linkedin)}" ${dis}></div>
  </div></section>
  <section class="blo" data-paso="2"><header><h2>${_('Experiencia', 'Experiència')}</h2>${d.editable ? `<button type="button" class="b s p" data-mas="experiencia">${_('Añadir experiencia', 'Afegir experiència')}</button>` : ''}</header><div class="in" id="r-experiencia"></div></section>
  <section class="blo" data-paso="2"><header><h2>${_('Formación', 'Formació')}</h2>${d.editable ? `<button type="button" class="b s p" data-mas="formacion">${_('Añadir formación', 'Afegir formació')}</button>` : ''}</header><div class="in" id="r-formacion"></div></section>
  <section class="blo" data-paso="2"><header><h2>${_('Idiomas', 'Idiomes')}</h2>${d.editable ? `<button type="button" class="b s p" data-mas="idiomas">${_('Añadir idioma', 'Afegir idioma')}</button>` : ''}</header><div class="in" id="r-idiomas"></div></section>
  <section class="blo" data-paso="2"><header><h2>${_('Certificados y competencias', 'Certificats i competències')}</h2></header><div class="in g2">
    <div class="c"><label for="certificados">${_('Certificados y licencias (opcional)', 'Certificats i llicències (opcional)')}</label><textarea id="certificados" data-lineas="10" data-largo="100" ${dis}>${esc(det.certificados.join('\n'))}</textarea><small>${_('Uno por línea, hasta 10. Por ejemplo, AVSAF o carnet de conducir.', 'Un per línia, fins a 10. Per exemple, AVSAF o carnet de conduir.')}</small></div>
    <div class="c"><label for="competencias">${_('Programas y competencias (opcional)', 'Programes i competències (opcional)')}</label><textarea id="competencias" data-lineas="15" data-largo="100" ${dis}>${esc(det.competencias.join('\n'))}</textarea><small>${_('Uno por línea, hasta 15. Por ejemplo, Excel o Amadeus.', 'Un per línia, fins a 15. Per exemple, Excel o Amadeus.')}</small></div>
  </div></section>
  <section class="blo" data-paso="0" id="blCv"><header><h2>CV</h2>${p.cv_en ? `<span class="gris peq">${_('Subido el', 'Pujat el')} ${esc(cuando(p.cv_en))}</span>` : ''}</header><div class="in c">
    ${d.editable ? `<label class="suelta" id="suelta"><input type="file" id="cv" accept="application/pdf,.pdf"><b id="cvN">${p.cv_en ? _('Cambiar el CV', 'Canviar el CV') : _('Elegir archivo', 'Triar arxiu')}</b><span class="gris" id="cvQue">${_('PDF de hasta 4 MB', 'PDF de fins a 4 MB')}</span></label>
    <small>${_('Quita el DNI, la dirección y la foto.', "Treu el DNI, l'adreça i la foto.")}</small>` : `<p>${p.cv_en ? _('Tu CV está guardado.', 'El teu CV està desat.') : _('No has subido ningún CV.', 'No has pujat cap CV.')}</p>`}
  ${p.cv_en || d.editable ? `<div class="fila" style="margin-top:14px"><button type="button" class="b s p" id="verCv" ${p.cv_en ? '' : 'hidden'}>${_('Ver el CV entregado', 'Veure el CV lliurat')}</button></div><div class="cv" id="cajaCv"></div>` : ''}</div></section>
  ${porPasos() ? `<section class="blo" data-paso="3"><header><h2>${_('Así te verán', 'Així et veuran')}</h2></header><div class="in" id="repaso"></div></section>` : ''}${d.editable ? `<section class="blo" data-paso="3"><div class="in c"><label class="chk" style="margin:0"><input type="checkbox" id="consent" required ${p.consent_en ? 'checked' : ''}><span>${_(`Acepto que la organización revise mi perfil y mi CV y que los vean las empresas que yo elija, solo para estas entrevistas. Se borran el ${fecha(d.edicion.borrado, { day: 'numeric', month: 'long', year: 'numeric' })}.`, `Accepto que l'organització revisi el meu perfil i el meu CV i que els vegin les empreses que jo triï, només per a aquestes entrevistes. S'esborren el ${fecha(d.edicion.borrado, { day: 'numeric', month: 'long', year: 'numeric' })}.`)} <a href="${priv()}" target="_blank">${_('Privacidad', 'Privacitat')}</a></span></label></div></section>
  ${porPasos() && !d.inscrito ? `<section class="blo" data-paso="3"><div class="in c"><label class="chk" style="margin:0"><input type="checkbox" id="tambien" required><span>${_(`Inscríbeme también en el congreso del ${fecha(d.edicion.fecha)}. Es gratis y hace falta para venir.`, `Inscriu-me també al congrés del ${fecha(d.edicion.fecha)}. És gratuït i cal per venir.`)}</span></label></div></section>` : ''}
  <div class="fila">${porPasos() ? `<button type="button" class="b s" id="ant">${_('Anterior', 'Anterior')}</button><button type="button" class="b" id="sig">${_('Siguiente', 'Següent')}</button>` : ''}<button class="b" id="guardar">${porPasos() ? _('Enviar y elegir empresas', 'Enviar i triar empreses') : p.estado === 'borrador' || p.estado === 'cambios' ? _('Enviar a revisión', 'Enviar a revisió') : _('Guardar cambios', 'Desar els canvis')}</button>${p.estado === 'borrador' ? `<button type="button" class="b s" id="borrador">${_('Seguir otro día', 'Seguir un altre dia')}</button><span class="gris peq">${_('Hasta que lo envíes se guarda solo, salvo el CV, y no lo ve nadie.', 'Fins que l’enviïs es desa sol, tret del CV, i no ho veu ningú.')}</span><span class="gris peq" id="auto-e" role="status"></span>` : ''}${p.estado === 'aprobado' ? `<span class="gris peq">${_('Si cambias algo, lo volveremos a revisar.', 'Si canvies alguna cosa, ho tornarem a revisar.')}</span>` : ''}</div>` : ''}</form>`;
}
const CAMPOS = {
  experiencia: [['puesto', 120, 'Puesto', 'Lloc de treball', 1], ['empresa', 120, 'Empresa', 'Empresa'], ['desde', 30, 'Desde', 'Des de'], ['hasta', 30, 'Hasta', 'Fins a'], ['descripcion', 1500, 'Qué hacías', 'Què feies']],
  formacion: [['titulo', 160, 'Título', 'Títol', 1], ['centro', 120, 'Centro', 'Centre'], ['desde', 30, 'Desde', 'Des de'], ['hasta', 30, 'Hasta', 'Fins a']],
  idiomas: [['idioma', 40, 'Idioma', 'Idioma', 1], ['nivel', 40, 'Nivel', 'Nivell']],
};
const VACIO = { experiencia: ['Sin experiencia añadida.', 'Sense experiència afegida.'], formacion: ['Sin formación añadida.', 'Sense formació afegida.'], idiomas: ['Sin idiomas añadidos.', 'Sense idiomes afegits.'] };
function pintarRep(k) {
  const dis = d.editable ? '' : 'disabled';
  $('r-' + k).innerHTML = det[k].map((x, i) => `<div class="rep" data-rep="${k}"><div class="g2">${CAMPOS[k].map(([c, n, es, ca, req]) => { const id = `${k}-${i}-${c}`; return `<div class="c ${c === 'descripcion' ? 'ancho' : ''}"><label for="${id}">${_(es, ca)}</label>${c === 'descripcion' ? `<textarea id="${id}" data-c="${c}" maxlength="${n}" ${dis}>${esc(x[c])}</textarea>` : `<input id="${id}" data-c="${c}" maxlength="${n}" value="${esc(x[c])}" ${req ? 'required' : ''} ${dis}>`}</div>`; }).join('')}</div>${d.editable ? `<div class="fila"><button type="button" class="b r p" data-menos="${k}" data-i="${i}">${_('Quitar', 'Treure')}</button></div>` : ''}</div>`).join('') || `<p class="gris">${_(...VACIO[k])}</p>`;
}
const lineas = (id) => $(id).value.split('\n').map((x) => x.trim()).filter(Boolean);
// vuelca lo escrito en pantalla a det antes de anadir, quitar o enviar
function leerRep() {
  for (const k of Object.keys(CAMPOS)) det[k] = [...document.querySelectorAll(`[data-rep=${k}]`)].map((r) => Object.fromEntries([...r.querySelectorAll('[data-c]')].map((e) => [e.dataset.c, e.value.trim()])));
  det.certificados = lineas('certificados'); det.competencias = lineas('competencias');
}
async function rellenar(blob, esCv) {
  leerRep();
  toast(_('Leyendo el PDF', 'Llegint el PDF'));
  let x;
  try { x = await api('POST', 'leer', blob); } catch (err) { return toast(err.status === 413 ? _('El PDF pesa más de 4 MB.', 'El PDF pesa més de 4 MB.') : esCv ? _('Queda como tu CV, pero no hemos podido leerlo. Rellena el perfil a mano.', 'Queda com el teu CV, però no l’hem pogut llegir. Omple el perfil a mà.') : _('No hemos podido leer ese PDF. Puedes rellenarlo a mano.', 'No hem pogut llegir aquest PDF. Ho pots omplir a mà.'), true); }
  let n = 0;
  // solo se rellena lo que esta vacio: nunca se pisa lo que ya has escrito
  for (const k of ['experiencia', 'formacion', 'idiomas', 'certificados', 'competencias']) if (!det[k].length && x[k].length) { det[k] = x[k]; n++; }
  for (const k of Object.keys(CAMPOS)) pintarRep(k);
  $('certificados').value = det.certificados.join('\n'); $('competencias').value = det.competencias.join('\n');
  for (const k of ['nombre', 'linkedin']) if (!$(k).value && x[k]) { $(k).value = x[k]; n++; }
  if (!$('presentacion').value && x.presentacion) { $('presentacion').value = x.presentacion; n++; }
  if (n) { sucio = true; relojB = setTimeout(guardarBorrador, 300); }
  for (const k of ['nombre', 'presentacion', 'certificados', 'competencias']) contar($(k));
  toast(esCv ? (n ? _('Hecho. Ese PDF queda como tu CV. Revisa los datos antes de enviar.', "Fet. Aquest PDF queda com el teu CV. Revisa les dades abans d'enviar.") : _('Ese PDF queda como tu CV. No hemos encontrado datos nuevos.', 'Aquest PDF queda com el teu CV. No hem trobat dades noves.')) : n ? _('Hecho. Revísalo antes de enviar.', "Fet. Revisa-ho abans d'enviar.") : _('No hemos encontrado datos nuevos en ese PDF.', 'No hem trobat dades noves en aquest PDF.'), !n && !esCv);
}
function vistaEmpresas() {
  if (!d.perfil.consent_en) return `${atras()}<div class="blo"><p class="vacio"><b>${_('Primero, tu perfil', 'Primer, el teu perfil')}</b>${_('Cuando lo envíes podrás elegir empresas.', "Quan l'enviïs podràs triar empreses.")}<br><a class="b" style="margin-top:14px" href="#perfil">${_('Ir a mi perfil', 'Anar al meu perfil')}</a></p></div>`;
  const n = elegidas().length;
  return `${corrido ? barraPasos(4) : atras()}${d.eligiendo && !(d.perfil.auto && d.empresas.every((e) => e.elegida)) ? `<div class="sig"><div><b>${_('¿Quieres optar a todas?', 'Vols optar a totes?')}</b><p>${_('Todas las empresas, también las que se añadan, verán tu perfil y tu CV y decidirán si te entrevistan. Después puedes quitar las que no quieras.', 'Totes les empreses, també les que s’afegeixin, veuran el teu perfil i el teu CV i decidiran si t’entrevisten. Després pots treure les que no vulguis.')}</p></div><button type="button" class="b" id="todas">${_('Elegir todas', 'Triar-les totes')}</button></div>${d.empresas.length ? `<p class="gris" style="margin:0 0 14px">${_('O elige una a una.', 'O tria’n una a una.')}</p>` : ''}` : ''}<section class="blo"><header><h2>${_('Empresas', 'Empreses')}</h2><span class="gris peq">${esc(d.eligiendo ? _(`Puedes elegir hasta el ${fecha(d.edicion.elegir)}`, `Pots triar fins al ${fecha(d.edicion.elegir)}`) : _('El plazo para elegir ha terminado', 'El termini per triar ha acabat'))}</span></header>
  ${d.empresas.length ? `<ul class="emps">${d.empresas.map((e) => `<li>${fichaEmpresaHtml(e, e.quiere ? `<span class="e aprobado">${_('Quiere entrevistarte', 'Et vol entrevistar')}</span>` : e.elegida ? `<span class="e">${_('Elegida', 'Triada')}</span>` : '')}
    <button type="button" class="b ${e.elegida ? 's' : ''} p" data-emp="${e.id}" data-si="${e.elegida ? '' : 1}" aria-pressed="${!!e.elegida}" ${!e.elegida && !d.eligiendo ? 'disabled' : ''}>${e.elegida ? _('Quitar', 'Treure') : _('Quiero entrevista', 'Vull entrevista')}</button></li>`).join('')}</ul>`
    : `<p class="vacio"><b>${_('Aún no hay empresas', 'Encara no hi ha empreses')}</b>${_('Te escribiremos cuando puedas elegir.', "T'escriurem quan puguis triar.")}</p>`}</section>
  <section class="blo"><div class="in c"><label class="chk" style="margin:0"><input type="checkbox" id="auto" ${d.perfil.auto ? 'checked' : ''} ${!d.perfil.auto && !d.eligiendo ? 'disabled' : ''}><span><b>${_('Apuntarme a las empresas que se añadan más tarde', "Apuntar-me a les empreses que s'afegeixin més tard")}</b><br><span class="gris">${_('Podrás quitar las que no quieras.', 'Podràs treure les que no vulguis.')}</span></span></label></div></section>
  <div class="barra"><b>${n ? (n === 1 ? _('1 empresa elegida', '1 empresa triada') : _(`${n} empresas elegidas`, `${n} empreses triades`)) : _('Ninguna elegida', 'Cap triada')}</b><div class="fila"><button type="button" class="b" id="listo">${corrido ? _('Terminar', 'Acabar') : _('Listo', 'Fet')}</button></div></div>`;
}
function vistaEntrada() {
  const t = d.turnos;
  return `${atras()}<section class="blo"><header><h2>${_('Tus entrevistas', 'Les teves entrevistes')}</h2></header>${t.length ? `<div class="tw"><table><thead><tr><th>${_('Hora', 'Hora')}</th><th>${_('Empresa', 'Empresa')}</th><th>${_('Dónde', 'On')}</th></tr></thead><tbody>${t.map((x) => `<tr><td class="no"><b>${x.inicio}</b></td><td>${esc(x.empresa)}</td><td>${x.aula ? `${esc(x.aula)}, ` : ''}${_('mesa', 'taula')} ${x.mesa}</td></tr>`).join('')}</tbody></table></div>` : `<p class="vacio"><b>${_('Aún no tienes hora', 'Encara no tens hora')}</b>${_('La verás aquí si una empresa quiere entrevistarte y se publica el horario.', "La veuràs aquí si una empresa et vol entrevistar i es publica l'horari.")}</p>`}</section>
  ${d.entrada ? `<section class="blo"><header><h2>${_('Tu código', 'El teu codi')}</h2></header><div class="in"><div class="entrada"><img class="qr" src="/api/qr.png?c=${d.entrada}" width="260" height="260" alt="${_('Código QR', 'Codi QR')}"><p>${_('Enséñalo cuando te lo pidan.', 'Ensenya’l quan te’l demanin.')}</p></div></div></section>` : ''}
`;
}
function vistaAyuda() {
  const f = (k) => fecha(d.edicion[k]);
  return atras() + ayudaHtml([[_('Perfil y CV', 'Perfil i CV'), [
    [_('¿Quién ve mi CV?', 'Qui veu el meu CV?'), _('La organización, para revisarlo, y las empresas que tú elijas. Nadie más. En Mis datos tienes la lista de quién lo ha abierto.', "L'organització, per revisar-lo, i les empreses que triïs. Ningú més. A Les meves dades tens la llista de qui l'ha obert.")],
    [_('¿Cuánto tarda la revisión?', 'Quant triga la revisió?'), _('Lo ves en tu panel. Solo te escribimos si hay que cambiar algo. Si cambias el perfil o el CV, lo volvemos a revisar.', "Ho veus al teu panell. Només t'escrivim si cal canviar alguna cosa. Si canvies el perfil o el CV, el tornem a revisar.")],
    [_('¿Hasta cuándo puedo cambiarlo?', 'Fins quan el puc canviar?'), _(`Hasta el ${f('cierre')}. Si te pedimos una corrección, hasta el ${f('elegir')}.`, `Fins al ${f('cierre')}. Si et demanem una correcció, fins al ${f('elegir')}.`)],
    [_('¿Cómo saco el PDF de LinkedIn?', 'Com trec el PDF de LinkedIn?'), _('En un ordenador, abre tu perfil, pulsa Recursos y elige Guardar en PDF. Después súbelo con el botón de LinkedIn.', 'En un ordinador, obre el teu perfil, prem Recursos i tria Desa en PDF. Després puja’l amb el botó de LinkedIn.')],
    [_('El lector no ha sacado bien mis datos', 'El lector no ha tret bé les meves dades'), _('Corrígelos a mano. Los CV con mucho diseño o escaneados no siempre se leen.', "Corregeix-les a mà. Els CV amb molt disseny o escanejats no sempre es llegeixen.")]]],
  [_('Empresas y entrevistas', 'Empreses i entrevistes'), [
    [_('¿Por qué no hay empresas todavía?', 'Per què encara no hi ha empreses?'), _('Se van confirmando hasta pocos días antes. Puedes apuntarte ya a las que se añadan más tarde y quitar después las que no quieras.', "Es van confirmant fins pocs dies abans. Et pots apuntar ja a les que s'afegeixin més tard i treure després les que no vulguis.")],
    [_('¿Elegir una empresa me asegura la entrevista?', "Triar una empresa m'assegura l'entrevista?"), _('No. La empresa ve tu perfil y decide. Si quiere entrevistarte, lo verás en Empresas.', "No. L'empresa veu el teu perfil i decideix. Si et vol entrevistar, ho veuràs a Empreses.")],
    [_('¿Cuándo sabré la hora?', "Quan sabré l'hora?"), _('Cuando se publique el horario aparecerá en Horario y en el correo de los días previos.', "Quan es publiqui l'horari apareixerà a Horari i al correu dels dies previs.")],
    [_('¿Y si no puedo ir a una entrevista?', 'I si no puc anar a una entrevista?'), _('Quita esa empresa en Empresas y quedará libre para otra persona.', "Treu aquesta empresa a Empreses i quedarà lliure per a una altra persona.")]]],
  [_('Cuenta', 'Compte'), [
    [_('El enlace no llega', "L'enllaç no arriba"), _('Mira en spam y espera cinco minutos antes de pedir otro. Tiene que ser tu correo UAB.', 'Mira al correu brossa i espera cinc minuts abans de demanar-ne un altre. Ha de ser el teu correu UAB.')],
    [_('He entrado en un ordenador que no es mío', 'He entrat en un ordinador que no és meu'), _('Pulsa Salir. Si ya no lo tienes delante, cierra todas las sesiones en Mis datos.', 'Prem Sortir. Si ja no el tens davant, tanca totes les sessions a Les meves dades.')],
    [_('¿Cómo borro todo?', 'Com ho esborro tot?'), _(`En Mis datos, Borrar mi perfil. Si no lo haces, se borra el ${f('borrado')}.`, `A Les meves dades, Esborrar el meu perfil. Si no ho fas, s'esborra el ${f('borrado')}.`)],
    [_('¿Cuál es la dirección para entrar?', "Quina és l'adreça per entrar?"), enlaceDe('estudiantes.flyandgrow.es') + _(' o ', ' o ') + enlaceDe('cv.flyandgrow.es')],
    [_('Tengo otra duda', 'Tinc un altre dubte'), _('Escríbenos a', 'Escriu-nos a') + ' <a href="mailto:contacto@flyandgrow.es">contacto@flyandgrow.es</a>.']]]]);
}
function vistaDatos() {
  const a = d.accesos;
  return `${atras()}<section class="blo"><header><h2>${_('Quién ha abierto tu CV', 'Qui ha obert el teu CV')}</h2></header>${a.length ? `<div class="tw"><table><tbody>${a.map((x) => `<tr><td>${esc(x.empresa === 'Organización' ? _('Organización', 'Organització') : x.empresa)}</td><td class="no gris">${esc(cuando(x.fecha))}</td></tr>`).join('')}</tbody></table></div>` : `<p class="vacio">${_('Nadie todavía.', 'Ningú encara.')}</p>`}</section>
  <section class="blo"><header><h2>${_('Quién ve tu perfil', 'Qui veu el teu perfil')}</h2></header><div class="in"><p>${_('Las empresas que elijas ven todo lo que has puesto: tu nombre y correo, estudios, experiencia, formación, idiomas, certificados, presentación, LinkedIn y el CV. No ven qué otras empresas has elegido. La organización también lo ve, para revisarlo.', 'Les empreses que triïs veuen tot el que has posat: el teu nom i correu, estudis, experiència, formació, idiomes, certificats, presentació, LinkedIn i el CV. No veuen quines altres empreses has triat. L’organització també ho veu, per revisar-ho.')}</p></div></section>
  ${d.linkedin ? `<section class="blo"><header><h2>LinkedIn</h2></header><div class="in"><p style="margin-bottom:14px">${d.perfil.li ? _('Cuenta conectada. Puedes entrar con ella.', 'Compte connectat. Hi pots entrar.') : _('Conéctalo para entrar sin pedir el enlace. Solo recibimos tu nombre y un identificador.', 'Connecta-ho per entrar sense demanar l’enllaç. Només rebem el teu nom i un identificador.')}</p>${d.perfil.li ? `<button class="b s" type="button" id="quitarLi">${_('Desconectar', 'Desconnectar')}</button>` : `<a class="b s" href="/api/entrevistas/linkedin">${_('Conectar LinkedIn', 'Connectar LinkedIn')}</a>`}</div></section>` : ''}<section class="blo"><header><h2>${_('Sesión', 'Sessió')}</h2></header><div class="in"><p style="margin-bottom:14px">${d.recordada ? _('Este dispositivo está recordado durante 60 días.', 'Aquest dispositiu està recordat durant 60 dies.') : _('La sesión se cierra al cerrar el navegador.', 'La sessió es tanca en tancar el navegador.')} <a href="${politica()}" target="_blank">${_('Cookies', 'Galetes')}</a></p><button class="b s" type="button" id="salirTodas">${_('Cerrar todas las sesiones', 'Tancar totes les sessions')}</button></div></section>
  <section class="blo"><header><h2>${_('Borrar mi perfil', 'Esborrar el meu perfil')}</h2></header><div class="in"><p style="margin-bottom:14px">${esc(_(`Se borran el perfil, el CV y tus elecciones. Tu inscripción al congreso no cambia. Si no lo haces, se borra todo el ${fecha(d.edicion.borrado)}.`, `S'esborren el perfil, el CV i les teves eleccions. La teva inscripció al congrés no canvia. Si no ho fas, s'esborra tot el ${fecha(d.edicion.borrado)}.`))}</p><button class="b r" type="button" id="borrar">${_('Borrar mi perfil', 'Esborrar el meu perfil')}</button></div></section>`;
}
const vista = () => (vistas().some((v) => v[0] === location.hash.slice(1)) ? location.hash.slice(1) : 'inicio');
function pintar() {
  if (!d) return;
  sucio = !!pdf;
  const v = vista(), p = d.perfil;
  if (v !== 'inicio') hecho = '';
  if (v !== 'empresas') corrido = false;
  app.innerHTML = cabecera({ donde: d.edicion.nombre, inicio: inicio(), der: der() }) + avisoSesion(d.recordada, 'fygNoE') + pestanas(vistas(), v) + `<main class="est"><div class="tit"><div><h1>${esc(p.nombre || _('Tu perfil', 'El teu perfil'))}</h1><p class="gris">${esc(p.email)}</p></div><span class="e ${p.estado}">${estados()[p.estado]}</span></div>${{ inicio: vistaInicio, perfil: vistaPerfil, empresas: vistaEmpresas, entrada: vistaEntrada, ayuda: vistaAyuda, datos: vistaDatos }[v]()}</main>`;
  if (v === 'perfil') { for (const k of Object.keys(CAMPOS)) pintarRep(k); if (pdf && d.editable) ponerCv(pdf); if (porPasos()) mostrarPaso(paso); }
}
async function cargar(sinPintar) {
  const conEnlace = /^#[a-f0-9]{64}$/.test(location.hash);
  await entrarConEnlace(api, 'sesion');
  try { d = await api('GET', 'perfil'); } catch (err) {
    const dentro = d; d = null;
    if (err.status === 401) { return entrada(!conEnlace && !dentro ? '' : conEnlace ? _('Ese enlace ya no sirve. Pide uno nuevo.', "Aquest enllaç ja no serveix. Demana'n un de nou.") : _('Tu sesión ha caducado. Pide otro enlace.', 'La sessió ha caducat. Demana un altre enllaç.')); }
    app.innerHTML = cabecera({ donde: '', inicio: inicio(), der: der() }) + `<main class="est"><p class="vacio"><b>${_('No se ha podido cargar', "No s'ha pogut carregar")}</b>${_('Recarga la página dentro de un momento.', "Recarrega la pàgina d'aquí a un moment.")}</p></main>`;
    return;
  }
  det = detalleDe(d.perfil);
  if (!sinPintar) pintar();
}
// deja el PDF como CV que se enviara. Devuelve si vale
function ponerCv(f) {
  if (!f) return false;
  if (f.size > 4 * 1024 * 1024) { toast(_('El CV pesa más de 4 MB.', 'El CV pesa més de 4 MB.'), true); return false; }
  if (!/\.pdf$/i.test(f.name)) { toast(_('El CV tiene que ser un PDF.', 'El CV ha de ser un PDF.'), true); return false; }
  pdf = f; sucio = true;
  if (!$('cvN')) return true;
  $('cvN').textContent = f.name;
  if (porPasos()) $('blCv').hidden = paso > 0;
  $('cvQue').textContent = _('Este es el CV que se enviará con tu perfil. Púlsalo para cambiarlo.', 'Aquest és el CV que s’enviarà amb el teu perfil. Prem-lo per canviar-lo.');
  verCv($('cajaCv'), async () => f, f.name, true);
  return true;
}
app.addEventListener('change', async (e) => {
  if (e.target.id === 'grado') { $('cOtra').hidden = e.target.value !== 'otra'; $('otra').required = e.target.value === 'otra'; }
  if (e.target.id === 'cv') ponerCv(e.target.files[0]);
  if (e.target.dataset.leer && e.target.files[0]) { const f = e.target.files[0]; const esCv = e.target.dataset.leer === 'cv' || (!pdf && !d.perfil.cv_en); e.target.value = ''; if (esCv && !ponerCv(f)) return; await rellenar(new Blob([f], { type: 'application/pdf' }), esCv); }
  if (e.target.id === 'auto') elegir({ auto: true, si: e.target.checked });
});
for (const t of ['dragover', 'dragleave', 'drop']) app.addEventListener(t, (e) => {
  const s = e.target.closest('#suelta'); if (!s) return;
  e.preventDefault(); s.classList.toggle('sobre', t === 'dragover');
  if (t === 'drop') ponerCv(e.dataTransfer.files[0]);
});
async function elegir(x) {
  try { await api('PUT', 'eleccion', x); toast(x.si ? _('Guardado', 'Desat') : _('Quitado', 'Tret')); } catch { toast(_('No se ha podido guardar.', "No s'ha pogut desar."), true); }
  cargar();
}
// lo escrito en el formulario del perfil
function leerForm() {
  leerRep();
  const x = { detalle: det, idiomas: '', areas: [...document.querySelectorAll('[name=areas]:checked')].map((i) => i.value), busca: document.querySelector('[name=busca]:checked')?.value || '' };
  for (const k of ['nombre', 'curso', 'ingles', 'presentacion', 'linkedin']) x[k] = $(k).value;
  x.grado = $('grado').value === 'otra' ? $('otra').value : $('grado').value;
  return x;
}
// todo acaba en el inicio, con la confirmacion de lo que se acaba de hacer
function alInicio(que) {
  hecho = que; sucio = false;
  if (location.hash !== '#inicio') { history.pushState(null, '', '#inicio'); hashPrev = '#inicio'; }
  pintar(); scrollTo(0, 0);
}
marcarSucio('#f');
// mientras no se ha enviado, el perfil se guarda solo. Enviado, hay que pulsar Guardar: cada cambio vuelve a revision
const autoguarda = () => d && d.editable && d.perfil.estado === 'borrador' && !!$('f');
let relojB;
async function guardarBorrador() {
  clearTimeout(relojB);
  if (!autoguarda()) return true;
  const e = $('auto-e');
  if (document.querySelector('#certificados:invalid,#competencias:invalid')) { if (e) e.textContent = _('Hay una lista demasiado larga', 'Hi ha una llista massa llarga'); return false; }
  try { const x = leerForm(); await api('PUT', 'borrador', x); Object.assign(d.perfil, x, { areas: x.areas.join(','), detalle: JSON.stringify(x.detalle) }); sucio = !!pdf; if (e) e.textContent = _('Guardado', 'Desat'); return true; } catch { if (e) e.textContent = _('Sin guardar', 'Sense desar'); return false; }
}
for (const t of ['input', 'change']) document.addEventListener(t, (e) => { if (!e.target.closest?.('#f') || !autoguarda()) return; const s = $('auto-e'); if (s) s.textContent = _('Guardando', 'Desant'); clearTimeout(relojB); relojB = setTimeout(guardarBorrador, 1000); });
app.addEventListener('submit', async (e) => {
  if (e.target.id !== 'f') return;
  e.preventDefault();
  const porP = porPasos();
  if (porP && falla()) return;
  if (!d.perfil.cv_en && !pdf) { if (porP) mostrarPaso(0); else $('suelta').scrollIntoView({ block: 'center' }); return toast(_('Falta el CV.', 'Falta el CV.'), true); }
  const b = $('guardar'); b.disabled = true;
  const x = { ...leerForm(), consentimiento: $('consent').checked };
  try {
    await api('PUT', 'perfil', x);
    if (pdf) { await api('PUT', 'cv', pdf); pdf = null; }
    if (porP && $('tambien')?.checked) try { await crearApi('/api/')('POST', 'inscripcion', { nombre: x.nombre, email: d.perfil.email, uni: `UAB, ${x.grado}`, speedcheck: true, lang: idioma }); } catch { /* en Inicio queda el boton para inscribirse */ }
    const antes = d.perfil.estado;
    await cargar(true);
    if (d && porP) { paso = 0; corrido = true; sucio = false; history.pushState(null, '', '#empresas'); hashPrev = '#empresas'; pintar(); scrollTo(0, 0); return toast(_('Perfil enviado. Falta elegir empresas.', 'Perfil enviat. Falta triar empreses.')); }
    alInicio(d && d.perfil.estado === 'pendiente' && antes !== 'pendiente' ? 'enviado' : 'guardado');
  } catch (err) {
    b.disabled = false;
    toast(err.status === 400 ? _('Revisa los datos. El CV tiene que ser PDF y LinkedIn, un enlace de linkedin.com.', 'Revisa les dades. El CV ha de ser PDF i LinkedIn, un enllaç de linkedin.com.') : err.status === 401 ? _('Tu sesión ha caducado. Pide otro enlace.', 'La sessió ha caducat. Demana un altre enllaç.') : _('No se ha podido guardar.', "No s'ha pogut desar."), true);
  }
});
app.addEventListener('click', async (e) => {
  const b = e.target.closest('button'); if (!b) return;
  if (b.dataset.emp) {
    const em = d.empresas.find((k) => k.id === Number(b.dataset.emp));
    if (!b.dataset.si && d.turnos.some((t) => t.empresa === em.nombre && t.estado === 'prevista') && !confirm(_(`Perderás tu hora con ${em.nombre}. ¿Quitarla?`, `Perdràs la teva hora amb ${em.nombre}. Vols treure-la?`))) return;
    b.disabled = true; elegir({ id: Number(b.dataset.emp), si: !!b.dataset.si }); }
  if (b.id === 'todas') { b.disabled = true; elegir({ todas: true, si: true }); }
  if (b.id === 'ant') mostrarPaso(paso - 1);
  if (b.id === 'sig' && paso === 0 && !pdf && !d.perfil.cv_en) return toast(_('Sube tu CV o el PDF de tu LinkedIn para seguir.', 'Puja el teu CV o el PDF del teu LinkedIn per continuar.'), true);
  if (b.id === 'sig' && !falla(paso)) { guardarBorrador(); mostrarPaso(paso + 1); }
  if (b.dataset.mas) { leerRep(); const k = b.dataset.mas; if (det[k].length < (k === 'formacion' ? 6 : 8)) { det[k].push({}); pintarRep(k); $(`${k}-${det[k].length - 1}-${CAMPOS[k][0][0]}`).focus(); } }
  if (b.dataset.menos) { sucio = true; leerRep(); det[b.dataset.menos].splice(Number(b.dataset.i), 1); pintarRep(b.dataset.menos); clearTimeout(relojB); relojB = setTimeout(guardarBorrador, 300); }
  if (b.dataset.recordar) { await responderSesion(b, api, 'sesion/recordar', 'fygNoE'); if (b.dataset.recordar === 'si') d.recordada = true; }
  if (b.id === 'quitarLi') { try { await api('DELETE', 'linkedin'); await cargar(); } catch { toast(_('No se ha podido completar.', "No s'ha pogut completar."), true); } }
  if (b.id === 'otroCorreo') entrada();
  if (b.id === 'leerGuardado') rellenar();
  if (b.id === 'borrador') { b.disabled = true; const habia = !!pdf; if (await guardarBorrador()) { await cargar(true); alInicio('borrador'); if (habia) toast(_('El CV se guarda al enviar el perfil. Si cierras la página, tendrás que elegirlo otra vez.', 'El CV es desa en enviar el perfil. Si tanques la pàgina, l’hauràs de triar un altre cop.')); } else { b.disabled = false; toast(_('No se ha podido guardar.', "No s'ha pogut desar."), true); } }
  if (b.id === 'listo') {
    if (d.empresas.length && !elegidas().length && !d.perfil.auto && d.eligiendo && !confirm(_('No has elegido ninguna. Así no te verá ninguna empresa. ¿Seguir?', 'No n’has triat cap. Així no et veurà cap empresa. Vols continuar?'))) return;
    const q = corrido ? 'completo' : elegidas().length || d.perfil.auto ? 'elegido' : ''; corrido = false; alInicio(q);
  }
  if (b.id === 'inscribir') {
    const { nombre, grado, email } = d.perfil;
    if (!nombre || !grado) { location.hash = 'perfil'; return toast(_('Escribe antes tu nombre y tu titulación y guarda.', 'Escriu abans el teu nom i la teva titulació i desa.'), true); }
    b.disabled = true;
    try { await crearApi('/api/')('POST', 'inscripcion', { nombre, email, uni: `UAB, ${grado}`, speedcheck: true, lang: idioma }); await cargar(true); alInicio('inscrito'); } catch { b.disabled = false; toast(_('No se ha podido completar.', "No s'ha pogut completar."), true); }
  }
  if (b.id === 'salir' || b.id === 'salirTodas') { if (!puedeSalir()) return; try { await api('DELETE', b.id === 'salir' ? 'sesion' : 'sesion?todas=1'); d = pdf = null; history.replaceState(null, '', location.pathname); entrada(); } catch { toast(_('No se ha podido cerrar la sesión.', "No s'ha pogut tancar la sessió."), true); } }
  if (b.id === 'verCv') verCv($('cajaCv'), () => api('GET', 'cv'), nombreCv(d.perfil), true);
  if (b.id === 'borrar' && confirm(_('¿Borrar tu perfil y tu CV?', 'Vols esborrar el teu perfil i el teu CV?'))) {
    try { await api('DELETE', 'perfil'); d = pdf = null; sucio = false; await entrada(); toast(_('Perfil borrado', 'Perfil esborrat')); } catch { toast(_('No se ha podido borrar.', "No s'ha pogut esborrar."), true); }
  }
});
const li = new URLSearchParams(location.search).get('li');
if (li) {
  history.replaceState(null, '', location.pathname);
  const m = { ok: ['LinkedIn conectado', 'LinkedIn connectat'], dentro: ['Has entrado con LinkedIn', 'Has entrat amb LinkedIn'], no: ['Esa cuenta de LinkedIn no está conectada a ningún perfil. Entra con tu correo UAB.', 'Aquest compte de LinkedIn no està connectat a cap perfil. Entra amb el teu correu UAB.'], usada: ['Esa cuenta ya está conectada a otro perfil.', 'Aquest compte ja està connectat a un altre perfil.'], cancelado: ['Has cancelado la entrada con LinkedIn.', "Has cancel·lat l'entrada amb LinkedIn."], error: ['LinkedIn no ha respondido. Prueba de nuevo.', 'LinkedIn no ha respost. Torna-ho a provar.'] }[li];
  if (m) setTimeout(() => toast(_(...m), !['ok', 'dentro', 'cancelado'].includes(li)), 600);
}
addEventListener('hashchange', () => { if (/^#[a-f0-9]{64}$/.test(location.hash)) return location.reload(); if (!d) return; const ver = () => { pintar(); scrollTo(0, 0); }; if (sucio && autoguarda()) { guardarBorrador().then((ok) => { if (ok) sucio = false; if (puedeSalir()) ver(); }); return; } if (!$('f')) sucio = false; const habia = sucio; if (puedeSalir()) { if (habia) pdf = null; ver(); } });
cargar();
