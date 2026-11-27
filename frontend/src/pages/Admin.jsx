import { useEffect, useState } from 'react'
import { usersApi } from '../api'
import { ADMIN_URL } from '../api/client'
import { useAuth } from '../context/useAuth'
import { formatDate } from '../utils/format'

export default function Admin() {
  const { user: me } = useAuth()
  const [state, setState] = useState({ users: null, error: '' })

  useEffect(() => {
    let cancelled = false
    usersApi
      .list()
      .then((users) => {
        if (!cancelled) setState({ users, error: '' })
      })
      .catch((err) => {
        if (!cancelled) setState({ users: [], error: err.message })
      })
    return () => {
      cancelled = true
    }
  }, [])

  async function patchUser(target, change) {
    try {
      const updated = await usersApi.update(target.id, change)
      setState((prev) => ({
        error: '',
        users: prev.users.map((u) => (u.id === target.id ? updated : u)),
      }))
    } catch (err) {
      setState((prev) => ({ ...prev, error: err.message }))
    }
  }

  async function deleteUser(target) {
    if (!window.confirm(`Supprimer le compte « ${target.username} » ? Ses voyages seront supprimés.`)) return
    try {
      await usersApi.remove(target.id)
      setState((prev) => ({ error: '', users: prev.users.filter((u) => u.id !== target.id) }))
    } catch (err) {
      setState((prev) => ({ ...prev, error: err.message }))
    }
  }

  if (state.users === null) return <p className="status">Chargement des utilisateurs…</p>

  return (
    <>
      <h1>Administration</h1>
      <p className="lead-small">
        Les vaccins, documents, urgences et autres informations des pays se gèrent dans
        l’interface de contenu :{' '}
        <a href={ADMIN_URL} target="_blank" rel="noreferrer">
          ouvrir la gestion des pays
        </a>
        .
      </p>

      <section className="sheet" aria-labelledby="users-title">
        <h2 id="users-title">Utilisateurs ({state.users.length})</h2>
        {state.error && (
          <p className="error" role="alert">
            {state.error}
          </p>
        )}
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th scope="col">Utilisateur</th>
                <th scope="col">E-mail</th>
                <th scope="col">Inscrit le</th>
                <th scope="col">Rôle</th>
                <th scope="col">Actif</th>
                <th scope="col">
                  <span className="visually-hidden">Actions</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {state.users.map((u) => {
                const isMe = u.id === me.id
                return (
                  <tr key={u.id}>
                    <th scope="row">
                      {u.username}
                      {isMe && <span className="tag"> vous</span>}
                    </th>
                    <td>{u.email}</td>
                    <td>{formatDate(u.date_joined)}</td>
                    <td>
                      <select
                        aria-label={`Rôle de ${u.username}`}
                        value={u.role}
                        disabled={isMe}
                        onChange={(event) => patchUser(u, { role: event.target.value })}
                      >
                        <option value="client">Client</option>
                        <option value="admin">Administrateur</option>
                      </select>
                    </td>
                    <td>
                      <input
                        type="checkbox"
                        aria-label={`Compte de ${u.username} actif`}
                        checked={u.is_active}
                        disabled={isMe}
                        onChange={(event) => patchUser(u, { is_active: event.target.checked })}
                      />
                    </td>
                    <td>
                      {!isMe && (
                        <button type="button" className="link-button danger" onClick={() => deleteUser(u)}>
                          Supprimer
                        </button>
                      )}
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </section>
    </>
  )
}
