# Entrenamiento T08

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

## Archivos y reproducción

Las 240 variantes están en `variantes_demo/` y las seis fotos adicionales en `fotos_adicionales/`, organizadas por clase. En Teachable Machine, crear un proyecto de imágenes estándar, cargar las cuatro clases y entrenar. Exportar TF.js a `frontend/public/modelo-embarcaciones/` y TFLite Floating point a `android/app/src/main/assets/` (rutas relativas a la raíz del proyecto). Los modelos del segundo entrenamiento ya están incluidos. Para evaluar, usar 10 fotografías independientes por clase, excluyendo todas las referencias y variantes usadas en entrenamiento. Guardar el proyecto editable en Drive.

Pendiente: evaluación independiente, métricas internas de la segunda versión, prueba Android y enlace Drive.
