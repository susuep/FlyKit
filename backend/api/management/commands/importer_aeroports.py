# Commande : remplit la table destination avec les aeroports du monde (vols commerciaux).
#
# Utilisation (dans le conteneur backend) :
#   python manage.py importer_aeroports            -> ajoute les aeroports pas encore dans la base
#   python manage.py importer_aeroports --grands   -> seulement les grands aeroports (environ 600)
#
# Source : OurAirports (https://ourairports.com), donnees du domaine public.
# On garde les aeroports qui ont des vols reguliers et un code IATA (BRU, JFK...),
# avec leurs coordonnees : elles servent a la meteo (Open-Meteo).
import csv
import io
import re

import requests
from django.core.management.base import BaseCommand, CommandError
from django.db import transaction

from api.models import Destination, Pays

URL_AEROPORTS = 'https://raw.githubusercontent.com/davidmegginson/ourairports-data/main/airports.csv'


def nom_de_ville(aeroport):
    """'Paris (Orly, Val-de-Marne)' -> 'Paris'. Sans ville connue, on prend le nom de l'aeroport."""
    ville = re.sub(r'\s*\(.*?\)', '', aeroport['municipality']).strip()
    return (ville or aeroport['name'])[:50]


class Command(BaseCommand):
    help = 'Ajoute les aéroports du monde (OurAirports) dans la table destination.'

    def add_arguments(self, parser):
        parser.add_argument('--grands', action='store_true', help='seulement les grands aeroports')

    def handle(self, *args, **options):
        self.stdout.write('Téléchargement des aéroports (OurAirports)...')
        try:
            reponse = requests.get(URL_AEROPORTS, timeout=60)
            reponse.raise_for_status()
        except requests.RequestException as erreur:
            raise CommandError(f'Impossible de télécharger les aéroports : {erreur}')
        reponse.encoding = 'utf-8'

        types_gardes = {'large_airport'} if options['grands'] else {'large_airport', 'medium_airport'}
        pays_en_base = set(Pays.objects.values_list('codePays', flat=True))
        codes_existants = set(Destination.objects.values_list('codeAeroport', flat=True))

        nouveaux = []
        for aeroport in csv.DictReader(io.StringIO(reponse.text)):
            code = aeroport['iata_code'].strip().upper()
            if (aeroport['type'] not in types_gardes or aeroport['scheduled_service'] != 'yes'
                    or len(code) != 3 or code in codes_existants
                    or aeroport['iso_country'] not in pays_en_base):
                continue
            codes_existants.add(code)  # evite les doublons dans le fichier
            nouveaux.append(Destination(
                ville=nom_de_ville(aeroport),
                codeAeroport=code,
                latitude=float(aeroport['latitude_deg']),
                longitude=float(aeroport['longitude_deg']),
                codePays_id=aeroport['iso_country'],
            ))

        with transaction.atomic():
            Destination.objects.bulk_create(nouveaux, batch_size=1000)
        nb_pays = len({d.codePays_id for d in nouveaux})
        self.stdout.write(self.style.SUCCESS(f'Aéroports : {len(nouveaux)} ajoutés dans {nb_pays} pays.'))
