import Source from '../components/Source'
import ChoixVoyage, { AucunVoyage } from '../components/ChoixVoyage'
import Entete from '../components/Entete'
import { ListeUrgences } from '../components/FichePays'
import { useTrip } from '../context/useTrip'

/** Ecran "Numeros utiles" : un appui sur une ligne lance l'appel. */
export default function Urgences() {
  const { voyages, voyage, pays } = useTrip()
  return (
    <div className="ecran">
      <Entete retour="/infos/pratiques" titre="Numéros utiles" sousTitre={pays ? `Urgences sur place · ${pays.nomPays}` : ''} />
      <Source code={pays?.codePays} quoi="numeros" />
      <ChoixVoyage />
      {!voyage && (voyages === null ? <p className="statut">Chargement…</p> : <AucunVoyage />)}
      {voyage && !pays && <p className="statut">Chargement…</p>}
      {pays && (
        <>
          <ListeUrgences pays={pays} />
          <p className="petit">Appuie sur un numéro pour appeler directement depuis ton téléphone.</p>
        </>
      )}
    </div>
  )
}
