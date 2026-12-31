/** Affiche une date (« 2026-11-18 » ou date ISO complète) en français. */
export function formatDate(value) {
  if (!value) return ''
  const dateOnly = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value)
  const date = dateOnly
    ? new Date(Number(dateOnly[1]), Number(dateOnly[2]) - 1, Number(dateOnly[3]))
    : new Date(value)
  if (Number.isNaN(date.getTime())) return value
  return date.toLocaleDateString('fr-BE', { day: 'numeric', month: 'long', year: 'numeric' })
}

/** « -05:00:00 » -> « 5 h de moins qu’en Belgique » */
export function formatDecalage(value) {
  if (!value) return ''
  const match = /^(-?)(\d{1,3}):(\d{2})/.exec(value)
  if (!match) return value
  const heures = Number(match[2])
  const minutes = Number(match[3])
  if (heures === 0 && minutes === 0) return 'Même heure qu’en Belgique'
  const ecart = minutes ? `${heures} h ${match[3]}` : `${heures} h`
  return match[1] ? `${ecart} de moins qu’en Belgique` : `${ecart} de plus qu’en Belgique`
}

/** « 2027-02-10T08:00:00+01:00 » -> « 2027-02-10 » (pour un champ <input type="date">) */
export function jourSeulement(value) {
  return value ? value.slice(0, 10) : ''
}

/** Durée en minutes -> « 9 h 05 » */
export function formatDuree(minutes) {
  if (!minutes && minutes !== 0) return ''
  return `${Math.floor(minutes / 60)} h ${String(minutes % 60).padStart(2, '0')}`
}

/** 1234.5 -> « 1 234,50 € » */
export function euros(n) {
  return Number(n).toLocaleString('fr-BE', { style: 'currency', currency: 'EUR' })
}

/** « 2027-07-10... » -> objet Date a minuit (heure locale), pour compter les jours */
export function dateLocale(value) {
  const [a, m, j] = jourSeulement(value).split('-').map(Number)
  return new Date(a, m - 1, j)
}

/** Nombre de jours entre aujourd'hui et une date (negatif si elle est passee) */
export function joursAvant(value) {
  const aujourdhui = new Date()
  aujourdhui.setHours(0, 0, 0, 0)
  return Math.round((dateLocale(value) - aujourdhui) / 86400000)
}

/** Nombre de jours d'un sejour (aller et retour compris) */
export function dureeSejour(aller, retour) {
  return Math.round((dateLocale(retour) - dateLocale(aller)) / 86400000) + 1
}

/** « 2027-07-10 » -> « 10 juil. » */
export function dateCourte(value) {
  return dateLocale(value).toLocaleDateString('fr-BE', { day: 'numeric', month: 'short' })
}

/** « 2027-02-10 07:05 » -> « 07:05 » */
export function heureSeule(value) {
  return value ? value.slice(11, 16) : ''
}
