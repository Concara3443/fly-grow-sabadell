const api = crearApi('/admin/api/');
const app = $('app');
let dentro = false, enc = null, ho = null, en = null, co = null, cam = null, ultimo = '';
let d = { inscritos: [], empresas: [], referidos: [] }, ee = null, cu = { usuarios: [] }, edSel = '', sel = null, buscar = '', filEst = '', filEmp = '', selE = null;
const EST = { borrador: 'Sin enviar', pendiente: 'Por revisar', aprobado: 'Aprobado', cambios: 'Cambios pedidos' };
const pend = () => (ee ? ee.candidatos.filter((c) => c.estado === 'pendiente').length : 0);
const inscrito = (email) => d.inscritos.some((r) => r.email.trim().toLowerCase() === email.toLowerCase());
const hoyIso = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Madrid' }).format(new Date());
const nuevas = () => (ee ? ee.empresas.filter((e) => e.estado === 'solicitud').length : 0);
const EEMP = { solicitud: 'Solicitud nueva', hablando: 'En conversación', confirmada: 'Confirmada', descartada: 'Descartada' };
const CEMP = { solicitud: 'pendiente', hablando: '', confirmada: 'aprobado', descartada: 'cambios' };
const PAQ = ['Despegue', 'Conexión', 'Altitud', 'Primera Clase', 'Por decidir'];
const vistas = () => [['resumen', 'Resumen'], ['perfiles', 'Perfiles', pend()], ['empresas', 'Empresas', nuevas()], ['horario', 'Horario'], ...(en && en.qr !== 'no' ? [['entrada', en.qr === 'entrada' ? 'Entrada' : 'Identificar']] : []), ['inscritos', 'Inscritos'], ['encuesta', 'Encuesta'], ['correo', 'Correo'], ['avisos', 'Avisos'], ['ajustes', 'Ajustes']];
const vista = () => (location.hash.startsWith('#informe-') ? 'informe' : vistas().some((v) => v[0] === location.hash.slice(1)) ? location.hash.slice(1) : 'resumen');
const tabla = (cols, filas, vacio) => (filas.length ? `<div class="tw" tabindex="0"><table><thead><tr>${cols.map((c) => `<th>${c || '<span class="vh">Acciones</span>'}</th>`).join('')}</tr></thead><tbody>${filas.join('')}</tbody></table></div>` : `<p class="vacio">${vacio}</p>`);
const sinEe = '<div class="blo"><p class="vacio"><b>Las entrevistas no están disponibles</b>No se ha podido conectar con la base de datos.</p></div>';
// junta "Gestió Aeronàutica", "gestion aeronautica UAB"... en una sola linea
const grado = (u) => (/gesti\S* aero/.test(plano(u)) ? 'Gestió Aeronàutica' : u.trim());

const TIPOENC = { nota: 'Nota del 1 al 5', opcion: 'Elegir una opción', empresa: 'Elegir una empresa confirmada', texto: 'Texto libre' };
function resultados() {
  const R = enc.respuestas;
  return enc.preguntas.map((p) => {
    const l = R.map((x) => x[p.id]).filter((x) => x !== undefined);
    if (!l.length) return `<section class="blo"><header><h2>${esc(p.es)}</h2></header><p class="vacio">Sin respuestas.</p></section>`;
    if (p.tipo === 'texto') return `<section class="blo"><header><h2>${esc(p.es)}</h2></header><div class="ayuda"><details><summary>${l.length} respuestas</summary>${l.map((x) => `<p>${esc(x)}</p>`).join('')}</details></div></section>`;
    const cuenta = new Map(); l.forEach((x) => cuenta.set(x, (cuenta.get(x) || 0) + 1));
    const filas = p.tipo === 'nota' ? [5, 4, 3, 2, 1].map((n) => ({ k: n, n: cuenta.get(n) || 0 })) : p.tipo === 'opcion' ? p.ops_es.map((o, i) => ({ k: o, n: cuenta.get(i) || 0 })) : [...cuenta].map(([k, n]) => ({ k, n })).sort((a, b) => b.n - a.n);
    return barras(`${esc(p.es)}${p.tipo === 'nota' ? `, media ${(l.reduce((a, b) => a + b, 0) / l.length).toFixed(1)}` : ''}`, filas);
  }).join('');
}
const filaEnc = (p, i, n) => `<div class="rep" data-preg="${esc(p.id || '')}"><div class="g2"><div class="c ancho"><label>Pregunta ${i + 1}<input data-p="es" maxlength="160" required value="${esc(p.es)}" style="margin-top:6px"></label></div><div class="c ancho"><label>En catalán (opcional)<input data-p="ca" maxlength="160" value="${esc(p.ca)}" style="margin-top:6px"></label></div>
  <div class="c"><label>Tipo<select data-p="tipo" style="margin-top:6px">${Object.entries(TIPOENC).map(([k, t]) => `<option value="${k}" ${k === p.tipo ? 'selected' : ''}>${t}</option>`).join('')}</select></label></div><div class="c" style="align-content:end"><label class="chk"><input type="checkbox" data-p="obligatoria" ${p.obligatoria ? 'checked' : ''}><span>Obligatoria</span></label></div>
  <div class="c" data-ops ${p.tipo === 'opcion' ? '' : 'hidden'}><label>Opciones, una por línea<textarea data-p="ops_es" rows="4" style="margin-top:6px">${esc((p.ops_es || []).join('\n'))}</textarea></label></div><div class="c" data-ops ${p.tipo === 'opcion' ? '' : 'hidden'}><label>Opciones en catalán, en el mismo orden (opcional)<textarea data-p="ops_ca" rows="4" style="margin-top:6px">${esc((p.ops_ca || []).join('\n'))}</textarea></label></div></div>
  <div class="fila"><button type="button" class="b s p" data-mueve="${i},-1" ${i ? '' : 'disabled'}>Subir</button><button type="button" class="b s p" data-mueve="${i},1" ${i < n - 1 ? '' : 'disabled'}>Bajar</button><button type="button" class="b r p" data-quitap="${i}">Quitar</button></div></div>`;
// lo escrito en el editor
const leerEnc = () => [...document.querySelectorAll('[data-preg]')].map((d) => { const v = (k) => d.querySelector(`[data-p=${k}]`), li = (k) => v(k).value.split('\n').map((x) => x.trim()).filter(Boolean); return { id: d.dataset.preg, es: v('es').value.trim(), ca: v('ca').value.trim(), tipo: v('tipo').value, obligatoria: v('obligatoria').checked, ops_es: li('ops_es'), ops_ca: li('ops_ca') }; });
const pintarPreg = (l) => { $('preguntas').innerHTML = l.map((p, i) => filaEnc(p, i, l.length)).join(''); };
function vEncuesta() {
  if (!enc) return sinEe;
  const n = enc.respuestas.length;
  return `<div class="tit"><h2>${n === 1 ? '1 respuesta' : `${n} respuestas`}</h2>${n ? `<a class="b s p" href="/admin/api/entrevistas/encuesta/excel${edSel ? `?ed=${edSel}` : ''}">Descargar Excel</a>` : ''}</div>${n ? resultados() : '<div class="blo"><p class="vacio">Los resultados aparecen aquí.</p></div>'}
  <form id="fEnc" style="margin-top:26px" class="blo"><header><h2>Preguntas</h2><span class="e ${enc.abierta ? 'aprobado' : ''}">${enc.abierta ? 'Abierta' : 'Cerrada'}</span></header><div class="in"><div class="c" style="margin-bottom:18px"><label for="x-est">Cuándo se puede responder</label><select id="x-est">${[['auto', 'Automático: desde el día después del congreso, durante 30 días'], ['abierta', 'Abierta ahora'], ['cerrada', 'Cerrada']].map(([k, t]) => `<option value="${k}" ${k === enc.estado ? 'selected' : ''}>${t}</option>`).join('')}</select></div>
  <div id="preguntas">${enc.preguntas.map((p, i) => filaEnc(p, i, enc.preguntas.length)).join('')}</div>
  <div class="fila" style="margin-top:18px"><button class="b">Guardar encuesta</button><button type="button" class="b s" id="masPreg">Añadir pregunta</button><a class="b s" href="${esc(enc.enlace)}?previa=1" target="_blank" rel="noopener">Ver cómo queda</a></div>
  <p class="gris peq nota">Es anónima. Hasta 20 preguntas. Ver cómo queda enseña lo último guardado y no deja enviar. ${n ? 'Ya hay respuestas: puedes cambiar textos, pero no el tipo ni las opciones. Quitar una pregunta oculta sus respuestas.' : 'Cuando haya respuestas solo se podrán cambiar los textos.'} Enlace para compartir: <a href="${esc(enc.enlace)}">${esc(enc.enlace.replace(/^https:\/\//, ''))}</a></p></div></form>`;
}
function vResumen() {
  const i = d.inscritos, hoy = new Date().toDateString(), n = {};
  i.forEach((r) => { const k = grado(r.uni); n[k] = (n[k] || 0) + 1; });
  const tareas = ee ? [[pend(), 'Perfiles por revisar', 'perfiles'], [nuevas(), 'Solicitudes de empresa sin responder', 'empresas'], [ee.empresas.filter((e) => e.estado === 'confirmada' && !e.enlace_en).length, 'Empresas confirmadas sin acceso enviado', 'empresas'], [ee.empresas.filter((e) => e.estado === 'confirmada' && preparativos(e).some((x) => !x[1])).length, 'Empresas con preparativos sin completar', 'empresas']].filter((t) => t[0]) : [];
  return `<section class="blo"><header><h2>Pendiente</h2></header>${tareas.length ? `<ul class="pend">${tareas.map(([k, t, v]) => `<li><a href="#${v}"><span>${t}</span><b>${k}</b></a></li>`).join('')}</ul>` : '<p class="vacio">Nada pendiente.</p>'}</section>
  <section class="blo"><header><h2>Congreso</h2></header><div class="kv"><div><b>${i.length}</b>inscritos</div><div><b>${i.filter((r) => new Date(r.fecha).toDateString() === hoy).length}</b>hoy</div>${en && en.dentro.length ? `<div><b>${en.dentro.length}</b>asistentes</div>` : ''}<div><b>${ee ? ee.empresas.filter((e) => e.estado === 'confirmada').length : 0}</b>empresas confirmadas</div></div></section>
  ${ee ? `<section class="blo"><header><h2>Entrevistas</h2></header><div class="kv"><div><b>${ee.candidatos.length}</b>perfiles</div><div><b>${ee.candidatos.filter((c) => c.estado === 'aprobado').length}</b>aprobados</div><div><b>${ee.empresas.filter((e) => e.entrevistas).length}</b>empresas con entrevistas</div><div><b>${ee.empresas.reduce((a, e) => a + e.marcas, 0)}</b>entrevistas pedidas</div></div></section>` : sinEe}
  <section class="blo"><header><h2>Inscritos por titulación</h2></header>${tabla(['Titulación', 'Inscritos'], Object.entries(n).sort((a, b) => b[1] - a[1]).map(([k, v]) => `<tr><td>${esc(k)}</td><td class="n">${v}</td></tr>`), 'Sin inscritos.')}</section>
  <section class="blo"><header><h2>Invitaciones</h2><span class="gris peq">Con tres o más entran en el sorteo</span></header>${tabla(['Nombre', 'Correo', 'Invitados', 'Sorteo'], d.referidos.map((r) => `<tr><td>${esc(r.nombre)}</td><td>${esc(r.email)}</td><td class="n">${r.invitados}</td><td>${r.invitados >= 3 ? 'Sí' : 'No'}</td></tr>`), 'Nadie ha invitado a nadie.')}</section>
  <section class="blo"><header><h2>Direcciones</h2></header><div class="in"><dl class="dat" style="margin:0"><dt>Estudiantes</dt><dd>${enlaceDe('estudiantes.flyandgrow.es')}</dd><dt>Empresas</dt><dd>${enlaceDe('empresas.flyandgrow.es')}</dd><dt>Vender paquetes</dt><dd>${enlaceDe('flyandgrow.es/empresas')}</dd><dt>Equipo</dt><dd>${enlaceDe('equipo.flyandgrow.es')}</dd></dl></div></section>`;
}
const filtrados = () => ee.candidatos.filter((c) => (!filEst || c.estado === filEst) && (!buscar || plano(`${c.nombre} ${c.email} ${c.grado}`).includes(plano(buscar))))
  .sort((a, b) => (b.estado === 'pendiente') - (a.estado === 'pendiente'));
function vPerfiles() {
  if (!ee) return sinEe;
  return `<div class="filtros"><input type="search" class="busq" id="buscar" placeholder="Buscar" aria-label="Buscar" value="${esc(buscar)}"><select class="busq" id="filEst" aria-label="Estado"><option value="">Todos los estados</option>${Object.entries(EST).map(([k, t]) => `<option value="${k}" ${filEst === k ? 'selected' : ''}>${t}</option>`).join('')}</select><a class="b s" href="/admin/api/entrevistas/excel?tipo=perfiles&ed=${ee.edicion.id}" style="flex:0 0 auto">Descargar Excel</a></div><p class="gris peq nota">Mira que sea una persona real, que el CV se abra y sea suyo, y que no lleve bromas ni el DNI. Abrir el CV queda registrado y el estudiante lo ve. Aprobado, lo ven las empresas que ha elegido y no se le envía correo. Si cambia algo, vuelve a revisión y dejan de verlo. El Excel lleva todos los perfiles y el horario.</p><div class="md" id="md"><ul class="md-l" id="lista"></ul><div class="md-d" id="det"></div></div>`;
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
    ${ok && c.estado !== 'aprobado' ? `<button type="button" class="b v" data-rev="aprobado">Aprobar</button>` : ''}${ok && c.estado !== 'cambios' ? '<button type="button" class="b s" data-rev="cambios">Pedir cambios</button>' : ''}${c.cv_en ? `<button type="button" class="b s" data-tapar="${c.id}">Tapar partes del CV</button>` : ''}<button type="button" class="b r" data-delc="${c.id}">Eliminar</button></div><p class="gris peq nota">${ok && c.estado !== 'cambios' ? 'Pedir cambios le manda un correo con lo que escribas y deja de verse hasta que lo corrija. ' : ''}${c.cv_en ? 'Tapar partes del CV borra de verdad lo que marques (por ejemplo el DNI). ' : ''}Eliminar borra el perfil y el CV, sin avisarle.</p>
    ${c.estado === 'cambios' ? `<div class="aviso cambios"><b>Cambios pedidos</b><p>${esc(c.motivo)}</p></div>` : ''}${c.revisado_en ? `<p class="gris peq">Última revisión de ${esc(c.revisado_por || 'la organización')}, ${esc(cuando(c.revisado_en))}</p>` : ''}`)
    + `<dl class="dat"><dt>Congreso</dt><dd>${inscrito(c.email) ? 'Inscrito' : 'No está inscrito'}</dd>${c.li ? '<dt>LinkedIn</dt><dd>Cuenta conectada</dd>' : ''}<dt>Elige</dt><dd>${esc((c.elige || 'Ninguna empresa').replace(/\n/g, ', '))}</dd><dt>Le eligen</dt><dd>${esc((c.elegido || 'Ninguna empresa').replace(/\n/g, ', '))}</dd></dl><div class="cv" id="cajaCv">${c.cv_en ? '' : 'Sin CV'}</div>`;
  if (c.cv_en) verCv($('cajaCv'), () => api('GET', 'entrevistas/cv?id=' + c.id), nombreCv(c));
}
const NOMPREP = { asistentes: 'Asistentes', telefono: 'Teléfono', corriente: 'Corriente', stand: 'Trae al stand', ponencia: 'Ponencia', ponente: 'Ponente', resumen: 'Resumen', entrevistadores: 'Entrevistan', notas: 'Otras necesidades' };
const datosPrep = (e) => { const l = logisticaDe(e), k = Object.keys(NOMPREP).filter((x) => l[x]); return k.length ? `<dl class="dat">${k.map((x) => `<dt>${NOMPREP[x]}</dt><dd>${esc(l[x] === 'si' ? 'Sí' : l[x])}</dd>`).join('')}</dl>` : ''; };
function vEmpresas() {
  if (!ee) return sinEe;
  return `<div class="filtros"><input type="search" class="busq" id="buscar" placeholder="Buscar" aria-label="Buscar" value="${esc(buscar)}"><select class="busq" id="filEmp" aria-label="Estado"><option value="">Todas</option>${Object.entries(EEMP).map(([k, t]) => `<option value="${k}" ${filEmp === k ? 'selected' : ''}>${t}</option>`).join('')}<option value="ee" ${filEmp === 'ee' ? 'selected' : ''}>Con entrevistas</option></select><button type="button" class="b" data-emp="0" style="flex:0 0 auto">Añadir empresa</button><a class="b s" href="/admin/api/entrevistas/excel?tipo=empresas&ed=${ee.edicion.id}" style="flex:0 0 auto">Descargar Excel</a></div><p class="gris peq nota">Las solicitudes de la web entran solas. Añadir empresa es para las que llegan por otra vía; no les manda nada. El Excel lleva todas y sus preparativos.</p><div class="md" id="md"><ul class="md-l" id="lista"></ul><div class="md-d" id="det"></div></div>`;
}
const emps = () => ee.empresas.filter((e) => (!filEmp || (filEmp === 'ee' ? e.entrevistas : e.estado === filEmp)) && (!buscar || plano(`${e.nombre} ${e.email} ${e.contacto}`).includes(plano(buscar))));
function pintarEmps() {
  $('lista').innerHTML = emps().map((e) => `<li><button type="button" data-emp="${e.id}" ${selE === e.id ? 'aria-current="true"' : ''}><b>${esc(e.nombre)}<span class="e ${CEMP[e.estado]}">${EEMP[e.estado]}</span></b><small>${esc([e.paquete, e.entrevistas ? 'con entrevistas' : ''].filter(Boolean).join(', '))}</small></button></li>`).join('') || `<li><p class="vacio">${ee.empresas.length ? 'Ninguna empresa con estos filtros.' : 'Aún no hay empresas. Las solicitudes de la web aparecen aquí.'}</p></li>`;
}
function pintarEmp() {
  const e = selE === 0 ? { estado: 'hablando', paquete: 'Por decidir', nombre: '', lang: 'es' } : ee.empresas.find((x) => x.id === selE);
  $('md').classList.toggle('ab', !!e);
  if (!e) { $('det').innerHTML = `<p class="vacio">${ee.empresas.length ? 'Elige una empresa de la lista.' : ''}</p>`; return; }
  const pide = ee.candidatos.filter((c) => (c.elegido || '').split('\n').includes(e.nombre));
  const acc = !e.id || e.estado !== 'confirmada' ? 'Cuando esté confirmada podrás enviarle el acceso.' : e.aceptado_en ? `Ha entrado. La han elegido ${e.candidatos} estudiantes y quiere entrevistar a ${e.marcas}.` : e.enlace_en ? `Acceso enviado el ${cuando(e.enlace_en)}. ${e.entrevistas ? 'Todavía no ha aceptado las condiciones de los CV.' : ''}` : 'Aún no se le ha enviado el acceso.';
  $('det').innerHTML = `<button type="button" class="b s p volver" data-volver>Volver a la lista</button><h2 style="margin-bottom:16px">${e.id ? esc(e.nombre) : 'Nueva empresa'}</h2>
  ${e.mensaje ? `<div class="aviso"><b>Mensaje desde la web, ${esc(cuando(e.creado_en))}</b><p>${esc(e.mensaje)}</p></div>` : ''}
  <form id="fEmp" ${e.id ? '' : 'data-nueva'}><fieldset class="grupo"><h3>Contacto</h3><p class="gris peq">Solo lo ve la organización.</p><div class="g2">
    <div class="c"><label for="x-nombre">Nombre de la empresa</label><input id="x-nombre" name="nombre" required maxlength="120" value="${esc(e.nombre)}" data-prev></div>
    <div class="c"><label for="x-contacto">Persona de contacto</label><input id="x-contacto" name="contacto" maxlength="120" value="${esc(e.contacto)}"></div>
    <div class="c"><label for="x-email">Correo de contacto</label><input type="email" id="x-email" name="email" required maxlength="200" value="${esc(e.email)}"><small>Aquí recibe el acceso al panel de empresas.</small></div>
    <div class="c"><label for="x-lang">Idioma de los correos</label><select id="x-lang" name="lang"><option value="es">Castellano</option><option value="ca" ${e.lang === 'ca' ? 'selected' : ''}>Català</option></select></div></div></fieldset>
  <fieldset class="grupo"><h3>Participación</h3><p class="gris peq">La empresa ve su paquete. Las notas solo las ve la organización.</p><div class="g2">
    <div class="c"><label for="x-estado">En qué punto está</label><select id="x-estado" name="estado">${Object.entries(EEMP).map(([k, t]) => `<option value="${k}" ${k === e.estado ? 'selected' : ''}>${t}</option>`).join('')}</select><small>Solo Confirmada puede entrar en su panel. Si la quitas de confirmada, sale también de las entrevistas y pierde sus horas.</small></div>
    <div class="c"><label for="x-paquete">Paquete contratado o pedido</label><select id="x-paquete" name="paquete"><option value="">Ninguno</option>${PAQ.map((k) => `<option ${k === e.paquete ? 'selected' : ''}>${k}</option>`).join('')}</select><small>Conexión y Primera Clase incluyen entrevistas.</small></div>
<div class="c ancho"><label for="x-notas">Notas internas</label><textarea id="x-notas" name="notas" maxlength="2000">${esc(e.notas)}</textarea><small>Quién la lleva y qué falta.</small></div></div></fieldset>
  <fieldset class="grupo"><h3>Entrevistas</h3><p class="gris peq">Al activarlo, los estudiantes ven la empresa y pueden elegirla.</p><div class="c" style="margin-bottom:18px"><label class="chk"><input type="checkbox" name="entrevistas" ${e.entrevistas ? 'checked' : ''}><span>Participa en las entrevistas</span></label></div><div class="g2">
    <div class="c"><label for="x-mesas">Mesas de entrevistas</label><input type="number" id="x-mesas" name="mesas" min="1" max="10" value="${e.mesas || 1}"><small>Cuántas personas entrevistan a la vez. Se pone sola según quién marque la empresa, hasta que haya horario.</small></div><div class="c"><label for="x-aula">Aula (opcional)</label><input id="x-aula" name="aula" maxlength="80" value="${esc(e.aula)}"><small>Vacía, usa la general de Horario.</small></div><div class="c ancho"><label for="x-descripcion">Presentación de la empresa</label><textarea id="x-descripcion" name="descripcion" maxlength="600" data-prev>${esc(e.descripcion)}</textarea><small>Qué hace y dónde. Puedes dejarlo vacío, la empresa lo rellena desde su panel.</small></div>
    <div class="c ancho"><label for="x-oferta">Qué puestos o prácticas ofrece</label><textarea id="x-oferta" name="oferta" maxlength="600" data-prev>${esc(e.oferta)}</textarea><small>Por ejemplo, «Prácticas de verano en operaciones, inglés B2».</small></div>
    <div class="c ancho"><label for="x-web">Página web</label><input type="url" id="x-web" name="web" maxlength="200" placeholder="https://" value="${esc(e.web)}" data-prev></div>
    <div class="ancho"><h3 style="margin-bottom:8px">Así la ven los estudiantes</h3><div class="previa" id="previa">${fichaEmpresaHtml(e)}</div></div></div></fieldset>
  <div class="fila">${e.id ? '<span class="gris peq" id="auto-a" role="status">Se guarda solo al cambiar cada campo</span>' : '<button class="b">Añadir empresa</button>'}${e.id ? `<button type="button" class="b r" data-dele="${e.id}">Eliminar</button>` : ''}</div>${e.id ? '<p class="gris peq nota">Eliminar borra la ficha, su selección y sus horas. Si solo no participa, ponla en Descartada.</p>' : '<p class="gris peq nota">Se crea la ficha. No se le envía nada.</p>'}</form>
  <section style="margin-top:26px;padding-top:20px;border-top:1px solid var(--linea)"><h3>Panel de la empresa</h3><p style="margin:4px 0 12px">${esc(acc)}</p>${e.id && e.estado === 'confirmada' ? `<button type="button" class="b s" data-acc="${e.id}" data-ya="${e.enlace_en ? 1 : ''}">${e.enlace_en ? 'Enviar un acceso nuevo' : 'Enviar acceso por correo'}</button> <button type="button" class="b s" data-abrir="${e.id}">Abrir su panel</button><p class="gris peq nota" style="margin-top:8px">Enviar acceso le manda un correo con su enlace y corta los anteriores. Si lo pierde, también puede pedirlo en ${enlaceDe('empresas.flyandgrow.es')} con su correo de contacto. Abrir su panel te deja entrar a ti durante 2 horas, sin que le llegue nada, para completar o editar lo que haga falta. Todo menos aceptar las condiciones de los CV.</p>` : ''}
  ${e.id && e.estado === 'confirmada' ? `<h3 class="sec">Preparativos</h3><p class="gris peq">Los rellena la empresa en su panel. Si no lo hace, ábrelo y complétalos tú.</p>${listaPrep(e)}${datosPrep(e)}${e.logo_en ? `<div class="fila" style="margin-top:12px"><a class="b s p" href="/admin/api/entrevistas/logo?id=${e.id}">Descargar logo</a></div>` : ''}` : ''}
  ${e.id && e.estado === 'confirmada' ? `<h3 class="sec">Informe</h3><div class="fila" style="margin-top:8px"><a class="b s p" href="#informe-${e.id}">Ver informe</a>${hoyIso() > ee.edicion.fecha ? `<button type="button" class="b s p" data-inf="${e.id}">Enviar informe por correo</button>` : ''}</div><p class="gris peq" style="margin-top:8px">Resumen de asistencia y entrevistas. ${hoyIso() > ee.edicion.fecha ? 'El correo le avisa de que ya puede verlo en su panel.' : 'La empresa lo verá en su panel desde el día siguiente al congreso, y entonces podrás avisarla por correo.'}</p>` : ''}
  ${pide.length ? `<h3 class="sec">Quiere entrevistar a</h3><ul class="curr">${pide.map((c) => `<li>${esc(c.nombre)}<small>${esc(c.email)}</small></li>`).join('')}</ul>` : ''}</section>`;
}
let filIns = '';
const asistio = (email) => !!en && en.dentro.some((x) => x.email === email.trim().toLowerCase());
const conPerfil = () => new Set((ee ? ee.candidatos : []).map((c) => c.email.toLowerCase()));
const listaIns = () => { const cp = conPerfil(); return d.inscritos.slice().reverse().filter((r) => (!filIns || (r.speedcheck && (filIns === 'si' || !cp.has(r.email.toLowerCase())))) && (!buscar || plano(`${r.nombre} ${r.email} ${r.uni}`).includes(plano(buscar)))); };
const filasIns = () => listaIns().map((r) => `<tr><td class="no gris">${esc(cuando(r.fecha))}</td><td>${esc(r.nombre)}</td><td><a href="mailto:${esc(r.email)}">${esc(r.email)}</a></td><td>${esc(r.uni)}</td><td>${r.speedcheck ? (conPerfil().has(r.email.toLowerCase()) ? 'Con perfil' : 'Sin perfil') : 'No'}</td><td class="ac"><button type="button" class="b ${asistio(r.email) ? 'v' : 's'} p" data-asis="${esc(r.email)}" aria-pressed="${asistio(r.email)}">Asistió</button> <button type="button" class="b r p" data-deli="${esc(r.email)}">Eliminar</button></td></tr>`);
const tIns = () => tabla(['Fecha', 'Nombre', 'Correo', 'Universidad y grado', 'Entrevistas', ''], filasIns(), 'Sin resultados.');
const vInscritos = () => `<div class="filtros"><input type="search" class="busq" id="buscar" placeholder="Buscar" aria-label="Buscar" value="${esc(buscar)}"><select class="busq" id="filIns" aria-label="Filtro"><option value="">Todos</option><option value="si" ${filIns === 'si' ? 'selected' : ''}>Quieren entrevistas</option><option value="falta" ${filIns === 'falta' ? 'selected' : ''}>Quieren entrevistas y no tienen perfil</option></select><button type="button" class="b s" id="copiar" style="flex:0 0 auto">Copiar correos</button></div><p class="gris peq nota">Copiar correos copia los de la lista que ves, para pegarlos en copia oculta. Asistió da derecho al certificado, que se descarga desde el día del congreso. Eliminar borra la inscripción; su perfil de entrevistas se borra en Perfiles.</p><section class="blo"><header><h2>${d.inscritos.length} inscritos</h2>${ee ? '<a class="b s p" href="/admin/api/entrevistas/excel?tipo=inscritos">Descargar Excel</a>' : ''}</header><div id="tins">${tIns()}</div></section>`;
function vCorreo() {
  if (!co) return '<div class="blo"><p class="vacio">No se ha podido cargar el correo.</p></div>';
  return `<div class="g2c"><form id="fCorreo" class="blo"><div class="in" style="display:grid;gap:18px">
  <div class="c"><label for="de">Desde</label><select id="de">${Object.entries(co.remitentes).map(([k, v]) => `<option value="${k}">${esc(v.replace(/^.*<|>$/g, ''))}</option>`).join('')}</select><small>Quien lo reciba verá «Fly & Grow Sabadell» y esta dirección.</small></div>
  <div class="c"><label for="responder">Las respuestas llegan a</label><select id="responder">${co.respuestas.map((x) => `<option>${esc(x)}</option>`).join('')}</select><small>Lo que escriban a contacto@ nos llega reenviado.</small></div>
  <div class="c"><label for="to">Para</label><input type="email" id="to" required></div><div class="c"><label for="subject">Asunto</label><input id="subject" required maxlength="200"></div>
  <div class="c"><div class="fila" style="justify-content:space-between;margin-bottom:8px"><label for="mensaje" style="margin:0">Mensaje</label><div class="seg"><label><input type="radio" name="formato" value="texto" checked><span>Texto</span></label><label><input type="radio" name="formato" value="html"><span>HTML</span></label></div></div><textarea id="mensaje" required maxlength="60000" rows="12"></textarea></div>
  <div class="c"><label class="chk"><input type="checkbox" id="diseno" checked><span>Con el diseño del congreso (logo, foto y pie)</span></label></div>
  <div><button class="b">Enviar correo</button><p class="gris peq nota">Sale al momento y a una sola dirección. Los automáticos (confirmación, acceso, cambios, cierre, empresas, recordatorio y encuesta) salen solos desde inscripciones@flyandgrow.es.</p></div></div></form>
  <section class="blo"><header><h2>Así se verá</h2></header><div class="in"><iframe class="vista" id="vistaC" title="Vista previa" sandbox="allow-same-origin"></iframe></div></section></div>`;
}
const datosCorreo = () => ({ to: $('to').value, subject: $('subject').value, mensaje: $('mensaje').value, de: $('de').value, responder: $('responder').value, formato: document.querySelector('[name=formato]:checked').value, diseno: $('diseno').checked });
let relojP;
function previa() { clearTimeout(relojP); relojP = setTimeout(async () => { if (!$('vistaC')) return; const x = datosCorreo(); try { const r = await api('POST', 'correo/vista', { ...x, subject: x.subject || 'Asunto', mensaje: x.mensaje || 'Mensaje' }); const v = $('vistaC'); if (v) { v.onload = () => { const alto = () => { try { v.style.height = `${Math.max(320, v.contentDocument.documentElement.scrollHeight)}px`; } catch {} }; alto(); v.contentDocument?.querySelectorAll('img').forEach((i) => { i.onload = alto; }); }; v.srcdoc = r.html; } } catch {} }, 300); }

let av = null;
function vAvisos() {
  if (!av) { api('GET', 'entrevistas/avisos').then((x) => { av = x; if (vista() === 'avisos') pintar(); }, () => toast('No se han podido cargar los avisos.', true)); return '<p class="vacio">Cargando</p>'; }
  const copia = (t, v) => `<dt>${t}</dt><dd><code>${esc(v)}</code> <button type="button" class="b s p" data-copia="${esc(v)}">Copiar</button></dd>`;
  return `<section class="blo"><header><h2>1. Instala la app ntfy</h2></header><div class="in"><p><a href="https://play.google.com/store/apps/details?id=io.heckel.ntfy" target="_blank" rel="noopener">Android</a> o <a href="https://apps.apple.com/app/ntfy/id1625396347" target="_blank" rel="noopener">iPhone</a>. Es gratis y no hay que crear ninguna cuenta.</p></div></section>
  <section class="blo"><header><h2>2. Pon la cuenta, una sola vez</h2></header><div class="in"><p style="margin-bottom:14px">En la app, Ajustes. En Android, «Gestionar usuarios» y «Añadir usuario» (Manage users, Add user). En iPhone, el apartado «Users». Copia estos tres datos:</p><dl class="dat">${copia('Servidor', av.servidor)}${copia('Usuario', av.usuario)}${av.clave ? copia('Contraseña', av.clave) : ''}</dl><p class="gris peq">La cuenta es de toda la organización y solo permite leer.</p></div></section>
  <section class="blo"><header><h2>3. Elige qué avisos quieres</h2></header><div class="in"><p style="margin-bottom:8px"><b>Android.</b> ${matchMedia('(max-width:720px)').matches ? 'Pulsa Suscribirme' : 'Lee el código con la cámara'} en cada uno.</p><p style="margin-bottom:16px"><b>iPhone.</b> Pulsa el más, escribe el nombre en Topic, marca «Use another server», escribe el servidor y pulsa Subscribe.</p><div class="avs">${av.temas.map((t) => `<div><img src="${t.qr}" width="150" height="150" alt="Código para ${esc(t.tema)}"><b>${esc(t.tema)}</b><span class="gris peq">${esc(t.texto)}</span><div class="fila"><a class="b p" href="${esc(t.enlace)}">Suscribirme</a><button type="button" class="b s p" data-copia="${esc(t.tema)}">Copiar nombre</button></div></div>`).join('')}</div></div></section>
  <section class="blo"><header><h2>Abrir esta página en el móvil</h2></header><div class="in fila"><img src="${av.pagina}" width="150" height="150" alt="Código de esta página"><p class="gris">Hay que entrar con tu usuario del panel.</p></div></section>`;
}
function vHorario() {
  const e = ho.edicion, sin = ho.pedidas.filter((p) => !ho.turnos.some((t) => t.empresa_id === p.empresa_id && t.candidato_id === p.candidato_id));
  const celda = (m, n, h) => {
    const t = ho.turnos.find((x) => x.empresa_id === m.id && x.mesa === n && x.inicio === h);
    const ops = ho.pedidas.filter((p) => p.empresa_id === m.id);
    if (t && !ops.some((p) => p.candidato_id === t.candidato_id)) ops.push(t);
    return `<td><select data-hueco="${m.id}|${n}|${h}" aria-label="${esc(m.nombre)}, mesa ${n}, ${h}" ${t && t.estado !== 'prevista' ? 'disabled' : ''}><option value="">Libre</option>${ops.map((p) => `<option value="${p.candidato_id}" ${t && t.candidato_id === p.candidato_id ? 'selected' : ''}>${esc(p.nombre)}</option>`).join('')}</select>${t ? `<div class="fila"><button type="button" data-te="${t.id}|${t.estado === 'hecha' ? 'prevista' : 'hecha'}" aria-pressed="${t.estado === 'hecha'}">Hecha</button><button type="button" class="aus" data-te="${t.id}|${t.estado === 'ausente' ? 'prevista' : 'ausente'}" aria-pressed="${t.estado === 'ausente'}">No vino</button></div>` : ''}</td>`;
  };
  return `<form id="fHor" class="blo"><header><h2>Franja y publicación</h2><span class="e ${e.horario ? 'aprobado' : ''}">${e.horario ? 'Publicado' : 'Sin publicar'}</span></header><div class="in"><div class="g2" style="grid-template-columns:repeat(auto-fit,minmax(150px,1fr))"><div class="c"><label for="ee_inicio">Empieza</label><input type="time" id="ee_inicio" name="ee_inicio" required value="${esc(e.ee_inicio)}"></div><div class="c"><label for="ee_fin">Acaba</label><input type="time" id="ee_fin" name="ee_fin" required value="${esc(e.ee_fin)}"></div><div class="c"><label for="ee_min">Minutos por entrevista</label><input type="number" id="ee_min" name="ee_min" min="5" max="60" required value="${e.ee_min}"></div><div class="c"><label for="ee_aula">Aula</label><input id="ee_aula" name="ee_aula" maxlength="80" value="${esc(e.ee_aula)}"></div></div>
  <div class="c" style="margin:16px 0"><label class="chk"><input type="checkbox" name="horario" ${e.horario ? 'checked' : ''}><span>Publicar el horario para estudiantes y empresas</span></label></div><div class="fila"><button class="b">Guardar</button><button type="button" class="b s" id="generar">Generar horario</button><button type="button" class="b s" data-imprimir>Imprimir</button></div>
  <ul class="gris peq lis"><li>Guardar aplica la franja, el aula y si está publicado.</li><li>Generar horario reparte todas las entrevistas que han pedido las empresas. Rehace lo previsto y no avisa a nadie.</li><li>Publicado, cada estudiante y cada empresa ve sus horas en su panel.</li><li>Son ${ho.horas.length} huecos por mesa. Las mesas, y el aula si es otra, se ponen en la ficha de cada empresa.</li><li>En cada hueco puedes cambiar a la persona. Hecha y No vino se marcan el día del congreso y salen en el informe.</li></ul></div></form>
  ${sin.length ? `<div class="aviso pendiente"><b>${sin.length === 1 ? '1 entrevista pedida sin hora' : `${sin.length} entrevistas pedidas sin hora`}</b><p>${sin.map((p) => `${esc(p.nombre)} con ${esc((ho.empresas.find((x) => x.id === p.empresa_id) || {}).nombre)}`).join(', ')}</p><p>Para que quepan, añade mesas, alarga la franja, quita minutos o genera otra vez.</p></div>` : ''}
  ${ho.empresas.length ? ho.empresas.map((m) => `<div class="parr"><table><thead><tr><th>${esc(m.nombre)}${m.aula || e.ee_aula ? `, ${esc(m.aula || e.ee_aula)}` : ''}</th>${Array.from({ length: m.mesas }, (x, i) => `<th>Mesa ${i + 1}</th>`).join('')}</tr></thead><tbody>${ho.horas.map((h) => `<tr><td>${h}</td>${Array.from({ length: m.mesas }, (x, i) => celda(m, i + 1, h)).join('')}</tr>`).join('')}</tbody></table></div>`).join('') : '<div class="blo"><p class="vacio">Ninguna empresa participa en las entrevistas todavía.</p></div>'}`;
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
const campoEd = (e = {}) => `<div class="c ancho"><label>Nombre<input name="nombre" required maxlength="80" value="${esc(e.nombre)}" style="margin-top:6px"></label></div>${[['cierre', 'Último día para crear el perfil'], ['elegir', 'Último día para elegir empresas'], ['fecha', 'Día del congreso'], ['borrado', 'Día en que se borra todo']].map(([k, t]) => `<div class="c"><label>${t}<input type="date" name="${k}" required value="${esc(e[k])}" style="margin-top:6px"></label></div>`).join('')}`;
function vAjustes() {
  return `${ee ? `<form class="blo" data-ed="${ee.edicion.id}"><header><h2>${esc(ee.edicion.nombre)}</h2><span class="e ${ee.edicion.activa ? 'aprobado' : ''}">${ee.edicion.activa ? 'Edición activa' : 'No activa'}</span></header><div class="in"><div class="g2">${campoEd(ee.edicion)}<div class="c ancho"><label for="x-qr">Códigos QR</label><select id="x-qr" name="qr"><option value="no">Apagados</option><option value="entrevistas" ${ee.edicion.qr === 'entrevistas' ? 'selected' : ''}>Solo para identificar a quien tiene entrevista</option><option value="entrada" ${ee.edicion.qr === 'entrada' ? 'selected' : ''}>Entrada al congreso</option></select><small>Con entrada, el código va en el correo de confirmación de quien se inscriba a partir de ese momento.</small></div></div><div class="fila" style="margin-top:18px"><button class="b">Guardar edición</button>${ee.edicion.activa ? '' : '<button class="b s" value="activar">Guardar y activar</button>'}<button type="button" class="b s" id="nuevaEd">Nueva edición</button></div><p class="gris peq nota">El día en que se borra todo no se puede deshacer. ${ee.edicion.activa ? 'Guardar cambia estas fechas en los paneles.' : 'Guardar y activar hace que los perfiles y empresas nuevos entren en esta edición.'} Las de la web pública y la política de privacidad no se cambian aquí. Nueva edición prepara el próximo congreso sin activarlo.</p></div></form>` : sinEe}
  <form id="fClave" class="blo"><header><h2>Mi contraseña</h2></header><div class="in"><div class="g2"><div class="c"><label for="ka">Contraseña actual</label><input type="password" id="ka" required autocomplete="current-password"></div><div class="c"><label for="kn">Contraseña nueva</label><input type="password" id="kn" required minlength="10" autocomplete="new-password"><small>Diez caracteres como mínimo. Que no sea la del servidor.</small></div></div><div class="fila" style="margin-top:16px"><button class="b">Cambiar contraseña</button></div></div></form>
  <section class="blo"><header><h2>Cuentas de la organización</h2></header>${tabla(['Usuario', ''], cu.usuarios.map((u) => `<tr><td>${esc(u)}${u === cu.yo ? ' (tú)' : ''}</td><td class="ac">${u === cu.yo ? '' : `<button type="button" class="b r p" data-delu="${esc(u)}">Eliminar</button>`}</td></tr>`), 'Sin cuentas.')}
  <form id="fCuenta" class="in" style="border-top:1px solid var(--linea)"><div class="g2"><div class="c"><label for="usu">Usuario</label><input id="usu" required pattern="[a-z0-9._\\-]{3,32}" autocomplete="off"></div><div class="c"><label for="pas">Contraseña</label><input id="pas" required minlength="10" autocomplete="new-password"><small>Diez caracteres como mínimo</small></div></div><div class="fila" style="margin-top:16px"><button class="b">Crear cuenta</button><button type="button" class="b s" id="gen">Generar contraseña</button></div><p class="gris peq nota">La cuenta entra en todo el panel. La contraseña solo se ve al crearla; pásasela tú.</p><p id="cuOk" class="aviso aprobado" style="margin:16px 0 0" hidden></p></form></section>`;
}
marcarSucio('#fEmp[data-nueva],#fCorreo,#fEnc,form[data-ed]');
// ficha de empresa: cada campo se guarda al cambiarlo, y solo ese, para no pisar lo que la empresa este escribiendo
app.addEventListener('change', async (e) => {
  const f = e.target.closest('#fEmp'); if (!f || !selE || !e.target.name) return;
  const k = e.target.name, v = e.target.type === 'checkbox' ? e.target.checked : e.target.value, emp = ee.empresas.find((x) => x.id === selE), id = selE, s = $('auto-a');
  if (!e.target.checkValidity()) { e.target.reportValidity(); return; }
  if (k === 'estado' && emp.estado === 'confirmada' && !confirm(`${emp.nombre} dejará de entrar en su panel y de salir en las entrevistas. ¿Continuar?`)) { e.target.value = emp.estado; return; }
  if (k === 'entrevistas' && !v && !confirm(`Los estudiantes dejarán de ver ${emp.nombre} y perderá sus horas. ¿Continuar?`)) { e.target.checked = true; return; }
  if (s) s.textContent = 'Guardando';
  const antes = { [k]: k === 'entrevistas' ? !!emp.entrevistas : String(emp[k] ?? '') };
  if (k === 'estado' && v !== 'confirmada' && emp.entrevistas) antes.entrevistas = true;
  const campo = e.target;
  try {
    await api('PUT', 'entrevistas/empresa', { id, [k]: v });
    pila.push({ id, antes, nombre: etiqueta(campo), emp: emp.nombre });
    emp[k] = k === 'entrevistas' ? (v ? 1 : 0) : k === 'mesas' ? Number(v) : v;
    if (k === 'estado' && v !== 'confirmada') emp.entrevistas = 0;
    toast(`Guardado: ${etiqueta(campo)}`, false, ['Deshacer', deshacer]); if (s) s.textContent = 'Guardado';
    campo.classList.add('guardado'); setTimeout(() => campo.classList.remove('guardado'), 1400);
    if (selE === id && vista() === 'empresas') { pintarEmps(); if (['estado', 'entrevistas', 'paquete'].includes(k)) pintarEmp(); else if (k === 'nombre') document.querySelector('#det h2').textContent = v; }
    document.querySelector('.tabs').outerHTML = pestanas(vistas(), vista());
  } catch (err) { toast(err.message || 'No se ha podido guardar.', true); if (selE === id) pintarEmp(); }
});
function pintar() {
  sucio = false;
  if (!dentro) return;
  const v = vista();
  const eds = ee && ee.ediciones.length > 1 && ['resumen', 'perfiles', 'empresas', 'horario', 'encuesta', 'ajustes'].includes(v) ? `<select class="busq" id="edSel" aria-label="Edición" style="width:auto">${ee.ediciones.map((x) => `<option value="${x.id}" ${x.id === ee.edicion.id ? 'selected' : ''}>${esc(x.nombre)}</option>`).join('')}</select>` : '';
  app.innerHTML = cabecera({ donde: 'Organización', inicio: '#resumen', der: '<button type="button" id="recargar" title="Vuelve a cargar los datos">Actualizar</button><button type="button" id="salir" title="Cierra tu sesión">Salir</button>' }) + pestanas(vistas(), v)
    + `<main><div class="tit"><h1>${(vistas().find((x) => x[0] === v) || [, ''])[1]}</h1>${eds}</div>${{ resumen: vResumen, perfiles: vPerfiles, empresas: vEmpresas, inscritos: vInscritos, encuesta: vEncuesta, correo: vCorreo, avisos: vAvisos, ajustes: vAjustes, horario: () => (ho ? vHorario() : sinEe), entrada: () => (en ? vEntrada() : sinEe), informe: () => '<div id="inf"></div>' }[v]()}</main>`;
  if (v === 'perfiles' && ee) { pintarLista(); pintarDetalle(); }
  if (v === 'empresas' && ee) { pintarEmps(); pintarEmp(); }
  if (v === 'correo') previa();
  if (v === 'informe') api('GET', 'entrevistas/informe?id=' + Number(location.hash.slice(9))).then((x) => { $('inf').innerHTML = `<a class="b s p noimp" href="#empresas" style="margin-bottom:16px">Volver a empresas</a>${informeHtml(x)}`; }, () => toast('No se ha podido cargar el informe.', true));
  if (v !== 'entrada') pararCamara();
}
function entrada(aviso) {
  pararCamara();
  app.innerHTML = cabecera({ donde: 'Organización', inicio: WEB + '/', der: '' }) + `<main class="ent"><div class="ent-f"><h1>Organización</h1>${aviso ? `<p class="aviso cambios" style="margin:18px 0 0">${esc(aviso)}</p>` : ''}
  <form id="fEntrar"><div class="c"><label for="u">Usuario</label><input id="u" required autocomplete="username" autocapitalize="none" spellcheck="false"></div><div class="c"><label for="k">Contraseña</label><input type="password" id="k" required autocomplete="current-password"></div><button class="b">Entrar</button></form>
  <p class="gris peq" style="margin-top:18px">Si la has olvidado, otra persona del equipo puede crearte una cuenta nueva. La sesión dura 12 horas.</p></div><div class="ent-img" style="background-image:url(/assets/fotos/equipo-1600.webp)"></div></main>`;
}
async function cargar() {
  const r = await Promise.allSettled([api('GET', 'datos'), api('GET', 'entrevistas' + (edSel ? '?ed=' + edSel : '')), api('GET', 'usuarios'), api('GET', 'entrevistas/horario' + (edSel ? '?ed=' + edSel : '')), api('GET', 'entrevistas/entrada'), api('GET', 'correo'), api('GET', 'entrevistas/encuesta' + (edSel ? '?ed=' + edSel : ''))]);
  if (r.some((x) => x.status === 'rejected' && x.reason.status === 401)) { const antes = dentro; dentro = false; return entrada(antes ? 'La sesión ha terminado. Entra otra vez.' : ''); }
  dentro = true;
  if (r[0].status === 'fulfilled') d = r[0].value; else toast('No se han podido cargar los inscritos.', true);
  ee = r[1].status === 'fulfilled' ? r[1].value : null;
  if (r[2].status === 'fulfilled') cu = r[2].value;
  ho = r[3].status === 'fulfilled' ? r[3].value : null; en = r[4].status === 'fulfilled' ? r[4].value : null; co = r[5].status === 'fulfilled' ? r[5].value : null; enc = r[6].status === 'fulfilled' ? r[6].value : null;
  pintar();
}
const hacer = async (f, ok) => { try { const x = await f(); sucio = false; if (ok) toast(ok); await cargar(); return x; } catch (err) { toast(err.message || 'No se ha podido completar.', true); return null; } };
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
  if (e.target.dataset.p === 'tipo') e.target.closest('[data-preg]').querySelectorAll('[data-ops]').forEach((x) => { x.hidden = e.target.value !== 'opcion'; });
  if (e.target.id === 'filEst') { filEst = e.target.value; pintarLista(); }
  if (e.target.id === 'filEmp') { filEmp = e.target.value; pintarEmps(); }
  if (e.target.id === 'filIns') { filIns = e.target.value; $('tins').innerHTML = tIns(); }
  if (e.target.id === 'edSel') { edSel = e.target.value; sel = selE = null; cargar(); }
});
app.addEventListener('submit', async (e) => {
  e.preventDefault(); const f = e.target;
  if (f.id === 'fEntrar') { const b = f.querySelector('button'); b.disabled = true; try { await api('POST', 'entrar', { usuario: $('u').value, clave: $('k').value }); await cargar(); if (cod && dentro) registrar({ codigo: cod[1] }); } catch (err) { b.disabled = false; toast(err.message || 'No se ha podido entrar.', true); if ($('k')) $('k').value = ''; } return; }
  if (f.id === 'fClave') { try { await api('PUT', 'usuarios', { actual: $('ka').value, nueva: $('kn').value }); f.reset(); toast('Contraseña cambiada. Las demás sesiones se han cerrado.'); } catch (err) { toast(err.message, true); } return; }
  if (f.id === 'fCorreo') { const b = e.submitter; b.disabled = true; try { await crearApi('/admin/')('POST', 'enviar', datosCorreo()); f.reset(); sucio = false; previa(); toast('Correo enviado'); } catch (err) { toast(err.message || 'No se ha podido enviar el correo.', true); } b.disabled = false; }
  if (f.id === 'fEnc') hacer(() => api('PUT', 'entrevistas/encuesta', { ed: ee.edicion.id, estado: $('x-est').value, preguntas: leerEnc() }), 'Encuesta guardada');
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
  if ((b.id === 'recargar' || b.id === 'salir') && !puedeSalir()) return;
  if (b.id === 'recargar') cargar();
  if (b.id === 'salir') { try { await api('POST', 'salir'); } catch {} dentro = false; entrada(); }
  if (b.id === 'camara') { if (cam) { pararCamara(); pintar(); } else camara(); }
  if (x.entra) registrar({ email: x.entra });
  if (x.asis) hacer(() => (asistio(x.asis) ? api('DELETE', 'entrevistas/entrada?email=' + encodeURIComponent(x.asis.trim().toLowerCase())) : api('POST', 'entrevistas/entrada', { email: x.asis })), asistio(x.asis) ? 'Asistencia quitada' : 'Asistencia marcada');
  if (x.sacar) hacer(() => api('DELETE', 'entrevistas/entrada?email=' + encodeURIComponent(x.sacar)), 'Entrada deshecha');
  if (x.te) { const [id, estado] = x.te.split('|'); hacer(() => api('PUT', 'entrevistas/horario/estado', { id: Number(id), estado })); }
  if (b.id === 'generar' && (!ho.turnos.length || confirm('Se rehará el horario previsto. ¿Continuar?'))) { const g = await hacer(() => api('POST', 'entrevistas/horario/generar', { ed: ho.edicion.id })); if (g) toast(g.fuera ? `${g.puestas} entrevistas con hora y ${g.fuera} sin hueco` : `${g.puestas} entrevistas con hora`, !!g.fuera); }
  if (x.abrir) { if (!puedeSalir()) return; const w = window.open('', '_blank'); try { const k = await api('POST', 'entrevistas/empresa/abrir', { id: Number(x.abrir) }); if (w) { w.opener = null; w.location = k.enlace; } else location.href = k.enlace; } catch (err) { if (w) w.close(); toast(err.message || 'No se ha podido abrir.', true); } }
  if (x.inf && confirm('Se enviará un correo a la empresa para avisarla de que ya puede ver su informe. ¿Enviar?')) hacer(() => api('POST', 'entrevistas/empresa/informe', { id: Number(x.inf) }), 'Correo enviado');
  if (x.ver) { sel = Number(x.ver); pintarLista(); pintarDetalle(); if (innerWidth < 940) scrollTo(0, 0); }
  if ('volver' in x) { if (vista() === 'empresas') { selE = null; pintarEmps(); pintarEmp(); } else { sel = null; pintarLista(); pintarDetalle(); } }
  const c = ee && ee.candidatos.find((k) => k.id === sel);
  const rev = (estado, motivo) => hacer(async () => { const r = await api('POST', 'entrevistas/revisar', { id: c.id, version: c.version, estado, motivo }); toast(estado === 'aprobado' ? 'Perfil aprobado' : r.enviado ? 'Cambios pedidos por correo' : 'Guardado, pero el correo no ha salido.', estado !== 'aprobado' && !r.enviado); return r; });
  if (x.rev === 'aprobado') { b.disabled = true; const sig = filtrados().find((k) => k.estado === 'pendiente' && k.id !== c.id); if (sig) sel = sig.id; await rev('aprobado'); }
  if (x.rev === 'cambios') dialogo(`<h2>Pedir cambios</h2><div class="c"><label>Qué tiene que corregir ${esc(c.nombre)}<textarea name="motivo" required maxlength="600" style="margin-top:6px"></textarea></label><small>Lo recibirá por correo y puede corregirlo hasta el ${esc(fecha(ee.edicion.elegir))}.</small></div><div class="fila"><button type="button" class="b s" data-cerrar>Cancelar</button><button class="b">Pedir cambios</button></div>`, (f) => rev('cambios', f.motivo));
  if (x.tapar) taparCv(Number(x.tapar));
  if (x.delc && confirm('¿Eliminar el perfil y el CV? No se puede deshacer.')) { sel = null; hacer(() => api('DELETE', 'entrevistas/candidato?id=' + x.delc), 'Perfil eliminado'); }
  if (x.emp && !puedeSalir()) return;
  if (x.emp) { selE = Number(x.emp); pintarEmps(); pintarEmp(); if (innerWidth < 940) scrollTo(0, 0); }
  if (x.acc && (!x.ya || confirm('El acceso anterior dejará de funcionar. ¿Enviar uno nuevo?'))) avisoAcceso(await hacer(() => api('POST', 'entrevistas/empresa/acceso', { id: Number(x.acc) })));
  if (x.dele && confirm('¿Eliminar la empresa? Se pierde su selección y deja de tener acceso.')) { selE = null; hacer(() => api('DELETE', 'entrevistas/empresa?id=' + x.dele), 'Empresa eliminada'); }
  if (b.id === 'masPreg') { const l = leerEnc(); if (l.length >= 20) return toast('Como máximo 20 preguntas.', true); l.push({ tipo: 'nota' }); pintarPreg(l); sucio = true; document.querySelector('[data-preg]:last-child input').focus(); }
  if (x.mueve) { const [i, d2] = x.mueve.split(',').map(Number), l = leerEnc(); [l[i], l[i + d2]] = [l[i + d2], l[i]]; pintarPreg(l); sucio = true; }
  if (x.quitap) { const l = leerEnc(); if (l.length === 1) return toast('Tiene que quedar una pregunta.', true); if (enc.respuestas.length && l[x.quitap].id && !confirm('Se ocultarán sus respuestas. ¿Quitarla?')) return; l.splice(Number(x.quitap), 1); pintarPreg(l); sucio = true; }
  if (x.copia) navigator.clipboard.writeText(x.copia).then(() => toast('Copiado'), () => toast('No se ha podido copiar.', true));
  if (b.id === 'copiar') navigator.clipboard.writeText(listaIns().map((r) => r.email).join('; ')).then(() => toast('Correos copiados. Ponlos en copia oculta.'), () => toast('No se han podido copiar.', true));
  if (x.deli && confirm(`¿Eliminar la inscripción de ${x.deli}? No se puede deshacer.`)) hacer(() => api('DELETE', 'inscrito?email=' + encodeURIComponent(x.deli)), 'Inscripción eliminada');
  if (x.delu && confirm(`¿Eliminar la cuenta ${x.delu}?`)) hacer(() => api('DELETE', 'usuarios?u=' + encodeURIComponent(x.delu)), 'Cuenta eliminada');
  if (b.id === 'gen') { const abc = 'abcdefghijkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789'; $('pas').value = Array.from(crypto.getRandomValues(new Uint32Array(14)), (n) => abc[n % abc.length]).join(''); }
  if (b.id === 'nuevaEd') dialogo(`<h2>Nueva edición</h2>${campoEd()}<p class="gris peq">Se crea sin activar. Los datos de cada edición van por separado.</p><div class="fila"><button type="button" class="b s" data-cerrar>Cancelar</button><button class="b">Crear edición</button></div>`, async (f) => { const r = await hacer(() => api('POST', 'entrevistas/edicion', f), 'Edición creada'); if (r) { edSel = r.id; cargar(); } return r; });
});
// entrada leida con la camara del movil: /admin/?c=codigo#entrada
const cod = /[?&]c=([a-f0-9]{20})/.exec(location.search);
if (cod) history.replaceState(null, '', location.pathname + '#entrada');
addEventListener('hashchange', () => { if (!puedeSalir()) return; buscar = ''; sel = selE = null; pintar(); });
cargar().then(() => { if (cod && dentro) registrar({ codigo: cod[1] }); });


// ---------- deshacer lo guardado en las fichas de empresa (boton del aviso o Ctrl+Z) ----------
const pila = [];
function etiqueta(el) {
  const l = el.labels?.[0];
  const t = l ? [...l.childNodes].filter((n) => n.nodeType === 3 || n.tagName === 'SPAN').map((n) => n.textContent).join(' ') : el.name;
  return t.replace(/\s+/g, ' ').trim().slice(0, 40) || el.name;
}
async function deshacer() {
  const u = pila.pop();
  if (!u) return toast('No hay nada que deshacer');
  try {
    await api('PUT', 'entrevistas/empresa', { id: u.id, ...u.antes });
    const emp = ee.empresas.find((x) => x.id === u.id);
    if (emp) for (const [k, v] of Object.entries(u.antes)) emp[k] = k === 'entrevistas' ? (v ? 1 : 0) : k === 'mesas' ? Number(v) : v;
    if (vista() === 'empresas') { pintarEmps(); if (selE === u.id) pintarEmp(); }
    document.querySelector('.tabs').outerHTML = pestanas(vistas(), vista());
    toast(`Deshecho: ${u.nombre}, ${u.emp}${'entrevistas' in u.antes || 'mesas' in u.antes ? '. Si tenía horas quitadas, genera el horario otra vez.' : ''}`);
  } catch (err) { pila.push(u); toast(err.message || 'No se ha podido deshacer.', true); }
}
// en un campo de texto, Ctrl+Z deshace lo que se escribe (lo normal); fuera, lo ultimo guardado
document.addEventListener('keydown', (e) => {
  if (!(e.ctrlKey || e.metaKey) || e.shiftKey || e.altKey || e.key.toLowerCase() !== 'z' || vista() !== 'empresas' || !pila.length) return;
  if (document.activeElement?.matches('input:not([type=checkbox]):not([type=radio]),textarea,[contenteditable]')) return;
  e.preventDefault(); deshacer();
});

// ---------- tapar partes del CV ----------
async function taparCv(id) {
  let r;
  toast('Preparando el CV');
  try { r = await api('GET', 'entrevistas/cv/paginas?id=' + id); } catch (err) { return toast(err.message || 'No se ha podido abrir el CV.', true); }
  document.querySelector('.toast')?.remove();
  const cajas = [];
  const g = document.createElement('dialog');
  g.className = 'tapar';
  g.innerHTML = `<div class="tap"><h2>Tapar partes del CV</h2><p class="gris peq">Arrastra sobre lo que quieras tapar, por ejemplo el DNI. Pulsa un recuadro negro para quitarlo. Al guardar, lo tapado se borra de verdad (no queda texto debajo) y no se puede deshacer. El resto del CV no cambia. El estudiante y las empresas verán esta versión.${r.paginas.length >= r.max ? ` Solo se pueden tapar las ${r.max} primeras páginas.` : ''}</p>
  <div class="tap-pags">${r.paginas.map((p, i) => `<div class="tap-p" data-p="${i}" style="aspect-ratio:${p.w}/${p.h}"><img src="${p.img}" alt="Página ${i + 1}" draggable="false"></div>`).join('')}</div>
  <div class="fila"><button type="button" class="b s" data-cerrar>Cancelar</button><button type="button" class="b" id="tapOk" disabled>Guardar CV tapado</button></div></div>`;
  document.body.append(g); g.onclose = () => g.remove();
  g.querySelector('[data-cerrar]').onclick = () => g.close();
  const ok = g.querySelector('#tapOk');
  const lugar = (c, d) => Object.assign(d.style, { left: `${c.x * 100}%`, top: `${c.y * 100}%`, width: `${c.w * 100}%`, height: `${c.h * 100}%` });
  g.querySelectorAll('.tap-p').forEach((pg) => {
    let ini = null, c, d;
    const pos = (e) => { const b = pg.getBoundingClientRect(); return [Math.min(1, Math.max(0, (e.clientX - b.left) / b.width)), Math.min(1, Math.max(0, (e.clientY - b.top) / b.height))]; };
    pg.addEventListener('pointerdown', (e) => {
      if (e.target.classList.contains('tap-c')) return;
      e.preventDefault(); pg.setPointerCapture(e.pointerId);
      ini = pos(e); c = { p: Number(pg.dataset.p), x: ini[0], y: ini[1], w: 0, h: 0 };
      d = document.createElement('i'); d.className = 'tap-c'; lugar(c, d); pg.append(d);
    });
    pg.addEventListener('pointermove', (e) => {
      if (!ini) return;
      const [x, y] = pos(e);
      Object.assign(c, { x: Math.min(ini[0], x), y: Math.min(ini[1], y), w: Math.abs(x - ini[0]), h: Math.abs(y - ini[1]) }); lugar(c, d);
    });
    const fin = () => {
      if (!ini) return; ini = null;
      if (c.w < 0.005 || c.h < 0.004) { d.remove(); return; }
      const cc = c, dd = d; cajas.push(cc);
      dd.title = 'Quitar'; dd.onclick = () => { cajas.splice(cajas.indexOf(cc), 1); dd.remove(); ok.disabled = !cajas.length; };
      ok.disabled = false;
    };
    pg.addEventListener('pointerup', fin); pg.addEventListener('pointercancel', fin);
  });
  ok.onclick = async () => {
    if (!confirm('Lo tapado se borrará del CV para siempre. ¿Guardar?')) return;
    ok.disabled = true; ok.textContent = 'Guardando';
    try { await api('POST', 'entrevistas/cv/tapar', { id, version: r.version, cajas }); g.close(); await hacer(async () => {}, 'CV tapado'); } catch (err) { toast(err.message || 'No se ha podido guardar.', true); ok.disabled = false; ok.textContent = 'Guardar CV tapado'; }
  };
  g.showModal();
}
