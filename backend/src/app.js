import express from 'express';
import cors from 'cors';
import { validar, ErrorValidacion } from './validacion.js';

// Recursos CRUD: tabla, columnas editables y consulta de listado.
const RECURSOS = {
  rutas: {
    tabla: 'ruta',
    campos: ['origen', 'destino', 'distancia_km'],
    listado: 'SELECT * FROM ruta ORDER BY id DESC',
  },
  embarcaciones: {
    tabla: 'embarcacion',
    campos: ['nombre', 'tipo'],
    listado: 'SELECT * FROM embarcacion ORDER BY id DESC',
  },
  viajes: {
    tabla: 'viaje',
    campos: ['ruta_id', 'embarcacion_id', 'sentido', 'temporada', 'salida', 'llegada'],
    // Incluye nombres legibles para no mostrar solo identificadores.
    listado: `SELECT v.*, CONCAT(r.origen, ' → ', r.destino) AS ruta, e.nombre AS embarcacion
              FROM viaje v
              JOIN ruta r ON r.id = v.ruta_id
              JOIN embarcacion e ON e.id = v.embarcacion_id
              ORDER BY v.id DESC`,
  },
};

const COLUMNAS_CSV = ['origen', 'destino', 'tipo_embarcacion', 'sentido', 'temporada', 'distancia_km', 'duracion_horas'];

const SQL_EXPORTAR = `
  SELECT r.origen, r.destino, e.tipo AS tipo_embarcacion, v.sentido, v.temporada,
         r.distancia_km, TIMESTAMPDIFF(SECOND, v.salida, v.llegada) / 3600.0 AS duracion_horas
  FROM viaje v
  JOIN ruta r ON r.id = v.ruta_id
  JOIN embarcacion e ON e.id = v.embarcacion_id
  WHERE v.llegada > v.salida`;

// Entrecomilla el valor y neutraliza fórmulas (=, +, -, @) que Excel ejecutaría.
export function celdaCsv(valor) {
  let s = String(valor ?? '');
  if (/^[=+\-@\t\r]/.test(s)) s = "'" + s;
  return '"' + s.replaceAll('"', '""') + '"';
}

function idValido(req, res) {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) {
    res.status(400).json({ error: 'Identificador inválido.' });
    return null;
  }
  return id;
}

export function crearApp(db, { origenes = ['http://localhost:5173', 'http://127.0.0.1:5173'] } = {}) {
  const app = express();
  app.use(cors({ origin: origenes }));
  app.use(express.json({ limit: '32kb' }));

  app.get('/api/salud', async (req, res) => {
    await db.query('SELECT 1');
    res.json({ ok: true });
  });

  for (const [clave, { tabla, campos, listado }] of Object.entries(RECURSOS)) {
    const ruta = `/api/${clave}`;

    // Si la validación falla se responde 400 y se devuelve null.
    const leerCuerpo = (req, res) => {
      try {
        return validar(clave, req.body);
      } catch (e) {
        if (!(e instanceof ErrorValidacion)) throw e;
        res.status(400).json({ error: e.message });
        return null;
      }
    };

    app.get(ruta, async (req, res) => {
      const [filas] = await db.query(listado);
      res.json(filas);
    });

    app.post(ruta, async (req, res) => {
      const valores = leerCuerpo(req, res);
      if (!valores) return;
      const [r] = await db.execute(
        `INSERT INTO ${tabla} (${campos.join(',')}) VALUES (${campos.map(() => '?').join(',')})`,
        valores,
      );
      res.status(201).json({ id: r.insertId });
    });

    app.put(`${ruta}/:id`, async (req, res) => {
      const id = idValido(req, res);
      if (!id) return;
      const valores = leerCuerpo(req, res);
      if (!valores) return;
      const [r] = await db.execute(
        `UPDATE ${tabla} SET ${campos.map((c) => `${c}=?`).join(',')} WHERE id=?`,
        [...valores, id],
      );
      if (!r.affectedRows) return res.status(404).json({ error: 'Registro no encontrado.' });
      res.json({ ok: true });
    });

    app.delete(`${ruta}/:id`, async (req, res) => {
      const id = idValido(req, res);
      if (!id) return;
      const [r] = await db.execute(`DELETE FROM ${tabla} WHERE id=?`, [id]);
      if (!r.affectedRows) return res.status(404).json({ error: 'Registro no encontrado.' });
      res.json({ ok: true });
    });
  }

  app.get('/api/exportar', async (req, res) => {
    const [filas] = await db.query(SQL_EXPORTAR);
    const lineas = [COLUMNAS_CSV.join(','), ...filas.map((f) => COLUMNAS_CSV.map((c) => celdaCsv(f[c])).join(','))];
    res.attachment('viajes.csv').type('text/csv').send(lineas.join('\n'));
  });

  app.use('/api', (req, res) => res.status(404).json({ error: 'Ruta no encontrada.' }));

  // eslint-disable-next-line no-unused-vars
  app.use((err, req, res, next) => {
    if (err.type === 'entity.parse.failed') return res.status(400).json({ error: 'JSON inválido.' });
    if (err.type === 'entity.too.large') return res.status(413).json({ error: 'Solicitud demasiado grande.' });
    console.error(err.code || err.message);
    if (err.code === 'ER_ROW_IS_REFERENCED_2') {
      return res.status(409).json({ error: 'No se puede eliminar: tiene viajes asociados.' });
    }
    if (err.code === 'ER_NO_REFERENCED_ROW_2') {
      return res.status(400).json({ error: 'La ruta o la embarcación indicada no existe.' });
    }
    if (typeof err.code === 'string' && err.code.startsWith('ER_')) {
      return res.status(400).json({ error: 'Revisa los datos enviados.' });
    }
    res.status(503).json({ error: 'No se pudo completar la operación. Revisa la conexión con MySQL.' });
  });

  return app;
}
