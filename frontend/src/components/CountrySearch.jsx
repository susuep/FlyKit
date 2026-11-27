import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { countriesApi } from '../api'

export default function CountrySearch() {
  const [query, setQuery] = useState('')
  const [debounced, setDebounced] = useState('')
  const [result, setResult] = useState({ search: null, items: [], error: '' })

  useEffect(() => {
    const id = setTimeout(() => setDebounced(query.trim()), 250)
    return () => clearTimeout(id)
  }, [query])

  useEffect(() => {
    let cancelled = false
    countriesApi
      .list(debounced)
      .then((items) => {
        if (!cancelled) setResult({ search: debounced, items, error: '' })
      })
      .catch((err) => {
        if (!cancelled) setResult({ search: debounced, items: [], error: err.message })
      })
    return () => {
      cancelled = true
    }
  }, [debounced])

  const loading = result.search !== debounced

  return (
    <section aria-labelledby="search-title">
      <h2 id="search-title" className="visually-hidden">
        Rechercher un pays
      </h2>
      <label htmlFor="country-search" className="search-label">
        Pays de destination
      </label>
      <input
        id="country-search"
        type="search"
        className="search-input"
        placeholder="Japon, Maroc, Canada…"
        value={query}
        onChange={(event) => setQuery(event.target.value)}
        autoComplete="off"
      />

      <div aria-live="polite" className="search-status">
        {loading && <p className="status">Recherche en cours…</p>}
        {!loading && result.error && (
          <p className="error" role="alert">
            {result.error}
          </p>
        )}
        {!loading && !result.error && result.items.length === 0 && (
          <p className="status">
            {debounced
              ? `Aucun pays ne correspond à « ${debounced} ».`
              : 'Aucun pays n’est encore enregistré. Un administrateur peut en ajouter depuis l’interface d’administration.'}
          </p>
        )}
      </div>

      {!loading && result.items.length > 0 && (
        <ul className="board">
          {result.items.map((country) => (
            <li key={country.id}>
              <Link to={`/pays/${country.iso_code}`}>
                <span className="board-code">{country.iso_code}</span>
                <span className="board-name">{country.name}</span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
