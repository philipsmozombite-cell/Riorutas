from django.contrib import admin
from django.urls import path
from rest_framework.routers import DefaultRouter

from prediccion import views
from vision.views import ClasificacionViewSet

router = DefaultRouter()
router.register("api/clasificaciones", ClasificacionViewSet)

urlpatterns = [
    path("api/predecir/", views.predecir),
    path("api/modelo/", views.info_modelo),
    path("admin/", admin.site.urls),
    *router.urls,
]
