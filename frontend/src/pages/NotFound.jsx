import { Link } from 'react-router-dom'

export default function NotFound() {
  return (
    <div className="ecran">
      <h1>Page introuvable</h1>
      <p className="statut">Cette adresse ne mène nulle part.</p>
      <Link to="/" className="bouton">
        Retour à l’accueil
      </Link>
    </div>
  )
}
