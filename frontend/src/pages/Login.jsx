import { useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { USE_MOCK } from '../api/client'
import Icone from '../components/Icone'
import { useAuth } from '../context/useAuth'

/** Ecran de connexion, avec le grand haut sombre de ma maquette. */
export default function Login() {
  const { login } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [form, setForm] = useState({ email: '', mdp: '' })
  const [erreur, setErreur] = useState('')
  const [envoi, setEnvoi] = useState(false)

  async function connecter(event) {
    event.preventDefault()
    setEnvoi(true)
    setErreur('')
    try {
      await login(form)
      navigate(location.state?.from ?? '/', { replace: true })
    } catch (err) {
      setErreur(err.message)
      setEnvoi(false)
    }
  }

  return (
    <div className="app accueil-connexion">
      <div className="haut-connexion">
        <span className="logo-avion" aria-hidden="true">
          <Icone nom="avion" taille={30} />
        </span>
        <h1>FlyKit</h1>
        <p>Ton voyage, de la recherche du billet jusqu’au retour.</p>
      </div>
      <form className="ecran sans-onglets formulaire" onSubmit={connecter}>
        <h2 style={{ fontSize: 22 }}>Connexion</h2>
        {USE_MOCK && <p className="bandeau orange">Démo : demo@flykit.test / demo1234</p>}
        <div className="champ">
          <label htmlFor="email">Adresse e-mail</label>
          <input id="email" type="email" autoComplete="email" required value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
        </div>
        <div className="champ">
          <label htmlFor="mdp">Mot de passe</label>
          <input id="mdp" type="password" autoComplete="current-password" required value={form.mdp} onChange={(e) => setForm({ ...form, mdp: e.target.value })} />
        </div>
        {erreur && <p className="erreur" role="alert">{erreur}</p>}
        <button type="submit" className="bouton" disabled={envoi}>
          Se connecter
        </button>
      </form>
      <p className="bas-connexion">
        Pas encore de compte ? <Link to="/inscription">S’inscrire</Link>
      </p>
    </div>
  )
}
