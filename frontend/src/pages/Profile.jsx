import { useState } from 'react'
import { useAuth } from '../context/useAuth'

export default function Profile() {
  const { user, updateProfile } = useAuth()
  const [form, setForm] = useState({ prenom: user.prenom, nom: user.nom })
  const [message, setMessage] = useState({ texte: '', erreur: false })

  async function enregistrer(event) {
    event.preventDefault()
    try {
      await updateProfile(form)
      setMessage({ texte: 'Profil enregistré.', erreur: false })
    } catch (err) {
      setMessage({ texte: err.message, erreur: true })
    }
  }

  return (
    <div className="narrow">
      <h1>Mon profil</h1>
      <p className="muted">{user.email}</p>
      <form className="form" onSubmit={enregistrer}>
        <label className="field">
          Prénom
          <input required maxLength={30} value={form.prenom} onChange={(e) => setForm({ ...form, prenom: e.target.value })} />
        </label>
        <label className="field">
          Nom
          <input required maxLength={50} value={form.nom} onChange={(e) => setForm({ ...form, nom: e.target.value })} />
        </label>
        <button type="submit" className="btn">
          Enregistrer
        </button>
      </form>
      {message.texte && (
        <p className={message.erreur ? 'error' : 'status'} role="status">
          {message.texte}
        </p>
      )}
    </div>
  )
}
