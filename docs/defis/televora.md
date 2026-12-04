# TELEVORA

[← Retour au README](../../README.md)

## Ce que demande le défi

Un film de 30 secondes en 3D, en MP4 (1080p minimum), qui raconte une histoire, avec une bande-son libre de droits.

## Ce qu’on a fait

Le film raconte **notre histoire** : Pingu dans sa base en Antarctique, sans réseau, qui tape n’importe quoi dans une IA et se retrouve en 2046 face à l’IA obscure. Le thème des télécoms tombe bien : toute l’histoire part d’un pingouin coupé du monde et d’une balise GPS.

Le film est projeté dans **la salle de projection, au bout du musée**, après la fin de l’histoire. Il ne se charge que si on lance la lecture, pour ne pas alourdir le site (défi Prends tes ailes).

## Comment le voir

Aller au bout du musée, ou ouvrir directement `/#generique`.

## Pour ajouter le film

1. Déposer le film dans `static/video/televora.mp4`.
2. S’il y a des sous-titres, les déposer dans `static/video/televora.vtt`.
3. Dans `src/lib/donnees/generique.ts`, passer `FILM.disponible` à `true`.
