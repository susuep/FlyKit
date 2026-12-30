import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { rappelsApi, tripsApi } from '../api'
import CountrySearch from '../components/CountrySearch'
import Vols from '../components/Vols'
import { useAuth } from '../context/useAuth'
import { formatDate, jourSeulement } from '../utils/format'

function Dashboard({ user }) {
  const [next, setNext] = useState(null)
  const [error, setError] = useState('')

  useEffect(() => {
    let cancelled = false
    async function charger() {
      const today = new Date().toLocaleDateString('sv')
      const trip = (await tripsApi.list()).find((t) => jourSeulement(t.dateRetour) >= today)
      if (!trip) return
      const rappels = await rappelsApi.list(trip.idVoyage)
      const jours = Math.max(0, Math.round((new Date(jourSeulement(trip.dateAller)) - new Date(today)) / 86400000))
      if (!cancelled) setNext({ trip, jours, total: rappels.length, faits: rappels.filter((r) => r.estFait).length })
    }
    charger().catch((err) => !cancelled && setError(err.message))
    return () => {
      cancelled = true
    }
  }, [])

  const fiche = next ? `/pays/${next.trip.destination.codePays}` : '/voyages'
  const tuiles = [
    ['📄', 'Documents', '/documents'],
    ['🌍', 'Infos pratiques et vaccins', fiche],
    ['☀️', 'Météo', fiche],
    ['💶', 'Budget', '/voyages'],
  ]

  return (
    <>
      <p className="muted">Bonjour {user.prenom}</p>
      <h1>Où veux-tu partir ?</h1>
      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}
      <div className="dashboard">
        <div className="card">
          <CountrySearch />
          {next && <Vols trip={next.trip} />}
        </div>
        <div>
          {next ? (
            <Link to="/voyages" className="next-trip">
              <span className="countdown">
                <strong>{next.jours}</strong> jour{next.jours > 1 ? 's' : ''}
              </span>
              <span>
                <small>Ton prochain voyage</small>
                <strong>{next.trip.destination.ville}</strong>
                <small>{formatDate(jourSeulement(next.trip.dateAller))}</small>
                <progress value={next.faits} max={next.total || 1} />
                <small>
                  {next.faits} / {next.total} préparatifs faits
                </small>
              </span>
            </Link>
          ) : (
            <Link to="/voyages" className="next-trip">
              Ajouter un voyage
            </Link>
          )}
          <div className="tiles">
            {tuiles.map(([icone, nom, lien]) => (
              <Link key={nom} to={lien} className="card">
                <span aria-hidden="true">{icone}</span>
                {nom}
              </Link>
            ))}
          </div>
        </div>
      </div>
    </>
  )
}

export default function Home() {
  const { user, ready } = useAuth()
  if (user) return <Dashboard user={user} />

  return (
    <section className="hero">
      <h1>Tout savoir avant de partir</h1>
      <p className="lead">Ton voyage, de la recherche du billet jusqu’au retour.</p>
      {ready && (
        <div className="actions">
          <Link className="btn" to="/inscription">
            Créer un compte
          </Link>
          <Link className="btn btn-ghost" to="/connexion">
            Se connecter
          </Link>
        </div>
      )}
    </section>
  )
}
