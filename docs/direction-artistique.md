# Direction artistique

Nom du site : **Mémoire vive**. C'est le nom français de la RAM, c'est ce que Pingu est en train de perdre, et c'est ce que le musée doit rester.

## L'idée en une phrase

Une seule nuit, de la nuit polaire à l'aube : on entre par un vieux terminal en Antarctique, on traverse quarante ans d'interfaces, et on sort en 2046 au lever du jour.

Le sujet demande un musée de 2006 à 2046. Ici **l'interface est l'exposition** : chaque salle est dessinée comme on dessinait le web à son époque. On ne lit pas que 2008 a existé, on y est.

## Les trois voix

| Qui | Rôle | Signature visuelle |
|---|---|---|
| **Pingu** | Le héros. Il a vu 2046, il oublie, il construit le musée. | Dessin au trait, dégradé bleu `#3352A0` vers rouge `#E73333`, repris du logo KPS. |
| **Frugal** | La guide. Une graine de quelques Ko qui marche sans réseau. | Une graine ambre `#F2B25C`, deux yeux en gélule, le gauche un peu plus haut que le droit. |
| **L'IA obscure** | Le mystère. Immense, calme. | La même graine en très grand, faite de lignes fines. Les mêmes yeux. |

Le dégradé de Pingu sert d'axe du temps : le bleu est le passé et la nuit polaire, le rouge est l'aube de 2046. La jauge de progression est ce dégradé, tracé le long du couloir.

L'ambre de Frugal est le seul accent du futur. C'est la lumière de l'aube dans la dernière salle.

## Les huit salles

Chaque salle évoque le langage visuel de son époque sans reprendre un seul élément de marque (ni logo, ni fond d'écran, ni icône, ni son).

| Salle | Années | Nom | Ce qu'on reconnaît | Police |
|---|---|---|---|---|
| 1 | 2006–2009 | Le web brillant | Boutons bombés, reflets, dégradés bleu-vert, coins ronds, badges | Polices système (Tahoma, Verdana) : les webfonts n'existaient pas |
| 2 | 2010–2013 | Le faux cuir | Lin, cuir, coutures, papier, texte gravé, rubans | Lobster et PT Sans, deux des premières webfonts libres à succès |
| 3 | 2014–2017 | Tout à plat | Aplats vifs, ombres longues, boutons fantômes, graisses très fines | Lato |
| 4 | 2018–2021 | Le mode sombre | Fond ardoise, ombres douces, gros titres ronds, cartes | Poppins |
| 5 | 2022–2026 | Cette nuit | Grille en cases, grand sérif et grotesque, un champ de saisie au centre | Instrument Serif et Instrument Sans |
| 6 | 2027–2033 | Le virage | Papier électronique : blanc cassé, encre, trame 1 bit, rafraîchissement lent | Literata, dessinée pour la lecture sur liseuse |
| 7 | 2034–2041 | La sobriété | Crépuscule : charbon chaud, une seule teinte ambre, presque aucun ornement | Atkinson Hyperlegible Next |
| 8 | 2042–2046 | L'aube | Presque noir, une ligne de lumière, beaucoup de vide | Unbounded en graisse légère |

Plus on avance, moins la page pèse : les salles du futur n'ont ni image, ni ombre, ni dégradé. Le futur a appris la sobriété, et le site aussi.

## Ce qui ne change jamais

Pour qu'on ne soit jamais perdu, trois choses restent identiques d'un bout à l'autre :

- **le rail du temps**, sur le bord de l'écran : les huit salles, l'année en cours, les souvenirs réparés ;
- **Frugal**, en bas à droite, avec sa bulle ;
- **Pingu**, qui marche sur la page.

Ces trois éléments utilisent Atkinson Hyperlegible Next, une police dessinée pour être lue par le plus grand nombre. Les notes de Pingu sont en Kalam, une écriture manuscrite lisible : il a rédigé les cartels à la main, en vitesse.

Le terminal de la base est en VT323, la police d'un vrai terminal cathodique.

## Mouvement

- Tout ce qui bouge part de là où il se trouve : ressorts, pas de durées fixes.
- Un seul grand moment par séquence : le voyage dans l'ouverture, le changement d'époque entre deux salles, la révélation à la fin. Le reste est calme.
- Pingu est animé par un squelette à ressorts : ses humeurs s'enchaînent sans coupure.
- `prefers-reduced-motion` donne une version complète et calme : fonds fixes, pas de tunnel, Pingu immobile mais expressif, transitions en fondu.

## Son

Aucun fichier audio : tout est synthétisé dans le navigateur. Le son est coupé par défaut et s'active par un bouton.
Frugal « parle » par petites notes. L'IA obscure joue le même motif, deux octaves plus bas.

## Textes

Français direct. Pingu écrit à la première personne, court, un peu pressé. Frugal est précise et curieuse, elle dit « C'est noté. » quand elle apprend quelque chose. L'IA obscure parle peu et dit la même phrase.
Les faits de 2006 à 2026 sont réels et sourcés. Ceux de 2027 à 2046 sont des souvenirs du futur : ils portent toujours la mention « Souvenir du futur » et s'appuient sur un fait réel d'aujourd'hui, cité avec sa source.
