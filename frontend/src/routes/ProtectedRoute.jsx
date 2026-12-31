import { Navigate, useLocation } from 'react-router-dom'
import { useAuth } from '../context/useAuth'

/** Réserve une page aux utilisateurs connectés. */
export default function ProtectedRoute({ children }) {
  const { user, ready } = useAuth()
  const location = useLocation()

  if (!ready) return <p className="statut" style={{ padding: 20 }}>Chargement…</p>
  if (!user) return <Navigate to="/connexion" replace state={{ from: location.pathname }} />
  return children
}
