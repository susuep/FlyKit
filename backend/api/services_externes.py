# Appels aux API externes (meteo et vols).
# C'est le backend qui les appelle, jamais React : comme ca la cle SerpApi reste secrete.
import requests
from django.conf import settings
from django.core.cache import cache
from rest_framework.exceptions import APIException


class ServiceIndisponible(APIException):
    status_code = 503
    default_detail = 'Le service externe ne répond pas, réessayez plus tard.'


# ===== meteo : Open-Meteo (gratuit, sans cle) =====

URL_METEO = 'https://api.open-meteo.com/v1/forecast'


def meteo(latitude, longitude):
    cle_cache = f'meteo-{latitude}-{longitude}'
    resultat = cache.get(cle_cache)
    if resultat:
        return resultat

    try:
        reponse = requests.get(URL_METEO, timeout=10, params={
            'latitude': latitude,
            'longitude': longitude,
            'current': 'temperature_2m,weather_code,wind_speed_10m',
            'daily': 'temperature_2m_max,temperature_2m_min,precipitation_probability_max,weather_code',
            'timezone': 'auto',
        })
        reponse.raise_for_status()
        donnees = reponse.json()
    except (requests.RequestException, ValueError):
        raise ServiceIndisponible('La météo est indisponible pour le moment.')

    jours = donnees['daily']
    resultat = {
        'actuelle': {
            'temperature': donnees['current']['temperature_2m'],  # en degres
            'vent': donnees['current']['wind_speed_10m'],  # en km/h
            'codeMeteo': donnees['current']['weather_code'],  # code WMO : 0 = ciel clair, 61 = pluie...
        },
        'jours': [
            {
                'date': jours['time'][i],
                'min': jours['temperature_2m_min'][i],
                'max': jours['temperature_2m_max'][i],
                'probaPluie': jours['precipitation_probability_max'][i],  # en %
                'codeMeteo': jours['weather_code'][i],
            }
            for i in range(len(jours['time']))
        ],
    }
    cache.set(cle_cache, resultat, 60 * 30)  # on garde la meteo 30 minutes
    return resultat


# ===== vols : SerpApi (Google Flights) =====

URL_SERPAPI = 'https://serpapi.com/search.json'
NIVEAUX_PRIX = {'low': 'bas', 'typical': 'normal', 'high': 'eleve'}


def _simplifier_vol(offre):
    """Garde seulement ce qui est utile d'une offre de vol SerpApi."""
    segments = offre.get('flights', [])
    return {
        'prix': offre.get('price'),  # en euros
        'dureeTotale': offre.get('total_duration'),  # en minutes
        'escales': max(len(segments) - 1, 0),
        'compagnies': sorted({s.get('airline') for s in segments if s.get('airline')}),
        'aeroportDepart': segments[0]['departure_airport']['id'] if segments else None,
        'heureDepart': segments[0]['departure_airport'].get('time') if segments else None,
        'aeroportArrivee': segments[-1]['arrival_airport']['id'] if segments else None,
        'heureArrivee': segments[-1]['arrival_airport'].get('time') if segments else None,
    }


def vols(depart, arrivee, date_aller, date_retour=None):
    if not settings.SERPAPI_KEY:
        raise ServiceIndisponible('La recherche de vols n’est pas configurée : ajoutez SERPAPI_KEY dans le fichier .env.')

    # chaque recherche SerpApi coute 1 credit : on garde le resultat 6 heures
    cle_cache = f'vols-{depart}-{arrivee}-{date_aller}-{date_retour}'
    resultat = cache.get(cle_cache)
    if resultat:
        return {**resultat, 'depuisCache': True}

    parametres = {
        'engine': 'google_flights',
        'departure_id': depart,      # plusieurs aeroports possibles : "BRU,CRL"
        'arrival_id': arrivee,
        'outbound_date': date_aller,
        'type': 1 if date_retour else 2,  # 1 = aller-retour, 2 = aller simple
        'currency': 'EUR',
        'hl': 'fr',
        'api_key': settings.SERPAPI_KEY,
    }
    if date_retour:
        parametres['return_date'] = date_retour

    try:
        reponse = requests.get(URL_SERPAPI, params=parametres, timeout=30)
        donnees = reponse.json()
    except (requests.RequestException, ValueError):
        raise ServiceIndisponible('La recherche de vols est indisponible pour le moment.')
    if 'error' in donnees:
        raise ServiceIndisponible(f'SerpApi : {donnees["error"]}')

    offres = donnees.get('best_flights', []) + donnees.get('other_flights', [])
    offres = sorted((o for o in offres if o.get('price')), key=lambda o: o['price'])
    infos_prix = donnees.get('price_insights', {})
    resultat = {
        'recherche': {'depart': depart, 'arrivee': arrivee, 'date': date_aller, 'retour': date_retour},
        # "bas", "normal" ou "eleve" : est-ce un bon prix par rapport a d'habitude ?
        'niveauPrix': NIVEAUX_PRIX.get(infos_prix.get('price_level')),
        'fourchetteHabituelle': infos_prix.get('typical_price_range'),  # [min, max] en euros
        'prixLePlusBas': infos_prix.get('lowest_price') or (offres[0]['price'] if offres else None),
        'vols': [_simplifier_vol(o) for o in offres[:10]],  # les 10 moins chers
        'lienGoogleFlights': donnees.get('search_metadata', {}).get('google_flights_url'),
    }
    cache.set(cle_cache, resultat, 60 * 60 * 6)
    return {**resultat, 'depuisCache': False}
