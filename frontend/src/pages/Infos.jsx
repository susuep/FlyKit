import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { documentsApi, rappelsApi } from '../api'
import ChoixVoyage, { AucunVoyage } from '../components/ChoixVoyage'
import Entete from '../components/Entete'
import { CarteVaccins, LigneVisa, Rangee } from '../components/FichePays'
import Icone from '../components/Icone'
import { useAuth } from '../context/useAuth'
import { useTrip } from '../context/useTrip'
import { dateLocale } from '../utils/format'

/** Ecran "Documents et vaccins" du voyage en cours. */
export default function Infos() {
  const { user } = useAuth()
  const { voyages, voyage, pays } = useTrip()
  const [documents, setDocuments] = useState(null)
  const [message, setMessage] = useState('')

  useEffect(() => {
    documentsApi
      .list()
      .then(setDocuments)
      .catch(() => setDocuments([]))
  }, [])

  // j'ajoute un rappel "vaccins" 6 semaines avant le depart (ou aujourd'hui si c'est trop tard)
  async function rappelVaccins() {
    const date = dateLocale(voyage.dateAller)
    date.setDate(date.getDate() - 42)
    const aujourdhui = new Date()
    const jour = (date < aujourdhui ? aujourdhui : date).toLocaleDateString('sv')
    try {
      await rappelsApi.create(voyage.idVoyage, { nomRappel: 'Faire mes vaccins', dateRappel: jour })
      setMessage('Rappel ajouté à ton planning.')
    } catch (err) {
      setMessage(err.message)
    }
  }

  if (!voyage) {
    return (
      <div className="ecran">
        <Entete titre="Avant de partir" />
        {voyages === null ? <p className="statut">Chargement…</p> : <AucunVoyage />}
      </div>
    )
  }

  const aType = (type) => documents?.some((d) => d.typeDoc === type)

  return (
    <div className="ecran">
      <Entete grand titre={pays?.nomPays ?? voyage.destination.ville} sousTitre="Avant de partir" />
      <ChoixVoyage />
      {!pays && <p className="statut">Chargement des infos du pays…</p>}
      {pays && (
        <>
          <section className="carte demi">
            <h2>
              <Icone nom="document" taille={20} couleur="var(--bleu)" />
              Documents
            </h2>
            <LigneVisa passeport={user.codePays} pays={pays} />
            {documents && (
              <>
                <Rangee ok={aType('identité')}>
                  {aType('identité') ? 'Passeport ou carte d’identité dans ton portefeuille' : 'Ajoute ton passeport ou ta carte d’identité'}
                </Rangee>
                <Rangee ok={aType('assurance')}>
                  {aType('assurance') ? 'Assurance voyage enregistrée' : 'Pense à une assurance voyage'}
                </Rangee>
                <Rangee ok={aType('billet')}>{aType('billet') ? 'Billet d’avion enregistré' : 'Billet d’avion pas encore ajouté'}</Rangee>
              </>
            )}
            <Link to="/portefeuille" className="bouton petit-bouton">
              Ouvrir mon portefeuille
            </Link>
          </section>

          <CarteVaccins pays={pays} className="demi">
            <button type="button" className="bouton pointille petit-bouton" onClick={rappelVaccins}>
              Ajouter un rappel au calendrier
            </button>
            {message && <p className="petit" role="status">{message}</p>}
          </CarteVaccins>

          <nav className="tuiles deux" aria-label="Plus d’infos">
            <Link to="/meteo" className="tuile">
              <Icone nom="soleil" couleur="var(--bleu)" />
              Météo
            </Link>
            <Link to="/infos/pratiques" className="tuile">
              <Icone nom="globe" couleur="var(--bleu)" />
              Infos pratiques
            </Link>
          </nav>
        </>
      )}
    </div>
  )
}
