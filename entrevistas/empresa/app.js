elegirIdioma();
const api = crearApi('/api/entrevistas/');
const app = $('app');
let d = null, sel = null;
const fil = { t: '', curso: '', area: '', busca: '', sel: '' };
const der = () => (d ? '' : `<a href="${SITIO.estudiantes}${_('', '?l=ca')}">${_('Soy estudiante', 'Soc estudiant')}</a>`) + botonIdioma() + (d ? `<button type="button" id="salir">${_('Salir', 'Sortir')}</button>` : '');
const pie = () => `<footer>${_('¿Dudas? Escríbanos a', 'Dubtes? Escrigui’ns a')} <a href="mailto:contacto@flyandgrow.es">contacto@flyandgrow.es</a></footer>`;
const cab = () => (d?.org ? `<div class="modo"><span>Estás en el panel de <b>${esc(d.empresa.nombre)}</b> como organización. Lo que guardes queda como si lo hiciera la empresa.</span></div>` : '') + cabecera({ donde: d ? d.empresa.nombre : _('Empresas', 'Empreses'), inicio: WEB + _('/empresas/', '/ca/empresas/'), der: der() });

function entrada(aviso) {
  app.innerHTML = cab() + `<main class="ent"><div class="ent-f"><h1>${_('Panel de empresa', "Panell d'empresa")}</h1>
  ${aviso ? `<p class="aviso cambios" style="margin:18px 0 0">${esc(aviso)}</p>` : ''}
  <form id="pedir"><div><h2>${_('Ya participo', 'Ja participo')}</h2><p class="gris">${_('Le enviaremos un enlace de entrada a su correo de contacto.', "Li enviarem un enllaç d'entrada al seu correu de contacte.")}</p></div><div class="c"><label for="email">${_('Correo de contacto', 'Correu de contacte')}</label><input type="email" id="email" required maxlength="200" autocomplete="email"></div><button class="b">${_('Enviar enlace', 'Enviar enllaç')}</button></form>
  <div class="otra"><h2>${_('Aún no participo', 'Encara no participo')}</h2><p class="gris">${_('Vea los paquetes y envíe su solicitud.', 'Vegi els paquets i enviï la seva sol·licitud.')}</p><a class="b s" href="${WEB}${_('/empresas/', '/ca/empresas/')}">${_('Ver paquetes', 'Veure paquets')}</a></div>
  <p class="gris peq" style="margin-top:18px">${_('Al entrar usamos una cookie propia para mantener su sesión.', 'En entrar fem servir una galeta pròpia per mantenir la seva sessió.')} <a href="${politica()}">${_('Cookies', 'Galetes')}</a></p></div><div class="ent-img" style="background-image:url(/assets/fotos/equipo-1600.webp)"></div></main>`;
  $('pedir').onsubmit = async (e) => {
    e.preventDefault(); const b = e.target.querySelector('button'); b.disabled = true;
    try { await api('POST', 'empresa/enlace', { email: $('email').value.trim() });
      e.target.outerHTML = `<div class="aviso aprobado" role="status" style="margin-top:26px"><b>${_('Revise su correo', 'Revisi el seu correu')}</b><p>${_('Si la dirección está registrada, recibirá el enlace en un par de minutos.', "Si l'adreça està registrada, rebrà l'enllaç en un parell de minuts.")}</p></div><p style="margin-top:16px"><button type="button" class="b s p" id="otroCorreo">${_('Usar otro correo', 'Fer servir un altre correu')}</button></p>`;
    } catch { b.disabled = false; toast(_('No se ha podido enviar. Pruebe más tarde.', "No s'ha pogut enviar. Provi-ho més tard."), true); }
  };
}
// lo que toca ahora: un solo paso, con su boton
function pasos() {
  const e = d.empresa, n = falta(), tot = preparativos(e).length, sel = d.candidatos.filter((c) => c.marcado).length;
  return [
    { t: _('Reserva confirmada', 'Reserva confirmada'), x: e.paquete, ok: true },
    { t: _('Preparativos', 'Preparatius'), x: n ? _(`${tot - n} de ${tot} hechos`, `${tot - n} de ${tot} fets`) : _('Completos', 'Complets'), ok: !n, v: 'preparativos', b: _('Completar preparativos', 'Completar els preparatius'), g: _('Complete los preparativos', 'Completi els preparatius'), q: _(`Nos ${n === 1 ? 'falta 1 dato' : `faltan ${n} datos`} para acreditar a su equipo y montar su espacio. Puede hacerlo por partes.`, `Ens ${n === 1 ? 'falta 1 dada' : `falten ${n} dades`} per acreditar el seu equip i muntar el seu espai. Ho pot fer per parts.`) },
    ...(e.entrevistas ? [
      { t: _('Elegir candidatos', 'Triar candidats'), x: sel ? _(`${sel} elegidos`, `${sel} triats`) : d.aceptado ? _(`${d.candidatos.length} disponibles`, `${d.candidatos.length} disponibles`) : _('Antes hay que aceptar las condiciones', 'Abans cal acceptar les condicions'), ok: sel > 0, v: 'candidatos', espera: d.aceptado && !d.candidatos.length, b: _('Ver candidatos', 'Veure candidats'), g: d.aceptado && !d.candidatos.length ? _('Aún no hay candidatos', 'Encara no hi ha candidats') : _('Elija a quién entrevistar', 'Triï a qui entrevistar'), q: d.aceptado && !d.candidatos.length ? esc(_(`Los estudiantes le eligen hasta el ${fecha(d.edicion.elegir)}. No tiene que hacer nada; vuelva a entrar esos días.`, `Els estudiants el trien fins al ${fecha(d.edicion.elegir)}. No ha de fer res; torni a entrar aquells dies.`)) : _('Abra los perfiles, lea el CV y marque con quién quiere hablar. Con eso preparamos su horario.', 'Obri els perfils, llegeixi el CV i marqui amb qui vol parlar. Amb això preparem el seu horari.') },
      { t: _('Horario', 'Horari'), x: d.turnos.length ? _(`${d.turnos.length} entrevistas`, `${d.turnos.length} entrevistes`) : _('Lo preparamos nosotros', 'El preparem nosaltres'), ok: d.turnos.length > 0, v: 'horario', espera: true, g: _('Estamos preparando su horario', 'Estem preparant el seu horari'), q: _('Le asignamos hora a cada entrevista que ha pedido. Aparecerá en Horario.', 'Assignem hora a cada entrevista que ha demanat. Apareixerà a Horari.') }] : []),
    { t: _('El congreso', 'El congrés'), x: fecha(d.edicion.fecha), ok: d.informe, v: d.informe ? 'informe' : '', espera: !d.informe, b: _('Ver informe', 'Veure informe'), g: _('Todo listo', 'Tot a punt'), q: esc(_(`Nos vemos el ${fecha(d.edicion.fecha, { weekday: 'long', day: 'numeric', month: 'long' })} a las 15:00.`, `Ens veiem el ${fecha(d.edicion.fecha, { weekday: 'long', day: 'numeric', month: 'long' })} a les 15:00.`)) },
  ];
}
function vInicio() {
  const e = d.empresa, p = PAQUETES[e.paquete], sv = Object.keys(SERVICIOS).filter((k) => incluye(e, k)), ps = pasos(), ya = ps.findIndex((x) => !x.ok), s = ps[ya];
  return `<main class="est"><div class="tit"><div><h1>${esc(e.nombre)}</h1><p class="gris">${esc(d.edicion.nombre)}</p></div></div>
  ${hecho ? `<p class="aviso aprobado" role="status">${hecho}</p>` : ''}${s ? `<div class="sig"><div><small>${_('Ahora', 'Ara')}</small><b>${s.g}</b><p>${s.q}</p></div>${s.b && !s.espera ? `<a class="b" href="#${s.v}">${s.b}</a>` : ''}</div>` : `<div class="sig"><div><b>${_('Gracias por participar', 'Gràcies per participar')}</b><p>${_('Su informe está disponible.', 'El seu informe està disponible.')}</p></div><a class="b" href="#informe">${_('Ver informe', 'Veure informe')}</a></div>`}
  ${listaPasos(ps.map((x) => ({ ...x, l: x.b && x.v ? (x.ok ? _('Ver o cambiar', 'Veure o canviar') : _('Abrir', 'Obrir')) : '' })), ya)}
  <section class="blo"><header><h2>${_('Su paquete', 'El seu paquet')}</h2>${p ? `<b>${esc(e.paquete)}, ${p[0]} € ${_('IVA incluido', 'IVA inclòs')}</b>` : ''}</header><div class="in">${sv.length ? `<ul class="incl">${sv.map((k) => `<li><b>${_(SERVICIOS[k][0], SERVICIOS[k][1])}</b><span class="gris">${_(SERVICIOS[k][2], SERVICIOS[k][3])}</span></li>`).join('')}</ul>` : _('Aún no tiene un paquete asignado. Escríbanos y lo resolvemos.', 'Encara no té cap paquet assignat. Escrigui’ns i ho resolem.')}<details class="cambio" style="margin-top:14px"><summary>${_('Pedir otro paquete', 'Demanar un altre paquet')}</summary><form id="fPaq" class="in" style="padding:12px 0 0"><fieldset class="paqs"><legend>${_('Elija el paquete que quieren. En cada uno, lo que incluye y lo que cambia respecto al suyo.', "Triï el paquet que volen. A cada un, el que inclou i el que canvia respecte al seu.")}</legend>${tarjetasPaquete(e)}</fieldset><div class="c"><label for="paqNota">${_('Algo más (opcional)', 'Alguna cosa més (opcional)')}</label><textarea id="paqNota" name="nota" maxlength="500"></textarea></div><button class="b">${_('Enviar petición', 'Enviar la petició')}</button><small style="display:block;margin-top:8px">${_('Nos llega al momento. Lo confirmamos por correo y el cambio se verá aquí.', 'Ens arriba al moment. Ho confirmem per correu i el canvi es veurà aquí.')}</small></form></details>
<p class="gris" style="margin-top:14px">${_('El pago lo gestiona la UAB.', 'El pagament el gestiona la UAB.')} <a href="${WEB}${_('/condiciones-empresas/', '/ca/condicions-empreses/')}" target="_blank">${_('Condiciones de participación', 'Condicions de participació')}</a></p></div></section>
  <section class="blo"><header><h2>${_('El día del congreso', 'El dia del congrés')}</h2></header><div class="in"><dl class="dat" style="margin:0"><dt>${_('Fecha', 'Data')}</dt><dd>${esc(fecha(d.edicion.fecha, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }))}</dd><dt>${_('Horario', 'Horari')}</dt><dd>${_('De 15:00 a 20:30', 'De 15:00 a 20:30')}</dd><dt>${_('Lugar', 'Lloc')}</dt><dd><a href="https://maps.app.goo.gl/AoXZpFzdLGN8G7he6" target="_blank" rel="noopener">Escola d'Enginyeria UAB, Carrer dels Emprius 2, Sabadell</a></dd></dl></div></section></main>`;
}
// cada bloque se guarda por separado y, al guardar, se abre el siguiente que falte
let abierto = null;
let hecho = '';
function alInicio(t) { hecho = t; sucio = false; if (location.hash !== '#inicio') { history.pushState(null, '', '#inicio'); hashPrev = '#inicio'; } pintar(); scrollTo(0, 0); }
function vPreparativos() {
  const e = d.empresa, l = e.logistica, hecho = Object.fromEntries(preparativos(e).map(([k, h]) => [k, h]));
  const c = (k, es, ca, n, ayuda, area) => `<div class="c ${area ? 'ancho' : ''}"><label for="l-${k}">${_(es, ca)}</label>${area ? `<textarea id="l-${k}" name="${k}" maxlength="${n}">${esc(l[k])}</textarea>` : `<input id="l-${k}" name="${k}" maxlength="${n}" value="${esc(l[k])}">`}${ayuda ? `<small>${_(...ayuda)}</small>` : ''}</div>`;
  const filas = (t) => String(t || '').split('\n').map((x) => x.trim()).filter(Boolean), gente = [...new Set(filas(l.asistentes))], ent = filas(l.entrevistadores);
  const bl = [
    ['asistentes', _('Quién vendrá', 'Qui vindrà'), c('asistentes', 'Nombre y apellidos de cada persona', 'Nom i cognoms de cada persona', 800, ['Uno por línea. Los imprimimos en las acreditaciones.', 'Un per línia. Els imprimim a les acreditacions.'], 1) + c('telefono', 'Teléfono de alguien que vaya a estar', "Telèfon d'algú que hi serà", 40, ['Solo lo usaremos ese día.', 'Només el farem servir aquell dia.'])],
    ['stand', _('Su stand', 'El seu estand'), `<div class="c"><label for="l-corriente">${_('¿Necesita enchufe?', 'Necessita endoll?')}</label><select id="l-corriente" name="corriente"><option value="">${_('Elija', 'Triï')}</option><option value="si" ${l.corriente === 'si' ? 'selected' : ''}>Sí</option><option value="no" ${l.corriente === 'no' ? 'selected' : ''}>No</option></select></div>` + c('stand', 'Qué van a traer (opcional)', 'Què portaran (opcional)', 600, ['Por ejemplo, dos roll-ups y una pantalla de 43 pulgadas.', 'Per exemple, dos roll-ups i una pantalla de 43 polzades.'], 1)],
    ...(incluye(e, 'logo') ? [['logo', _('Su logo', 'El seu logo')]] : []),
    ...(incluye(e, 'ponencia') ? [['ponencia', _('Su ponencia', 'La seva ponència'), c('ponencia', 'Título', 'Títol', 160, ['Puede cambiarlo más adelante.', 'Ho pot canviar més endavant.']) + c('ponente', 'Quién la da y su cargo', 'Qui la fa i el seu càrrec', 200) + c('resumen', 'De qué tratará (opcional)', 'De què tractarà (opcional)', 800, null, 1)]] : []),
    ...(incluye(e, 'entrevistas') ? [['entrevistadores', _('Quién entrevista', 'Qui entrevista'), gente.length ? `<div class="c ancho"><p style="margin-bottom:12px">${_(`Puede traer a varias personas: cada una tiene su mesa y entrevistan a la vez. Con una caben ${e.huecos} entrevistas; con dos, ${e.huecos * 2}. Son de ${e.franja[2]} minutos, de ${e.franja[0]} a ${e.franja[1]}${e.aula ? `, en ${esc(e.aula)}` : ''}.`, `Pot portar diverses persones: cadascuna té la seva taula i entrevisten alhora. Amb una hi caben ${e.huecos} entrevistes; amb dues, ${e.huecos * 2}. Són de ${e.franja[2]} minuts, de ${e.franja[0]} a ${e.franja[1]}${e.aula ? `, a ${esc(e.aula)}` : ''}.`)}</p><fieldset data-gente="${esc(gente.join('|'))}"><legend>${_('Marque quién hará las entrevistas', 'Marqui qui farà les entrevistes')}</legend><input type="hidden" name="entrevistadores" value="">${gente.map((g) => `<label class="chk" style="padding:6px 0"><input type="checkbox" name="entrevistadores" value="${esc(g)}" ${ent.includes(g) ? 'checked' : ''}><span>${esc(g)}</span></label>`).join('')}</fieldset><small>${_('Si falta alguien, añádalo en Quién vendrá.', 'Si falta algú, afegeixi-ho a Qui vindrà.')}</small></div>` : `<div class="c ancho"><p>${_('Antes escriba quién vendrá, en el apartado 1. Aquí podrá marcar quién entrevista.', "Abans escrigui qui vindrà, a l'apartat 1. Aquí podrà marcar qui entrevista.")}</p></div>`], ...(e.entrevistas ? [['ficha', _('Lo que leerán los estudiantes', 'El que llegiran els estudiants')]] : [])] : []),
    ['notas', _('Algo más (opcional)', 'Alguna cosa més (opcional)'), c('notas', 'Accesos, aparcamiento o lo que necesite', 'Accessos, aparcament o el que necessiti', 800, null, 1)],
  ];
  const ab = abierto || (bl.find(([k]) => hecho[k] === false) || [])[0];
  const est = (k) => (k in hecho ? `<span class="e ${hecho[k] ? 'aprobado' : 'pendiente'}">${hecho[k] ? _('Hecho', 'Fet') : _('Falta', 'Falta')}</span>` : '');
  const guardar = `<div class="fila" style="margin-top:18px"><button class="b">${_('Siguiente', 'Següent')}</button><span class="gris peq auto" role="status"></span></div>`;
  const dentro = { logo: `<div class="c"><label class="suelta"><input type="file" id="logo" accept=".png,.svg,.pdf"><b>${e.logo_en ? _('Cambiar el logo', 'Canviar el logo') : _('Elegir archivo', 'Triar arxiu')}</b><span class="gris">${_('SVG, PDF o PNG, hasta 4 MB', 'SVG, PDF o PNG, fins a 4 MB')}</span></label><small>${_('Se imprime en grande en el photocall. Si lo tiene en SVG o PDF, mejor.', 'S’imprimeix en gran al photocall. Si el té en SVG o PDF, millor.')}</small>${e.logo_en ? `<div class="fila" style="margin-top:12px"><button type="button" class="b s p" id="verLogo">${_('Ver el que envió', 'Veure el que va enviar')}</button></div>` : ''}</div>`,
    ficha: `<form id="fic"><div style="display:grid;gap:18px"><div class="c"><label for="descripcion">${_('Quiénes son', 'Qui són')}</label><textarea id="descripcion" maxlength="600" data-prev>${esc(e.descripcion)}</textarea><small>${_('Por ejemplo, «Aerolínea regional con base en El Prat y 12 aviones».', 'Per exemple, «Aerolínia regional amb base al Prat i 12 avions».')}</small></div><div class="c"><label for="oferta">${_('Qué ofrecen', 'Què ofereixen')}</label><textarea id="oferta" maxlength="600" data-prev>${esc(e.oferta)}</textarea><small>${_('Por ejemplo, «Prácticas de verano en operaciones, inglés B2».', 'Per exemple, «Pràctiques d’estiu a operacions, anglès B2».')}</small></div><div class="c"><label for="web">${_('Página web (opcional)', 'Pàgina web (opcional)')}</label><input type="url" id="web" maxlength="200" placeholder="https://" value="${esc(e.web)}" data-prev></div><div><h3 style="margin-bottom:8px">${_('Así lo verán', 'Així ho veuran')}</h3><div class="previa" id="previa">${fichaEmpresaHtml(e)}</div></div></div>${guardar}</form>` };
  const n = falta(), tot = preparativos(e).length;
  return `<main class="est">${atras()}<div class="tit"><div><h1>${_('Preparativos', 'Preparatius')}</h1><p class="gris">${n ? _(`${tot - n} de ${tot} hechos. Se guarda solo; puede dejarlo y seguir otro día.`, `${tot - n} de ${tot} fets. Es desa sol; ho pot deixar i seguir un altre dia.`) : _('Todo hecho. Puede cambiarlo cuando quiera.', 'Tot fet. Ho pot canviar quan vulgui.')}</p></div></div>
  ${bl.map(([k, t, h], i) => `<details class="blo paso" ${k === ab ? 'open' : ''} data-paso="${k}"><summary><span>${i + 1}. ${t}</span>${est(k)}</summary><div class="in">${dentro[k] || `<form class="pre"><div class="g2">${h}</div>${guardar}</form>`}</div></details>`).join('')}</main>`;
}
function vHorario() {
  return `<main class="est">${atras()}<div class="tit"><div><h1>${_('Horario', 'Horari')}</h1><p class="gris">${esc(fecha(d.edicion.fecha, { weekday: 'long', day: 'numeric', month: 'long' }))}</p></div></div><section class="blo">${d.turnos.length ? `<div class="tw"><table><thead><tr><th>${_('Hora', 'Hora')}</th><th>${_('Candidato', 'Candidat')}</th><th><span class="vh">${_('Resultado', 'Resultat')}</span></th></tr></thead><tbody>${d.turnos.map((t) => `<tr><td class="no"><b>${t.inicio}</b><br><span class="gris peq">${d.empresa.aula ? `${esc(d.empresa.aula)}, ` : ''}${_('mesa', 'taula')} ${t.mesa}</span></td><td>${esc(t.nombre)}</td><td class="ac"><div class="botones">${[['hecha', _('Hecha', 'Feta')], ['ausente', _('No vino', 'No va venir')]].map(([k, x]) => `<button type="button" class="b p ${t.estado === k ? (k === 'hecha' ? 'v' : 'r') : 's'}" data-turno="${t.id}" data-est="${t.estado === k ? 'prevista' : k}" aria-pressed="${t.estado === k}">${x}</button>`).join('')}</div></td></tr>`).join('')}</tbody></table></div><p class="gris peq nota" style="padding:0 20px 16px">${_('El día del congreso, marque Hecha o No vino. Sirve para su informe.', 'El dia del congrés, marqui Feta o No va venir. Serveix per al seu informe.')}</p>` : `<p class="vacio"><b>${_('El horario aún no está publicado', "L'horari encara no està publicat")}</b>${_('La organización lo prepara a partir de su selección.', "L'organització el prepara a partir de la seva selecció.")}</p>`}</section></main>`;
}
async function cargarInforme() { try { const x = await api('GET', 'empresa/informe'); if ($('inf')) $('inf').innerHTML = informeHtml(x); } catch { if ($('inf')) $('inf').innerHTML = `<p class="vacio">${_('No se ha podido cargar el informe.', "No s'ha pogut carregar l'informe.")}</p>`; } }
function vAyuda() {
  const f = (k) => esc(fecha(d.edicion[k]));
  return `<main class="est">${atras()}<div class="tit"><h1>${_('Ayuda', 'Ajuda')}</h1></div>` + ayudaHtml([[_('Participación', 'Participació'), [
    [_('¿Cómo cambio de paquete?', 'Com canvio de paquet?'), _('En Inicio, Su paquete, pulse «Pedir otro paquete». Nos llega al momento; se lo confirmamos por correo y lo verá aquí.', "A Inici, El seu paquet, premi «Demanar un altre paquet». Ens arriba al moment; l'hi confirmem per correu i ho veurà aquí.")],
    [_('¿Cómo se paga?', 'Com es paga?'), _('El pago y la factura los gestiona la UAB, no este panel.', 'El pagament i la factura els gestiona la UAB, no aquest panell.')],
    [_('¿Para qué sirven los preparativos?', 'Per a què serveixen els preparatius?'), _('Para hacer las acreditaciones y montar su stand. Se guardan solos y puede cambiarlos cuando quiera.', 'Per fer les acreditacions i muntar el seu estand. Es desen sols i els pot canviar quan vulgui.')],
    [_('¿Qué formato debe tener el logo?', 'Quin format ha de tenir el logo?'), _('Mejor SVG o PDF vectorial, porque se imprime a gran tamaño.', 'Millor SVG o PDF vectorial, perquè s’imprimeix a gran mida.')],
    [_('¿Cuándo recibiré el informe?', "Quan rebré l'informe?"), _(`A partir del día siguiente al congreso, hasta el ${f('borrado')}. Guárdelo en PDF si lo necesita después.`, `A partir de l'endemà del congrés, fins al ${f('borrado')}. Desi'l en PDF si el necessita després.`)]]],
  ...(d.empresa.entrevistas ? [[_('Candidatos y entrevistas', 'Candidats i entrevistes'), [
    [_('¿Por qué veo pocos candidatos?', 'Per què veig pocs candidats?'), _(`Solo aparecen los estudiantes que han elegido a su empresa y cuyo perfil hemos revisado. Pueden elegirle hasta el ${f('elegir')}. Rellenar lo que leerán los estudiantes ayuda.`, `Només apareixen els estudiants que han triat la seva empresa i que tenen el perfil revisat. El poden triar fins al ${f('elegir')}. Omplir el que llegiran els estudiants ajuda.`)],
    [_('¿Qué pasa al pulsar Quiero entrevistar?', 'Què passa en prémer Vull entrevistar?'), _('El estudiante lo ve en su panel y lo tenemos en cuenta para el horario. Puede quitarlo.', 'L’estudiant ho veu al seu panell i ho tenim en compte per a l’horari. Ho pot treure.')],
    [_('¿Quién hace el horario?', "Qui fa l'horari?"), _('La organización, con las mesas de su empresa y sin que nadie coincida en dos sitios.', "L'organització, amb les taules de la seva empresa i sense que ningú coincideixi en dos llocs.")],
    [_('¿Puedo llevarme los candidatos a Excel?', 'Em puc endur els candidats a Excel?'), _('Sí, con Descargar Excel en Candidatos. Lleva los perfiles y, en otra hoja, su selección con la hora y columnas para valorar y anotar. Los CV se descargan aparte.', 'Sí, amb Descarregar Excel a Candidats. Porta els perfils i, en un altre full, la seva selecció amb l’hora i columnes per valorar i anotar. Els CV es descarreguen a part.')],
    [_('¿Cuántas personas podemos llevar a entrevistar?', 'Quantes persones podem portar a entrevistar?'), _(`Las que quiera. Cada una tiene su mesa y en ${d.empresa.franja[2]} minutos por entrevista caben ${d.empresa.huecos} por mesa.`, `Les que vulgui. Cadascuna té la seva taula i a ${d.empresa.franja[2]} minuts per entrevista n'hi caben ${d.empresa.huecos} per taula.`)],
    [_('¿Puedo guardar los CV?', 'Puc desar els CV?'), _(`Sí, para estas entrevistas y la selección que salga de ellas, hasta el ${f('borrado')}. Cada apertura queda registrada.`, `Sí, per a aquestes entrevistes i la selecció que en surti, fins al ${f('borrado')}. Cada obertura queda registrada.`)],
    [_('Un candidato ha desaparecido', 'Un candidat ha desaparegut'), _('Ha cambiado su perfil y lo estamos revisando, o ha retirado su elección.', 'Ha canviat el seu perfil i l’estem revisant, o ha retirat la seva elecció.')]]]] : []),
  [_('Acceso', 'Accés'), [
    [_('¿Puedo compartir el acceso con un compañero?', "Puc compartir l'accés amb un company?"), _('No reenvíe el enlace. Escríbanos y enviamos el acceso al correo que prefiera.', "No reenviï l'enllaç. Escrigui'ns i enviem l'accés al correu que prefereixi.")],
    [_('He perdido el enlace', "He perdut l'enllaç"), _('Pida otro en la página de acceso con su correo de contacto.', "Demani'n un altre a la pàgina d'accés amb el seu correu de contacte.")],
    [_('¿Cuál es la dirección del panel?', 'Quina és l’adreça del panell?'), enlaceDe('empresas.flyandgrow.es')],
    [_('Tengo otra duda', 'Tinc un altre dubte'), _('Escríbanos a', "Escrigui'ns a") + ' <a href="mailto:contacto@flyandgrow.es">contacto@flyandgrow.es</a>.']]]]) + '</main>';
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
  <form id="acepta"><div class="c"><label class="chk"><input type="checkbox" required><span>${_('Acepto las condiciones en nombre de', 'Accepto les condicions en nom de')} ${esc(d.empresa.nombre)}</span></label></div><button class="b">${_('Aceptar y entrar', 'Acceptar i entrar')}</button><p class="gris peq" style="margin-top:14px"><a href="${WEB}${_('/condiciones-empresas/', '/ca/condicions-empreses/')}" target="_blank">${_('Condiciones completas', 'Condicions completes')}</a></p></form></div><div class="ent-img" style="background-image:url(/assets/fotos/equipo-1600.webp)"></div></div>`;
  $('acepta').onsubmit = async (e) => { e.preventDefault(); try { await api('POST', 'empresa/aceptar'); cargar(); } catch { toast(_('No se ha podido guardar.', "No s'ha pogut desar."), true); } };
}
const falta = () => preparativos(d.empresa).filter((x) => !x[1]).length;
const vistas = () => [['inicio', _('Inicio', 'Inici')], ['preparativos', _('Preparativos', 'Preparatius'), falta()],
  ...(d.empresa.entrevistas ? [['candidatos', _('Candidatos', 'Candidats')], ['horario', _('Horario', 'Horari')]] : []),
  ...(d.informe ? [['informe', _('Informe', 'Informe')]] : []), ['ayuda', _('Ayuda', 'Ajuda')]];
const vista = () => (vistas().some((v) => v[0] === location.hash.slice(1)) ? location.hash.slice(1) : 'inicio');
const lista = () => d.candidatos.filter((c) => (!fil.sel || c.marcado)
  && (!fil.t || plano(`${c.nombre} ${c.grado} ${c.presentacion} ${c.idiomas}`).includes(plano(fil.t)))
  && (!fil.curso || c.curso === fil.curso) && (!fil.area || areasDe(c).includes(fil.area)) && (!fil.busca || c.busca === fil.busca || c.busca === 'ambas'));
function pintarLista() {
  const l = lista(), m = d.candidatos.filter((c) => c.marcado).length;
  $('cuantos').textContent = m ? (m === 1 ? _('1 candidato elegido', '1 candidat triat') : _(`${m} candidatos elegidos`, `${m} candidats triats`)) : _('Ninguno elegido', 'Cap triat');
  $('lista').innerHTML = l.map((c) => `<li><button type="button" data-ver="${c.id}" ${sel === c.id ? 'aria-current="true"' : ''}><b>${esc(c.nombre)}${c.marcado ? `<span class="e aprobado">${_('Elegido', 'Triat')}</span>` : ''}</b><small>${esc(c.grado)}, ${esc(nom(CURSOS, c.curso))}</small><small>${esc(nom(BUSCA, c.busca))}</small></button></li>`).join('')
    || `<li><p class="vacio">${d.candidatos.length ? (fil.sel && !d.candidatos.some((c) => c.marcado) ? _('Aún no ha elegido a nadie.', 'Encara no ha triat ningú.') : _('Ningún perfil con estos filtros.', 'Cap perfil amb aquests filtres.')) : _('Aquí aparecerán los estudiantes que elijan su empresa.', 'Aquí apareixeran els estudiants que triïn la seva empresa.')}</p></li>`;
}
function pintarDetalle() {
  const c = d.candidatos.find((x) => x.id === sel);
  $('md').classList.toggle('ab', !!c);
  $('det').innerHTML = c ? `<button type="button" class="b s p volver" data-volver>${_('Volver a la lista', 'Tornar a la llista')}</button>` + fichaHtml(c, `<div class="accion fila"><button type="button" class="b ${c.marcado ? 's' : 'v'}" data-marca="${c.id}" aria-pressed="${!!c.marcado}">${c.marcado ? _('Quitar de mi selección', 'Treure de la meva selecció') : _('Quiero entrevistar', 'Vull entrevistar')}</button><button type="button" class="b s" data-cv="${c.id}">${_('Abrir CV', 'Obrir el CV')}</button></div><p class="gris peq nota">${_('Quiero entrevistar se lo muestra al estudiante y cuenta para el horario. Al abrir el CV queda registrado y el estudiante lo ve.', 'Vull entrevistar es mostra a l’estudiant i compta per a l’horari. En obrir el CV queda registrat i l’estudiant ho veu.')}</p>`) + '<div class="cv" id="cajaCv"></div>'
    : `<p class="vacio">${d.candidatos.length ? _('Elija un perfil de la lista.', 'Triï un perfil de la llista.') : ''}</p>`;
}
function pintar() {
  if (!d) return;
  if (vista() !== 'inicio') hecho = '';
  if (['candidatos', 'horario'].includes(vista()) && !d.aceptado) return condiciones();
  const v = vista();
  const otras = { inicio: vInicio, preparativos: vPreparativos, horario: vHorario, ayuda: vAyuda, informe: () => '<main class="est" id="inf"></main>' }[v];
  if (otras) { app.innerHTML = cab() + avisoSesion(d.recordada, 'fygNoM') + pestanas(vistas(), v) + otras() + pie(); if (v === 'informe') cargarInforme(); return; }
  app.innerHTML = cab() + avisoSesion(d.recordada, 'fygNoM') + pestanas(vistas(), v) + (`<main>${atras()}<div class="tit"><div><h1>${_('Candidatos', 'Candidats')}</h1><p class="gris">${esc(d.candidatos.length ? _('Estos estudiantes quieren hablar con ustedes. Abra cada perfil y pulse Quiero entrevistar en los que le interesen.', 'Aquests estudiants volen parlar amb vostès. Obri cada perfil i premi Vull entrevistar en els que li interessin.') : _(`Los estudiantes pueden elegirle hasta el ${fecha(d.edicion.elegir)}.`, `Els estudiants el poden triar fins al ${fecha(d.edicion.elegir)}.`))}</p></div>${d.candidatos.length ? `<a class="b s" href="/api/entrevistas/empresa/excel">${_('Descargar Excel', 'Descarregar Excel')}</a>` : ''}</div>
  <div class="filtros"><select class="busq" data-f="sel" aria-label="${_('Lista', 'Llista')}"><option value="">${_('Todos', 'Tots')} (${d.candidatos.length})</option><option value="1" ${fil.sel ? 'selected' : ''}>${_('Mi selección', 'La meva selecció')}</option></select><input type="search" class="busq" data-f="t" placeholder="${_('Buscar', 'Cercar')}" aria-label="${_('Buscar', 'Cercar')}" value="${esc(fil.t)}">
  <select class="busq" data-f="curso" aria-label="${_('Curso', 'Curs')}">${opciones(CURSOS, fil.curso, _('Todos los cursos', 'Tots els cursos'))}</select><select class="busq" data-f="area" aria-label="${_('Área', 'Àrea')}">${opciones(AREAS, fil.area, _('Todas las áreas', 'Totes les àrees'))}</select><select class="busq" data-f="busca" aria-label="${_('Busca', 'Busca')}"><option value="">${_('Prácticas y empleo', 'Pràctiques i feina')}</option>${['practicas', 'empleo'].map((k) => `<option value="${k}" ${fil.busca === k ? 'selected' : ''}>${nom(BUSCA, k)}</option>`).join('')}</select></div>
  <div class="md" id="md"><ul class="md-l" id="lista"></ul><div class="md-d" id="det"></div></div><div class="barra" style="margin-top:14px"><b id="cuantos"></b><div class="fila"><button type="button" class="b" id="listo">${_('Listo', 'Fet')}</button></div></div></main>`) + pie();
  pintarLista(); pintarDetalle();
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
// tras guardar: se abre el siguiente bloque que falte y se dice cuanto queda
// faltaban > 0 y ya no falta nada: vuelve al inicio con la confirmacion
async function siguiente(faltaban = falta()) {
  abierto = null;
  sucio = false;
  await cargar();
  if (!falta() && faltaban) return alInicio(_('Preparativos completos. Puede cambiarlos cuando quiera.', 'Preparatius complets. Els pot canviar quan vulgui.'));
  const n = falta(), x = document.querySelector('details.paso[open]');
  toast(n ? (n === 1 ? _('Guardado. Falta 1.', 'Desat. Falta 1.') : _(`Guardado. Faltan ${n}.`, `Desat. Falten ${n}.`)) : _('Guardado. Está todo.', 'Desat. Ja està tot.'));
  if (x) x.scrollIntoView({ block: 'start', behavior: 'smooth' });
}
app.addEventListener('toggle', (e) => {
  if (!e.target.matches('details.paso') || !e.target.open) return;
  abierto = e.target.dataset.paso;
  // la lista de quien entrevista sale de quien vendra: si ha cambiado, se rehace
  const g = e.target.querySelector('[data-gente]'), l = [...new Set(String(d.empresa.logistica.asistentes || '').split('\n').map((x) => x.trim()).filter(Boolean))].join('|');
  if (abierto === 'entrevistadores' && (g ? g.dataset.gente : '') !== l) { guardarPendientes().then(pintar); return; }
  document.querySelectorAll('details.paso[open]').forEach((x) => { if (x !== e.target) x.open = false; });
}, true);
app.addEventListener('change', async (e) => {
  if (e.target.id !== 'logo' || !e.target.files[0]) return;
  const f = e.target.files[0];
  if (f.size > 4 * 1024 * 1024) return toast(_('El logo pesa más de 4 MB.', 'El logo pesa més de 4 MB.'), true);
  try { await api('PUT', 'empresa/logo', new Blob([f], { type: 'application/octet-stream' })); await siguiente(); } catch (err) { toast(err.status === 400 ? _('El logo tiene que ser PNG, SVG o PDF.', 'El logo ha de ser PNG, SVG o PDF.') : _('No se ha podido guardar.', "No s'ha pogut desar."), true); }
});
// todo se guarda solo. Siguiente guarda lo que falte y abre el siguiente apartado
const relojes = new Map();
const datosDe = (f) => { const fd = new FormData(f), r = {}; for (const k of new Set(fd.keys())) r[k] = fd.getAll(k).filter(Boolean).join('\n'); return r; };
async function guardarForm(f) {
  clearTimeout(relojes.get(f)); relojes.delete(f);
  const s = f.querySelector('.auto');
  try {
    if (f.id === 'fic') {
      const x = {}; for (const k of ['descripcion', 'oferta', 'web']) x[k] = $(k).value.trim();
      if (x.web && !/^https?:\/\//i.test(x.web)) x.web = 'https://' + x.web;
      await api('PUT', 'empresa', x); Object.assign(d.empresa, x);
    } else { const x = datosDe(f); await api('PUT', 'empresa/logistica', x); Object.assign(d.empresa.logistica, x); }
    if (s) s.textContent = _('Guardado', 'Desat');
    sucio = relojes.size > 0; refrescar();
    return true;
  } catch (err) { if (s) s.textContent = err.status === 400 ? _('Revise este apartado: hay algo demasiado largo o la web no es válida', 'Revisi aquest apartat: hi ha alguna cosa massa llarga o el web no és vàlid') : _('Sin guardar', 'Sense desar'); return false; }
}
async function guardarPendientes() { let bien = true; for (const f of [...relojes.keys()]) bien = await guardarForm(f) && bien; return bien; }
// marcas Hecho/Falta y numero de la pestana, sin repintar lo que se esta escribiendo
function refrescar() {
  for (const [k, h] of preparativos(d.empresa)) { const e = document.querySelector(`details[data-paso=${k}] summary .e`); if (e) { e.className = `e ${h ? 'aprobado' : 'pendiente'}`; e.textContent = h ? _('Hecho', 'Fet') : _('Falta', 'Falta'); } }
  const t = document.querySelector('.tabs'); if (t) t.outerHTML = pestanas(vistas(), vista());
}
for (const t of ['input', 'change']) document.addEventListener(t, (e) => {
  const f = e.target.closest?.('form.pre,#fic'); if (!f) return;
  sucio = true; const s = f.querySelector('.auto'); if (s) s.textContent = _('Guardando', 'Desant');
  clearTimeout(relojes.get(f)); relojes.set(f, setTimeout(() => guardarForm(f), 900));
});
// tarjetas de paquetes para pedir otro: lo que incluye cada uno y, marcado, lo que gana o pierde respecto al suyo
function tarjetasPaquete(e) {
  const mio = PAQUETES[e.paquete]?.[1] || [], tengo = !!PAQUETES[e.paquete];
  return Object.entries(PAQUETES).filter(([k]) => k !== e.paquete).map(([k, [eur, sv]]) => {
    const resta = tengo ? eur - PAQUETES[e.paquete][0] : null;
    const li = (x) => { const si = sv.includes(x), cambia = tengo && si !== mio.includes(x); return `<li class="${si ? 'si' : 'no'}">${esc(_(SERVICIOS[x][0], SERVICIOS[x][1]))}${cambia ? ` <em class="${si ? 'gana' : 'pierde'}">${si ? _('nuevo', 'nou') : _('lo pierde', 'el perd')}</em>` : ''}</li>`; };
    return `<label class="paq"><input type="radio" name="paquete" value="${esc(k)}" required><span class="pq-cab"><b>${esc(k)}</b><span>${eur} €${resta !== null ? ` <small>${resta > 0 ? '+' : ''}${resta} €</small>` : ''}</span></span><ul>${Object.keys(SERVICIOS).map(li).join('')}</ul></label>`;
  }).join('');
}
app.addEventListener('submit', async (e) => {
  if (e.target.id === 'fPaq') {
    e.preventDefault(); const f = new FormData(e.target), b = e.target.querySelector('button'); b.disabled = true;
    try { await api('POST', 'empresa/paquete', { paquete: f.get('paquete'), nota: f.get('nota') }); e.target.closest('details').outerHTML = `<p class="aviso aprobado" style="margin-top:14px">${_('Petición enviada. Le confirmaremos el cambio por correo.', 'Petició enviada. Li confirmarem el canvi per correu.')}</p>`; } catch { b.disabled = false; toast(_('No se ha podido enviar.', "No s'ha pogut enviar."), true); }
    return;
  }
  if (!e.target.matches('form.pre,#fic')) return;
  e.preventDefault();
  await guardarPendientes();
  // con todo hecho, Siguiente vuelve al inicio con la confirmacion
  if (await guardarForm(e.target)) await siguiente(1); else toast(_('No se ha podido guardar.', "No s'ha pogut desar."), true);
});
app.addEventListener('click', async (e) => {
  const b = e.target.closest('button'); if (!b) return;
  if (b.id === 'salir') { if (!puedeSalir()) return; try { await api('DELETE', 'empresa/sesion'); d = null; sel = null; history.replaceState(null, '', location.pathname); entrada(); } catch { toast(_('No se ha podido cerrar la sesión.', "No s'ha pogut tancar la sessió."), true); } }
  if (b.dataset.recordar) { await responderSesion(b, api, 'empresa/sesion/recordar', 'fygNoM'); if (b.dataset.recordar === 'si') d.recordada = true; }
  if (b.dataset.turno) { try { await api('PUT', 'empresa/turno', { id: Number(b.dataset.turno), estado: b.dataset.est }); await cargar(); } catch { toast(_('No se ha podido guardar.', "No s'ha pogut desar."), true); } }
  if (b.id === 'listo') { const m = d.candidatos.filter((c) => c.marcado); alInicio(m.length ? esc(_(`Selección guardada: ${m.map((c) => c.nombre).join(', ')}.`, `Selecció desada: ${m.map((c) => c.nombre).join(', ')}.`)) : ''); }
  if (b.id === 'otroCorreo') entrada();
  if (b.id === 'verLogo') { try { const u = URL.createObjectURL(await api('GET', 'empresa/logo')); const a = document.createElement('a'); a.href = u; a.download = 'logo'; a.click(); } catch { toast(_('No se ha podido descargar.', "No s'ha pogut descarregar."), true); } }
  if (b.dataset.ver) { sel = Number(b.dataset.ver); pintarLista(); pintarDetalle(); if (innerWidth < 940) scrollTo(0, 0); }
  if ('volver' in b.dataset) { sel = null; pintarLista(); pintarDetalle(); }
  if (b.dataset.cv) { const c = d.candidatos.find((x) => x.id === Number(b.dataset.cv)); verCv($('cajaCv'), () => api('GET', 'empresa/cv?id=' + c.id), nombreCv(c)); }
  if (b.dataset.marca) {
    const c = d.candidatos.find((x) => x.id === Number(b.dataset.marca));
    if (c.marcado && d.turnos.some((t) => t.candidato_id === c.id && t.estado === 'prevista') && !confirm(_(`Se quitará la hora que tiene con ${c.nombre}. ¿Continuar?`, `Es traurà l'hora que té amb ${c.nombre}. Vols continuar?`))) return;
    b.disabled = true;
    try { await api('PUT', 'empresa/marca', { id: c.id, marca: !c.marcado }); c.marcado = c.marcado ? 0 : 1;
      pintarLista();
      b.className = 'b ' + (c.marcado ? 's' : 'v'); b.setAttribute('aria-pressed', !!c.marcado); b.textContent = c.marcado ? _('Quitar de mi selección', 'Treure de la meva selecció') : _('Quiero entrevistar', 'Vull entrevistar');
    } catch { toast(_('Ese perfil ya no está disponible.', 'Aquest perfil ja no està disponible.'), true); }
    b.disabled = false;
  }
});
addEventListener('hashchange', () => { if (/^#[a-f0-9]{64}$/.test(location.hash)) return location.reload(); if (!d) return; const ir = () => { if (!puedeSalir()) return; sel = null; abierto = null; pintar(); scrollTo(0, 0); }; if (relojes.size) guardarPendientes().then(ir); else ir(); });
cargar();
