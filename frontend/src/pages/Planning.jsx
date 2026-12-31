import { useEffect, useState } from 'react'
import { rappelsApi } from '../api'
import ChoixVoyage, { AucunVoyage } from '../components/ChoixVoyage'
import Entete from '../components/Entete'
import Icone from '../components/Icone'
import { useTrip } from '../context/useTrip'
import { dateLocale, jourSeulement } from '../utils/format'

const JOURS = ['L', 'M', 'M', 'J', 'V', 'S', 'D']
const cle = (date) => date.toLocaleDateString('sv') // AAAA-MM-JJ en heure locale

/** La grille du mois : le voyage en bleu, un point orange les jours avec un rappel. */
function Mois({ mois, voyage, rappels }) {
  const debut = jourSeulement(voyage.dateAller)
  const fin = jourSeulement(voyage.dateRetour)
  const aujourdhui = cle(new Date())
  const avecRappel = new Set(rappels.map((r) => r.dateRappel))
  const premier = new Date(mois.getFullYear(), mois.getMonth(), 1)
  const decalage = (premier.getDay() + 6) % 7 // lundi = 0
  const nbJours = new Date(mois.getFullYear(), mois.getMonth() + 1, 0).getDate()

  const cases = []
  for (let i = 0; i < decalage; i++) cases.push(<div key={`vide-${i}`} />)
  for (let j = 1; j <= nbJours; j++) {
    const jour = cle(new Date(mois.getFullYear(), mois.getMonth(), j))
    const classes = ['case-jour']
    if (jour >= debut && jour <= fin) classes.push('voyage')
    if (jour === debut) classes.push('debut')
    if (jour === fin) classes.push('fin')
    if (jour === aujourdhui) classes.push('aujourdhui')
    cases.push(
      <div key={jour} className={classes.join(' ')}>
        {j}
        {avecRappel.has(jour) && <span className="rappel-point" aria-label="rappel" />}
      </div>,
    )
  }

  return (
    <div className="mois">
      {JOURS.map((j, i) => (
        <div key={i} className="jour-semaine">
          {j}
        </div>
      ))}
      {cases}
    </div>
  )
}

/** Le petit bloc date a gauche d'un element de la liste */
function BlocDate({ jour }) {
  const d = dateLocale(jour)
  return (
    <div className="date-bloc">
      <b>{d.getDate()}</b>
      <span className="petit">{d.toLocaleDateString('fr-BE', { month: 'short' })}</span>
    </div>
  )
}

export default function Planning() {
  const { voyages, voyage } = useTrip()
  const idVoyage = voyage?.idVoyage
  const [etat, setEtat] = useState({ id: null, rappels: [], erreur: '' })
  const [mois, setMois] = useState(null)
  const [ajout, setAjout] = useState(false)
  const [nouveau, setNouveau] = useState({ nomRappel: '', dateRappel: new Date().toLocaleDateString('sv') })

  useEffect(() => {
    if (!idVoyage) return undefined
    let annule = false
    rappelsApi
      .list(idVoyage)
      .then((rappels) => !annule && setEtat({ id: idVoyage, rappels, erreur: '' }))
      .catch((err) => !annule && setEtat({ id: idVoyage, rappels: [], erreur: err.message }))
    return () => {
      annule = true
    }
  }, [idVoyage])

  if (!voyage) {
    return (
      <div className="ecran">
        <Entete titre="Mon planning" />
        {voyages === null ? <p className="statut">Chargement…</p> : <AucunVoyage />}
      </div>
    )
  }

  // par defaut, j'affiche le mois du depart
  const moisAffiche = mois ?? new Date(dateLocale(voyage.dateAller).getFullYear(), dateLocale(voyage.dateAller).getMonth(), 1)
  const changerMois = (n) => setMois(new Date(moisAffiche.getFullYear(), moisAffiche.getMonth() + n, 1))
  const rappels = etat.id === idVoyage ? etat.rappels : []

  async function ajouter(event) {
    event.preventDefault()
    const nomRappel = nouveau.nomRappel.trim()
    if (!nomRappel) return
    try {
      const rappel = await rappelsApi.create(idVoyage, { ...nouveau, nomRappel })
      setEtat((e) => ({ ...e, rappels: [...e.rappels, rappel], erreur: '' }))
      setNouveau({ ...nouveau, nomRappel: '' })
    } catch (err) {
      setEtat((e) => ({ ...e, erreur: err.message }))
    }
  }

  async function cocher(rappel) {
    try {
      const modifie = await rappelsApi.update(rappel.idRappel, { estFait: !rappel.estFait })
      setEtat((e) => ({ ...e, rappels: e.rappels.map((r) => (r.idRappel === rappel.idRappel ? modifie : r)) }))
    } catch (err) {
      setEtat((e) => ({ ...e, erreur: err.message }))
    }
  }

  async function supprimer(rappel) {
    try {
      await rappelsApi.remove(rappel.idRappel)
      setEtat((e) => ({ ...e, rappels: e.rappels.filter((r) => r.idRappel !== rappel.idRappel) }))
    } catch (err) {
      setEtat((e) => ({ ...e, erreur: err.message }))
    }
  }

  // la liste "A venir" : les rappels + le jour du depart et du retour, ranges par date
  const elements = [
    ...rappels.map((r) => ({ type: 'rappel', jour: r.dateRappel, rappel: r })),
    { type: 'vol', jour: jourSeulement(voyage.dateAller), titre: `Départ ${voyage.aeroportDepart} → ${voyage.destination.codeAeroport}` },
    { type: 'vol', jour: jourSeulement(voyage.dateRetour), titre: `Retour ${voyage.destination.codeAeroport} → ${voyage.aeroportDepart}` },
  ].sort((a, b) => a.jour.localeCompare(b.jour))

  return (
    <div className="ecran">
      <Entete
        titre="Mon planning"
        sousTitre={voyage.destination.ville}
        action={
          <button type="button" className="rond plein" aria-label={ajout ? 'Fermer le formulaire' : 'Ajouter un rappel'} aria-expanded={ajout} onClick={() => setAjout(!ajout)}>
            <Icone nom="plus" />
          </button>
        }
      />
      <ChoixVoyage />

      {ajout && (
        <form className="carte formulaire" onSubmit={ajouter}>
          <h2>Nouveau rappel</h2>
          <div className="champ">
            <label htmlFor="rappel-nom">À faire</label>
            <input id="rappel-nom" type="text" required maxLength={30} placeholder="Réserver l’hôtel, faire le passeport…" value={nouveau.nomRappel} onChange={(e) => setNouveau({ ...nouveau, nomRappel: e.target.value })} />
          </div>
          <div className="champ">
            <label htmlFor="rappel-date">Pour le</label>
            <input id="rappel-date" type="date" required value={nouveau.dateRappel} onChange={(e) => setNouveau({ ...nouveau, dateRappel: e.target.value })} />
          </div>
          <button type="submit" className="bouton">
            Ajouter le rappel
          </button>
        </form>
      )}

      <section className="carte demi">
        <div className="ligne">
          <button type="button" className="rond" aria-label="Mois précédent" onClick={() => changerMois(-1)}>
            <Icone nom="retour" />
          </button>
          <h2 style={{ textTransform: 'capitalize' }}>{moisAffiche.toLocaleDateString('fr-BE', { month: 'long', year: 'numeric' })}</h2>
          <button type="button" className="rond" aria-label="Mois suivant" onClick={() => changerMois(1)} style={{ transform: 'scaleX(-1)' }}>
            <Icone nom="retour" />
          </button>
        </div>
        <Mois mois={moisAffiche} voyage={voyage} rappels={rappels} />
        <div className="petit" style={{ display: 'flex', gap: 14, flexWrap: 'wrap' }}>
          <span>
            <span style={{ display: 'inline-block', width: 10, height: 10, borderRadius: 3, background: 'var(--bleu)' }} /> Voyage
          </span>
          <span>
            <span style={{ display: 'inline-block', width: 8, height: 8, borderRadius: 4, background: 'var(--orange-vif)' }} /> Rappel
          </span>
        </div>
      </section>

      {etat.erreur && <p className="erreur" role="alert">{etat.erreur}</p>}
      <div className="pile demi">
      <h2 style={{ fontSize: 18 }}>À venir</h2>
      {etat.id !== idVoyage && <p className="statut">Chargement…</p>}
      {elements.map((el) =>
        el.type === 'vol' ? (
          <div key={`vol-${el.titre}`} className="element vol-jour">
            <BlocDate jour={el.jour} />
            <Icone nom="avion" couleur="var(--bleu)" />
            <span className="titre-element">{el.titre}</span>
          </div>
        ) : (
          <div key={el.rappel.idRappel} className={el.rappel.estFait ? 'element fait-ok' : 'element'}>
            <BlocDate jour={el.jour} />
            <input type="checkbox" checked={el.rappel.estFait} onChange={() => cocher(el.rappel)} aria-label={`Marquer « ${el.rappel.nomRappel} » comme fait`} />
            <span className="titre-element" style={{ flex: 1 }}>
              {el.rappel.nomRappel}
            </span>
            <button type="button" className="rond" style={{ width: 36, height: 36 }} aria-label={`Supprimer « ${el.rappel.nomRappel} »`} onClick={() => supprimer(el.rappel)}>
              <Icone nom="poubelle" taille={16} />
            </button>
          </div>
        ),
      )}
      </div>
    </div>
  )
}
