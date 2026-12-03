// URLs de los servicios; se pueden cambiar en frontend/.env.
export const ML_URL = (import.meta.env.VITE_ML_URL || 'http://localhost:8000').replace(/\/$/, '');
export const CRUD_URL = (import.meta.env.VITE_CRUD_URL || 'http://localhost:3001').replace(/\/$/, '');

// Convierte los errores de Django REST (objeto por campo) o de Express ({error}) en un texto.
export function mensajeError(datos) {
  if (!datos || typeof datos !== 'object') return 'Error inesperado.';
  if (typeof datos.error === 'string') return datos.error;
  if (typeof datos.detail === 'string') return datos.detail;
  return Object.entries(datos)
    .map(([campo, msg]) => `${campo.replaceAll('_', ' ')}: ${[].concat(msg).join(' ')}`)
    .join('. ');
}

export async function pedir(base, ruta, opciones) {
  let respuesta;
  try {
    respuesta = await fetch(base + ruta, opciones);
  } catch {
    throw new Error('No se pudo conectar con el servicio. Verifica que esté iniciado.');
  }
  const contenido = await respuesta.json().catch(() => null);
  if (!respuesta.ok || contenido === null) {
    throw new Error(contenido ? mensajeError(contenido) : `Respuesta no disponible (HTTP ${respuesta.status}).`);
  }
  return contenido;
}

export const enviarJson = (metodo, cuerpo) => ({
  method: metodo,
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify(cuerpo),
});
