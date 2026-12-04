# Bug dans la matrice (CESI Saint-Nazaire)

[← Retour au README](../../README.md)

## Ce que demande le défi

Des anomalies discrètes mais trouvables, des indices pour aider, et un document qui liste chaque anomalie.

## Ce qu’on a fait

Dans notre histoire, les souvenirs de Pingu s’effacent depuis son retour de 2046. Les anomalies, ce sont **ses souvenirs abîmés** : une date fausse, un détail qui change, un bouton qui vient d’une autre époque… Ce ne sont pas des bugs au hasard, ils ont une raison d’exister dans le lore.

- Il y a un souvenir abîmé par salle, **huit** en tout, de six types différents.
- On sort la **loupe** et on clique sur le détail qui cloche.
- **Frugal** donne jusqu’à trois indices par salle, puis vérifie et répare.
- **Pingu** fait grésiller l’œuvre abîmée quand il se pose dessus (lien avec le défi Pingouin).
- Réparer tous les souvenirs débloque la fin : la révélation que l’IA obscure, c’est Frugal. Certains indices de cette fin sont eux aussi cachés dans le musée.

## Comment jouer

Ouvrir une salle, appuyer sur `L` pour sortir la loupe, cliquer sur ce qui semble faux.

## La solution

La liste complète des anomalies est dans [docs/anomalies.md](../anomalies.md). **À lire après avoir joué !**

## Dans le code

- `src/lib/donnees/anomalies.ts` : les huit anomalies et leurs indices
- `src/lib/enquete.svelte.ts` : la loupe, les vérifications, les réparations
