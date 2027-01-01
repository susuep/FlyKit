"""Suppression d'un compte et dates de mise à jour des données."""
import json
from datetime import date

from django.conf import settings
from django.db import transaction
from django.http import FileResponse, Http404
from django.shortcuts import get_object_or_404
from rest_framework import permissions
from rest_framework.response import Response
from rest_framework.views import APIView

from .models import Document

SOURCES = {
    'infos': 'mledoze/countries et données de prises',
    'visas': 'Passport Index (données ouvertes)',
    'vaccins': 'CDC Travelers’ Health',
    'numeros': 'base des numéros d’urgence Android',
}


def _chemin():
    from pathlib import Path
    return Path(settings.MEDIA_ROOT) / 'maj.json'


def lire_dates():
    try:
        return json.loads(_chemin().read_text())
    except (OSError, ValueError):
        return {}


def noter_maj(cle):
    dates = lire_dates()
    dates[cle] = date.today().isoformat()
    _chemin().parent.mkdir(parents=True, exist_ok=True)
    _chemin().write_text(json.dumps(dates))


class SourcesView(APIView):
    permission_classes = [permissions.AllowAny]

    def get(self, request, code):
        dates = lire_dates()
        resultat = {}
        for cle, source in SOURCES.items():
            corrige = dates.get(f'{cle}:{code.upper()}')
            importe = dates.get(cle)
            resultat[cle] = {
                'source': source,
                'date': max(filter(None, [corrige, importe]), default=None),
                'corrige': bool(corrige) and corrige >= (importe or ''),
            }
        return Response(resultat)


class FichierDocumentView(APIView):
    """Seul le propriétaire connecté peut lire le fichier."""

    def get(self, request, pk):
        doc = get_object_or_404(Document, pk=pk, email=request.user)
        try:
            return FileResponse(doc.fichier.open('rb'))
        except (OSError, ValueError):
            raise Http404('Fichier introuvable.')


def supprimer_compte(utilisateur):
    from .views import supprimer_voyage
    with transaction.atomic():
        fichiers = [d.fichier for d in utilisateur.documents.all() if d.fichier]
        utilisateur.documents.all().delete()
        for voyage in utilisateur.voyages.all():
            supprimer_voyage(voyage)
        utilisateur.profils.all().delete()
        utilisateur.delete()
    for fichier in fichiers:
        fichier.delete(save=False)
