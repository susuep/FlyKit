import { API_URL, tokenStore } from './client'
import { request } from './client'

// Toutes les URLs du backend Django (voir docs/API.md)

export const authApi = {
  register: (body) => request('/inscription/', { method: 'POST', body, auth: false }),
  login: (body) => request('/connexion/', { method: 'POST', body, auth: false }),
  logout: () => request('/deconnexion/', { method: 'POST' }),
  me: () => request('/moi/'),
  updateMe: (body) => request('/moi/', { method: 'PATCH', body }),
}

export const countriesApi = {
  list: (search = '') => request(`/pays/?search=${encodeURIComponent(search)}`, { auth: false }),
  get: (code) => request(`/pays/${encodeURIComponent(code)}/`, { auth: false }),
  destinations: (code) => request(`/destinations/?codePays=${encodeURIComponent(code)}`, { auth: false }),
  visa: (passeport, destination) =>
    request(`/visa/?passeport=${encodeURIComponent(passeport)}&destination=${encodeURIComponent(destination)}`, {
      auth: false,
    }),
}

export const tripsApi = {
  list: () => request('/voyages/'),
  create: (body) => request('/voyages/', { method: 'POST', body }),
  update: (id, body) => request(`/voyages/${id}/`, { method: 'PATCH', body }),
  remove: (id) => request(`/voyages/${id}/`, { method: 'DELETE' }),
}

export const rappelsApi = {
  list: (idVoyage) => request(`/voyages/${idVoyage}/rappels/`),
  create: (idVoyage, body) => request(`/voyages/${idVoyage}/rappels/`, { method: 'POST', body }),
  update: (id, body) => request(`/rappels/${id}/`, { method: 'PATCH', body }),
  remove: (id) => request(`/rappels/${id}/`, { method: 'DELETE' }),
}

export const depensesApi = {
  list: (idVoyage) => request(`/voyages/${idVoyage}/depenses/`),
  create: (idVoyage, body) => request(`/voyages/${idVoyage}/depenses/`, { method: 'POST', body }),
  remove: (id) => request(`/depenses/${id}/`, { method: 'DELETE' }),
}

export const documentsApi = {
  list: () => request('/documents/'),
  create: (formData) => request('/documents/', { method: 'POST', body: formData }),
  remove: (id) => request(`/documents/${id}/`, { method: 'DELETE' }),
}

export const meteoApi = {
  get: (idDestination) => request(`/meteo/${idDestination}/`, { auth: false }),
}

export const volsApi = {
  // depart peut contenir plusieurs aéroports : "BRU,CRL"
  search: ({ depart, arrivee, date, retour }) =>
    request(
      `/vols/?depart=${encodeURIComponent(depart)}&arrivee=${encodeURIComponent(arrivee)}` +
        `&date=${date}${retour ? `&retour=${retour}` : ''}`,
    ),
}

export const adminApi = {
  utilisateurs: () => request('/admin/utilisateurs/'),
  supprimerUtilisateur: (email) => request(`/admin/utilisateurs/?email=${encodeURIComponent(email)}`, { method: 'DELETE' }),
  stats: () => request('/admin/stats/'),
  infos: (code) => request(`/admin/pays/${code}/infos/`),
  modifierInfos: (code, body) => request(`/admin/pays/${code}/infos/`, { method: 'PATCH', body }),
  pays: () => request('/pays/', { auth: false }),
  numeros: (code) => request(`/admin/pays/${code}/numeros/`),
  ajouter: (code, body) => request(`/admin/pays/${code}/numeros/`, { method: 'POST', body }),
  modifier: (id, body) => request(`/admin/numeros/${id}/`, { method: 'PATCH', body }),
  supprimer: (id) => request(`/admin/numeros/${id}/`, { method: 'DELETE' }),
}

export const supprimerMonCompte = () => request('/moi/', { method: 'DELETE' })
export const sourcesApi = (code) => request(`/sources/${code}/`, { auth: false })

export async function ouvrirDocument(id, nom) {
  const reponse = await fetch(`${API_URL}/documents/${id}/fichier/`, {
    headers: { Authorization: `Token ${tokenStore.get()}` },
  })
  if (!reponse.ok) throw new Error('Impossible d’ouvrir ce document.')
  const blob = await reponse.blob()
  const lien = document.createElement('a')
  lien.href = URL.createObjectURL(blob)
  // le fichier est téléchargé, jamais exécuté dans la page
  const extension = { 'application/pdf': '.pdf', 'image/jpeg': '.jpg', 'image/png': '.png' }[blob.type] ?? ''
  lien.download = nom + extension
  lien.click()
  setTimeout(() => URL.revokeObjectURL(lien.href), 1000)
}
