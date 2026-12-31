import { useCallback, useEffect, useMemo, useState } from 'react'
import { countriesApi, tripsApi } from '../api'
import { TripContext } from './trip-context'

const CLE = 'flykit_voyage'

function lireChoix() {
  try {
    return Number(localStorage.getItem(CLE)) || null
  } catch {
    return null
  }
}

/** Je choisis le voyage a afficher par defaut : le prochain qui n'est pas encore fini. */
function voyageParDefaut(voyages) {
  const aujourdhui = new Date().toISOString().slice(0, 10)
  return voyages.find((v) => v.dateRetour.slice(0, 10) >= aujourdhui) ?? voyages[voyages.length - 1] ?? null
}

/**
 * Le "voyage en cours" est partage par tous les ecrans (vols, infos, budget, planning...).
 * Je garde aussi la fiche du pays de ce voyage, pour ne pas la recharger sur chaque ecran.
 */
export default function TripProvider({ children }) {
  const [voyages, setVoyages] = useState(null)
  const [choix, setChoix] = useState(lireChoix)
  const [pays, setPays] = useState(null)
  const [erreur, setErreur] = useState('')

  const recharger = useCallback(async () => {
    try {
      const liste = await tripsApi.list()
      setVoyages(liste)
      setErreur('')
      return liste
    } catch (err) {
      setVoyages([])
      setErreur(err.message)
      return []
    }
  }, [])

  useEffect(() => {
    recharger()
  }, [recharger])

  const voyage = useMemo(() => {
    if (!voyages) return null
    return voyages.find((v) => v.idVoyage === choix) ?? voyageParDefaut(voyages)
  }, [voyages, choix])

  // quand le voyage change, je charge la fiche de son pays
  const codePays = voyage?.destination.codePays
  useEffect(() => {
    if (!codePays) return undefined
    let annule = false
    countriesApi
      .get(codePays)
      .then((fiche) => !annule && setPays(fiche))
      .catch(() => !annule && setPays(null))
    return () => {
      annule = true
    }
  }, [codePays])

  const choisir = useCallback((idVoyage) => {
    setChoix(idVoyage)
    try {
      localStorage.setItem(CLE, String(idVoyage))
    } catch {
      /* pas grave : le choix durera le temps de la page */
    }
  }, [])

  // je mets a jour un voyage dans la liste (ex : apres avoir change le budget)
  const remplacer = useCallback((modifie) => {
    setVoyages((liste) => liste.map((v) => (v.idVoyage === modifie.idVoyage ? modifie : v)))
  }, [])

  const valeur = useMemo(
    () => ({
      voyages,
      voyage,
      pays: pays && pays.codePays === codePays ? pays : null,
      erreur,
      choisir,
      recharger,
      remplacer,
    }),
    [voyages, voyage, pays, codePays, erreur, choisir, recharger, remplacer],
  )

  return <TripContext.Provider value={valeur}>{children}</TripContext.Provider>
}
