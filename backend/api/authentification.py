# Connexion par jeton ("token") pour l'API FlyKit
#
# Principe :
# 1. A la connexion, le backend fabrique un jeton qui contient l'email de l'utilisateur,
#    signe avec la SECRET_KEY de Django (personne ne peut le falsifier).
# 2. React garde ce jeton et l'envoie a chaque requete dans l'en-tete :
#    Authorization: Token <le_jeton>
# 3. Pour chaque requete, on verifie la signature et on retrouve l'utilisateur.
#
# Avantage : pas besoin d'une table de plus dans la base pour stocker les jetons.
from django.core import signing
from rest_framework import authentication, exceptions

from .models import Utilisateur

SEL = 'flykit-jeton'  # "salt" : rend la signature propre a cet usage
DUREE_VALIDITE = 60 * 60 * 24 * 7  # un jeton est valable 7 jours (en secondes)


def creer_jeton(utilisateur):
    return signing.dumps({'email': utilisateur.email}, salt=SEL)


class JetonAuthentication(authentication.BaseAuthentication):
    mot_cle = 'Token'

    def authenticate(self, request):
        entete = authentication.get_authorization_header(request).decode('utf-8', 'ignore').split()
        # pas d'en-tete "Token ..." : la requete est anonyme
        if not entete or entete[0] != self.mot_cle:
            return None
        if len(entete) != 2:
            raise exceptions.AuthenticationFailed('Jeton invalide.')

        try:
            donnees = signing.loads(entete[1], salt=SEL, max_age=DUREE_VALIDITE)
        except signing.SignatureExpired:
            raise exceptions.AuthenticationFailed('Session expirée, reconnectez-vous.')
        except signing.BadSignature:
            raise exceptions.AuthenticationFailed('Jeton invalide.')

        utilisateur = Utilisateur.objects.filter(email=donnees.get('email')).first()
        if utilisateur is None:
            raise exceptions.AuthenticationFailed('Compte introuvable.')
        return (utilisateur, None)

    # permet a Django REST Framework de repondre 401 (et pas 403) sans jeton
    def authenticate_header(self, request):
        return self.mot_cle
