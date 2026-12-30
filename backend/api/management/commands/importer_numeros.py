# Commande : remplit la table numeroUtile avec les numeros d'urgence de tous les pays.
#
# Utilisation (dans le conteneur backend) :
#   python manage.py importer_numeros              -> pays qui n'ont encore aucun numero
#   python manage.py importer_numeros --remplacer  -> remplace les numeros d'urgence de tous les pays
#
# Source : la base des numeros d'urgence d'Android (AOSP), celle qu'utilisent les telephones
# pour reconnaitre un appel d'urgence. Fichier eccdata.txt, licence Apache 2.0.
# Plus un complement ecrit a la main pour quelques territoires d'outre-mer.
import base64
import re

import requests
from django.core.management.base import BaseCommand, CommandError
from django.db import transaction

from api.models import NumeroUtile, Pays

URL_NUMEROS = ('https://android.googlesource.com/platform/packages/services/Telephony/'
               '+/refs/heads/main/ecc/input/eccdata.txt?format=TEXT')

# territoires absents de la base Android : on reprend les numeros de leur pays de rattachement
FRANCE = [('112', 'Urgences', 'Numéro d\'urgence européen'), ('15', 'SAMU', 'Urgence médicale'),
          ('17', 'Police', 'Police et gendarmerie'), ('18', 'Pompiers', 'Incendie et secours')]
ROYAUME_UNI = [('999', 'Urgences', 'Police, ambulance et pompiers'), ('112', 'Urgences', 'Numéro d\'urgence européen')]
AUSTRALIE = [('000', 'Urgences', 'Police, ambulance et pompiers')]
ANTILLES_NEERLANDAISES = [('911', 'Urgences', 'Police, ambulance et pompiers')]
COMPLEMENTS = {
    'MQ': FRANCE, 'YT': FRANCE, 'BL': FRANCE, 'MF': FRANCE,
    'GG': ROYAUME_UNI, 'JE': ROYAUME_UNI, 'IM': ROYAUME_UNI,
    'CC': AUSTRALIE, 'CX': AUSTRALIE, 'NF': AUSTRALIE,
    'CW': ANTILLES_NEERLANDAISES, 'SX': ANTILLES_NEERLANDAISES, 'BQ': ANTILLES_NEERLANDAISES,
    'AX': [('112', 'Urgences', 'Police, ambulance et pompiers')],
    'SJ': [('112', 'Police', 'Police'), ('113', 'Ambulance', 'Ambulance'), ('110', 'Pompiers', 'Pompiers')],
}

# types de service Android -> mots en francais
SERVICES = {
    'POLICE': 'police',
    'AMBULANCE': 'ambulance',
    'FIRE': 'pompiers',
    'MARINE_GUARD': 'garde-côtes',
    'MOUNTAIN_RESCUE': 'secours en montagne',
}


def lire_fichier(texte):
    """Transforme le fichier Android en dictionnaire :
    {'BE': [('112', ['POLICE', 'AMBULANCE', 'FIRE']), ('101', ['TYPE_UNSPECIFIED'])], ...}"""
    pays = {}
    # chaque pays est un bloc "countries { ... }" : on decoupe le texte a chaque "countries {"
    for bloc in re.split(r'\ncountries \{', texte)[1:]:
        code = re.search(r'iso_code: "([A-Z]{2})"', bloc)
        if not code:
            continue
        numeros = []
        for ecc in re.findall(r'eccs \{(.*?)\}', bloc, re.S):
            numero = re.search(r'phone_number: "([^"]+)"', ecc)
            if numero:
                numeros.append((numero.group(1), re.findall(r'types: (\w+)', ecc)))
        secours = re.search(r'ecc_fallback: "([^"]+)"', bloc)
        if not numeros and secours:
            numeros.append((secours.group(1), ['POLICE', 'AMBULANCE', 'FIRE']))
        pays[code.group(1)] = numeros
    return pays


def libelle_et_description(types):
    """['POLICE', 'AMBULANCE', 'FIRE'] -> ('Urgences', 'Police, ambulance et pompiers')"""
    services = [SERVICES[t] for t in types if t in SERVICES]
    if not services:
        return 'Autre urgence', 'Numéro d\'urgence (service non précisé)'
    if {'police', 'ambulance', 'pompiers'} <= set(services):
        return 'Urgences', 'Police, ambulance et pompiers'
    libelle = '/'.join(services).capitalize()
    if len(libelle) > 20:  # la colonne libelle fait 20 caracteres
        libelle = 'Urgences'
    texte = services[0] if len(services) == 1 else ', '.join(services[:-1]) + ' et ' + services[-1]
    return libelle, texte.capitalize()


class Command(BaseCommand):
    help = 'Ajoute les numéros d\'urgence de tous les pays (base Android).'

    def add_arguments(self, parser):
        parser.add_argument('--remplacer', action='store_true',
                            help='remplace aussi les numeros d\'urgence deja presents')

    def handle(self, *args, **options):
        self.stdout.write('Téléchargement des numéros d\'urgence (base Android)...')
        try:
            reponse = requests.get(URL_NUMEROS, timeout=30)
            reponse.raise_for_status()
            # googlesource renvoie le fichier encode en base64
            texte = base64.b64decode(reponse.text).decode('utf-8')
        except (requests.RequestException, ValueError) as erreur:
            raise CommandError(f'Impossible de télécharger les numéros : {erreur}')

        numeros_par_pays = lire_fichier(texte)
        pays_en_base = set(Pays.objects.values_list('codePays', flat=True))
        deja_remplis = set(NumeroUtile.objects.values_list('codePays', flat=True))

        nouveaux = []
        for code, numeros in numeros_par_pays.items():
            if code not in pays_en_base:
                continue
            if code in deja_remplis and not options['remplacer']:
                continue  # on ne touche pas aux numeros saisis a la main
            for numero, types in numeros:
                libelle, description = libelle_et_description(types)
                nouveaux.append(NumeroUtile(codePays_id=code, categorie='urgence', libelle=libelle,
                                            numero=numero[:20], description=description[:100]))

        # on complete les territoires que la base Android ne connait pas
        deja_dans_la_liste = {n.codePays_id for n in nouveaux}
        for code, numeros in COMPLEMENTS.items():
            if code not in pays_en_base or code in deja_dans_la_liste or code in numeros_par_pays:
                continue
            if code in deja_remplis and not options['remplacer']:
                continue
            for numero, libelle, description in numeros:
                nouveaux.append(NumeroUtile(codePays_id=code, categorie='urgence', libelle=libelle,
                                            numero=numero, description=description))

        with transaction.atomic():
            if options['remplacer']:
                NumeroUtile.objects.filter(categorie='urgence').delete()
            NumeroUtile.objects.bulk_create(nouveaux, batch_size=1000)

        nb_pays = len({n.codePays_id for n in nouveaux})
        self.stdout.write(self.style.SUCCESS(f'Numéros : {len(nouveaux)} numéros ajoutés pour {nb_pays} pays.'))
