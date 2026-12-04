# Mémoire vive

Le musée des réussites de l’Humanité, de 2006 à 2046. C’est le site de l’Équipe 1 pour la Nuit de l’Info 2026.

**Le site en ligne : https://ndi2026-theta.vercel.app**

## L’idée en deux mots

Cette nuit, on avait le sujet national (le musée des réussites de l’Humanité) et une liste de défis annexes. Plutôt que de faire six petits projets dans leur coin, on a choisi des défis qui pouvaient tous rentrer dans **une seule histoire**. Chaque défi est un morceau de cette histoire, et tout se passe sur la même page.

## L’histoire (le lore)

1. **2026.** Pingu, le pingouin de KPS, s’ennuie dans sa base en Antarctique. Il tape n’importe quoi dans le prompt d’une IA inconnue… et se retrouve projeté en **2046**.
2. **2046.** Il rencontre une **IA obscure**, immense et calme, qui a aidé l’humanité à bien vivre malgré le manque de ressources. Le voyage est instable, Pingu est renvoyé chez lui.
3. **Le cadeau.** Avant qu’il parte, l’IA glisse dans sa balise GPS une toute petite IA hors ligne de quelques kilo-octets : **Frugal**. Une graine qui grandit avec ce qu’on lui apprend.
4. **La mission.** « Montre-leur. S’ils ne rêvent pas de ce futur, il n’arrivera pas. » Revenu en 2026, Pingu construit un musée de 2006 à 2046 en une nuit, pendant que ses souvenirs du futur s’effacent.
5. **La fin.** Quand on a réparé tous les souvenirs, on comprend que l’IA obscure de 2046, c’est **Frugal, vingt ans plus tard**.

## Comment les défis rentrent dans l’histoire

| Défi | Son rôle dans l’histoire | Son README |
|---|---|---|
| Sujet national : le musée 2006 → 2046 | Le musée que Pingu construit, salle par salle, une époque du web à chaque fois | [docs/defis/sujet-national.md](docs/defis/sujet-national.md) |
| Le pingouin prend la page (KPS) | Pingu est le héros. On le pilote directement sur la page du musée | [docs/defis/pingouin.md](docs/defis/pingouin.md) |
| Frugal AI | Frugal est le guide du musée. Il marche même sans internet | [docs/defis/frugal-ai.md](docs/defis/frugal-ai.md) |
| Bug dans la matrice | Les anomalies, ce sont les souvenirs abîmés de Pingu. On les retrouve et Frugal les répare | [docs/defis/bug-dans-la-matrice.md](docs/defis/bug-dans-la-matrice.md) |
| Prends tes ailes (moins de 300 Mo) | Un futur sobre, donc un site sobre : on reste bien sous les 300 Mo | [docs/defis/prends-tes-ailes.md](docs/defis/prends-tes-ailes.md) |
| TELEVORA (film 3D de 30 s) | Le film qui raconte l’histoire, projeté au bout du musée | [docs/defis/televora.md](docs/defis/televora.md) |

En gros : Pingu (le jeu) se balade dans le musée (le sujet), guidé par Frugal (l’IA frugale), en réparant ses souvenirs (les bugs), dans un site léger comme le futur qu’il veut montrer (Red Bull), et le film résume tout (TELEVORA). Si on enlève un défi, l’histoire a un trou.

## Le parcours en bref

- Ça commence sur le terminal de Pingu, où on tape ce qu’on veut.
- Ensuite on voyage dans sa mémoire, en 3D, à travers les époques. Chaque époque a le look du web de son année : web brillant de 2006, faux cuir, tout à plat, mode sombre, puis un futur de plus en plus sobre.
- Dans chaque salle, un souvenir est abîmé. On le cherche avec la loupe, Frugal vérifie et répare.
- Les salles de 2006 à 2022 parlent de faits réels, avec leurs sources. Les salles du futur sont de la fiction, et c’est écrit clairement.
- Tout marche au clavier, et après une première visite, le site marche sans réseau.

## Lancer le projet

Il faut Node.js 22.17 ou plus récent.

```bash
npm install        # installe les outils
npm run dev        # lance le site sur http://localhost:5173
npm run build      # construit le site
npm run preview    # sert le site construit sur http://localhost:4173
npm run check      # vérifie les types
```

Pour un site 100 % statique (sans serveur) : `ADAPTER=static npm run build`, le site sort dans `build/`. Dans ce cas, Frugal répond uniquement avec ses archives locales, et ça marche très bien.

## Où sont les choses

```
src/
  routes/          les pages : le musée (/), à propos, l’atelier de Pingu (/pingu), la version à lire (/histoire)
  lib/
    donnees/       tout le contenu : salles, fiches, souvenirs abîmés, textes, équipe
    musee/         le couloir, les fiches, les décors, Pingu compagnon
    monde/         le monde en 3D
    frugal/        Frugal : son dessin, son panneau, son moteur
    pingu/         le dessin de Pingu et ses humeurs
    jeu/           le jeu de plateformes
    intro/         l’ouverture (terminal, voyage, rencontre)
    final/         la révélation et le générique
  service-worker/  le cache pour marcher hors ligne
docs/
  defis/           un README par défi
  anomalies.md     la solution de l’enquête (à lire après avoir joué)
  direction-artistique.md  les choix visuels, époque par époque
```

Pour changer un texte ou une fiche, tout est dans `src/lib/donnees/`.

## Usage de l’IA

Une partie du code, des textes et des dessins a été faite avec l’aide d’assistants d’IA générative, puis relue, vérifiée et corrigée par l’équipe. Les faits sont vérifiés sur les sources citées sous chaque fiche. La même déclaration est sur la page `/a-propos#ia`.

## Licence

Le code est sous licence MIT : voir [LICENSE](LICENSE).

Les couleurs des fenêtres de 2006 viennent de [XP.css](https://github.com/botoxparty/XP.css) (licence MIT, `static/xp/LICENCE-xp-css.txt`). Les polices sont sous licence SIL Open Font License 1.1, la liste est sur `/a-propos#credits`. Pingu est la mascotte de l’association KPS (Kernel Panic Systems, ESIEA Paris), redessinée pour ce site.
