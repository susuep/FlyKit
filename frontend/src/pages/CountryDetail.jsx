import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { countriesApi } from '../api'
import AddTripForm from '../components/AddTripForm'
import Meteo from '../components/Meteo'
import { useAuth } from '../context/useAuth'
import { formatDecalage } from '../utils/format'
import { STATUT_CLASSES } from '../utils/labels'

function Sheet({ title, children }) {
  return (
    <section className="sheet">
      <h2>{title}</h2>
      {children}
    </section>
  )
}

function Missing() {
  return <p className="muted">Information non renseignée pour le moment : consultez les sites officiels.</p>
}

/** Visa nécessaire pour la nationalité de l'utilisateur connecté. */
function Visa({ passeport, destination }) {
  const [state, setState] = useState({ cle: null, visa: null })
  const cle = `${passeport}-${destination}`

  useEffect(() => {
    if (!passeport) return undefined
    let cancelled = false
    countriesApi
      .visa(passeport, destination)
      .then((visa) => {
        if (!cancelled) setState({ cle, visa })
      })
      .catch(() => {
        if (!cancelled) setState({ cle, visa: null })
      })
    return () => {
      cancelled = true
    }
  }, [cle, passeport, destination])

  if (passeport === destination) return <p>C’est votre pays : pas besoin de visa.</p>
  if (state.cle !== cle) return <p className="status">Chargement…</p>
  if (!state.visa) return <Missing />
  return (
    <p className="lead-small">
      Avec votre nationalité : <strong>{state.visa.typeVisa}</strong>
      {state.visa.dureeMax && ` (jusqu’à ${state.visa.dureeMax} jours)`}
    </p>
  )
}

export default function CountryDetail() {
  const { code } = useParams()
  const { user } = useAuth()
  const [state, setState] = useState({ code: null, country: null, destinations: [], error: '' })

  useEffect(() => {
    let cancelled = false
    Promise.all([countriesApi.get(code), countriesApi.destinations(code)])
      .then(([country, destinations]) => {
        if (!cancelled) setState({ code, country, destinations, error: '' })
      })
      .catch((err) => {
        if (cancelled) return
        const error = err.status === 404 ? 'Ce pays n’existe pas dans FlyKit.' : err.message
        setState({ code, country: null, destinations: [], error })
      })
    return () => {
      cancelled = true
    }
  }, [code])

  if (state.code !== code) return <p className="status">Chargement de la fiche…</p>
  if (state.error) {
    return (
      <>
        <p className="error" role="alert">
          {state.error}
        </p>
        <Link to="/">Retour à la recherche</Link>
      </>
    )
  }

  const { country, destinations } = state
  const practical = [
    ['Monnaie', country.monnaie],
    ['Langues', country.langues.join(', ')],
    ['Décalage horaire', formatDecalage(country.decalageHoraire)],
    ['Prises électriques', country.prise !== 'inconnu' ? country.prise : ''],
    ['Conduite', country.conduite ? `à ${country.conduite}` : ''],
  ].filter(([, value]) => value)

  return (
    <article>
      <header className="country-head">
        <p className="country-code" aria-hidden="true">
          {country.codePays}
        </p>
        <h1>{country.nomPays}</h1>
        {practical.length > 0 && (
          <dl className="practical">
            {practical.map(([term, value]) => (
              <div key={term}>
                <dt>{term}</dt>
                <dd>{value}</dd>
              </div>
            ))}
          </dl>
        )}
      </header>

      <Sheet title="Visa">
        <Visa passeport={user?.codePays} destination={country.codePays} />
      </Sheet>

      <Sheet title="Vaccins">
        {country.vaccins.length === 0 ? (
          <Missing />
        ) : (
          <>
            <ul className="entries">
              {country.vaccins.map((vaccin) => (
                <li key={vaccin.nomVaccin}>
                  <strong>{vaccin.nomVaccin}</strong>{' '}
                  <span className={`tag ${STATUT_CLASSES[vaccin.statut] ?? ''}`}>{vaccin.statut}</span>
                </li>
              ))}
            </ul>
            <p className="source">
              Source : CDC Travelers’ Health. Informations indicatives : consultez un médecin ou un centre
              de vaccination (en Belgique, l’Institut de Médecine Tropicale) avant de partir.
            </p>
          </>
        )}
      </Sheet>

      <Sheet title="Urgences">
        {country.numerosUtiles.length === 0 ? (
          <Missing />
        ) : (
          <ul className="entries">
            {country.numerosUtiles.map((numero) => (
              <li key={`${numero.libelle}-${numero.numero}`}>
                <strong>{numero.libelle}</strong>{' '}
                <a href={`tel:${numero.numero.replace(/\s/g, '')}`} className="phone">
                  {numero.numero}
                </a>
                {numero.description && numero.description !== numero.libelle && <p>{numero.description}</p>}
              </li>
            ))}
          </ul>
        )}
      </Sheet>

      <Sheet title="Météo">
        <Meteo destinations={destinations} />
      </Sheet>

      <Sheet title="Vous partez ?">
        <AddTripForm destinations={destinations} />
      </Sheet>
    </article>
  )
}
