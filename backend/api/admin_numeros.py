"""Partie administrateur : numéros d'urgence, infos pratiques et statistiques."""
from django.conf import settings
from django.db.models import Count
from django.shortcuts import get_object_or_404
from rest_framework import generics, permissions, serializers
from rest_framework.response import Response
from rest_framework.views import APIView

from .comptes_donnees import noter_maj, supprimer_compte
from .models import Document, NumeroUtile, Pays, Utilisateur, Voyage


def est_admin(utilisateur):
    return getattr(utilisateur, 'email', '').lower() in settings.ADMIN_EMAILS


class EstAdmin(permissions.BasePermission):
    message = 'Réservé aux administrateurs.'

    def has_permission(self, request, view):
        return est_admin(request.user)


class NumeroAdminSerializer(serializers.ModelSerializer):
    class Meta:
        model = NumeroUtile
        fields = ['idNumero', 'libelle', 'numero', 'categorie', 'description']


class NumerosPaysView(generics.ListCreateAPIView):
    permission_classes = [EstAdmin]
    serializer_class = NumeroAdminSerializer
    pagination_class = None

    def pays(self):
        return get_object_or_404(Pays, pk=self.kwargs['code'].upper())

    def get_queryset(self):
        return NumeroUtile.objects.filter(codePays=self.pays()).order_by('idNumero')

    def perform_create(self, serializer):
        serializer.save(codePays=self.pays())
        noter_maj(f'numeros:{self.pays().pk}')


class NumeroView(generics.RetrieveUpdateDestroyAPIView):
    permission_classes = [EstAdmin]
    serializer_class = NumeroAdminSerializer
    queryset = NumeroUtile.objects.all()

    def perform_update(self, serializer):
        noter_maj(f'numeros:{serializer.save().codePays_id}')

    def perform_destroy(self, numero):
        noter_maj(f'numeros:{numero.codePays_id}')
        numero.delete()


class InfosSerializer(serializers.ModelSerializer):
    class Meta:
        model = Pays
        fields = ['monnaie', 'prise', 'conduite', 'langue1', 'langue2', 'langue3']

    def update(self, pays, champs):
        # on n'écrit que les champs modifiés (le décalage horaire reste intact)
        Pays.objects.filter(pk=pays.pk).update(**champs)
        pays.refresh_from_db(fields=list(champs))
        noter_maj(f'infos:{pays.pk}')
        return pays


class InfosPaysView(generics.RetrieveUpdateAPIView):
    permission_classes = [EstAdmin]
    serializer_class = InfosSerializer
    http_method_names = ['get', 'patch']

    def get_object(self):
        return get_object_or_404(Pays.objects.only('codePays', *InfosSerializer.Meta.fields), pk=self.kwargs['code'].upper())


class StatistiquesView(APIView):
    """Totaux anonymes : aucune donnée personnelle."""
    permission_classes = [EstAdmin]

    def get(self, request):
        top = (Voyage.objects.values('idDestination__ville')
               .annotate(total=Count('idVoyage')).order_by('-total')[:5])
        return Response({
            'utilisateurs': Utilisateur.objects.count(),
            'voyages': Voyage.objects.count(),
            'documents': Document.objects.count(),
            'destinations': [{'ville': d['idDestination__ville'], 'total': d['total']} for d in top],
        })


class UtilisateursView(APIView):
    permission_classes = [EstAdmin]

    def get(self, request):
        liste = Utilisateur.objects.annotate(nbVoyages=Count('voyages')).order_by('email')
        return Response([
            {'email': u.email, 'prenom': u.prenom, 'nom': u.nom, 'nbVoyages': u.nbVoyages, 'estAdmin': est_admin(u)}
            for u in liste
        ])

    def delete(self, request):
        utilisateur = get_object_or_404(Utilisateur, email=request.query_params.get('email', ''))
        if est_admin(utilisateur):
            return Response({'detail': 'Un administrateur ne peut pas être supprimé.'}, status=403)
        supprimer_compte(utilisateur)
        return Response(status=204)
