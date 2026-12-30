import { ApiError } from './errors'

export { ApiError }

/** Mode démonstration : données fictives en mémoire, aucun back-end nécessaire. */
export const USE_MOCK = import.meta.env.VITE_USE_MOCK === 'true'

export const API_URL = import.meta.env.VITE_API_URL ?? 'http://localhost:8000/api'

const TOKEN_KEY = 'flykit_token'

export const tokenStore = {
  get() {
    try {
      return localStorage.getItem(TOKEN_KEY)
    } catch {
      return null
    }
  },
  set(token) {
    try {
      localStorage.setItem(TOKEN_KEY, token)
    } catch {
      /* stockage indisponible : la session durera le temps de la page */
    }
  },
  clear() {
    try {
      localStorage.removeItem(TOKEN_KEY)
    } catch {
      /* rien à faire */
    }
  },
}

const FIELD_LABELS = {
  nom: 'Nom',
  prenom: 'Prénom',
  email: 'E-mail',
  mdp: 'Mot de passe',
  codePays: 'Nationalité',
  accepteCGU: 'Conditions d’utilisation',
  dateAller: 'Départ',
  dateRetour: 'Retour',
  budget: 'Budget',
  nbVoyageurs: 'Voyageurs',
  aeroportDepart: 'Aéroport de départ',
  idDestination: 'Destination',
  nomRappel: 'Tâche',
  dateRappel: 'Date',
  libelle: 'Libellé',
  montant: 'Montant',
  dateDepense: 'Date',
  nomDoc: 'Nom',
  typeDoc: 'Type',
  fichier: 'Fichier',
  dateExpiration: 'Expiration',
}

function flatten(data) {
  if (!data) return ''
  if (typeof data === 'string') return data
  if (Array.isArray(data)) return data.map(flatten).filter(Boolean).join(' ')
  if (typeof data === 'object') {
    return Object.entries(data)
      .map(([key, value]) => {
        const message = flatten(value)
        if (key === 'detail' || key === 'non_field_errors') return message
        return `${FIELD_LABELS[key] ?? key} : ${message}`
      })
      .join(' ')
  }
  return String(data)
}

let unauthorizedHandler = () => {}

/** Appelée quand le serveur refuse le jeton enregistré (session expirée). */
export function onUnauthorized(handler) {
  unauthorizedHandler = handler
}

export async function request(path, { method = 'GET', body, auth = true } = {}) {
  if (USE_MOCK) {
    const token = auth ? tokenStore.get() : null
    try {
      const { mockRequest } = await import('./mock')
      return await mockRequest(path, { method, body, token })
    } catch (err) {
      if (err.status === 401 && token) {
        tokenStore.clear()
        unauthorizedHandler()
      }
      throw err
    }
  }

  const headers = { Accept: 'application/json' }
  // FormData (envoi de fichier) : le navigateur fixe lui-même le Content-Type
  const fichier = body instanceof FormData
  if (body !== undefined && !fichier) headers['Content-Type'] = 'application/json'
  const token = tokenStore.get()
  if (auth && token) headers.Authorization = `Token ${token}`

  let response
  try {
    response = await fetch(`${API_URL}${path}`, {
      method,
      headers,
      body: fichier || body === undefined ? body : JSON.stringify(body),
    })
  } catch {
    throw new ApiError(0, 'Le serveur est injoignable. Vérifiez que le back-end est démarré.')
  }

  if (response.status === 204) return null

  let data = null
  try {
    data = await response.json()
  } catch {
    /* réponse sans corps JSON */
  }

  if (!response.ok) {
    if (response.status === 401 && auth && token) {
      tokenStore.clear()
      unauthorizedHandler()
    }
    throw new ApiError(response.status, flatten(data) || `Erreur ${response.status}`)
  }
  return data
}
