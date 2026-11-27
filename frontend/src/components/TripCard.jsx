import { useState } from 'react'
import { Link } from 'react-router-dom'
import { checklistApi } from '../api'
import { formatDate } from '../utils/format'

export default function TripCard({ trip, iso, onChange, onDelete }) {
  const [newLabel, setNewLabel] = useState('')
  const [error, setError] = useState('')

  const doneCount = trip.checklist.filter((item) => item.done).length

  async function addItem(event) {
    event.preventDefault()
    const label = newLabel.trim()
    if (!label) return
    try {
      const item = await checklistApi.create({ trip: trip.id, label })
      onChange(trip.id, (current) => ({ ...current, checklist: [...current.checklist, item] }))
      setNewLabel('')
      setError('')
    } catch (err) {
      setError(err.message)
    }
  }

  async function toggleItem(item) {
    try {
      const updated = await checklistApi.update(item.id, { done: !item.done })
      onChange(trip.id, (current) => ({
        ...current,
        checklist: current.checklist.map((entry) => (entry.id === item.id ? updated : entry)),
      }))
      setError('')
    } catch (err) {
      setError(err.message)
    }
  }

  async function removeItem(item) {
    try {
      await checklistApi.remove(item.id)
      onChange(trip.id, (current) => ({
        ...current,
        checklist: current.checklist.filter((entry) => entry.id !== item.id),
      }))
      setError('')
    } catch (err) {
      setError(err.message)
    }
  }

  return (
    <article className="trip">
      <header className="trip-head">
        <div>
          <h3>{trip.country_name}</h3>
          <p className="muted">
            Du {formatDate(trip.start_date)} au {formatDate(trip.end_date)}
          </p>
        </div>
        <div className="trip-actions">
          {iso && <Link to={`/pays/${iso}`}>Voir la fiche pays</Link>}
          <button type="button" className="link-button danger" onClick={() => onDelete(trip)}>
            Supprimer le voyage
          </button>
        </div>
      </header>

      <h4>
        Checklist ({doneCount} sur {trip.checklist.length})
      </h4>
      {trip.checklist.length === 0 && (
        <p className="muted">Ajoutez les tâches à faire avant le départ : visa, vaccins, assurance…</p>
      )}
      <ul className="checklist">
        {trip.checklist.map((item) => (
          <li key={item.id} className={item.done ? 'done' : ''}>
            <label>
              <input type="checkbox" checked={item.done} onChange={() => toggleItem(item)} />
              <span>{item.label}</span>
            </label>
            <button
              type="button"
              className="link-button danger"
              onClick={() => removeItem(item)}
              aria-label={`Supprimer la tâche « ${item.label} »`}
            >
              Supprimer
            </button>
          </li>
        ))}
      </ul>

      <form className="inline-form" onSubmit={addItem}>
        <div className="field grow">
          <label htmlFor={`new-item-${trip.id}`}>Nouvelle tâche</label>
          <input
            id={`new-item-${trip.id}`}
            type="text"
            maxLength={200}
            value={newLabel}
            onChange={(event) => setNewLabel(event.target.value)}
          />
        </div>
        <button type="submit" className="btn btn-ghost">
          Ajouter la tâche
        </button>
      </form>
      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}
    </article>
  )
}
