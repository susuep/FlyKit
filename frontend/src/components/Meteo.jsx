import { useEffect, useState } from 'react'
import { meteoApi } from '../api'
import { dateLocale } from '../utils/format'
import { libelleMeteo, symboleMeteo } from '../utils/labels'

/** Je charge la meteo d'une ville (Open-Meteo, via le backend). */
export function useMeteo(idDestination) {
  const [etat, setEtat] = useState({ id: null, meteo: null, erreur: '' })
  useEffect(() => {
    if (!idDestination) return undefined
    let annule = false
    meteoApi
      .get(idDestination)
      .then((meteo) => !annule && setEtat({ id: idDestination, meteo, erreur: '' }))
      .catch((err) => !annule && setEtat({ id: idDestination, meteo: null, erreur: err.message }))
    return () => {
      annule = true
    }
  }, [idDestination])
  return etat.id === idDestination ? etat : { id: null, meteo: null, erreur: '' }
}

/** Les conseils "Dans ta valise", d'apres les temperatures et la pluie prevues. */
function conseilsValise(jours) {
  const max = Math.max(...jours.map((j) => j.max))
  const min = Math.min(...jours.map((j) => j.min))
  const pluie = Math.max(...jours.map((j) => j.probaPluie ?? 0))
  const conseils = []
  if (max >= 25) conseils.push('Crème solaire, lunettes de soleil et casquette.')
  if (max >= 28) conseils.push('Des vêtements légers et une gourde : il va faire chaud.')
  if (pluie >= 40) conseils.push('Un k-way ou un petit parapluie : il risque de pleuvoir.')
  if (min <= 12) conseils.push('Un pull ou une veste pour les soirées fraîches.')
  if (min <= 3) conseils.push('Bonnet, gants et manteau chaud : il peut geler.')
  if (conseils.length === 0) conseils.push('Temps doux : des vêtements de mi-saison suffiront.')
  return conseils
}

/** Tout le bloc meteo : carte sombre, 3 mini-cartes, les jours avec leurs barres, et la valise. */
export default function MeteoVille({ idDestination }) {
  const { id, meteo, erreur } = useMeteo(idDestination)
  if (id !== idDestination) return <p className="statut">Chargement de la météo…</p>
  if (erreur) return <p className="erreur" role="alert">{erreur}</p>

  const { actuelle, jours } = meteo
  const aujourdhui = jours[0]
  // l'echelle commune des barres min/max
  const bas = Math.min(...jours.map((j) => j.min))
  const haut = Math.max(...jours.map((j) => j.max))
  const largeur = Math.max(haut - bas, 1)

  return (
    <div className="bloc-meteo">
      <div className="pile">
      <section className="carte-nuit">
        <div className="petit">En ce moment à {meteo.ville}</div>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <span style={{ fontFamily: 'var(--titre)', fontSize: 60, fontWeight: 700, lineHeight: 1 }}>
            {Math.round(actuelle.temperature)}°
          </span>
          <span style={{ fontSize: 48 }} aria-hidden="true">
            {symboleMeteo(actuelle.codeMeteo)}
          </span>
        </div>
        <div>{libelleMeteo(actuelle.codeMeteo)}</div>
      </section>

      {aujourdhui && (
        <div className="mini-cartes">
          <div className="mini-carte">
            <span className="petit">Vent</span>
            <b>{Math.round(actuelle.vent)} km/h</b>
          </div>
          <div className="mini-carte">
            <span className="petit">Pluie</span>
            <b>{aujourdhui.probaPluie ?? 0} %</b>
          </div>
          <div className="mini-carte">
            <span className="petit">Min / max</span>
            <b>
              {Math.round(aujourdhui.min)}° / {Math.round(aujourdhui.max)}°
            </b>
          </div>
        </div>
      )}
      </div>

      <section className="carte">
        <h2>Les 7 prochains jours</h2>
        {jours.map((j) => (
          <div key={j.date} className="jour-meteo">
            <span style={{ width: 70 }}>
              {dateLocale(j.date).toLocaleDateString('fr-BE', { weekday: 'short', day: 'numeric' })}
            </span>
            <span aria-label={libelleMeteo(j.codeMeteo)} style={{ width: 24 }}>
              {symboleMeteo(j.codeMeteo)}
            </span>
            <span className="petit" style={{ width: 28, textAlign: 'right' }}>
              {Math.round(j.min)}°
            </span>
            <div className="barre-temp" aria-hidden="true">
              <div style={{ left: `${((j.min - bas) / largeur) * 100}%`, width: `${((j.max - j.min) / largeur) * 100}%` }} />
            </div>
            <b style={{ width: 28 }}>{Math.round(j.max)}°</b>
          </div>
        ))}
        <p className="petit">Les prévisions ne vont que 7 jours à l’avance : reviens quelques jours avant ton départ.</p>
      </section>

      <section className="carte">
        <h2>Dans ta valise</h2>
        {conseilsValise(jours).map((c) => (
          <div key={c} className="conseil">
            <span className="point" aria-hidden="true" />
            <span>{c}</span>
          </div>
        ))}
      </section>
    </div>
  )
}
