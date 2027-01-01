const POINTS = [
  ['Données enregistrées', 'Nom, prénom, e-mail, mot de passe haché, nationalité, date d’acceptation des conditions, voyages, rappels, dépenses et documents envoyés.'],
  ['Utilisation', 'Personnaliser les informations (visa) et organiser tes voyages.'],
  ['Qui y a accès', 'Toi. Les administrateurs voient ton nom, ton e-mail et ton nombre de voyages, et peuvent supprimer ton compte.'],
  ['Services externes', 'La recherche de vols et la météo interrogent des services tiers avec les aéroports, les dates ou le lieu, sans ton identité.'],
  ['Tes droits', 'Tu peux modifier ton nom et supprimer ton compte et ses données depuis « Mon profil ».'],
  ['Contact', '[adresse de contact à compléter]'],
]

export default function Confidentialite() {
  return (
    <div className="ecran">
      <h1>Politique de confidentialité</h1>
      {POINTS.map(([titre, texte]) => (
        <section key={titre} className="carte">
          <h2>{titre}</h2>
          <p>{texte}</p>
        </section>
      ))}
      <a href="/">Retour au site</a>
    </div>
  )
}
