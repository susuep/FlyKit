from django.contrib import admin
from django.urls import path
from comptes import views

urlpatterns = [
    path("admin/", admin.site.urls),
    path("api/bienvenue/", views.bienvenue),
]