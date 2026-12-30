import { useEffect, useState } from 'react'
import { depensesApi } from '../api'
import { formatDate, jourSeulement } from '../utils/format'

const CATEGORIES = ['transport', 'logement', 'repas', 'activités', 'autre']
const euros = (n) => n.toLocaleString('fr-BE', { style: 'currency', currency: 'EUR' })

export default function Depenses({ trip }) {
  const [depenses, setDepenses] = useState(null)
  const [form, setForm] = useState(() => ({
    libelle: '',
    montant: '',
    categorie: 'transport',
    jour: new Date().toLocaleDateString('sv'), // AAAA-MM-JJ, heure locale
  }))
  const [error, setError] = useState('')

  useEffect(() => {
    let cancelled = false
    depensesApi
      .list(trip.idVoyage)
      .then((liste) => !cancelled && setDepenses(liste))
      .catch((err) => !cancelled && setError(err.message))
    return () => {
      cancelled = true
    }
  }, [trip.idVoyage])

  const champ = (nom) => ({
    id: `dep-${nom}-${trip.idVoyage}`,
    value: form[nom],
    onChange: (event) => setForm({ ...form, [nom]: event.target.value }),
  })

  async function ajouter(event) {
    event.preventDefault()
    const { jour, ...reste } = form
    try {
      const depense = await depensesApi.create(trip.idVoyage, { ...reste, dateDepense: `${jour}T12:00:00` })
      setDepenses((liste) => [...liste, depense].sort((a, b) => a.dateDepense.localeCompare(b.dateDepense)))
      setForm({ ...form, libelle: '', montant: '' })
      setError('')
    } catch (err) {
      setError(err.message)
    }
  }

  async function supprimer(depense) {
    try {
      await depensesApi.remove(depense.idDepense)
      setDepenses((liste) => liste.filter((d) => d.idDepense !== depense.idDepense))
      setError('')
    } catch (err) {
      setError(err.message)
    }
  }

  // calcul en centimes pour éviter les erreurs d'arrondi
  const depense = (depenses ?? []).reduce((s, d) => s + Math.round(Number(d.montant) * 100), 0)
  const reste = Math.round(Number(trip.budget) * 100) - depense

  return (
    <section>
      <h4>Dépenses</h4>
      {depenses && (
        <p>
          {euros(depense / 100)} dépensés sur {euros(Number(trip.budget))}.{' '}
          <strong className={reste < 0 ? 'error' : ''}>
            {reste < 0 ? `Budget dépassé de ${euros(-reste / 100)}` : `Il reste ${euros(reste / 100)}`}
          </strong>
        </p>
      )}
      <ul className="checklist">
        {(depenses ?? []).map((d) => (
          <li key={d.idDepense}>
            <span>
              {d.libelle} : {euros(Number(d.montant))}{' '}
              <small className="muted">
                ({d.categorie}, {formatDate(jourSeulement(d.dateDepense))})
              </small>
            </span>
            <button
              type="button"
              className="link-button danger"
              onClick={() => supprimer(d)}
              aria-label={`Supprimer la dépense « ${d.libelle} »`}
            >
              Supprimer
            </button>
          </li>
        ))}
      </ul>
      <form className="inline-form" onSubmit={ajouter}>
        <div className="field grow">
          <label htmlFor={champ('libelle').id}>Libellé</label>
          <input type="text" required maxLength={30} {...champ('libelle')} />
        </div>
        <div className="field">
          <label htmlFor={champ('montant').id}>Montant (€)</label>
          <input type="number" required min="0" max="999999.99" step="0.01" {...champ('montant')} />
        </div>
        <div className="field">
          <label htmlFor={champ('categorie').id}>Catégorie</label>
          <select {...champ('categorie')}>
            {CATEGORIES.map((c) => (
              <option key={c}>{c}</option>
            ))}
          </select>
        </div>
        <div className="field">
          <label htmlFor={champ('jour').id}>Date</label>
          <input type="date" required {...champ('jour')} />
        </div>
        <button type="submit" className="btn btn-ghost" disabled={!depenses}>
          Ajouter la dépense
        </button>
      </form>
      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}
    </section>
  )
}
