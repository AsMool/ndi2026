# Mémoire vive

Le musée des réussites de l’Humanité, de 2006 à 2046. Site de l’Équipe 1 pour la Nuit de l’Info 2026 (sujet national).

Pingu, un pingouin d’une base antarctique, a tapé n’importe quoi dans le prompt d’une IA obscure et s’est retrouvé en 2046. Revenu en 2026 avec Frugal, une IA de quelques kilo-octets, il construit ce musée en une nuit pendant que ses souvenirs s’effacent.
Le musée est un voyage en 3D dans la mémoire de Pingu, en huit lieux : on le suit en faisant défiler ou avec les flèches, chaque époque ouvre ses souvenirs dans la page à lire, et le bouton « Monde 3D » y ramène. La même visite existe en page à lire, ouverte d’office en version calme. L’interface change d’époque avec les œuvres : web brillant de 2006, faux cuir, tout à plat, mode sombre, puis un futur de plus en plus sobre.
Dans chaque salle, un souvenir s’est abîmé. Le visiteur le repère avec la loupe, Frugal vérifie et répare.
Les salles 1 à 5 sont des faits réels et sourcés. Les salles 6 à 8 sont une fiction annoncée comme telle.
Tout se visite au clavier, sans réseau après la première visite, avec une seule dépendance d’exécution dans le navigateur (Three.js, chargé à l’entrée du monde 3D).

## Lancer

Il faut Node.js 22.17 ou plus récent.

```bash
npm install        # installe les outils de construction
npm run dev        # serveur de développement, http://localhost:5173
npm run build      # construit le site
npm run preview    # sert le site construit, http://localhost:4173
npm run check      # vérifie les types (svelte-check)
```

## Déployer

Par défaut, le site utilise `adapter-auto` : sur Vercel ou Cloudflare, la plateforme est détectée et les routes `/api` sont servies.

```bash
npm run build
```

Pour un site entièrement statique, à déposer sur n’importe quel hébergement de fichiers :

```bash
ADAPTER=static npm run build   # le site est dans build/
```

En statique, les routes `/api` n’existent pas. Ce n’est pas un problème : Frugal répond depuis ses archives locales.

Le service worker (`src/service-worker/index.ts`) n’est actif que sur le site construit. Après une première visite, le musée se recharge sans réseau.

## Arborescence

```
src/
  app.html, app.css        gabarit de page, couleurs, polices, courbe de ressort
  routes/
    +page.svelte           le musée : l’ouverture, puis le couloir
    a-propos/              équipe, méthode, accessibilité, sobriété, crédits, usage de l’IA
    pingu/                 l’atelier de Pingu : toutes ses humeurs
    api/frugal/            point d’entrée du moteur distant de Frugal
    api/obscure/           point d’entrée de la voix de l’IA obscure (provisoire)
    labo/                  bancs d’essai des composants, hors parcours
  lib/
    donnees/               tout le contenu : salles, fiches, souvenirs abîmés, répliques, équipe
    musee/                 le couloir, les fiches, les décors, Pingu compagnon, le guide
    hud/                   la barre, le menu, le rail du temps
    frugal/                le dessin de Frugal, ses yeux, l’IA obscure, son panneau, son moteur
    pingu/                 le dessin articulé de Pingu et ses humeurs
    jeu/                   le moteur du jeu de plateformes et la manette tactile
    intro/                 l’ouverture (terminal, voyage, rencontre)
    final/                 la révélation et le générique
    gl/                    les shaders
    son/                   les sons, synthétisés dans le navigateur
    etat.svelte.ts         l’état de la visite (salle, souvenirs réparés, réglages)
    enquete.svelte.ts      l’enquête : indices, vérifications, réparations
    commandes.ts           les gestes partagés par la barre, le menu et le clavier
    horloge.ts             la seule boucle d’animation du site
  service-worker/          le cache hors ligne
static/                    icônes et manifeste d’installation
docs/
  direction-artistique.md  les choix visuels, salle par salle
  defis.md                 chaque défi, ses exigences, où elles sont tenues
  anomalies.md             la solution de l’enquête (à lire après avoir joué)
```

Pour changer un texte, une fiche ou une source, tout est dans `src/lib/donnees/`. L’équipe se complète dans `src/lib/donnees/equipe.ts`.

## Les défis

Chaque défi se joue dans la page du musée. Le tableau détaillé est dans [docs/defis.md](docs/defis.md).

### Sujet national : le musée des réussites de l’Humanité, 2006 → 2046

- **Ce que demande le sujet.** En tapant n’importe quoi dans le prompt d’une obscure IA, on est projeté en 2046. De retour en 2026, il faut construire un musée des réussites de l’Humanité, de 2006 à 2046, ouvert au plus grand nombre, alors que les souvenirs du futur s’effacent.
- **Où c’est.** Tout le site. L’ouverture est un terminal où l’on tape ce qu’on veut ; le couloir compte huit salles, de 2006 à 2046.
- **Vérifier.** Ouvrir `/`. Le bouton « Passer l’intro » mène directement au couloir. Le menu donne accès à chaque salle.

### Le pingouin prend la page (KPS)

- **Ce que demande l’énoncé.** Un mini-jeu dans la page du défi principal, où les éléments HTML servent au jeu, avec Pingu, la mascotte de KPS.
- **Où c’est.** Pingu marche sur la page du musée. On le pilote à tout moment : les titres, les cartels et les boutons deviennent ses plateformes. Quand il se pose sur une œuvre abîmée, elle grésille.
- **Vérifier.** Ouvrir `/#entree` et appuyer sur `J`, ou cliquer sur « Jouer ». Flèches pour marcher, Espace pour sauter, Échap pour quitter. Toutes ses humeurs sont sur `/pingu`.

### Frugal AI

- **Ce que demande l’énoncé.** Un assistant intégré à l’application, qui fonctionne en ligne et hors ligne, avec ses mesures (temps de réponse, mémoire, taille).
- **Où c’est.** Frugal est en bas à droite de chaque salle. Son moteur (`src/lib/frugal/moteur.ts`) est un index plein texte des fiches, écrit à la main, sans bibliothèque. L’index pèse environ 16 Ko et la réponse arrive en moins d’une milliseconde, sans réseau. En ligne, Frugal peut aussi demander à un modèle de langage par le serveur (voir « Le moteur distant de Frugal ») ; hors ligne ou en cas de souci, ses archives répondent seules.
- **Vérifier.** Ouvrir `/#salle-5` et écrire dans le champ « Une question sur le musée ? ». Son panneau affiche son poids et le temps de chaque réponse. Le bouton « Mesurer sur cet appareil » de `/a-propos#frugal` refait la mesure. Pour l’essai hors ligne : `npm run build && npm run preview`, visiter une fois, couper le réseau, recharger.

### Bug dans la matrice

- **Ce que demande l’énoncé.** Des anomalies discrètes à trouver, des indices, et un document qui les inventorie.
- **Où c’est.** Un souvenir abîmé par salle, huit en tout. Frugal donne trois indices par salle. Les données sont dans `src/lib/donnees/anomalies.ts`.
- **Vérifier.** Ouvrir `/#salle-1`, appuyer sur `L` pour sortir la loupe, cliquer sur le détail qui cloche.
- **La solution.** [docs/anomalies.md](docs/anomalies.md) décrit les huit anomalies une par une. À lire après avoir joué.

### Prends tes ailes

- **Ce que demande l’énoncé.** Le site ne doit pas utiliser plus de 300 Mo de mémoire pendant la visite. Les techniques employées sont notées.
- **Où c’est.** Une seule dépendance d’exécution (Three.js, chargée à la demande, objets construits en code), aucune image ni fichier audio dans les salles, chargement à la demande, shaders plafonnés et mis en pause hors écran, une seule boucle d’animation.
- **Vérifier.** Ouvrir `/a-propos#sobriete` : les techniques et le tableau de mesures. Les valeurs relevées (127 Mo au plus haut pour l’onglet, visite complète) et la méthode sont dans `MESURES`, fichier `src/lib/donnees/equipe.ts`.

### TELEVORA

- **Ce que demande l’énoncé.** Un film de 30 secondes en 3D, au format MP4.
- **Où c’est.** La salle de projection est au bout du couloir, après la fin de l’histoire.
- **Vérifier.** Ouvrir `/#generique`.

## Le moteur distant de Frugal

Frugal fonctionne sans serveur. Quand le site tourne avec un serveur (Vercel) et qu’une clé est fournie, `POST /api/frugal` interroge en plus un modèle de langage, côté serveur. Le code est dans `src/lib/server/moteur.ts`, les routes dans `src/routes/api/frugal/` et `src/routes/api/obscure/`.

- **La clé.** Variable d’environnement `ANTHROPIC_API_KEY`, déclarée dans `src/env.ts` et lue seulement par le serveur. Elle n’apparaît jamais dans le code envoyé au navigateur. `FRUGAL_MODELE` permet de changer de modèle (par défaut le plus petit de la gamme, rapide et sobre).
- **Ce que le modèle reçoit.** Une consigne courte dans la voix de Frugal (tutoiement, deux à quatre phrases), les 25 cartels résumés, la salle où se trouve le visiteur. Il cite les cartels par leur identifiant ; le serveur les transforme en liens et ajoute les sources des fiches.
- **Ce qui reste local.** Les intentions reconnues (bonjour, qui es-tu, que faire ici, l’IA obscure) et les demandes d’indice gardent leurs réponses écrites : elles portent l’histoire et ne dévoilent rien de la fin.
- **Garde-fous.** Huit questions par minute et par adresse, 400 caractères par question, réponse coupée à 8 secondes.
- **Repli.** Sans clé, en cas d’erreur, de refus ou de lenteur, la route répond `204` et le navigateur retombe en silence sur ses archives locales. Hors ligne, il ne demande même pas.

Le contrat :

- **Requête.** `POST /api/frugal`, en JSON : `{ "question": "…", "contexte": { "ere": "e2014", "oeuvre": "philae", "horsLigne": false, "repares": 3 } }`.
- **Réponse.** `200`, en JSON : `{ "texte": "…", "sources": [{ "titre": "…", "editeur": "…", "url": "https://…" }], "oeuvres": ["philae"], "expression": "parle", "confiance": 0.9 }`.
- **Refus.** Tout autre statut, un JSON sans `texte`, ou une attente de plus de 9 secondes : les archives locales répondent, sans message d’erreur.

En local, la clé va dans un fichier `.env` (ignoré par git). En ligne, dans les variables d’environnement de l’hébergeur. Le moteur distant demande un déploiement avec serveur : pas `ADAPTER=static`.

Pour essayer :

```bash
curl -i -X POST http://localhost:5173/api/frugal \
  -H 'content-type: application/json' \
  -d '{"question":"Pourquoi Philae est important ?","contexte":{"horsLigne":false,"repares":0}}'
```

`/api/obscure` donne de la même façon une voix à l’IA obscure. Aucun composant ne l’appelle encore : ses répliques sont écrites d’avance.
## Ajouter le film TELEVORA

1. Déposer le film dans `static/video/televora.mp4` (MP4, 1080p au moins).
2. Si le film a des sous-titres, les déposer dans `static/video/televora.vtt`.
3. Dans `src/lib/donnees/generique.ts`, passer `FILM.disponible` à `true`. `FILM.affiche` peut recevoir le chemin d’une image fixe, montrée avant la lecture.

Le film n’est chargé que lorsque le visiteur lance la lecture.

## Usage de l’IA

Une partie du code, des textes et des dessins a été produite avec l’aide d’assistants d’IA générative, puis relue, vérifiée et corrigée par l’équipe. Les faits ont été vérifiés sur les sources citées sous chaque fiche. La même déclaration figure sur la page `/a-propos#ia`.

## Licence

Le code est publié sous licence MIT : voir [LICENSE](LICENSE).

Les couleurs des fenêtres de 2006 et les boutons de titre (`static/xp/`) viennent du thème XP de la bibliothèque libre [XP.css](https://github.com/botoxparty/XP.css), sous licence MIT (`static/xp/LICENCE-xp-css.txt`).

Les polices sont sous licence SIL Open Font License 1.1 et servies depuis le site. Leur liste et leurs auteurs sont sur la page `/a-propos#credits`. Pingu est la mascotte de l’association KPS (Kernel Panic Systems, ESIEA Paris), redessinée pour ce site.
