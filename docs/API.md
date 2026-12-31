# Contrat d'API - FlyKit

Ce fichier décrit toutes les URLs du backend (Django) et le JSON que chacune reçoit ou renvoie.
Les noms des champs sont les mêmes que les colonnes de la base de données.

## Règles communes

- Adresse du backend en local : `http://localhost:8000/api`
- Il faut être connecté pour tout, sauf : inscription, connexion, pays, destinations, visa et météo.
- Être connecté = envoyer l'en-tête `Authorization: Token <le_token>`
  (le token est reçu à l'inscription ou à la connexion, il est valable 7 jours).
- Dates : `"2027-02-10"` (date) ou `"2027-02-10T08:00:00"` (date + heure, heure belge).
  Les réponses ajoutent le fuseau : `"2027-02-10T08:00:00+01:00"`.
- En cas d'erreur, la réponse contient le message à afficher :
  `{ "detail": "Pas trouvé." }`, `{ "nomDuChamp": ["message"] }` ou `["message"]`.

| Méthode | Signification |
|---|---|
| GET | lire |
| POST | créer |
| PUT | modifier tout |
| PATCH | modifier un ou quelques champs |
| DELETE | supprimer |

| Code | Signification |
|---|---|
| 200 / 201 | OK / créé |
| 204 | OK, rien à renvoyer |
| 400 | données invalides (le message dit pourquoi) |
| 401 | pas connecté, ou token expiré |
| 404 | n'existe pas (ou n'appartient pas à l'utilisateur connecté) |
| 503 | service externe indisponible (météo, vols) |

## Statut

| Partie | Statut |
|---|---|
| Comptes | prêt |
| Pays, destinations, visa | prêt |
| Voyages | prêt |
| Dépenses et rappels | prêt |
| Documents | prêt |
| Météo | prêt |
| Vols | prêt (il faut une clé SerpApi dans le fichier `.env`) |

## Compte de test

`demo@flykit.test` / `demo1234` (il a déjà un voyage en Guadeloupe).

---

## 1. Comptes

| Méthode | URL | Rôle |
|---|---|---|
| POST | `/api/inscription/` | créer un compte (connecte directement) |
| POST | `/api/connexion/` | se connecter et recevoir le token |
| POST | `/api/deconnexion/` | se déconnecter (réponse 204, React oublie le token) |
| GET | `/api/moi/` | infos de l'utilisateur connecté |
| PATCH | `/api/moi/` | modifier `nom` et `prenom` (l'email ne peut pas changer) |

```json
POST /api/inscription/
envoi :
{ "nom": "Epanti", "prenom": "Susu", "email": "susu@mail.com", "mdp": "Voyage2027!",
  "codePays": "BE", "accepteCGU": true }
réponse (201) :
{ "token": "eyJlbWFpbCI6...", "utilisateur": { "nom": "Epanti", "prenom": "Susu", "email": "susu@mail.com", "codePays": "BE" } }
```

- `codePays` = la nationalité (doit exister dans `/api/pays/`).
- `accepteCGU` doit valoir `true`.
- Mot de passe : règles de Django (8 caractères minimum, pas trop courant, pas que des chiffres).

```json
POST /api/connexion/
envoi :   { "email": "susu@mail.com", "mdp": "Voyage2027!" }
réponse : { "token": "eyJlbWFpbCI6...", "utilisateur": { ... } }
erreur :  { "non_field_errors": ["Email ou mot de passe incorrect."] }
```

```json
GET /api/moi/
{ "nom": "Epanti", "prenom": "Susu", "email": "susu@mail.com", "codePays": "BE" }
```

## 2. Pays et destinations

| Méthode | URL | Rôle |
|---|---|---|
| GET | `/api/pays/?search=ja` | liste des pays (recherche facultative sur le nom ou le code) |
| GET | `/api/pays/<codePays>/` | fiche complète d'un pays |
| GET | `/api/destinations/?codePays=GP` | villes / aéroports (filtre facultatif) |
| GET | `/api/visa/?passeport=BE&destination=JP` | visa nécessaire ? |

```json
GET /api/pays/
[ { "codePays": "JP", "nomPays": "Japon" }, { "codePays": "GP", "nomPays": "Guadeloupe" } ]
```

```json
GET /api/pays/GP/
{ "codePays": "GP", "nomPays": "Guadeloupe", "prise": "C/E", "conduite": "droite",
  "decalageHoraire": "-05:00:00", "langues": ["français", "créole"], "monnaie": "euro",
  "numerosUtiles": [ { "libelle": "SAMU", "numero": "15", "categorie": "urgence",
                       "description": "Urgence médicale" } ],
  "vaccins": [ { "nomVaccin": "Fièvre jaune", "statut": "obligatoire" } ] }
```

`decalageHoraire` = décalage avec la Belgique (heure d'hiver).

```json
GET /api/destinations/
[ { "idDestination": 3, "ville": "Pointe-à-Pitre", "codeAeroport": "PTP", "codePays": "GP",
    "latitude": 16.27, "longitude": -61.53 } ]
```

```json
GET /api/visa/?passeport=BE&destination=JP
{ "codePaysPasseport": "BE", "codePaysDestination": "JP", "typeVisa": "sans visa", "dureeMax": 90 }
```

`territoireDe` : pour un territoire (Guadeloupe, Martinique, Porto Rico...), le Passport Index n'a pas
de ligne : j'utilise les règles du pays dont il dépend, et `territoireDe` donne ce pays (ex : `"FR"`).
Pour un vrai pays, `territoireDe` vaut `null`.

## 3. Voyages

| Méthode | URL | Rôle |
|---|---|---|
| GET | `/api/voyages/` | mes voyages (triés par date d'aller) |
| POST | `/api/voyages/` | créer un voyage |
| GET | `/api/voyages/<idVoyage>/` | voir un voyage |
| PUT / PATCH | `/api/voyages/<idVoyage>/` | modifier un voyage |
| DELETE | `/api/voyages/<idVoyage>/` | supprimer un voyage (avec ses rappels et dépenses) |

```json
POST /api/voyages/
envoi :
{ "dateAller": "2027-02-10T08:00:00", "dateRetour": "2027-02-24T18:00:00",
  "budget": 1200.00, "nbVoyageurs": 1, "aeroportDepart": "BRU", "idDestination": 3 }
```

```json
GET /api/voyages/
[ { "idVoyage": 1, "dateAller": "2027-02-10T08:00:00+01:00", "dateRetour": "2027-02-24T18:00:00+01:00",
    "budget": "1200.00", "nbVoyageurs": 1, "aeroportDepart": "BRU",
    "destination": { "idDestination": 3, "ville": "Pointe-à-Pitre", "codeAeroport": "PTP",
                     "codePays": "GP", "latitude": 16.27, "longitude": -61.53 } } ]
```

On envoie `idDestination` (un numéro), on reçoit `destination` (l'objet complet).

## 4. Dépenses et rappels (dans un voyage)

| Méthode | URL | Rôle |
|---|---|---|
| GET | `/api/voyages/<idVoyage>/depenses/` | dépenses du voyage |
| POST | `/api/voyages/<idVoyage>/depenses/` | ajouter une dépense |
| PUT / PATCH | `/api/depenses/<idDepense>/` | modifier une dépense |
| DELETE | `/api/depenses/<idDepense>/` | supprimer une dépense |
| GET | `/api/voyages/<idVoyage>/rappels/` | rappels du voyage |
| POST | `/api/voyages/<idVoyage>/rappels/` | ajouter un rappel |
| PATCH | `/api/rappels/<idRappel>/` | modifier, ex : cocher "fait" |
| DELETE | `/api/rappels/<idRappel>/` | supprimer un rappel |

```json
dépense :
{ "idDepense": 5, "libelle": "Location voiture", "montant": "230.50",
  "dateDepense": "2027-02-11T10:00:00+01:00", "categorie": "transport" }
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
| POST | `/api/documents/` | envoyer un document, en `multipart/form-data` (voir ci-dessous) |
| DELETE | `/api/documents/<idDoc>/` | supprimer un document (et son fichier) |

Champs du formulaire : `nomDoc`, `typeDoc`, `fichier` (le fichier), et facultatifs
`descriptionDoc`, `dateExpiration`, `idVoyage`.

```js
// exemple en React
const form = new FormData()
form.append('nomDoc', 'Passeport')
form.append('typeDoc', 'identité')
form.append('fichier', fichierChoisi)
fetch('http://localhost:8000/api/documents/', { method: 'POST', headers: { Authorization: `Token ${token}` }, body: form })
```

```json
GET /api/documents/
[ { "idDoc": 1, "nomDoc": "Passeport", "typeDoc": "identité", "descriptionDoc": null,
    "fichier": "http://localhost:8000/media/documents/passeport.pdf", "dateExpiration": "2030-05-01",
    "idVoyage": null } ]
```

## 6. API externes

| Méthode | URL | Rôle |
|---|---|---|
| GET | `/api/meteo/<idDestination>/` | météo actuelle + 7 jours (Open-Meteo) |
| GET | `/api/vols/?depart=BRU,CRL&arrivee=PTP&date=2027-02-10&retour=2027-02-24` | prix des vols (SerpApi) |

```json
GET /api/meteo/3/
{ "idDestination": 3, "ville": "Pointe-à-Pitre",
  "actuelle": { "temperature": 28.1, "vent": 12, "codeMeteo": 2 },
  "jours": [ { "date": "2027-02-10", "min": 23, "max": 30, "probaPluie": 40, "codeMeteo": 61 } ] }
```

`codeMeteo` : code météo WMO (0 = ciel clair, 1-3 = nuageux, 61 = pluie, 95 = orage...).

Vols :
- `depart` accepte plusieurs aéroports séparés par une virgule (ex : `BRU,CRL,LIL`).
- `retour` est facultatif (sans lui : aller simple).
- Chaque recherche coûte 1 crédit SerpApi : le résultat est gardé 6 heures (`depuisCache: true`).

```json
{ "recherche": { "depart": "BRU,CRL", "arrivee": "PTP", "date": "2027-02-10", "retour": "2027-02-24" },
  "niveauPrix": "bas", "fourchetteHabituelle": [700, 900], "prixLePlusBas": 612,
  "vols": [ { "prix": 612, "dureeTotale": 720, "escales": 1, "compagnies": ["Air France"],
              "aeroportDepart": "BRU", "heureDepart": "2027-02-10 07:00",
              "aeroportArrivee": "PTP", "heureArrivee": "2027-02-10 14:00" } ],
  "lienGoogleFlights": "https://www.google.com/travel/flights?...", "depuisCache": false }
```

`niveauPrix` : `bas`, `normal` ou `eleve` (comparé aux prix habituels de ce trajet).
