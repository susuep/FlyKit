set names utf8mb4;

use flykit;

insert ignore into utilisateur (email, nom, prenom, mdp) values
('admin@flykit.test', 'Admin', 'FlyKit', 'pbkdf2_sha256$1000000$Kd0QrpoEWW8XJ40gKkEyvh$XhzjdN07TmnHMY/C+0TILd091UQQ4vDI33aN/4K79oU=');
insert into profil (dateAcceptationCGU, email, codePays)
select '2027-01-02 10:00:00', 'admin@flykit.test', 'BE' from dual
where not exists (select 1 from profil where email = 'admin@flykit.test');

insert ignore into utilisateur (email, nom, prenom, mdp) values
('marie@flykit.test', 'Dupont', 'Marie', 'pbkdf2_sha256$1000000$mZ7J0Lf5GhVzCOjOgRlmDw$jDDrzKG+ScRHAHjW5ZWTlLDRsb1SX+fO/ysAx01nadY=');
insert into profil (dateAcceptationCGU, email, codePays)
select '2027-01-02 10:00:00', 'marie@flykit.test', 'BE' from dual
where not exists (select 1 from profil where email = 'marie@flykit.test');

insert ignore into utilisateur (email, nom, prenom, mdp) values
('lucas@flykit.test', 'Martin', 'Lucas', 'pbkdf2_sha256$1000000$oL4cCrUfoT6l0C6VJuJkeq$DZq2PNt34Z1Yc6YjcjYNId+oNMVWAZhHdJXjFfKrECQ=');
insert into profil (dateAcceptationCGU, email, codePays)
select '2027-01-02 10:00:00', 'lucas@flykit.test', 'FR' from dual
where not exists (select 1 from profil where email = 'lucas@flykit.test');

insert into voyage (budget, nbVoyageurs, dateAller, dateRetour, aeroportDepart, idDestination, email)
select 1200.00, 1, '2027-04-03 08:00:00', '2027-04-10 18:00:00', 'BRU', idDestination, 'marie@flykit.test' from destination
where idDestination = 6 and not exists (select 1 from voyage where email = 'marie@flykit.test');

insert into voyage (budget, nbVoyageurs, dateAller, dateRetour, aeroportDepart, idDestination, email)
select 900.00, 1, '2027-05-14 08:00:00', '2027-05-21 18:00:00', 'BRU', idDestination, 'lucas@flykit.test' from destination
where idDestination = 7 and not exists (select 1 from voyage where email = 'lucas@flykit.test');
