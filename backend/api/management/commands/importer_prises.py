# Commande : remplit la colonne "prise" de la table pays (types de prises electriques).
#
# Utilisation (dans le conteneur backend) :
#   python manage.py importer_prises              -> seulement les pays ou la prise vaut "inconnu"
#   python manage.py importer_prises --remplacer  -> tous les pays
#
# Source : fichier "residential power.csv" de la bibliotheque Python "fluids" (licence MIT),
# qui reprend les types de prises par pays (A, B, C...). Environ 200 pays,
# plus un complement ecrit a la main pour les territoires d'outre-mer.
import csv
import io

import requests
from django.core.management.base import BaseCommand, CommandError

from api.models import Pays

URL_PRISES = 'https://raw.githubusercontent.com/CalebBell/fluids/master/fluids/data/residential%20power.csv'

# pays et territoires absents du fichier : on complete a la main
# (territoires francais = prises francaises, territoires americains = prises americaines...)
COMPLEMENTS = {
    'GE': 'C/F', 'MT': 'G', 'HK': 'G', 'MO': 'D/M/G', 'SS': 'C/D', 'PS': 'C/H', 'VA': 'C/F/L',
    'KI': 'I', 'MH': 'A/B', 'GL': 'C/E/F/K', 'AX': 'C/F', 'SJ': 'C/F', 'EH': 'C/E',
    'GF': 'C/E', 'MQ': 'C/E', 'RE': 'C/E', 'YT': 'C/E', 'PM': 'C/E', 'WF': 'C/E', 'NC': 'C/E',
    'PF': 'C/E', 'BL': 'C/E', 'MF': 'C/E', 'TF': 'C/E',
    'PR': 'A/B', 'VI': 'A/B', 'MP': 'A/B', 'UM': 'A/B', 'AS': 'A/B/F/I',
    'AW': 'A/B/F', 'CW': 'A/B', 'SX': 'A/B', 'BQ': 'A/B', 'TC': 'A/B',
    'CK': 'I', 'NU': 'I', 'NF': 'I', 'CC': 'I', 'CX': 'I', 'TK': 'I', 'PN': 'I', 'IO': 'G',
}


def format_prises(texte):
    """'C, D, E, K' -> 'C/D/E/K'. La colonne fait 10 caracteres :
    si c'est trop long, on enleve les '/' ('A, B, C, D, E, F' -> 'ABCDEF')."""
    lettres = [p.strip() for p in texte.split(',') if p.strip()]
    avec_barres = '/'.join(lettres)
    return avec_barres if len(avec_barres) <= 10 else ''.join(lettres)[:10]


class Command(BaseCommand):
    help = 'Ajoute les types de prises électriques de chaque pays.'

    def add_arguments(self, parser):
        parser.add_argument('--remplacer', action='store_true', help='remplace aussi les prises deja saisies')

    def handle(self, *args, **options):
        self.stdout.write('Téléchargement des types de prises...')
        try:
            reponse = requests.get(URL_PRISES, timeout=30)
            reponse.raise_for_status()
        except requests.RequestException as erreur:
            raise CommandError(f'Impossible de télécharger les prises : {erreur}')
        reponse.encoding = 'utf-8'

        mis_a_jour = 0
        # le fichier est separe par des tabulations : Country, Country code, Plugs, voltage, frequence
        for ligne in csv.DictReader(io.StringIO(reponse.text), delimiter='\t'):
            code = ligne['Country code'].strip().upper()
            prises = format_prises(ligne['Plugs'])
            if not prises:
                continue
            pays = Pays.objects.filter(codePays=code)
            if not options['remplacer']:
                pays = pays.filter(prise='inconnu')  # on garde les prises saisies a la main
            mis_a_jour += pays.update(prise=prises)

        for code, prises in COMPLEMENTS.items():
            pays = Pays.objects.filter(codePays=code)
            if not options['remplacer']:
                pays = pays.filter(prise='inconnu')
            mis_a_jour += pays.update(prise=prises)

        restants = Pays.objects.filter(prise='inconnu').count()
        self.stdout.write(self.style.SUCCESS(f'Prises : {mis_a_jour} pays mis à jour, {restants} encore « inconnu ».'))
