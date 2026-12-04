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
		valeur: '127 Mo au plus haut',
		comment:
			'Mémoire privée du processus de l’onglet (ce que montre la colonne « Empreinte mémoire » du gestionnaire de tâches du navigateur), relevée par script à chaque étape : ouverture, huit salles, jeu, Frugal, révélation, générique. Chromium, fenêtre de 1440 × 900, rendu logiciel. Limite du défi : 300 Mo.'
	},
	{
		quoi: 'Mémoire de l’onglet, version calme',
		valeur: '120 Mo au plus haut',
		comment: 'Même parcours, même relevé, version calme activée.'
	},
	{
		quoi: 'Processus graphique du navigateur',
		valeur: '67 Mo au plus haut',
		comment:
			'Même relevé sur le processus qui dessine les fonds animés et le couloir en trois dimensions, parcouru d’un bout à l’autre. Il est partagé entre tous les onglets.'
	},
	{
		quoi: 'Tas JavaScript au plus haut',
		valeur: '12,4 Mo',
		comment: 'Mémoire utilisée par les scripts de la page, lue dans les outils du navigateur pendant le même parcours.'
	},
	{
		quoi: 'Poids transféré à l’arrivée',
		valeur: '658 Ko',
		comment: 'Somme des fichiers reçus au premier chargement, cache vide, site construit : page, styles, scripts, polices de l’ouverture.'
	},
	{
		quoi: 'Poids transféré, visite complète',
		valeur: '1,1 Mo',
		comment: 'Même somme après les huit salles, Frugal et la fin : s’ajoutent les polices de chaque époque et les morceaux chargés à la demande.'
	}
];
