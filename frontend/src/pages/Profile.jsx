import { supprimerMonCompte } from '../api'
import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import Entete from '../components/Entete'
import { useAuth } from '../context/useAuth'

/** Ecran "Mon profil" : changer mon nom et me deconnecter. */
export default function Profile() {
  const { user, updateProfile, logout } = useAuth()
  const navigate = useNavigate()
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

  async function deconnecter() {
    await logout()
    navigate('/connexion', { replace: true })
  }

  return (
    <div className="ecran">
      <Entete retour="/" titre="Mon profil" sousTitre={user.email} />
      <form className="carte formulaire" onSubmit={enregistrer}>
        <div className="champ">
          <label htmlFor="profil-prenom">Prénom</label>
          <input id="profil-prenom" type="text" required maxLength={30} value={form.prenom} onChange={(e) => setForm({ ...form, prenom: e.target.value })} />
        </div>
        <div className="champ">
          <label htmlFor="profil-nom">Nom</label>
          <input id="profil-nom" type="text" required maxLength={50} value={form.nom} onChange={(e) => setForm({ ...form, nom: e.target.value })} />
        </div>
        <button type="submit" className="bouton">
          Enregistrer
        </button>
        {message.texte && (
          <p className={message.erreur ? 'erreur' : 'statut'} role="status">
            {message.texte}
          </p>
        )}
      </form>
      <button
        type="button"
        className="bouton pointille"
        onClick={async () => {
          if (!window.confirm('Supprimer définitivement ton compte, tes voyages et tes documents ?')) return
          try {
            await supprimerMonCompte()
            deconnecter()
          } catch (err) {
            setMessage({ texte: err.message, erreur: true })
          }
        }}
      >
        Supprimer mon compte
      </button>
      <a href="/confidentialite">Politique de confidentialité</a>
      <button type="button" className="bouton pointille" onClick={deconnecter}>
        Se déconnecter
      </button>
    </div>
  )
}
