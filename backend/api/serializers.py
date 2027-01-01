# Serializers de FlyKit : ils traduisent les modeles Python en JSON (et inversement).
# Les noms des champs JSON sont les memes que les colonnes de la base (voir docs/API.md).
from django.contrib.auth.hashers import make_password
from django.contrib.auth.password_validation import validate_password
from django.core.exceptions import ValidationError as DjangoValidationError
from django.db import transaction
from django.utils import timezone
from rest_framework import serializers

from .admin_numeros import est_admin
from .models import (
    Concerne, Depense, Destination, Document, NumeroUtile, Pays, Profil, Rappel,
    Utilisateur, Visa, Voyage,
)


# ===== comptes =====

class UtilisateurSerializer(serializers.ModelSerializer):
    """Ce qu'on montre d'un utilisateur (jamais le mot de passe).
    L'email ne peut pas etre modifie (c'est l'identifiant du compte)."""
    codePays = serializers.SerializerMethodField()
    estAdmin = serializers.SerializerMethodField()

    class Meta:
        model = Utilisateur
        fields = ['nom', 'prenom', 'email', 'codePays', 'estAdmin']
        read_only_fields = ['email']

    def get_estAdmin(self, utilisateur):
        return est_admin(utilisateur)

    def get_codePays(self, utilisateur):
        # la nationalite est dans la table profil
        profil = utilisateur.profils.first()
        return profil.codePays_id if profil else None


class InscriptionSerializer(serializers.Serializer):
    nom = serializers.CharField(max_length=50)
    prenom = serializers.CharField(max_length=30)
    email = serializers.EmailField(max_length=50)
    mdp = serializers.CharField(write_only=True)
    codePays = serializers.PrimaryKeyRelatedField(queryset=Pays.objects.all(), error_messages={
        'does_not_exist': 'Pays inconnu : « {pk_value} ».'})
    accepteCGU = serializers.BooleanField()

    def validate_email(self, valeur):
        valeur = valeur.strip().lower()
        if Utilisateur.objects.filter(email__iexact=valeur).exists():
            raise serializers.ValidationError('Un compte existe déjà avec cette adresse.')
        return valeur

    def validate_accepteCGU(self, valeur):
        if not valeur:
            raise serializers.ValidationError('Vous devez accepter les conditions générales d’utilisation.')
        return valeur

    def validate(self, donnees):
        # memes regles de mot de passe que Django (8 caracteres minimum, pas que des chiffres...)
        temporaire = Utilisateur(email=donnees['email'], nom=donnees['nom'], prenom=donnees['prenom'])
        try:
            validate_password(donnees['mdp'], user=temporaire)
        except DjangoValidationError as erreur:
            raise serializers.ValidationError({'mdp': list(erreur.messages)})
        return donnees

    def create(self, donnees):
        # deux tables a remplir : si l'une echoue, rien n'est enregistre (transaction)
        with transaction.atomic():
            utilisateur = Utilisateur.objects.create(
                email=donnees['email'],
                nom=donnees['nom'],
                prenom=donnees['prenom'],
                mdp=make_password(donnees['mdp']),  # on enregistre le mot de passe hache
            )
            Profil.objects.create(
                email=utilisateur,
                codePays=donnees['codePays'],
                dateAcceptationCGU=timezone.now(),
            )
        return utilisateur


class ConnexionSerializer(serializers.Serializer):
    email = serializers.EmailField()
    mdp = serializers.CharField(write_only=True)


# ===== pays et infos pratiques =====

class PaysListeSerializer(serializers.ModelSerializer):
    class Meta:
        model = Pays
        fields = ['codePays', 'nomPays']


class NumeroUtileSerializer(serializers.ModelSerializer):
    class Meta:
        model = NumeroUtile
        fields = ['libelle', 'numero', 'categorie', 'description']


class VaccinPaysSerializer(serializers.ModelSerializer):
    nomVaccin = serializers.CharField(source='idVaccin.nomVaccin')

    class Meta:
        model = Concerne
        fields = ['nomVaccin', 'statut']


class PaysDetailSerializer(serializers.ModelSerializer):
    """La fiche complete d'un pays."""
    langues = serializers.SerializerMethodField()
    numerosUtiles = NumeroUtileSerializer(source='numeros', many=True)
    vaccins = VaccinPaysSerializer(source='concernes', many=True)

    class Meta:
        model = Pays
        fields = ['codePays', 'nomPays', 'prise', 'conduite', 'decalageHoraire', 'langues',
                  'monnaie', 'numerosUtiles', 'vaccins']

    def get_langues(self, pays):
        # langue1, langue2, langue3 -> ["français", "créole"] (sans les cases vides)
        return [l for l in [pays.langue1, pays.langue2, pays.langue3] if l]


class DestinationSerializer(serializers.ModelSerializer):
    codePays = serializers.CharField(source='codePays_id')

    class Meta:
        model = Destination
        fields = ['idDestination', 'ville', 'codeAeroport', 'codePays', 'latitude', 'longitude']


class VisaSerializer(serializers.ModelSerializer):
    codePaysPasseport = serializers.CharField(source='codePaysPasseport_id')
    codePaysDestination = serializers.CharField(source='codePaysDestination_id')

    class Meta:
        model = Visa
        fields = ['codePaysPasseport', 'codePaysDestination', 'typeVisa', 'dureeMax']


# ===== voyages =====

class VoyageSerializer(serializers.ModelSerializer):
    # en lecture : la destination complete ; en ecriture : juste son numero (idDestination)
    destination = DestinationSerializer(source='idDestination', read_only=True)
    idDestination = serializers.PrimaryKeyRelatedField(queryset=Destination.objects.all(), write_only=True)

    class Meta:
        model = Voyage
        fields = ['idVoyage', 'dateAller', 'dateRetour', 'budget', 'nbVoyageurs', 'aeroportDepart',
                  'destination', 'idDestination']
        read_only_fields = ['idVoyage']

    def validate_nbVoyageurs(self, valeur):
        if valeur < 1:
            raise serializers.ValidationError('Il faut au moins 1 voyageur.')
        return valeur

    def validate_budget(self, valeur):
        if valeur < 0:
            raise serializers.ValidationError('Le budget ne peut pas être négatif.')
        return valeur

    def validate_aeroportDepart(self, valeur):
        return valeur.upper()

    def validate(self, donnees):
        aller = donnees.get('dateAller', getattr(self.instance, 'dateAller', None))
        retour = donnees.get('dateRetour', getattr(self.instance, 'dateRetour', None))
        if aller and retour and retour < aller:
            raise serializers.ValidationError({'dateRetour': ['La date de retour doit être après la date d’aller.']})
        return donnees


class RappelSerializer(serializers.ModelSerializer):
    class Meta:
        model = Rappel
        fields = ['idRappel', 'nomRappel', 'dateRappel', 'description', 'estFait']
        read_only_fields = ['idRappel']


class DepenseSerializer(serializers.ModelSerializer):
    class Meta:
        model = Depense
        fields = ['idDepense', 'libelle', 'montant', 'dateDepense', 'categorie']
        read_only_fields = ['idDepense']

    def validate_montant(self, valeur):
        if valeur < 0:
            raise serializers.ValidationError('Le montant ne peut pas être négatif.')
        return valeur


class DocumentSerializer(serializers.ModelSerializer):
    idVoyage = serializers.PrimaryKeyRelatedField(queryset=Voyage.objects.all(), required=False, allow_null=True)

    class Meta:
        model = Document
        fields = ['idDoc', 'nomDoc', 'typeDoc', 'descriptionDoc', 'fichier', 'dateExpiration', 'idVoyage']

    def to_representation(self, document):
        donnees = super().to_representation(document)
        donnees['fichier'] = bool(document.fichier)  # jamais d'adresse publique
        return donnees
        read_only_fields = ['idDoc']

    def validate_idVoyage(self, voyage):
        # on ne peut lier un document qu'a SES voyages
        if voyage and voyage.email_id != self.context['request'].user.email:
            raise serializers.ValidationError('Ce voyage ne vous appartient pas.')
        return voyage
