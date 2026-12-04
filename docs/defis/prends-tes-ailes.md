# Prends tes ailes (ISTY Mantes)

[← Retour au README](../../README.md)

## Ce que demande le défi

Le site ne doit pas utiliser plus de **300 Mo de mémoire** dans le navigateur pendant la visite. Les techniques utilisées sont notées.

## Ce qu’on a fait

Notre histoire parle d’un futur où l’humanité vit bien malgré le manque de ressources, et d’une IA qui s’appelle Frugal. Faire un site qui gaspille de la mémoire aurait été un peu contradictoire. Donc on a construit léger dès le début.

**Résultat : 127 Mo au maximum pour l’onglet**, sur une visite complète (ouverture, toutes les époques, le jeu, Frugal, la fin). 120 Mo en version calme. On est à moins de la moitié de la limite.

## Les techniques

- **Une seule bibliothèque** dans le navigateur : Three.js, pour le monde 3D. Elle n’est chargée qu’au moment d’entrer dans le monde 3D.
- **Les objets 3D sont construits en code**, pas de gros modèles à télécharger. Chaque époque n’est dessinée que quand on s’en approche.
- **Pas d’images ni de fichiers audio** dans les salles : tout est en SVG, en shaders et en sons générés par le navigateur.
- **Chargement à la demande** : l’ouverture, Frugal, son moteur et les fiches ne se chargent que quand on en a besoin.
- **Shaders limités** (densité de pixels plafonnée à 1,5) et mis en pause quand ils ne sont pas à l’écran.
- **Une seule boucle d’animation** pour tout le site, arrêtée quand l’onglet est caché.
- **Polices hébergées sur le site**, seulement les caractères latins.

## Comment vérifier

- La page `/a-propos#sobriete` explique les techniques et affiche le tableau des mesures.
- Pour mesurer soi-même : ouvrir le gestionnaire de tâches du navigateur (Maj + Échap dans Chrome) et regarder la colonne « Empreinte mémoire » de l’onglet pendant la visite.

## Dans le code

- `src/lib/donnees/equipe.ts` (`MESURES`) : les valeurs mesurées et la méthode
- `src/lib/horloge.ts` : la boucle d’animation unique
- `src/lib/gl/` : les shaders
- `src/lib/monde/scene.ts` : le monde 3D
