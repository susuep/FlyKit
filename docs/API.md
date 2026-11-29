# Contrat d'API - FlyKit

Ce fichier décrit toutes les URLs du backend (Django) et le JSON que chacune reçoit ou renvoie.
Le frontend (React) peut travailler avec des fausses données qui ont exactement cette forme,
puis les remplacer par un vrai `fetch` quand l'URL est prête.

## Règles communes

- Adresse du backend en local : `http://localhost:8000`
- Toutes les URLs commencent par `/api/`
- Les noms des champs sont les mêmes que les colonnes de la base (`idVoyage`, `dateAller`...)
- Dates : `"2027-02-10"` (date) ou `"2027-02-10T08:00:00"` (date + heure)
- Sauf inscription, connexion et pays, il faut être connecté : envoyer l'en-tête
  `Authorization: Token <le_token>`

| Méthode | Signification |
|---|---|
| GET | lire |
| POST | créer |
| PUT | modifier tout |
| PATCH | modifier un seul champ |
| DELETE | supprimer |

## Statut

| Partie | Statut |
|---|---|
| Comptes | à faire |
| Pays et destinations | à faire |
| Voyages | à faire |
| Dépenses et rappels | à faire |
| Documents | à faire |
| Vols et météo | plus tard |

---

## 1. Comptes

| Méthode | URL | Rôle |
|---|---|---|
| POST | `/api/inscription/` | créer un compte |
| POST | `/api/connexion/` | se connecter et recevoir le token |
| GET | `/api/moi/` | infos de l'utilisateur connecté |

```json
POST /api/inscription/
envoi :
{ "nom": "Dupont", "prenom": "Susu", "email": "susu@mail.com", "mdp": "secret123",
  "codePays": "BE", "accepteCGU": true }
```

```json
POST /api/connexion/
envoi :   { "email": "susu@mail.com", "mdp": "secret123" }
réponse : { "token": "9944b09199c62bcf9418ad846dd0e4bb" }
```

```json
GET /api/moi/
{ "nom": "Dupont", "prenom": "Susu", "email": "susu@mail.com", "codePays": "BE" }
```

## 2. Pays et destinations

| Méthode | URL | Rôle |
|---|---|---|
| GET | `/api/pays/` | liste des pays |
| GET | `/api/pays/<codePays>/` | fiche complète d'un pays |
| GET | `/api/destinations/` | liste des villes / aéroports |
| GET | `/api/visa/?passeport=BE&destination=JP` | visa nécessaire ? |

```json
GET /api/pays/
[ { "codePays": "JP", "nomPays": "Japon" }, { "codePays": "GP", "nomPays": "Guadeloupe" } ]
```

```json
GET /api/pays/JP/
{ "codePays": "JP", "nomPays": "Japon", "prise": "A/B", "conduite": "gauche",
  "decalageHoraire": "08:00:00", "langues": ["japonais"], "monnaie": "yen",
  "numerosUtiles": [ { "libelle": "Police", "numero": "110", "categorie": "urgence",
                       "description": "Police nationale" } ],
  "vaccins": [ { "nomVaccin": "Encéphalite japonaise", "statut": "recommandé" } ] }
```

```json
GET /api/destinations/
[ { "idDestination": 3, "ville": "Pointe-à-Pitre", "codeAeroport": "PTP", "codePays": "GP",
    "latitude": 16.26, "longitude": -61.53 } ]
```

```json
GET /api/visa/?passeport=BE&destination=JP
{ "codePaysPasseport": "BE", "codePaysDestination": "JP", "typeVisa": "sans visa", "dureeMax": 90 }
```

## 3. Voyages

| Méthode | URL | Rôle |
|---|---|---|
| GET | `/api/voyages/` | mes voyages |
| POST | `/api/voyages/` | créer un voyage |
| GET | `/api/voyages/<idVoyage>/` | voir un voyage |
| PUT | `/api/voyages/<idVoyage>/` | modifier un voyage |
| DELETE | `/api/voyages/<idVoyage>/` | supprimer un voyage |

```json
GET /api/voyages/
[ { "idVoyage": 1, "dateAller": "2027-02-10T08:00:00", "dateRetour": "2027-02-24T18:00:00",
    "budget": 1200.00, "nbVoyageurs": 1, "aeroportDepart": "BRU",
    "destination": { "idDestination": 3, "ville": "Pointe-à-Pitre", "codeAeroport": "PTP",
                     "codePays": "GP" } } ]
```

```json
POST /api/voyages/
envoi :
{ "dateAller": "2027-02-10T08:00:00", "dateRetour": "2027-02-24T18:00:00",
  "budget": 1200.00, "nbVoyageurs": 1, "aeroportDepart": "BRU", "idDestination": 3 }
```

## 4. Dépenses et rappels (dans un voyage)

| Méthode | URL | Rôle |
|---|---|---|
| GET | `/api/voyages/<idVoyage>/depenses/` | dépenses du voyage |
| POST | `/api/voyages/<idVoyage>/depenses/` | ajouter une dépense |
| PUT | `/api/depenses/<idDepense>/` | modifier une dépense |
| DELETE | `/api/depenses/<idDepense>/` | supprimer une dépense |
| GET | `/api/voyages/<idVoyage>/rappels/` | rappels du voyage |
| POST | `/api/voyages/<idVoyage>/rappels/` | ajouter un rappel |
| PATCH | `/api/rappels/<idRappel>/` | cocher "fait" (`estFait`) |
| DELETE | `/api/rappels/<idRappel>/` | supprimer un rappel |

```json
dépense :
{ "idDepense": 5, "libelle": "Location voiture", "montant": 230.50,
  "dateDepense": "2027-02-11T10:00:00", "categorie": "transport" }
```

```json
rappel :
{ "idRappel": 2, "nomRappel": "Renouveler passeport", "dateRappel": "2027-01-05",
  "description": null, "estFait": false }

PATCH /api/rappels/2/
envoi : { "estFait": true }
```

## 5. Documents

| Méthode | URL | Rôle |
|---|---|---|
| GET | `/api/documents/` | mes documents |
| POST | `/api/documents/` | envoyer un document (fichier, en `multipart/form-data`) |
| DELETE | `/api/documents/<idDoc>/` | supprimer un document |

```json
GET /api/documents/
[ { "idDoc": 1, "nomDoc": "Passeport", "typeDoc": "identité", "descriptionDoc": null,
    "fichier": "/media/documents/passeport.pdf", "dateExpiration": "2030-05-01",
    "idVoyage": null } ]
```

## 6. Plus tard (API externes)

| Méthode | URL | Rôle |
|---|---|---|
| GET | `/api/vols/?depart=BRU&arrivee=PTP&date=2027-02-10` | prix des vols (SerpApi) |
| GET | `/api/meteo/<idDestination>/` | météo (Open-Meteo) |
