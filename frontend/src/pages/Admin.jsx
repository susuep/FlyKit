import ChoixPays from '../components/ChoixPays'
import { useEffect, useState } from 'react'
import { Navigate } from 'react-router-dom'
import { adminApi } from '../api'
import Entete from '../components/Entete'
import { useAuth } from '../context/useAuth'

const CHAMPS = [
  ['numero', 'Numéro', 20],
  ['libelle', 'Libellé', 20],
  ['categorie', 'Catégorie', 20],
  ['description', 'Description', 100],
]
const VIDE = { numero: '', libelle: '', categorie: '', description: '' }

function Fiche({ initial, bouton, onEnregistrer, onSupprimer }) {
  const [form, setForm] = useState(initial)
  return (
    <form
      className="carte formulaire"
      onSubmit={async (event) => {
        event.preventDefault()
        if ((await onEnregistrer(form)) && !initial.idNumero) setForm(VIDE)
      }}
    >
      {CHAMPS.map(([nom, titre, max]) => (
        <label key={nom} className="champ">
          {titre}
          <input type="text" required maxLength={max} value={form[nom]} onChange={(e) => setForm({ ...form, [nom]: e.target.value })} />
        </label>
      ))}
      <button type="submit" className="bouton">
        {bouton}
      </button>
      {onSupprimer && (
        <button type="button" className="bouton pointille" onClick={onSupprimer}>
          Supprimer
        </button>
      )}
    </form>
  )
}

const INFOS = [
  ['monnaie', 'Monnaie', 15, true],
  ['prise', 'Prises', 10, true],
  ['conduite', 'Conduite', 6, true],
  ['langue1', 'Langue 1', 30, true],
  ['langue2', 'Langue 2', 30],
  ['langue3', 'Langue 3', 30],
]

function InfosPays({ code }) {
  const [form, setForm] = useState(null)
  const [message, setMessage] = useState('')

  useEffect(() => {
    adminApi.infos(code).then(setForm).catch((err) => setMessage(err.message))
  }, [code])

  async function enregistrer(event) {
    event.preventDefault()
    try {
      setForm(await adminApi.modifierInfos(code, form))
      setMessage('Infos enregistrées.')
    } catch (err) {
      setMessage(err.message)
    }
  }

  return (
    <>
      <h2>Infos pratiques</h2>
      {form && (
        <form className="carte formulaire" onSubmit={enregistrer}>
          {INFOS.map(([nom, titre, max, requis]) => (
            <label key={nom} className="champ">
              {titre}
              <input type="text" required={requis} maxLength={max} value={form[nom] ?? ''} onChange={(e) => setForm({ ...form, [nom]: e.target.value })} />
            </label>
          ))}
          <button type="submit" className="bouton">
            Enregistrer les infos
          </button>
        </form>
      )}
      {message && (
        <p className="statut" role="status">
          {message}
        </p>
      )}
    </>
  )
}

function Utilisateurs({ onSupprime }) {
  const [liste, setListe] = useState([])
  const [message, setMessage] = useState('')

  useEffect(() => {
    adminApi.utilisateurs().then(setListe).catch((err) => setMessage(err.message))
  }, [])

  async function supprimer(u) {
    if (!window.confirm(`Supprimer définitivement ${u.email}, ses voyages et ses documents ?`)) return
    try {
      await adminApi.supprimerUtilisateur(u.email)
      setListe((l) => l.filter((x) => x.email !== u.email))
      setMessage('Compte supprimé.')
      onSupprime()
    } catch (err) {
      setMessage(err.message)
    }
  }

  return (
    <>
      <h3>Utilisateurs</h3>
      {liste.map((u) => (
        <div key={u.email} className="ligne">
          <span>
            {u.prenom} {u.nom} · {u.email} · {u.nbVoyages} voyage(s)
          </span>
          {u.estAdmin ? (
            <b>Admin</b>
          ) : (
            <button type="button" className="bouton pointille" onClick={() => supprimer(u)}>
              Supprimer
            </button>
          )}
        </div>
      ))}
      {message && <p className="statut" role="status">{message}</p>}
    </>
  )
}

function Statistiques() {
  const [stats, setStats] = useState(null)
  const [version, setVersion] = useState(0)

  useEffect(() => {
    adminApi.stats().then(setStats).catch(() => {})
  }, [version])

  if (!stats) return null
  return (
    <div className="carte">
      <h2>Statistiques</h2>
      <p>
        Comptes : {stats.utilisateurs} · Voyages : {stats.voyages} · Documents : {stats.documents}
      </p>
      {stats.destinations.length > 0 && (
        <p>Destinations les plus prévues : {stats.destinations.map((d) => `${d.ville} (${d.total})`).join(', ')}</p>
      )}
      <Utilisateurs onSupprime={() => setVersion((v) => v + 1)} />
    </div>
  )
}

export default function Admin() {
  const { user } = useAuth()
  const [pays, setPays] = useState([])
  const [code, setCode] = useState('')
  const [numeros, setNumeros] = useState([])
  const [message, setMessage] = useState('')

  useEffect(() => {
    adminApi.pays().then(setPays).catch((err) => setMessage(err.message))
  }, [])

  useEffect(() => {
    let annule = false
    if (code) {
      adminApi
        .numeros(code)
        .then((liste) => !annule && setNumeros(liste))
        .catch((err) => !annule && setMessage(err.message))
    }
    return () => {
      annule = true
    }
  }, [code])

  if (!user.estAdmin) return <Navigate to="/" replace />

  // exécute une action puis relit la liste depuis le serveur
  async function agir(action, succes) {
    try {
      await action()
      setNumeros(await adminApi.numeros(code))
      setMessage(succes)
      return true
    } catch (err) {
      setMessage(err.message)
      return false
    }
  }

  return (
    <div className="ecran">
      <Entete retour="/" titre="Administration" sousTitre="Tenir les informations à jour et suivre l’activité" />
      <Statistiques />
      <div className="champ">
        <label htmlFor="admin-pays">Pays</label>
        <ChoixPays
          id="admin-pays"
          pays={pays}
          value={code}
          onChange={(choix) => {
            if (choix === code) return
            setCode(choix)
            setNumeros([])
            setMessage('')
          }}
        />
      </div>
      {message && (
        <p className="statut" role="status">
          {message}
        </p>
      )}
      {code && (
        <>
          <InfosPays key={code} code={code} />
          <h2>Numéros d’urgence</h2>
          {numeros.map((n) => (
            <Fiche
              key={n.idNumero}
              initial={n}
              bouton="Enregistrer"
              onEnregistrer={(form) => agir(() => adminApi.modifier(n.idNumero, form), 'Numéro enregistré.')}
              onSupprimer={() =>
                window.confirm(`Supprimer le ${n.numero} ?`) && agir(() => adminApi.supprimer(n.idNumero), 'Numéro supprimé.')
              }
            />
          ))}
          <h2>Ajouter un numéro</h2>
          <Fiche key={`ajout-${code}`} initial={VIDE} bouton="Ajouter" onEnregistrer={(form) => agir(() => adminApi.ajouter(code, form), 'Numéro ajouté.')} />
        </>
      )}
    </div>
  )
}
