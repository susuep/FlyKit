from rest_framework.decorators import api_view
from rest_framework.response import Response


@api_view(["GET"])
def bienvenue(request):
    donnees = {
        "message": "Bienvenue sur FlyKit ✈️",
        "prenom": "Susu",
    }
    return Response(donnees)