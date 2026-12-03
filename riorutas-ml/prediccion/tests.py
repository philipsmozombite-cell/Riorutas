from unittest import mock

from django.test import SimpleTestCase

from . import ml

VIAJE = {
    "origen": "Iquitos", "destino": "Requena", "tipo_embarcacion": "rapido",
    "sentido": "surcada", "temporada": "vaciante", "distancia_km": 160,
}
SIN_MODELO = mock.patch("prediccion.views.ml.predecir", side_effect=ml.ModeloNoDisponible("sin modelo"))


class PredecirTests(SimpleTestCase):
    def post(self, **cambios):
        return self.client.post("/api/predecir/", {**VIAJE, **cambios}, content_type="application/json")

    def test_distancia_invalida_devuelve_400(self):
        for distancia in (0, -5, 3001, "abc"):
            self.assertEqual(self.post(distancia_km=distancia).status_code, 400, distancia)

    def test_origen_igual_a_destino_devuelve_400(self):
        self.assertEqual(self.post(destino="IQUITOS").status_code, 400)

    def test_opciones_desconocidas_devuelven_400(self):
        self.assertEqual(self.post(tipo_embarcacion="bote").status_code, 400)
        self.assertEqual(self.post(sentido="lateral").status_code, 400)

    def test_respuesta_neuronal_incluye_mae_y_marca_demo(self):
        meta = {"mae_test": 0.6, "version": "demo-1.0", "demo": True}
        with mock.patch("prediccion.views.ml.predecir", return_value=(12.34, meta)):
            r = self.post().json()
        self.assertEqual(r["metodo"], "neuronal")
        self.assertEqual(r["horas_estimadas"], 12.3)
        self.assertTrue(r["demo"])

    def test_ruta_publicada_si_el_modelo_no_la_conoce(self):
        with mock.patch("prediccion.views.ml.predecir", side_effect=ml.RutaDesconocida("x")):
            r = self.post(destino="Yurimaguas", tipo_embarcacion="rapido", origen="Iquitos").json()
        self.assertEqual(r["metodo"], "publicado")
        self.assertEqual(r["horas_estimadas"], 24)
        self.assertTrue(r["fuente_url"].startswith("https://"))

    def test_referencial_ajusta_por_sentido_y_temporada(self):
        with SIN_MODELO:
            surcada = self.post(origen="A", destino="B", sentido="surcada").json()
            bajada = self.post(origen="A", destino="B", sentido="bajada").json()
        self.assertEqual(surcada["metodo"], "referencial")
        # 30 km/h * 0.85 * 0.9 (vaciante) = 22.95 km/h
        self.assertEqual(surcada["velocidad_referencia_kmh"], 22.95)
        self.assertGreater(surcada["horas_estimadas"], bajada["horas_estimadas"])

    def test_modelo_ausente_en_info_devuelve_503(self):
        with mock.patch("prediccion.views.ml.cargar", side_effect=ml.ModeloNoDisponible("sin modelo")):
            self.assertEqual(self.client.get("/api/modelo/").status_code, 503)


class MlTests(SimpleTestCase):
    def test_ruta_desconocida_se_detecta_antes_de_predecir(self):
        meta = {"rutas_entrenamiento": [["iquitos", "nauta"]]}
        with mock.patch.object(ml, "cargar", return_value=(mock.Mock(), mock.Mock(), meta)):
            with self.assertRaises(ml.RutaDesconocida):
                ml.predecir({**VIAJE, "origen": "Iquitos", "destino": "Requena"})
