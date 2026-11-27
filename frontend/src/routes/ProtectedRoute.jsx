import { Navigate, useLocation } from 'react-router-dom'
import { useAuth } from '../context/useAuth'

/** Réserve une page aux utilisateurs connectés, et éventuellement à un rôle (ex. « admin »). */
export default function ProtectedRoute({ role, children }) {
  const { user, ready } = useAuth()
  const location = useLocation()

  if (!ready) return <p className="status">Chargement…</p>
  if (!user) return <Navigate to="/connexion" replace state={{ from: location.pathname }} />
  if (role && user.role !== role) return <Navigate to="/" replace />
  return children
}
