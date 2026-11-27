import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { countriesApi } from '../api'
import AddTripForm from '../components/AddTripForm'
import Source from '../components/Source'
import { BUILDING_KIND_LABELS, REQUIREMENT_LABELS, SITE_CATEGORY_LABELS } from '../utils/labels'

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

export default function CountryDetail() {
  const { iso } = useParams()
  const [state, setState] = useState({ iso: null, country: null, error: '' })

  useEffect(() => {
    let cancelled = false
    countriesApi
      .get(iso)
      .then((country) => {
        if (!cancelled) setState({ iso, country, error: '' })
      })
      .catch((err) => {
        if (cancelled) return
        const error = err.status === 404 ? 'Ce pays n’existe pas dans FlyKit.' : err.message
        setState({ iso, country: null, error })
      })
    return () => {
      cancelled = true
    }
  }, [iso])

  if (state.iso !== iso) return <p className="status">Chargement de la fiche…</p>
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

  const country = state.country
  const sitesByCategory = country.official_sites.reduce((groups, site) => {
    ;(groups[site.category] ??= []).push(site)
    return groups
  }, {})

  const practical = [
    ['Monnaie', country.currency],
    ['Langues', country.language],
    ['Fuseau horaire', country.timezone],
    ['Prises électriques', country.plug_types],
  ].filter(([, value]) => value)

  return (
    <article>
      <header className="country-head">
        <p className="country-code" aria-hidden="true">
          {country.iso_code}
        </p>
        <h1>{country.name}</h1>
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

      <Sheet title="Documents requis">
        {country.required_documents.length === 0 ? (
          <Missing />
        ) : (
          <ul className="entries">
            {country.required_documents.map((doc) => (
              <li key={doc.id}>
                <strong>{doc.name}</strong>
                {doc.description && <p>{doc.description}</p>}
                <Source url={doc.source_url} date={doc.updated_at} />
              </li>
            ))}
          </ul>
        )}
      </Sheet>

      <Sheet title="Santé">
        <h3>Vaccins</h3>
        {country.vaccines.length === 0 ? (
          <Missing />
        ) : (
          <ul className="entries">
            {country.vaccines.map((vaccine) => (
              <li key={vaccine.id}>
                <strong>{vaccine.name}</strong>{' '}
                <span className={`tag tag-${vaccine.requirement}`}>
                  {REQUIREMENT_LABELS[vaccine.requirement]}
                </span>
                {vaccine.notes && <p>{vaccine.notes}</p>}
                <Source url={vaccine.source_url} date={vaccine.updated_at} />
              </li>
            ))}
          </ul>
        )}
        <h3>Maladies présentes</h3>
        {country.health_risks.length === 0 ? (
          <Missing />
        ) : (
          <ul className="entries">
            {country.health_risks.map((risk) => (
              <li key={risk.id}>
                <strong>{risk.name}</strong>
                {risk.description && <p>{risk.description}</p>}
                <Source url={risk.source_url} date={risk.updated_at} />
              </li>
            ))}
          </ul>
        )}
      </Sheet>

      <Sheet title="Urgences">
        {country.emergency_contacts.length === 0 ? (
          <Missing />
        ) : (
          <ul className="entries">
            {country.emergency_contacts.map((contact) => (
              <li key={contact.id}>
                <strong>{contact.label}</strong>{' '}
                <a href={`tel:${contact.phone.replace(/\s/g, '')}`} className="phone">
                  {contact.phone}
                </a>
                <Source url={contact.source_url} date={contact.updated_at} />
              </li>
            ))}
          </ul>
        )}
      </Sheet>

      <Sheet title="Sites officiels">
        {country.official_sites.length === 0 ? (
          <Missing />
        ) : (
          Object.entries(sitesByCategory).map(([category, sites]) => (
            <div key={category}>
              <h3>{SITE_CATEGORY_LABELS[category] ?? category}</h3>
              <ul className="entries">
                {sites.map((site) => (
                  <li key={site.id}>
                    <a href={site.url} target="_blank" rel="noreferrer">
                      {site.name}
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          ))
        )}
      </Sheet>

      <Sheet title="Ambassades et lieux utiles">
        {country.buildings.length === 0 ? (
          <Missing />
        ) : (
          <ul className="entries">
            {country.buildings.map((place) => (
              <li key={place.id}>
                <strong>{place.name}</strong>{' '}
                <span className="tag">{BUILDING_KIND_LABELS[place.kind]}</span>
                {place.address && <p>{place.address}</p>}
                {place.phone && (
                  <p>
                    <a href={`tel:${place.phone.replace(/\s/g, '')}`} className="phone">
                      {place.phone}
                    </a>
                  </p>
                )}
                {place.latitude && place.longitude && (
                  <p>
                    <a
                      href={`https://www.openstreetmap.org/?mlat=${place.latitude}&mlon=${place.longitude}#map=16/${place.latitude}/${place.longitude}`}
                      target="_blank"
                      rel="noreferrer"
                    >
                      Voir sur la carte
                    </a>
                  </p>
                )}
                <Source url={place.source_url} date={place.updated_at} />
              </li>
            ))}
          </ul>
        )}
      </Sheet>

      {country.safety_notes && (
        <Sheet title="Conseils de sécurité">
          <p className="prose">{country.safety_notes}</p>
        </Sheet>
      )}

      <Sheet title="Vous partez ?">
        <AddTripForm countryId={country.id} />
      </Sheet>
    </article>
  )
}
