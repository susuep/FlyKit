# Commande : remplit la base avec tous les pays du monde et les visas d'un passeport.
#
# Utilisation (dans le conteneur backend) :
#   python manage.py importer_pays                  -> ajoute les pays manquants + visas de TOUS les passeports
#   python manage.py importer_pays --passeport FR   -> visas pour un seul passeport (ici francais)
#   python manage.py importer_pays --maj            -> met aussi a jour les pays deja dans la base
#
# Sources :
#   - pays : mledoze/countries (https://github.com/mledoze/countries), donnees ouvertes (ODbL)
#   - fuseaux horaires : base tz officielle (paquet Python "tzdata", deja installe avec Django)
#   - visas : Passport Index Dataset (https://github.com/ilyankou/passport-index-dataset), licence MIT
# Les prises electriques ne sont dans aucune de ces sources : elles valent "inconnu"
# pour les nouveaux pays, a completer a la main. Vaccins et numeros utiles aussi.
import csv
import importlib.resources
import io
import statistics
from datetime import datetime, timezone
from zoneinfo import ZoneInfo

import requests
from django.core.management.base import BaseCommand, CommandError
from django.db import transaction

from api.models import Pays, Visa

URL_PAYS = 'https://raw.githubusercontent.com/mledoze/countries/master/countries.json'
URL_VISAS = 'https://raw.githubusercontent.com/ilyankou/passport-index-dataset/master/passport-index-tidy-iso2.csv'

# noms francais des langues et monnaies les plus courantes (sinon on garde le nom anglais / le code)
LANGUES = {
    'fra': 'français', 'eng': 'anglais', 'nld': 'néerlandais', 'deu': 'allemand', 'spa': 'espagnol',
    'por': 'portugais', 'ita': 'italien', 'ara': 'arabe', 'zho': 'chinois', 'jpn': 'japonais',
    'kor': 'coréen', 'rus': 'russe', 'tur': 'turc', 'pol': 'polonais', 'ell': 'grec', 'swe': 'suédois',
    'nor': 'norvégien', 'nob': 'norvégien', 'dan': 'danois', 'fin': 'finnois', 'ces': 'tchèque',
    'hun': 'hongrois', 'ron': 'roumain', 'bul': 'bulgare', 'hrv': 'croate', 'srp': 'serbe',
    'ukr': 'ukrainien', 'heb': 'hébreu', 'fas': 'persan', 'hin': 'hindi', 'urd': 'ourdou',
    'ben': 'bengali', 'tha': 'thaï', 'vie': 'vietnamien', 'ind': 'indonésien', 'msa': 'malais',
    'swa': 'swahili', 'amh': 'amharique', 'ber': 'amazighe', 'wol': 'wolof', 'lin': 'lingala',
    'cat': 'catalan', 'gle': 'irlandais', 'ltz': 'luxembourgeois', 'kin': 'kinyarwanda',
    'mlg': 'malgache', 'hat': 'créole haïtien', 'tgl': 'tagalog', 'fil': 'filipino', 'som': 'somali', 'afr': 'afrikaans', 'nep': 'népalais', 'zul': 'zoulou', 'xho': 'xhosa',
}
MONNAIES = {
    'EUR': 'euro', 'USD': 'dollar US', 'GBP': 'livre sterling', 'JPY': 'yen', 'CHF': 'franc suisse',
    'CAD': 'dollar canadien', 'AUD': 'dollar AU', 'CNY': 'yuan', 'MAD': 'dirham',
    'XOF': 'franc CFA', 'XAF': 'franc CFA', 'XPF': 'franc CFP', 'TND': 'dinar tunisien',
    'DZD': 'dinar algérien', 'NPR': 'roupie népal.', 'TRY': 'livre turque', 'BRL': 'réal', 'MXN': 'peso mexicain',
    'INR': 'roupie indienne', 'THB': 'baht', 'EGP': 'livre égypt.', 'ZAR': 'rand',
    'NGN': 'naira', 'KES': 'shilling kényan', 'CDF': 'franc congolais', 'RUB': 'rouble',
    'KRW': 'won', 'SEK': 'couronne SE', 'NOK': 'couronne NO', 'DKK': 'couronne DK',
    'PLN': 'zloty', 'CZK': 'couronne CZ', 'HUF': 'forint', 'AED': 'dirham émirien',
}
# pays ou l'on roule a gauche (tous les autres roulent a droite)
CONDUITE_A_GAUCHE = {
    'GB', 'IE', 'MT', 'CY', 'IM', 'JE', 'GG', 'JP', 'IN', 'PK', 'BD', 'LK', 'NP', 'BT', 'MV', 'TH',
    'MY', 'SG', 'ID', 'BN', 'TL', 'HK', 'MO', 'AU', 'NZ', 'PG', 'FJ', 'SB', 'TO', 'WS', 'KI', 'NR',
    'TV', 'CK', 'NU', 'NF', 'CX', 'CC', 'ZA', 'NA', 'BW', 'ZW', 'ZM', 'MW', 'MZ', 'TZ', 'KE', 'UG',
    'LS', 'SZ', 'MU', 'SC', 'JM', 'BS', 'BB', 'TT', 'GY', 'SR', 'AG', 'DM', 'GD', 'KN', 'LC', 'VC',
    'VG', 'VI', 'KY', 'AI', 'MS', 'BM', 'TC', 'FK', 'SH', 'PN',
}
# grands pays avec plusieurs fuseaux : on prend celui de la capitale ou de la plus grande ville
FUSEAU_PRINCIPAL = {
    'US': 'America/New_York', 'CA': 'America/Toronto', 'RU': 'Europe/Moscow', 'AU': 'Australia/Sydney',
    'BR': 'America/Sao_Paulo', 'MX': 'America/Mexico_City', 'ID': 'Asia/Jakarta', 'KZ': 'Asia/Almaty',
    'CD': 'Africa/Kinshasa', 'CL': 'America/Santiago', 'AR': 'America/Argentina/Buenos_Aires',
    'MN': 'Asia/Ulaanbaatar', 'ES': 'Europe/Madrid', 'PT': 'Europe/Lisbon', 'EC': 'America/Guayaquil',
    'NZ': 'Pacific/Auckland', 'CN': 'Asia/Shanghai', 'GL': 'America/Nuuk', 'KI': 'Pacific/Tarawa', 'FM': 'Pacific/Pohnpei', 'UA': 'Europe/Kyiv',
}
DATE_REFERENCE = datetime(2027, 1, 15, 12, 0, tzinfo=timezone.utc)  # un jour d'hiver (en Belgique)


def fuseaux_par_pays():
    """Lit la liste officielle des fuseaux horaires (zone.tab) : {'JP': ['Asia/Tokyo'], ...}"""
    texte = importlib.resources.files('tzdata').joinpath('zoneinfo', 'zone.tab').read_text()
    fuseaux = {}
    for ligne in texte.splitlines():
        if ligne and not ligne.startswith('#'):
            colonnes = ligne.split('\t')
            fuseaux.setdefault(colonnes[0], []).append(colonnes[2])
    return fuseaux


def decalage_avec_belgique(code, fuseaux):
    """Ecart entre l'heure du pays et l'heure belge en hiver, ex : Japon -> '08:00:00'."""
    noms = [FUSEAU_PRINCIPAL[code]] if code in FUSEAU_PRINCIPAL else fuseaux.get(code, [])
    if not noms:
        return '00:00:00'
    belgique = DATE_REFERENCE.astimezone(ZoneInfo('Europe/Brussels')).utcoffset()
    ecarts = sorted(int((DATE_REFERENCE.astimezone(ZoneInfo(n)).utcoffset() - belgique).total_seconds() // 60) for n in noms)
    ecart = statistics.median_low(ecarts)  # plusieurs fuseaux : celui du milieu
    signe = '-' if ecart < 0 else ''
    ecart = abs(ecart)
    return f'{signe}{ecart // 60:02d}:{ecart % 60:02d}:00'


def type_visa(exigence):
    """Traduit la colonne "Requirement" du Passport Index -> (typeVisa, dureeMax)."""
    if exigence.isdigit():
        return 'sans visa', int(exigence)  # un nombre = nombre de jours sans visa
    return {
        'visa free': ('sans visa', None),
        'visa on arrival': ('visa à l\'arrivée', None),
        'e-visa': ('e-visa', None),
        'eta': ('autorisation ETA', None),
        'visa required': ('visa requis', None),
        'no admission': ('entrée interdite', None),
    }.get(exigence.lower(), (None, None))


class Command(BaseCommand):
    help = 'Ajoute tous les pays du monde (mledoze/countries) et les visas d\'un passeport (Passport Index).'

    def add_arguments(self, parser):
        parser.add_argument('--passeport', default=None, help='un seul passeport (ex : BE). Sans option : tous les passeports')
        parser.add_argument('--maj', action='store_true', help='met aussi a jour les pays deja presents')

    def telecharger(self, url):
        try:
            reponse = requests.get(url, timeout=30)
            reponse.raise_for_status()
            return reponse
        except requests.RequestException as erreur:
            raise CommandError(f'Impossible de télécharger {url} : {erreur}')

    def handle(self, *args, **options):
        passeport = options['passeport'].upper() if options['passeport'] else None

        # ----- 1. les pays -----
        self.stdout.write('Téléchargement des pays (mledoze/countries)...')
        fuseaux = fuseaux_par_pays()
        existants = set(Pays.objects.values_list('codePays', flat=True))
        ajoutes = mis_a_jour = 0
        with transaction.atomic():
            for pays in self.telecharger(URL_PAYS).json():
                code = pays.get('cca2')
                if not code or (code in existants and not options['maj']):
                    continue
                codes_langues = list(pays.get('languages', {}).items())[:3]
                langues = [LANGUES.get(c, nom)[:30] for c, nom in codes_langues] or ['inconnue']
                codes_monnaies = list(pays.get('currencies', {}).items())
                monnaie = (MONNAIES.get(codes_monnaies[0][0], codes_monnaies[0][0]) if codes_monnaies else 'inconnue')[:15]
                valeurs = {
                    'nomPays': pays.get('translations', {}).get('fra', {}).get('common', code)[:50],
                    'conduite': 'gauche' if code in CONDUITE_A_GAUCHE else 'droite',
                    'decalageHoraire': decalage_avec_belgique(code, fuseaux),
                    'langue1': langues[0],
                    'langue2': langues[1] if len(langues) > 1 else None,
                    'langue3': langues[2] if len(langues) > 2 else None,
                    'monnaie': monnaie,
                }
                if code in existants:
                    Pays.objects.filter(codePays=code).update(**valeurs)  # on garde la prise deja saisie
                    mis_a_jour += 1
                else:
                    Pays.objects.create(codePays=code, prise='inconnu', **valeurs)
                    ajoutes += 1
        self.stdout.write(self.style.SUCCESS(f'Pays : {ajoutes} ajoutés, {mis_a_jour} mis à jour.'))

        # ----- 2. les visas -----
        tous_les_pays = set(Pays.objects.values_list('codePays', flat=True))
        if passeport and passeport not in tous_les_pays:
            raise CommandError(f'Le pays du passeport « {passeport} » n\'est pas dans la base.')
        quoi = f'le passeport {passeport}' if passeport else 'tous les passeports'
        self.stdout.write(f'Téléchargement des visas pour {quoi} (Passport Index)...')

        nouveaux_visas = []
        for ligne in csv.DictReader(io.StringIO(self.telecharger(URL_VISAS).text)):
            depart, destination = ligne['Passport'], ligne['Destination']
            if passeport and depart != passeport:
                continue
            # les deux pays doivent exister dans la table pays (cles etrangeres)
            if depart not in tous_les_pays or destination not in tous_les_pays or depart == destination:
                continue
            type_v, duree = type_visa(ligne['Requirement'].strip())
            if type_v is None:
                continue
            nouveaux_visas.append(Visa(codePaysPasseport_id=depart, codePaysDestination_id=destination,
                                       typeVisa=type_v, dureeMax=duree))

        with transaction.atomic():
            # on remplace les anciens visas par les nouveaux (si un probleme survient, rien n'est change)
            anciens = Visa.objects.filter(codePaysPasseport=passeport) if passeport else Visa.objects.all()
            anciens.delete()
            # bulk_create : un seul gros INSERT par paquet de 1000 lignes, au lieu d'une requete par ligne
            Visa.objects.bulk_create(nouveaux_visas, batch_size=1000)
        nb_passeports = len({v.codePaysPasseport_id for v in nouveaux_visas})
        self.stdout.write(self.style.SUCCESS(
            f'Visas : {len(nouveaux_visas)} lignes enregistrées pour {nb_passeports} passeport(s).'))
