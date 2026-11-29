# This is an auto-generated Django model module.
# You'll have to do the following manually to clean this up:
#   * Rearrange models' order
#   * Make sure each model has one field with primary_key=True
#   * Make sure each ForeignKey and OneToOneField has `on_delete` set to the desired behavior
#   * Remove `managed = False` lines if you wish to allow Django to create, modify, and delete the table
# Feel free to rename the models, but don't rename db_table values or field names.
from django.db import models


class Utilisateur(models.Model):
    nom = models.CharField(max_length=50)
    prenom = models.CharField(max_length=30)
    email = models.CharField(primary_key=True, max_length=50)
    mdp = models.CharField(max_length=255)

    class Meta:
        managed = False
        db_table = 'utilisateur'


class Pays(models.Model):
    nompays = models.CharField(db_column='nomPays', max_length=50)  # Field name made lowercase.
    prise = models.CharField(max_length=10)
    conduite = models.CharField(max_length=6)
    decalagehoraire = models.TimeField(db_column='decalageHoraire')  # Field name made lowercase.
    langue1 = models.CharField(max_length=30)
    langue2 = models.CharField(max_length=30, blank=True, null=True)
    langue3 = models.CharField(max_length=30, blank=True, null=True)
    monnaie = models.CharField(max_length=15)
    codepays = models.CharField(db_column='codePays', primary_key=True, max_length=2)  # Field name made lowercase.

    class Meta:
        managed = False
        db_table = 'pays'


class Vaccin(models.Model):
    idvaccin = models.AutoField(db_column='idVaccin', primary_key=True)  # Field name made lowercase.
    nomvaccin = models.CharField(db_column='nomVaccin', max_length=50)  # Field name made lowercase.

    class Meta:
        managed = False
        db_table = 'vaccin'


class Profil(models.Model):
    idprofil = models.AutoField(db_column='idProfil', primary_key=True)  # Field name made lowercase.
    dateacceptationcgu = models.DateTimeField(db_column='dateAcceptationCGU')  # Field name made lowercase.
    email = models.ForeignKey(Utilisateur, models.DO_NOTHING, db_column='email')
    codepays = models.ForeignKey(Pays, models.DO_NOTHING, db_column='codePays')  # Field name made lowercase.

    class Meta:
        managed = False
        db_table = 'profil'


class Document(models.Model):
    iddoc = models.AutoField(db_column='idDoc', primary_key=True)  # Field name made lowercase.
    nomdoc = models.CharField(db_column='nomDoc', max_length=30)  # Field name made lowercase.
    typedoc = models.CharField(db_column='typeDoc', max_length=30)  # Field name made lowercase.
    descriptiondoc = models.CharField(db_column='descriptionDoc', max_length=100, blank=True, null=True)  # Field name made lowercase.
    fichier = models.CharField(max_length=255)
    dateexpiration = models.DateField(db_column='dateExpiration', blank=True, null=True)  # Field name made lowercase.
    email = models.ForeignKey(Utilisateur, models.DO_NOTHING, db_column='email')
    idvoyage = models.ForeignKey('Voyage', models.DO_NOTHING, db_column='idVoyage', blank=True, null=True)  # Field name made lowercase.

    class Meta:
        managed = False
        db_table = 'document'


class Rappel(models.Model):
    idrappel = models.AutoField(db_column='idRappel', primary_key=True)  # Field name made lowercase.
    nomrappel = models.CharField(db_column='nomRappel', max_length=30)  # Field name made lowercase.
    daterappel = models.DateField(db_column='dateRappel')  # Field name made lowercase.
    description = models.CharField(max_length=100, blank=True, null=True)
    estfait = models.IntegerField(db_column='estFait')  # Field name made lowercase.
    idvoyage = models.ForeignKey('Voyage', models.DO_NOTHING, db_column='idVoyage')  # Field name made lowercase.

    class Meta:
        managed = False
        db_table = 'rappel'


class Voyage(models.Model):
    idvoyage = models.AutoField(db_column='idVoyage', primary_key=True)  # Field name made lowercase.
    budget = models.DecimalField(max_digits=8, decimal_places=2)
    nbvoyageurs = models.SmallIntegerField(db_column='nbVoyageurs')  # Field name made lowercase.
    dateretour = models.DateTimeField(db_column='dateRetour')  # Field name made lowercase.
    datealler = models.DateTimeField(db_column='dateAller')  # Field name made lowercase.
    aeroportdepart = models.CharField(db_column='aeroportDepart', max_length=3)  # Field name made lowercase.
    iddestination = models.ForeignKey('Destination', models.DO_NOTHING, db_column='idDestination')  # Field name made lowercase.
    email = models.ForeignKey(Utilisateur, models.DO_NOTHING, db_column='email')

    class Meta:
        managed = False
        db_table = 'voyage'


class Depense(models.Model):
    iddepense = models.AutoField(db_column='idDepense', primary_key=True)  # Field name made lowercase.
    libelle = models.CharField(max_length=30)
    montant = models.DecimalField(max_digits=8, decimal_places=2)
    datedepense = models.DateTimeField(db_column='dateDepense')  # Field name made lowercase.
    categorie = models.CharField(max_length=30)
    idvoyage = models.ForeignKey(Voyage, models.DO_NOTHING, db_column='idVoyage')  # Field name made lowercase.

    class Meta:
        managed = False
        db_table = 'depense'


class Numeroutile(models.Model):
    categorie = models.CharField(max_length=20)
    description = models.CharField(max_length=100)
    libelle = models.CharField(max_length=20)
    numero = models.CharField(max_length=20)
    idnumero = models.AutoField(db_column='idNumero', primary_key=True)  # Field name made lowercase.
    codepays = models.ForeignKey(Pays, models.DO_NOTHING, db_column='codePays')  # Field name made lowercase.

    class Meta:
        managed = False
        db_table = 'numeroUtile'


class Destination(models.Model):
    longitude = models.FloatField()
    latitude = models.FloatField()
    codeaeroport = models.CharField(db_column='codeAeroport', max_length=3)  # Field name made lowercase.
    ville = models.CharField(max_length=50)
    iddestination = models.AutoField(db_column='idDestination', primary_key=True)  # Field name made lowercase.
    codepays = models.ForeignKey(Pays, models.DO_NOTHING, db_column='codePays')  # Field name made lowercase.

    class Meta:
        managed = False
        db_table = 'destination'


class Concerne(models.Model):
    pk = models.CompositePrimaryKey('idvaccin', 'codepays')
    statut = models.CharField(max_length=15)
    idvaccin = models.ForeignKey(Vaccin, models.DO_NOTHING, db_column='idVaccin')  # Field name made lowercase.
    codepays = models.ForeignKey(Pays, models.DO_NOTHING, db_column='codePays')  # Field name made lowercase.

    class Meta:
        managed = False
        db_table = 'concerne'


class Visa(models.Model):
    idvisa = models.AutoField(db_column='idVisa', primary_key=True)  # Field name made lowercase.
    typevisa = models.CharField(db_column='typeVisa', max_length=20)  # Field name made lowercase.
    dureemax = models.SmallIntegerField(db_column='dureeMax', blank=True, null=True)  # Field name made lowercase.
    codepayspasseport = models.ForeignKey(Pays, models.DO_NOTHING, db_column='codePaysPasseport')  # Field name made lowercase.
    codepaysdestination = models.ForeignKey(Pays, models.DO_NOTHING, db_column='codePaysDestination', related_name='visa_codepaysdestination_set')  # Field name made lowercase.

    class Meta:
        managed = False
        db_table = 'visa'
