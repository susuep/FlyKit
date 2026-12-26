/** Statut d'un vaccin (colonne "statut" de la base) -> classe CSS de l'étiquette */
export const STATUT_CLASSES = {
  obligatoire: 'tag-mandatory',
  'recommandé': 'tag-recommended',
}

/** Codes météo WMO renvoyés par Open-Meteo -> texte */
export function libelleMeteo(code) {
  if (code === 0) return 'Ciel clair'
  if (code <= 3) return 'Nuageux'
  if (code <= 48) return 'Brouillard'
  if (code <= 57) return 'Bruine'
  if (code <= 67) return 'Pluie'
  if (code <= 77) return 'Neige'
  if (code <= 82) return 'Averses'
  if (code <= 86) return 'Averses de neige'
  return 'Orage'
}
