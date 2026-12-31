/**
 * Faux back-end pour tester le front-end seul (mode démonstration : npm run demo).
 * Il imite les URLs du vrai backend Django (voir docs/API.md).
 * Les données sont fictives ; elles sont gardées dans le navigateur (localStorage).
 */
import { ApiError } from './errors'

const DB_KEY = 'flykit_mock_db_v3'
const DELAY_MS = 150

function seed() {
  return {
    nextId: 100,
    utilisateurs: [
      { email: 'demo@flykit.test', nom: 'Demo', prenom: 'Test', codePays: 'BE', mdp: 'demo1234' },
    ],
    pays: [
      {
        codePays: 'GP', nomPays: 'Guadeloupe', prise: 'C/E', conduite: 'droite', decalageHoraire: '-05:00:00',
        langues: ['français', 'créole'], monnaie: 'euro',
        numerosUtiles: [
          { libelle: 'SAMU', numero: '15', categorie: 'urgence', description: 'Urgence médicale' },
          { libelle: 'Police', numero: '17', categorie: 'urgence', description: 'Police et gendarmerie' },
        ],
        vaccins: [
          { nomVaccin: 'Hépatite A', statut: 'recommandé' },
          { nomVaccin: 'Fièvre jaune', statut: 'selon le cas' },
        ],
      },
      {
        codePays: 'JP', nomPays: 'Japon', prise: 'A/B', conduite: 'gauche', decalageHoraire: '08:00:00',
        langues: ['japonais'], monnaie: 'yen',
        numerosUtiles: [
          { libelle: 'Police', numero: '110', categorie: 'urgence', description: 'Police' },
          { libelle: 'Ambulance/pompiers', numero: '119', categorie: 'urgence', description: 'Ambulance et pompiers' },
        ],
        vaccins: [{ nomVaccin: 'Hépatite B', statut: 'recommandé' }],
      },
    ],
    destinations: [
      { idDestination: 3, ville: 'Pointe-à-Pitre', codeAeroport: 'PTP', codePays: 'GP', latitude: 16.27, longitude: -61.53 },
      { idDestination: 4, ville: 'Tokyo', codeAeroport: 'HND', codePays: 'JP', latitude: 35.55, longitude: 139.78 },
    ],
    visas: [
      { codePaysPasseport: 'BE', codePaysDestination: 'GP', typeVisa: 'sans visa', dureeMax: null },
      { codePaysPasseport: 'BE', codePaysDestination: 'JP', typeVisa: 'sans visa', dureeMax: 90 },
    ],
    // un voyage d'exemple pour que la demo ne soit pas vide
    voyages: [
      {
        idVoyage: 1, email: 'demo@flykit.test', idDestination: 3, aeroportDepart: 'BRU', nbVoyageurs: 2,
        dateAller: '2027-07-10T00:00:00+02:00', dateRetour: '2027-07-24T00:00:00+02:00', budget: '1500.00',
      },
    ],
    rappels: [
      { idRappel: 1, idVoyage: 1, nomRappel: 'Réserver l’hôtel', dateRappel: '2027-03-01', description: null, estFait: true },
      { idRappel: 2, idVoyage: 1, nomRappel: 'Faire mes vaccins', dateRappel: '2027-05-29', description: null, estFait: false },
      { idRappel: 3, idVoyage: 1, nomRappel: 'Préparer la valise', dateRappel: '2027-07-08', description: null, estFait: false },
    ],
    depenses: [
      { idDepense: 1, idVoyage: 1, libelle: 'Billets d’avion', montant: '620.00', categorie: 'transport', dateDepense: '2027-01-15T12:00:00+01:00' },
    ],
    documents: [],
  }
}

let cache = null
function load() {
  if (cache) return cache
  try {
    cache = JSON.parse(localStorage.getItem(DB_KEY)) ?? seed()
  } catch {
    cache = seed()
  }
  return cache
}
function save() {
  try {
    localStorage.setItem(DB_KEY, JSON.stringify(cache))
  } catch {
    /* stockage indisponible : les données durent le temps de la page */
  }
}
const clone = (value) => (value === undefined ? null : JSON.parse(JSON.stringify(value)))
const pasTrouve = () => new ApiError(404, 'Pas trouvé.')

function publicUser({ email, nom, prenom, codePays }) {
  return { email, nom, prenom, codePays }
}

function currentUser(token) {
  const email = /^mock-token-(.+)$/.exec(token ?? '')?.[1]
  const user = email && load().utilisateurs.find((u) => u.email === email)
  if (!user) throw new ApiError(401, 'Informations d’authentification non fournies.')
  return user
}

function voyageOut(voyage) {
  const destination = load().destinations.find((d) => d.idDestination === voyage.idDestination)
  const { idDestination, email, ...reste } = voyage // eslint-disable-line no-unused-vars
  return { ...reste, destination }
}

export async function mockRequest(path, { method = 'GET', body, token } = {}) {
  await new Promise((resolve) => setTimeout(resolve, DELAY_MS))
  const data = load()
  const url = new URL(path, 'http://mock.local')
  const [root, first, second] = url.pathname.split('/').filter(Boolean)
  const id = Number(first)

  // ----- comptes -----
  if (root === 'inscription' && method === 'POST') {
    if (data.utilisateurs.some((u) => u.email === body?.email)) {
      throw new ApiError(400, 'E-mail : un compte existe déjà avec cette adresse.')
    }
    if ((body?.mdp ?? '').length < 8) throw new ApiError(400, 'Mot de passe : 8 caractères minimum.')
    if (!body?.accepteCGU) throw new ApiError(400, 'Vous devez accepter les conditions générales d’utilisation.')
    const user = { ...body }
    data.utilisateurs.push(user)
    save()
    return clone({ token: `mock-token-${user.email}`, utilisateur: publicUser(user) })
  }
  if (root === 'connexion' && method === 'POST') {
    const user = data.utilisateurs.find((u) => u.email === body?.email && u.mdp === body?.mdp)
    if (!user) throw new ApiError(400, 'Email ou mot de passe incorrect.')
    return clone({ token: `mock-token-${user.email}`, utilisateur: publicUser(user) })
  }
  if (root === 'deconnexion') return null

  // ----- infos publiques -----
  if (root === 'pays' && !first) {
    const search = (url.searchParams.get('search') ?? '').toLowerCase()
    return clone(
      data.pays
        .filter((p) => p.nomPays.toLowerCase().includes(search) || p.codePays.toLowerCase().includes(search))
        .map(({ codePays, nomPays }) => ({ codePays, nomPays })),
    )
  }
  if (root === 'pays') {
    const pays = data.pays.find((p) => p.codePays === first.toUpperCase())
    if (!pays) throw pasTrouve()
    return clone(pays)
  }
  if (root === 'destinations') {
    const code = (url.searchParams.get('codePays') ?? '').toUpperCase()
    return clone(data.destinations.filter((d) => !code || d.codePays === code))
  }
  if (root === 'visa') {
    const visa = data.visas.find(
      (v) => v.codePaysPasseport === url.searchParams.get('passeport') &&
        v.codePaysDestination === url.searchParams.get('destination'),
    )
    if (!visa) throw pasTrouve()
    return clone(visa)
  }
  if (root === 'meteo') {
    const destination = data.destinations.find((d) => d.idDestination === id)
    if (!destination) throw pasTrouve()
    const jours = Array.from({ length: 7 }, (_, i) => ({
      date: new Date(Date.now() + i * 86400000).toISOString().slice(0, 10),
      min: 22 + (i % 2), max: 29 + (i % 3), probaPluie: 20 * (i % 4), codeMeteo: i % 2 ? 2 : 61,
    }))
    return clone({ idDestination: id, ville: destination.ville, actuelle: { temperature: 27, vent: 10, codeMeteo: 1 }, jours })
  }

  // ----- tout le reste demande d'être connecté -----
  const user = currentUser(token)
  if (root === 'moi') {
    if (method === 'PATCH') {
      Object.assign(user, body)
      save()
    }
    return clone(publicUser(user))
  }
  data.depenses ??= []
  data.documents ??= []

  const mesVoyages = data.voyages.filter((v) => v.email === user.email)

  if (root === 'documents') {
    if (method === 'POST') {
      // le mode démo ne garde pas le fichier lui-même
      const champs = Object.fromEntries(body)
      const doc = {
        ...champs,
        fichier: null,
        idVoyage: champs.idVoyage ? Number(champs.idVoyage) : null,
        idDoc: data.nextId++,
        email: user.email,
      }
      data.documents.push(doc)
      save()
      return clone(doc)
    }
    if (method === 'DELETE') {
      data.documents = data.documents.filter((d) => d.idDoc !== id || d.email !== user.email)
      save()
      return null
    }
    return clone(data.documents.filter((d) => d.email === user.email))
  }
  if (root === 'depenses' && method === 'DELETE') {
    data.depenses = data.depenses.filter((d) => d.idDepense !== id || !mesVoyages.some((v) => v.idVoyage === d.idVoyage))
    save()
    return null
  }
  if (root === 'voyages' && !first && method === 'GET') {
    return clone(mesVoyages.sort((a, b) => a.dateAller.localeCompare(b.dateAller)).map(voyageOut))
  }
  if (root === 'voyages' && !first && method === 'POST') {
    if (!body?.dateAller || !body?.dateRetour) throw new ApiError(400, 'Départ et retour sont obligatoires.')
    if (body.dateRetour < body.dateAller) {
      throw new ApiError(400, 'Retour : la date de retour doit être après la date d’aller.')
    }
    const voyage = { ...body, idVoyage: data.nextId++, email: user.email, budget: String(body.budget) }
    data.voyages.push(voyage)
    save()
    return clone(voyageOut(voyage))
  }
  if (root === 'voyages' && first) {
    const voyage = mesVoyages.find((v) => v.idVoyage === id)
    if (!voyage) throw pasTrouve()
    if (second === 'depenses' && method === 'GET') return clone(data.depenses.filter((d) => d.idVoyage === id))
    if (second === 'depenses' && method === 'POST') {
      const depense = { ...body, idDepense: data.nextId++, idVoyage: id }
      data.depenses.push(depense)
      save()
      return clone(depense)
    }
    if (second === 'rappels' && method === 'GET') return clone(data.rappels.filter((r) => r.idVoyage === id))
    if (second === 'rappels' && method === 'POST') {
      const rappel = { idRappel: data.nextId++, idVoyage: id, description: null, estFait: false, ...body }
      data.rappels.push(rappel)
      save()
      return clone(rappel)
    }
    if (method === 'PATCH') {
      Object.assign(voyage, body)
      save()
      return clone(voyageOut(voyage))
    }
    if (method === 'DELETE') {
      data.voyages = data.voyages.filter((v) => v.idVoyage !== id)
      data.rappels = data.rappels.filter((r) => r.idVoyage !== id)
      data.depenses = data.depenses.filter((d) => d.idVoyage !== id)
      data.documents.forEach((d) => d.idVoyage === id && (d.idVoyage = null))
      save()
      return null
    }
  }
  if (root === 'rappels' && first) {
    const rappel = data.rappels.find((r) => r.idRappel === id && mesVoyages.some((v) => v.idVoyage === r.idVoyage))
    if (!rappel) throw pasTrouve()
    if (method === 'PATCH') {
      Object.assign(rappel, body)
      save()
      return clone(rappel)
    }
    if (method === 'DELETE') {
      data.rappels = data.rappels.filter((r) => r !== rappel)
      save()
      return null
    }
  }
  if (root === 'vols') {
    return clone({
      niveauPrix: 'normal', prixLePlusBas: 640, lienGoogleFlights: null, depuisCache: false,
      fourchetteHabituelle: [600, 900],
      vols: [
        { prix: 640, dureeTotale: 545, escales: 0, compagnies: ['Corsair'], aeroportDepart: 'ORY', heureDepart: `${url.searchParams.get('date')} 10:35`, aeroportArrivee: url.searchParams.get('arrivee'), heureArrivee: `${url.searchParams.get('date')} 14:40` },
        { prix: 712, dureeTotale: 610, escales: 1, compagnies: ['Air France'], aeroportDepart: 'BRU', heureDepart: `${url.searchParams.get('date')} 07:05`, aeroportArrivee: url.searchParams.get('arrivee'), heureArrivee: `${url.searchParams.get('date')} 11:15` },
        { prix: 944, dureeTotale: 2030, escales: 1, compagnies: ['Air Canada'], aeroportDepart: 'BRU', heureDepart: `${url.searchParams.get('date')} 09:50`, aeroportArrivee: url.searchParams.get('arrivee'), heureArrivee: `${url.searchParams.get('date')} 23:40` },
      ],
    })
  }

  throw pasTrouve()
}
