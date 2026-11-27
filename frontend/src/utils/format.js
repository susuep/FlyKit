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
