elegirIdioma();
const c = (/^#([a-f0-9]{20})$/.exec(location.hash) || [])[1];
const pag = (h) => { $('app').innerHTML = cabecera({ donde: '', inicio: _('/', '/ca/'), der: botonIdioma() }) + `<main class="est">${h}</main>`; };
const nada = (t) => pag(`<p class="vacio"><b>${t}</b><a href="/">flyandgrow.es</a></p>`);
if (!c) nada(_('Ese enlace no es válido', 'Aquest enllaç no és vàlid'));
else pag(`<div class="tit"><h1>${_('Tu código', 'El teu codi')}</h1></div><section class="blo"><div class="in entrada"><img class="qr" src="/api/qr.png?c=${c}" width="260" height="260" alt="${_('Código QR de entrada', "Codi QR d'entrada")}"><div><p>${_('Enséñalo cuando te lo pidan. Si la pantalla está oscura, sube el brillo.', "Ensenya'l quan te'l demanin. Si la pantalla és fosca, puja la brillantor.")}</p><p style="margin-top:8px">Campus Sabadell, Carrer dels Emprius 2</p></div></div></section>`);
addEventListener('hashchange', () => location.reload());
