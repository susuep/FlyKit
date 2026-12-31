import { useEffect, useState } from 'react'
import { depensesApi, tripsApi } from '../api'
import ChoixVoyage, { AucunVoyage } from '../components/ChoixVoyage'
import Entete from '../components/Entete'
import Icone from '../components/Icone'
import { useTrip } from '../context/useTrip'
import { dateCourte, dureeSejour, euros } from '../utils/format'

const CATEGORIES = ['transport', 'logement', 'repas', 'activités', 'autre']
const COULEURS = { transport: 'var(--bleu)', logement: 'var(--orange-vif)', repas: 'var(--vert)', activités: 'var(--orange)', autre: 'var(--gris)' }

// je calcule en centimes pour eviter les erreurs d'arrondi (0,1 + 0,2...)
const centimes = (n) => Math.round(Number(n) * 100)

/** Le formulaire pour ajouter une depense (cache derriere le bouton +). */
function NouvelleDepense({ voyage, onAjout }) {
  const [form, setForm] = useState({ libelle: '', montant: '', categorie: 'transport', jour: new Date().toLocaleDateString('sv') })
  const [erreur, setErreur] = useState('')
  const champ = (nom) => ({ id: `dep-${nom}`, value: form[nom], onChange: (e) => setForm({ ...form, [nom]: e.target.value }) })

  async function ajouter(event) {
    event.preventDefault()
    const { jour, ...reste } = form
    try {
      const depense = await depensesApi.create(voyage.idVoyage, { ...reste, dateDepense: `${jour}T12:00:00` })
      onAjout(depense)
      setForm({ ...form, libelle: '', montant: '' })
      setErreur('')
    } catch (err) {
      setErreur(err.message)
    }
  }

  return (
    <form className="carte formulaire" onSubmit={ajouter}>
      <h2>Nouvelle dépense</h2>
      <div className="champ">
        <label htmlFor="dep-libelle">Quoi ?</label>
        <input type="text" required maxLength={30} placeholder="Billets d’avion, hôtel…" {...champ('libelle')} />
      </div>
      <div className="ligne-champs">
        <div className="champ">
          <label htmlFor="dep-montant">Montant (€)</label>
          <input type="number" required min="0" max="999999.99" step="0.01" {...champ('montant')} />
        </div>
        <div className="champ">
          <label htmlFor="dep-categorie">Catégorie</label>
          <select {...champ('categorie')}>
            {CATEGORIES.map((c) => (
              <option key={c}>{c}</option>
            ))}
          </select>
        </div>
      </div>
      <div className="champ">
        <label htmlFor="dep-jour">Date</label>
        <input type="date" required {...champ('jour')} />
      </div>
      <button type="submit" className="bouton">
        Ajouter la dépense
      </button>
      {erreur && <p className="erreur" role="alert">{erreur}</p>}
    </form>
  )
}

/** Pour changer le budget total du voyage. */
function ModifierBudget({ voyage, onFini }) {
  const { remplacer } = useTrip()
  const [budget, setBudget] = useState(voyage.budget)
  const [erreur, setErreur] = useState('')

  async function enregistrer(event) {
    event.preventDefault()
    try {
      remplacer(await tripsApi.update(voyage.idVoyage, { budget }))
      onFini()
    } catch (err) {
      setErreur(err.message)
    }
  }

  return (
    <form className="carte formulaire" onSubmit={enregistrer}>
      <div className="champ">
        <label htmlFor="budget-total">Budget total (€)</label>
        <input id="budget-total" type="number" min={0} step="0.01" required value={budget} onChange={(e) => setBudget(e.target.value)} />
      </div>
      <button type="submit" className="bouton petit-bouton">
        Enregistrer le budget
      </button>
      {erreur && <p className="erreur" role="alert">{erreur}</p>}
    </form>
  )
}

export default function Budget() {
  const { voyages, voyage } = useTrip()
  const [etat, setEtat] = useState({ id: null, depenses: [], erreur: '' })
  const [ajout, setAjout] = useState(false)
  const [modif, setModif] = useState(false)
  const [partage, setPartage] = useState(false)
  const idVoyage = voyage?.idVoyage

  useEffect(() => {
    if (!idVoyage) return undefined
    let annule = false
    depensesApi
      .list(idVoyage)
      .then((depenses) => !annule && setEtat({ id: idVoyage, depenses, erreur: '' }))
      .catch((err) => !annule && setEtat({ id: idVoyage, depenses: [], erreur: err.message }))
    return () => {
      annule = true
    }
  }, [idVoyage])

  async function supprimer(depense) {
    try {
      await depensesApi.remove(depense.idDepense)
      setEtat((e) => ({ ...e, depenses: e.depenses.filter((d) => d.idDepense !== depense.idDepense) }))
    } catch (err) {
      setEtat((e) => ({ ...e, erreur: err.message }))
    }
  }

  if (!voyage) {
    return (
      <div className="ecran">
        <Entete titre="Budget du voyage" />
        {voyages === null ? <p className="statut">Chargement…</p> : <AucunVoyage />}
      </div>
    )
  }

  const pret = etat.id === idVoyage
  const depenses = pret ? etat.depenses : []
  const total = depenses.reduce((s, d) => s + centimes(d.montant), 0)
  const budget = centimes(voyage.budget)
  const reste = budget - total
  const jours = dureeSejour(voyage.dateAller, voyage.dateRetour)
  const parCategorie = CATEGORIES.map((c) => [c, depenses.filter((d) => d.categorie === c).reduce((s, d) => s + centimes(d.montant), 0)]).filter(([, montant]) => montant > 0)

  return (
    <div className="ecran">
      <Entete
        titre="Budget du voyage"
        sousTitre={voyage.destination.ville}
        action={
          <button type="button" className="rond plein" aria-label={ajout ? 'Fermer le formulaire' : 'Ajouter une dépense'} aria-expanded={ajout} onClick={() => setAjout(!ajout)}>
            <Icone nom="plus" />
          </button>
        }
      />
      <ChoixVoyage />
      {ajout && (
        <NouvelleDepense
          voyage={voyage}
          onAjout={(d) => setEtat((e) => ({ ...e, depenses: [...e.depenses, d].sort((a, b) => a.dateDepense.localeCompare(b.dateDepense)) }))}
        />
      )}

      <section className="carte-nuit demi">
        <div className="petit">Dépensé</div>
        <div>
          <span className="grand-chiffre">{euros(total / 100)}</span> <span className="petit">sur {euros(budget / 100)}</span>
        </div>
        <div className="jauge" aria-hidden="true">
          <div style={{ width: `${budget ? Math.min((total / budget) * 100, 100) : 0}%`, background: reste < 0 ? '#ff7b72' : undefined }} />
        </div>
        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 14 }}>
          <span>{reste < 0 ? `Budget dépassé de ${euros(-reste / 100)}` : `Il te reste ${euros(reste / 100)}`}</span>
          <span className="petit">≈ {euros(Math.max(reste, 0) / 100 / jours)} / jour</span>
        </div>
        <button type="button" className="lien-bouton" style={{ color: 'var(--orange)', alignSelf: 'flex-start' }} onClick={() => setModif(!modif)}>
          Modifier le budget
        </button>
      </section>
      {modif && <ModifierBudget voyage={voyage} onFini={() => setModif(false)} />}

      {etat.erreur && <p className="erreur" role="alert">{etat.erreur}</p>}
      {!pret && <p className="statut">Chargement des dépenses…</p>}

      {pret && parCategorie.length > 0 && (
        <section className="carte demi">
          <h2>Par catégorie</h2>
          {parCategorie.map(([categorie, montant]) => (
            <div key={categorie} className="categorie">
              <div className="haut">
                <span style={{ textTransform: 'capitalize' }}>{categorie}</span>
                <b>{euros(montant / 100)}</b>
              </div>
              <div className="jauge" aria-hidden="true">
                <div style={{ width: `${(montant / Math.max(total, 1)) * 100}%`, background: COULEURS[categorie] }} />
              </div>
            </div>
          ))}
        </section>
      )}

      {pret && (
        <section className="carte demi">
          <h2>Mes dépenses</h2>
          {depenses.length === 0 && <p className="statut">Aucune dépense pour l’instant. Appuie sur + pour en ajouter une.</p>}
          {depenses.map((d) => (
            <div key={d.idDepense} className="ligne">
              <span>
                <b>{d.libelle}</b>
                <span className="petit" style={{ display: 'block' }}>
                  {d.categorie} · {dateCourte(d.dateDepense)}
                </span>
              </span>
              <span style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
                <b>{euros(d.montant)}</b>
                <button type="button" className="rond" style={{ width: 36, height: 36 }} aria-label={`Supprimer « ${d.libelle} »`} onClick={() => supprimer(d)}>
                  <Icone nom="poubelle" taille={16} />
                </button>
              </span>
            </div>
          ))}
        </section>
      )}

      {pret && voyage.nbVoyageurs > 1 && (
        <>
          <button type="button" className="bouton pointille" onClick={() => setPartage(!partage)} aria-expanded={partage}>
            Partager les dépenses entre les {voyage.nbVoyageurs} voyageurs
          </button>
          {partage && (
            <div className="bandeau">
              Chacun paie {euros(total / 100 / voyage.nbVoyageurs)} (sur un budget de {euros(budget / 100 / voyage.nbVoyageurs)} par personne).
            </div>
          )}
        </>
      )}
    </div>
  )
}
