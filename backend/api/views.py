# Views de l'API FlyKit : la logique de chaque URL.
# Rappel du trajet d'une requete : URL -> View -> Serializer -> Modele -> MySQL
from django.contrib.auth.hashers import check_password
from django.db import transaction
from django.db.models import Q
from django.shortcuts import get_object_or_404
from rest_framework import generics, permissions, status
from rest_framework.exceptions import ValidationError
from rest_framework.parsers import FormParser, JSONParser, MultiPartParser
from rest_framework.response import Response
from rest_framework.views import APIView

from . import services_externes
from .authentification import creer_jeton
from .models import Depense, Destination, Document, Pays, Rappel, Utilisateur, Visa, Voyage
from .serializers import (
    ConnexionSerializer, DepenseSerializer, DestinationSerializer, DocumentSerializer,
    InscriptionSerializer, PaysDetailSerializer, PaysListeSerializer, RappelSerializer,
    UtilisateurSerializer, VisaSerializer, VoyageSerializer,
)


# ===== comptes =====

class InscriptionView(APIView):
    """POST /api/inscription/ : cree le compte (utilisateur + profil) et connecte directement."""
    permission_classes = [permissions.AllowAny]

    def post(self, request):
        serializer = InscriptionSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        utilisateur = serializer.save()
        return Response(
            {'token': creer_jeton(utilisateur), 'utilisateur': UtilisateurSerializer(utilisateur).data},
            status=status.HTTP_201_CREATED,
        )


class ConnexionView(APIView):
    """POST /api/connexion/ : verifie l'email et le mot de passe, renvoie le jeton."""
    permission_classes = [permissions.AllowAny]

    def post(self, request):
        serializer = ConnexionSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        utilisateur = Utilisateur.objects.filter(email__iexact=serializer.validated_data['email']).first()
        # check_password compare le mot de passe tape avec la version hachee de la base
        if utilisateur is None or not check_password(serializer.validated_data['mdp'], utilisateur.mdp):
            raise ValidationError({'non_field_errors': ['Email ou mot de passe incorrect.']})
        return Response({'token': creer_jeton(utilisateur), 'utilisateur': UtilisateurSerializer(utilisateur).data})


class DeconnexionView(APIView):
    """POST /api/deconnexion/ : le jeton n'est pas stocke cote serveur,
    c'est React qui l'oublie. On repond juste "OK, rien a renvoyer" (204)."""

    def post(self, request):
        return Response(status=status.HTTP_204_NO_CONTENT)


class MoiView(generics.RetrieveUpdateDestroyAPIView):
    """GET /api/moi/ : l'utilisateur connecte. PATCH : modifier nom et prenom (pas l'email)."""
    serializer_class = UtilisateurSerializer
    http_method_names = ['get', 'patch', 'delete']

    def get_object(self):
        return self.request.user

    def perform_destroy(self, utilisateur):
        from rest_framework.exceptions import PermissionDenied
        from .admin_numeros import est_admin
        from .comptes_donnees import supprimer_compte
        if est_admin(utilisateur):
            raise PermissionDenied('Retirez d’abord cette adresse de ADMIN_EMAILS.')
        supprimer_compte(utilisateur)


# ===== pays et infos pratiques =====

class PaysListeView(generics.ListAPIView):
    """GET /api/pays/?search=ja : liste des pays, triee par nom."""
    permission_classes = [permissions.AllowAny]
    serializer_class = PaysListeSerializer

    def get_queryset(self):
        recherche = self.request.query_params.get('search', '').strip()
        pays = Pays.objects.order_by('nomPays')
        if recherche:
            pays = pays.filter(Q(nomPays__icontains=recherche) | Q(codePays__icontains=recherche))
        return pays


class PaysDetailView(generics.RetrieveAPIView):
    """GET /api/pays/<codePays>/ : fiche complete d'un pays (ex : /api/pays/JP/)."""
    permission_classes = [permissions.AllowAny]
    serializer_class = PaysDetailSerializer

    def get_object(self):
        return get_object_or_404(
            Pays.objects.prefetch_related('numeros', 'concernes__idVaccin'),
            codePays__iexact=self.kwargs['code'],
        )


class DestinationListeView(generics.ListAPIView):
    """GET /api/destinations/?codePays=GP : villes et aeroports."""
    permission_classes = [permissions.AllowAny]
    serializer_class = DestinationSerializer

    def get_queryset(self):
        destinations = Destination.objects.order_by('ville')
        pays = self.request.query_params.get('codePays')
        if pays:
            destinations = destinations.filter(codePays__codePays__iexact=pays)
        return destinations


# Le Passport Index ne contient que les pays souverains : pour un territoire (Guadeloupe,
# Martinique, Porto Rico...), j'utilise les regles du pays dont il depend.
# C'est une approximation (certains territoires ont leurs propres regles), donc je le signale
# dans la reponse avec "territoireDe" pour que le front affiche un avertissement.
TERRITOIRES = {
    'GP': 'FR', 'MQ': 'FR', 'GF': 'FR', 'RE': 'FR', 'YT': 'FR', 'BL': 'FR', 'MF': 'FR', 'PM': 'FR',
    'NC': 'FR', 'PF': 'FR', 'WF': 'FR', 'TF': 'FR',
    'AI': 'GB', 'BM': 'GB', 'FK': 'GB', 'GG': 'GB', 'GI': 'GB', 'GS': 'GB', 'IM': 'GB', 'IO': 'GB',
    'JE': 'GB', 'KY': 'GB', 'MS': 'GB', 'PN': 'GB', 'SH': 'GB', 'TC': 'GB', 'VG': 'GB',
    'AS': 'US', 'GU': 'US', 'MP': 'US', 'PR': 'US', 'UM': 'US', 'VI': 'US',
    'AW': 'NL', 'BQ': 'NL', 'CW': 'NL', 'SX': 'NL',
    'CC': 'AU', 'CX': 'AU', 'HM': 'AU', 'NF': 'AU',
    'CK': 'NZ', 'NU': 'NZ', 'TK': 'NZ',
    'FO': 'DK', 'GL': 'DK', 'AX': 'FI', 'BV': 'NO', 'SJ': 'NO',
}


class VisaView(APIView):
    """GET /api/visa/?passeport=BE&destination=JP : faut-il un visa ?"""
    permission_classes = [permissions.AllowAny]

    def get(self, request):
        passeport = request.query_params.get('passeport', '').upper()
        destination = request.query_params.get('destination', '').upper()
        if not passeport or not destination:
            raise ValidationError('Indiquez ?passeport=XX&destination=YY (codes pays à 2 lettres).')
        # pour un territoire, je regarde les regles de son pays (pour le passeport et la destination)
        passeport_regle = TERRITOIRES.get(passeport, passeport)
        destination_regle = TERRITOIRES.get(destination, destination)
        if passeport_regle == destination_regle:
            # ex : passeport francais vers la Guadeloupe -> c'est chez soi
            return Response({'typeVisa': 'sans visa', 'dureeMax': None,
                             'codePaysPasseport': passeport, 'codePaysDestination': destination,
                             'territoireDe': destination_regle if destination_regle != destination else None})
        visa = get_object_or_404(Visa, codePaysPasseport=passeport_regle, codePaysDestination=destination_regle)
        donnees = VisaSerializer(visa).data
        # je renvoie les codes demandes, et je precise si j'ai utilise les regles d'un autre pays
        donnees['codePaysPasseport'] = passeport
        donnees['codePaysDestination'] = destination
        donnees['territoireDe'] = destination_regle if destination_regle != destination else None
        return Response(donnees)


# ===== voyages =====

def supprimer_voyage(voyage):
    """Supprime un voyage et ce qui en depend (rappels, depenses).
    Les tables n'ont pas de "on delete cascade", donc on le fait a la main."""
    with transaction.atomic():
        voyage.rappels.all().delete()
        voyage.depenses.all().delete()
        voyage.documents.update(idVoyage=None)  # les documents restent, sans voyage
        voyage.delete()


class VoyageListeView(generics.ListCreateAPIView):
    """GET /api/voyages/ (mes voyages) et POST (creer un voyage)."""
    serializer_class = VoyageSerializer

    def get_queryset(self):
        return (Voyage.objects.filter(email=self.request.user)
                .select_related('idDestination').order_by('dateAller'))

    def perform_create(self, serializer):
        # le voyage appartient toujours a l'utilisateur connecte
        serializer.save(email=self.request.user)


class VoyageDetailView(generics.RetrieveUpdateDestroyAPIView):
    """GET, PUT, PATCH, DELETE /api/voyages/<idVoyage>/ (seulement mes voyages)."""
    serializer_class = VoyageSerializer

    def get_queryset(self):
        return Voyage.objects.filter(email=self.request.user)

    def perform_destroy(self, voyage):
        supprimer_voyage(voyage)


class MonVoyageMixin:
    """Pour les URLs /api/voyages/<id_voyage>/... : retrouve le voyage
    et verifie qu'il appartient bien a l'utilisateur connecte (sinon 404)."""

    def voyage(self):
        return get_object_or_404(Voyage, idVoyage=self.kwargs['id_voyage'], email=self.request.user)


class RappelListeView(MonVoyageMixin, generics.ListCreateAPIView):
    """GET et POST /api/voyages/<idVoyage>/rappels/"""
    serializer_class = RappelSerializer

    def get_queryset(self):
        return Rappel.objects.filter(idVoyage=self.voyage()).order_by('dateRappel')

    def perform_create(self, serializer):
        serializer.save(idVoyage=self.voyage())


class RappelDetailView(generics.RetrieveUpdateDestroyAPIView):
    """GET, PATCH (ex : { "estFait": true }), PUT, DELETE /api/rappels/<idRappel>/"""
    serializer_class = RappelSerializer

    def get_queryset(self):
        return Rappel.objects.filter(idVoyage__email=self.request.user)


class DepenseListeView(MonVoyageMixin, generics.ListCreateAPIView):
    """GET et POST /api/voyages/<idVoyage>/depenses/"""
    serializer_class = DepenseSerializer

    def get_queryset(self):
        return Depense.objects.filter(idVoyage=self.voyage()).order_by('dateDepense')

    def perform_create(self, serializer):
        serializer.save(idVoyage=self.voyage())


class DepenseDetailView(generics.RetrieveUpdateDestroyAPIView):
    """GET, PUT, PATCH, DELETE /api/depenses/<idDepense>/"""
    serializer_class = DepenseSerializer

    def get_queryset(self):
        return Depense.objects.filter(idVoyage__email=self.request.user)


class DocumentListeView(generics.ListCreateAPIView):
    """GET /api/documents/ et POST (envoi d'un fichier en multipart/form-data)."""
    serializer_class = DocumentSerializer
    parser_classes = [MultiPartParser, FormParser, JSONParser]

    def get_queryset(self):
        return Document.objects.filter(email=self.request.user).order_by('idDoc')

    def perform_create(self, serializer):
        serializer.save(email=self.request.user)


class DocumentDetailView(generics.RetrieveDestroyAPIView):
    """GET et DELETE /api/documents/<idDoc>/"""
    serializer_class = DocumentSerializer

    def get_queryset(self):
        return Document.objects.filter(email=self.request.user)

    def perform_destroy(self, document):
        document.fichier.delete(save=False)  # supprime aussi le fichier sur le disque
        document.delete()


# ===== API externes =====

class MeteoView(APIView):
    """GET /api/meteo/<idDestination>/ : meteo actuelle + 7 jours (Open-Meteo, gratuit)."""
    permission_classes = [permissions.AllowAny]

    def get(self, request, id_destination):
        destination = get_object_or_404(Destination, idDestination=id_destination)
        meteo = services_externes.meteo(destination.latitude, destination.longitude)
        return Response({'idDestination': destination.idDestination, 'ville': destination.ville, **meteo})


class VolsView(APIView):
    """GET /api/vols/?depart=BRU,CRL&arrivee=PTP&date=2027-07-10&retour=2027-07-24
    Prix des vols via SerpApi (Google Flights). "depart" accepte plusieurs aeroports."""

    def get(self, request):
        depart = request.query_params.get('depart', '').upper()
        arrivee = request.query_params.get('arrivee', '').upper()
        date_aller = request.query_params.get('date', '')
        date_retour = request.query_params.get('retour') or None
        if not depart or not arrivee or not date_aller:
            raise ValidationError('Indiquez ?depart=BRU&arrivee=PTP&date=AAAA-MM-JJ (et &retour=AAAA-MM-JJ pour un aller-retour).')
        return Response(services_externes.vols(depart, arrivee, date_aller, date_retour))
