const api = crearApi('/admin/api/');
const app = $('app');
let ho = null, en = null, co = null, cam = null, ultimo = '';
let d = { inscritos: [], empresas: [], referidos: [] }, ee = null, cu = { usuarios: [] }, edSel = '', sel = null, buscar = '', filEst = '', filEmp = '', selE = null;
const EST = { borrador: 'Sin enviar', pendiente: 'Por revisar', aprobado: 'Aprobado', cambios: 'Cambios pedidos' };
const pend = () => (ee ? ee.candidatos.filter((c) => c.estado === 'pendiente').length : 0);
const inscrito = (email) => d.inscritos.some((r) => r.email.trim().toLowerCase() === email.toLowerCase());
const nuevas = () => (ee ? ee.empresas.filter((e) => e.estado === 'solicitud').length : 0);
const EEMP = { solicitud: 'Solicitud nueva', hablando: 'En conversación', confirmada: 'Confirmada', descartada: 'Descartada' };
const CEMP = { solicitud: 'pendiente', hablando: '', confirmada: 'aprobado', descartada: 'cambios' };
const PAQ = ['Despegue', 'Conexión', 'Altitud', 'Primera Clase', 'Por decidir'];
const vistas = () => [['resumen', 'Resumen'], ['perfiles', 'Perfiles', pend()], ['empresas', 'Empresas', nuevas()], ['horario', 'Horario'], ...(en && en.qr !== 'no' ? [['entrada', en.qr === 'entrada' ? 'Entrada' : 'Identificar']] : []), ['inscritos', 'Inscritos'], ['correo', 'Correo'], ['ajustes', 'Ajustes'], ['ayuda', 'Ayuda']];
const vista = () => (location.hash.startsWith('#informe-') ? 'informe' : vistas().some((v) => v[0] === location.hash.slice(1)) ? location.hash.slice(1) : 'resumen');
const tabla = (cols, filas, vacio) => (filas.length ? `<div class="tw"><table><thead><tr>${cols.map((c) => `<th>${c}</th>`).join('')}</tr></thead><tbody>${filas.join('')}</tbody></table></div>` : `<p class="vacio">${vacio}</p>`);
const sinEe = '<div class="blo"><p class="vacio"><b>Las entrevistas no están disponibles</b>No se ha podido conectar con la base de datos.</p></div>';
// junta "Gestió Aeronàutica", "gestion aeronautica UAB"... en una sola linea
const grado = (u) => (/gesti\S* aero/.test(plano(u)) ? 'Gestió Aeronàutica' : u.trim());

function vResumen() {
  const i = d.inscritos, hoy = new Date().toDateString(), n = {};
  i.forEach((r) => { const k = grado(r.uni); n[k] = (n[k] || 0) + 1; });
  const tareas = ee ? [[pend(), 'Perfiles por revisar', 'perfiles'], [nuevas(), 'Solicitudes de empresa sin responder', 'empresas'], [ee.empresas.filter((e) => e.estado === 'confirmada' && !e.enlace_en).length, 'Empresas confirmadas sin acceso enviado', 'empresas'], [ee.empresas.filter((e) => e.estado === 'confirmada' && preparativos(e).some((x) => !x[1])).length, 'Empresas con preparativos sin completar', 'empresas'], [ee.empresas.filter((e) => e.estado === 'confirmada' && e.pago !== 'pagado').length, 'Empresas sin pagar', 'empresas']].filter((t) => t[0]) : [];
  return `<section class="blo"><header><h2>Pendiente</h2></header>${tareas.length ? `<ul class="pend">${tareas.map(([k, t, v]) => `<li><a href="#${v}"><span>${t}</span><b>${k}</b></a></li>`).join('')}</ul>` : '<p class="vacio">Nada pendiente.</p>'}</section>
  <section class="blo"><header><h2>Congreso</h2></header><div class="kv"><div><b>${i.length}</b>inscritos</div><div><b>${i.filter((r) => new Date(r.fecha).toDateString() === hoy).length}</b>hoy</div>${en && en.dentro.length ? `<div><b>${en.dentro.length}</b>asistentes</div>` : ''}<div><b>${ee ? ee.empresas.filter((e) => e.estado === 'confirmada').length : 0}</b>empresas confirmadas</div></div></section>
  ${ee ? `<section class="blo"><header><h2>Entrevistas</h2></header><div class="kv"><div><b>${ee.candidatos.length}</b>perfiles</div><div><b>${ee.candidatos.filter((c) => c.estado === 'aprobado').length}</b>aprobados</div><div><b>${ee.empresas.filter((e) => e.entrevistas).length}</b>empresas con entrevistas</div><div><b>${ee.empresas.reduce((a, e) => a + e.marcas, 0)}</b>entrevistas pedidas</div></div></section>` : sinEe}
  <section class="blo"><header><h2>Inscritos por titulación</h2></header>${tabla(['Titulación', 'Inscritos'], Object.entries(n).sort((a, b) => b[1] - a[1]).map(([k, v]) => `<tr><td>${esc(k)}</td><td class="n">${v}</td></tr>`), 'Sin inscritos.')}</section>
  <section class="blo"><header><h2>Invitaciones</h2><span class="gris peq">Con tres o más entran en el sorteo</span></header>${tabla(['Nombre', 'Correo', 'Invitados', 'Sorteo'], d.referidos.map((r) => `<tr><td>${esc(r.nombre)}</td><td>${esc(r.email)}</td><td class="n">${r.invitados}</td><td>${r.invitados >= 3 ? 'Sí' : 'No'}</td></tr>`), 'Nadie ha invitado a nadie.')}</section>`;
}
const filtrados = () => ee.candidatos.filter((c) => (!filEst || c.estado === filEst) && (!buscar || plano(`${c.nombre} ${c.email} ${c.grado}`).includes(plano(buscar))))
  .sort((a, b) => (b.estado === 'pendiente') - (a.estado === 'pendiente'));
function vPerfiles() {
  if (!ee) return sinEe;
  return `<div class="filtros"><input type="search" class="busq" id="buscar" placeholder="Buscar" aria-label="Buscar" value="${esc(buscar)}"><select class="busq" id="filEst" aria-label="Estado"><option value="">Todos los estados</option>${Object.entries(EST).map(([k, t]) => `<option value="${k}" ${filEst === k ? 'selected' : ''}>${t}</option>`).join('')}</select></div><div class="md" id="md"><ul class="md-l" id="lista"></ul><div class="md-d" id="det"></div></div>`;
}
function pintarLista() {
  $('lista').innerHTML = filtrados().map((c) => `<li><button type="button" data-ver="${c.id}" ${sel === c.id ? 'aria-current="true"' : ''}><b>${esc(c.nombre)}<span class="e ${c.estado}">${EST[c.estado]}</span></b><small>${esc(c.grado)}, ${esc(nom(CURSOS, c.curso))}</small></button></li>`).join('') || `<li><p class="vacio">${ee.candidatos.length ? 'Ningún perfil con estos filtros.' : 'Aún no hay perfiles.'}</p></li>`;
}
function pintarDetalle() {
  const c = ee.candidatos.find((x) => x.id === sel);
  $('md').classList.toggle('ab', !!c);
  if (!c) { $('det').innerHTML = `<p class="vacio">${ee.candidatos.length ? 'Elige un perfil de la lista.' : ''}</p>`; return; }
  const ok = c.cv_en && c.estado !== 'borrador';
  $('det').innerHTML = `<button type="button" class="b s p volver" data-volver>Volver a la lista</button>` + fichaHtml(c, `<div class="accion fila">
    ${ok && c.estado !== 'aprobado' ? `<button type="button" class="b v" data-rev="aprobado">Aprobar</button>` : ''}${ok && c.estado !== 'cambios' ? '<button type="button" class="b s" data-rev="cambios">Pedir cambios</button>' : ''}<button type="button" class="b r" data-delc="${c.id}">Eliminar</button></div>
    ${c.estado === 'cambios' ? `<div class="aviso cambios"><b>Cambios pedidos</b><p>${esc(c.motivo)}</p></div>` : ''}${c.revisado_en ? `<p class="gris peq">Última revisión de ${esc(c.revisado_por || 'la organización')}, ${esc(cuando(c.revisado_en))}</p>` : ''}`)
    + `<dl class="dat"><dt>Congreso</dt><dd>${inscrito(c.email) ? 'Inscrito' : 'No está inscrito'}</dd>${c.li ? '<dt>LinkedIn</dt><dd>Cuenta conectada</dd>' : ''}<dt>Elige</dt><dd>${esc(c.elige || 'Ninguna empresa')}</dd><dt>Le eligen</dt><dd>${esc(c.elegido || 'Ninguna empresa')}</dd></dl><div class="cv" id="cajaCv">${c.cv_en ? '' : 'Sin CV'}</div>`;
  if (c.cv_en) verCv($('cajaCv'), () => api('GET', 'entrevistas/cv?id=' + c.id), nombreCv(c));
}
const NOMPREP = { razon: 'Razón social', nif: 'NIF', direccion: 'Dirección fiscal', factura: 'Correo de factura', asistentes: 'Asistentes', telefono: 'Teléfono', corriente: 'Corriente', stand: 'Trae al stand', ponencia: 'Ponencia', ponente: 'Ponente', resumen: 'Resumen', entrevistadores: 'Entrevistan', notas: 'Otras necesidades' };
const datosPrep = (e) => { const l = logisticaDe(e), k = Object.keys(NOMPREP).filter((x) => l[x]); return k.length ? `<dl class="dat">${k.map((x) => `<dt>${NOMPREP[x]}</dt><dd>${esc(l[x] === 'si' ? 'Sí' : l[x])}</dd>`).join('')}</dl>` : ''; };
function vEmpresas() {
  if (!ee) return sinEe;
  return `<div class="filtros"><input type="search" class="busq" id="buscar" placeholder="Buscar" aria-label="Buscar" value="${esc(buscar)}"><select class="busq" id="filEmp" aria-label="Estado"><option value="">Todas</option>${Object.entries(EEMP).map(([k, t]) => `<option value="${k}" ${filEmp === k ? 'selected' : ''}>${t}</option>`).join('')}<option value="ee" ${filEmp === 'ee' ? 'selected' : ''}>Con entrevistas</option></select><button type="button" class="b" data-emp="0" style="flex:0 0 auto">Añadir empresa</button><a class="b s" href="api/export.csv?tipo=empresas" style="flex:0 0 auto">Descargar solicitudes</a></div><div class="md" id="md"><ul class="md-l" id="lista"></ul><div class="md-d" id="det"></div></div>`;
}
const emps = () => ee.empresas.filter((e) => (!filEmp || (filEmp === 'ee' ? e.entrevistas : e.estado === filEmp)) && (!buscar || plano(`${e.nombre} ${e.email} ${e.contacto}`).includes(plano(buscar))));
function pintarEmps() {
  $('lista').innerHTML = emps().map((e) => `<li><button type="button" data-emp="${e.id}" ${selE === e.id ? 'aria-current="true"' : ''}><b>${esc(e.nombre)}<span class="e ${CEMP[e.estado]}">${EEMP[e.estado]}</span></b><small>${esc([e.paquete, e.entrevistas ? 'con entrevistas' : ''].filter(Boolean).join(', '))}</small></button></li>`).join('') || `<li><p class="vacio">${ee.empresas.length ? 'Ninguna empresa con estos filtros.' : 'Aún no hay empresas. Las solicitudes de la web aparecen aquí.'}</p></li>`;
}
function pintarEmp() {
  const e = selE === 0 ? { estado: 'hablando', paquete: 'Por decidir', nombre: '', lang: 'es' } : ee.empresas.find((x) => x.id === selE);
  $('md').classList.toggle('ab', !!e);
  if (!e) { $('det').innerHTML = `<p class="vacio">${ee.empresas.length ? 'Elige una empresa de la lista.' : ''}</p>`; return; }
  const pide = ee.candidatos.filter((c) => (c.elegido || '').split(', ').includes(e.nombre));
  const acc = !e.id || e.estado !== 'confirmada' ? 'Cuando esté confirmada podrás enviarle el acceso.' : e.aceptado_en ? `Ha entrado. La han elegido ${e.candidatos} estudiantes y quiere entrevistar a ${e.marcas}.` : e.enlace_en ? `Acceso enviado el ${cuando(e.enlace_en)}. ${e.entrevistas ? 'Todavía no ha aceptado las condiciones de los CV.' : ''}` : 'Aún no se le ha enviado el acceso.';
  $('det').innerHTML = `<button type="button" class="b s p volver" data-volver>Volver a la lista</button><h2 style="margin-bottom:16px">${e.id ? esc(e.nombre) : 'Nueva empresa'}</h2>
  ${e.mensaje ? `<div class="aviso"><b>Mensaje desde la web, ${esc(cuando(e.creado_en))}</b><p>${esc(e.mensaje)}</p></div>` : ''}
  <form id="fEmp"><fieldset class="grupo"><h3>Contacto</h3><p class="gris peq">Solo lo ve la organización.</p><div class="g2">
    <div class="c"><label for="x-nombre">Nombre de la empresa</label><input id="x-nombre" name="nombre" required maxlength="120" value="${esc(e.nombre)}" data-prev></div>
    <div class="c"><label for="x-contacto">Persona de contacto</label><input id="x-contacto" name="contacto" maxlength="120" value="${esc(e.contacto)}"></div>
    <div class="c"><label for="x-email">Correo de contacto</label><input type="email" id="x-email" name="email" required maxlength="200" value="${esc(e.email)}"><small>Aquí recibe el acceso al panel de empresas.</small></div>
    <div class="c"><label for="x-lang">Idioma de los correos</label><select id="x-lang" name="lang"><option value="es">Castellano</option><option value="ca" ${e.lang === 'ca' ? 'selected' : ''}>Català</option></select></div></div></fieldset>
  <fieldset class="grupo"><h3>Participación</h3><p class="gris peq">La empresa ve su paquete y el pago. Las notas solo las ve la organización.</p><div class="g2">
    <div class="c"><label for="x-estado">En qué punto está</label><select id="x-estado" name="estado">${Object.entries(EEMP).map(([k, t]) => `<option value="${k}" ${k === e.estado ? 'selected' : ''}>${t}</option>`).join('')}</select></div>
    <div class="c"><label for="x-paquete">Paquete contratado o pedido</label><select id="x-paquete" name="paquete"><option value="">Ninguno</option>${PAQ.map((k) => `<option ${k === e.paquete ? 'selected' : ''}>${k}</option>`).join('')}</select><small>Conexión y Primera Clase incluyen entrevistas.</small></div>
    <div class="c"><label for="x-pago">Pago</label><select id="x-pago" name="pago">${opciones(PAGO, e.pago || 'pendiente')}</select><small>La empresa lo ve en su panel.</small></div>
    <div class="c ancho"><label for="x-notas">Notas internas</label><textarea id="x-notas" name="notas" maxlength="2000">${esc(e.notas)}</textarea><small>Quién la lleva, qué falta, si ha pagado.</small></div></div></fieldset>
  <fieldset class="grupo"><h3>Entrevistas</h3><p class="gris peq">Al activarlo, los estudiantes ven la empresa y pueden elegirla.</p><div class="c" style="margin-bottom:18px"><label class="chk"><input type="checkbox" name="entrevistas" ${e.entrevistas ? 'checked' : ''}><span>Participa en las entrevistas</span></label></div><div class="g2">
    <div class="c"><label for="x-mesas">Mesas de entrevistas</label><input type="number" id="x-mesas" name="mesas" min="1" max="10" value="${e.mesas || 1}"><small>Cuántas personas entrevistan a la vez.</small></div><div class="c ancho"><label for="x-descripcion">Presentación de la empresa</label><textarea id="x-descripcion" name="descripcion" maxlength="600" data-prev>${esc(e.descripcion)}</textarea><small>Qué hace y dónde. Puedes dejarlo vacío, la empresa lo rellena desde su panel.</small></div>
    <div class="c ancho"><label for="x-oferta">Qué puestos o prácticas ofrece</label><textarea id="x-oferta" name="oferta" maxlength="600" data-prev>${esc(e.oferta)}</textarea><small>Por ejemplo, «Prácticas de verano en operaciones, inglés B2».</small></div>
    <div class="c ancho"><label for="x-web">Página web</label><input type="url" id="x-web" name="web" maxlength="200" placeholder="https://" value="${esc(e.web)}" data-prev></div>
    <div class="ancho"><h3 style="margin-bottom:8px">Así la ven los estudiantes</h3><div class="previa" id="previa">${fichaEmpresaHtml(e)}</div></div></div></fieldset>
  <div class="fila"><button class="b">${e.id ? 'Guardar empresa' : 'Añadir empresa'}</button>${e.id ? `<button type="button" class="b r" data-dele="${e.id}">Eliminar</button>` : ''}</div></form>
  <section style="margin-top:26px;padding-top:20px;border-top:1px solid var(--linea)"><h3>Acceso al panel de empresas</h3><p style="margin:4px 0 12px">${esc(acc)}</p>${e.id && e.estado === 'confirmada' ? `<button type="button" class="b s" data-acc="${e.id}" data-ya="${e.enlace_en ? 1 : ''}">${e.enlace_en ? 'Enviar un acceso nuevo' : 'Enviar acceso por correo'}</button>` : ''}
  ${e.id && e.estado === 'confirmada' ? `<h3 class="sec">Preparativos</h3>${listaPrep(e)}${datosPrep(e)}${e.logo_en ? `<div class="fila" style="margin-top:12px"><a class="b s p" href="api/entrevistas/logo?id=${e.id}">Descargar logo</a></div>` : ''}` : ''}
  ${e.id && e.estado === 'confirmada' ? `<h3 class="sec">Informe</h3><div class="fila" style="margin-top:8px"><a class="b s p" href="#informe-${e.id}">Ver informe</a><button type="button" class="b s p" data-inf="${e.id}">Avisar a la empresa</button></div>` : ''}
  ${pide.length ? `<h3 class="sec">Quiere entrevistar a</h3><ul class="curr">${pide.map((c) => `<li>${esc(c.nombre)}<small>${esc(c.email)}</small></li>`).join('')}</ul>` : ''}</section>`;
}
let filIns = '';
const asistio = (email) => !!en && en.dentro.some((x) => x.email === email.trim().toLowerCase());
const conPerfil = () => new Set((ee ? ee.candidatos : []).map((c) => c.email.toLowerCase()));
const listaIns = () => { const cp = conPerfil(); return d.inscritos.slice().reverse().filter((r) => (!filIns || (r.speedcheck && (filIns === 'si' || !cp.has(r.email.toLowerCase())))) && (!buscar || plano(`${r.nombre} ${r.email} ${r.uni}`).includes(plano(buscar)))); };
const filasIns = () => listaIns().map((r) => `<tr><td class="no gris">${esc(cuando(r.fecha))}</td><td>${esc(r.nombre)}</td><td><a href="mailto:${esc(r.email)}">${esc(r.email)}</a></td><td>${esc(r.uni)}</td><td>${r.speedcheck ? (conPerfil().has(r.email.toLowerCase()) ? 'Con perfil' : 'Sin perfil') : 'No'}</td><td class="ac"><button type="button" class="b ${asistio(r.email) ? 'v' : 's'} p" data-asis="${esc(r.email)}" aria-pressed="${asistio(r.email)}">Asistió</button> <button type="button" class="b r p" data-deli="${esc(r.email)}">Eliminar</button></td></tr>`);
const tIns = () => tabla(['Fecha', 'Nombre', 'Correo', 'Universidad y grado', 'Entrevistas', ''], filasIns(), 'Sin resultados.');
const vInscritos = () => `<div class="filtros"><input type="search" class="busq" id="buscar" placeholder="Buscar" aria-label="Buscar" value="${esc(buscar)}"><select class="busq" id="filIns" aria-label="Filtro"><option value="">Todos</option><option value="si" ${filIns === 'si' ? 'selected' : ''}>Quieren entrevistas</option><option value="falta" ${filIns === 'falta' ? 'selected' : ''}>Quieren entrevistas y no tienen perfil</option></select><button type="button" class="b s" id="copiar" style="flex:0 0 auto">Copiar correos</button></div><section class="blo"><header><h2>${d.inscritos.length} inscritos</h2><a class="b s p" href="api/export.csv?tipo=inscritos">Descargar para Excel</a></header><div id="tins">${tIns()}</div></section>`;
function vCorreo() {
  if (!co) return '<div class="blo"><p class="vacio">No se ha podido cargar el correo.</p></div>';
  return `<div class="g2c"><form id="fCorreo" class="blo"><div class="in" style="display:grid;gap:18px">
  <div class="c"><label for="de">Desde</label><select id="de">${Object.entries(co.remitentes).map(([k, v]) => `<option value="${k}">${esc(v.replace(/^.*<|>$/g, ''))}</option>`).join('')}</select><small>Quien lo reciba verá «Fly & Grow Sabadell» y esta dirección.</small></div>
  <div class="c"><label for="responder">Las respuestas llegan a</label><select id="responder">${co.respuestas.map((x) => `<option>${esc(x)}</option>`).join('')}</select><small>Las direcciones de flyandgrow.es envían pero no tienen buzón. Por eso las respuestas van a esta.</small></div>
  <div class="c"><label for="to">Para</label><input type="email" id="to" required></div><div class="c"><label for="subject">Asunto</label><input id="subject" required maxlength="200"></div>
  <div class="c"><div class="fila" style="justify-content:space-between;margin-bottom:8px"><label for="mensaje" style="margin:0">Mensaje</label><div class="seg"><label><input type="radio" name="formato" value="texto" checked><span>Texto</span></label><label><input type="radio" name="formato" value="html"><span>HTML</span></label></div></div><textarea id="mensaje" required maxlength="60000" rows="12"></textarea></div>
  <div class="c"><label class="chk"><input type="checkbox" id="diseno" checked><span>Con el diseño del congreso (logo, foto y pie)</span></label></div>
  <div><button class="b">Enviar correo</button></div></div></form>
  <section class="blo"><header><h2>Así se verá</h2></header><div class="in"><iframe class="vista" id="vistaC" title="Vista previa" sandbox=""></iframe></div></section></div>`;
}
const datosCorreo = () => ({ to: $('to').value, subject: $('subject').value, mensaje: $('mensaje').value, de: $('de').value, responder: $('responder').value, formato: document.querySelector('[name=formato]:checked').value, diseno: $('diseno').checked });
let relojP;
function previa() { clearTimeout(relojP); relojP = setTimeout(async () => { if (!$('vistaC')) return; const x = datosCorreo(); try { const r = await api('POST', 'correo/vista', { ...x, subject: x.subject || 'Asunto', mensaje: x.mensaje || 'Mensaje' }); if ($('vistaC')) $('vistaC').srcdoc = r.html; } catch {} }, 300); }

function vHorario() {
  const e = ho.edicion, sin = ho.pedidas.filter((p) => !ho.turnos.some((t) => t.empresa_id === p.empresa_id && t.candidato_id === p.candidato_id));
  const celda = (m, n, h) => {
    const t = ho.turnos.find((x) => x.empresa_id === m.id && x.mesa === n && x.inicio === h);
    const ops = ho.pedidas.filter((p) => p.empresa_id === m.id);
    if (t && !ops.some((p) => p.candidato_id === t.candidato_id)) ops.push(t);
    return `<td><select data-hueco="${m.id}|${n}|${h}" aria-label="${esc(m.nombre)}, mesa ${n}, ${h}" ${t && t.estado !== 'prevista' ? 'disabled' : ''}><option value="">Libre</option>${ops.map((p) => `<option value="${p.candidato_id}" ${t && t.candidato_id === p.candidato_id ? 'selected' : ''}>${esc(p.nombre)}</option>`).join('')}</select>${t ? `<div class="fila"><button type="button" data-te="${t.id}|${t.estado === 'hecha' ? 'prevista' : 'hecha'}" aria-pressed="${t.estado === 'hecha'}">Hecha</button><button type="button" class="aus" data-te="${t.id}|${t.estado === 'ausente' ? 'prevista' : 'ausente'}" aria-pressed="${t.estado === 'ausente'}">No vino</button></div>` : ''}</td>`;
  };
  return `<form id="fHor" class="blo"><header><h2>Franja y publicación</h2><span class="e ${e.horario ? 'aprobado' : ''}">${e.horario ? 'Publicado' : 'Sin publicar'}</span></header><div class="in"><div class="g2" style="grid-template-columns:repeat(auto-fit,minmax(150px,1fr))"><div class="c"><label for="ee_inicio">Empieza</label><input type="time" id="ee_inicio" name="ee_inicio" required value="${esc(e.ee_inicio)}"></div><div class="c"><label for="ee_fin">Acaba</label><input type="time" id="ee_fin" name="ee_fin" required value="${esc(e.ee_fin)}"></div><div class="c"><label for="ee_min">Minutos por entrevista</label><input type="number" id="ee_min" name="ee_min" min="5" max="60" required value="${e.ee_min}"></div></div>
  <div class="c" style="margin:16px 0"><label class="chk"><input type="checkbox" name="horario" ${e.horario ? 'checked' : ''}><span>Publicar el horario para estudiantes y empresas</span></label></div><div class="fila"><button class="b">Guardar</button><button type="button" class="b s" id="generar">Generar horario</button><button type="button" class="b s" data-imprimir>Imprimir</button></div>
  <p class="gris peq" style="margin-top:12px">Son ${ho.horas.length} huecos por mesa. El número de mesas se pone en la ficha de cada empresa.</p></div></form>
  ${sin.length ? `<div class="aviso pendiente"><b>${sin.length === 1 ? '1 entrevista pedida sin hora' : `${sin.length} entrevistas pedidas sin hora`}</b><p>${sin.map((p) => `${esc(p.nombre)} con ${esc((ho.empresas.find((x) => x.id === p.empresa_id) || {}).nombre)}`).join(', ')}</p></div>` : ''}
  ${ho.empresas.length ? ho.empresas.map((m) => `<div class="parr"><table><thead><tr><th>${esc(m.nombre)}</th>${Array.from({ length: m.mesas }, (x, i) => `<th>Mesa ${i + 1}</th>`).join('')}</tr></thead><tbody>${ho.horas.map((h) => `<tr><td>${h}</td>${Array.from({ length: m.mesas }, (x, i) => celda(m, i + 1, h)).join('')}</tr>`).join('')}</tbody></table></div>`).join('') : '<div class="blo"><p class="vacio">Ninguna empresa participa en las entrevistas todavía.</p></div>'}`;
}

function vEntrada() {
  const dentro = new Map(en.dentro.map((x) => [x.email, x]));
  const l = d.inscritos.filter((r) => buscar && plano(`${r.nombre} ${r.email}`).includes(plano(buscar))).slice(0, 12);
  return `<div class="g2c"><div class="esc"><section class="blo"><header><h2>Leer códigos</h2>${en.qr === 'entrada' ? `<b>${en.dentro.length} de ${d.inscritos.length}</b>` : ''}</header><div class="in esc"><video id="vid" playsinline muted hidden></video><div id="resE" aria-live="assertive"></div><div class="fila"><button type="button" class="b" id="camara">Abrir la cámara</button></div><p class="gris peq">También puedes leerlos con la cámara del móvil, que abre este panel.</p></div></section></div>
  <div ${en.qr === 'entrada' ? '' : 'hidden'}><section class="blo"><header><h2>Sin código</h2></header><div class="in"><input type="search" class="busq" id="buscar" placeholder="Nombre o correo" aria-label="Nombre o correo" value="${esc(buscar)}"></div><div id="lent">${listaEnt(l, dentro)}</div></section>
  <section class="blo"><header><h2>Últimas entradas</h2></header>${tabla(['Hora', 'Nombre', ''], en.dentro.slice(0, 12).map((x) => `<tr><td class="no">${esc(fecha(x.entrada_en, { hour: '2-digit', minute: '2-digit' }))}</td><td>${esc((d.inscritos.find((r) => r.email.trim().toLowerCase() === x.email) || {}).nombre || x.email)}</td><td class="ac"><button type="button" class="b s p" data-sacar="${esc(x.email)}">Deshacer</button></td></tr>`), 'Aún no ha entrado nadie.')}</section></div></div>`;
}
const listaEnt = (l, dentro) => (l.length ? tabla(['Nombre', ''], l.map((r) => `<tr><td>${esc(r.nombre)}<br><span class="gris peq">${esc(r.email)}</span></td><td class="ac">${dentro.has(r.email.trim().toLowerCase()) ? '<span class="e aprobado">Dentro</span>' : `<button type="button" class="b p" data-entra="${esc(r.email)}">Registrar</button>`}</td></tr>`), '') : `<p class="vacio">${buscar ? 'Nadie con ese nombre.' : 'Busca por nombre si alguien no trae el código.'}</p>`);
async function registrar(x) {
  let t, k;
  try { const r = await api('POST', 'entrevistas/entrada', x); k = r.ya ? 'ya' : 'bien'; t = `<b>${esc(r.nombre)}</b>${r.ya ? `Ya había entrado a las ${esc(fecha(r.hora, { hour: '2-digit', minute: '2-digit' }))}` : esc(r.uni)}${(r.turnos || []).map((x) => `<br>${x.inicio}, ${esc(x.empresa)}, mesa ${x.mesa}`).join('')}`; } catch (err) { k = 'mal'; t = `<b>${err.status === 404 ? 'No está inscrito' : 'No se ha podido leer'}</b>${err.status === 404 ? 'El código no es de este congreso.' : esc(err.message || 'Prueba otra vez.')}`; }
  if (navigator.vibrate) navigator.vibrate(k === 'bien' ? 80 : [80, 60, 80]);
  try { en = await api('GET', 'entrevistas/entrada'); } catch {}
  if (vista() !== 'entrada') { pintar(); return toast(k === 'mal' ? 'Los códigos QR están apagados. Se activan en Ajustes.' : 'Hecho', k === 'mal'); }
  if (!cam) pintar();
  $('resE').innerHTML = `<div class="res ${k}">${t}</div>`;
}
function pararCamara() { if (cam) { cam.getTracks().forEach((t) => t.stop()); cam = null; } }
async function camara() {
  try { cam = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } }); } catch { return toast('No hay permiso para usar la cámara.', true); }
  const v = $('vid'); v.srcObject = cam; v.hidden = false; await v.play(); $('camara').textContent = 'Cerrar la cámara';
  const lienzo = document.createElement('canvas'), cx = lienzo.getContext('2d', { willReadFrequently: true });
  let hasta = 0;
  const leer = async () => {
    if (!cam || !v.isConnected) return pararCamara();
    if (v.videoWidth && Date.now() > hasta) {
      const k = Math.min(1, 640 / v.videoWidth); lienzo.width = v.videoWidth * k; lienzo.height = v.videoHeight * k; cx.drawImage(v, 0, 0, lienzo.width, lienzo.height);
      const q = jsQR(cx.getImageData(0, 0, lienzo.width, lienzo.height).data, lienzo.width, lienzo.height);
      const m = q && /[?&]c=([a-f0-9]{20})(?:[#&]|$)/.exec(q.data);
      if (m && m[1] !== ultimo) { ultimo = m[1]; hasta = Date.now() + 1200; setTimeout(() => { if (ultimo === m[1]) ultimo = ''; }, 5000); await registrar({ codigo: m[1] }); }
    }
    setTimeout(leer, 120);
  };
  leer();
}
function vAyuda() {
  const ed = ee ? ee.edicion : null, f = (k) => (ed ? esc(fecha(ed[k])) : '');
  return ayudaHtml([['Correo', [
    ['¿Desde qué dirección salen los correos?', 'Los automáticos, desde inscripciones@flyandgrow.es. En Correo puedes elegir contacto@ o inscripciones@. El nombre que se ve es Fly &amp; Grow Sabadell.'],
    ['¿Por qué las respuestas van a otro correo?', 'Las direcciones de flyandgrow.es envían pero no tienen buzón. En Correo eliges a cuál llegan; la primera opción es el Gmail del congreso.'],
    ['¿Cuántos correos se pueden enviar?', 'El plan gratuito de Resend permite 100 al día y 3.000 al mes entre todos, también los automáticos. Para abril y mayo conviene el plan de pago.'],
    ['¿Puedo escribir en HTML?', 'Sí. Cambia a HTML y mira la vista previa. Con el diseño del congreso se añade logo, foto y pie.'],
    ['¿Qué correos salen solos?', `Confirmación de inscripción, acceso al perfil, resultado de la revisión, cierre de perfiles, empresas publicadas, recordatorios y encuesta. Los de campaña se reparten en varios días.`]]],
  ['Empresas', [
    ['¿De dónde salen las solicitudes nuevas?', 'Del formulario de flyandgrow.es/empresas/. Cada una crea su ficha en Empresas con el paquete y el mensaje que enviaron.'],
    ['¿Qué significa cada estado?', 'Solicitud nueva, sin responder. En conversación, hablando con ella. Confirmada, participa y puede entrar en su panel. Descartada, no participa y pierde el acceso.'],
    ['¿Qué diferencia hay entre confirmar y activar entrevistas?', 'Confirmada ve su paquete y los preparativos. Con entrevistas, además la ven los estudiantes y ella ve candidatos.'],
    ['¿Quién escribe la ficha que leen los estudiantes?', 'La empresa desde su panel o vosotros desde su ficha. Es la misma.'],
    ['¿Qué ve la empresa de lo que escribo?', 'Su paquete, el pago y la ficha pública. Las notas internas y el estado no.'],
    ['Han perdido el acceso', 'Pueden pedirlo en su página con el correo de contacto. Si envías tú uno nuevo, el anterior y sus sesiones dejan de valer.']]],
  ['Perfiles y entrevistas', [
    ['¿Qué tengo que mirar al revisar?', 'Que sea una persona real, que el CV se abra y corresponda a esa persona, y que no haya bromas ni datos que no hacen falta, como el DNI.'],
    ['¿Qué pasa si pido cambios?', `El estudiante recibe el motivo por correo y puede corregirlo hasta el ${f('elegir')}, aunque haya pasado el cierre.`],
    ['¿Por qué un perfil aprobado vuelve a revisión?', 'Porque ha cambiado algo. Mientras tanto las empresas no lo ven.'],
    ['¿Cómo se hace el horario?', 'Con Generar horario se reparten las entrevistas que han pedido las empresas sin que nadie esté en dos sitios. Después puedes cambiar huecos a mano y publicarlo.'],
    ['¿Por qué hay entrevistas sin hora?', 'La empresa pidió más de las que caben. Añade mesas, alarga la franja o reduce los minutos.'],
    ['¿Qué pasa si vuelvo a generar?', 'Se rehace todo lo previsto. Si ya hay entrevistas hechas no se puede, y se cambia a mano.']]],
  ['El día del congreso', [
    ['¿Se pueden usar códigos QR?', 'Están apagados. En Ajustes se activan para identificar a quien tiene entrevista o para controlar la entrada. Al activarlos aparece aquí una sección para leerlos con la cámara.'],
    ['¿Cómo doy un certificado?', 'En Inscritos, marca Asistió en quien lo pida. Desde el día del congreso lo descarga en su panel o en el correo de la encuesta. Lleva un código que cualquiera puede comprobar.'],
    ['¿Y si viene alguien sin inscribir?', 'Que se inscriba en la web desde su móvil. Aparece en Inscritos en segundos.'],
    ['¿Cuándo está el informe de cada empresa?', 'Lo puedes ver siempre en su ficha. La empresa, desde el día siguiente al congreso.']]],
  ['Direcciones', [
    ['¿Qué dirección doy a cada uno?', 'A estudiantes, estudiantes.flyandgrow.es (cv.flyandgrow.es lleva al mismo sitio). A empresas, empresas.flyandgrow.es. Para el equipo, equipo.flyandgrow.es. Para informar y vender paquetes, flyandgrow.es y flyandgrow.es/empresas.']]],
  ['Datos y cuentas', [
    ['¿Quién puede abrir los CV?', 'Las cuentas de la organización y las empresas elegidas por el estudiante. Todo queda registrado y el estudiante lo ve.'],
    ['¿Cuándo se borra todo?', `Los datos de entrevistas, el ${f('borrado')}. Se cambia en Ajustes, y hay que cambiarlo también en la política de privacidad.`],
    ['Alguien pide que borremos sus datos', 'Elimina su perfil en Perfiles y su inscripción en Inscritos.'],
    ['¿Cómo preparo el próximo congreso?', 'En Ajustes, Nueva edición. Se crea sin activar. Al activarla, los perfiles y empresas nuevos van a ella y los anteriores se quedan en la suya.'],
    ['¿Cómo doy acceso a otra persona del equipo?', 'En Ajustes, Cuentas de la organización. Cada persona con su cuenta, para saber quién revisa cada perfil.']]]]);
}
const campoEd = (e = {}) => `<div class="c ancho"><label>Nombre<input name="nombre" required maxlength="80" value="${esc(e.nombre)}" style="margin-top:6px"></label></div>${[['cierre', 'Último día para crear el perfil'], ['elegir', 'Último día para elegir empresas'], ['fecha', 'Día del congreso'], ['borrado', 'Día en que se borra todo']].map(([k, t]) => `<div class="c"><label>${t}<input type="date" name="${k}" required value="${esc(e[k])}" style="margin-top:6px"></label></div>`).join('')}`;
function vAjustes() {
  return `${ee ? `<form class="blo" data-ed="${ee.edicion.id}"><header><h2>${esc(ee.edicion.nombre)}</h2><span class="e ${ee.edicion.activa ? 'aprobado' : ''}">${ee.edicion.activa ? 'Edición activa' : 'No activa'}</span></header><div class="in"><div class="g2">${campoEd(ee.edicion)}<div class="c ancho"><label for="x-qr">Códigos QR</label><select id="x-qr" name="qr"><option value="no">Apagados</option><option value="entrevistas" ${ee.edicion.qr === 'entrevistas' ? 'selected' : ''}>Solo para identificar a quien tiene entrevista</option><option value="entrada" ${ee.edicion.qr === 'entrada' ? 'selected' : ''}>Entrada al congreso</option></select><small>Con entrada, el código va en el correo de confirmación de quien se inscriba a partir de ese momento.</small></div></div><div class="fila" style="margin-top:18px"><button class="b">Guardar edición</button>${ee.edicion.activa ? '' : '<button class="b s" value="activar">Guardar y activar</button>'}<button type="button" class="b s" id="nuevaEd">Nueva edición</button></div></div></form>` : sinEe}
  <section class="blo"><header><h2>Cuentas de la organización</h2></header>${tabla(['Usuario', ''], cu.usuarios.map((u) => `<tr><td>${esc(u)}${u === cu.yo ? ' (tú)' : ''}</td><td class="ac">${u === cu.yo ? '' : `<button type="button" class="b r p" data-delu="${esc(u)}">Eliminar</button>`}</td></tr>`), 'Sin cuentas.')}
  <form id="fCuenta" class="in" style="border-top:1px solid var(--linea)"><div class="g2"><div class="c"><label for="usu">Usuario</label><input id="usu" required pattern="[a-z0-9._\\-]{3,32}" autocomplete="off"></div><div class="c"><label for="pas">Contraseña</label><input id="pas" required minlength="10" autocomplete="new-password"><small>Diez caracteres como mínimo</small></div></div><div class="fila" style="margin-top:16px"><button class="b">Crear cuenta</button><button type="button" class="b s" id="gen">Generar contraseña</button></div><p id="cuOk" class="aviso aprobado" style="margin:16px 0 0" hidden></p></form></section>`;
}
function pintar() {
  const v = vista();
  const eds = ee && ee.ediciones.length > 1 && ['resumen', 'perfiles', 'empresas', 'horario', 'ajustes'].includes(v) ? `<select class="busq" id="edSel" aria-label="Edición" style="width:auto">${ee.ediciones.map((x) => `<option value="${x.id}" ${x.id === ee.edicion.id ? 'selected' : ''}>${esc(x.nombre)}</option>`).join('')}</select>` : '';
  app.innerHTML = cabecera({ donde: 'Organización', inicio: '#resumen', der: '<button type="button" id="recargar">Actualizar</button><a href="/" target="_blank">Ver la web</a>' }) + pestanas(vistas(), v)
    + `<main><div class="tit"><h1>${(vistas().find((x) => x[0] === v) || [, ''])[1]}</h1>${eds}</div>${{ resumen: vResumen, perfiles: vPerfiles, empresas: vEmpresas, inscritos: vInscritos, correo: vCorreo, ajustes: vAjustes, horario: () => (ho ? vHorario() : sinEe), entrada: () => (en ? vEntrada() : sinEe), ayuda: vAyuda, informe: () => '<div id="inf"></div>' }[v]()}</main>`;
  if (v === 'perfiles' && ee) { pintarLista(); pintarDetalle(); }
  if (v === 'empresas' && ee) { pintarEmps(); pintarEmp(); }
  if (v === 'correo') previa();
  if (v === 'informe') api('GET', 'entrevistas/informe?id=' + Number(location.hash.slice(9))).then((x) => { $('inf').innerHTML = `<a class="b s p noimp" href="#empresas" style="margin-bottom:16px">Volver a empresas</a>${informeHtml(x)}`; }, () => toast('No se ha podido cargar el informe.', true));
  if (v !== 'entrada') pararCamara();
}
async function cargar() {
  const r = await Promise.allSettled([api('GET', 'datos'), api('GET', 'entrevistas' + (edSel ? '?ed=' + edSel : '')), api('GET', 'usuarios'), api('GET', 'entrevistas/horario' + (edSel ? '?ed=' + edSel : '')), api('GET', 'entrevistas/entrada'), api('GET', 'correo')]);
  if (r[0].status === 'fulfilled') d = r[0].value; else toast('No se han podido cargar los inscritos.', true);
  ee = r[1].status === 'fulfilled' ? r[1].value : null;
  if (r[2].status === 'fulfilled') cu = r[2].value;
  ho = r[3].status === 'fulfilled' ? r[3].value : null; en = r[4].status === 'fulfilled' ? r[4].value : null; co = r[5].status === 'fulfilled' ? r[5].value : null;
  pintar();
}
const hacer = async (f, ok) => { try { const x = await f(); if (ok) toast(ok); await cargar(); return x; } catch (err) { toast(err.message || 'No se ha podido completar.', true); return null; } };
function dialogo(html, enviar) {
  const g = document.createElement('dialog');
  g.innerHTML = `<form>${html}</form>`; document.body.append(g); g.onclose = () => g.remove();
  g.querySelector('[data-cerrar]').onclick = () => g.close();
  g.querySelector('form').onsubmit = async (e) => { e.preventDefault(); const b = e.submitter; b.disabled = true; if (await enviar(Object.fromEntries(new FormData(e.target)), b.value)) g.close(); else b.disabled = false; };
  g.showModal();
}
function avisoAcceso(x) {
  if (!x || !x.enlace) return;
  if (x.enviado) return toast('Acceso enviado por correo');
  dialogo(`<h2>El correo no ha salido</h2><p>Puedes mandar este enlace a la empresa. Solo se muestra ahora.</p><div class="c"><textarea readonly>${esc(x.enlace)}</textarea></div><div class="fila"><button type="button" class="b" data-cerrar>Cerrar</button></div>`, async () => true);
}
app.addEventListener('input', (e) => {
  if (e.target.id !== 'buscar') return;
  buscar = e.target.value; ({ inscritos: () => { $('tins').innerHTML = tIns(); }, perfiles: pintarLista, empresas: pintarEmps, entrada: () => { $('lent').innerHTML = listaEnt(d.inscritos.filter((r) => buscar && plano(`${r.nombre} ${r.email}`).includes(plano(buscar))).slice(0, 12), new Map(en.dentro.map((x) => [x.email, x]))); } })[vista()]();
});
app.addEventListener('input', (e) => { if ('prev' in e.target.dataset) $('previa').innerHTML = fichaEmpresaHtml({ nombre: $('x-nombre').value, descripcion: $('x-descripcion').value, oferta: $('x-oferta').value, web: $('x-web').value }); });
app.addEventListener('input', (e) => { if (e.target.closest('#fCorreo')) previa(); });
app.addEventListener('change', (e) => {
  if (e.target.dataset.hueco) { const [m, n, h] = e.target.dataset.hueco.split('|'); hacer(() => api('PUT', 'entrevistas/horario/turno', { empresa: Number(m), mesa: Number(n), inicio: h, candidato: Number(e.target.value) || null }), 'Guardado').then((x) => { if (!x) pintar(); }); }
  if (e.target.id === 'filEst') { filEst = e.target.value; pintarLista(); }
  if (e.target.id === 'filEmp') { filEmp = e.target.value; pintarEmps(); }
  if (e.target.id === 'filIns') { filIns = e.target.value; $('tins').innerHTML = tIns(); }
  if (e.target.id === 'edSel') { edSel = e.target.value; sel = selE = null; cargar(); }
});
app.addEventListener('submit', async (e) => {
  e.preventDefault(); const f = e.target;
  if (f.id === 'fCorreo') { const b = e.submitter; b.disabled = true; try { await crearApi('/admin/')('POST', 'enviar', datosCorreo()); f.reset(); previa(); toast('Correo enviado'); } catch (err) { toast(err.message || 'No se ha podido enviar el correo.', true); } b.disabled = false; }
  if (f.id === 'fHor') { const x = Object.fromEntries(new FormData(f)); const cambia = ho.turnos.length && (x.ee_inicio !== ho.edicion.ee_inicio || x.ee_fin !== ho.edicion.ee_fin || Number(x.ee_min) !== ho.edicion.ee_min); if (!cambia || confirm('Al cambiar la franja se quitan las entrevistas que no encajen. ¿Continuar?')) hacer(() => api('PUT', 'entrevistas/horario', { ...x, ed: ho.edicion.id, horario: x.horario === 'on' }), 'Horario guardado'); }
  if (f.id === 'fEmp') {
    const x = Object.fromEntries(new FormData(f));
    const r = await hacer(() => api(selE ? 'PUT' : 'POST', 'entrevistas/empresa', { ...x, entrevistas: x.entrevistas === 'on', id: selE, edicion: ee.edicion.id }), 'Empresa guardada');
    if (r) { selE = r.id; pintarEmps(); pintarEmp(); }
  }
  if (f.dataset.ed) hacer(() => api('PUT', 'entrevistas/edicion', { ...Object.fromEntries(new FormData(f)), id: Number(f.dataset.ed), activar: e.submitter.value === 'activar' }), 'Edición guardada');
  if (f.id === 'fCuenta') { const usuario = $('usu').value.trim().toLowerCase(), password = $('pas').value; if (await hacer(() => api('POST', 'usuarios', { usuario, password }))) { const p = $('cuOk'); p.textContent = `Cuenta ${usuario} creada. Contraseña ${password} (no se vuelve a mostrar).`; p.hidden = false; } }
});
app.addEventListener('click', async (e) => {
  const b = e.target.closest('button'); if (!b) return; const x = b.dataset;
  if (b.id === 'recargar') cargar();
  if (b.id === 'camara') { if (cam) { pararCamara(); pintar(); } else camara(); }
  if (x.entra) registrar({ email: x.entra });
  if (x.asis) hacer(() => (asistio(x.asis) ? api('DELETE', 'entrevistas/entrada?email=' + encodeURIComponent(x.asis.trim().toLowerCase())) : api('POST', 'entrevistas/entrada', { email: x.asis })), asistio(x.asis) ? 'Asistencia quitada' : 'Asistencia marcada');
  if (x.sacar) hacer(() => api('DELETE', 'entrevistas/entrada?email=' + encodeURIComponent(x.sacar)), 'Entrada deshecha');
  if (x.te) { const [id, estado] = x.te.split('|'); hacer(() => api('PUT', 'entrevistas/horario/estado', { id: Number(id), estado })); }
  if (b.id === 'generar' && (!ho.turnos.length || confirm('Se rehará el horario previsto. ¿Continuar?'))) { const g = await hacer(() => api('POST', 'entrevistas/horario/generar', { ed: ho.edicion.id })); if (g) toast(g.fuera ? `${g.puestas} entrevistas con hora y ${g.fuera} sin hueco` : `${g.puestas} entrevistas con hora`, !!g.fuera); }
  if (x.inf) hacer(() => api('POST', 'entrevistas/empresa/informe', { id: Number(x.inf) }), 'Aviso enviado');
  if (x.ver) { sel = Number(x.ver); pintarLista(); pintarDetalle(); if (innerWidth < 940) scrollTo(0, 0); }
  if ('volver' in x) { if (vista() === 'empresas') { selE = null; pintarEmps(); pintarEmp(); } else { sel = null; pintarLista(); pintarDetalle(); } }
  const c = ee && ee.candidatos.find((k) => k.id === sel);
  const rev = (estado, motivo) => hacer(async () => { const r = await api('POST', 'entrevistas/revisar', { id: c.id, version: c.version, estado, motivo }); toast(r.enviado ? (estado === 'aprobado' ? 'Perfil aprobado. Le hemos avisado por correo.' : 'Cambios pedidos por correo') : 'Guardado, pero el correo no ha salido.', !r.enviado); return r; });
  if (x.rev === 'aprobado') { b.disabled = true; const sig = filtrados().find((k) => k.estado === 'pendiente' && k.id !== c.id); if (sig) sel = sig.id; await rev('aprobado'); }
  if (x.rev === 'cambios') dialogo(`<h2>Pedir cambios</h2><div class="c"><label>Qué tiene que corregir ${esc(c.nombre)}<textarea name="motivo" required maxlength="600" style="margin-top:6px"></textarea></label><small>Lo recibirá por correo.</small></div><div class="fila"><button type="button" class="b s" data-cerrar>Cancelar</button><button class="b">Pedir cambios</button></div>`, (f) => rev('cambios', f.motivo));
  if (x.delc && confirm('¿Eliminar el perfil y el CV? No se puede deshacer.')) { sel = null; hacer(() => api('DELETE', 'entrevistas/candidato?id=' + x.delc), 'Perfil eliminado'); }
  if (x.emp) { selE = Number(x.emp); pintarEmps(); pintarEmp(); if (innerWidth < 940) scrollTo(0, 0); }
  if (x.acc && (!x.ya || confirm('El acceso anterior dejará de funcionar. ¿Enviar uno nuevo?'))) avisoAcceso(await hacer(() => api('POST', 'entrevistas/empresa/acceso', { id: Number(x.acc) })));
  if (x.dele && confirm('¿Eliminar la empresa? Se pierde su selección y deja de tener acceso.')) { selE = null; hacer(() => api('DELETE', 'entrevistas/empresa?id=' + x.dele), 'Empresa eliminada'); }
  if (b.id === 'copiar') navigator.clipboard.writeText(listaIns().map((r) => r.email).join('; ')).then(() => toast('Correos copiados. Ponlos en copia oculta.'), () => toast('No se han podido copiar.', true));
  if (x.deli && confirm(`¿Eliminar la inscripción de ${x.deli}? No se puede deshacer.`)) hacer(() => api('DELETE', 'inscrito?email=' + encodeURIComponent(x.deli)), 'Inscripción eliminada');
  if (x.delu && confirm(`¿Eliminar la cuenta ${x.delu}?`)) hacer(() => api('DELETE', 'usuarios?u=' + encodeURIComponent(x.delu)), 'Cuenta eliminada');
  if (b.id === 'gen') { const abc = 'abcdefghijkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789'; $('pas').value = Array.from(crypto.getRandomValues(new Uint32Array(14)), (n) => abc[n % abc.length]).join(''); }
  if (b.id === 'nuevaEd') dialogo(`<h2>Nueva edición</h2>${campoEd()}<p class="gris peq">Se crea sin activar. Los datos de cada edición van por separado.</p><div class="fila"><button type="button" class="b s" data-cerrar>Cancelar</button><button class="b">Crear edición</button></div>`, async (f) => { const r = await hacer(() => api('POST', 'entrevistas/edicion', f), 'Edición creada'); if (r) { edSel = r.id; cargar(); } return r; });
});
// entrada leida con la camara del movil: /admin/?c=codigo#entrada
const cod = /[?&]c=([a-f0-9]{20})/.exec(location.search);
if (cod) history.replaceState(null, '', location.pathname + '#entrada');
addEventListener('hashchange', () => { buscar = ''; sel = selE = null; pintar(); });
cargar().then(() => { if (cod) registrar({ codigo: cod[1] }); });
