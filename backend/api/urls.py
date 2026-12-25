# Toutes les URLs de l'API (elles commencent par /api/, voir config/urls.py)
from django.urls import path

from . import views

urlpatterns = [
    # comptes
    path('inscription/', views.InscriptionView.as_view()),
    path('connexion/', views.ConnexionView.as_view()),
    path('deconnexion/', views.DeconnexionView.as_view()),
    path('moi/', views.MoiView.as_view()),

    # pays et infos pratiques
    path('pays/', views.PaysListeView.as_view()),
    path('pays/<str:code>/', views.PaysDetailView.as_view()),
    path('destinations/', views.DestinationListeView.as_view()),
    path('visa/', views.VisaView.as_view()),

    # voyages
    path('voyages/', views.VoyageListeView.as_view()),
    path('voyages/<int:pk>/', views.VoyageDetailView.as_view()),
    path('voyages/<int:id_voyage>/rappels/', views.RappelListeView.as_view()),
    path('rappels/<int:pk>/', views.RappelDetailView.as_view()),
    path('voyages/<int:id_voyage>/depenses/', views.DepenseListeView.as_view()),
    path('depenses/<int:pk>/', views.DepenseDetailView.as_view()),
    path('documents/', views.DocumentListeView.as_view()),
    path('documents/<int:pk>/', views.DocumentDetailView.as_view()),

    # API externes
    path('meteo/<int:id_destination>/', views.MeteoView.as_view()),
    path('vols/', views.VolsView.as_view()),
]
