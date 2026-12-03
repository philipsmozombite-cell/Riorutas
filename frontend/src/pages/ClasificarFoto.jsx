import React, { useEffect, useRef, useState } from 'react';
import * as tf from '@tensorflow/tfjs';
import { ML_URL, enviarJson, pedir } from '../api.js';

const MODELO = '/modelo-embarcaciones/';
const CONFIANZA_BAJA = 0.6;
const porcentaje = (p) => `${Math.round(p * 100)} %`;

export default function ClasificarFoto() {
  const [modelo, setModelo] = useState(null);
  const [etiquetas, setEtiquetas] = useState([]);
  const [foto, setFoto] = useState(null);
  const [resultado, setResultado] = useState(null); // { tipo, confianza, probs }
  const [historial, setHistorial] = useState([]);
  const [error, setError] = useState('');
  const [estado, setEstado] = useState('');
  const [ocupado, setOcupado] = useState(false);
  const img = useRef(null);

  async function cargarHistorial() {
    try {
      setHistorial(await pedir(ML_URL, '/api/clasificaciones/?limit=5'));
    } catch {
      setEstado('No se pudo consultar el historial.');
    }
  }

  useEffect(() => {
    let activo = true;
    let cargado;
    Promise.all([
      tf.loadLayersModel(`${MODELO}model.json`),
      fetch(`${MODELO}metadata.json`).then((r) => { if (!r.ok) throw Error(); return r.json(); }),
    ]).then(([m, meta]) => {
      cargado = m;
      if (!activo) return m.dispose();
      setModelo(m);
      setEtiquetas(meta.labels);
    }).catch(() => {
      if (activo) setError('No se pudo cargar el modelo de Teachable Machine (revisa frontend/public/modelo-embarcaciones).');
    });
    cargarHistorial();
    return () => { activo = false; cargado?.dispose(); };
  }, []);

  // Libera la URL temporal de la foto anterior.
  useEffect(() => () => { if (foto) URL.revokeObjectURL(foto); }, [foto]);

  function elegir(e) {
    const archivo = e.target.files[0];
    e.target.value = ''; // permite volver a elegir el mismo archivo
    if (!archivo) return;
    setResultado(null);
    setError('');
    setEstado('');
    setFoto(URL.createObjectURL(archivo));
  }

  async function clasificar() {
    setOcupado(true);
    setError('');
    setEstado('');
    try {
      // Recorte cuadrado central y normalización a [-1, 1], igual que Teachable Machine.
      const salida = tf.tidy(() => {
        const t = tf.browser.fromPixels(img.current);
        const [alto, ancho] = t.shape;
        const lado = Math.min(alto, ancho);
        const cuadro = t.slice([Math.floor((alto - lado) / 2), Math.floor((ancho - lado) / 2), 0], [lado, lado, 3]);
        return modelo.predict(tf.image.resizeBilinear(cuadro, [224, 224]).toFloat().div(127.5).sub(1).expandDims(0));
      });
      let probs;
      try { probs = Array.from(await salida.data()); } finally { salida.dispose(); }
      const i = probs.indexOf(Math.max(...probs));
      const nuevo = { tipo: etiquetas[i], confianza: probs[i] };
      setResultado({ ...nuevo, probs });

      await pedir(ML_URL, '/api/clasificaciones/', enviarJson('POST', { ...nuevo, origen: 'web' }))
        .then(() => setEstado('Resultado guardado.'))
        .catch(() => setEstado('Clasificado, pero no se pudo guardar el resultado en el historial.'));
      await cargarHistorial();
    } catch (e) {
      setError(e.message || 'No se pudo clasificar la imagen.');
    } finally {
      setOcupado(false);
    }
  }

  return (
    <section className="panel">
      <h1>Clasificar foto</h1>
      <p>Sube una imagen para identificar el tipo de embarcación.</p>
      <input type="file" accept="image/*" aria-label="Foto de la embarcación"
        disabled={!modelo || !etiquetas.length || ocupado} onChange={elegir} />
      {!modelo && !error && <p>Cargando modelo…</p>}
      {foto && <img ref={img} src={foto} onLoad={clasificar} alt="Foto a clasificar" className="foto" />}
      {ocupado && <p role="status">Clasificando…</p>}

      {resultado && (
        <div className="resultado" role="status">
          <strong>{resultado.tipo} · {porcentaje(resultado.confianza)}</strong>
          {resultado.confianza < CONFIANZA_BAJA && (
            <p>Confianza baja: el resultado puede no ser fiable. Prueba con otra foto, más cercana y con buena luz.</p>
          )}
          <ul className="probs">
            {etiquetas.map((nombre, i) => (
              <li key={nombre}>
                <span>{nombre}</span>
                <meter min="0" max="1" value={resultado.probs[i]} aria-label={`${nombre} ${porcentaje(resultado.probs[i])}`} />
                <span>{porcentaje(resultado.probs[i])}</span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {error && <p className="error" role="alert">{error}</p>}
      <p>{estado}</p>

      <h2>Últimas clasificaciones</h2>
      {historial.length === 0 && <p className="vacio">Aún no hay clasificaciones.</p>}
      <ul>
        {historial.map((c) => (
          <li key={c.id}>{c.tipo} · {porcentaje(c.confianza)} · {c.origen}</li>
        ))}
      </ul>
    </section>
  );
}
