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
          Documents à prévoir, vaccins, numéros d’urgence et sites officiels : une fiche par
          pays, avec la source de chaque information.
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
