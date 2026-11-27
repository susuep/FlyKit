import { formatDate } from '../utils/format'

/** Source officielle et date de mise à jour d'une information. */
export default function Source({ url, date }) {
  if (!url && !date) return null
  return (
    <p className="source">
      {url && (
        <a href={url} target="_blank" rel="noreferrer">
          Source officielle
        </a>
      )}
      {url && date && ', '}
      {date && <>mis à jour le {formatDate(date)}</>}
    </p>
  )
}
