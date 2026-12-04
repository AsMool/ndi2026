// Le générique, tout au bout du couloir : le film du défi TELEVORA et les défis relevés.

/**
 * Le film de 30 secondes en 3D produit par l'équipe.
 * Quand il est livré : déposer le fichier et ses sous-titres dans static/video/, puis passer `disponible` à true.
 */
export const FILM = {
	disponible: false,
	src: '/video/televora.mp4',
	/** Image fixe affichée avant la lecture (chemin depuis static/). Vide : le navigateur montre un fond noir. */
	affiche: '',
	soustitres: '/video/televora.vtt',
	titre: 'Mémoire vive, le film de la nuit',
	/** En secondes. */
	duree: 30
};

/** Gestes qui se font dans la page ; les autres accès sont de simples liens. */
export type GesteDefi = 'jeu' | 'frugal' | 'loupe';

export interface Defi {
	id: string;
	nom: string;
	texte: string;
	geste?: { libelle: string; action: GesteDefi };
	lien?: { libelle: string; href: string };
}

/** Mêmes textes et mêmes cibles que le menu : un défi se retrouve au même endroit, d'où qu'on vienne. */
export const DEFIS: Defi[] = [
	{
		id: 'pingouin',
		nom: 'Le pingouin prend la page',
		texte: 'Défi de KPS, à l’ESIEA. Pilotez Pingu : les titres et les cartels deviennent ses plateformes.',
		geste: { libelle: 'Jouer avec Pingu', action: 'jeu' },
		lien: { libelle: 'L’atelier de Pingu', href: '/pingu' }
	},
	{
		id: 'frugal',
		nom: 'Frugal AI',
		texte: 'Frugal pèse quelques kilo-octets et répond sans réseau. Posez-lui une question.',
		geste: { libelle: 'Parler à Frugal', action: 'frugal' }
	},
	{
		id: 'bug',
		nom: 'Bug dans la matrice',
		texte: 'Un détail cloche dans chaque salle. Sortez la loupe, cliquez dessus : Frugal vérifie et répare.',
		geste: { libelle: 'Sortir la loupe', action: 'loupe' }
	},
	{
		id: 'ailes',
		nom: 'Prends tes ailes',
		texte: 'Le défi de la sobriété : toute la visite tient dans moins de 300 Mo de mémoire.',
		lien: { libelle: 'Voir comment', href: '/a-propos#sobriete' }
	}
];
