import { useState } from 'react'
import { volsApi } from '../api'
import { formatDuree, jourSeulement } from '../utils/format'

const NIVEAUX = { bas: 'bon prix', normal: 'prix habituel', eleve: 'plus cher que d’habitude' }

/** Recherche des vols pour un voyage (SerpApi via le backend). Chaque recherche coûte 1 crédit. */
export default function Vols({ trip }) {
  const [depart, setDepart] = useState(trip.aeroportDepart)
  const [state, setState] = useState({ busy: false, resultat: null, error: '' })

  async function chercher(event) {
    event.preventDefault()
    setState({ busy: true, resultat: null, error: '' })
    try {
      const resultat = await volsApi.search({
        depart: depart.replace(/\s/g, '').toUpperCase(),
        arrivee: trip.destination.codeAeroport,
        date: jourSeulement(trip.dateAller),
        retour: jourSeulement(trip.dateRetour),
      })
      setState({ busy: false, resultat, error: '' })
    } catch (err) {
      setState({ busy: false, resultat: null, error: err.message })
    }
  }

  const { resultat } = state
  return (
    <>
      <h4>Vols aller-retour</h4>
      <form className="inline-form" onSubmit={chercher}>
        <div className="field">
          <label htmlFor={`vols-depart-${trip.idVoyage}`}>Aéroports de départ</label>
          <input
            id={`vols-depart-${trip.idVoyage}`}
            type="text"
            required
            aria-describedby={`vols-hint-${trip.idVoyage}`}
            value={depart}
            onChange={(event) => setDepart(event.target.value)}
          />
        </div>
        <button type="submit" className="btn btn-ghost" disabled={state.busy}>
          {state.busy ? 'Recherche…' : 'Chercher les vols'}
        </button>
      </form>
      <p id={`vols-hint-${trip.idVoyage}`} className="hint">
        Astuce : comparez plusieurs aéroports en les séparant par une virgule (ex : BRU,CRL,ORY,CDG).
      </p>
      {state.error && (
        <p className="error" role="alert">
          {state.error}
        </p>
      )}
      {resultat && resultat.vols.length === 0 && <p className="muted">Aucun vol trouvé pour ces dates.</p>}
      {resultat && resultat.vols.length > 0 && (
        <>
          <p>
            Moins cher : <strong>{resultat.prixLePlusBas} €</strong>
            {resultat.niveauPrix && ` (${NIVEAUX[resultat.niveauPrix] ?? resultat.niveauPrix})`}
            {resultat.lienGoogleFlights && (
              <>
                {' · '}
                <a href={resultat.lienGoogleFlights} target="_blank" rel="noreferrer">
                  Voir sur Google Flights
                </a>
              </>
            )}
          </p>
          <ul className="vols">
            {resultat.vols.slice(0, 5).map((vol, index) => (
              <li key={index}>
                <span className="prix">{vol.prix} €</span>
                <span>
                  {vol.aeroportDepart} → {vol.aeroportArrivee}
                </span>
                <span>{vol.escales === 0 ? 'direct' : `${vol.escales} escale(s)`}</span>
                <span>{vol.compagnies.join(', ')}</span>
                <span className="muted">{formatDuree(vol.dureeTotale)}</span>
              </li>
            ))}
          </ul>
        </>
      )}
    </>
  )
}
