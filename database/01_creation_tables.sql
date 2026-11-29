drop database if exists flykit;
create database if not exists flykit character set ='utf8mb4'; 
use flykit;

/*table utilisateur*/
create table utilisateur(
    nom varchar(50) not null,
    prenom varchar(30) not null,
    email varchar(50) not null, 
    mdp varchar(255) not null,
    primary key(email)
)engine=innodb;

/*table pays*/
create table pays(
    nomPays varchar(50) not null,
    prise varchar(10) not null, 
    conduite varchar(6) not null,
    decalageHoraire time not null,
    langue1 varchar(30) not null,
    langue2 varchar(30),
    langue3 varchar(30),
    monnaie varchar(15) not null,
    codePays char(2) not null,
    primary key(codePays)
)engine=innodb;

/*table vaccin*/
create table vaccin(
    idVaccin int not null auto_increment,
    nomVaccin varchar(50) not null,
    primary key(idVaccin)
)engine=innodb;

/*table profil*/
create table profil(
    idProfil int not null auto_increment,
    dateAcceptationCGU datetime not null,
    email varchar(50) not null, 
    codePays char(2) not null,
    primary key(idProfil),
    key(email),
    key(codePays)
)engine=innodb;

/*table document*/
create table document(
    idDoc int not null auto_increment,
    nomDoc varchar(30) not null,
    typeDoc varchar(30) not null,
    descriptionDoc varchar(100),
    fichier varchar(255) not null,
    dateExpiration date, 
    email varchar(50) not null,
    idVoyage int,
    primary key(idDoc),
    key(email),
    key(idVoyage)
)engine=innodb;

/*table rappel*/
create table rappel(
    idRappel int not null auto_increment,
    nomRappel varchar(30) not null,
    dateRappel date not null,
    description varchar(100),
    estFait boolean not null default false,
    idVoyage int not null,
    primary key(idRappel),
    key(idVoyage)
)engine=innodb;

/*table voyage*/
create table voyage(
    idVoyage int not null auto_increment,
    budget decimal(8,2) not null,
    nbVoyageurs smallint not null,
    dateRetour datetime not null,
    dateAller datetime not null,
    aeroportDepart char(3) not null,
    idDestination int not null,
    email varchar(50) not null, 
    primary key(idVoyage), 
    key(idDestination),
    key(email)
)engine=innodb;

/*table depense*/
create table depense(
    idDepense int not null auto_increment,
    libelle varchar(30) not null,
    montant decimal(8,2) not null, 
    dateDepense datetime not null,
    categorie varchar(30) not null,
    idVoyage int not null,
    primary key(idDepense), 
    key(idVoyage)
)engine=innodb;

/*table numeroUtile*/
create table numeroUtile(
    categorie varchar(20) not null,
    description varchar(100) not null,
    libelle varchar(20) not null,
    numero varchar(20) not null,
    idNumero int not null auto_increment,
    codePays char(2) not null,
    primary key(idNumero),
    key(codePays)
)engine=innodb;

/*table destination*/
create table destination(
    longitude float not null,
    latitude float not null,
    codeAeroport char(3) not null,
    ville varchar(50) not null,
    idDestination int not null auto_increment,
    codePays char(2) not null,
    primary key(idDestination),
    key(codePays)
)engine=innodb;

/*table concerne*/
create table concerne(
    statut varchar(15) not null,
    idVaccin int not null,
    codePays char(2) not null,
    primary key(idVaccin, codePays),
    key(codePays)
)engine=innodb;

/*table visa*/
create table visa(
    idVisa int not null auto_increment,
    typeVisa varchar(20) not null,
    dureeMax smallint,
    codePaysPasseport char(2) not null,
    codePaysDestination char(2) not null,
    primary key(idVisa),
    key(codePaysPasseport),
    key(codePaysDestination)
)engine=innodb;

-- ===== clés étrangères =====

-- profil
alter table profil add constraint fkprofilutilisateur
foreign key (email) references utilisateur(email);

alter table profil add constraint fkprofilpays
foreign key (codePays) references pays(codePays);

-- destination
alter table destination add constraint fkdestinationpays
foreign key (codePays) references pays(codePays);

-- numeroUtile
alter table numeroUtile add constraint fknumeroutilepays
foreign key (codePays) references pays(codePays);

-- visa
alter table visa add constraint fkvisapayspasseport
foreign key (codePaysPasseport) references pays(codePays);

alter table visa add constraint fkvisapaysdestination
foreign key (codePaysDestination) references pays(codePays);

-- concerne
alter table concerne add constraint fkconcernevaccin
foreign key (idVaccin) references vaccin(idVaccin);

alter table concerne add constraint fkconcernepays
foreign key (codePays) references pays(codePays);

-- voyage
alter table voyage add constraint fkvoyageutilisateur
foreign key (email) references utilisateur(email);

alter table voyage add constraint fkvoyagedestination
foreign key (idDestination) references destination(idDestination);

-- depense
alter table depense add constraint fkdepensevoyage
foreign key (idVoyage) references voyage(idVoyage);

-- rappel
alter table rappel add constraint fkrappelvoyage
foreign key (idVoyage) references voyage(idVoyage);

-- document
alter table document add constraint fkdocumentutilisateur
foreign key (email) references utilisateur(email);

alter table document add constraint fkdocumentvoyage
foreign key (idVoyage) references voyage(idVoyage);
