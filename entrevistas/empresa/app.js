elegirIdioma();
const api = crearApi('/api/entrevistas/');
const app = $('app');
let d = null, sel = null;
const fil = { t: '', curso: '', area: '', busca: '' };
const der = () => botonIdioma() + (d ? `<button type="button" id="salir">${_('Salir', 'Sortir')}</button>` : '');
const cab = () => cabecera({ donde: d ? d.empresa.nombre : _('Empresas', 'Empreses'), inicio: _('/empresas/', '/ca/empresas/'), der: der() });

function entrada(aviso) {
  app.innerHTML = cab() + `<div class="ent"><div class="ent-f"><h1>${_('Acceso para empresas', 'Accés per a empreses')}</h1>
  <p class="gris" style="margin-top:10px">${_('Consulte los perfiles y elija a quién quiere entrevistar.', 'Consulti els perfils i triï a qui vol entrevistar.')}</p>
  ${aviso ? `<p class="aviso cambios" style="margin:18px 0 0">${esc(aviso)}</p>` : ''}
  <form id="pedir"><div class="c"><label for="email">${_('Correo de contacto', 'Correu de contacte')}</label><input type="email" id="email" required maxlength="200" autocomplete="email"><small>${_('El que facilitó a la organización.', "El que va facilitar a l'organització.")}</small></div><button class="b">${_('Enviar enlace', 'Enviar enllaç')}</button></form>
  <p class="gris peq" style="margin-top:14px">${_('Al entrar usamos una cookie propia para mantener su sesión.', 'En entrar fem servir una galeta pròpia per mantenir la seva sessió.')} <a href="${politica()}">${_('Cookies', 'Galetes')}</a></p><p class="gris peq" style="margin-top:10px"><a href="${_('/empresas/', '/ca/empresas/')}">${_('Participar como empresa', 'Participar com a empresa')}</a></p></div><div class="ent-img" style="background-image:url(/assets/fotos/ponencia-1600.webp)"></div></div>`;
  $('pedir').onsubmit = async (e) => {
    e.preventDefault(); const b = e.target.querySelector('button'); b.disabled = true;
    try { await api('POST', 'empresa/enlace', { email: $('email').value.trim() });
      e.target.outerHTML = `<div class="aviso aprobado" role="status" style="margin-top:26px"><b>${_('Revise su correo', 'Revisi el seu correu')}</b><p>${_('Si la dirección está registrada, recibirá el enlace en un par de minutos.', "Si l'adreça està registrada, rebrà l'enllaç en un parell de minuts.")}</p></div>`;
    } catch { b.disabled = false; toast(_('No se ha podido enviar. Pruebe más tarde.', "No s'ha pogut enviar. Provi-ho més tard."), true); }
  };
}
function vInicio() {
  const e = d.empresa, p = PAQUETES[e.paquete], sv = Object.keys(SERVICIOS).filter((k) => incluye(e, k)), n = falta();
  return `<main class="est"><div class="tit"><div><h1>${esc(e.nombre)}</h1><p class="gris">${esc(d.edicion.nombre)}</p></div>${p ? `<span class="e">${esc(e.paquete)}</span>` : ''}</div>
  ${n ? `<a class="aviso pendiente" style="display:block;color:inherit" href="#preparativos">${n === 1 ? _('Falta 1 dato para preparar su participación.', 'Falta 1 dada per preparar la seva participació.') : _(`Faltan ${n} datos para preparar su participación.`, `Falten ${n} dades per preparar la seva participació.`)}</a>` : `<p class="aviso aprobado">${_('Tenemos todo lo que necesitamos.', 'Tenim tot el que necessitem.')}</p>`}
  <section class="blo"><header><h2>${_('Su paquete', 'El seu paquet')}</h2>${p ? `<b>${esc(e.paquete)}, ${p[0]} €</b>` : ''}</header><div class="in">${sv.length ? `<ul class="incl">${sv.map((k) => `<li><b>${_(SERVICIOS[k][0], SERVICIOS[k][1])}</b><span class="gris">${_(SERVICIOS[k][2], SERVICIOS[k][3])}</span></li>`).join('')}</ul>` : _('Aún no tiene un paquete asignado.', 'Encara no té cap paquet assignat.')}</div></section>
  <section class="blo"><header><h2>${_('El día del congreso', 'El dia del congrés')}</h2></header><div class="in"><dl class="dat" style="margin:0"><dt>${_('Fecha', 'Data')}</dt><dd>${esc(fecha(d.edicion.fecha, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }))}</dd><dt>${_('Horario', 'Horari')}</dt><dd>${_('De 15:00 a 20:30', 'De 15:00 a 20:30')}</dd><dt>${_('Lugar', 'Lloc')}</dt><dd>Escola d'Enginyeria UAB, Carrer dels Emprius 2, Sabadell. <a href="https://maps.app.goo.gl/AoXZpFzdLGN8G7he6" target="_blank" rel="noopener">${_('Cómo llegar', 'Com arribar-hi')}</a></dd><dt>${_('Pago', 'Pagament')}</dt><dd>${esc(_(...PAGO[e.pago]))}</dd><dt>${_('Contacto', 'Contacte')}</dt><dd><a href="mailto:flyandgrow.sabadell@gmail.com">flyandgrow.sabadell@gmail.com</a></dd></dl></div></section>
  ${e.entrevistas ? `<section class="blo"><header><h2>${_('Entrevistas', 'Entrevistes')}</h2><a class="b s p" href="#candidatos">${_('Ver candidatos', 'Veure candidats')}</a></header><div class="kv"><div><b>${d.aceptado ? d.candidatos.length : 0}</b>${_('candidatos', 'candidats')}</div><div><b>${d.candidatos.filter((c) => c.marcado).length}</b>${_('en su selección', 'a la seva selecció')}</div></div></section>` : ''}</main>`;
}
function vPreparativos() {
  const e = d.empresa, l = e.logistica;
  const c = (k, es, ca, n, ayuda, area) => `<div class="c ${area ? 'ancho' : ''}"><label for="l-${k}">${_(es, ca)}</label>${area ? `<textarea id="l-${k}" name="${k}" maxlength="${n}">${esc(l[k])}</textarea>` : `<input id="l-${k}" name="${k}" maxlength="${n}" value="${esc(l[k])}">`}${ayuda ? `<small>${_(...ayuda)}</small>` : ''}</div>`;
  const b = (t, x) => `<section class="blo"><header><h2>${t}</h2></header><div class="in g2">${x}</div></section>`;
  return `<main class="est"><div class="tit"><div><h1>${_('Preparativos', 'Preparatius')}</h1><p class="gris">${_('Lo que necesitamos para el día. Puede guardarlo por partes.', 'El que necessitem per al dia. Ho pot desar per parts.')}</p></div></div>
  <section class="blo"><div class="in">${listaPrep(e)}</div></section><form id="pre">
  ${b(_('Facturación', 'Facturació'), c('razon', 'Razón social', 'Raó social', 160) + c('nif', 'NIF', 'NIF', 20) + c('direccion', 'Dirección fiscal', 'Adreça fiscal', 300) + c('factura', 'Correo para la factura', 'Correu per a la factura', 200))}
  ${b(_('Asistentes', 'Assistents'), c('asistentes', 'Nombre de cada asistente', 'Nom de cada assistent', 800, ['Uno por línea, para las acreditaciones.', 'Un per línia, per a les acreditacions.'], 1) + c('telefono', 'Teléfono para ese día', 'Telèfon per a aquell dia', 40))}
  ${b('Stand', `<div class="c"><label for="l-corriente">${_('¿Necesita corriente?', 'Necessita corrent?')}</label><select id="l-corriente" name="corriente"><option value="">${_('Elija', 'Triï')}</option><option value="si" ${l.corriente === 'si' ? 'selected' : ''}>${_('Sí', 'Sí')}</option><option value="no" ${l.corriente === 'no' ? 'selected' : ''}>No</option></select></div>` + c('stand', 'Qué van a traer', 'Què portaran', 600, ['Roll-ups, pantallas, simuladores y sus medidas.', 'Roll-ups, pantalles, simuladors i les seves mides.'], 1))}
  ${incluye(e, 'ponencia') ? b(_('Ponencia', 'Ponència'), c('ponencia', 'Título', 'Títol', 160) + c('ponente', 'Ponente y cargo', 'Ponent i càrrec', 200) + c('resumen', 'De qué tratará', 'De què tractarà', 800, null, 1)) : ''}
  ${incluye(e, 'entrevistas') ? b(_('Entrevistas', 'Entrevistes'), c('entrevistadores', 'Quién hará las entrevistas', 'Qui farà les entrevistes', 200, ['Cada persona entrevista en una mesa.', 'Cada persona entrevista en una taula.'], 1)) : ''}
  ${b(_('Algo más', 'Alguna cosa més'), c('notas', 'Otras necesidades', 'Altres necessitats', 800, null, 1))}
  <div class="fila" style="margin-bottom:24px"><button class="b">${_('Guardar preparativos', 'Desar els preparatius')}</button></div></form>
  ${incluye(e, 'logo') ? `<section class="blo"><header><h2>Logo</h2>${e.logo_en ? `<span class="gris peq">${_('Subido el', 'Pujat el')} ${esc(cuando(e.logo_en))}</span>` : ''}</header><div class="in c"><label class="suelta"><input type="file" id="logo" accept=".png,.svg,.pdf"><b>${e.logo_en ? _('Cambiar el logo', 'Canviar el logo') : _('Elegir archivo', 'Triar arxiu')}</b><span class="gris">${_('SVG o PDF vectorial mejor, también PNG. Hasta 4 MB', 'Millor SVG o PDF vectorial, també PNG. Fins a 4 MB')}</span></label>${e.logo_en ? `<div class="fila" style="margin-top:12px"><button type="button" class="b s p" id="verLogo">${_('Descargar el logo enviado', 'Descarregar el logo enviat')}</button></div>` : ''}</div></section>` : ''}</main>`;
}
function vHorario() {
  return `<main class="est"><div class="tit"><div><h1>${_('Horario', 'Horari')}</h1><p class="gris">${esc(fecha(d.edicion.fecha, { weekday: 'long', day: 'numeric', month: 'long' }))}</p></div></div><section class="blo">${d.turnos.length ? `<div class="tw"><table><thead><tr><th>${_('Hora', 'Hora')}</th><th>${_('Mesa', 'Taula')}</th><th>${_('Candidato', 'Candidat')}</th><th></th></tr></thead><tbody>${d.turnos.map((t) => `<tr><td class="no"><b>${t.inicio}</b></td><td>${t.mesa}</td><td>${esc(t.nombre)}</td><td class="ac">${[['hecha', _('Hecha', 'Feta')], ['ausente', _('No vino', 'No va venir')]].map(([k, x]) => `<button type="button" class="b p ${t.estado === k ? (k === 'hecha' ? 'v' : 'r') : 's'}" data-turno="${t.id}" data-est="${t.estado === k ? 'prevista' : k}" aria-pressed="${t.estado === k}">${x}</button>`).join(' ')}</td></tr>`).join('')}</tbody></table></div>` : `<p class="vacio"><b>${_('El horario aún no está publicado', "L'horari encara no està publicat")}</b>${_('La organización lo prepara a partir de su selección.', "L'organització el prepara a partir de la seva selecció.")}</p>`}</section></main>`;
}
async function cargarInforme() { try { const x = await api('GET', 'empresa/informe'); if ($('inf')) $('inf').innerHTML = informeHtml(x); } catch { if ($('inf')) $('inf').innerHTML = `<p class="vacio">${_('No se ha podido cargar el informe.', "No s'ha pogut carregar l'informe.")}</p>`; } }
function vAyuda() {
  const f = (k) => esc(fecha(d.edicion[k]));
  return `<main class="est"><div class="tit"><h1>${_('Ayuda', 'Ajuda')}</h1></div>` + ayudaHtml([[_('Participación', 'Participació'), [
    [_('¿Cómo cambio de paquete?', 'Com canvio de paquet?'), _('Escríbanos y lo actualizamos. Lo verá aquí al momento.', "Escrigui'ns i l'actualitzem. Ho veurà aquí de seguida.")],
    [_('¿Para qué sirven los preparativos?', 'Per a què serveixen els preparatius?'), _('Para facturar, hacer las acreditaciones y montar su stand. Puede guardarlos por partes y cambiarlos cuando quiera.', 'Per facturar, fer les acreditacions i muntar el seu estand. Els pot desar per parts i canviar-los quan vulgui.')],
    [_('¿Qué formato debe tener el logo?', 'Quin format ha de tenir el logo?'), _('Mejor SVG o PDF vectorial, porque se imprime a gran tamaño.', 'Millor SVG o PDF vectorial, perquè s’imprimeix a gran mida.')],
    [_('¿Cuándo recibiré el informe?', "Quan rebré l'informe?"), _(`A partir del día siguiente al congreso, hasta el ${f('borrado')}. Guárdelo en PDF si lo necesita después.`, `A partir de l'endemà del congrés, fins al ${f('borrado')}. Desi'l en PDF si el necessita després.`)]]],
  ...(d.empresa.entrevistas ? [[_('Candidatos y entrevistas', 'Candidats i entrevistes'), [
    [_('¿Por qué veo pocos candidatos?', 'Per què veig pocs candidats?'), _(`Solo aparecen los estudiantes que han elegido a su empresa y cuyo perfil hemos revisado. Pueden elegirle hasta el ${f('elegir')}. Una ficha completa ayuda.`, `Només apareixen els estudiants que han triat la seva empresa i que tenen el perfil revisat. El poden triar fins al ${f('elegir')}. Una fitxa completa ajuda.`)],
    [_('¿Qué pasa al pulsar Quiero entrevistar?', 'Què passa en prémer Vull entrevistar?'), _('El estudiante lo ve en su panel y lo tenemos en cuenta para el horario. Puede quitarlo.', 'L’estudiant ho veu al seu panell i ho tenim en compte per a l’horari. Ho pot treure.')],
    [_('¿Quién hace el horario?', "Qui fa l'horari?"), _('La organización, con las mesas de su empresa y sin que nadie coincida en dos sitios.', "L'organització, amb les taules de la seva empresa i sense que ningú coincideixi en dos llocs.")],
    [_('¿Puedo guardar los CV?', 'Puc desar els CV?'), _(`Sí, para estas entrevistas y la selección que salga de ellas, hasta el ${f('borrado')}. Cada apertura queda registrada.`, `Sí, per a aquestes entrevistes i la selecció que en surti, fins al ${f('borrado')}. Cada obertura queda registrada.`)],
    [_('Un candidato ha desaparecido', 'Un candidat ha desaparegut'), _('Ha cambiado su perfil y lo estamos revisando, o ha retirado su elección.', 'Ha canviat el seu perfil i l’estem revisant, o ha retirat la seva elecció.')]]]] : []),
  [_('Acceso', 'Accés'), [
    [_('¿Puedo compartir el acceso con un compañero?', "Puc compartir l'accés amb un company?"), _('No reenvíe el enlace. Escríbanos y enviamos el acceso al correo que prefiera.', "No reenviï l'enllaç. Escrigui'ns i enviem l'accés al correu que prefereixi.")],
    [_('He perdido el enlace', "He perdut l'enllaç"), _('Pida otro en la página de acceso con su correo de contacto.', "Demani'n un altre a la pàgina d'accés amb el seu correu de contacte.")],
    [_('¿Cuál es la dirección del panel?', 'Quina és l’adreça del panell?'), 'empresas.flyandgrow.es'],
    [_('Tengo otra duda', 'Tinc un altre dubte'), _('Escríbanos a', "Escrigui'ns a") + ' <a href="mailto:flyandgrow.sabadell@gmail.com">flyandgrow.sabadell@gmail.com</a>.']]]]) + '</main>';
}
function condiciones() {
  const f = esc(fecha(d.edicion.borrado, { day: 'numeric', month: 'long', year: 'numeric' }));
  app.innerHTML = cab() + pestanas(vistas(), vista()) + `<div class="ent"><div class="ent-f"><h1>${_('Condiciones de uso', "Condicions d'ús")}</h1>
  <p class="gris" style="margin:10px 0 18px">${esc(d.edicion.nombre)}</p><ul>
  <li>${_('Los datos se usan solo para las Entrevistas Express y los procesos de selección que salgan de ellas.', "Les dades es fan servir només per a les Entrevistes Express i els processos de selecció que en surtin.")}</li>
  <li>${_('El acceso y los CV no se comparten fuera de su empresa.', "L'accés i els CV no es comparteixen fora de la seva empresa.")}</li>
  <li>${_(`Los CV descargados se borran antes del ${f}, salvo acuerdo con la persona candidata.`, `Els CV descarregats s'esborren abans del ${f}, llevat d'acord amb la persona candidata.`)}</li>
  <li>${_('Su empresa es responsable del tratamiento de los datos que descargue, conforme al RGPD.', "La seva empresa és responsable del tractament de les dades que descarregui, d'acord amb l'RGPD.")}</li>
  <li>${_('Cada CV que abra queda registrado y la persona candidata puede verlo.', "Cada CV que obri queda registrat i la persona candidata ho pot veure.")}</li></ul>
  <form id="acepta"><div class="c"><label class="chk"><input type="checkbox" required><span>${_('Acepto las condiciones en nombre de', 'Accepto les condicions en nom de')} ${esc(d.empresa.nombre)}</span></label></div><button class="b">${_('Aceptar y entrar', 'Acceptar i entrar')}</button></form></div><div class="ent-img" style="background-image:url(/assets/fotos/ponencia-1600.webp)"></div></div>`;
  $('acepta').onsubmit = async (e) => { e.preventDefault(); try { await api('POST', 'empresa/aceptar'); cargar(); } catch { toast(_('No se ha podido guardar.', "No s'ha pogut desar."), true); } };
}
const falta = () => preparativos(d.empresa).filter((x) => !x[1]).length;
const vistas = () => [['inicio', _('Mi participación', 'La meva participació')], ['preparativos', _('Preparativos', 'Preparatius'), falta()],
  ...(d.empresa.entrevistas ? [['candidatos', _('Candidatos', 'Candidats')], ['seleccion', _('Mi selección', 'La meva selecció'), d.candidatos.filter((c) => c.marcado).length], ['horario', _('Horario', 'Horari'), d.turnos.length], ['ficha', _('Ficha de empresa', "Fitxa d'empresa")]] : []),
  ...(d.informe ? [['informe', _('Informe', 'Informe')]] : []), ['ayuda', _('Ayuda', 'Ajuda')]];
const vista = () => (vistas().some((v) => v[0] === location.hash.slice(1)) ? location.hash.slice(1) : 'inicio');
const lista = () => d.candidatos.filter((c) => (vista() !== 'seleccion' || c.marcado)
  && (!fil.t || plano(`${c.nombre} ${c.grado} ${c.presentacion} ${c.idiomas}`).includes(plano(fil.t)))
  && (!fil.curso || c.curso === fil.curso) && (!fil.area || areasDe(c).includes(fil.area)) && (!fil.busca || c.busca === fil.busca || c.busca === 'ambas'));
function pintarLista() {
  const l = lista();
  $('lista').innerHTML = l.map((c) => `<li><button type="button" data-ver="${c.id}" ${sel === c.id ? 'aria-current="true"' : ''}><b>${esc(c.nombre)}${c.marcado ? `<span class="e aprobado">${_('Elegido', 'Triat')}</span>` : ''}</b><small>${esc(c.grado)}, ${esc(nom(CURSOS, c.curso))}</small><small>${esc(nom(BUSCA, c.busca))}</small></button></li>`).join('')
    || `<li><p class="vacio">${d.candidatos.length ? (vista() === 'seleccion' && !d.candidatos.some((c) => c.marcado) ? _('Aún no ha elegido a nadie.', 'Encara no ha triat ningú.') : _('Ningún perfil con estos filtros.', 'Cap perfil amb aquests filtres.')) : _('Aquí aparecerán los estudiantes que elijan su empresa.', 'Aquí apareixeran els estudiants que triïn la seva empresa.')}</p></li>`;
}
function pintarDetalle() {
  const c = d.candidatos.find((x) => x.id === sel);
  $('md').classList.toggle('ab', !!c);
  $('det').innerHTML = c ? `<button type="button" class="b s p volver" data-volver>${_('Volver a la lista', 'Tornar a la llista')}</button>` + fichaHtml(c, `<div class="accion fila"><button type="button" class="b ${c.marcado ? 's' : 'v'}" data-marca="${c.id}" aria-pressed="${!!c.marcado}">${c.marcado ? _('Quitar de mi selección', 'Treure de la meva selecció') : _('Quiero entrevistar', 'Vull entrevistar')}</button><button type="button" class="b s" data-cv="${c.id}">${_('Abrir CV', 'Obrir el CV')}</button></div>`) + '<div class="cv" id="cajaCv"></div>'
    : `<p class="vacio">${d.candidatos.length ? _('Elija un perfil de la lista.', 'Triï un perfil de la llista.') : ''}</p>`;
}
function pintar() {
  if (!d) return;
  if (['candidatos', 'seleccion', 'horario'].includes(vista()) && !d.aceptado) return condiciones();
  const v = vista(), e = d.empresa;
  const otras = { inicio: vInicio, preparativos: vPreparativos, horario: vHorario, ayuda: vAyuda, informe: () => '<main class="est" id="inf"></main>' }[v];
  if (otras) { app.innerHTML = cab() + avisoSesion(d.recordada, 'fygNoM') + pestanas(vistas(), v) + otras(); if (v === 'informe') cargarInforme(); return; }
  app.innerHTML = cab() + avisoSesion(d.recordada, 'fygNoM') + pestanas(vistas(), v) + (v === 'ficha' ? `<main class="est"><div class="tit"><div><h1>${_('Ficha de empresa', "Fitxa d'empresa")}</h1><p class="gris">${_('Es lo que leen los estudiantes antes de elegirle.', "És el que llegeixen els estudiants abans de triar-lo.")}</p></div></div>
  <form id="fic" class="blo"><div class="in" style="display:grid;gap:20px">
  <div class="c"><label for="descripcion">${_('Presentación de la empresa', "Presentació de l'empresa")}</label><textarea id="descripcion" maxlength="600" data-prev>${esc(e.descripcion)}</textarea><small>${_('Qué hacen y dónde. Por ejemplo, «Aerolínea regional con base en El Prat y 12 aviones».', 'Què fan i on. Per exemple, «Aerolínia regional amb base al Prat i 12 avions».')}</small></div>
  <div class="c"><label for="oferta">${_('Qué puestos o prácticas ofrecen', 'Quins llocs o pràctiques ofereixen')}</label><textarea id="oferta" maxlength="600" data-prev>${esc(e.oferta)}</textarea><small>${_('Por ejemplo, «Prácticas de verano en operaciones, inglés B2 y turnos».', 'Per exemple, «Pràctiques d’estiu a operacions, anglès B2 i torns».')}</small></div>
  <div class="c"><label for="web">${_('Página web', 'Pàgina web')}</label><input type="url" id="web" maxlength="200" placeholder="https://" value="${esc(e.web)}" data-prev></div>
  <div><h3 style="margin-bottom:8px">${_('Así la ven los estudiantes', 'Així la veuen els estudiants')}</h3><div class="previa" id="previa">${fichaEmpresaHtml(e)}</div></div>
  <div><button class="b">${_('Guardar ficha', 'Desar la fitxa')}</button></div></div></form></main>`
    : `<main><div class="tit"><div><h1>${v === 'seleccion' ? _('Mi selección', 'La meva selecció') : _('Candidatos', 'Candidats')}</h1><p class="gris">${esc(v === 'seleccion' ? _('Verán en su panel que quiere entrevistarles.', 'Veuran al seu panell que els vol entrevistar.') : _(`Entrevistas el ${fecha(d.edicion.fecha)}. Los estudiantes pueden elegirle hasta el ${fecha(d.edicion.elegir)}.`, `Entrevistes el ${fecha(d.edicion.fecha)}. Els estudiants el poden triar fins al ${fecha(d.edicion.elegir)}.`))}</p></div></div>
  <div class="filtros"><input type="search" class="busq" data-f="t" placeholder="${_('Buscar', 'Cercar')}" aria-label="${_('Buscar', 'Cercar')}" value="${esc(fil.t)}">
  <select class="busq" data-f="curso" aria-label="${_('Curso', 'Curs')}">${opciones(CURSOS, fil.curso, _('Todos los cursos', 'Tots els cursos'))}</select><select class="busq" data-f="area" aria-label="${_('Área', 'Àrea')}">${opciones(AREAS, fil.area, _('Todas las áreas', 'Totes les àrees'))}</select><select class="busq" data-f="busca" aria-label="${_('Busca', 'Busca')}"><option value="">${_('Prácticas y empleo', 'Pràctiques i feina')}</option>${['practicas', 'empleo'].map((k) => `<option value="${k}" ${fil.busca === k ? 'selected' : ''}>${nom(BUSCA, k)}</option>`).join('')}</select></div>
  <div class="md" id="md"><ul class="md-l" id="lista"></ul><div class="md-d" id="det"></div></div></main>`);
  if (v !== 'ficha') { pintarLista(); pintarDetalle(); }
}
async function cargar() {
  const conEnlace = /^#[a-f0-9]{64}$/.test(location.hash);
  await entrarConEnlace(api, 'empresa/sesion');
  try { d = await api('GET', 'empresa'); } catch (err) {
    const dentro = d; d = null;
    if (err.status === 401) { return entrada(!conEnlace && !dentro ? '' : _('Ese enlace ya no sirve. Pida uno nuevo.', "Aquest enllaç ja no serveix. Demani'n un de nou.")); }
    app.innerHTML = cab() + `<main><p class="vacio"><b>${_('No se ha podido cargar', "No s'ha pogut carregar")}</b>${_('Recargue la página dentro de un momento.', "Recarregui la pàgina d'aquí a un moment.")}</p></main>`; return;
  }
  pintar();
}
app.addEventListener('input', (e) => { if ('prev' in e.target.dataset) $('previa').innerHTML = fichaEmpresaHtml({ nombre: d.empresa.nombre, descripcion: $('descripcion').value, oferta: $('oferta').value, web: $('web').value }); });
for (const t of ['input', 'change']) app.addEventListener(t, (e) => { if (e.target.dataset.f) { fil[e.target.dataset.f] = e.target.value; pintarLista(); } });
app.addEventListener('change', async (e) => {
  if (e.target.id !== 'logo' || !e.target.files[0]) return;
  const f = e.target.files[0];
  if (f.size > 4 * 1024 * 1024) return toast(_('El logo pesa más de 4 MB.', 'El logo pesa més de 4 MB.'), true);
  try { await api('PUT', 'empresa/logo', new Blob([f], { type: 'application/octet-stream' })); await cargar(); toast(_('Logo guardado', 'Logo desat')); } catch (err) { toast(err.status === 400 ? _('El logo tiene que ser PNG, SVG o PDF.', 'El logo ha de ser PNG, SVG o PDF.') : _('No se ha podido guardar.', "No s'ha pogut desar."), true); }
});
app.addEventListener('submit', async (e) => {
  if (e.target.id === 'pre') {
    e.preventDefault();
    try { await api('PUT', 'empresa/logistica', Object.fromEntries(new FormData(e.target))); await cargar(); scrollTo(0, 0); toast(_('Preparativos guardados', 'Preparatius desats')); } catch { toast(_('No se ha podido guardar.', "No s'ha pogut desar."), true); }
  }
  if (e.target.id !== 'fic') return; e.preventDefault();
  const x = {}; for (const k of ['descripcion', 'oferta', 'web']) x[k] = $(k).value.trim();
  try { await api('PUT', 'empresa', x); Object.assign(d.empresa, x); toast(_('Ficha guardada', 'Fitxa desada')); } catch (err) { toast(err.status === 400 ? _('La web tiene que empezar por https://', 'El web ha de començar per https://') : _('No se ha podido guardar.', "No s'ha pogut desar."), true); }
});
app.addEventListener('click', async (e) => {
  const b = e.target.closest('button'); if (!b) return;
  if (b.id === 'salir') { try { await api('DELETE', 'empresa/sesion'); d = null; sel = null; history.replaceState(null, '', location.pathname); entrada(); } catch { toast(_('No se ha podido cerrar la sesión.', "No s'ha pogut tancar la sessió."), true); } }
  if (b.dataset.recordar) { await responderSesion(b, api, 'empresa/sesion/recordar', 'fygNoM'); if (b.dataset.recordar === 'si') d.recordada = true; }
  if (b.dataset.turno) { try { await api('PUT', 'empresa/turno', { id: Number(b.dataset.turno), estado: b.dataset.est }); await cargar(); } catch { toast(_('No se ha podido guardar.', "No s'ha pogut desar."), true); } }
  if (b.id === 'verLogo') { try { const u = URL.createObjectURL(await api('GET', 'empresa/logo')); const a = document.createElement('a'); a.href = u; a.download = 'logo'; a.click(); } catch { toast(_('No se ha podido descargar.', "No s'ha pogut descarregar."), true); } }
  if (b.dataset.ver) { sel = Number(b.dataset.ver); pintarLista(); pintarDetalle(); if (innerWidth < 940) scrollTo(0, 0); }
  if ('volver' in b.dataset) { sel = null; pintarLista(); pintarDetalle(); }
  if (b.dataset.cv) { const c = d.candidatos.find((x) => x.id === Number(b.dataset.cv)); verCv($('cajaCv'), () => api('GET', 'empresa/cv?id=' + c.id), nombreCv(c)); }
  if (b.dataset.marca) {
    const c = d.candidatos.find((x) => x.id === Number(b.dataset.marca)); b.disabled = true;
    try { await api('PUT', 'empresa/marca', { id: c.id, marca: !c.marcado }); c.marcado = c.marcado ? 0 : 1;
      document.querySelector('.tabs').outerHTML = pestanas(vistas(), vista()); pintarLista();
      b.className = 'b ' + (c.marcado ? 's' : 'v'); b.setAttribute('aria-pressed', !!c.marcado); b.textContent = c.marcado ? _('Quitar de mi selección', 'Treure de la meva selecció') : _('Quiero entrevistar', 'Vull entrevistar');
    } catch { toast(_('Ese perfil ya no está disponible.', 'Aquest perfil ja no està disponible.'), true); }
    b.disabled = false;
  }
});
addEventListener('hashchange', () => { if (/^#[a-f0-9]{64}$/.test(location.hash)) return location.reload(); sel = null; pintar(); });
cargar();
