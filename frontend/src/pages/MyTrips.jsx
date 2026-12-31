import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { countriesApi, tripsApi } from '../api'
import AddTripForm from '../components/AddTripForm'
import Entete from '../components/Entete'
import Icone from '../components/Icone'
import { useTrip } from '../context/useTrip'
import { dateCourte, euros } from '../utils/format'

/** Ecran "Mes voyages" : la liste de mes voyages, en choisir un, en ajouter ou en supprimer. */
export default function MyTrips() {
  const { voyages, voyage, choisir, recharger } = useTrip()
  const navigate = useNavigate()
  const [listePays, setListePays] = useState([])
  const [pays, setPays] = useState({ code: '', destinations: null })
  const [ajout, setAjout] = useState(false)
  const [erreur, setErreur] = useState('')

  useEffect(() => {
    if (!ajout || listePays.length) return
    countriesApi
      .list()
      .then(setListePays)
      .catch((err) => setErreur(err.message))
  }, [ajout, listePays.length])

  // quand je choisis un pays, je charge ses aeroports
  async function choisirPays(code) {
    setPays({ code, destinations: null })
    if (!code) return
    try {
      setPays({ code, destinations: await countriesApi.destinations(code) })
    } catch (err) {
      setErreur(err.message)
    }
  }

  async function supprimer(v) {
    if (!window.confirm(`Supprimer le voyage à ${v.destination.ville} ? Ses rappels et dépenses seront aussi supprimés.`)) return
    try {
      await tripsApi.remove(v.idVoyage)
      await recharger()
    } catch (err) {
      setErreur(err.message)
    }
  }

  function ouvrir(v) {
    choisir(v.idVoyage)
    navigate('/')
  }

  return (
    <div className="ecran">
      <Entete
        retour="/"
        titre="Mes voyages"
        action={
          <button type="button" className="rond plein" aria-label={ajout ? 'Fermer le formulaire' : 'Ajouter un voyage'} aria-expanded={ajout} onClick={() => setAjout(!ajout)}>
            <Icone nom="plus" />
          </button>
        }
      />
      {erreur && <p className="erreur" role="alert">{erreur}</p>}

      {ajout && (
        <section className="carte">
          <h2>Ajouter un voyage</h2>
          <div className="champ">
            <label htmlFor="voyage-pays">Pays</label>
            <select id="voyage-pays" value={pays.code} onChange={(e) => choisirPays(e.target.value)}>
              <option value="">Choisir un pays</option>
              {listePays.map((p) => (
                <option key={p.codePays} value={p.codePays}>
                  {p.nomPays}
                </option>
              ))}
            </select>
          </div>
          {pays.code && pays.destinations === null && <p className="statut">Chargement des aéroports…</p>}
          {pays.destinations && <AddTripForm key={pays.code} destinations={pays.destinations} />}
        </section>
      )}

      {voyages === null && <p className="statut">Chargement…</p>}
      {voyages?.length === 0 && <p className="statut">Pas encore de voyage : appuie sur + ou compare des vols depuis l’accueil.</p>}
      {(voyages ?? []).map((v) => (
        <article key={v.idVoyage} className={v.idVoyage === voyage?.idVoyage ? 'vol meilleur demi' : 'vol demi'}>
          <div className="vol-haut">
            <div>
              <h2 style={{ fontSize: 18 }}>{v.destination.ville}</h2>
              <div className="petit">
                {dateCourte(v.dateAller)} – {dateCourte(v.dateRetour)} · {v.nbVoyageurs} voyageur{v.nbVoyageurs > 1 ? 's' : ''} · départ {v.aeroportDepart}
              </div>
            </div>
            <b>{euros(v.budget)}</b>
          </div>
          <div className="ligne-champs">
            <button type="button" className="bouton petit-bouton" style={{ flex: 1 }} onClick={() => ouvrir(v)}>
              {v.idVoyage === voyage?.idVoyage ? 'Voyage affiché' : 'Afficher ce voyage'}
            </button>
            <Link to={`/pays/${v.destination.codePays}`} className="bouton pointille petit-bouton" style={{ flex: 1 }}>
              Fiche pays
            </Link>
          </div>
          <button type="button" className="lien-bouton danger" style={{ alignSelf: 'flex-start' }} onClick={() => supprimer(v)}>
            Supprimer ce voyage
          </button>
        </article>
      ))}
    </div>
  )
}
