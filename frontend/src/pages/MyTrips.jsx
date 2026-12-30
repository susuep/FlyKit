import { useEffect, useState } from 'react'
import { countriesApi, tripsApi } from '../api'
import AddTripForm from '../components/AddTripForm'
import TripCard from '../components/TripCard'

export default function MyTrips() {
  const [data, setData] = useState({ trips: null, countries: [], error: '' })
  const [pays, setPays] = useState({ code: '', destinations: null })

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

  // quand on choisit un pays, on charge ses aéroports
  async function choisirPays(code) {
    setPays({ code, destinations: null })
    if (!code) return
    try {
      const destinations = await countriesApi.destinations(code)
      setPays({ code, destinations })
    } catch (err) {
      setData((prev) => ({ ...prev, error: err.message }))
    }
  }

  function ajouterVoyage(voyage) {
    setData((prev) => ({
      ...prev,
      trips: [...prev.trips, voyage].sort((a, b) => a.dateAller.localeCompare(b.dateAller)),
    }))
    setPays({ code: '', destinations: null })
  }

  async function deleteTrip(trip) {
    if (!window.confirm(`Supprimer le voyage à ${trip.destination.ville} ?`)) return
    try {
      await tripsApi.remove(trip.idVoyage)
      setData((prev) => ({ ...prev, error: '', trips: prev.trips.filter((t) => t.idVoyage !== trip.idVoyage) }))
    } catch (err) {
      setData((prev) => ({ ...prev, error: err.message }))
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
        <div className="field">
          <label htmlFor="trip-country">Pays</label>
          <select id="trip-country" value={pays.code} onChange={(event) => choisirPays(event.target.value)}>
            <option value="">Choisir un pays</option>
            {data.countries.map((country) => (
              <option key={country.codePays} value={country.codePays}>
                {country.nomPays}
              </option>
            ))}
          </select>
        </div>
        {pays.code && pays.destinations === null && <p className="status">Chargement des aéroports…</p>}
        {pays.destinations && (
          <AddTripForm key={pays.code} destinations={pays.destinations} onCreated={ajouterVoyage} />
        )}
      </section>

      {data.trips.length === 0 ? (
        <p className="status">
          Vous n’avez pas encore de voyage. Ajoutez-en un ci-dessus ou depuis la fiche d’un pays.
        </p>
      ) : (
        data.trips.map((trip) => <TripCard key={trip.idVoyage} trip={trip} onDelete={deleteTrip} />)
      )}
    </>
  )
}
