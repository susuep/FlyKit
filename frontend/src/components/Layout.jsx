import { NavLink, Outlet, useNavigate } from 'react-router-dom'
import { USE_MOCK } from '../api/client'
import { useAuth } from '../context/useAuth'

export default function Layout() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()

  async function handleLogout() {
    await logout()
    navigate('/')
  }

  return (
    <>
      {USE_MOCK && (
        <p className="demo-banner">
          Mode démonstration : données fictives, aucun back-end utilisé. Compte de test :
          demo@flykit.test / demo1234.
        </p>
      )}
      {user && (
        <aside className="sidebar">
          <NavLink to="/" className="brand">
            FlyKit
          </NavLink>
          <nav aria-label="Navigation principale">
            <NavLink to="/" end>Accueil</NavLink>
            <NavLink to="/voyages">Voyages et budget</NavLink>
            <NavLink to="/documents">Documents</NavLink>
            <NavLink to="/profil">Mon profil</NavLink>
          </nav>
          <button type="button" className="link-button" onClick={handleLogout}>
            Se déconnecter
          </button>
        </aside>
      )}
      <main className={user ? 'container with-sidebar' : 'container'}>
        <Outlet />
      </main>
      <footer className={user ? 'site-footer with-sidebar' : 'site-footer'}>
        <div className="container">
          Les informations viennent de sources officielles et peuvent changer : vérifiez-les
          avant de partir.
        </div>
      </footer>
    </>
  )
}
