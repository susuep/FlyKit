import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { countriesApi } from '../api'
import AddTripForm from '../components/AddTripForm'
import Entete from '../components/Entete'
import { BonASavoir, CarteVaccins, FaitsPays, LigneVisa, ListeUrgences } from '../components/FichePays'
import MeteoVille from '../components/Meteo'
import { useAuth } from '../context/useAuth'

/** La fiche complete d'un pays (n'importe lequel, meme sans voyage prevu). */
export default function CountryDetail() {
  const { code } = useParams()
  const { user } = useAuth()
  const [etat, setEtat] = useState({ code: null, pays: null, destinations: [], erreur: '' })
  const [idVille, setIdVille] = useState(null)

  useEffect(() => {
    let annule = false
    Promise.all([countriesApi.get(code), countriesApi.destinations(code)])
      .then(([pays, destinations]) => {
        if (annule) return
        setEtat({ code, pays, destinations, erreur: '' })
        setIdVille(destinations[0]?.idDestination ?? null)
      })
      .catch((err) => !annule && setEtat({ code, pays: null, destinations: [], erreur: err.status === 404 ? 'Ce pays n’existe pas dans FlyKit.' : err.message }))
    return () => {
      annule = true
    }
  }, [code])

  if (etat.code !== code) return <div className="ecran"><p className="statut">Chargement de la fiche…</p></div>
  if (etat.erreur) {
    return (
      <div className="ecran">
        <Entete retour="/voyages" titre="Fiche pays" />
        <p className="erreur" role="alert">{etat.erreur}</p>
        <Link to="/">Retour à l’accueil</Link>
      </div>
    )
  }

  const { pays, destinations } = etat
  return (
    <div className="ecran">
      <Entete retour="/voyages" titre={pays.nomPays} sousTitre="Fiche pays" />
      <section className="carte demi">
        <h2>Visa</h2>
        <LigneVisa passeport={user.codePays} pays={pays} />
      </section>
      <CarteVaccins pays={pays} className="demi" />
      <h2 style={{ fontSize: 18 }}>Infos pratiques</h2>
      <FaitsPays pays={pays} className="demi" />
      <BonASavoir pays={pays} className="demi" />
      <h2 style={{ fontSize: 18 }}>Numéros utiles</h2>
      <ListeUrgences pays={pays} />

      <h2 style={{ fontSize: 18 }}>Météo</h2>
      {destinations.length > 1 && (
        <div className="champ">
          <label htmlFor="meteo-ville">Ville</label>
          <select id="meteo-ville" value={idVille ?? ''} onChange={(e) => setIdVille(Number(e.target.value))}>
            {destinations.map((d) => (
              <option key={d.idDestination} value={d.idDestination}>
                {d.ville} ({d.codeAeroport})
              </option>
            ))}
          </select>
        </div>
      )}
      {idVille ? <MeteoVille idDestination={idVille} /> : <p className="statut">Aucun aéroport enregistré pour ce pays.</p>}

      <section className="carte demi">
        <h2>Tu pars ?</h2>
        <AddTripForm destinations={destinations} />
      </section>
    </div>
  )
}
