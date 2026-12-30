import { Link } from 'react-router-dom'
import CountrySearch from '../components/CountrySearch'
import { useAuth } from '../context/useAuth'

export default function Home() {
  const { user, ready } = useAuth()

  return (
    <>
      <section className="hero">
        <h1>Tout savoir avant de partir</h1>
        <p className="lead">
          Visa, vaccins, numéros d’urgence, prises électriques et météo : une fiche par pays,
          puis vos voyages avec leur checklist et les prix des vols.
        </p>
        {ready && !user && (
          <div className="actions">
            <Link className="btn" to="/inscription">
              Créer un compte
            </Link>
            <Link className="btn btn-ghost" to="/connexion">
              Se connecter
            </Link>
          </div>
        )}
      </section>
      {user && <CountrySearch />}
    </>
  )
}
