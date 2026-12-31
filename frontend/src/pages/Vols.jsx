import { useEffect, useMemo, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { tripsApi, volsApi } from '../api'
import { AucunVoyage } from '../components/ChoixVoyage'
import ChoixVoyage from '../components/ChoixVoyage'
import Entete from '../components/Entete'
import { useTrip } from '../context/useTrip'
import { dateCourte, formatDuree, heureSeule, jourSeulement } from '../utils/format'

const NIVEAUX = {
  bas: { texte: 'Bon prix pour ce trajet', couleur: '' },
  normal: { texte: 'Prix habituel pour ce trajet', couleur: 'orange' },
  eleve: { texte: 'Plus cher que d’habitude', couleur: 'orange' },
}

const TRIS = [
  { cle: 'meilleur', nom: 'Meilleur rapport' },
  { cle: 'prix', nom: 'Moins cher' },
  { cle: 'duree', nom: 'Plus rapide' },
]

/** Je donne a chaque vol ses badges : meilleur rapport qualite-prix, moins cher, plus rapide. */
function avecBadges(vols) {
  if (vols.length === 0) return []
  const prixMin = Math.min(...vols.map((v) => v.prix))
  const dureeMin = Math.min(...vols.map((v) => v.dureeTotale))
  // score = prix et duree compares au meilleur (plus c'est petit, mieux c'est)
  const score = (v) => v.prix / prixMin + v.dureeTotale / dureeMin + v.escales * 0.15
  const meilleur = vols.reduce((a, b) => (score(b) < score(a) ? b : a))
  return vols.map((v, index) => ({
    ...v,
    index,
    score: score(v),
    meilleur: v === meilleur,
    moinsCher: v.prix === prixMin,
    plusRapide: v.dureeTotale === dureeMin,
  }))
}

function CarteVol({ vol }) {
  const compagnie = vol.compagnies[0] ?? '?'
  return (
    <article className={vol.meilleur ? 'vol meilleur demi' : 'vol demi'}>
      <div className="vol-haut">
        <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap' }}>
          {vol.meilleur && <span className="badge pastille bleu">Meilleur rapport qualité-prix</span>}
          {vol.moinsCher && <span className="badge pastille vert">Le moins cher</span>}
          {vol.plusRapide && <span className="badge pastille orange">Le plus rapide</span>}
        </div>
        <span className="prix">{vol.prix} €</span>
      </div>
      <div className="vol-trajet">
        <span className="logo-compagnie" aria-hidden="true">
          {compagnie.slice(0, 2).toUpperCase()}
        </span>
        <div>
          <div className="heure">{heureSeule(vol.heureDepart)}</div>
          <div className="petit">{vol.aeroportDepart}</div>
        </div>
        <div className="duree">
          <div className="petit">{formatDuree(vol.dureeTotale)}</div>
          <div className="trait" />
          <div className="petit">{vol.escales === 0 ? 'Direct' : `${vol.escales} escale${vol.escales > 1 ? 's' : ''}`}</div>
        </div>
        <div style={{ textAlign: 'right' }}>
          <div className="heure">{heureSeule(vol.heureArrivee)}</div>
          <div className="petit">{vol.aeroportArrivee}</div>
        </div>
      </div>
      <div className="petit">{vol.compagnies.join(', ')}</div>
    </article>
  )
}

/** Petit formulaire pour garder la recherche comme voyage (il faut juste un budget en plus). */
function EnregistrerVoyage({ recherche }) {
  const { recharger, choisir } = useTrip()
  const navigate = useNavigate()
  const [budget, setBudget] = useState('')
  const [erreur, setErreur] = useState('')
  const [envoi, setEnvoi] = useState(false)

  async function enregistrer(event) {
    event.preventDefault()
    setEnvoi(true)
    try {
      const voyage = await tripsApi.create({
        idDestination: Number(recherche.idDestination),
        dateAller: `${recherche.date}T00:00:00`,
        // sans date de retour, je mets la meme date (la base demande une date de retour)
        dateRetour: `${recherche.retour || recherche.date}T00:00:00`,
        budget,
        nbVoyageurs: Number(recherche.voyageurs) || 1,
        // la base garde un seul aeroport de depart (3 lettres) : je prends le premier
        aeroportDepart: recherche.depart.split(',')[0],
      })
      await recharger()
      choisir(voyage.idVoyage)
      navigate('/')
    } catch (err) {
      setErreur(err.message)
      setEnvoi(false)
    }
  }

  return (
    <form className="carte formulaire demi" onSubmit={enregistrer}>
      <h2>Tu pars ?</h2>
      <p className="statut">Enregistre ce voyage pour préparer tes documents, ton budget et ton planning.</p>
      <div className="champ">
        <label htmlFor="voyage-budget">Budget total (€)</label>
        <input id="voyage-budget" type="number" min={0} step="0.01" required value={budget} onChange={(e) => setBudget(e.target.value)} />
      </div>
      <button type="submit" className="bouton" disabled={envoi}>
        Enregistrer ce voyage
      </button>
      {erreur && <p className="erreur" role="alert">{erreur}</p>}
    </form>
  )
}

export default function Vols() {
  const [params] = useSearchParams()
  const { voyages, voyage } = useTrip()
  const [tri, setTri] = useState('meilleur')
  const [etat, setEtat] = useState({ cle: null, resultat: null, erreur: '' })

  // la recherche vient soit de l'accueil (dans l'adresse), soit du voyage en cours
  const depuisAccueil = params.has('arrivee')
  const recherche = depuisAccueil
    ? {
        depart: params.get('depart'),
        arrivee: params.get('arrivee'),
        ville: params.get('ville'),
        idDestination: params.get('idDestination'),
        date: params.get('date'),
        retour: params.get('retour') ?? '',
        voyageurs: params.get('voyageurs') ?? '1',
      }
    : voyage && {
        depart: voyage.aeroportDepart,
        arrivee: voyage.destination.codeAeroport,
        ville: voyage.destination.ville,
        date: jourSeulement(voyage.dateAller),
        retour: jourSeulement(voyage.dateRetour),
        voyageurs: String(voyage.nbVoyageurs),
      }
  const cle = recherche ? `${recherche.depart}-${recherche.arrivee}-${recherche.date}-${recherche.retour}` : null

  useEffect(() => {
    if (!recherche) return undefined
    let annule = false
    volsApi
      .search(recherche)
      .then((resultat) => !annule && setEtat({ cle, resultat, erreur: '' }))
      .catch((err) => !annule && setEtat({ cle, resultat: null, erreur: err.message }))
    return () => {
      annule = true
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cle])

  const vols = useMemo(() => {
    const liste = avecBadges(etat.resultat?.vols ?? [])
    if (tri === 'prix') return [...liste].sort((a, b) => a.prix - b.prix)
    if (tri === 'duree') return [...liste].sort((a, b) => a.dureeTotale - b.dureeTotale)
    return [...liste].sort((a, b) => a.score - b.score)
  }, [etat.resultat, tri])

  if (!recherche) {
    return (
      <div className="ecran">
        <Entete titre="Comparer les vols" retour="/" />
        {voyages === null ? <p className="statut">Chargement…</p> : <AucunVoyage />}
      </div>
    )
  }

  const voyageurs = Number(recherche.voyageurs)
  const niveau = NIVEAUX[etat.resultat?.niveauPrix]

  return (
    <div className="ecran">
      <Entete
        retour="/"
        titre={`${recherche.depart.replace(/,/g, ', ')} → ${recherche.arrivee}`}
        sousTitre={`${dateCourte(recherche.date)}${recherche.retour ? ` – ${dateCourte(recherche.retour)}` : ''} · ${voyageurs} passager${voyageurs > 1 ? 's' : ''} · ${recherche.retour ? 'aller-retour' : 'aller simple'}`}
      />
      {!depuisAccueil && <ChoixVoyage />}

      <div className="puces" role="group" aria-label="Trier les vols">
        {TRIS.map((t) => (
          <button key={t.cle} type="button" className={tri === t.cle ? 'puce active' : 'puce'} aria-pressed={tri === t.cle} onClick={() => setTri(t.cle)}>
            {t.nom}
          </button>
        ))}
      </div>

      {etat.cle !== cle && <p className="statut">Je cherche les meilleurs prix… (quelques secondes)</p>}
      {etat.cle === cle && etat.erreur && <p className="erreur" role="alert">{etat.erreur}</p>}
      {etat.cle === cle && etat.resultat && (
        <>
          {niveau && (
            <div className={`bandeau ${niveau.couleur}`}>
              {niveau.texte}
              {etat.resultat.fourchetteHabituelle && ` (d’habitude ${etat.resultat.fourchetteHabituelle[0]} – ${etat.resultat.fourchetteHabituelle[1]} €)`}
            </div>
          )}
          {vols.length === 0 && <p className="statut">Aucun vol trouvé pour ces dates.</p>}
          {vols.map((vol) => (
            <CarteVol key={vol.index} vol={vol} />
          ))}
          {vols.length > 0 && (
            <p className="petit">
              Prix {recherche.retour ? 'aller-retour' : 'aller simple'} trouvés sur Google Flights.{' '}
              {etat.resultat.lienGoogleFlights && (
                <a href={etat.resultat.lienGoogleFlights} target="_blank" rel="noreferrer">
                  Réserver sur Google Flights
                </a>
              )}
            </p>
          )}
          <p className="petit">
            Astuce : compare plusieurs aéroports de départ en les séparant par une virgule (ex : BRU,CRL,LIL,CDG).
          </p>
        </>
      )}

      {depuisAccueil && recherche.idDestination && <EnregistrerVoyage recherche={recherche} />}
    </div>
  )
}
