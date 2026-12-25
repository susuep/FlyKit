# Modeles Django de FlyKit
# Chaque classe represente une table creee par database/01_creation_tables.sql.
# managed = False : Django ne cree et ne modifie jamais ces tables,
# c'est le script SQL qui s'en occupe. Django lit et ecrit seulement les donnees.
# Les noms des attributs sont les memes que les noms des colonnes MySQL.
from django.db import models


class DecalageHoraireField(models.CharField):
    """Colonne MySQL de type TIME qui peut etre negative (ex : '-05:00:00').
    Django ne sait pas lire une heure negative : on demande a MySQL
    de la renvoyer sous forme de texte avec CAST(... AS CHAR)."""

    def select_format(self, compiler, sql, params):
        return f'CAST({sql} AS CHAR)', params


# ===== comptes =====

class Utilisateur(models.Model):
    email = models.CharField(primary_key=True, max_length=50)
    nom = models.CharField(max_length=50)
    prenom = models.CharField(max_length=30)
    mdp = models.CharField(max_length=255)  # mot de passe hache, jamais en clair

    class Meta:
        managed = False
        db_table = 'utilisateur'

    # Django REST Framework demande "request.user.is_authenticated"
    # pour savoir si quelqu'un est connecte : un utilisateur de la table l'est toujours.
    @property
    def is_authenticated(self):
        return True

    def __str__(self):
        return self.email


class Pays(models.Model):
    codePays = models.CharField(db_column='codePays', primary_key=True, max_length=2)
    nomPays = models.CharField(db_column='nomPays', max_length=50)
    prise = models.CharField(max_length=10)
    conduite = models.CharField(max_length=6)
    decalageHoraire = DecalageHoraireField(db_column='decalageHoraire', max_length=10)
    langue1 = models.CharField(max_length=30)
    langue2 = models.CharField(max_length=30, blank=True, null=True)
    langue3 = models.CharField(max_length=30, blank=True, null=True)
    monnaie = models.CharField(max_length=15)

    class Meta:
        managed = False
        db_table = 'pays'

    def __str__(self):
        return self.nomPays


class Profil(models.Model):
    idProfil = models.AutoField(db_column='idProfil', primary_key=True)
    dateAcceptationCGU = models.DateTimeField(db_column='dateAcceptationCGU')
    email = models.ForeignKey(Utilisateur, models.DO_NOTHING, db_column='email', related_name='profils')
    codePays = models.ForeignKey(Pays, models.DO_NOTHING, db_column='codePays', related_name='profils')  # nationalite

    class Meta:
        managed = False
        db_table = 'profil'


# ===== pays et infos pratiques =====

class Vaccin(models.Model):
    idVaccin = models.AutoField(db_column='idVaccin', primary_key=True)
    nomVaccin = models.CharField(db_column='nomVaccin', max_length=50)

    class Meta:
        managed = False
        db_table = 'vaccin'


class Concerne(models.Model):
    # cle primaire composee de deux colonnes (idVaccin + codePays)
    pk = models.CompositePrimaryKey('idVaccin', 'codePays')
    statut = models.CharField(max_length=15)  # ex : 'obligatoire', 'recommandé'
    idVaccin = models.ForeignKey(Vaccin, models.DO_NOTHING, db_column='idVaccin', related_name='concernes')
    codePays = models.ForeignKey(Pays, models.DO_NOTHING, db_column='codePays', related_name='concernes')

    class Meta:
        managed = False
        db_table = 'concerne'


class NumeroUtile(models.Model):
    idNumero = models.AutoField(db_column='idNumero', primary_key=True)
    categorie = models.CharField(max_length=20)
    description = models.CharField(max_length=100)
    libelle = models.CharField(max_length=20)
    numero = models.CharField(max_length=20)
    codePays = models.ForeignKey(Pays, models.DO_NOTHING, db_column='codePays', related_name='numeros')

    class Meta:
        managed = False
        db_table = 'numeroUtile'


class Visa(models.Model):
    idVisa = models.AutoField(db_column='idVisa', primary_key=True)
    typeVisa = models.CharField(db_column='typeVisa', max_length=20)
    dureeMax = models.SmallIntegerField(db_column='dureeMax', blank=True, null=True)
    # deux cles etrangeres vers Pays : il faut deux related_name differents
    codePaysPasseport = models.ForeignKey(Pays, models.DO_NOTHING, db_column='codePaysPasseport', related_name='visas_passeport')
    codePaysDestination = models.ForeignKey(Pays, models.DO_NOTHING, db_column='codePaysDestination', related_name='visas_destination')

    class Meta:
        managed = False
        db_table = 'visa'


class Destination(models.Model):
    idDestination = models.AutoField(db_column='idDestination', primary_key=True)
    ville = models.CharField(max_length=50)
    codeAeroport = models.CharField(db_column='codeAeroport', max_length=3)
    latitude = models.FloatField()
    longitude = models.FloatField()
    codePays = models.ForeignKey(Pays, models.DO_NOTHING, db_column='codePays', related_name='destinations')

    class Meta:
        managed = False
        db_table = 'destination'


# ===== voyages =====

class Voyage(models.Model):
    idVoyage = models.AutoField(db_column='idVoyage', primary_key=True)
    budget = models.DecimalField(max_digits=8, decimal_places=2)
    nbVoyageurs = models.SmallIntegerField(db_column='nbVoyageurs')
    dateAller = models.DateTimeField(db_column='dateAller')
    dateRetour = models.DateTimeField(db_column='dateRetour')
    aeroportDepart = models.CharField(db_column='aeroportDepart', max_length=3)
    idDestination = models.ForeignKey(Destination, models.DO_NOTHING, db_column='idDestination', related_name='voyages')
    email = models.ForeignKey(Utilisateur, models.DO_NOTHING, db_column='email', related_name='voyages')

    class Meta:
        managed = False
        db_table = 'voyage'


class Rappel(models.Model):
    idRappel = models.AutoField(db_column='idRappel', primary_key=True)
    nomRappel = models.CharField(db_column='nomRappel', max_length=30)
    dateRappel = models.DateField(db_column='dateRappel')
    description = models.CharField(max_length=100, blank=True, null=True)
    estFait = models.BooleanField(db_column='estFait', default=False)
    idVoyage = models.ForeignKey(Voyage, models.DO_NOTHING, db_column='idVoyage', related_name='rappels')

    class Meta:
        managed = False
        db_table = 'rappel'


class Depense(models.Model):
    idDepense = models.AutoField(db_column='idDepense', primary_key=True)
    libelle = models.CharField(max_length=30)
    montant = models.DecimalField(max_digits=8, decimal_places=2)
    dateDepense = models.DateTimeField(db_column='dateDepense')
    categorie = models.CharField(max_length=30)
    idVoyage = models.ForeignKey(Voyage, models.DO_NOTHING, db_column='idVoyage', related_name='depenses')

    class Meta:
        managed = False
        db_table = 'depense'


class Document(models.Model):
    idDoc = models.AutoField(db_column='idDoc', primary_key=True)
    nomDoc = models.CharField(db_column='nomDoc', max_length=30)
    typeDoc = models.CharField(db_column='typeDoc', max_length=30)
    descriptionDoc = models.CharField(db_column='descriptionDoc', max_length=100, blank=True, null=True)
    # FileField : le fichier est enregistre dans backend/media/documents/,
    # et la colonne "fichier" contient seulement son chemin
    fichier = models.FileField(upload_to='documents/', max_length=255)
    dateExpiration = models.DateField(db_column='dateExpiration', blank=True, null=True)
    email = models.ForeignKey(Utilisateur, models.DO_NOTHING, db_column='email', related_name='documents')
    idVoyage = models.ForeignKey(Voyage, models.DO_NOTHING, db_column='idVoyage', blank=True, null=True, related_name='documents')

    class Meta:
        managed = False
        db_table = 'document'
