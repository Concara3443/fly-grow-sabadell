elegirIdioma();
const api = crearApi('/api/entrevistas/');
const app = $('app');
let d = null;
let pdf = null, det = null;
const der = () => botonIdioma() + (d ? `<button type="button" id="salir">${_('Salir', 'Sortir')}</button>` : '');
const inicio = () => _('/', '/ca/');
const priv = () => `${_('/', '/ca/')}privacidad/#entrevistas`;

async function entrada(aviso) {
  const ed = await api('GET', 'edicion').catch(() => ({}));
  app.innerHTML = cabecera({ donde: 'Entrevistas Express', inicio: inicio(), der: der() }) + `
  <div class="ent"><div class="ent-f">
    <h1>${_('Entrevistas Express', 'Entrevistes Express')}</h1>
    <p class="gris" style="margin-top:10px">${ed.fecha ? esc(_(`Entrevistas de 5 a 10 minutos con empresas del sector, el ${fecha(ed.fecha)} en el Campus Sabadell.`, `Entrevistes de 5 a 10 minuts amb empreses del sector, el ${fecha(ed.fecha)} al Campus Sabadell.`)) : ''}</p>
    ${aviso ? `<p class="aviso cambios" style="margin:18px 0 0">${esc(aviso)}</p>` : ''}
    <form id="pedir"><div class="c"><label for="email">${_('Correo UAB', 'Correu UAB')}</label>
      <input type="email" id="email" required maxlength="200" autocomplete="email" placeholder="${_('nombre', 'nom')}@uab.cat">
      <small>${_('Te mandamos un enlace para entrar, sin contraseña.', "T'enviem un enllaç per entrar, sense contrasenya.")}</small></div>
      <button class="b">${_('Enviar enlace', 'Enviar enllaç')}</button>${ed.linkedin ? `<a class="b s" href="/api/entrevistas/linkedin">${_('Entrar con LinkedIn', 'Entrar amb LinkedIn')}</a><small class="gris">${_('Si ya lo conectaste en tu perfil.', 'Si ja el vas connectar al teu perfil.')}</small>` : ''}</form><p class="gris peq" style="margin-top:14px">${_('Al entrar usamos una cookie propia para mantener tu sesión.', 'En entrar fem servir una galeta pròpia per mantenir la teva sessió.')} <a href="${politica()}">${_('Cookies', 'Galetes')}</a></p>
    <p class="gris peq" style="margin-top:18px">${ed.cierre ? esc(ed.abierta ? _(`Perfiles nuevos hasta el ${fecha(ed.cierre)}.`, `Perfils nous fins al ${fecha(ed.cierre)}.`) : _('El plazo para crear perfiles ha terminado. Si ya tienes uno, puedes entrar.', 'El termini per crear perfils ha acabat. Si ja en tens un, pots entrar.')) : ''}
      <a href="/entrevistas/empresa/${_('', '?l=ca')}">${_('Acceso para empresas', 'Accés per a empreses')}</a></p>
  </div><div class="ent-img" style="background-image:url(/assets/fotos/stands-1600.webp)"></div></div>`;
  $('pedir').onsubmit = async (e) => {
    e.preventDefault();
    const b = e.target.querySelector('button'); b.disabled = true;
    const email = $('email').value.trim();
    try {
      await api('POST', 'enlace', { email, lang: idioma });
      e.target.outerHTML = `<div class="aviso aprobado" style="margin-top:26px" role="status"><b>${_('Mira tu correo', 'Mira el teu correu')}</b><p>${esc(_(`Si ${email} puede entrar, el enlace llegará en un par de minutos. Mira también en spam.`, `Si ${email} pot entrar, l'enllaç arribarà en un parell de minuts. Mira també a correu brossa.`))}</p></div>`;
    } catch (err) {
      b.disabled = false;
      toast(err.status === 400 ? _('Tiene que ser un correo acabado en uab.cat.', 'Ha de ser un correu acabat en uab.cat.') : err.status === 429 ? _('Hay demasiadas peticiones. Prueba más tarde.', 'Hi ha massa peticions. Prova-ho més tard.') : _('No se ha podido enviar el correo. Prueba de nuevo.', "No s'ha pogut enviar el correu. Torna-ho a provar."), true);
    }
  };
}

const vistas = () => [['perfil', _('Mi perfil', 'El meu perfil')], ['empresas', _('Empresas', 'Empreses'), d.empresas.filter((e) => e.quiere).length], ['entrada', _('Horario', 'Horari'), d.turnos.length], ['ayuda', _('Ayuda', 'Ajuda')], ['datos', _('Mis datos', 'Les meves dades')]];
const estados = () => ({ borrador: _('Sin enviar', 'Sense enviar'), pendiente: _('En revisión', 'En revisió'), aprobado: _('Aprobado', 'Aprovat'), cambios: _('Hay que corregirlo', 'Cal corregir-lo') });

function ruta() {
  const p = d.perfil;
  const ap = p.estado === 'aprobado', env = p.estado !== 'borrador', el = d.empresas.some((e) => e.elegida), q = d.empresas.some((e) => e.quiere);
  const pasos = [[_('Perfil', 'Perfil'), _(`Hasta el ${fecha(d.edicion.cierre)}`, `Fins al ${fecha(d.edicion.cierre)}`), env && p.estado !== 'cambios'], [_('Revisión', 'Revisió'), estados()[p.estado], ap],
    [_('Empresas', 'Empreses'), _(`Hasta el ${fecha(d.edicion.elegir)}`, `Fins al ${fecha(d.edicion.elegir)}`), ap && el], [_('Entrevista', 'Entrevista'), fecha(d.edicion.fecha), q]];
  const ya = pasos.findIndex((x) => !x[2]);
  return `<ol class="ruta">${pasos.map(([t, s, ok], i) => `<li class="${ok ? 'ok' : i === ya ? 'ya' : ''}" ${i === ya ? 'aria-current="step"' : ''}>${t}<small>${esc(s)}</small></li>`).join('')}</ol>`;
}

function vistaPerfil() {
  const p = d.perfil, dis = d.editable ? '' : 'disabled';
  const otra = p.grado && !GRADOS.includes(p.grado);
  const aviso = p.estado === 'cambios' ? `<div class="aviso cambios"><b>${_('La organización te pide un cambio', "L'organització et demana un canvi")}</b><p>${esc(p.motivo)}</p></div>`
    : !d.editable ? `<div class="aviso">${_('El plazo para cambiar el perfil ha terminado.', 'El termini per canviar el perfil ha acabat.')}</div>` : '';
  return `${ruta()}${aviso}${d.inscrito ? '' : `<div class="aviso pendiente fila" style="justify-content:space-between"><span>${_('Aún no estás inscrito en el congreso.', 'Encara no estàs inscrit al congrés.')}</span><button type="button" class="b s p" id="inscribir">${_('Inscribirme', 'Inscriure-m’hi')}</button></div>`}${d.editable ? `<section class="blo"><header><h2>${_('Rellenar con un PDF', 'Omplir amb un PDF')}</h2></header><div class="in relleno"><p>${_('Sacamos la experiencia, los estudios y los idiomas. Revísalo antes de enviar. El PDF no sale de nuestro servidor.', "En traiem l'experiència, els estudis i els idiomes. Revisa-ho abans d'enviar. El PDF no surt del nostre servidor.")}</p><div class="fila"><label class="b s" tabindex="-1">${_('Usar mi CV', 'Fer servir el meu CV')}<input type="file" accept="application/pdf,.pdf" data-leer="cv"></label><label class="b s" tabindex="-1">${_('Usar mi LinkedIn', 'Fer servir el meu LinkedIn')}<input type="file" accept="application/pdf,.pdf" data-leer="in"></label>${p.cv_en ? `<button type="button" class="b s" id="leerGuardado">${_('Usar el CV que ya subí', 'Fer servir el CV que ja vaig pujar')}</button>` : ''}</div><p class="gris peq">${_('Para LinkedIn, abre tu perfil en un ordenador, pulsa Más o Recursos y elige Guardar en PDF.', 'Per a LinkedIn, obre el teu perfil en un ordinador, prem Més o Recursos i tria Desa en PDF.')}</p></div></section>` : ''}<form id="f">
  <section class="blo"><header><h2>${_('Estudios', 'Estudis')}</h2></header><div class="in g2">
    <div class="c"><label for="nombre">${_('Nombre y apellidos', 'Nom i cognoms')}</label><input id="nombre" required maxlength="120" autocomplete="name" value="${esc(p.nombre)}" ${dis}></div>
    <div class="c"><label for="curso">${_('Curso', 'Curs')}</label><select id="curso" required ${dis}>${opciones(CURSOS, p.curso, _('Elige', 'Tria'))}</select></div>
    <div class="c"><label for="grado">${_('Titulación', 'Titulació')}</label><select id="grado" ${dis}>${GRADOS.map((g) => `<option ${g === p.grado ? 'selected' : ''}>${esc(g)}</option>`).join('')}<option value="otra" ${otra ? 'selected' : ''}>${_('Otra', 'Una altra')}</option></select></div>
    <div class="c" id="cOtra" ${otra ? '' : 'hidden'}><label for="otra">${_('¿Cuál?', 'Quina?')}</label><input id="otra" maxlength="160" value="${otra ? esc(p.grado) : ''}" ${dis}></div>
    <div class="c"><label for="ingles">${_('Nivel de inglés', "Nivell d'anglès")}</label><select id="ingles" ${dis}><option value="">${_('Sin indicar', 'Sense indicar')}</option>${['A2', 'B1', 'B2', 'C1', 'C2'].map((x) => `<option ${x === p.ingles ? 'selected' : ''}>${x}</option>`).join('')}</select></div>
  </div></section>
  <section class="blo"><header><h2>${_('Qué buscas', 'Què busques')}</h2></header><div class="in g2">
    <div class="c ancho"><fieldset><legend>${_('Tipo de oferta', "Tipus d'oferta")}</legend><div class="ops">${Object.keys(BUSCA).map((k) => `<label><input type="radio" name="busca" value="${k}" required ${k === p.busca ? 'checked' : ''} ${dis}><span>${nom(BUSCA, k)}</span></label>`).join('')}</div></fieldset></div>
    <div class="c ancho"><fieldset><legend>${_('Áreas que te interesan (opcional)', "Àrees que t'interessen (opcional)")}</legend><div class="ops">${Object.keys(AREAS).map((k) => `<label><input type="checkbox" name="areas" value="${k}" ${areasDe(p).includes(k) ? 'checked' : ''} ${dis}><span>${nom(AREAS, k)}</span></label>`).join('')}</div></fieldset></div>
    <div class="c ancho"><label for="presentacion">${_('Presentación (opcional)', 'Presentació (opcional)')}</label><textarea id="presentacion" maxlength="1200" ${dis}>${esc(p.presentacion)}</textarea></div>
    <div class="c ancho"><label for="linkedin">LinkedIn (opcional)</label><input type="url" id="linkedin" maxlength="200" placeholder="https://www.linkedin.com/in/" value="${esc(p.linkedin)}" ${dis}></div>
  </div></section>
  <section class="blo"><header><h2>${_('Experiencia', 'Experiència')}</h2>${d.editable ? `<button type="button" class="b s p" data-mas="experiencia">${_('Añadir experiencia', 'Afegir experiència')}</button>` : ''}</header><div class="in" id="r-experiencia"></div></section>
  <section class="blo"><header><h2>${_('Formación', 'Formació')}</h2>${d.editable ? `<button type="button" class="b s p" data-mas="formacion">${_('Añadir formación', 'Afegir formació')}</button>` : ''}</header><div class="in" id="r-formacion"></div></section>
  <section class="blo"><header><h2>${_('Idiomas', 'Idiomes')}</h2>${d.editable ? `<button type="button" class="b s p" data-mas="idiomas">${_('Añadir idioma', 'Afegir idioma')}</button>` : ''}</header><div class="in" id="r-idiomas"></div></section>
  <section class="blo"><header><h2>${_('Certificados y competencias', 'Certificats i competències')}</h2></header><div class="in g2">
    <div class="c"><label for="certificados">${_('Certificados y licencias (opcional)', 'Certificats i llicències (opcional)')}</label><textarea id="certificados" ${dis}>${esc(det.certificados.join('\n'))}</textarea><small>${_('Uno por línea, por ejemplo AVSAF o carnet de conducir.', 'Un per línia, per exemple AVSAF o carnet de conduir.')}</small></div>
    <div class="c"><label for="competencias">${_('Programas y competencias (opcional)', 'Programes i competències (opcional)')}</label><textarea id="competencias" ${dis}>${esc(det.competencias.join('\n'))}</textarea><small>${_('Uno por línea, por ejemplo Excel o Amadeus.', 'Un per línia, per exemple Excel o Amadeus.')}</small></div>
  </div></section>
  <section class="blo"><header><h2>CV</h2>${p.cv_en ? `<span class="gris peq">${_('Subido el', 'Pujat el')} ${esc(cuando(p.cv_en))}</span>` : ''}</header><div class="in c">
    ${d.editable ? `<label class="suelta" id="suelta"><input type="file" id="cv" accept="application/pdf,.pdf"><b id="cvN">${p.cv_en ? _('Cambiar el CV', 'Canviar el CV') : _('Elegir archivo', 'Triar arxiu')}</b><span class="gris">${_('PDF de hasta 4 MB', 'PDF de fins a 4 MB')}</span></label>
    <small>${_('Quita el DNI, la dirección y la foto.', "Treu el DNI, l'adreça i la foto.")}</small>` : `<p>${p.cv_en ? _('Tu CV está guardado.', 'El teu CV està desat.') : _('No has subido ningún CV.', 'No has pujat cap CV.')}</p>`}
  ${p.cv_en || d.editable ? `<div class="fila" style="margin-top:14px"><button type="button" class="b s p" id="verCv" ${p.cv_en ? '' : 'hidden'}>${_('Ver el CV entregado', 'Veure el CV lliurat')}</button></div><div class="cv" id="cajaCv"></div>` : ''}</div></section>
  ${d.editable ? `<section class="blo"><div class="in c"><label class="chk" style="margin:0"><input type="checkbox" id="consent" required ${p.consent_en ? 'checked' : ''}><span>${_(`Acepto que la organización revise mi perfil y mi CV y que los vean las empresas que yo elija, solo para estas entrevistas. Se borran el ${fecha(d.edicion.borrado, { day: 'numeric', month: 'long', year: 'numeric' })}.`, `Accepto que l'organització revisi el meu perfil i el meu CV i que els vegin les empreses que jo triï, només per a aquestes entrevistes. S'esborren el ${fecha(d.edicion.borrado, { day: 'numeric', month: 'long', year: 'numeric' })}.`)} <a href="${priv()}" target="_blank">${_('Privacidad', 'Privacitat')}</a></span></label></div></section>
  <div class="fila"><button class="b" id="guardar">${p.estado === 'borrador' || p.estado === 'cambios' ? _('Enviar a revisión', 'Enviar a revisió') : _('Guardar cambios', 'Desar els canvis')}</button>${p.estado === 'aprobado' ? `<span class="gris peq">${_('Si cambias algo, lo volveremos a revisar.', 'Si canvies alguna cosa, ho tornarem a revisar.')}</span>` : ''}</div>` : ''}</form>`;
}
const CAMPOS = {
  experiencia: [['puesto', 120, 'Puesto', 'Lloc de treball', 1], ['empresa', 120, 'Empresa', 'Empresa'], ['desde', 30, 'Desde', 'Des de'], ['hasta', 30, 'Hasta', 'Fins a'], ['descripcion', 600, 'Qué hacías', 'Què feies']],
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
  det.certificados = lineas('certificados').slice(0, 10).map((x) => x.slice(0, 100)); det.competencias = lineas('competencias').slice(0, 15).map((x) => x.slice(0, 100));
}
async function rellenar(blob) {
  leerRep();
  toast(_('Leyendo el PDF', 'Llegint el PDF'));
  let x;
  try { x = await api('POST', 'leer', blob); } catch (err) { return toast(err.status === 413 ? _('El PDF pesa más de 4 MB.', 'El PDF pesa més de 4 MB.') : _('No hemos podido leer ese PDF. Puedes rellenarlo a mano.', 'No hem pogut llegir aquest PDF. Ho pots omplir a mà.'), true); }
  let n = 0;
  // solo se rellena lo que esta vacio: nunca se pisa lo que ya has escrito
  for (const k of ['experiencia', 'formacion', 'idiomas', 'certificados', 'competencias']) if (!det[k].length && x[k].length) { det[k] = x[k]; n++; }
  for (const k of Object.keys(CAMPOS)) pintarRep(k);
  $('certificados').value = det.certificados.join('\n'); $('competencias').value = det.competencias.join('\n');
  if (!$('presentacion').value && x.presentacion) { $('presentacion').value = x.presentacion; n++; }
  toast(n ? _('Hecho. Revísalo antes de enviar.', "Fet. Revisa-ho abans d'enviar.") : _('No hemos encontrado datos nuevos en ese PDF.', 'No hem trobat dades noves en aquest PDF.'), !n);
}
function vistaEmpresas() {
  if (!d.perfil.consent_en) return `${ruta()}<div class="blo"><p class="vacio"><b>${_('Primero, tu perfil', 'Primer, el teu perfil')}</b>${_('Cuando lo envíes podrás elegir empresas.', "Quan l'enviïs podràs triar empreses.")}</p></div>`;
  return `${ruta()}<section class="blo"><header><h2>${_('Empresas', 'Empreses')}</h2><span class="gris peq">${esc(d.eligiendo ? _(`Puedes elegir hasta el ${fecha(d.edicion.elegir)}`, `Pots triar fins al ${fecha(d.edicion.elegir)}`) : _('El plazo para elegir ha terminado', 'El termini per triar ha acabat'))}</span></header>
  ${d.empresas.length ? `<ul class="emps">${d.empresas.map((e) => `<li>${fichaEmpresaHtml(e, e.quiere ? `<span class="e aprobado">${_('Quiere entrevistarte', 'Et vol entrevistar')}</span>` : '')}
    <button type="button" class="b ${e.elegida ? 's' : ''} p" data-emp="${e.id}" data-si="${e.elegida ? '' : 1}" aria-pressed="${!!e.elegida}" ${!e.elegida && !d.eligiendo ? 'disabled' : ''}>${e.elegida ? _('Quitar', 'Treure') : _('Quiero entrevista', 'Vull entrevista')}</button></li>`).join('')}</ul>`
    : `<p class="vacio"><b>${_('Aún no hay empresas', 'Encara no hi ha empreses')}</b>${_('Te escribiremos cuando puedas elegir.', "T'escriurem quan puguis triar.")}</p>`}</section>
  <section class="blo"><div class="in c"><label class="chk" style="margin:0"><input type="checkbox" id="auto" ${d.perfil.auto ? 'checked' : ''} ${!d.perfil.auto && !d.eligiendo ? 'disabled' : ''}><span><b>${_('Apuntarme a las empresas que se añadan más tarde', "Apuntar-me a les empreses que s'afegeixin més tard")}</b><br><span class="gris">${_('Podrás quitar las que no quieras.', 'Podràs treure les que no vulguis.')}</span></span></label></div></section>`;
}
function vistaEntrada() {
  const t = d.turnos;
  return `<section class="blo"><header><h2>${_('Tus entrevistas', 'Les teves entrevistes')}</h2></header>${t.length ? `<div class="tw"><table><thead><tr><th>${_('Hora', 'Hora')}</th><th>${_('Empresa', 'Empresa')}</th><th>${_('Mesa', 'Taula')}</th></tr></thead><tbody>${t.map((x) => `<tr><td class="no"><b>${x.inicio}</b></td><td>${esc(x.empresa)}</td><td>${x.mesa}</td></tr>`).join('')}</tbody></table></div>` : `<p class="vacio"><b>${_('Aún no tienes hora', 'Encara no tens hora')}</b>${_('La verás aquí si una empresa quiere entrevistarte y se publica el horario.', "La veuràs aquí si una empresa et vol entrevistar i es publica l'horari.")}</p>`}</section>
  ${d.entrada ? `<section class="blo"><header><h2>${_('Tu código', 'El teu codi')}</h2></header><div class="in"><div class="entrada"><img class="qr" src="/api/qr.png?c=${d.entrada}" width="260" height="260" alt="${_('Código QR', 'Codi QR')}"><p>${_('Enséñalo cuando te lo pidan.', 'Ensenya’l quan te’l demanin.')}</p></div></div></section>` : ''}
  ${d.certificado ? `<section class="blo"><header><h2>${_('Certificado de asistencia', "Certificat d'assistència")}</h2><a class="b s p" href="/certificado/#${d.certificado}">${_('Ver certificado', 'Veure certificat')}</a></header></section>` : ''}`;
}
function vistaAyuda() {
  const f = (k) => fecha(d.edicion[k]);
  return ayudaHtml([[_('Perfil y CV', 'Perfil i CV'), [
    [_('¿Quién ve mi CV?', 'Qui veu el meu CV?'), _('La organización, para revisarlo, y las empresas que tú elijas. Nadie más. En Mis datos tienes la lista de quién lo ha abierto.', "L'organització, per revisar-lo, i les empreses que triïs. Ningú més. A Les meves dades tens la llista de qui l'ha obert.")],
    [_('¿Cuánto tarda la revisión?', 'Quant triga la revisió?'), _('Te avisamos por correo cuando esté aprobado o si falta algo. Si cambias el perfil o el CV, lo volvemos a revisar.', "T'avisem per correu quan estigui aprovat o si falta alguna cosa. Si canvies el perfil o el CV, el tornem a revisar.")],
    [_('¿Hasta cuándo puedo cambiarlo?', 'Fins quan el puc canviar?'), _(`Hasta el ${f('cierre')}. Si te pedimos una corrección, hasta el ${f('elegir')}.`, `Fins al ${f('cierre')}. Si et demanem una correcció, fins al ${f('elegir')}.`)],
    [_('¿Cómo saco el PDF de LinkedIn?', 'Com trec el PDF de LinkedIn?'), _('En un ordenador, abre tu perfil, pulsa Más o Recursos y elige Guardar en PDF. Después súbelo con Usar mi LinkedIn.', 'En un ordinador, obre el teu perfil, prem Més o Recursos i tria Desa en PDF. Després puja’l amb Fer servir el meu LinkedIn.')],
    [_('¿Para qué sirve conectar LinkedIn?', 'Per a què serveix connectar LinkedIn?'), _('Para entrar sin pedir el enlace. LinkedIn solo nos da tu nombre y un identificador; la experiencia no la comparte.', 'Per entrar sense demanar l’enllaç. LinkedIn només ens dona el teu nom i un identificador; l’experiència no la comparteix.')],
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
    [_('¿Cuál es la dirección para entrar?', "Quina és l'adreça per entrar?"), _('estudiantes.flyandgrow.es o cv.flyandgrow.es', 'estudiantes.flyandgrow.es o cv.flyandgrow.es')],
    [_('Tengo otra duda', 'Tinc un altre dubte'), _('Escríbenos a', 'Escriu-nos a') + ' <a href="mailto:flyandgrow.sabadell@gmail.com">flyandgrow.sabadell@gmail.com</a>.']]]]);
}
function vistaDatos() {
  const a = d.accesos;
  return `<section class="blo"><header><h2>${_('Quién ha abierto tu CV', 'Qui ha obert el teu CV')}</h2></header>${a.length ? `<div class="tw"><table><tbody>${a.map((x) => `<tr><td>${esc(x.empresa === 'Organización' ? _('Organización', 'Organització') : x.empresa)}</td><td class="no gris">${esc(cuando(x.fecha))}</td></tr>`).join('')}</tbody></table></div>` : `<p class="vacio">${_('Nadie todavía.', 'Ningú encara.')}</p>`}</section>
  ${d.perfil.consent_en ? `<section class="blo"><header><h2>${_('Lo que ven las empresas', 'El que veuen les empreses')}</h2></header><div class="in">${fichaHtml(d.perfil)}</div></section>` : ''}
  ${d.linkedin ? `<section class="blo"><header><h2>LinkedIn</h2></header><div class="in"><p style="margin-bottom:14px">${d.perfil.li ? _('Cuenta conectada. Puedes entrar con ella.', 'Compte connectat. Hi pots entrar.') : _('Conéctalo para entrar sin pedir el enlace. Solo recibimos tu nombre y un identificador.', 'Connecta-ho per entrar sense demanar l’enllaç. Només rebem el teu nom i un identificador.')}</p>${d.perfil.li ? `<button class="b s" type="button" id="quitarLi">${_('Desconectar', 'Desconnectar')}</button>` : `<a class="b s" href="/api/entrevistas/linkedin">${_('Conectar LinkedIn', 'Connectar LinkedIn')}</a>`}</div></section>` : ''}<section class="blo"><header><h2>${_('Sesión', 'Sessió')}</h2></header><div class="in"><p style="margin-bottom:14px">${d.recordada ? _('Este dispositivo está recordado durante 60 días.', 'Aquest dispositiu està recordat durant 60 dies.') : _('La sesión se cierra al cerrar el navegador.', 'La sessió es tanca en tancar el navegador.')} <a href="${politica()}" target="_blank">${_('Cookies', 'Galetes')}</a></p><button class="b s" type="button" id="salirTodas">${_('Cerrar todas las sesiones', 'Tancar totes les sessions')}</button></div></section>
  <section class="blo"><header><h2>${_('Borrar mi perfil', 'Esborrar el meu perfil')}</h2></header><div class="in"><p style="margin-bottom:14px">${esc(_(`Se borran el perfil, el CV y tus elecciones. Tu inscripción al congreso no cambia. Si no lo haces, se borra todo el ${fecha(d.edicion.borrado)}.`, `S'esborren el perfil, el CV i les teves eleccions. La teva inscripció al congrés no canvia. Si no ho fas, s'esborra tot el ${fecha(d.edicion.borrado)}.`))}</p><button class="b r" type="button" id="borrar">${_('Borrar mi perfil', 'Esborrar el meu perfil')}</button></div></section>`;
}
const vista = () => (vistas().some((v) => v[0] === location.hash.slice(1)) ? location.hash.slice(1) : 'perfil');
function pintar() {
  if (!d) return;
  pdf = null;
  const v = vista(), p = d.perfil;
  app.innerHTML = cabecera({ donde: d.edicion.nombre, inicio: inicio(), der: der() }) + avisoSesion(d.recordada, 'fygNoE') + pestanas(vistas(), v) + `<main class="est"><div class="tit"><div><h1>${esc(p.nombre || _('Tu perfil', 'El teu perfil'))}</h1><p class="gris">${esc(p.email)}</p></div><span class="e ${p.estado}">${estados()[p.estado]}</span></div>${{ perfil: vistaPerfil, empresas: vistaEmpresas, entrada: vistaEntrada, ayuda: vistaAyuda, datos: vistaDatos }[v]()}</main>`;
  if (v === 'perfil') for (const k of Object.keys(CAMPOS)) pintarRep(k);
}
async function cargar() {
  const conEnlace = /^#[a-f0-9]{64}$/.test(location.hash);
  await entrarConEnlace(api, 'sesion');
  try { d = await api('GET', 'perfil'); } catch (err) {
    const dentro = d; d = null;
    if (err.status === 401) { return entrada(!conEnlace && !dentro ? '' : conEnlace ? _('Ese enlace ya no sirve. Pide uno nuevo.', "Aquest enllaç ja no serveix. Demana'n un de nou.") : _('Tu sesión ha caducado. Pide otro enlace.', 'La sessió ha caducat. Demana un altre enllaç.')); }
    app.innerHTML = cabecera({ donde: '', inicio: inicio(), der: der() }) + `<main class="est"><p class="vacio"><b>${_('No se ha podido cargar', "No s'ha pogut carregar")}</b>${_('Recarga la página dentro de un momento.', "Recarrega la pàgina d'aquí a un moment.")}</p></main>`;
    return;
  }
  det = detalleDe(d.perfil);
  pintar();
}
function ponerCv(f) {
  if (!f) return;
  if (f.size > 4 * 1024 * 1024) return toast(_('El CV pesa más de 4 MB.', 'El CV pesa més de 4 MB.'), true);
  if (!/\.pdf$/i.test(f.name)) return toast(_('El CV tiene que ser un PDF.', 'El CV ha de ser un PDF.'), true);
  pdf = f; $('cvN').textContent = f.name;
  verCv($('cajaCv'), async () => f, f.name, true);
}
app.addEventListener('change', async (e) => {
  if (e.target.id === 'grado') { $('cOtra').hidden = e.target.value !== 'otra'; $('otra').required = e.target.value === 'otra'; }
  if (e.target.id === 'cv') ponerCv(e.target.files[0]);
  if (e.target.dataset.leer && e.target.files[0]) { const f = e.target.files[0]; if (e.target.dataset.leer === 'cv') ponerCv(f); await rellenar(new Blob([f], { type: 'application/pdf' })); e.target.value = ''; }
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
app.addEventListener('submit', async (e) => {
  if (e.target.id !== 'f') return;
  e.preventDefault();
  if (!d.perfil.cv_en && !pdf) { $('suelta').scrollIntoView({ block: 'center' }); return toast(_('Falta el CV.', 'Falta el CV.'), true); }
  const b = $('guardar'); b.disabled = true;
  leerRep();
  const x = { detalle: det, idiomas: '', consentimiento: $('consent').checked, areas: [...document.querySelectorAll('[name=areas]:checked')].map((i) => i.value), busca: document.querySelector('[name=busca]:checked').value };
  for (const k of ['nombre', 'curso', 'ingles', 'presentacion', 'linkedin']) x[k] = $(k).value;
  x.grado = $('grado').value === 'otra' ? $('otra').value : $('grado').value;
  try {
    await api('PUT', 'perfil', x);
    if (pdf) await api('PUT', 'cv', pdf);
    await cargar(); scrollTo(0, 0);
    toast(d && d.perfil.estado === 'pendiente' ? _('Perfil enviado a revisión', 'Perfil enviat a revisió') : _('Guardado', 'Desat'));
  } catch (err) {
    b.disabled = false;
    toast(err.status === 400 ? _('Revisa los datos. El CV tiene que ser PDF y LinkedIn, un enlace de linkedin.com.', 'Revisa les dades. El CV ha de ser PDF i LinkedIn, un enllaç de linkedin.com.') : err.status === 401 ? _('Tu sesión ha caducado. Pide otro enlace.', 'La sessió ha caducat. Demana un altre enllaç.') : _('No se ha podido guardar.', "No s'ha pogut desar."), true);
  }
});
app.addEventListener('click', async (e) => {
  const b = e.target.closest('button'); if (!b) return;
  if (b.dataset.emp) { b.disabled = true; elegir({ id: Number(b.dataset.emp), si: !!b.dataset.si }); }
  if (b.dataset.mas) { leerRep(); const k = b.dataset.mas; if (det[k].length < (k === 'formacion' ? 6 : 8)) { det[k].push({}); pintarRep(k); $(`${k}-${det[k].length - 1}-${CAMPOS[k][0][0]}`).focus(); } }
  if (b.dataset.menos) { leerRep(); det[b.dataset.menos].splice(Number(b.dataset.i), 1); pintarRep(b.dataset.menos); }
  if (b.dataset.recordar) { await responderSesion(b, api, 'sesion/recordar', 'fygNoE'); if (b.dataset.recordar === 'si') d.recordada = true; }
  if (b.id === 'quitarLi') { try { await api('DELETE', 'linkedin'); await cargar(); } catch { toast(_('No se ha podido completar.', "No s'ha pogut completar."), true); } }
  if (b.id === 'leerGuardado') rellenar();
  if (b.id === 'inscribir') {
    const nombre = $('nombre').value.trim(), g = $('grado').value === 'otra' ? $('otra').value.trim() : $('grado').value;
    if (!nombre || !g) return toast(_('Escribe antes tu nombre y tu titulación.', 'Escriu abans el teu nom i la teva titulació.'), true);
    b.disabled = true;
    try { await crearApi('/api/')('POST', 'inscripcion', { nombre, email: d.perfil.email, uni: `UAB, ${g}`, speedcheck: true, lang: idioma }); d.inscrito = true; b.closest('.aviso').remove(); toast(_('Inscrito. Te hemos enviado la confirmación.', "Inscrit. T'hem enviat la confirmació.")); } catch { b.disabled = false; toast(_('No se ha podido completar.', "No s'ha pogut completar."), true); }
  }
  if (b.id === 'salir' || b.id === 'salirTodas') { try { await api('DELETE', b.id === 'salir' ? 'sesion' : 'sesion?todas=1'); d = null; history.replaceState(null, '', location.pathname); entrada(); } catch { toast(_('No se ha podido cerrar la sesión.', "No s'ha pogut tancar la sessió."), true); } }
  if (b.id === 'verCv') verCv($('cajaCv'), () => api('GET', 'cv'), nombreCv(d.perfil), true);
  if (b.id === 'borrar' && confirm(_('¿Borrar tu perfil y tu CV?', 'Vols esborrar el teu perfil i el teu CV?'))) {
    try { await api('DELETE', 'perfil'); d = null; await entrada(); toast(_('Perfil borrado', 'Perfil esborrat')); } catch { toast(_('No se ha podido borrar.', "No s'ha pogut esborrar."), true); }
  }
});
const li = new URLSearchParams(location.search).get('li');
if (li) {
  history.replaceState(null, '', location.pathname);
  const m = { ok: ['LinkedIn conectado', 'LinkedIn connectat'], dentro: ['Has entrado con LinkedIn', 'Has entrat amb LinkedIn'], no: ['Esa cuenta de LinkedIn no está conectada a ningún perfil. Entra con tu correo UAB.', 'Aquest compte de LinkedIn no està connectat a cap perfil. Entra amb el teu correu UAB.'], usada: ['Esa cuenta ya está conectada a otro perfil.', 'Aquest compte ja està connectat a un altre perfil.'], error: ['LinkedIn no ha respondido. Prueba de nuevo.', 'LinkedIn no ha respost. Torna-ho a provar.'] }[li];
  if (m) setTimeout(() => toast(_(...m), !['ok', 'dentro'].includes(li)), 600);
}
addEventListener('hashchange', () => (/^#[a-f0-9]{64}$/.test(location.hash) ? location.reload() : pintar()));
cargar();
