import { Link, NavLink, Outlet, useLocation } from 'react-router-dom'
import { useAuth } from '../context/useAuth'
import { USE_MOCK } from '../api/client'
import Icone from './Icone'

// les 5 onglets de ma maquette, en bas de l'ecran
const ONGLETS = [
  { lien: '/', nom: 'Accueil', icone: 'accueil' },
  { lien: '/vols', nom: 'Vols', icone: 'avion' },
  // l'onglet Infos reste allume sur ses sous-ecrans (meteo, infos pratiques, urgences...)
  { lien: '/infos', nom: 'Infos', icone: 'document', aussi: ['/meteo', '/portefeuille', '/pays/'] },
  { lien: '/budget', nom: 'Budget', icone: 'euro' },
  { lien: '/planning', nom: 'Planning', icone: 'calendrier' },
]

/** La coquille de l'appli quand on est connecte : l'ecran + la barre d'onglets. */
export default function Layout() {
  const { pathname } = useLocation()
  const { user } = useAuth()
  const allume = (onglet, isActive) => isActive || (onglet.aussi ?? []).some((debut) => pathname.startsWith(debut))
  return (
    <div className="app">
      {USE_MOCK && (
        <p className="bandeau-demo">Mode démonstration : données fictives (demo@flykit.test / demo1234).</p>
      )}
      <main>
        <Outlet />
      </main>
      <nav aria-label="Navigation principale" className="onglets">
        {/* sur ordinateur, la barre passe en haut avec le logo a gauche et mon profil a droite */}
        <Link to="/" className="logo-site seulement-ordi">
          <span className="logo-avion petit-logo" aria-hidden="true">
            <Icone nom="avion" taille={18} />
          </span>
          FlyKit
        </Link>
        {[...ONGLETS, ...(user?.estAdmin ? [{ lien: '/admin', nom: 'Admin', icone: 'document' }] : [])].map((onglet) => (
          <NavLink
            key={onglet.lien}
            to={onglet.lien}
            end={onglet.lien === '/'}
            className={({ isActive }) => (allume(onglet, isActive) ? 'onglet active' : 'onglet')}
          >
            <Icone nom={onglet.icone} taille={24} />
            <span>{onglet.nom}</span>
          </NavLink>
        ))}
        <Link to="/profil" className="rond plein seulement-ordi" aria-label="Mon profil">
          {user?.prenom.charAt(0).toUpperCase()}
        </Link>
      </nav>
    </div>
  )
}
