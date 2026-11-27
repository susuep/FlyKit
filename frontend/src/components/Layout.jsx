import { NavLink, Outlet, useNavigate } from 'react-router-dom'
import { USE_MOCK } from '../api/client'
import { useAuth } from '../context/useAuth'

export default function Layout() {
  const { user, isAdmin, logout } = useAuth()
  const navigate = useNavigate()

  async function handleLogout() {
    await logout()
    navigate('/')
  }

  return (
    <>
      <div className="airmail" aria-hidden="true" />
      {USE_MOCK && (
        <p className="demo-banner">
          Mode démonstration : données fictives, aucun back-end utilisé. Comptes de test :
          demo / demo1234 (client) et admin / admin1234 (administrateur).
        </p>
      )}
      <header className="site-header">
        <div className="container header-inner">
          <NavLink to="/" className="brand">
            FlyKit
          </NavLink>
          <nav aria-label="Navigation principale" className="nav">
            {user ? (
              <>
                <NavLink to="/voyages">Mes voyages</NavLink>
                {isAdmin && <NavLink to="/administration">Administration</NavLink>}
                <span className="nav-user">{user.username}</span>
                <button type="button" className="link-button" onClick={handleLogout}>
                  Se déconnecter
                </button>
              </>
            ) : (
              <>
                <NavLink to="/connexion">Se connecter</NavLink>
                <NavLink to="/inscription">Créer un compte</NavLink>
              </>
            )}
          </nav>
        </div>
      </header>
      <main className="container">
        <Outlet />
      </main>
      <footer className="site-footer">
        <div className="container">
          Les informations viennent de sources officielles et peuvent changer : vérifiez-les
          avant de partir.
        </div>
      </footer>
    </>
  )
}
