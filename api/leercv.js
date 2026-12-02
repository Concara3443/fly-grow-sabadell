// Saca experiencia, formacion, idiomas y certificados del texto de un PDF (un CV o el "Guardar en PDF" de LinkedIn).
// Todo en este servidor: pdftotext con limites de memoria y tiempo, sin red ni terceros. No guarda nada:
// devuelve una propuesta que el estudiante corrige antes de enviar.
// ponytail: heuristica por titulos y fechas; CV de diseño libre o escaneados salen a medias. Si no basta, OCR o un modelo (seria otro encargado de tratamiento).
const { spawn } = require('child_process');

let enMarcha = 0;
function textoPdf(pdf, modo = []) {
  if (enMarcha >= 2) return Promise.reject(Object.assign(new Error('Ocupado'), { status: 429 }));
  enMarcha++;
  return new Promise((ok, ko) => {
    const p = spawn('/usr/bin/prlimit', ['--as=400000000', '--cpu=5', '--nofile=64', '/usr/bin/pdftotext', '-q', '-enc', 'UTF-8', '-l', '6', ...modo, '-', '-'], { env: { PATH: '/usr/bin' }, stdio: ['pipe', 'pipe', 'ignore'] });
    const reloj = setTimeout(() => p.kill('SIGKILL'), 8000);
    let s = '';
    p.stdout.setEncoding('utf8');
    p.stdout.on('data', (x) => { s += x; if (s.length > 3_000_000) p.kill('SIGKILL'); });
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
    return { puesto: corta(linkedin && b ? b : a, 120), empresa: corta(linkedin && b ? a : b, 120), desde: corta(e.desde, 30), hasta: corta(e.hasta, 30), descripcion: corta(e.cuerpo.join(' '), 1500) };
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
  const u = /(?:https?:\/\/)?(?:www\.)?linkedin\.com\/in\/([\w%-]+)/i.exec(txt);
  return { linkedin: u ? `https://www.linkedin.com/in/${u[1]}` : '', experiencia: experiencia.filter((e) => e.puesto), formacion: formacion.filter((e) => e.titulo), idiomas, certificados: listaDe('certificados', 10), competencias: listaDe('competencias', 15), presentacion: corta(s('presentacion').join(' '), 1200) };
}

// ---------- PDF de LinkedIn (Guardar en PDF): se lee por posicion y tamano de cada linea, que son fijos ----------
// columna lateral a la izquierda; a la derecha nombre (36), seccion (22), empresa o centro (16,9), puesto (16,2) y el resto (14,8)
const entidades = (t) => { for (let i = 0; i < 2; i++) t = t.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;|&apos;/g, "'").replace(/&amp;/g, '&'); return t; };
function lineasXml(xml) {
  const r = [];
  xml.split('<page ').slice(1).forEach((pg, pag) => {
    for (const m of pg.matchAll(/<line xMin="([\d.]+)" yMin="([\d.]+)" xMax="[\d.]+" yMax="([\d.]+)">([\s\S]*?)<\/line>/g)) {
      const t = [...m[4].matchAll(/<word[^>]*>([\s\S]*?)<\/word>/g)].map((w) => entidades(w[1])).join(' ').trim();
      if (t) r.push({ pag, x: Number(m[1]), y: Number(m[2]), h: Number(m[3]) - Number(m[2]), t });
    }
  });
  return r;
}
const NIVEL_LI = { 'native or bilingual': 'Nativo', 'full professional': 'Profesional completo', 'professional working': 'Profesional', 'limited working': 'Básico profesional', elementary: 'Elemental' };
const RANGO_LI = /^(.+?)\s+[-–]\s+(.+?)(?:\s+\([^)]*\))?$/;
const hastaLi = (t) => (/^(present|actualidad|actualitat)/i.test(t) ? 'Actualidad' : t.trim());
// une lineas partidas: viñeta o salto grande empiezan parrafo
const parrafos = (ls) => ls.reduce((a, l) => (!a || /^[•\-–]\s/.test(l.t) ? `${a}${a ? '\n' : ''}${l.t}` : `${a}${/[a-záéíóúñç]-$/i.test(a) ? '' : ' '}${l.t}`), '');

function interpretarLinkedin(xml) {
  const ls = lineasXml(xml);
  if (!ls.some((l) => l.x < 200 && /linkedin\.com\/in/i.test(l.t)) && !ls.some((l) => /\(LinkedIn\)/.test(l.t))) return null;
  const nombre = ls.find((l) => l.pag === 0 && l.x > 200 && l.h > 30);
  if (!nombre) return null;
  const r = { nombre: corta(nombre.t, 120), linkedin: '', experiencia: [], formacion: [], idiomas: [], certificados: [], competencias: [], presentacion: '' };
  // columna lateral: titulos a 18; una entrada partida en dos lineas va mas junta que dos entradas
  let sec = 'nada';
  let ant = null;
  const lado = { competencias: [], idiomas: [], certificados: [] };
  let url = '';
  for (const l of ls.filter((k) => k.x < 200).sort((a, b) => a.pag - b.pag || a.y - b.y)) {
    if (l.h > 17) { sec = (TITULOS.find(([, re]) => re.test(plano(l.t))) || ['nada'])[0]; ant = null; continue; }
    if (sec === 'nada') { url += l.t.replace(/\(LinkedIn\).*/i, '').replace(/\s/g, ''); }
    if (lado[sec]) {
      if (ant && l.pag === ant.pag && l.y - ant.y < 15) lado[sec][lado[sec].length - 1] += ` ${l.t}`;
      else lado[sec].push(l.t);
    }
    ant = l;
  }
  const u = /(?:www\.)?linkedin\.com\/in\/([\w%-]+)/i.exec(url);
  if (u) r.linkedin = `https://www.linkedin.com/in/${u[1]}`;
  r.competencias = lado.competencias.map((t) => corta(t, 100)).slice(0, 15);
  r.certificados = lado.certificados.map((t) => corta(t, 100)).slice(0, 10);
  r.idiomas = lado.idiomas.map((t) => { const m = /^(.+?)\s*\((.+)\)$/.exec(t); return { idioma: corta(m ? m[1] : t, 40), nivel: m ? corta(NIVEL_LI[m[2].toLowerCase()] || m[2], 40) : '' }; }).slice(0, 8);
  // columna principal
  sec = 'nada';
  let empresa = '';
  let exp = null;
  let edu = null;
  let trasFecha = null;
  const pres = [];
  for (const l of ls.filter((k) => k.x > 200 && k !== nombre && !/^(Page|P[aá]gina|Pàgina) \d+ (of|de) \d+$/i.test(k.t)).sort((a, b) => a.pag - b.pag || a.y - b.y)) {
    if (l.h > 20 && l.h < 30) { sec = (TITULOS.find(([, re]) => re.test(plano(l.t))) || ['nada'])[0]; exp = edu = null; continue; }
    if (sec === 'presentacion') pres.push(l);
    else if (sec === 'experiencia') {
      if (l.h > 16.5) { empresa = l.t; exp = null; continue; }
      if (l.h > 15.5) {
        if (exp && !exp.desde) exp.puesto += ` ${l.t}`;
        else { exp = { puesto: l.t, empresa, desde: '', hasta: '', cuerpo: [] }; r.experiencia.push(exp); }
        continue;
      }
      if (!exp) continue; // "8 meses": total en la empresa
      const m = !exp.desde && RANGO_LI.exec(l.t);
      if (m) { exp.desde = m[1]; exp.hasta = hastaLi(m[2]); trasFecha = l; continue; }
      // la linea pegada a la fecha es el lugar
      if (trasFecha) { const lugar = l.pag === trasFecha.pag && l.y - trasFecha.y < 16.5; trasFecha = null; if (lugar) continue; }
      exp.cuerpo.push(l);
    } else if (sec === 'formacion') {
      if (l.h > 16.5) { edu = { titulo: '', centro: l.t, desde: '', hasta: '' }; r.formacion.push(edu); continue; }
      if (edu) edu.titulo += `${edu.titulo ? ' ' : ''}${l.t}`;
    }
  }
  r.experiencia = r.experiencia.slice(0, 8).map((e) => ({ puesto: corta(e.puesto, 120), empresa: corta(e.empresa, 120), desde: corta(e.desde, 30), hasta: corta(e.hasta, 30), descripcion: corta(parrafos(e.cuerpo), 1500) }));
  r.formacion = r.formacion.slice(0, 6).map((e) => {
    const m = /^(.*?)\s*·?\s*\(([^()]+?)\s+[-–]\s+([^()]+)\)\s*$/.exec(e.titulo);
    return { titulo: corta((m ? m[1] : e.titulo).replace(/\s*·\s*$/, '') || e.centro, 160), centro: corta(e.centro, 120), desde: m ? corta(m[2], 30) : '', hasta: m ? corta(hastaLi(m[3]), 30) : '' };
  });
  r.presentacion = corta(parrafos(pres).replace(/([.!?])(?=[A-ZÁÉÍÓÚÑ])/g, '$1 '), 1200);
  return r;
}

// el XML con posiciones sirve para reconocer LinkedIn; si no lo es, se lee como texto corrido
async function leerCv(pdf) {
  const li = interpretarLinkedin(await textoPdf(pdf, ['-bbox-layout']));
  return li || interpretar(await textoPdf(pdf));
}

module.exports = { leerCv, interpretar, interpretarLinkedin };
