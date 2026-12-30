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
      <header className="site-header">
        <div className="container header-inner">
          <NavLink to="/" className="brand">
            FlyKit
          </NavLink>
          <nav aria-label="Navigation principale" className="nav">
            {user ? (
              <>
                <NavLink to="/voyages">Mes voyages</NavLink>
                <NavLink to="/documents">Documents</NavLink>
                <NavLink to="/profil">{user.prenom}</NavLink>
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
