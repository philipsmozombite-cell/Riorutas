from rest_framework import viewsets

from .models import Clasificacion
from .serializers import ClasificacionSerializer

LIMITE_MAXIMO = 100


class ClasificacionViewSet(viewsets.ModelViewSet):
    """Historial de clasificaciones. GET admite ?limit=N (máximo 100)."""

    queryset = Clasificacion.objects.all()
    serializer_class = ClasificacionSerializer
    http_method_names = ["get", "post"]

    def get_queryset(self):
        consulta = super().get_queryset()
        if self.action != "list":
            return consulta
        try:
            limite = int(self.request.query_params.get("limit", LIMITE_MAXIMO))
        except ValueError:
            limite = LIMITE_MAXIMO
        return consulta[: max(1, min(limite, LIMITE_MAXIMO))]
