import React, { Suspense, lazy, useEffect } from 'react';
import { createRoot } from 'react-dom/client';
import EstimarTiempo from './pages/EstimarTiempo.jsx';
import Gestion from './pages/Gestion.jsx';
import './styles.css';

// TensorFlow.js es pesado: solo se descarga al abrir /clasificar.
const ClasificarFoto = lazy(() => import('./pages/ClasificarFoto.jsx'));

const PAGINAS = [
  { ruta: '/estimar', alias: ['/'], titulo: 'Estimar tiempo', menu: 'Estimar tiempo', Componente: EstimarTiempo },
  { ruta: '/gestion', titulo: 'Gestión de viajes', menu: 'Gestión de viajes', Componente: Gestion },
  { ruta: '/clasificar', titulo: 'Clasificar foto', menu: 'Clasificar foto', Componente: ClasificarFoto },
];

const limpiar = (ruta) => (ruta.length > 1 ? ruta.replace(/\/$/, '') : ruta);

function App() {
  const actual = limpiar(location.pathname);
  const pagina = PAGINAS.find((p) => p.ruta === actual || p.alias?.includes(actual));

  useEffect(() => {
    document.title = `${pagina ? pagina.titulo : 'Página no disponible'} | RíoRutas`;
  }, [pagina]);

  return (
    <>
      <header>
        <nav aria-label="Menú principal">
          <a className="marca" href="/">RíoRutas</a>
          {PAGINAS.map((p) => (
            <a key={p.ruta} href={p.ruta} aria-current={p === pagina ? 'page' : undefined}>{p.menu}</a>
          ))}
        </nav>
      </header>
      <main>
        {pagina ? <Suspense fallback={<p>Cargando…</p>}><pagina.Componente /></Suspense> : <p>Página no disponible. <a href="/estimar">Estimar tiempo</a></p>}
      </main>
    </>
  );
}

createRoot(document.getElementById('root')).render(<App />);
