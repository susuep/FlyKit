import { request } from './client'

export const authApi = {
  register: (body) => request('/auth/register/', { method: 'POST', body, auth: false }),
  login: (body) => request('/auth/login/', { method: 'POST', body, auth: false }),
  logout: () => request('/auth/logout/', { method: 'POST' }),
  me: () => request('/auth/me/'),
}

export const countriesApi = {
  list: (search = '') => request(`/pays/?search=${encodeURIComponent(search)}`),
  get: (iso) => request(`/pays/${encodeURIComponent(iso)}/`),
}

export const tripsApi = {
  list: () => request('/voyages/'),
  create: (body) => request('/voyages/', { method: 'POST', body }),
  remove: (id) => request(`/voyages/${id}/`, { method: 'DELETE' }),
}

export const checklistApi = {
  create: (body) => request('/checklist/', { method: 'POST', body }),
  update: (id, body) => request(`/checklist/${id}/`, { method: 'PATCH', body }),
  remove: (id) => request(`/checklist/${id}/`, { method: 'DELETE' }),
}

export const usersApi = {
  list: () => request('/utilisateurs/'),
  update: (id, body) => request(`/utilisateurs/${id}/`, { method: 'PATCH', body }),
  remove: (id) => request(`/utilisateurs/${id}/`, { method: 'DELETE' }),
}
