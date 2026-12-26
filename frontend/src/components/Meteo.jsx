import { useEffect, useState } from 'react'
import { meteoApi } from '../api'
import { formatDate } from '../utils/format'
import { libelleMeteo } from '../utils/labels'

/** Météo actuelle et des 7 prochains jours pour une destination (Open-Meteo, via le backend). */
export default function Meteo({ destinations }) {
  // une seule ville : on affiche sa meteo directement, sinon l'utilisateur choisit
  const [idDestination, setIdDestination] = useState(
    destinations.length === 1 ? destinations[0].idDestination : null,
  )
  const [state, setState] = useState({ id: null, meteo: null, error: '' })

  useEffect(() => {
    if (!idDestination) return undefined
    let cancelled = false
    meteoApi
      .get(idDestination)
      .then((meteo) => {
        if (!cancelled) setState({ id: idDestination, meteo, error: '' })
      })
      .catch((err) => {
        if (!cancelled) setState({ id: idDestination, meteo: null, error: err.message })
      })
    return () => {
      cancelled = true
    }
  }, [idDestination])

  if (destinations.length === 0) {
    return <p className="muted">Aucun aéroport enregistré pour ce pays.</p>
  }

  return (
    <>
      {destinations.length > 1 && (
        <div className="field">
          <label htmlFor="meteo-ville">Ville</label>
          <select
            id="meteo-ville"
            value={idDestination ?? ''}
            onChange={(event) => setIdDestination(Number(event.target.value) || null)}
          >
            <option value="">Choisir une ville</option>
            {destinations.map((d) => (
              <option key={d.idDestination} value={d.idDestination}>
                {d.ville} ({d.codeAeroport})
              </option>
            ))}
          </select>
        </div>
      )}
      {idDestination && state.id !== idDestination && <p className="status">Chargement de la météo…</p>}
      {state.id === idDestination && state.error && (
        <p className="error" role="alert">
          {state.error}
        </p>
      )}
      {state.id === idDestination && state.meteo && (
        <>
          <p className="lead-small">
            En ce moment à {state.meteo.ville} : <strong>{state.meteo.actuelle.temperature} °C</strong>,{' '}
            {libelleMeteo(state.meteo.actuelle.codeMeteo).toLowerCase()}, vent {state.meteo.actuelle.vent} km/h
          </p>
          <ul className="meteo-jours">
            {state.meteo.jours.map((jour) => (
              <li key={jour.date}>
                <span className="meteo-date">{formatDate(jour.date)}</span>
                <span>{libelleMeteo(jour.codeMeteo)}</span>
                <span>
                  {Math.round(jour.min)}° / {Math.round(jour.max)}°
                </span>
                <span className="muted">pluie {jour.probaPluie ?? 0} %</span>
              </li>
            ))}
          </ul>
        </>
      )}
    </>
  )
}
