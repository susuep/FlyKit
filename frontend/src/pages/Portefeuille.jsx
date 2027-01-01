import { ouvrirDocument } from '../api'
import { useEffect, useState } from 'react'
import { documentsApi } from '../api'
import Entete from '../components/Entete'
import Icone from '../components/Icone'
import { useTrip } from '../context/useTrip'
import { dateCourte, formatDate, jourSeulement, joursAvant } from '../utils/format'
import { ICONE_DOC } from '../utils/labels'

const TYPES = ['identité', 'visa', 'assurance', 'billet', 'santé', 'autre']

/** La carte sombre façon "carte d'embarquement" pour le prochain voyage. */
function CarteEmbarquement({ voyage }) {
  return (
    <section className="carte-nuit demi" aria-label="Mon prochain vol">
      <div className="petit">Carte d’embarquement · {voyage.destination.ville}</div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <span className="grand-chiffre">{voyage.aeroportDepart}</span>
        <Icone nom="avion" taille={28} couleur="var(--orange)" />
        <span className="grand-chiffre">{voyage.destination.codeAeroport}</span>
      </div>
      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 14 }}>
        <span>
          <span className="petit" style={{ display: 'block' }}>Aller</span>
          {dateCourte(voyage.dateAller)}
        </span>
        <span>
          <span className="petit" style={{ display: 'block' }}>Retour</span>
          {dateCourte(voyage.dateRetour)}
        </span>
        <span>
          <span className="petit" style={{ display: 'block' }}>Voyageurs</span>
          {voyage.nbVoyageurs}
        </span>
      </div>
    </section>
  )
}

/** Ecran "Mon portefeuille" : mes documents de voyage (passeport, billets, assurance...). */
export default function Portefeuille() {
  const { voyages, voyage } = useTrip()
  const [docs, setDocs] = useState(null)
  const [erreur, setErreur] = useState('')
  const [ajout, setAjout] = useState(false)
  const [envoi, setEnvoi] = useState(false)

  useEffect(() => {
    documentsApi
      .list()
      .then(setDocs)
      .catch((err) => {
        setDocs([])
        setErreur(err.message)
      })
  }, [])

  async function envoyer(event) {
    event.preventDefault()
    const formulaire = event.currentTarget
    const data = new FormData(formulaire)
    // je n'envoie pas les champs facultatifs vides
    for (const nom of ['descriptionDoc', 'dateExpiration', 'idVoyage']) {
      if (!data.get(nom)) data.delete(nom)
    }
    setEnvoi(true)
    try {
      const doc = await documentsApi.create(data)
      setDocs((liste) => [...liste, doc])
      formulaire.reset()
      setAjout(false)
      setErreur('')
    } catch (err) {
      setErreur(err.message)
    } finally {
      setEnvoi(false)
    }
  }

  async function supprimer(doc) {
    if (!window.confirm(`Supprimer le document « ${doc.nomDoc} » ?`)) return
    try {
      await documentsApi.remove(doc.idDoc)
      setDocs((liste) => liste.filter((d) => d.idDoc !== doc.idDoc))
    } catch (err) {
      setErreur(err.message)
    }
  }

  const ville = (id) => voyages?.find((v) => v.idVoyage === id)?.destination.ville
  const prochain = voyage && jourSeulement(voyage.dateRetour) >= new Date().toLocaleDateString('sv')

  return (
    <div className="ecran">
      <Entete
        retour="/"
        titre="Mon portefeuille"
        sousTitre={docs ? `${docs.length} document${docs.length > 1 ? 's' : ''}` : ''}
      />
      {prochain && <CarteEmbarquement voyage={voyage} />}
      <div className="pile demi">
      {erreur && <p className="erreur" role="alert">{erreur}</p>}
      {docs === null && <p className="statut">Chargement…</p>}
      {docs?.length === 0 && <p className="statut">Ton portefeuille est vide. Ajoute ton passeport, tes billets, ton assurance…</p>}

      {(docs ?? []).map((doc) => {
        const { icone, couleur } = ICONE_DOC[doc.typeDoc] ?? ICONE_DOC.autre
        const expire = doc.dateExpiration && joursAvant(doc.dateExpiration) < 180
        return (
          <div key={doc.idDoc} className="document">
            <span className={`icone-doc ${couleur}`} aria-hidden="true">
              <Icone nom={icone} taille={20} />
            </span>
            <span style={{ flex: 1, minWidth: 0 }}>
              {doc.fichier ? (
                <button type="button" style={{ fontWeight: 700, background: 'none', border: 0, padding: 0, textDecoration: 'underline', cursor: 'pointer' }} onClick={() => ouvrirDocument(doc.idDoc, doc.nomDoc).catch((err) => window.alert(err.message))}>
                  {doc.nomDoc}
                </button>
              ) : (
                <b>{doc.nomDoc}</b>
              )}
              <span className="petit" style={{ display: 'block' }}>
                {doc.typeDoc}
                {ville(doc.idVoyage) && ` · ${ville(doc.idVoyage)}`}
                {doc.descriptionDoc && ` · ${doc.descriptionDoc}`}
              </span>
              {doc.dateExpiration && (
                <span className={`pastille ${expire ? 'orange' : 'vert'}`} style={{ display: 'inline-block', marginTop: 4 }}>
                  {expire ? 'Expire bientôt : ' : 'Valide jusqu’au '}
                  {formatDate(doc.dateExpiration)}
                </span>
              )}
            </span>
            <button type="button" className="rond" style={{ width: 36, height: 36 }} aria-label={`Supprimer « ${doc.nomDoc} »`} onClick={() => supprimer(doc)}>
              <Icone nom="poubelle" taille={16} />
            </button>
          </div>
        )
      })}

      </div>
      <div className="pile demi">
      {!ajout && (
        <button type="button" className="bouton" onClick={() => setAjout(true)}>
          Scanner un document
        </button>
      )}
      {ajout && (
        <form className="carte formulaire" onSubmit={envoyer}>
          <h2>Nouveau document</h2>
          <div className="champ">
            <label htmlFor="doc-fichier">Photo ou fichier</label>
            {/* sur un telephone, "accept" propose aussi d'ouvrir l'appareil photo */}
            <input id="doc-fichier" name="fichier" type="file" accept="image/*,application/pdf" required />
          </div>
          <div className="champ">
            <label htmlFor="doc-nom">Nom</label>
            <input id="doc-nom" name="nomDoc" type="text" required maxLength={30} placeholder="Passeport, billet aller…" />
          </div>
          <div className="champ">
            <label htmlFor="doc-type">Type</label>
            <select id="doc-type" name="typeDoc">
              {TYPES.map((t) => (
                <option key={t}>{t}</option>
              ))}
            </select>
          </div>
          <div className="champ">
            <label htmlFor="doc-expiration">Date d’expiration (facultatif)</label>
            <input id="doc-expiration" name="dateExpiration" type="date" />
          </div>
          <div className="champ">
            <label htmlFor="doc-voyage">Voyage (facultatif)</label>
            <select id="doc-voyage" name="idVoyage" defaultValue="">
              <option value="">Aucun</option>
              {(voyages ?? []).map((v) => (
                <option key={v.idVoyage} value={v.idVoyage}>
                  {v.destination.ville}, {dateCourte(v.dateAller)}
                </option>
              ))}
            </select>
          </div>
          <div className="champ">
            <label htmlFor="doc-description">Note (facultatif)</label>
            <input id="doc-description" name="descriptionDoc" type="text" maxLength={100} />
          </div>
          <button type="submit" className="bouton" disabled={envoi}>
            {envoi ? 'Envoi…' : 'Ajouter au portefeuille'}
          </button>
          <button type="button" className="bouton pointille" onClick={() => setAjout(false)}>
            Annuler
          </button>
        </form>
      )}
      </div>
    </div>
  )
}
