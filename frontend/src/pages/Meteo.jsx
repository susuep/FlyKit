import ChoixVoyage, { AucunVoyage } from '../components/ChoixVoyage'
import Entete from '../components/Entete'
import MeteoVille from '../components/Meteo'
import { useTrip } from '../context/useTrip'

/** Ecran "Meteo" de la ville du voyage en cours. */
export default function Meteo() {
  const { voyages, voyage } = useTrip()
  return (
    <div className="ecran">
      <Entete retour="/infos" titre="Météo" sousTitre={voyage?.destination.ville} />
      <ChoixVoyage />
      {!voyage && (voyages === null ? <p className="statut">Chargement…</p> : <AucunVoyage />)}
      {voyage && <MeteoVille idDestination={voyage.destination.idDestination} />}
    </div>
  )
}
