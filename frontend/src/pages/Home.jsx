import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { countriesApi, rappelsApi } from '../api'
import Icone from '../components/Icone'
import { useAuth } from '../context/useAuth'
import { useTrip } from '../context/useTrip'
import { jourSeulement, joursAvant } from '../utils/format'

// les 6 tuiles de l'accueil, comme dans ma maquette
const TUILES = [
  { lien: '/infos', nom: 'Documents & vaccins', icone: 'document' },
  { lien: '/portefeuille', nom: 'Mon portefeuille', icone: 'portefeuille' },
  { lien: '/infos/pratiques', nom: 'Infos pratiques', icone: 'globe' },
  { lien: '/meteo', nom: 'Météo', icone: 'soleil' },
  { lien: '/budget', nom: 'Budget', icone: 'euro' },
  { lien: '/planning', nom: 'Calendrier', icone: 'calendrier' },
]

/** Le champ "Destination" : je cherche un pays, puis je choisis la ville (l'aeroport). */
function ChoixDestination({ destination, onChange }) {
  const [texte, setTexte] = useState('')
  const [pays, setPays] = useState([])
  const [villes, setVilles] = useState(null)

  // je ne cherche que quand il y a au moins 2 lettres (sinon la liste des 250 pays est trop longue)
  useEffect(() => {
    if (texte.trim().length < 2 || villes) return undefined
    let annule = false
    const minuteur = setTimeout(() => {
      countriesApi
        .list(texte.trim())
        .then((liste) => !annule && setPays(liste.slice(0, 6)))
        .catch(() => !annule && setPays([]))
    }, 250)
    return () => {
      annule = true
      clearTimeout(minuteur)
    }
  }, [texte, villes])

  async function choisirPays(p) {
    setTexte(p.nomPays)
    setPays([])
    const liste = await countriesApi.destinations(p.codePays)
    setVilles(liste)
    onChange(liste.length === 1 ? liste[0] : null)
  }

  function recommencer() {
    setTexte('')
    setVilles(null)
    onChange(null)
  }

  if (villes) {
    return (
      <div className="champ">
        <label htmlFor="vol-ville">
          Destination : {texte}{' '}
          <button type="button" className="lien-bouton" onClick={recommencer}>
            changer
          </button>
        </label>
        {villes.length === 0 ? (
          <p className="erreur">Aucun aéroport enregistré pour ce pays.</p>
        ) : (
          <select
            id="vol-ville"
            required
            value={destination?.idDestination ?? ''}
            onChange={(e) => onChange(villes.find((v) => v.idDestination === Number(e.target.value)) ?? null)}
          >
            {villes.length > 1 && <option value="">Choisir une ville</option>}
            {villes.map((v) => (
              <option key={v.idDestination} value={v.idDestination}>
                {v.ville} ({v.codeAeroport})
              </option>
            ))}
          </select>
        )}
      </div>
    )
  }

  return (
    <div className="champ">
      <label htmlFor="vol-pays">Destination</label>
      <input
        id="vol-pays"
        type="text"
        placeholder="Un pays : Guadeloupe, Japon…"
        autoComplete="off"
        value={texte}
        onChange={(e) => setTexte(e.target.value)}
      />
      {pays.length > 0 && (
        <ul className="suggestions">
          {pays.map((p) => (
            <li key={p.codePays}>
              <button type="button" onClick={() => choisirPays(p)}>
                {p.nomPays}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

/** La carte sombre du compte a rebours jusqu'au prochain voyage. */
function CompteARebours({ voyage }) {
  const [rappels, setRappels] = useState(null)

  useEffect(() => {
    let annule = false
    rappelsApi
      .list(voyage.idVoyage)
      .then((liste) => !annule && setRappels(liste))
      .catch(() => !annule && setRappels([]))
    return () => {
      annule = true
    }
  }, [voyage.idVoyage])

  const jours = joursAvant(voyage.dateAller)
  const total = rappels?.length ?? 0
  const faits = rappels?.filter((r) => r.estFait).length ?? 0

  let texteJours = `${jours} jour${jours > 1 ? 's' : ''}`
  if (jours === 0) texteJours = 'C’est aujourd’hui !'
  if (jours < 0) texteJours = 'En voyage'

  return (
    <Link to="/planning" className="carte-nuit">
      <div style={{ display: 'flex', gap: 14, alignItems: 'center' }}>
        <div
          style={{
            background: 'var(--orange)',
            color: 'var(--nuit)',
            borderRadius: 14,
            padding: '10px 12px',
            fontFamily: 'var(--titre)',
            fontWeight: 800,
            fontSize: 20,
            textAlign: 'center',
            minWidth: 72,
          }}
        >
          {texteJours}
        </div>
        <div>
          <div className="petit">Ton prochain voyage</div>
          <div style={{ fontFamily: 'var(--titre)', fontSize: 20, fontWeight: 700 }}>
            {voyage.destination.ville}
          </div>
        </div>
      </div>
      <div className="jauge" aria-hidden="true">
        <div style={{ width: total ? `${(faits / total) * 100}%` : 0 }} />
      </div>
      <div className="petit">
        {rappels === null ? 'Chargement…' : `${faits} / ${total} préparatifs faits`}
      </div>
    </Link>
  )
}

export default function Home() {
  const { user } = useAuth()
  const { voyage } = useTrip()
  const navigate = useNavigate()
  const [destination, setDestination] = useState(null)
  const [form, setForm] = useState({ depart: 'BRU', aller: '', retour: '', voyageurs: 1 })

  const champ = (nom) => ({
    id: `vol-${nom}`,
    value: form[nom],
    onChange: (e) => setForm({ ...form, [nom]: e.target.value }),
  })

  // "Comparer les vols" ouvre l'ecran Vols avec ma recherche dans l'adresse
  function comparer(event) {
    event.preventDefault()
    if (!destination) return
    const params = new URLSearchParams({
      depart: form.depart.replace(/\s/g, '').toUpperCase(),
      arrivee: destination.codeAeroport,
      ville: destination.ville,
      idDestination: destination.idDestination,
      date: form.aller,
      voyageurs: form.voyageurs,
    })
    if (form.retour) params.set('retour', form.retour)
    navigate(`/vols?${params}`)
  }

  const prochain = voyage && jourSeulement(voyage.dateRetour) >= new Date().toISOString().slice(0, 10)

  return (
    <div className="ecran">
      <header className="entete">
        <div className="titres">
          <h1 className="grand">Bonjour {user.prenom}</h1>
          <p className="sous-titre">Où veux-tu partir ?</p>
        </div>
        <Link to="/profil" className="rond plein seulement-mobile" aria-label="Mon profil">
          {user.prenom.charAt(0).toUpperCase()}
        </Link>
      </header>

      <form className="carte formulaire demi" onSubmit={comparer}>
        <div className="champ">
          <label htmlFor="vol-depart">Départ</label>
          <input type="text" required placeholder="BRU ou BRU,CRL,CDG" {...champ('depart')} />
        </div>
        <ChoixDestination destination={destination} onChange={setDestination} />
        <div className="ligne-champs">
          <div className="champ">
            <label htmlFor="vol-aller">Aller</label>
            <input type="date" required min={new Date().toISOString().slice(0, 10)} {...champ('aller')} />
          </div>
          <div className="champ">
            <label htmlFor="vol-retour">Retour</label>
            <input type="date" min={form.aller || undefined} {...champ('retour')} />
          </div>
        </div>
        <div className="champ">
          <label htmlFor="vol-voyageurs">Voyageurs</label>
          <input type="number" min={1} max={9} required {...champ('voyageurs')} />
        </div>
        <button type="submit" className="bouton" disabled={!destination}>
          Comparer les vols
        </button>
      </form>

      <div className="pile demi">
        {prochain && <CompteARebours voyage={voyage} />}

      <nav className="tuiles" aria-label="Préparer mon voyage">
        {TUILES.map((t) => (
          <Link key={t.lien} to={t.lien} className="tuile">
            <Icone nom={t.icone} couleur="var(--bleu)" />
            {t.nom}
          </Link>
        ))}
      </nav>

      <Link to="/voyages" className="bouton pointille">
        Mes voyages
      </Link>
      </div>
    </div>
  )
}
