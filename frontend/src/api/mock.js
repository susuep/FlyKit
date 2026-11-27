/**
 * Faux back-end pour tester le front-end seul (mode démonstration).
 * Les données sont fictives ; elles sont gardées dans le navigateur (localStorage).
 */
import { ApiError } from './errors'

const DB_KEY = 'flykit_mock_db'
const DELAY_MS = 150
const DEMO_NOTE = 'Donnée fictive pour tester l’interface.'
const STAMP = '2026-11-20T10:00:00Z'

function sourced(extra) {
  return { source_url: 'https://example.org/', updated_at: STAMP, ...extra }
}

function seed() {
  return {
    nextId: 100,
    users: [
      { id: 1, username: 'admin', email: 'admin@flykit.test', role: 'admin', is_active: true, date_joined: '2026-11-01T09:00:00Z', password: 'admin1234' },
      { id: 2, username: 'demo', email: 'demo@flykit.test', role: 'client', is_active: true, date_joined: '2026-11-10T09:00:00Z', password: 'demo1234' },
    ],
    trips: [],
    countries: [
      {
        id: 1,
        name: 'Japon',
        iso_code: 'JP',
        currency: 'Yen',
        language: 'Japonais',
        timezone: 'UTC+9',
        plug_types: 'A, B',
        safety_notes: 'Texte fictif de conseils de sécurité.\nDeuxième ligne pour tester les retours à la ligne.',
        updated_at: STAMP,
        required_documents: [
          sourced({ id: 1, name: 'Passeport (exemple)', description: DEMO_NOTE }),
          sourced({ id: 2, name: 'Billet de retour (exemple)', description: DEMO_NOTE }),
        ],
        vaccines: [
          sourced({ id: 1, name: 'Vaccin d’exemple A', requirement: 'mandatory', notes: DEMO_NOTE }),
          sourced({ id: 2, name: 'Vaccin d’exemple B', requirement: 'recommended', notes: DEMO_NOTE }),
        ],
        health_risks: [sourced({ id: 1, name: 'Maladie d’exemple', description: DEMO_NOTE })],
        emergency_contacts: [
          sourced({ id: 1, label: 'Police (exemple)', phone: '000 000' }),
          sourced({ id: 2, label: 'Ambulance (exemple)', phone: '000 001' }),
        ],
        official_sites: [
          { id: 1, category: 'transport', name: 'Site de transports (exemple)', url: 'https://example.org/transport', updated_at: STAMP },
          { id: 2, category: 'administration', name: 'Site administratif (exemple)', url: 'https://example.org/admin', updated_at: STAMP },
        ],
        buildings: [
          sourced({
            id: 1,
            kind: 'embassy',
            name: 'Ambassade (exemple)',
            address: '1 rue de l’Exemple, Ville fictive',
            phone: '+00 0 000 00 00',
            latitude: '35.676400',
            longitude: '139.650000',
          }),
        ],
      },
      {
        id: 2,
        name: 'Maroc',
        iso_code: 'MA',
        currency: 'Dirham',
        language: 'Arabe, berbère, français',
        timezone: 'UTC+1',
        plug_types: 'C, E',
        safety_notes: '',
        updated_at: STAMP,
        required_documents: [sourced({ id: 3, name: 'Passeport (exemple)', description: DEMO_NOTE })],
        vaccines: [],
        health_risks: [],
        emergency_contacts: [sourced({ id: 3, label: 'Urgences (exemple)', phone: '000 002' })],
        official_sites: [],
        buildings: [],
      },
      {
        id: 3,
        name: 'Canada',
        iso_code: 'CA',
        currency: '',
        language: '',
        timezone: '',
        plug_types: '',
        safety_notes: '',
        updated_at: STAMP,
        required_documents: [],
        vaccines: [],
        health_risks: [],
        emergency_contacts: [],
        official_sites: [],
        buildings: [],
      },
    ],
  }
}

let db = null

function load() {
  if (db) return db
  try {
    const raw = localStorage.getItem(DB_KEY)
    if (raw) {
      db = JSON.parse(raw)
      return db
    }
  } catch {
    /* stockage indisponible ou corrompu : on repart des données de départ */
  }
  db = seed()
  save()
  return db
}

function save() {
  try {
    localStorage.setItem(DB_KEY, JSON.stringify(db))
  } catch {
    /* les données restent en mémoire pour cette session */
  }
}

const clone = (value) => JSON.parse(JSON.stringify(value))

function publicUser(user) {
  // eslint-disable-next-line no-unused-vars
  const { password, ...rest } = user
  return rest
}

function currentUser(token) {
  const match = /^mock-token-(\d+)$/.exec(token ?? '')
  const user = match && load().users.find((u) => u.id === Number(match[1]))
  if (!user || !user.is_active) {
    throw new ApiError(401, 'Informations d’authentification non fournies ou invalides.')
  }
  return user
}

function requireAdmin(user) {
  if (user.role !== 'admin') {
    throw new ApiError(403, 'Vous n’avez pas la permission d’effectuer cette action.')
  }
}

function tripOut(trip) {
  const country = load().countries.find((c) => c.id === trip.country)
  return {
    id: trip.id,
    country: trip.country,
    country_name: country?.name ?? '',
    start_date: trip.start_date,
    end_date: trip.end_date,
    notes: trip.notes,
    checklist: trip.checklist,
  }
}

function findOwnedItem(user, itemId) {
  for (const trip of load().trips.filter((t) => t.user === user.id)) {
    const item = trip.checklist.find((i) => i.id === itemId)
    if (item) return { trip, item }
  }
  throw new ApiError(404, 'Pas trouvé.')
}

function register(body) {
  const data = load()
  const username = (body?.username ?? '').trim()
  const email = (body?.email ?? '').trim()
  const password = body?.password ?? ''

  if (!username) throw new ApiError(400, 'Nom d’utilisateur : ce champ est obligatoire.')
  if (!email) throw new ApiError(400, 'E-mail : ce champ est obligatoire.')
  if (data.users.some((u) => u.username.toLowerCase() === username.toLowerCase())) {
    throw new ApiError(400, 'Nom d’utilisateur : un utilisateur avec ce nom existe déjà.')
  }
  if (data.users.some((u) => u.email.toLowerCase() === email.toLowerCase())) {
    throw new ApiError(400, 'E-mail : un utilisateur avec cette adresse existe déjà.')
  }
  if (password.length < 8) {
    throw new ApiError(400, 'Mot de passe : ce mot de passe est trop court (8 caractères minimum).')
  }
  if (/^\d+$/.test(password)) {
    throw new ApiError(400, 'Mot de passe : ce mot de passe est entièrement numérique.')
  }

  const user = {
    id: data.nextId++,
    username,
    email,
    role: 'client',
    is_active: true,
    date_joined: new Date().toISOString(),
    password,
  }
  data.users.push(user)
  save()
  return { token: `mock-token-${user.id}`, user: publicUser(user) }
}

function login(body) {
  const user = load().users.find(
    (u) => u.username === body?.username && u.password === body?.password && u.is_active,
  )
  if (!user) {
    throw new ApiError(400, 'Impossible de se connecter avec les identifiants fournis.')
  }
  return { token: `mock-token-${user.id}`, user: publicUser(user) }
}

function createTrip(user, body) {
  const data = load()
  const country = data.countries.find((c) => c.id === Number(body?.country))
  if (!country) throw new ApiError(400, 'Pays : choisissez un pays valide.')
  if (!body?.start_date || !body?.end_date) {
    throw new ApiError(400, 'Départ et retour : les deux dates sont obligatoires.')
  }
  if (body.end_date < body.start_date) {
    throw new ApiError(400, 'La date de retour doit être après la date de départ.')
  }
  const trip = {
    id: data.nextId++,
    user: user.id,
    country: country.id,
    start_date: body.start_date,
    end_date: body.end_date,
    notes: body.notes ?? '',
    checklist: [],
  }
  data.trips.push(trip)
  save()
  return tripOut(trip)
}

export async function mockRequest(path, { method = 'GET', body, token } = {}) {
  await new Promise((resolve) => setTimeout(resolve, DELAY_MS))
  const data = load()
  const url = new URL(path, 'http://mock.local')
  const [root, first, second] = url.pathname.split('/').filter(Boolean)
  const id = Number(first)

  // ----- authentification -----
  if (root === 'auth') {
    if (first === 'register' && method === 'POST') return clone(register(body))
    if (first === 'login' && method === 'POST') return clone(login(body))
    if (first === 'logout' && method === 'POST') return null
    if (first === 'me' && method === 'GET') return clone(publicUser(currentUser(token)))
  }

  const user = currentUser(token)

  // ----- pays -----
  if (root === 'pays') {
    if (!first && method === 'GET') {
      const search = (url.searchParams.get('search') ?? '').toLowerCase()
      return clone(
        data.countries
          .filter((c) => c.name.toLowerCase().includes(search) || c.iso_code.toLowerCase().includes(search))
          .sort((a, b) => a.name.localeCompare(b.name, 'fr'))
          .map(({ id: countryId, name, iso_code }) => ({ id: countryId, name, iso_code })),
      )
    }
    if (first && method === 'GET') {
      const country = data.countries.find((c) => c.iso_code.toLowerCase() === first.toLowerCase())
      if (!country) throw new ApiError(404, 'Pas trouvé.')
      return clone(country)
    }
  }

  // ----- voyages -----
  if (root === 'voyages') {
    const mine = data.trips.filter((t) => t.user === user.id)
    if (!first && method === 'GET') {
      return clone(mine.sort((a, b) => a.start_date.localeCompare(b.start_date)).map(tripOut))
    }
    if (!first && method === 'POST') return clone(createTrip(user, body))
    if (first && method === 'DELETE') {
      if (!mine.some((t) => t.id === id)) throw new ApiError(404, 'Pas trouvé.')
      data.trips = data.trips.filter((t) => t.id !== id)
      save()
      return null
    }
  }

  // ----- checklist -----
  if (root === 'checklist') {
    if (!first && method === 'POST') {
      const trip = data.trips.find((t) => t.id === Number(body?.trip) && t.user === user.id)
      if (!trip) throw new ApiError(400, 'Ce voyage ne vous appartient pas.')
      const label = (body?.label ?? '').trim()
      if (!label) throw new ApiError(400, 'Tâche : ce champ ne peut être vide.')
      const item = { id: data.nextId++, trip: trip.id, label, done: false }
      trip.checklist.push(item)
      save()
      return clone(item)
    }
    if (first && method === 'PATCH') {
      const { item } = findOwnedItem(user, id)
      if (typeof body?.done === 'boolean') item.done = body.done
      if (typeof body?.label === 'string' && body.label.trim()) item.label = body.label.trim()
      save()
      return clone(item)
    }
    if (first && method === 'DELETE') {
      const { trip, item } = findOwnedItem(user, id)
      trip.checklist = trip.checklist.filter((i) => i.id !== item.id)
      save()
      return null
    }
  }

  // ----- utilisateurs (administrateurs) -----
  if (root === 'utilisateurs') {
    requireAdmin(user)
    if (!first && method === 'GET') return clone(data.users.map(publicUser))
    const target = data.users.find((u) => u.id === id)
    if (first && !target) throw new ApiError(404, 'Pas trouvé.')
    if (first && method === 'PATCH') {
      if (['client', 'admin'].includes(body?.role)) target.role = body.role
      if (typeof body?.is_active === 'boolean') target.is_active = body.is_active
      save()
      return clone(publicUser(target))
    }
    if (first && method === 'DELETE') {
      if (target.id === user.id) {
        throw new ApiError(400, 'Vous ne pouvez pas supprimer votre propre compte.')
      }
      data.users = data.users.filter((u) => u.id !== target.id)
      data.trips = data.trips.filter((t) => t.user !== target.id)
      save()
      return null
    }
  }

  throw new ApiError(404, 'Pas trouvé.')
}
