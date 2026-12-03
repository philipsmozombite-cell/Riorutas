import React, { useEffect, useState } from 'react';
import { CRUD_URL, ML_URL, enviarJson, pedir } from '../api.js';

const formato = new Intl.NumberFormat('es-PE', { maximumFractionDigits: 2 });
const CLAVE_HISTORIAL = 'rr-historial';
const INICIAL = {
  origen: '', destino: '', tipo_embarcacion: 'lancha', sentido: 'bajada', temporada: 'creciente', distancia_km: '',
};

function duracion(horas) {
  const minutos = Math.round(horas * 60);
  return `${Math.floor(minutos / 60)} h ${minutos % 60} min`;
}

function leerHistorial() {
  try {
    const guardado = JSON.parse(localStorage.getItem(CLAVE_HISTORIAL) || '[]');
    return Array.isArray(guardado) ? guardado : [];
  } catch {
    return [];
  }
}

function guardarHistorial(lista) {
  try {
    if (lista.length) localStorage.setItem(CLAVE_HISTORIAL, JSON.stringify(lista));
    else localStorage.removeItem(CLAVE_HISTORIAL);
  } catch { /* el almacenamiento puede estar bloqueado: el historial es opcional */ }
}

export default function EstimarTiempo() {
  const [datos, setDatos] = useState(INICIAL);
  const [rutas, setRutas] = useState([]);
  const [rutaId, setRutaId] = useState('');
  const [resultado, setResultado] = useState(null);
  const [error, setError] = useState('');
  const [cargando, setCargando] = useState(false);
  const [historial, setHistorial] = useState(leerHistorial);

  // Las rutas registradas son opcionales: si el servicio CRUD no está activo se ignora el error.
  useEffect(() => {
    pedir(CRUD_URL, '/api/rutas').then((r) => Array.isArray(r) && setRutas(r)).catch(() => {});
  }, []);

  const cambiar = (campo) => (e) => setDatos((d) => ({ ...d, [campo]: e.target.value }));

  function elegirRuta(e) {
    setRutaId(e.target.value);
    const ruta = rutas.find((r) => String(r.id) === e.target.value);
    if (ruta) setDatos((d) => ({ ...d, origen: ruta.origen, destino: ruta.destino, distancia_km: String(ruta.distancia_km) }));
  }

  async function enviar(evento) {
    evento.preventDefault();
    setResultado(null);
    setError('');
    setCargando(true);
    const cuerpo = { ...datos, distancia_km: Number(datos.distancia_km) };
    try {
      const contenido = await pedir(ML_URL, '/api/predecir/', enviarJson('POST', cuerpo));
      setResultado(contenido);
      const nuevo = [{ ...cuerpo, ...contenido }, ...historial].slice(0, 10);
      setHistorial(nuevo);
      guardarHistorial(nuevo);
    } catch (fallo) {
      setError(fallo.message);
    } finally {
      setCargando(false);
    }
  }

  return (
    <section className="panel" aria-labelledby="titulo">
      <p className="eyebrow">LORETO · NAVEGACIÓN FLUVIAL</p>
      <h1 id="titulo">Estimar tiempo de viaje</h1>
      <p>Planifica tu recorrido por la Amazonía. Las estimaciones no garantizan la hora de llegada.</p>
      <form onSubmit={enviar}>
        <label>Ruta registrada (opcional)
          <select value={rutaId} onChange={elegirRuta}>
            <option value="">Ingresar manualmente</option>
            {rutas.map((r) => <option key={r.id} value={r.id}>{r.origen} → {r.destino}</option>)}
          </select>
        </label>
        <fieldset disabled={cargando}>
          <legend>Datos del viaje</legend>
          <label>Origen<input value={datos.origen} onChange={cambiar('origen')} maxLength={60} required /></label>
          <label>Destino<input value={datos.destino} onChange={cambiar('destino')} maxLength={60} required /></label>
          <label>Embarcación
            <select value={datos.tipo_embarcacion} onChange={cambiar('tipo_embarcacion')}>
              <option value="lancha">Lancha</option><option value="rapido">Rápido</option><option value="ferry">Ferry</option>
            </select>
          </label>
          <label>Sentido
            <select value={datos.sentido} onChange={cambiar('sentido')}>
              <option value="bajada">Bajada</option><option value="surcada">Surcada</option>
            </select>
          </label>
          <label>Temporada
            <select value={datos.temporada} onChange={cambiar('temporada')}>
              <option value="creciente">Creciente</option><option value="vaciante">Vaciante</option>
            </select>
          </label>
          <label>Distancia (km)
            <input type="number" value={datos.distancia_km} onChange={cambiar('distancia_km')} min={1} max={3000} step="any" required />
          </label>
          <button>{cargando ? 'Estimando…' : 'Estimar viaje'}</button>
        </fieldset>
      </form>

      {error && <p className="error" role="alert">{error}</p>}
      <div role="status">
        {resultado && (
          <div className="resultado">
            <strong>≈ {duracion(resultado.horas_estimadas)}</strong>
            {resultado.demo && <p className="error">Modelo de demostración: entrenado con datos simulados, no validado con viajes reales.</p>}
            {resultado.metodo === 'publicado' && (
              <p>Tiempo publicado para esta ruta y embarcación, sin ajuste por distancia ingresada, temporada o sentido seleccionado. <a href={resultado.fuente_url} target="_blank" rel="noreferrer">{resultado.fuente}</a></p>
            )}
            {resultado.metodo === 'referencial' && (
              <p>Estimación referencial con una velocidad supuesta de {formato.format(resultado.velocidad_referencia_kmh)} km/h.</p>
            )}
            {resultado.version_modelo && (
              <p>Margen orientativo ± {formato.format(resultado.mae_horas)} h · Modelo v{resultado.version_modelo}</p>
            )}
          </div>
        )}
      </div>

      <h2>Consultas recientes</h2>
      <p>Historial local de este navegador.</p>
      {historial.length === 0 && <p className="vacio">Aún no hay consultas.</p>}
      {historial.map((h, i) => (
        <p key={i}>{h.origen} → {h.destino} · {formato.format(h.horas_estimadas)} h · {h.demo ? 'Demo' : h.metodo}</p>
      ))}
      {historial.length > 0 && (
        <button type="button" onClick={() => { setHistorial([]); guardarHistorial([]); }}>Limpiar historial</button>
      )}
    </section>
  );
}
