import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { tripsApi } from '../api'

/** Formulaire pour créer un voyage vers une des destinations (aéroports) d'un pays. */
export default function AddTripForm({ destinations, onCreated }) {
  const navigate = useNavigate()
  const [form, setForm] = useState({
    // une seule ville : on la choisit directement, sinon l'utilisateur choisit
    idDestination: destinations.length === 1 ? destinations[0].idDestination : '',
    dateAller: '',
    dateRetour: '',
    budget: '',
    nbVoyageurs: 1,
    aeroportDepart: 'BRU',
  })
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  function change(champ, valeur) {
    setForm((precedent) => ({ ...precedent, [champ]: valeur }))
  }

  async function handleSubmit(event) {
    event.preventDefault()
    setBusy(true)
    setError('')
    try {
      const voyage = await tripsApi.create({
        idDestination: Number(form.idDestination),
        // le backend attend une date + une heure
        dateAller: `${form.dateAller}T00:00:00`,
        dateRetour: `${form.dateRetour}T00:00:00`,
        budget: form.budget,
        nbVoyageurs: Number(form.nbVoyageurs),
        aeroportDepart: form.aeroportDepart,
      })
      setBusy(false)
      if (onCreated) onCreated(voyage)
      else navigate('/voyages')
    } catch (err) {
      setError(err.message)
      setBusy(false)
    }
  }

  if (destinations.length === 0) {
    return <p className="muted">Aucun aéroport enregistré pour ce pays : impossible d’y créer un voyage.</p>
  }

  return (
    <form className="inline-form" onSubmit={handleSubmit}>
      <div className="field">
        <label htmlFor="trip-destination">Arrivée</label>
        <select
          id="trip-destination"
          required
          value={form.idDestination}
          onChange={(event) => change('idDestination', event.target.value)}
        >
          {destinations.length > 1 && <option value="">Choisir une ville</option>}
          {destinations.map((d) => (
            <option key={d.idDestination} value={d.idDestination}>
              {d.ville} ({d.codeAeroport})
            </option>
          ))}
        </select>
      </div>
      <div className="field">
        <label htmlFor="trip-depart">Aéroport de départ</label>
        <input
          id="trip-depart"
          type="text"
          required
          minLength={3}
          maxLength={3}
          size={5}
          value={form.aeroportDepart}
          onChange={(event) => change('aeroportDepart', event.target.value.toUpperCase())}
        />
      </div>
      <div className="field">
        <label htmlFor="trip-start">Départ</label>
        <input
          id="trip-start"
          type="date"
          required
          value={form.dateAller}
          onChange={(event) => change('dateAller', event.target.value)}
        />
      </div>
      <div className="field">
        <label htmlFor="trip-end">Retour</label>
        <input
          id="trip-end"
          type="date"
          required
          min={form.dateAller || undefined}
          value={form.dateRetour}
          onChange={(event) => change('dateRetour', event.target.value)}
        />
      </div>
      <div className="field">
        <label htmlFor="trip-budget">Budget (€)</label>
        <input
          id="trip-budget"
          type="number"
          required
          min={0}
          step="0.01"
          value={form.budget}
          onChange={(event) => change('budget', event.target.value)}
        />
      </div>
      <div className="field">
        <label htmlFor="trip-voyageurs">Voyageurs</label>
        <input
          id="trip-voyageurs"
          type="number"
          required
          min={1}
          value={form.nbVoyageurs}
          onChange={(event) => change('nbVoyageurs', event.target.value)}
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
