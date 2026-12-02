// direcciones publicas: en la oficial cada panel tiene su subdominio; en pruebas van por rutas
const BASE = process.env.PUBLIC_URL || 'https://flyandgrow.es';
const OFICIAL = BASE === 'https://flyandgrow.es';
module.exports = {
  BASE,
  estudiantes: OFICIAL ? 'https://estudiantes.flyandgrow.es/' : `${BASE}/entrevistas/`,
  empresas: OFICIAL ? 'https://empresas.flyandgrow.es/' : `${BASE}/entrevistas/empresa/`,
  encuesta: OFICIAL ? 'https://encuesta.flyandgrow.es/' : `${BASE}/encuesta/`,
  equipo: OFICIAL ? 'https://equipo.flyandgrow.es/' : `${BASE}/admin/`,
  api: OFICIAL ? 'https://estudiantes.flyandgrow.es/api/' : `${BASE}/api/`, // API en el dominio del panel de estudiantes (LinkedIn)
};
