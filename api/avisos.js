// Avisos al movil por ntfy (servidor propio, solo en local). Sin NTFY_TOKEN o en pruebas no hace nada, y nunca frena ni rompe lo que lo llama.
// Categorias: inscripciones | empresas | entrevistas | sistema
const { BASE } = require('./urls');

const OFICIAL = BASE === 'https://flyandgrow.es';
const PRIORIDAD = { inscripciones: 3, empresas: 4, entrevistas: 3, sistema: 4 };
const ICONO = { inscripciones: 'ticket', empresas: 'office', entrevistas: 'briefcase', sistema: 'warning' };
const recientes = new Map();

async function aviso(categoria, titulo, texto, url) {
  if (!process.env.NTFY_TOKEN || (!OFICIAL && !process.env.NTFY_URL)) return;
  // el mismo aviso, una vez cada 10 minutos
  const k = `${categoria}|${titulo}|${texto}`;
  if (Date.now() - (recientes.get(k) || 0) < 600_000) return;
  if (recientes.size > 500) recientes.clear();
  recientes.set(k, Date.now());
  try {
    await fetch(process.env.NTFY_URL || 'http://127.0.0.1:2586', {
      method: 'POST', signal: AbortSignal.timeout(4000), headers: { Authorization: `Bearer ${process.env.NTFY_TOKEN}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ topic: `fyg-${categoria}`, title: String(titulo).slice(0, 120), message: String(texto).slice(0, 600), priority: PRIORIDAD[categoria] || 3, tags: [ICONO[categoria] || 'bell'], ...(url ? { click: url } : {}) }),
    });
  } catch (err) { console.error('aviso ntfy:', err.message); }
}
module.exports = { aviso };
