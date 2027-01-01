import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { countriesApi } from '../api'
import { formatDecalage } from '../utils/format'
import { COULEUR_STATUT, visaSimple } from '../utils/labels'
import Icone from './Icone'
import Source from './Source'

// les pays dont dependent les territoires (le backend utilise leurs regles de visa)
const PAYS_DE_RATTACHEMENT = {
  FR: 'de la France', GB: 'du Royaume-Uni', US: 'des États-Unis', NL: 'des Pays-Bas', AU: 'de l’Australie',
  NZ: 'de la Nouvelle-Zélande', DK: 'du Danemark', FI: 'de la Finlande', NO: 'de la Norvège',
}

// les prises belges : avec elles, pas besoin d'adaptateur
const PRISES_BELGES = ['C', 'E', 'F']

/** Une ligne avec un rond vert (ok) ou orange (a faire). */
export function Rangee({ ok, children }) {
  return (
    <div className="rangee">
      <span className={ok ? 'icone-rond ok' : 'icone-rond attention'} aria-hidden="true">
        <Icone nom={ok ? 'ok' : 'attention'} taille={14} />
      </span>
      <span>{children}</span>
    </div>
  )
}

/** Je charge le visa demande pour mon passeport vers ce pays. */
export function useVisa(passeport, destination) {
  const [etat, setEtat] = useState({ cle: null, visa: null })
  const cle = `${passeport}-${destination}`
  useEffect(() => {
    if (!passeport || !destination || passeport === destination) return undefined
    let annule = false
    countriesApi
      .visa(passeport, destination)
      .then((visa) => !annule && setEtat({ cle, visa }))
      .catch(() => !annule && setEtat({ cle, visa: null }))
    return () => {
      annule = true
    }
  }, [cle, passeport, destination])
  if (passeport && passeport === destination) return { charge: true, visa: { typeVisa: 'sans visa', chezMoi: true } }
  return { charge: etat.cle === cle, visa: etat.cle === cle ? etat.visa : null }
}

/** La ligne "visa" de la carte Documents. */
export function LigneVisa({ passeport, pays }) {
  const { charge, visa } = useVisa(passeport, pays.codePays)
  if (!charge) return <p className="statut">Chargement du visa…</p>
  if (!visa) return <Rangee ok={false}>Visa : information manquante, vérifie sur le site de l’ambassade.</Rangee>
  if (visa.chezMoi) return <Rangee ok>C’est ton pays : pas besoin de visa.</Rangee>
  return (
    <>
    <Rangee ok={visaSimple(visa.typeVisa)}>
      Visa : <b>{visa.typeVisa}</b>
      {visa.dureeMax && ` (jusqu’à ${visa.dureeMax} jours)`}
      {visa.territoireDe && (
        <span className="petit" style={{ display: 'block' }}>
          Règles {PAYS_DE_RATTACHEMENT[visa.territoireDe] ?? visa.territoireDe}, dont dépend ce territoire. Vérifie sur le site officiel avant de partir.
        </span>
      )}
    </Rangee>
    <Source code={pays.codePays} quoi="visas" />
    </>
  )
}

/** La carte "Vaccins & sante" avec les vaccins ranges par statut. */
export function CarteVaccins({ pays, children, className = '' }) {
  const groupes = [
    ['Obligatoires', 'obligatoire'],
    ['Recommandés', 'recommandé'],
    ['Selon le cas', 'selon le cas'],
  ]
    .map(([titre, statut]) => [titre, statut, pays.vaccins.filter((v) => v.statut === statut)])
    .filter(([, , liste]) => liste.length > 0)

  return (
    <section className={`carte ${className}`}>
      <h2>
        <Icone nom="sante" taille={20} couleur="var(--orange-vif)" />
        Vaccins & santé
      </h2>
      {groupes.length === 0 && <p className="statut">Aucun vaccin particulier renseigné pour ce pays.</p>}
      {groupes.map(([titre, statut, liste]) => (
        <div key={statut} className="ligne">
          <span>{titre}</span>
          <span className="pastilles">
            {liste.map((v) => (
              <span key={v.nomVaccin} className={`pastille ${COULEUR_STATUT[statut]}`}>
                {v.nomVaccin}
              </span>
            ))}
          </span>
        </div>
      ))}
      <p className="petit">
        À vérifier avec un médecin ou l’Institut de Médecine Tropicale avant de partir.
      </p>
      <Source code={pays.codePays} quoi="vaccins" />
      {children}
    </section>
  )
}

/** La grille des infos pratiques (langues, monnaie, decalage, prises, conduite, urgences). */
export function FaitsPays({ pays, lienUrgences, className = '' }) {
  const urgence = pays.numerosUtiles[0]
  const faits = [
    ['Langues', pays.langues.join(', ')],
    ['Monnaie', pays.monnaie],
    ['Décalage horaire', formatDecalage(pays.decalageHoraire)],
    ['Prises', pays.prise && pays.prise !== 'inconnu' ? pays.prise : ''],
    ['Conduite', pays.conduite ? `à ${pays.conduite}` : ''],
  ].filter(([, valeur]) => valeur)

  return (
    <div className={`faits ${className}`}>
      {faits.map(([titre, valeur]) => (
        <div key={titre} className="fait">
          <span className="petit">{titre}</span>
          <b>{valeur}</b>
        </div>
      ))}
      <Source code={pays.codePays} quoi="infos" />
      {lienUrgences && (
        <Link to={lienUrgences} className="fait">
          <span className="petit">Urgences{urgence ? ` · ${urgence.numero}` : ''}</span>
          <b>Numéros utiles →</b>
        </Link>
      )}
    </div>
  )
}

/** Les conseils "Bon a savoir", que je deduis des infos du pays. */
export function BonASavoir({ pays, className = '' }) {
  const conseils = []
  const prises = (pays.prise ?? '').split('/').map((p) => p.trim())
  if (pays.prise && pays.prise !== 'inconnu' && !prises.some((p) => PRISES_BELGES.includes(p))) {
    conseils.push(`Prends un adaptateur : les prises sont de type ${pays.prise} (en Belgique : C/E).`)
  }
  if (pays.conduite === 'gauche') conseils.push('On roule à gauche : fais attention en traversant la rue !')
  if (pays.monnaie && pays.monnaie.toLowerCase() !== 'euro') {
    conseils.push(`La monnaie est ${pays.monnaie} : compare les frais de ta banque avant de payer ou retirer.`)
  }
  if (pays.decalageHoraire && !/^-?00:00/.test(pays.decalageHoraire)) {
    conseils.push(`Décalage horaire : ${formatDecalage(pays.decalageHoraire)}. Pense à prévenir tes proches.`)
  }
  conseils.push('Garde une copie de tes documents dans ton portefeuille FlyKit.')

  return (
    <section className={`carte ${className}`}>
      <h2>Bon à savoir</h2>
      {conseils.map((c) => (
        <div key={c} className="conseil">
          <span className="point" aria-hidden="true" />
          <span>{c}</span>
        </div>
      ))}
    </section>
  )
}

/** La liste des numeros d'urgence, chaque ligne lance l'appel sur un telephone. */
export function ListeUrgences({ pays }) {
  if (pays.numerosUtiles.length === 0) {
    return <p className="statut">Aucun numéro enregistré pour ce pays : le 112 marche dans beaucoup de pays.</p>
  }
  return (
    <div className="liste">
      {pays.numerosUtiles.map((n) => (
        <a key={`${n.libelle}-${n.numero}`} className="appel" href={`tel:${n.numero.replace(/\s/g, '')}`}>
          <span className="numero">{n.numero}</span>
          <span className="libelle">
            {n.libelle}
            {n.description && n.description !== n.libelle && <span className="petit" style={{ display: 'block', fontWeight: 400 }}>{n.description}</span>}
          </span>
          <span className="combine" aria-hidden="true">
            <Icone nom="telephone" taille={18} />
          </span>
        </a>
      ))}
    </div>
  )
}
