import { Outlet, Route, Routes } from 'react-router-dom'
import Layout from './components/Layout'
import TripProvider from './context/TripProvider'
import Admin from './pages/Admin'
import Budget from './pages/Budget'
import Confidentialite from './pages/Confidentialite'
import CountryDetail from './pages/CountryDetail'
import Home from './pages/Home'
import Infos from './pages/Infos'
import InfosPratiques from './pages/InfosPratiques'
import Login from './pages/Login'
import Meteo from './pages/Meteo'
import MyTrips from './pages/MyTrips'
import NotFound from './pages/NotFound'
import Planning from './pages/Planning'
import Portefeuille from './pages/Portefeuille'
import Profile from './pages/Profile'
import Register from './pages/Register'
import Urgences from './pages/Urgences'
import Vols from './pages/Vols'
import ProtectedRoute from './routes/ProtectedRoute'

/** Tout ce qui demande d'etre connecte partage le "voyage en cours" (TripProvider). */
function EspaceConnecte() {
  return (
    <ProtectedRoute>
      <TripProvider>
        <Outlet />
      </TripProvider>
    </ProtectedRoute>
  )
}

export default function App() {
  return (
    <Routes>
      <Route path="confidentialite" element={<Confidentialite />} />
      <Route path="connexion" element={<Login />} />
      <Route path="inscription" element={<Register />} />
      <Route element={<EspaceConnecte />}>
        <Route element={<Layout />}>
          <Route index element={<Home />} />
          <Route path="vols" element={<Vols />} />
          <Route path="infos" element={<Infos />} />
          <Route path="infos/pratiques" element={<InfosPratiques />} />
          <Route path="infos/urgences" element={<Urgences />} />
          <Route path="meteo" element={<Meteo />} />
          <Route path="budget" element={<Budget />} />
          <Route path="planning" element={<Planning />} />
          <Route path="portefeuille" element={<Portefeuille />} />
          <Route path="voyages" element={<MyTrips />} />
          <Route path="pays/:code" element={<CountryDetail />} />
          <Route path="admin" element={<Admin />} />
          <Route path="profil" element={<Profile />} />
          <Route path="*" element={<NotFound />} />
        </Route>
      </Route>
    </Routes>
  )
}
