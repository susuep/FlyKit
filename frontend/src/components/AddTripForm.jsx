import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { tripsApi } from '../api'

export default function AddTripForm({ countryId }) {
  const navigate = useNavigate()
  const [dates, setDates] = useState({ start: '', end: '' })
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  async function handleSubmit(event) {
    event.preventDefault()
    setBusy(true)
    setError('')
    try {
      await tripsApi.create({ country: countryId, start_date: dates.start, end_date: dates.end })
      navigate('/voyages')
    } catch (err) {
      setError(err.message)
      setBusy(false)
    }
  }

  return (
    <form className="inline-form" onSubmit={handleSubmit}>
      <div className="field">
        <label htmlFor="trip-start">Départ</label>
        <input
          id="trip-start"
          type="date"
          required
          value={dates.start}
          onChange={(event) => setDates({ ...dates, start: event.target.value })}
        />
      </div>
      <div className="field">
        <label htmlFor="trip-end">Retour</label>
        <input
          id="trip-end"
          type="date"
          required
          min={dates.start || undefined}
          value={dates.end}
          onChange={(event) => setDates({ ...dates, end: event.target.value })}
        />
      </div>
      <button type="submit" className="btn" disabled={busy}>
        Ajouter à mes voyages
      </button>
      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}
    </form>
  )
}
