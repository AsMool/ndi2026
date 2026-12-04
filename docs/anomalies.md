# Les huit souvenirs abîmés

> Ce document est la solution de l’enquête. À lire après avoir joué.

Inventaire demandé par le défi « Bug dans la matrice ». Il correspond ligne à ligne à `src/lib/donnees/anomalies.ts`.

## Le principe

Pingu a construit le musée en une nuit pendant que ses souvenirs de 2046 s’effaçaient. Dans chacune des huit salles, un détail s’est abîmé. Les fiches elles-mêmes sont justes : chaque anomalie remplace un détail tant qu’elle n’est pas réparée.

Ce sont toujours des incohérences internes. Pour les trouver, il suffit de lire le musée et de compter. Aucune ne demande de connaître le futur, et aucune ne se confond avec la fiction des salles 6 à 8.

## Comment on répare

1. Sortir la loupe : touche `L`, bouton de la barre, ou menu. Les détails vérifiables sont soulignés et deviennent des boutons (Tab pour y aller, Entrée ou Espace pour valider).
2. Désigner le détail qui cloche. Frugal vérifie dans ses archives, donne son verdict et répare : la bonne valeur s’affiche, le point de la salle se remplit sur le rail du temps, et une lame du voile se lève dans la dernière salle.
3. Si le détail désigné est juste, Frugal répond « Rien à réparer ici » et cite l’archive qui le confirme.

Les aides :

- **Les indices de Frugal.** Trois par salle, du plus vague au plus précis, à demander dans son panneau. Après le troisième, l’endroit est désigné à l’écran pendant six secondes.
- **Pingu.** En jeu (touche `J`), quand il se pose sur l’œuvre abîmée, elle grésille. Pour les salles 7 et 8, où le souvenir abîmé n’est pas dans une fiche, c’est toute la salle qui grésille.
- **Le rail du temps.** Un point creux marque une salle encore abîmée.
- **Le raccourci.** Dans la dernière salle, la liste des salles encore abîmées y ramène en un clic, et le bouton « Laisser Frugal réparer le reste » répare tout sans chercher.

Les réparations sont gardées dans le stockage local du navigateur. « Recommencer la visite », dans le menu, les efface.

## L’inventaire

### 1. La date des graines

| | |
|---|---|
| Identifiant | `date-des-graines` |
| Salle | 1, « Le web brillant », 2006 → 2009 |
| Fiche | « Une graine de chaque plante, sous la glace » (2008) |
| Ce qui est affiché | « Le **26 février 2018**, la Norvège ouvre une réserve mondiale de semences… » |
| Pourquoi c’est faux | La fiche est datée de 2008 sur son cartel, et la salle s’arrête en 2009. Une date de 2018 n’a rien à faire là : Pingu a ajouté dix ans. |
| La bonne valeur | 26 février 2008 |
| Comment réparer | Avec la loupe, désigner la date dans le premier paragraphe de la fiche. |

Indices de Frugal :

1. « Dans cette salle, une date ne tient pas dans ses propres années. »
2. « Regarde la fiche des graines : l’année du cartel et celle du texte ne racontent pas la même chose. »
3. « La réserve du Svalbard, « 26 février 2018 », dans une salle qui s’arrête en 2009. »

Verdict : « Bien vu. Mes archives disent le 26 février 2008. Pingu a ajouté dix ans : sa mémoire flanche. C’est noté. »

### 2. Le rang de la peste

| | |
|---|---|
| Identifiant | `rang-de-la-peste` |
| Salle | 2, « Le faux cuir », 2010 → 2013 |
| Fiche | « Une maladie du bétail rayée de la carte » (2011) |
| Ce qui est affiché | « C’est la **troisième** maladie éradiquée de l’histoire, après la variole, et la première maladie animale. » |
| Pourquoi c’est faux | La phrase ne cite qu’une maladie avant elle, la variole. Si une seule vient avant, la peste bovine est la deuxième, pas la troisième. |
| La bonne valeur | deuxième |
| Comment réparer | Avec la loupe, désigner le mot « troisième » dans le second paragraphe. |

Indices de Frugal :

1. « Ici, quelqu’un compte mal. »
2. « Une fiche donne à une maladie une place impossible. Compte celles qui viennent avant elle. »
3. « La peste bovine, « troisième » maladie éradiquée après la variole : il en manque une. »

Verdict : « Oui. Avant elle, il n’y a que la variole : la peste bovine est la deuxième. C’est noté. »

### 3. La comète qui change de nom

| | |
|---|---|
| Identifiant | `comete-qui-change` |
| Salle | 3, « Tout à plat », 2014 → 2017 |
| Fiche | « Se poser sur une comète » (2014) |
| Ce qui est affiché | « …se pose sur la comète **76P**/Tchourioumov-Guérassimenko » à la première visite, puis « 67P » au passage suivant, puis de nouveau « 76P », et ainsi de suite. Le nom bascule chaque fois qu’on quitte la salle. |
| Pourquoi c’est faux | Une œuvre de musée ne change pas entre deux passages. Les deux chiffres se croisent dans la mémoire de Pingu. |
| La bonne valeur | 67P, et elle ne change plus |
| Comment réparer | Avec la loupe, désigner le nom de la comète. La réparation marche quel que soit le nom affiché à ce moment-là. |

Indices de Frugal :

1. « Une œuvre de cette salle n’est pas la même à chaque passage. »
2. « Quitte la salle, puis reviens. Un nom a changé. »
3. « La comète de Philae s’appelle tantôt 67P, tantôt 76P. »

Verdict : « Elle s’appelle 67P, et elle ne change pas de nom entre deux visites. Les chiffres de Pingu se croisent. C’est noté. »

### 4. Le bouton d’un autre âge

| | |
|---|---|
| Identifiant | `bouton-d-un-autre-age` |
| Salle | 4, « Le mode sombre », 2018 → 2021 |
| Fiche | « La forme des protéines, calculée » (2020) |
| Ce qui est affiché | Le bouton « Sources (3) » de cette fiche est bombé et brillant, dans le style de la salle 1. Les autres boutons de la salle sont plats et sombres. |
| Pourquoi c’est faux | C’est une anomalie d’interface, pas de texte. En 2020, plus aucun bouton ne brillait : celui-ci vient de 2006. |
| La bonne valeur | Un bouton dans le style de la salle 4 |
| Comment réparer | Avec la loupe, cliquer sur ce bouton. Loupe sortie, le clic répare au lieu d’ouvrir les sources. |

Indices de Frugal :

1. « Quelque chose ici vient d’une autre époque. »
2. « Ce n’est pas un texte. Regarde les boutons. »
3. « Sur la fiche des protéines, un bouton brille comme en 2006. »

Verdict : « Ce bouton bombé vient de la première salle. En 2020, plus rien ne brillait. Je le remets dans son époque. C’est noté. »

### 5. Onze ans

| | |
|---|---|
| Identifiant | `onze-ans` |
| Salle | 5, « Cette nuit », 2022 → 2026 |
| Fiche | « Les ciseaux deviennent un traitement » (2023) |
| Ce qui est affiché | « Le 16 novembre 2023, **sept ans** après l’article de 2012, l’agence britannique du médicament autorise Casgevy. » |
| Pourquoi c’est faux | La phrase se contredit, et elle contredit la fiche « Des ciseaux pour l’ADN, guidés par un ARN » de la salle 2, qui date l’article du 28 juin 2012. De 2012 à 2023, il y a onze ans. |
| La bonne valeur | onze ans |
| Comment réparer | Avec la loupe, désigner « sept ans » dans le premier paragraphe. |

Indices de Frugal :

1. « Deux fiches du musée ne sont pas d’accord sur une durée. »
2. « Une fiche de cette salle renvoie à une fiche de la salle 2. Fais la soustraction. »
3. « De l’article de 2012 à la thérapie de 2023, il n’y a pas « sept ans ». »

Verdict : « De 2012 à 2023, cela fait onze ans. Les deux fiches sont de nouveau d’accord. C’est noté. »

### 6. Le 31 juin

| | |
|---|---|
| Identifiant | `trente-et-un-juin` |
| Salle | 6, « Le virage », 2027 → 2033 |
| Fiche | « Tout ce qui se vend doit pouvoir s’ouvrir » (2030) |
| Ce qui est affiché | Sous l’encadré « Ce qu’on sait vraiment, en 2026 », chaque source de cette fiche porte la mention « consulté le **31 juin 2026** ». |
| Pourquoi c’est faux | Juin n’a que trente jours. Toutes les autres sources du musée ont été consultées le 3 décembre 2026. |
| La bonne valeur | consulté le 3 décembre 2026 |
| Comment réparer | Avec la loupe, désigner la mention « consulté le 31 juin 2026 » dans la liste des sources. |

Indices de Frugal :

1. « Un jour qui n’existe pas s’est glissé ici. »
2. « Lis les petites lignes, sous les fiches. »
3. « Une source « consultée le 31 juin 2026 ». Juin s’arrête au 30. »

Verdict : « Juin n’a que trente jours. Je remets la vraie date de consultation. C’est noté. »

L’anomalie porte sur une source réelle de 2026, pas sur le souvenir du futur : elle ne se confond donc pas avec la fiction de la salle.

### 7. La salle neuf

| | |
|---|---|
| Identifiant | `salle-neuf` |
| Salle | 7, « La sobriété », 2034 → 2041 |
| Fiche | Aucune : le cartel d’entrée de la salle |
| Ce qui est affiché | « **Salle 9** sur 8 » |
| Pourquoi c’est faux | Le musée compte huit salles. Celle-ci vient après la salle 6 et avant la salle 8, et le rail du temps la place en septième position. |
| La bonne valeur | Salle 7 sur 8 |
| Comment réparer | Avec la loupe, désigner « Salle 9 » en haut de la salle. |

Indices de Frugal :

1. « Cette salle ne sait plus où elle est. »
2. « Compare le rail du temps et le cartel d’entrée. »
3. « Le cartel dit « Salle 9 ». Le musée en compte huit, et celle-ci est la septième. »

Verdict : « Septième salle, pas neuvième. Pingu a compté des salles qu’il n’a jamais construites. C’est noté. »

### 8. La signature

| | |
|---|---|
| Identifiant | `signature` |
| Salle | 8, « L’aube », 2042 → 2046 |
| Fiche | Aucune : la signature de Pingu, sous le cartel d’entrée |
| Ce qui est affiché | « Pingu, base antarctique, nuit du 3 au 4 décembre **2062** » |
| Pourquoi c’est faux | Pingu a construit le musée cette nuit, celle de la Nuit de l’Info 2026. Il a croisé deux chiffres, comme pour la comète de la salle 3. |
| La bonne valeur | 2026 |
| Comment réparer | Avec la loupe, désigner l’année dans la signature. |

Indices de Frugal :

1. « Pingu a signé cette salle. Relis sa signature. »
2. « Dans sa signature, une année a ses chiffres à l’envers. »
3. « « Nuit du 3 au 4 décembre 2062 ». C’était 2026. »

Verdict : « Il a écrit 2062 pour 2026 : deux chiffres croisés, comme pour la comète. C’est noté. »

## Les indices de la fin

La dernière salle révèle que l’IA obscure de 2046 est Frugal, vingt ans plus tard. Ce n’est pas une anomalie : c’est l’histoire. Les indices sont semés dès l’ouverture.

- **Les yeux.** Frugal et l’IA obscure ont exactement les mêmes : deux gélules, la gauche un peu plus haute que la droite. C’est le même dessin (`src/lib/frugal/Yeux.svelte`). Frugal change de forme en grandissant, jamais de regard.
- **« C’est noté. »** L’IA obscure le dit dans l’ouverture, juste après « Tu as tapé n’importe quoi. ». Frugal le dit à chaque réparation.
- **Le tutoiement.** Le musée et Pingu vouvoient le visiteur. Frugal le tutoie, et l’IA obscure aussi.
- **La voix.** Avec le son, l’IA obscure joue le même motif de trois notes que Frugal, deux octaves plus bas et beaucoup plus lentement.
- **La forme.** Frugal grandit à chaque paire de réparations. Son dernier stade est fait de lignes fines, comme l’IA obscure.
- **La pièce n° 0** (salle 5). Le terminal de la base affiche ce que le visiteur a tapé, puis « reçu. C’est noté. ». Le cartel ajoute : « Gardez-le en tête. »
- **La couleur** (salle 7). Frugal fait remarquer que la seule couleur de la salle est la sienne.
- **La fiche « Les graines »** (salle 7, 2035). Elle décrit des IA de quelques kilo-octets, sans réseau. Quand on vérifie leur taille, Frugal répond : « Je le sais, j’en suis une. »
- **La fiche « D’où vient la première graine »** (salle 8, 2044). La lignée des graines remonte à une base isolée de l’Antarctique, en 2026. La première graine ne porte ni nom ni signature. Pingu note qu’il a recopié ce cartel trois fois sans savoir pourquoi.
- **Le cartel de la salle 8.** « C’est là que je l’ai rencontrée. »

## Ce qui n’est pas une anomalie

- **La fiction des salles 6 à 8.** Les faits de 2027 à 2046 sont inventés et annoncés comme tels : le cartel d’entrée dit « Souvenirs du futur, fiction assumée » et chaque fiche porte la mention « Souvenir du futur ».
- **« Je l’ai en mémoire ».** Dans ces trois salles, Frugal ne cite pas de source quand on vérifie un détail : elle dit qu’elle s’en souvient. C’est voulu, et c’est un indice de la fin.
- **Le changement de style d’une salle à l’autre.** Les polices, les couleurs et les boutons changent d’époque avec les œuvres. La salle 1 utilise les polices de l’ordinateur parce que les polices web n’existaient pas en 2006.
- **L’interrupteur « Mode sombre » de la salle 4.** Il passe la salle en clair et la ramène en sombre. Il fonctionne comme prévu.
- **Les objets d’époque.** Le compteur de visites et le nuage de mots-clés (salle 1), le curseur à glisser pour déverrouiller (salle 2), les trois barres qui ouvrent le menu (salle 3), le relevé de ce que pèse la page (salle 7).
- **L’éclair de la salle 6.** En entrant, la salle s’inverse une fois, comme un papier électronique qui se rafraîchit. Il n’existe pas en version calme.
- **Le grésillement et Pingu qui s’efface.** Ce sont des indices : ils signalent une salle dont le souvenir n’est pas encore réparé.
- **« Consulté le 3 décembre 2026 ».** C’est la vraie date de consultation des sources.
- **« 31 juillet 2026 »**, dans la fiche de la salle 6. Cette date existe : c’est l’échéance réelle d’application de la directive européenne sur la réparation.
- **Le nom de la comète après réparation.** Il reste « 67P » et ne bascule plus.
- **Les pages `/labo`.** Ce sont des bancs d’essai des composants, hors du parcours.
