from django.test import TestCase


class ClasificacionApiTests(TestCase):
    def registrar(self, **extra):
        datos = {"tipo": "lancha", "confianza": 0.9, "origen": "web", **extra}
        return self.client.post("/api/clasificaciones/", datos, content_type="application/json")

    def test_registra_y_lista_mas_reciente_primero(self):
        self.assertEqual(self.registrar(tipo="lancha").status_code, 201)
        self.assertEqual(self.registrar(tipo="ferry", origen="android").status_code, 201)
        lista = self.client.get("/api/clasificaciones/").json()
        self.assertEqual([c["tipo"] for c in lista], ["ferry", "lancha"])

    def test_rechaza_confianza_fuera_de_rango(self):
        for valor in (-0.1, 1.5):
            self.assertEqual(self.registrar(confianza=valor).status_code, 400)

    def test_rechaza_tipo_y_origen_desconocidos(self):
        self.assertEqual(self.registrar(tipo="submarino").status_code, 400)
        self.assertEqual(self.registrar(origen="ios").status_code, 400)

    def test_limit_acota_el_listado(self):
        for _ in range(5):
            self.registrar()
        self.assertEqual(len(self.client.get("/api/clasificaciones/?limit=2").json()), 2)
        self.assertEqual(len(self.client.get("/api/clasificaciones/?limit=abc").json()), 5)
        self.assertEqual(len(self.client.get("/api/clasificaciones/?limit=0").json()), 1)

    def test_no_permite_editar_ni_borrar(self):
        self.registrar()
        self.assertEqual(self.client.delete("/api/clasificaciones/1/").status_code, 405)
        self.assertEqual(self.client.put("/api/clasificaciones/1/", {}, content_type="application/json").status_code, 405)
