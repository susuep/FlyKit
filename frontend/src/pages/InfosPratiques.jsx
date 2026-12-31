import ChoixVoyage, { AucunVoyage } from '../components/ChoixVoyage'
import Entete from '../components/Entete'
import { BonASavoir, FaitsPays } from '../components/FichePays'
import { useTrip } from '../context/useTrip'

/** Ecran "Infos pratiques" du pays du voyage en cours. */
export default function InfosPratiques() {
  const { voyages, voyage, pays } = useTrip()
  return (
    <div className="ecran">
      <Entete retour="/infos" titre="Infos pratiques" sousTitre={pays?.nomPays} />
      <ChoixVoyage />
      {!voyage && (voyages === null ? <p className="statut">Chargement…</p> : <AucunVoyage />)}
      {voyage && !pays && <p className="statut">Chargement…</p>}
      {pays && (
        <>
          <FaitsPays pays={pays} lienUrgences="/infos/urgences" className="demi" />
          <BonASavoir pays={pays} className="demi" />
        </>
      )}
    </div>
  )
}
