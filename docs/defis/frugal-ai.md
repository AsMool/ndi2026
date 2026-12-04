# Frugal AI (FST Nouakchott)

[← Retour au README](../../README.md)

## Ce que demande le défi

Un assistant intégré à l’application, qui marche en ligne **et** hors ligne, avec des mesures : temps de réponse, mémoire, taille.

## Ce qu’on a fait

Dans notre histoire, Frugal est la petite IA que l’IA obscure de 2046 glisse dans la balise GPS de Pingu. Elle pèse quelques kilo-octets et marche sans internet, parce que Pingu vit en Antarctique, sans réseau. C’est exactement ce que demande le défi.

Et à la fin, on découvre que l’IA obscure, c’est Frugal vingt ans plus tard. Une IA frugale qui devient grande : c’est le message du site.

Frugal est **le guide du musée** :

- Il est en bas à droite de chaque salle. On peut lui poser des questions sur le musée.
- **Hors ligne** : il cherche dans les fiches du musée avec un petit moteur de recherche qu’on a écrit nous-mêmes, sans bibliothèque. L’index pèse environ 16 Ko et répond en moins d’une milliseconde.
- **En ligne** : il peut aussi demander à un modèle de langage, côté serveur, pour répondre à des questions plus libres. Si le serveur ne répond pas, il revient tout seul à ses archives, sans message d’erreur.
- **Ses sources** : chaque réponse cite les sources des fiches utilisées.
- **Ses mesures** : son panneau affiche son poids et le temps de chaque réponse.
- **Installable** : le site s’installe comme une appli et marche hors ligne après une première visite.

## Comment vérifier

- Ouvrir une salle et poser une question à Frugal.
- Sur `/a-propos#frugal`, le bouton « Mesurer sur cet appareil » refait les mesures.
- Pour tester hors ligne : visiter le site une fois, couper le réseau, recharger. Frugal répond toujours.

## Dans le code

- `src/lib/frugal/moteur.ts` : le moteur hors ligne
- `src/lib/frugal/Panneau.svelte` : la conversation
- `src/lib/server/moteur.ts` et `src/routes/api/frugal/` : la partie en ligne
- `src/service-worker/` : le cache hors ligne

## Pas fait

D’autres langues que le français, et une voix parlée.
