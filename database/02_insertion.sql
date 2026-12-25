set names utf8mb4;
/*
  Données de test pour FlyKit.
  Elles servent à essayer l'appli : vérifiez-les sur les sites officiels
  avant de vous y fier pour un vrai voyage.
  Compte de test : demo@flykit.test / demo1234
*/
use flykit;

/* ===== pays =====
   decalageHoraire = décalage avec la Belgique (heure d'hiver) */
insert into pays (codePays, nomPays, prise, conduite, decalageHoraire, langue1, langue2, langue3, monnaie) values
('BE', 'Belgique', 'C/E', 'droite', '00:00:00', 'français', 'néerlandais', 'allemand', 'euro'),
('FR', 'France', 'C/E', 'droite', '00:00:00', 'français', null, null, 'euro'),
('GP', 'Guadeloupe', 'C/E', 'droite', '-05:00:00', 'français', 'créole', null, 'euro'),
('JP', 'Japon', 'A/B', 'gauche', '08:00:00', 'japonais', null, null, 'yen'),
('MA', 'Maroc', 'C/E', 'droite', '00:00:00', 'arabe', 'amazighe', 'français', 'dirham'),
('SN', 'Sénégal', 'C/D/E/K', 'droite', '-01:00:00', 'français', 'wolof', null, 'franc CFA'),
('CM', 'Cameroun', 'C/E', 'droite', '00:00:00', 'français', 'anglais', null, 'franc CFA');

/* ===== vaccins ===== */
insert into vaccin (idVaccin, nomVaccin) values
(1, 'Fièvre jaune'),
(2, 'Hépatite A'),
(3, 'Typhoïde'),
(4, 'Encéphalite japonaise');

insert into concerne (idVaccin, codePays, statut) values
(1, 'CM', 'obligatoire'),
(1, 'SN', 'recommandé'),
(2, 'CM', 'recommandé'),
(2, 'SN', 'recommandé'),
(2, 'MA', 'recommandé'),
(3, 'CM', 'recommandé'),
(3, 'SN', 'recommandé'),
(4, 'JP', 'recommandé');

/* ===== numéros utiles ===== */
insert into numeroUtile (codePays, categorie, libelle, numero, description) values
('BE', 'urgence', 'Urgences', '112', 'Ambulance et pompiers'),
('BE', 'urgence', 'Police', '101', 'Police fédérale et locale'),
('FR', 'urgence', 'Urgences', '112', 'Numéro d''urgence européen'),
('FR', 'urgence', 'SAMU', '15', 'Urgence médicale'),
('FR', 'urgence', 'Police', '17', 'Police et gendarmerie'),
('FR', 'urgence', 'Pompiers', '18', 'Incendie et secours'),
('GP', 'urgence', 'Urgences', '112', 'Numéro d''urgence européen'),
('GP', 'urgence', 'SAMU', '15', 'Urgence médicale'),
('GP', 'urgence', 'Police', '17', 'Police et gendarmerie'),
('GP', 'urgence', 'Pompiers', '18', 'Incendie et secours'),
('JP', 'urgence', 'Police', '110', 'Police'),
('JP', 'urgence', 'Ambulance/pompiers', '119', 'Ambulance et pompiers'),
('MA', 'urgence', 'Police', '19', 'Police'),
('MA', 'urgence', 'Ambulance/pompiers', '15', 'Ambulance et pompiers'),
('SN', 'urgence', 'Police', '17', 'Police'),
('SN', 'urgence', 'Pompiers', '18', 'Pompiers'),
('CM', 'urgence', 'Police', '117', 'Police'),
('CM', 'urgence', 'Pompiers', '118', 'Pompiers');

/* ===== visas (passeport belge) ===== */
insert into visa (codePaysPasseport, codePaysDestination, typeVisa, dureeMax) values
('BE', 'FR', 'sans visa', null),
('BE', 'GP', 'sans visa', null),
('BE', 'JP', 'sans visa', 90),
('BE', 'MA', 'sans visa', 90),
('BE', 'SN', 'sans visa', 90),
('BE', 'CM', 'visa requis', null);

/* ===== destinations (aéroports) ===== */
insert into destination (idDestination, ville, codeAeroport, latitude, longitude, codePays) values
(1, 'Bruxelles', 'BRU', 50.90, 4.48, 'BE'),
(2, 'Paris', 'CDG', 49.01, 2.55, 'FR'),
(3, 'Pointe-à-Pitre', 'PTP', 16.27, -61.53, 'GP'),
(4, 'Tokyo', 'HND', 35.55, 139.78, 'JP'),
(5, 'Marrakech', 'RAK', 31.61, -8.04, 'MA'),
(6, 'Dakar', 'DSS', 14.67, -17.07, 'SN'),
(7, 'Douala', 'DLA', 4.01, 9.72, 'CM');

/* ===== compte de test (mot de passe : demo1234, enregistré haché) ===== */
insert into utilisateur (email, nom, prenom, mdp) values
('demo@flykit.test', 'Demo', 'Test', 'pbkdf2_sha256$1000000$eS83kdGKTDqCn34MSCIR44$mDOO0EvtrL07MC57dkZJMKisr1j+ybEngf81z1Oxvmk=');

insert into profil (dateAcceptationCGU, email, codePays) values
('2026-12-25 10:00:00', 'demo@flykit.test', 'BE');

/* ===== un voyage de test ===== */
insert into voyage (idVoyage, budget, nbVoyageurs, dateAller, dateRetour, aeroportDepart, idDestination, email) values
(1, 1500.00, 1, '2027-07-10 08:00:00', '2027-07-24 18:00:00', 'BRU', 3, 'demo@flykit.test');

insert into rappel (nomRappel, dateRappel, description, estFait, idVoyage) values
('Vérifier la carte d''identité', '2027-06-01', null, true, 1),
('Réserver la voiture', '2027-06-15', 'Comparer les loueurs à l''aéroport', false, 1),
('Acheter un anti-moustiques', '2027-07-05', null, false, 1);

insert into depense (libelle, montant, dateDepense, categorie, idVoyage) values
('Billet d''avion', 620.00, '2027-03-01 12:00:00', 'transport', 1);
