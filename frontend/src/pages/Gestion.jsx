import React, { useEffect, useState } from 'react';
import { CRUD_URL, enviarJson, pedir } from '../api.js';

// Campos del formulario de cada módulo. Una lista = <select> fijo; 'rutas'/'embarcaciones' = <select> con datos.
const MODULOS = {
  rutas: {
    campos: { origen: 'text', destino: 'text', distancia_km: 'number' },
    etiquetas: { distancia_km: 'distancia (km)' },
  },
  embarcaciones: {
    campos: { nombre: 'text', tipo: ['lancha', 'rapido', 'ferry'] },
  },
  viajes: {
    campos: {
      ruta_id: 'rutas', embarcacion_id: 'embarcaciones',
      sentido: ['surcada', 'bajada'], temporada: ['creciente', 'vaciante'],
      salida: 'datetime-local', llegada: 'datetime-local',
    },
    etiquetas: { ruta_id: 'ruta', embarcacion_id: 'embarcación' },
    // En la tabla se muestran nombres en lugar de los identificadores.
    columnas: ['ruta', 'embarcacion', 'sentido', 'temporada', 'salida', 'llegada'],
  },
};

const etiqueta = (modulo, campo) => MODULOS[modulo].etiquetas?.[campo] ?? campo.replaceAll('_', ' ');
const aInputFecha = (valor) => (valor || '').replace(' ', 'T').slice(0, 16);

function formularioDesde(modulo, fila) {
  return Object.fromEntries(Object.entries(MODULOS[modulo].campos).map(([k, tipo]) => [
    k, tipo === 'datetime-local' ? aInputFecha(fila[k]) : fila[k] ?? '',
  ]));
}

export default function Gestion() {
  const [modulo, setModulo] = useState('rutas');
  const [datos, setDatos] = useState({ rutas: [], embarcaciones: [], viajes: [] });
  const [form, setForm] = useState({});
  const [editando, setEditando] = useState(null);
  const [error, setError] = useState('');
  const [aviso, setAviso] = useState('');
  const [guardando, setGuardando] = useState(false);

  const { campos, columnas = Object.keys(campos) } = MODULOS[modulo];

  async function cargar() {
    try {
      const pares = await Promise.all(Object.keys(MODULOS).map(async (k) => [k, await pedir(CRUD_URL, `/api/${k}`)]));
      setDatos(Object.fromEntries(pares));
      setError('');
    } catch (e) {
      setError(e.message);
    }
  }
  useEffect(() => { cargar(); }, []);

  function limpiar() { setForm({}); setEditando(null); }

  function cambiarModulo(e) {
    setModulo(e.target.value);
    limpiar();
    setAviso('');
  }

  async function guardar(e) {
    e.preventDefault();
    setGuardando(true);
    setAviso('');
    try {
      await pedir(CRUD_URL, `/api/${modulo}${editando ? `/${editando}` : ''}`, enviarJson(editando ? 'PUT' : 'POST', form));
      setAviso(editando ? 'Registro actualizado.' : 'Registro creado.');
      limpiar();
      await cargar();
    } catch (err) {
      setError(err.message);
    } finally {
      setGuardando(false);
    }
  }

  async function eliminar(id) {
    if (!confirm('¿Eliminar registro?')) return;
    setAviso('');
    try {
      await pedir(CRUD_URL, `/api/${modulo}/${id}`, { method: 'DELETE' });
      setAviso('Registro eliminado.');
      if (editando === id) limpiar();
      await cargar();
    } catch (err) {
      setError(err.message);
    }
  }

  function opciones(tipo) {
    if (Array.isArray(tipo)) return tipo.map((x) => [x, x]);
    return datos[tipo].map((x) => [x.id, x.nombre || `${x.origen} → ${x.destino}`]);
  }

  const cambiar = (campo) => (e) => setForm((f) => ({ ...f, [campo]: e.target.value }));

  return (
    <section className="panel">
      <h1>Gestión de RíoRutas</h1>
      <p>Registra viajes reales. Completa la llegada cuando termine el recorrido.</p>
      <label>Módulo
        <select value={modulo} onChange={cambiarModulo}>
          {Object.keys(MODULOS).map((k) => <option key={k}>{k}</option>)}
        </select>
      </label>

      <form onSubmit={guardar}>
        <div className="fields">
          {Object.entries(campos).map(([campo, tipo]) => (
            <label key={campo}>{etiqueta(modulo, campo)}
              {Array.isArray(tipo) || tipo === 'rutas' || tipo === 'embarcaciones' ? (
                <select required value={form[campo] ?? ''} onChange={cambiar(campo)}>
                  <option value="">Seleccionar</option>
                  {opciones(tipo).map(([valor, texto]) => <option key={valor} value={valor}>{texto}</option>)}
                </select>
              ) : (
                <input type={tipo} step={tipo === 'number' ? 'any' : undefined} required={campo !== 'llegada'}
                  value={form[campo] ?? ''} onChange={cambiar(campo)} />
              )}
            </label>
          ))}
        </div>
        <button disabled={guardando}>{editando ? 'Actualizar' : 'Registrar'}</button>{' '}
        <button type="button" onClick={limpiar}>Limpiar</button>
      </form>

      {error && <p className="error" role="alert">{error}</p>}
      <p role="status">{aviso}</p>
      <p>{datos[modulo].length} registros</p>
      <a href={`${CRUD_URL}/api/exportar`}>Exportar viajes terminados (CSV)</a>

      <div className="tabla">
        <table>
          <thead>
            <tr><th>ID</th>{columnas.map((k) => <th key={k}>{etiqueta(modulo, k)}</th>)}<th>Acciones</th></tr>
          </thead>
          <tbody>
            {datos[modulo].map((fila) => (
              <tr key={fila.id}>
                <td>{fila.id}</td>
                {columnas.map((k) => <td key={k}>{fila[k] ?? 'Pendiente'}</td>)}
                <td>
                  <button onClick={() => { setEditando(fila.id); setForm(formularioDesde(modulo, fila)); setAviso(''); }}>Editar</button>{' '}
                  <button onClick={() => eliminar(fila.id)}>Eliminar</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
