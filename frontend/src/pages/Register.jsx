import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { countriesApi } from '../api'
import Icone from '../components/Icone'
import { useAuth } from '../context/useAuth'

export default function Register() {
  const { register } = useAuth()
  const navigate = useNavigate()
  const [form, setForm] = useState({
    nom: '',
    prenom: '',
    email: '',
    mdp: '',
    codePays: 'BE',
    accepteCGU: false,
  })
  const [pays, setPays] = useState([])
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  // liste des pays pour choisir la nationalité
  useEffect(() => {
    countriesApi
      .list()
      .then(setPays)
      .catch(() => setPays([]))
  }, [])

  function change(champ, valeur) {
    setForm((precedent) => ({ ...precedent, [champ]: valeur }))
  }

  async function handleSubmit(event) {
    event.preventDefault()
    setBusy(true)
    setError('')
    try {
      await register(form)
      navigate('/', { replace: true })
    } catch (err) {
      setError(err.message)
      setBusy(false)
    }
  }

  return (
    <div className="app">
      <form className="ecran sans-onglets formulaire" onSubmit={handleSubmit}>
        <header className="entete">
          <Link to="/connexion" className="rond" aria-label="Retour">
            <Icone nom="retour" />
          </Link>
        </header>
        <div>
          <h1 style={{ fontSize: 26 }}>Créer un compte</h1>
          <p className="statut">Quelques infos pour préparer tes voyages.</p>
        </div>
        <div className="ligne-champs">
          <div className="champ">
            <label htmlFor="prenom">Prénom</label>
            <input id="prenom" type="text" autoComplete="given-name" required maxLength={30} value={form.prenom} onChange={(e) => change('prenom', e.target.value)} />
          </div>
          <div className="champ">
            <label htmlFor="nom">Nom</label>
            <input id="nom" type="text" autoComplete="family-name" required maxLength={50} value={form.nom} onChange={(e) => change('nom', e.target.value)} />
          </div>
        </div>
        <div className="champ">
          <label htmlFor="email">Adresse e-mail</label>
          <input id="email" type="email" autoComplete="email" required maxLength={50} aria-describedby="email-aide" value={form.email} onChange={(e) => change('email', e.target.value)} />
          <span id="email-aide" className="aide">Elle sert d’identifiant : elle ne pourra pas être modifiée.</span>
        </div>
        <div className="champ">
          <label htmlFor="mdp">Mot de passe</label>
          <input id="mdp" type="password" autoComplete="new-password" required minLength={8} aria-describedby="mdp-aide" value={form.mdp} onChange={(e) => change('mdp', e.target.value)} />
          <span id="mdp-aide" className="aide">8 caractères minimum, pas uniquement des chiffres.</span>
        </div>
        <div className="champ">
          <label htmlFor="nationalite">Nationalité</label>
          <select id="nationalite" required aria-describedby="nationalite-aide" value={form.codePays} onChange={(e) => change('codePays', e.target.value)}>
            {pays.length === 0 && <option value="BE">Belgique</option>}
            {pays.map((p) => (
              <option key={p.codePays} value={p.codePays}>
                {p.nomPays}
              </option>
            ))}
          </select>
          <span id="nationalite-aide" className="aide">Elle sert à savoir si tu as besoin d’un visa.</span>
        </div>
        <label className="case">
          <input type="checkbox" required checked={form.accepteCGU} onChange={(e) => change('accepteCGU', e.target.checked)} />
          J’accepte les conditions générales d’utilisation et la <a href="/confidentialite" target="_blank">politique de confidentialité</a>
        </label>
        {error && <p className="erreur" role="alert">{error}</p>}
        <button type="submit" className="bouton" disabled={busy}>
          Créer mon compte
        </button>
        <p className="bas-connexion" style={{ padding: 0 }}>
          Déjà un compte ? <Link to="/connexion">Se connecter</Link>
        </p>
      </form>
    </div>
  )
}
