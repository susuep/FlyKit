import { useEffect, useState } from 'react'
import { sourcesApi } from '../api'

export default function Source({ code, quoi }) {
  const [sources, setSources] = useState(null)
  useEffect(() => {
    if (code) sourcesApi(code).then(setSources).catch(() => {})
  }, [code])
  const s = sources?.[quoi]
  if (!s) return null
  const date = s.date ? new Date(`${s.date}T12:00`).toLocaleDateString('fr-BE') : 'date inconnue'
  return (
    <p className="petit">
      Source : {s.source}{s.corrige ? ', corrigée par un administrateur' : ''} · mise à jour : {date}
    </p>
  )
}
