import { useEffect, useMemo, useState } from 'react'
import { countriesApi, tripsApi } from '../api'
import TripCard from '../components/TripCard'

export default function MyTrips() {
  const [data, setData] = useState({ trips: null, countries: [], error: '' })
  const [form, setForm] = useState({ country: '', start: '', end: '' })
  const [formError, setFormError] = useState('')

  useEffect(() => {
    let cancelled = false
    Promise.all([tripsApi.list(), countriesApi.list()])
      .then(([trips, countries]) => {
        if (!cancelled) setData({ trips, countries, error: '' })
      })
      .catch((err) => {
        if (!cancelled) setData({ trips: [], countries: [], error: err.message })
      })
    return () => {
      cancelled = true
    }
  }, [])

  const isoById = useMemo(
    () => Object.fromEntries(data.countries.map((country) => [country.id, country.iso_code])),
    [data.countries],
  )

  function changeTrip(tripId, change) {
    setData((prev) => ({
      ...prev,
      trips: prev.trips.map((trip) => (trip.id === tripId ? change(trip) : trip)),
    }))
  }

  async function deleteTrip(trip) {
    if (!window.confirm(`Supprimer le voyage en ${trip.country_name} ?`)) return
    try {
      await tripsApi.remove(trip.id)
      setData((prev) => ({ ...prev, error: '', trips: prev.trips.filter((t) => t.id !== trip.id) }))
    } catch (err) {
      setData((prev) => ({ ...prev, error: err.message }))
    }
  }

  async function addTrip(event) {
    event.preventDefault()
    setFormError('')
    try {
      const trip = await tripsApi.create({
        country: Number(form.country),
        start_date: form.start,
        end_date: form.end,
      })
      setData((prev) => ({
        ...prev,
        trips: [...prev.trips, trip].sort((a, b) => a.start_date.localeCompare(b.start_date)),
      }))
      setForm({ country: '', start: '', end: '' })
    } catch (err) {
      setFormError(err.message)
    }
  }

  if (data.trips === null) return <p className="status">Chargement de vos voyages…</p>

  return (
    <>
      <h1>Mes voyages</h1>
      {data.error && (
        <p className="error" role="alert">
          {data.error}
        </p>
      )}

      <section className="sheet" aria-labelledby="new-trip-title">
        <h2 id="new-trip-title">Ajouter un voyage</h2>
        <form className="inline-form" onSubmit={addTrip}>
          <div className="field">
            <label htmlFor="trip-country">Pays</label>
            <select
              id="trip-country"
              required
              value={form.country}
              onChange={(event) => setForm({ ...form, country: event.target.value })}
            >
              <option value="">Choisir un pays</option>
              {data.countries.map((country) => (
                <option key={country.id} value={country.id}>
                  {country.name}
                </option>
              ))}
            </select>
          </div>
          <div className="field">
            <label htmlFor="trip-start">Départ</label>
            <input
              id="trip-start"
              type="date"
              required
              value={form.start}
              onChange={(event) => setForm({ ...form, start: event.target.value })}
            />
          </div>
          <div className="field">
            <label htmlFor="trip-end">Retour</label>
            <input
              id="trip-end"
              type="date"
              required
              min={form.start || undefined}
              value={form.end}
              onChange={(event) => setForm({ ...form, end: event.target.value })}
            />
          </div>
          <button type="submit" className="btn">
            Ajouter le voyage
          </button>
        </form>
        {formError && (
          <p className="error" role="alert">
            {formError}
          </p>
        )}
      </section>

      {data.trips.length === 0 ? (
        <p className="status">
          Vous n’avez pas encore de voyage. Ajoutez-en un ci-dessus ou depuis la fiche d’un pays.
        </p>
      ) : (
        data.trips.map((trip) => (
          <TripCard
            key={trip.id}
            trip={trip}
            iso={isoById[trip.country]}
            onChange={changeTrip}
            onDelete={deleteTrip}
          />
        ))
      )}
    </>
  )
}
