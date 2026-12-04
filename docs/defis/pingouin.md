# Le pingouin prend la page (KPS, ESIEA Paris)

[← Retour au README](../../README.md)

## Ce que demande le défi

Un mini-jeu directement dans la page du défi principal, où les éléments HTML de la page servent au jeu, avec Pingu, la mascotte de KPS.

## Ce qu’on a fait

Pingu n’est pas juste dans un jeu à côté : c’est **le héros de toute notre histoire**. C’est lui qui tape n’importe quoi dans l’IA, lui qui part en 2046, lui qui construit le musée.

Du coup, le jeu se passe sur la vraie page du musée :

- On peut le piloter à tout moment.
- Les titres, les cartels, les cadres et les boutons de la page deviennent ses plateformes.
- Quand il se pose sur une œuvre abîmée, elle grésille. Le jeu aide donc aussi à trouver les bugs (défi Bug dans la matrice).
- Sur téléphone, une manette tactile apparaît.
- La page `/pingu` montre toutes ses humeurs et ses mouvements.

On a gardé son look officiel (le logo KPS), redessiné pour qu’il puisse bouger.

## Comment jouer

- Dans le musée, appuyer sur `J` ou cliquer sur « Jouer ».
- Flèches pour marcher, Espace pour sauter, Échap pour quitter.

## Dans le code

- `src/lib/musee/Compagnon.svelte` : Pingu sur la page
- `src/lib/jeu/moteur.ts` : le moteur du jeu (les éléments marqués `data-sol` sont des plateformes)
- `src/lib/jeu/Manette.svelte` : la manette tactile
- `src/lib/pingu/` : son dessin et ses humeurs
