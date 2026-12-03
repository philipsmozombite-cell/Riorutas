# RíoRutas — T07 (versión ampliada del instructor)

Proyecto local de SENATI. Conserva el estimador, referencias publicadas, API Django y notebook original del instructor. Se agregó gestión CRUD MySQL/Express, selección de rutas registradas, historial local, diseño, validación y modelo de demostración del prototipo previo.

## Windows: instalación
1. Instalar Python 3.12, Node 22.12+ y MySQL 8 (XAMPP/MariaDB puede servir para pruebas locales, pero no sustituye el requisito MySQL 8). Activar MySQL. Detener los servidores del proyecto anterior para liberar puertos 3001, 8000 y 5173.
2. Ejecutar `database/schema.sql` en Workbench. No borra tablas ni registros existentes. Si ya se creó la misma estructura, se reutiliza. La base nueva está vacía por defecto. Para pruebas opcionales, ejecutar una sola vez `database/viajes_simulados.sql` después del esquema.
3. Ejecutar `instalar.bat` desde el explorador. Crea los .env desde las plantillas y el entorno virtual Python 3.12. Requiere internet. Si MySQL tiene contraseña o puerto diferente, editar backend/.env.
4. Ejecutar `iniciar.bat`. Mantener las tres ventanas abiertas. Abrir http://localhost:5173/estimar y http://localhost:5173/gestion.
5. Registrar rutas (incluida Bretaña si se conoce la distancia real), embarcaciones y viajes con salida y llegada verificadas. Descargar CSV desde Gestión.

## Modelo y procedencia
| Métrica | Demostración previa | Datos reales |
|---|---:|---|
| MAE neuronal | 0.60 h | Pendiente |
| MAE base | 5.36 h | Pendiente |
| Filas | 480 simuladas | Pendiente |

Los artefactos, gráficos y log demo proceden del prototipo anterior, no de viajes reales ni de la ejecución del notebook original. La API etiqueta las predicciones demo. Para rutas desconocidas se conserva la estimación publicada o referencial del instructor, sin MAE inventada. MAE es error absoluto promedio, no intervalo de confianza. No usar para navegación segura.

## Completar la rúbrica con datos reales
Exportar al menos 300 viajes válidos mediante Gestión o `ml/exportar.sql`. Guardar como `ml/viajes.csv`. Abrir `ml/S05_T07_Entrenamiento_Equipo.ipynb` en Colab, subir viajes.csv, ejecutar todas las celdas y guardar el notebook con sus resultados. Si supera la base, descargar riorutas-artefactos.zip; extraer los tres artefactos en riorutas-ml/prediccion/modelos y reemplazar riorutas-ml/requirements.txt por el generado. Reinstalar dependencias y reiniciar Django. Actualizar tabla de métricas y retirar los gráficos demo de la entrega real. No afirmar que los datos son reales si no lo son.

## Pruebas manuales
GET http://localhost:3001/api/rutas (debe devolver una lista); GET http://localhost:8000/api/modelo/ (metadata); POST http://localhost:8000/api/predecir/ con JSON `{"origen":"Iquitos","destino":"Requena","tipo_embarcacion":"rapido","sentido":"surcada","temporada":"vaciante","distancia_km":160}`. Repetir con distancia 0 (HTTP 400). Registrar, editar y eliminar registros de prueba desde Gestión; verificar en Workbench. Probar dos sentidos y revisar etiquetas demo/referencial. El proyecto es local, sin autenticación.

## Entrega
Exportar estructura y datos de riorutas en Workbench (Server > Data Export > Dump Structure and Data > Self-contained file > Include Create Schema) a database/riorutas.sql. Excluir node_modules, .venv, .env privados, caches y dist. Incluir notebook ejecutado, CSV real, artefactos y README actualizado. Grabar video real de máximo 3 min: notebook y MAE, Postman válido e inválido, React surcada y bajada. Nombre S05_T07_Video_Apellidos.mp4. El PDF pide GitHub; confirmar con el docente si ZIP lo reemplaza.

## Declaración de uso de IA
- Herramienta: ChatGPT.
- Uso: integración de CRUD y modelo demo, cambios de interfaz, validación, documentación y scripts.
- Código: se partió del ZIP del instructor y del prototipo previo generado con IA; se conservaron referencias y notebook original.
- Verificación: comprobaciones estáticas de Python y Node; pruebas de integración en Windows, MySQL y navegador pendientes de realizar por el equipo.
- Cambios del equipo: completar tras revisar y probar; no se atribuyen cambios aún no realizados.

## Datos de prueba adicionales
Se incluyen 300 viajes sintéticos en `database/viajes_simulados.sql` y `ml/viajes_simulados.csv`, con localidades existentes, distancias aproximadas y tiempos generados. No son registros reales. Importar solo en una base de pruebas vacía y no mezclar con observaciones reales. El modelo y sus métricas anteriores no se han reentrenado con este CSV.

# T08 — Clasificación de embarcaciones

Se conserva la T07 y se añade un clasificador de imágenes en React y Android con historial mediante Django REST.

## Instalación y ejecución

- Iniciar MySQL y preparar `database/schema.sql` si no existe la base de T07.
- Ejecutar `instalar.bat` y luego `iniciar.bat`. Esta instalación no requiere TensorFlow para Python.
- Abrir http://localhost:5173/clasificar y http://localhost:8000/api/clasificaciones/.
- El historial T08 utiliza SQLite, independiente de MySQL.
- Para ver el panel de administración de Django, definir `DJANGO_DEBUG=1` antes de iniciar (sin él no se sirven sus estilos).
- Para Android abrir `android` en Android Studio con JDK 17, SDK 35 y Gradle 8.9. No se incluye Gradle Wrapper. Sincronizar y ejecutar en un emulador; la API local se consulta mediante 10.0.2.2:8000.

## Entrenamiento

Primer entrenamiento: 240 variantes de cuatro referencias (60 por clase), 50 épocas, lote 16, tasa 0.001. Evaluación interna: 36/36 aciertos (9 por clase). La matriz de confusión de esta versión está en `ml/teachable-machine/resultados_entrenamiento.png`.

Segundo entrenamiento: se añadieron seis fotografías, para un total previsto de 246 muestras (62 lancha, 61 rapido, 62 ferry, 61 otro). Se exportaron nuevos modelos TF.js y TFLite, incluidos en esta entrega. No se dispone de la matriz ni de métricas internas verificadas del segundo entrenamiento. Las variantes no son fotografías propias independientes.

## Pruebas web

| Versión | Clase esperada | Predicción | Confianza mostrada | Resultado |
|---|---|---|---:|---|
| 1 | lancha | ferry | 72 % | Error |
| 1 | rapido | rapido | 56 % | Acierto |
| 1 | ferry | ferry | 100 % | Acierto |
| 1 | otro | otro | 82 % | Acierto |
| 2 | lancha | lancha | 100 % | Acierto |

La primera versión obtuvo 3/4 aciertos en estas pruebas funcionales. La segunda reconoció la lancha que antes fallaba, pero esa fotografía fue incorporada al entrenamiento; no constituye una prueba independiente. La confianza mostrada no equivale a la precisión general del modelo. Las capturas se encuentran en `ml/teachable-machine/evidencias_web/`.

## Modelos incluidos

- React: `frontend/public/modelo-embarcaciones/` (model.json, metadata.json, weights.bin).
- Android: `android/app/src/main/assets/` (model_unquant.tflite, labels.txt).
- Clases: lancha, rapido, ferry, otro.

## Estado de la entrega

Se comprobó el funcionamiento web y el registro de clasificaciones en Django. Quedan pendientes la compilación y prueba de Android, la evaluación con 40 fotografías independientes y el enlace al proyecto editable en Google Drive. El video se omitió según la indicación del instructor comunicada por la estudiante.

## Pruebas automáticas

- Backend Express: `cd backend && npm test` (14 pruebas con base de datos simulada; no requiere MySQL).
- Django: `cd riorutas-ml && .venv\Scripts\python.exe manage.py test` (13 pruebas: validación, predicción neuronal/publicada/referencial, historial de clasificaciones).
- Frontend: `cd frontend && npm run build`.

## Mejoras de calidad (revisión posterior)

- Backend: código separado en `src/app.js` y `src/validacion.js`; validación de identificadores; error 404/409 claros (por ejemplo, no se puede eliminar una ruta con viajes); `GET /api/salud`; el CSV neutraliza fórmulas de Excel; el listado de viajes incluye nombres de ruta y embarcación.
- Django: `settings.py` y `urls.py` ordenados; `GET /api/clasificaciones/?limit=N` (máximo 100); `prediccion` es ahora un paquete Python con pruebas.
- Frontend: cliente HTTP común (`src/api.js`, usa `VITE_CRUD_URL` y `VITE_ML_URL`; antes una URL estaba fija), formularios controlados, tabla de viajes con nombres, probabilidades por clase y aviso de confianza baja al clasificar, y carga diferida de TensorFlow.js (el bundle inicial pasó de 1,09 MB a 204 kB).
- No se modificaron modelos, datos, notebook ni el código Android; la app Android sigue sin compilarse ni probarse.

## Declaración de uso de IA — T08

Se utilizó ChatGPT para integrar los ejemplos del instructor, desarrollar la aplicación Android, preparar variantes de imágenes, organizar y etiquetar las clases, corregir errores y documentar el proyecto. La estudiante realizó los entrenamientos, exportaciones y pruebas web en su equipo.

La revisión de calidad descrita arriba (refactorización, pruebas automáticas y documentación) se realizó con Claude (Anthropic). Esas pruebas se ejecutaron con una base de datos simulada, no con MySQL real.
