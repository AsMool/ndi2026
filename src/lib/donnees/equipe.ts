// L'équipe et les mesures affichées sur la page À propos. Ce fichier est fait pour être complété à la main.

export interface Membre {
	nom: string;
	/** Laisser vide si le rôle n'est pas à afficher. */
	role: string;
}

export const EQUIPE: { nom: string; membres: Membre[] } = {
	nom: 'Équipe 1',
	membres: [{ nom: 'AsMool', role: '' }]
};

export interface Mesure {
	quoi: string;
	/** null tant que la mesure n'a pas été faite : la page affiche « à mesurer ». */
	valeur: string | null;
	comment: string;
}

/**
 * Mesures du défi « Prends tes ailes » (300 Mo de mémoire au plus pendant la visite).
 * Remplacer chaque null par la valeur relevée, par exemple '142 Mo'.
 */
export const MESURES: Mesure[] = [
	{
		quoi: 'Mémoire de l’onglet, visite complète',
		valeur: null,
		comment:
			'Gestionnaire de tâches du navigateur, colonne « Empreinte mémoire », après l’ouverture, les huit salles et la fin. Limite du défi : 300 Mo.'
	},
	{
		quoi: 'Mémoire de l’onglet, version calme',
		valeur: null,
		comment: 'Même relevé, version calme activée dans le menu.'
	},
	{
		quoi: 'Tas JavaScript au plus haut',
		valeur: null,
		comment: 'Outils de développement, onglet Mémoire, pendant le jeu avec Pingu.'
	},
	{
		quoi: 'Poids transféré à l’arrivée',
		valeur: null,
		comment: 'Outils de développement, onglet Réseau, cache vidé, site construit et compressé.'
	},
	{
		quoi: 'Poids transféré, visite complète',
		valeur: null,
		comment: 'Même relevé, après l’ouverture, les huit salles, Frugal et la fin.'
	}
];
