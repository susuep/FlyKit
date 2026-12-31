/** Statut d'un vaccin (colonne "statut" de la base) -> couleur de l'etiquette */
export const COULEUR_STATUT = {
  obligatoire: 'rouge',
  'recommandé': 'orange',
  'selon le cas': 'bleu',
}

/** Visa : est-ce que c'est simple (vert) ou une demarche a faire (orange) ? */
export function visaSimple(typeVisa) {
  return typeVisa === 'sans visa' || typeVisa === "visa à l'arrivée"
}

/** Codes meteo WMO renvoyes par Open-Meteo -> texte */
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

/** Codes meteo WMO -> petit symbole */
export function symboleMeteo(code) {
  if (code === 0) return '☀️'
  if (code <= 2) return '🌤️'
  if (code <= 3) return '☁️'
  if (code <= 48) return '🌫️'
  if (code <= 67) return '🌧️'
  if (code <= 77) return '❄️'
  if (code <= 82) return '🌦️'
  if (code <= 86) return '🌨️'
  return '⛈️'
}

/** Type de document -> icone et couleur dans le portefeuille */
export const ICONE_DOC = {
  identité: { icone: 'utilisateur', couleur: '' },
  visa: { icone: 'globe', couleur: 'orange' },
  assurance: { icone: 'bouclier', couleur: '' },
  billet: { icone: 'avion', couleur: 'orange' },
  santé: { icone: 'sante', couleur: '' },
  autre: { icone: 'document', couleur: 'gris' },
}
