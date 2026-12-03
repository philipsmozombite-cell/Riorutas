// Reglas de validación de cada recurso. Sin dependencias: se puede probar sola.

export class ErrorValidacion extends Error {}

const TIPOS_EMBARCACION = ['lancha', 'rapido', 'ferry'];
const SENTIDOS = ['surcada', 'bajada'];
const TEMPORADAS = ['creciente', 'vaciante'];

function texto(valor, campo, max) {
  if (typeof valor !== 'string' || !valor.trim()) {
    throw new ErrorValidacion(`${campo} es obligatorio.`);
  }
  if (valor.trim().length > max) {
    throw new ErrorValidacion(`${campo} no puede superar ${max} caracteres.`);
  }
  return valor.trim();
}

function entero(valor, campo) {
  const n = Number(valor);
  if (valor === '' || valor === null || valor === undefined || !Number.isInteger(n) || n <= 0) {
    throw new ErrorValidacion(`${campo} debe ser un identificador válido.`);
  }
  return n;
}

function opcion(valor, campo, validas) {
  if (!validas.includes(valor)) {
    throw new ErrorValidacion(`${campo} debe ser uno de: ${validas.join(', ')}.`);
  }
  return valor;
}

function fecha(valor, campo) {
  const ms = Date.parse(valor);
  if (typeof valor !== 'string' || !Number.isFinite(ms)) {
    throw new ErrorValidacion(`${campo} no es una fecha válida.`);
  }
  return ms;
}

// Cada validador devuelve los valores en el mismo orden que `campos`.
const validadores = {
  rutas(b) {
    const origen = texto(b.origen, 'Origen', 60);
    const destino = texto(b.destino, 'Destino', 60);
    if (origen.toLowerCase() === destino.toLowerCase()) {
      throw new ErrorValidacion('Origen y destino deben ser distintos.');
    }
    const distancia = Number(b.distancia_km);
    if (b.distancia_km === '' || b.distancia_km == null || !Number.isFinite(distancia) || distancia < 1 || distancia > 3000) {
      throw new ErrorValidacion('La distancia debe estar entre 1 y 3000 km.');
    }
    return [origen, destino, distancia];
  },

  embarcaciones(b) {
    return [texto(b.nombre, 'Nombre', 100), opcion(b.tipo, 'Tipo', TIPOS_EMBARCACION)];
  },

  viajes(b) {
    const rutaId = entero(b.ruta_id, 'Ruta');
    const embarcacionId = entero(b.embarcacion_id, 'Embarcación');
    const sentido = opcion(b.sentido, 'Sentido', SENTIDOS);
    const temporada = opcion(b.temporada, 'Temporada', TEMPORADAS);
    const salida = fecha(b.salida, 'La salida');
    let llegada = null;
    if (b.llegada) {
      if (fecha(b.llegada, 'La llegada') <= salida) {
        throw new ErrorValidacion('La llegada debe ser posterior a la salida.');
      }
      llegada = b.llegada;
    }
    return [rutaId, embarcacionId, sentido, temporada, b.salida, llegada];
  },
};

export function validar(recurso, cuerpo) {
  if (cuerpo === null || typeof cuerpo !== 'object' || Array.isArray(cuerpo)) {
    throw new ErrorValidacion('El cuerpo debe ser un objeto JSON.');
  }
  return validadores[recurso](cuerpo);
}
