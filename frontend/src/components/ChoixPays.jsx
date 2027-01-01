import { useState } from 'react'

// ignore majuscules et accents
const simple = (t) => t.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase()

/** Liste déroulante des pays avec un champ de recherche. */
export default function ChoixPays({ id, pays, value, onChange }) {
  const [ouvert, setOuvert] = useState(false)
  const [recherche, setRecherche] = useState('')
  const choisi = pays.find((p) => p.codePays === value)
  const resultats = pays.filter((p) => simple(p.nomPays).includes(simple(recherche.trim())))

  function choisir(code) {
    setOuvert(false)
    setRecherche('')
    onChange(code)
  }

  return (
    <div
      onBlur={(e) => !e.currentTarget.contains(e.relatedTarget) && setOuvert(false)}
      onKeyDown={(e) => e.key === 'Escape' && setOuvert(false)}
    >
      <button id={id} type="button" className="choix-bouton" aria-expanded={ouvert} onClick={() => setOuvert(!ouvert)}>
        <span>{choisi?.nomPays ?? 'Choisir un pays'}</span>
        <span aria-hidden="true">▾</span>
      </button>
      {ouvert && (
        <div className="choix-panneau">
          <input
            type="search"
            autoFocus
            aria-label="Rechercher un pays"
            placeholder="Rechercher un pays"
            value={recherche}
            onChange={(e) => setRecherche(e.target.value)}
            onKeyDown={(e) => {
              if (e.key !== 'Enter') return
              e.preventDefault()
              if (resultats[0]) choisir(resultats[0].codePays)
            }}
          />
          <ul>
            {resultats.map((p) => (
              <li key={p.codePays}>
                <button type="button" aria-current={p.codePays === value} onMouseDown={(e) => e.preventDefault()} onClick={() => choisir(p.codePays)}>
                  {p.nomPays}
                </button>
              </li>
            ))}
          </ul>
          {resultats.length === 0 && <p className="statut">Aucun pays trouvé.</p>}
        </div>
      )}
    </div>
  )
}
