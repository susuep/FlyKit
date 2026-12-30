import { useEffect, useState } from 'react'
import { documentsApi, tripsApi } from '../api'
import { formatDate } from '../utils/format'

export default function Documents() {
  const [docs, setDocs] = useState(null)
  const [trips, setTrips] = useState([])
  const [error, setError] = useState('')
  const [envoi, setEnvoi] = useState(false)

  useEffect(() => {
    let cancelled = false
    Promise.all([documentsApi.list(), tripsApi.list()])
      .then(([liste, voyages]) => {
        if (cancelled) return
        setDocs(liste)
        setTrips(voyages)
      })
      .catch((err) => !cancelled && setError(err.message))
    return () => {
      cancelled = true
    }
  }, [])

  async function envoyer(event) {
    event.preventDefault()
    const formulaire = event.currentTarget
    const data = new FormData(formulaire)
    // les champs facultatifs vides ne sont pas envoyés
    for (const nom of ['descriptionDoc', 'dateExpiration', 'idVoyage']) {
      if (!data.get(nom)) data.delete(nom)
    }
    setEnvoi(true)
    try {
      const doc = await documentsApi.create(data)
      setDocs((liste) => [...liste, doc])
      formulaire.reset()
      setError('')
    } catch (err) {
      setError(err.message)
    } finally {
      setEnvoi(false)
    }
  }

  async function supprimer(doc) {
    if (!window.confirm(`Supprimer le document « ${doc.nomDoc} » ?`)) return
    try {
      await documentsApi.remove(doc.idDoc)
      setDocs((liste) => liste.filter((d) => d.idDoc !== doc.idDoc))
      setError('')
    } catch (err) {
      setError(err.message)
    }
  }

  const ville = (id) => trips.find((t) => t.idVoyage === id)?.destination.ville

  return (
    <>
      <h1>Mes documents</h1>
      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}
      <form className="form sheet" onSubmit={envoyer}>
        <label className="field">
          Nom
          <input name="nomDoc" required maxLength={30} />
        </label>
        <label className="field">
          Type
          <select name="typeDoc">
            <option>identité</option>
            <option>visa</option>
            <option>assurance</option>
            <option>billet</option>
            <option>santé</option>
            <option>autre</option>
          </select>
        </label>
        <label className="field">
          Fichier
          <input name="fichier" type="file" required />
        </label>
        <label className="field">
          Description (facultatif)
          <input name="descriptionDoc" maxLength={100} />
        </label>
        <label className="field">
          Date d’expiration (facultatif)
          <input name="dateExpiration" type="date" />
        </label>
        <label className="field">
          Voyage (facultatif)
          <select name="idVoyage">
            <option value="">Aucun</option>
            {trips.map((t) => (
              <option key={t.idVoyage} value={t.idVoyage}>
                {t.destination.ville}, {formatDate(t.dateAller.slice(0, 10))}
              </option>
            ))}
          </select>
        </label>
        <button type="submit" className="btn" disabled={envoi || !docs}>
          {envoi ? 'Envoi…' : 'Ajouter le document'}
        </button>
      </form>

      {docs?.length === 0 && <p className="status">Aucun document. Ajoutez-en un ci-dessus.</p>}
      <ul className="checklist">
        {(docs ?? []).map((doc) => (
          <li key={doc.idDoc}>
            <span>
              {doc.fichier ? (
                <a href={doc.fichier} target="_blank" rel="noreferrer">
                  {doc.nomDoc}
                </a>
              ) : (
                doc.nomDoc
              )}{' '}
              <small className="muted">
                ({doc.typeDoc}
                {doc.dateExpiration && `, expire le ${formatDate(doc.dateExpiration)}`}
                {ville(doc.idVoyage) && `, voyage à ${ville(doc.idVoyage)}`})
              </small>
              {doc.descriptionDoc && <small className="muted"> {doc.descriptionDoc}</small>}
            </span>
            <button type="button" className="link-button danger" onClick={() => supprimer(doc)}>
              Supprimer
            </button>
          </li>
        ))}
      </ul>
    </>
  )
}
