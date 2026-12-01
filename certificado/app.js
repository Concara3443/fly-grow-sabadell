elegirIdioma();
const c = (/^#([a-f0-9]{20})$/.exec(location.hash) || [])[1];
const pag = (h) => { $('app').innerHTML = cabecera({ donde: '', inicio: _('/', '/ca/'), der: botonIdioma() }) + `<main class="est">${h}</main>`; };
const nada = (t) => pag(`<p class="vacio"><b>${t}</b><a href="/">flyandgrow.es</a></p>`);
if (!c) nada(_('Ese enlace no es válido', 'Aquest enllaç no és vàlid'));
else fetch('/api/certificado?c=' + c).then((r) => (r.ok ? r.json() : Promise.reject())).then((x) => pag(`<div class="tit"><h1>${_('Certificado de asistencia', "Certificat d'assistència")}</h1></div><section class="blo"><div class="in"><p style="font-size:22px;font-weight:600">${esc(x.nombre)}</p><p>${esc(_(`Asistió a ${x.edicion}, el ${fecha(x.fecha, { day: 'numeric', month: 'long', year: 'numeric' })}.`, `Va assistir a ${x.edicion}, el ${fecha(x.fecha, { day: 'numeric', month: 'long', year: 'numeric' })}.`))}</p><p class="gris" style="margin:10px 0 16px">${_('Certificado emitido por la organización de Fly & Grow Sabadell.', "Certificat emès per l'organització de Fly & Grow Sabadell.")}</p><a class="b" href="/api/certificado?c=${c}&pdf=1">${_('Descargar en PDF', 'Descarregar en PDF')}</a></div></section>`), () => nada(_('No hay ningún certificado con ese código', 'No hi ha cap certificat amb aquest codi')));
addEventListener('hashchange', () => location.reload());
