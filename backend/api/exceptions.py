# Messages d'erreur en francais pour toute l'API
from django.http import Http404
from rest_framework.exceptions import NotFound
from rest_framework.views import exception_handler


def gestionnaire_erreurs(exc, context):
    # "No Pays matches the given query." -> "Pas trouvé."
    if isinstance(exc, Http404):
        exc = NotFound('Pas trouvé.')
    return exception_handler(exc, context)
