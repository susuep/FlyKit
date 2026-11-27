import { Link } from 'react-router-dom'

export default function NotFound() {
  return (
    <section className="narrow">
      <h1>Page introuvable</h1>
      <p>Cette adresse ne mène nulle part.</p>
      <Link to="/">Retour à l’accueil</Link>
    </section>
  )
}
