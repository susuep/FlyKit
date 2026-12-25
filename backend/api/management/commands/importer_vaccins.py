# Commande : remplit les tables vaccin et concerne avec les vaccins conseilles pour chaque pays.
#
# Utilisation (dans le conteneur backend) :
#   python manage.py importer_vaccins              -> pays qui n'ont encore aucun vaccin
#   python manage.py importer_vaccins --remplacer  -> remplace les vaccins de tous les pays
#
# Source : CDC Travelers' Health (https://wwwnc.cdc.gov/travel), l'agence de sante americaine.
# Ses pages sont du domaine public. On lit le tableau "Vaccines and Medicines" de chaque pays.
# Le statut est simplifie en 3 valeurs : 'obligatoire', 'recommandé', 'selon le cas'.
# Ce sont des infos generales : avant un voyage, il faut toujours voir un medecin
# ou un centre de vaccination (en Belgique : l'Institut de Medecine Tropicale d'Anvers).
import html
import re
import time
import unicodedata

import requests
from django.core.management.base import BaseCommand, CommandError
from django.db import transaction

from api.models import Concerne, Pays, Vaccin

URL_CDC = 'https://wwwnc.cdc.gov'
URL_LISTE = URL_CDC + '/travel/destinations/list'
URL_PAYS_MONDE = 'https://raw.githubusercontent.com/mledoze/countries/master/countries.json'
ENTETES = {'User-Agent': 'Mozilla/5.0 (FlyKit - projet etudiant HELHa)'}

# noms des maladies : anglais (CDC) -> francais
MALADIES = {
    'hepatitis a': 'Hépatite A',
    'hepatitis b': 'Hépatite B',
    'typhoid': 'Typhoïde',
    'yellow fever': 'Fièvre jaune',
    'rabies': 'Rage',
    'japanese encephalitis': 'Encéphalite japonaise',
    'tick-borne encephalitis': 'Encéphalite à tiques',
    'cholera': 'Choléra',
    'meningococcal disease': 'Méningite à méningocoques',
    'polio': 'Polio',
    'malaria': 'Paludisme (traitement préventif)',
    'chikungunya': 'Chikungunya',
    'dengue': 'Dengue',
    'influenza': 'Grippe',
    'ebola': 'Ebola',
}
# lignes du tableau qu'on ignore : valables pour tous les voyages, ou liees a la vie privee
IGNOREES = {'routine vaccines', 'covid-19', 'measles', 'monkeypox', 'mpox'}

# noms du CDC qui ne ressemblent pas au nom anglais habituel du pays
NOMS_SPECIAUX = {
    'congo, republic of the': 'CG', 'democratic republic of the congo': 'CD',
    'virgin islands, british': 'VG', 'virgin islands, u.s.': 'VI', 'north korea': 'KP',
    'south korea': 'KR', 'burma (myanmar)': 'MM', 'cote d\'ivoire (ivory coast)': 'CI',
    'eswatini (swaziland)': 'SZ', 'micronesia': 'FM', 'east timor (timor-leste)': 'TL',
    'the bahamas': 'BS', 'the gambia': 'GM', 'macau sar': 'MO', 'hong kong sar': 'HK',
    'czechia (czech republic)': 'CZ', 'north macedonia': 'MK', 'vatican city': 'VA',
    'saint barthelemy': 'BL', 'saint martin': 'MF', 'sint maarten': 'SX', 'curacao': 'CW',
    'reunion': 'RE', 'palestine': 'PS', 'kosovo': 'XK', 'bahamas, the': 'BS', 'gambia, the': 'GM',
    'netherlands, the': 'NL', 'israel, the west bank and gaza': 'IL', 'bonaire': 'BQ', 'saba': 'BQ',
    'sint eustatius': 'BQ', 'wake island': 'UM',
}


def normaliser(nom):
    """'Côte d'Ivoire (France)' -> 'cote d'ivoire' : sans accents, sans parentheses, en minuscules."""
    nom = unicodedata.normalize('NFKD', html.unescape(nom)).encode('ascii', 'ignore').decode()
    return re.sub(r'\s+', ' ', nom).strip().lower()


def sans_parentheses(nom):
    return re.sub(r'\s*\(.*?\)', '', nom).strip()


def texte_brut(fragment_html):
    """Enleve les balises HTML et les espaces en trop."""
    return html.unescape(re.sub(r'\s+', ' ', re.sub(r'<.*?>', ' ', fragment_html))).strip()


def lire_vaccins(page):
    """Lit le tableau "Vaccines and Medicines" d'une page pays du CDC.
    Renvoie [('hepatitis a', 'Recommended for unvaccinated travelers...'), ...]"""
    debut = page.find('id="dest-vm-a"')
    if debut == -1:
        return []
    tableau = page[debut:page.find('</table>', debut)]
    lignes = re.findall(r'<td class="clinician-disease">(.*?)</td>\s*<td class="clinician-recomendations">(.*?)</td>',
                        tableau, re.S)
    return [(texte_brut(nom).lower(), texte_brut(conseil)) for nom, conseil in lignes]


def statut(maladie, conseil):
    """Traduit la recommandation du CDC en un statut simple (ou None pour ignorer la ligne)."""
    c = conseil.lower()
    # pas de vaccin conseille ici (ex : "Avoid bug bites")
    if not re.search(r'vaccin|recommend|required|consider', c):
        return None
    # "Vaccine is not recommended. ... Vaccine is not required." ou "generally not recommended"
    pas_conseille = re.search(r'(vaccine is|vaccination is generally|^) ?not recommended', c)
    # ... sauf si c'est seulement "pas recommande pour certains voyageurs" (ex : Bresil, fievre jaune)
    if pas_conseille and 'recommended for' not in c and 'required' not in c.replace('not required', ''):
        return None
    if 'required for all arriving travelers' in c or 'vaccine is required for all' in c:
        return 'obligatoire'
    if (re.search(r'recommended for (all|most|unvaccinated) travelers', c)
            or 'cdc recommends that travelers' in c):
        return 'recommandé'
    return 'selon le cas'  # depend des regions visitees, des activites, de la provenance...


class Command(BaseCommand):
    help = 'Ajoute les vaccins conseillés pour chaque pays (CDC Travelers\' Health).'

    def add_arguments(self, parser):
        parser.add_argument('--remplacer', action='store_true', help='remplace aussi les vaccins deja presents')

    def telecharger(self, url):
        try:
            reponse = requests.get(url, headers=ENTETES, timeout=30)
            reponse.raise_for_status()
            return reponse
        except requests.RequestException as erreur:
            raise CommandError(f'Impossible de télécharger {url} : {erreur}')

    def codes_par_nom(self):
        """Dictionnaire 'nom anglais du pays' -> code ISO (ex : 'japan' -> 'JP')."""
        codes = {}
        for pays in self.telecharger(URL_PAYS_MONDE).json():
            noms = [pays['name']['common'], pays['name']['official']] + pays.get('altSpellings', [])
            for nom in noms:
                codes.setdefault(normaliser(nom), pays['cca2'])
        codes.update(NOMS_SPECIAUX)
        return codes

    def handle(self, *args, **options):
        self.stdout.write('Téléchargement de la liste des pays du CDC...')
        codes = self.codes_par_nom()
        liste = self.telecharger(URL_LISTE).text
        liens = dict(re.findall(r'<a[^>]+href="(/travel/destinations/traveler/none/[^"]+)"[^>]*>(.*?)</a>', liste, re.S))

        pays_en_base = set(Pays.objects.values_list('codePays', flat=True))
        deja_remplis = set(Concerne.objects.values_list('codePays', flat=True))
        vaccins = {v.nomVaccin: v for v in Vaccin.objects.all()}

        a_faire, inconnus = {}, []
        for lien, nom in liens.items():
            nom = normaliser(texte_brut(nom))
            code = codes.get(nom) or codes.get(sans_parentheses(nom))
            if not code:
                inconnus.append(nom)
            elif code in pays_en_base and (options['remplacer'] or code not in deja_remplis):
                a_faire[code] = lien

        self.stdout.write(f'{len(a_faire)} pays à lire (environ 1 seconde par pays)...')
        nouveaux = []
        for numero, (code, lien) in enumerate(sorted(a_faire.items()), start=1):
            try:
                page = self.telecharger(URL_CDC + lien).text
            except CommandError as erreur:
                self.stderr.write(str(erreur))
                continue
            for maladie, conseil in lire_vaccins(page):
                if maladie in IGNOREES:
                    continue
                s = statut(maladie, conseil)
                if s is None:
                    continue
                nom_fr = MALADIES.get(maladie, maladie.capitalize())[:50]
                if nom_fr not in vaccins:
                    vaccins[nom_fr] = Vaccin.objects.create(nomVaccin=nom_fr)
                nouveaux.append(Concerne(idVaccin=vaccins[nom_fr], codePays_id=code, statut=s))
            if numero % 25 == 0:
                self.stdout.write(f'  {numero} / {len(a_faire)} pays lus')
            time.sleep(0.3)  # on laisse respirer le site du CDC

        with transaction.atomic():
            if options['remplacer']:
                Concerne.objects.filter(codePays__in=list(a_faire)).delete()
            Concerne.objects.bulk_create(nouveaux, batch_size=1000, ignore_conflicts=True)

        nb_pays = len({c.codePays_id for c in nouveaux})
        self.stdout.write(self.style.SUCCESS(f'Vaccins : {len(nouveaux)} recommandations ajoutées pour {nb_pays} pays.'))
        if inconnus:
            self.stdout.write(f'Pays du CDC non reconnus (ignorés) : {", ".join(sorted(inconnus))}')
