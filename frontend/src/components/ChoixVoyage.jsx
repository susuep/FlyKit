import { Link } from 'react-router-dom'
import { useTrip } from '../context/useTrip'

/** Les puces pour passer d'un voyage a l'autre (seulement si j'ai plusieurs voyages). */
export default function ChoixVoyage() {
  const { voyages, voyage, choisir } = useTrip()
  if (!voyages || voyages.length < 2) return null
  return (
    <div className="puces" role="group" aria-label="Choisir le voyage">
      {voyages.map((v) => (
        <button
          key={v.idVoyage}
          type="button"
          className={v.idVoyage === voyage?.idVoyage ? 'puce active' : 'puce'}
          aria-pressed={v.idVoyage === voyage?.idVoyage}
          onClick={() => choisir(v.idVoyage)}
        >
          {v.destination.ville}
        </button>
      ))}
    </div>
  )
}

/** Ce que j'affiche sur un ecran de voyage quand il n'y a encore aucun voyage. */
export function AucunVoyage() {
  return (
    <section className="carte">
      <h2>Pas encore de voyage</h2>
      <p className="statut">Choisis une destination sur l’accueil pour comparer les vols et préparer ton voyage.</p>
      <Link to="/" className="bouton petit-bouton">
        Préparer un voyage
      </Link>
    </section>
  )
}
