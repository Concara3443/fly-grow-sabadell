elegirIdioma();
const pag = (h) => { $('app').innerHTML = cabecera({ donde: '', inicio: WEB + _('/', '/ca/'), der: botonIdioma() }) + `<main class="est">${h}</main>`; };
const api = crearApi('/api/');
const previa = new URLSearchParams(location.search).has('previa');
const radios = (n, l, req) => `<div class="ops">${l.map(([v, t]) => `<label><input type="radio" name="${n}" value="${esc(v)}" ${req ? 'required' : ''}><span>${esc(t)}</span></label>`).join('')}</div>`;
function campo(p, empresas) {
  const t = esc(_(p.es, p.ca || p.es)) + (p.obligatoria ? '' : ` <span class="gris">${_('(opcional)', '(opcional)')}</span>`), r = p.obligatoria;
  if (p.tipo === 'texto') return `<div class="c"><label for="p-${p.id}">${t}</label><textarea id="p-${p.id}" name="${p.id}" maxlength="600" ${r ? 'required' : ''}></textarea></div>`;
  if (p.tipo === 'empresa') return empresas.length ? `<div class="c"><label for="p-${p.id}">${t}</label><select id="p-${p.id}" name="${p.id}" ${r ? 'required' : ''}><option value="">${_('Elige', 'Tria')}</option>${empresas.map((e) => `<option>${esc(e)}</option>`).join('')}</select></div>` : '';
  const ops = p.tipo === 'nota' ? [1, 2, 3, 4, 5].map((v) => [v, v]) : p.ops_es.map((o, i) => [i, _(o, p.ops_ca[i] || o)]);
  return `<div class="c"><fieldset><legend>${t}</legend>${radios(p.id, ops, r)}</fieldset>${p.tipo === 'nota' ? `<small>${_('1 es muy mal y 5, muy bien.', '1 és molt malament i 5, molt bé.')}</small>` : ''}</div>`;
}
let hecha; try { hecha = localStorage.getItem('fygEncuesta'); } catch {}
const gracias = () => pag(`<p class="vacio"><b>${_('Gracias', 'Gràcies')}</b>${_('Nos ayuda a preparar la próxima edición.', 'Ens ajuda a preparar la propera edició.')}</p>`);
api('GET', 'encuesta').then((x) => {
  if (!x.abierta && !previa) return pag(`<p class="vacio"><b>${_('La encuesta no está abierta', "L'enquesta no està oberta")}</b>${_('Se abre después del congreso.', "S'obre després del congrés.")}</p>`);
  if ((x.hecha || hecha === x.nombre) && !previa) return gracias();
  pag(`${previa ? `<p class="aviso pendiente">${_('Vista previa. No se envía.', 'Vista prèvia. No s’envia.')}</p>` : ''}<div class="tit"><div><h1>${_('¿Qué te ha parecido?', 'Què t’ha semblat?')}</h1><p class="gris">${esc(x.nombre)}. ${_('Es anónima y se tarda un par de minutos.', 'És anònima i es triga un parell de minuts.')}</p></div></div><form id="f" class="blo"><div class="in" style="display:grid;gap:24px">${x.preguntas.map((p) => campo(p, x.empresas)).join('')}
  <div aria-hidden="true" style="position:absolute;left:-9999px"><input name="_web" tabindex="-1" autocomplete="off"></div>
  <div><button class="b" ${previa ? 'disabled' : ''}>${_('Enviar', 'Enviar')}</button></div></div></form>`);
  $('f').onsubmit = async (e) => {
    e.preventDefault(); if (previa) return;
    const b = e.target.querySelector('button'), fd = new FormData(e.target), r = {}; b.disabled = true;
    for (const p of x.preguntas) { const v = fd.get(p.id); if (v) r[p.id] = ['nota', 'opcion'].includes(p.tipo) ? Number(v) : v; }
    try { await api('POST', 'encuesta', { r, web: fd.get('_web') }); try { localStorage.setItem('fygEncuesta', x.nombre); } catch {} gracias(); scrollTo(0, 0); } catch (err) { b.disabled = false; if (err.status === 409) return gracias(); toast(err.status === 400 ? _('Falta alguna respuesta.', 'Falta alguna resposta.') : _('No se ha podido enviar. Prueba de nuevo.', "No s'ha pogut enviar. Torna-ho a provar."), true); }
  };
}, () => pag(`<p class="vacio">${_('No se ha podido cargar.', "No s'ha pogut carregar.")}</p>`));
