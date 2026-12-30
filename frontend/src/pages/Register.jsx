import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { countriesApi } from '../api'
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
    <section className="narrow">
      <h1>Créer un compte</h1>
      <form className="form" onSubmit={handleSubmit}>
        <div className="field">
          <label htmlFor="prenom">Prénom</label>
          <input
            id="prenom"
            type="text"
            autoComplete="given-name"
            required
            maxLength={30}
            value={form.prenom}
            onChange={(event) => change('prenom', event.target.value)}
          />
        </div>
        <div className="field">
          <label htmlFor="nom">Nom</label>
          <input
            id="nom"
            type="text"
            autoComplete="family-name"
            required
            maxLength={50}
            value={form.nom}
            onChange={(event) => change('nom', event.target.value)}
          />
        </div>
        <div className="field">
          <label htmlFor="email">Adresse e-mail</label>
          <input
            id="email"
            type="email"
            autoComplete="email"
            required
            maxLength={50}
            aria-describedby="email-hint"
            value={form.email}
            onChange={(event) => change('email', event.target.value)}
          />
          <p id="email-hint" className="hint">
            Elle sert d’identifiant : elle ne pourra pas être modifiée.
          </p>
        </div>
        <div className="field">
          <label htmlFor="password">Mot de passe</label>
          <input
            id="password"
            type="password"
            autoComplete="new-password"
            required
            minLength={8}
            aria-describedby="password-hint"
            value={form.mdp}
            onChange={(event) => change('mdp', event.target.value)}
          />
          <p id="password-hint" className="hint">
            8 caractères minimum, pas uniquement des chiffres.
          </p>
        </div>
        <div className="field">
          <label htmlFor="nationalite">Nationalité</label>
          <select
            id="nationalite"
            required
            aria-describedby="nationalite-hint"
            value={form.codePays}
            onChange={(event) => change('codePays', event.target.value)}
          >
            {pays.length === 0 && <option value="BE">Belgique</option>}
            {pays.map((p) => (
              <option key={p.codePays} value={p.codePays}>
                {p.nomPays}
              </option>
            ))}
          </select>
          <p id="nationalite-hint" className="hint">
            Elle sert à vous indiquer si vous avez besoin d’un visa.
          </p>
        </div>
        <label className="checkbox-line">
          <input
            type="checkbox"
            required
            checked={form.accepteCGU}
            onChange={(event) => change('accepteCGU', event.target.checked)}
          />{' '}
          J’accepte les conditions générales d’utilisation
        </label>
        {error && (
          <p className="error" role="alert">
            {error}
          </p>
        )}
        <button type="submit" className="btn" disabled={busy}>
          Créer mon compte
        </button>
      </form>
      <p className="muted">
        Déjà inscrit ? <Link to="/connexion">Se connecter</Link>
      </p>
    </section>
  )
}
