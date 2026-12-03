import { test } from 'node:test';
import assert from 'node:assert/strict';
import { validar, ErrorValidacion } from '../src/validacion.js';
import { crearApp, celdaCsv } from '../src/app.js';

// ---------- validación ----------
test('ruta válida se normaliza (trim)', () => {
  assert.deepEqual(validar('rutas', { origen: ' Iquitos ', destino: 'Nauta', distancia_km: '100' }), ['Iquitos', 'Nauta', 100]);
});

test('ruta rechaza origen = destino sin importar mayúsculas', () => {
  assert.throws(() => validar('rutas', { origen: 'Iquitos', destino: 'iquitos', distancia_km: 10 }), ErrorValidacion);
});

test('ruta rechaza distancias fuera de rango, vacías y no numéricas', () => {
  for (const d of [0, 3001, '', null, 'abc', NaN]) {
    assert.throws(() => validar('rutas', { origen: 'A', destino: 'B', distancia_km: d }), ErrorValidacion, String(d));
  }
});

test('embarcación exige tipo conocido', () => {
  assert.deepEqual(validar('embarcaciones', { nombre: 'Ayapua', tipo: 'ferry' }), ['Ayapua', 'ferry']);
  assert.throws(() => validar('embarcaciones', { nombre: 'X', tipo: 'bote' }), ErrorValidacion);
});

test('viaje: llegada opcional pero posterior a la salida', () => {
  const base = { ruta_id: '1', embarcacion_id: 2, sentido: 'surcada', temporada: 'vaciante', salida: '2026-01-01T08:00' };
  assert.deepEqual(validar('viajes', base), [1, 2, 'surcada', 'vaciante', '2026-01-01T08:00', null]);
  assert.deepEqual(validar('viajes', { ...base, llegada: '2026-01-02T08:00' })[5], '2026-01-02T08:00');
  assert.throws(() => validar('viajes', { ...base, llegada: '2026-01-01T08:00' }), ErrorValidacion);
  assert.throws(() => validar('viajes', { ...base, llegada: 'no-fecha' }), ErrorValidacion);
});

test('viaje rechaza ids inválidos y cuerpos que no son objetos', () => {
  const base = { ruta_id: 1, embarcacion_id: 1, sentido: 'bajada', temporada: 'creciente', salida: '2026-01-01T08:00' };
  for (const id of [0, -1, 1.5, '', null, undefined, 'x']) {
    assert.throws(() => validar('viajes', { ...base, ruta_id: id }), ErrorValidacion, String(id));
  }
  assert.throws(() => validar('viajes', null), ErrorValidacion);
  assert.throws(() => validar('viajes', []), ErrorValidacion);
});

test('celdaCsv escapa comillas y neutraliza fórmulas', () => {
  assert.equal(celdaCsv('a"b'), '"a""b"');
  assert.equal(celdaCsv('=1+1'), '"\'=1+1"');
  assert.equal(celdaCsv(null), '""');
  assert.equal(celdaCsv(12.5), '"12.5"');
});

// ---------- API con base de datos simulada ----------
function servidor(respuestas = {}) {
  const llamadas = [];
  const db = {
    async query(sql) { llamadas.push(['query', sql]); return [respuestas.filas ?? [], []]; },
    async execute(sql, params) {
      llamadas.push(['execute', sql, params]);
      if (respuestas.error) throw respuestas.error;
      return [respuestas.resultado ?? { insertId: 7, affectedRows: 1 }, []];
    },
  };
  const srv = crearApp(db).listen(0);
  const base = `http://localhost:${srv.address().port}`;
  return { base, llamadas, cerrar: () => srv.close() };
}

const json = (cuerpo) => ({ method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(cuerpo) });

test('POST /api/rutas inserta con parámetros y responde 201', async () => {
  const s = servidor();
  try {
    const r = await fetch(`${s.base}/api/rutas`, json({ origen: 'Iquitos', destino: 'Requena', distancia_km: 160 }));
    assert.equal(r.status, 201);
    assert.deepEqual(await r.json(), { id: 7 });
    assert.deepEqual(s.llamadas[0][2], ['Iquitos', 'Requena', 160]);
  } finally { s.cerrar(); }
});

test('POST inválido responde 400 sin tocar la base', async () => {
  const s = servidor();
  try {
    const r = await fetch(`${s.base}/api/rutas`, json({ origen: 'A', destino: 'A', distancia_km: 5 }));
    assert.equal(r.status, 400);
    assert.match((await r.json()).error, /distintos/);
    assert.equal(s.llamadas.length, 0);
  } finally { s.cerrar(); }
});

test('JSON mal formado responde 400', async () => {
  const s = servidor();
  try {
    const r = await fetch(`${s.base}/api/rutas`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{malo' });
    assert.equal(r.status, 400);
  } finally { s.cerrar(); }
});

test('PUT/DELETE: id inválido 400, inexistente 404', async () => {
  const s = servidor({ resultado: { affectedRows: 0 } });
  try {
    assert.equal((await fetch(`${s.base}/api/rutas/abc`, { method: 'DELETE' })).status, 400);
    assert.equal((await fetch(`${s.base}/api/rutas/9`, { method: 'DELETE' })).status, 404);
    const put = await fetch(`${s.base}/api/embarcaciones/9`, { ...json({ nombre: 'X', tipo: 'lancha' }), method: 'PUT' });
    assert.equal(put.status, 404);
  } finally { s.cerrar(); }
});

test('eliminar registro referenciado responde 409 con mensaje claro', async () => {
  const s = servidor({ error: Object.assign(new Error('fk'), { code: 'ER_ROW_IS_REFERENCED_2' }) });
  try {
    const r = await fetch(`${s.base}/api/rutas/1`, { method: 'DELETE' });
    assert.equal(r.status, 409);
    assert.match((await r.json()).error, /viajes asociados/);
  } finally { s.cerrar(); }
});

test('GET /api/exportar devuelve CSV con cabecera', async () => {
  const s = servidor({ filas: [{ origen: 'Iquitos', destino: 'Nauta', tipo_embarcacion: 'lancha', sentido: 'surcada', temporada: 'vaciante', distancia_km: '100.00', duracion_horas: '14.0000' }] });
  try {
    const r = await fetch(`${s.base}/api/exportar`);
    assert.match(r.headers.get('content-type'), /text\/csv/);
    const [cab, fila] = (await r.text()).split('\n');
    assert.equal(cab, 'origen,destino,tipo_embarcacion,sentido,temporada,distancia_km,duracion_horas');
    assert.equal(fila, '"Iquitos","Nauta","lancha","surcada","vaciante","100.00","14.0000"');
  } finally { s.cerrar(); }
});

test('rutas /api desconocidas responden 404 JSON', async () => {
  const s = servidor();
  try {
    const r = await fetch(`${s.base}/api/nada`);
    assert.equal(r.status, 404);
    assert.ok((await r.json()).error);
  } finally { s.cerrar(); }
});
