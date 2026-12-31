import { Link } from 'react-router-dom'
import Icone from './Icone'

/** L'en-tete d'un ecran : bouton retour (facultatif), titre, sous-titre et bouton d'action. */
export default function Entete({ titre, sousTitre, retour, action, grand = false }) {
  return (
    <header className="entete">
      {retour && (
        <Link to={retour} className="rond" aria-label="Retour">
          <Icone nom="retour" />
        </Link>
      )}
      <div className="titres">
        {grand && sousTitre && <div className="petit">{sousTitre}</div>}
        <h1 className={grand ? 'grand' : ''}>{titre}</h1>
        {!grand && sousTitre && <div className="petit">{sousTitre}</div>}
      </div>
      {action}
    </header>
  )
}
