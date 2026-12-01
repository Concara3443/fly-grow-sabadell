// Saca experiencia, formacion, idiomas y certificados del texto de un PDF (un CV o el "Guardar en PDF" de LinkedIn).
// Todo en este servidor: pdftotext con limites de memoria y tiempo, sin red ni terceros. No guarda nada:
// devuelve una propuesta que el estudiante corrige antes de enviar.
// ponytail: heuristica por titulos y fechas; CV de diseño libre o escaneados salen a medias. Si no basta, OCR o un modelo (seria otro encargado de tratamiento).
const { spawn } = require('child_process');

let enMarcha = 0;
function textoPdf(pdf) {
  if (enMarcha >= 2) return Promise.reject(Object.assign(new Error('Ocupado'), { status: 429 }));
  enMarcha++;
  return new Promise((ok, ko) => {
    const p = spawn('/usr/bin/prlimit', ['--as=400000000', '--cpu=5', '--nofile=64', '/usr/bin/pdftotext', '-q', '-enc', 'UTF-8', '-l', '6', '-', '-'], { env: { PATH: '/usr/bin' }, stdio: ['pipe', 'pipe', 'ignore'] });
    const reloj = setTimeout(() => p.kill('SIGKILL'), 8000);
    let s = '';
    p.stdout.setEncoding('utf8');
    p.stdout.on('data', (x) => { s += x; if (s.length > 200_000) p.kill('SIGKILL'); });
    p.stdin.on('error', () => {});
    p.on('error', ko);
    p.on('close', (c) => { clearTimeout(reloj); c === 0 ? ok(s) : ko(Object.assign(new Error('No se ha podido leer el PDF'), { status: 422 })); });
    p.stdin.end(pdf);
  }).finally(() => { enMarcha--; });
}

const plano = (s) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[:.\s]+$/, '').trim();
const TITULOS = [
  ['experiencia', /^(experiencia|experiencia (laboral|profesional)|experience|work experience|professional experience|employment( history)?|practicas|practiques)$/],
  ['formacion', /^(educacion|educacio|education|formacion|formacio|formacion academica|formacio academica|estudios|estudis|academic background)$/],
  ['idiomas', /^(idiomas|idiomes|languages|llengues)$/],
  ['certificados', /^(certificaciones|certificacions|certifications|certificados|certificats|licencias y certificaciones|licenses & certifications|cursos|courses|formacion complementaria|formacio complementaria)$/],
  ['competencias', /^(aptitudes principales|aptituds principals|aptitudes|top skills|skills|habilidades|habilitats|competencias|competencies|conocimientos|coneixements|software|informatica)$/],
  ['presentacion', /^(extracto|extracte|summary|resumen|resum|perfil|perfil profesional|sobre mi|about( me)?|profile)$/],
  ['nada', /^(contactar|contacto|contacte|contact|datos personales|dades personals|intereses|interessos|interests|referencias|referencies|references|proyectos|projectes|projects|publications|publicaciones|honors-awards|premios|voluntariado|voluntariat|volunteering|hobbies|aficiones)$/],
];
const MES = '(?:ene|feb|mar|abr|may|jun|jul|ago|sep|set|oct|nov|dic|gen|febr|marc|març|maig|juny|jul|agost|des|jan|apr|aug|dec)[a-zç]*\\.?';
const FECHA = `(?:(?:${MES}\\s*(?:de|del|d'|de l')?\\s*|\\d{1,2}[/.])?(?:19|20)\\d{2})`;
const RANGO = new RegExp(`\\(?\\s*(${FECHA})\\s*(?:-|–|—|\\ba\\b|\\bal\\b|\\bhasta\\b|\\bfins\\b|\\bto\\b)\\s*(${FECHA}|actualidad|actualment|actualitat|present[e]?|hoy|avui|now|current)[^\\n]*`, 'i');
const SUELTA = new RegExp(`^\\(?${FECHA}\\)?$`, 'i');
const NIVEL = /\b(nativ[oea]?|native|bilingue?|matern[oa]?|full professional|professional working|limited working|elementary|[abc][12]|alto|medio|basico|avanzado|intermedio|fluent|fluido|alt|mitja|basic)\b/i;

const limpia = (s) => s.replace(/^[\s•·▪●◦*\-–—]+/, '').replace(/\s+/g, ' ').trim();
const corta = (s, n) => (s.length > n ? s.slice(0, n - 1).trim() : s);

// cada rango de fechas abre una entrada: titulo y centro son las dos lineas de antes (o lo que queda en su linea)
function entradas(lineas, max) {
  const marcas = [];
  lineas.forEach((l, i) => { const m = RANGO.exec(l); if (m) marcas.push({ i, desde: m[1], hasta: m[2], resto: limpia(l.slice(0, m.index).replace(/[·|,(\s]+$/, '')) }); });
  const es = marcas.map((m, k) => {
    const suelo = k ? marcas[k - 1].i + 1 : 0;
    const cab = [];
    if (m.resto) cab.unshift(m.resto);
    for (let i = m.i - 1; i >= suelo && cab.length < 2; i--) {
      if (/^[•·▪●◦*-]/.test(lineas[i].trim()) || lineas[i].length > 110 || (k && /[.;]$/.test(lineas[i].trim()))) break;
      cab.unshift(limpia(lineas[i]));
    }
    return { ...m, cab, ini: m.i - (cab.length - (m.resto ? 1 : 0)) };
  });
  return es.slice(0, max).map((m, k) => {
    const fin = es[k + 1] ? es[k + 1].ini : lineas.length;
    const cuerpo = lineas.slice(m.i + 1, fin).map((x) => limpia(x)).filter(Boolean);
    let cab = m.cab;
    // fecha en primera linea: lo de despues es la cabecera
    if (!cab.length) cab = cuerpo.splice(0, 2);
    return { cab, desde: m.desde, hasta: m.hasta, cuerpo: cuerpo.filter((x) => !/^\(?\d+ (año|any|year|mes|month)/i.test(x)) };
  });
}

function interpretar(txt) {
  // LinkedIn corta las lineas con saltos de pagina "Page 1 of 2"
  const lineas = txt.replace(/\f/g, '\n').split('\n').map((l) => l.replace(/ /g, ' ').trim()).filter((l) => l && !/^(page|pagina|página|pàgina) \d+ (of|de) \d+$/i.test(l));
  const linkedin = /linkedin\.com\/in\/|\(LinkedIn\)/i.test(txt);
  // en LinkedIn la columna lateral acaba donde empieza el nombre: se reconoce porque sale en la direccion del perfil
  const slug = (/linkedin\.com\/in\/([\w%-]+)/i.exec(txt) || ['', ''])[1].toLowerCase().split('-');
  const esNombre = (l) => linkedin && /^[\p{L}' -]+$/u.test(l) && l.split(' ').length <= 5 && slug.some((x) => x.length > 2 && plano(l).split(' ')[0] === x);
  const sec = {};
  let actual = 'nada';
  for (const l of lineas) {
    const t = l.length < 45 && TITULOS.find(([, r]) => r.test(plano(l)));
    if (t) { actual = t[0]; sec[actual] ||= []; } else if (esNombre(l)) actual = 'nada'; else (sec[actual] ||= []).push(l);
  }
  const s = (k) => sec[k] || [];
  const experiencia = entradas(s('experiencia'), 8).map((e) => {
    // LinkedIn pone primero la empresa y luego el puesto; los CV, casi siempre al reves
    const [a = '', b = ''] = e.cab;
    return { puesto: corta(linkedin && b ? b : a, 120), empresa: corta(linkedin && b ? a : b, 120), desde: corta(e.desde, 30), hasta: corta(e.hasta, 30), descripcion: corta(e.cuerpo.join(' '), 600) };
  });
  // LinkedIn: "Centro" y despues "Titulo · (2021 - 2025)"
  const formacion = entradas(s('formacion'), 6).map((e) => {
    const [a = '', b = ''] = e.cab;
    const centro = /universi|escola|escuela|institu|college|school|\buab\b|\bupc\b|\bies\b|col·?legi|colegio/i;
    const alReves = centro.test(a) && b && !centro.test(b);
    return { titulo: corta(alReves ? b : a, 160), centro: corta(alReves ? a : b, 120), desde: corta(e.desde, 30), hasta: corta(e.hasta, 30) };
  });
  const idiomas = [];
  for (const l of s('idiomas').flatMap((x) => x.split(/[,;|]/))) {
    const t = limpia(l); if (!t || t.length > 70) continue;
    const suelto = /^\(.*\)$/.test(t) || (NIVEL.test(plano(t)) && plano(t).replace(NIVEL, '').trim().length < 3);
    if (suelto && idiomas.length && !idiomas.at(-1).nivel) { idiomas.at(-1).nivel = corta(t.replace(/[()]/g, ''), 40); continue; }
    const m = /^([\p{L} ]{3,25}?)\s*[(:–-]\s*(.+?)\)?$/u.exec(t) || (NIVEL.test(t) && /^([\p{L}]{3,20})\s+(.+)$/u.exec(t));
    idiomas.push({ idioma: corta(m ? m[1].trim() : t, 40), nivel: m ? corta(m[2].replace(/[()]/g, '').trim(), 40) : '' });
    if (idiomas.length >= 8) break;
  }
  const listaDe = (k, n) => s(k).flatMap((x) => (x.length > 60 ? x.split(/[,;|•]/) : [x])).map(limpia).filter((x) => x.length > 2 && x.length <= 100 && !SUELTA.test(x)).slice(0, n);
  return { experiencia: experiencia.filter((e) => e.puesto), formacion: formacion.filter((e) => e.titulo), idiomas, certificados: listaDe('certificados', 10), competencias: listaDe('competencias', 15), presentacion: corta(s('presentacion').join(' '), 1200) };
}

module.exports = { leerCv: async (pdf) => interpretar(await textoPdf(pdf)), interpretar };
