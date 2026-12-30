import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { rappelsApi } from '../api'
import { formatDate, jourSeulement } from '../utils/format'
import Depenses from './Depenses'
import Vols from './Vols'

function aujourdhui() {
  return new Date().toISOString().slice(0, 10)
}

export default function TripCard({ trip, onDelete }) {
  const [rappels, setRappels] = useState(null)
  const [nouveau, setNouveau] = useState({ nomRappel: '', dateRappel: aujourdhui() })
  const [error, setError] = useState('')

  // les rappels (la checklist) du voyage
  useEffect(() => {
    let cancelled = false
    rappelsApi
      .list(trip.idVoyage)
      .then((liste) => {
        if (!cancelled) setRappels(liste)
      })
      .catch((err) => {
        if (!cancelled) {
          setRappels([])
          setError(err.message)
        }
      })
    return () => {
      cancelled = true
    }
  }, [trip.idVoyage])

  async function ajouter(event) {
    event.preventDefault()
    const nomRappel = nouveau.nomRappel.trim()
    if (!nomRappel) return
    try {
      const rappel = await rappelsApi.create(trip.idVoyage, { ...nouveau, nomRappel })
      setRappels((liste) => [...liste, rappel])
      setNouveau({ nomRappel: '', dateRappel: nouveau.dateRappel })
      setError('')
    } catch (err) {
      setError(err.message)
    }
  }

  async function cocher(rappel) {
    try {
      const modifie = await rappelsApi.update(rappel.idRappel, { estFait: !rappel.estFait })
      setRappels((liste) => liste.map((r) => (r.idRappel === rappel.idRappel ? modifie : r)))
      setError('')
    } catch (err) {
      setError(err.message)
    }
  }

  async function supprimer(rappel) {
    try {
      await rappelsApi.remove(rappel.idRappel)
      setRappels((liste) => liste.filter((r) => r.idRappel !== rappel.idRappel))
      setError('')
    } catch (err) {
      setError(err.message)
    }
  }

  const { destination } = trip
  const faits = rappels ? rappels.filter((r) => r.estFait).length : 0

  return (
    <article className="trip">
      <header className="trip-head">
        <div>
          <h3>
            {destination.ville} ({destination.codeAeroport})
          </h3>
          <p className="muted">
            Du {formatDate(jourSeulement(trip.dateAller))} au {formatDate(jourSeulement(trip.dateRetour))} ·{' '}
            {trip.nbVoyageurs} voyageur{trip.nbVoyageurs > 1 ? 's' : ''} · budget {trip.budget} € · départ{' '}
            {trip.aeroportDepart}
          </p>
        </div>
        <div className="trip-actions">
          <Link to={`/pays/${destination.codePays}`}>Voir la fiche pays</Link>
          <button type="button" className="link-button danger" onClick={() => onDelete(trip)}>
            Supprimer le voyage
          </button>
        </div>
      </header>

      <h4>
        Checklist ({faits} sur {rappels ? rappels.length : '…'})
      </h4>
      {rappels && rappels.length === 0 && (
        <p className="muted">Ajoutez les tâches à faire avant le départ : visa, vaccins, assurance…</p>
      )}
      <ul className="checklist">
        {(rappels ?? []).map((rappel) => (
          <li key={rappel.idRappel} className={rappel.estFait ? 'done' : ''}>
            <label>
              <input type="checkbox" checked={rappel.estFait} onChange={() => cocher(rappel)} />
              <span>
                {rappel.nomRappel} <small className="muted">· {formatDate(rappel.dateRappel)}</small>
              </span>
            </label>
            <button
              type="button"
              className="link-button danger"
              onClick={() => supprimer(rappel)}
              aria-label={`Supprimer la tâche « ${rappel.nomRappel} »`}
            >
              Supprimer
            </button>
          </li>
        ))}
      </ul>

      <form className="inline-form" onSubmit={ajouter}>
        <div className="field grow">
          <label htmlFor={`new-item-${trip.idVoyage}`}>Nouvelle tâche</label>
          <input
            id={`new-item-${trip.idVoyage}`}
            type="text"
            maxLength={30}
            value={nouveau.nomRappel}
            onChange={(event) => setNouveau({ ...nouveau, nomRappel: event.target.value })}
          />
        </div>
        <div className="field">
          <label htmlFor={`new-date-${trip.idVoyage}`}>À faire pour le</label>
          <input
            id={`new-date-${trip.idVoyage}`}
            type="date"
            required
            value={nouveau.dateRappel}
            onChange={(event) => setNouveau({ ...nouveau, dateRappel: event.target.value })}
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

      <Depenses trip={trip} />

      <Vols trip={trip} />
    </article>
  )
}
