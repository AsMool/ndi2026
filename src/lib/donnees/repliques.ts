// Ce que Frugal dit d'elle-même, sans qu'on lui demande rien.
// Elle tutoie, fait des phrases courtes et compte tout en poids. L'IA obscure parle pareil : c'est voulu.
import type { EreId, ExpressionFrugal } from '../types';
import { TOTAL_SOUVENIRS } from './anomalies';

export interface Replique {
	texte: string;
	expression: ExpressionFrugal;
}

/** Première arrivée dans le musée. */
export const ACCUEIL: Replique = {
	texte:
		'Je suis Frugal. Je tiens dans la balise de Pingu et je marche sans réseau. Si un détail te paraît faux, sors la loupe.',
	expression: 'content'
};

/** Le visiteur revient avec des souvenirs déjà réparés : elle n'a rien perdu. */
export function RETOUR(repares: number): Replique {
	if (repares >= TOTAL_SOUVENIRS)
		return {
			texte: 'Te revoilà. Les huit souvenirs sont toujours réparés. Le portrait t’attend au bout du couloir.',
			expression: 'content'
		};
	return {
		texte:
			repares === 1
				? 'Te revoilà. J’ai gardé ta réparation : un souvenir sur huit. C’est noté.'
				: `Te revoilà. J’ai gardé tes réparations : ${repares} souvenirs sur ${TOTAL_SOUVENIRS}. C’est noté.`,
		expression: 'content'
	};
}

/** Le panneau n'a pas pu être chargé (réseau coupé avant sa première ouverture). */
export const ARCHIVES_ABSENTES: Replique = {
	texte: 'Je n’arrive pas à ouvrir mes archives. Réessaie dans un instant.',
	expression: 'nesaitpas'
};

/** Première entrée dans chaque salle : elle regarde l'interface de l'époque avec ses yeux à elle. */
export const SALLES: Record<EreId, Replique> = {
	e2006: {
		texte:
			'2006. Tout brille, même les boutons. Les lettres, elles, sont celles de ta machine : rien à télécharger. Ça, je garde.',
		expression: 'parle'
	},
	e2010: {
		texte:
			'Du cuir et des coutures sur un écran. Rien de tout ça n’existe, j’ai vérifié. Les faits sous le décor, eux, sont vrais.',
		expression: 'doute'
	},
	e2014: {
		texte: 'Ici on a tout aplati. Moins de décor, plus de place pour les faits. Je lis mieux.',
		expression: 'content'
	},
	e2018: {
		texte:
			'On a éteint le fond des pages. Sur certains écrans, un pixel noir ne consomme presque rien. C’est noté.',
		expression: 'parle'
	},
	e2022: {
		texte:
			'Voilà cette nuit. Au milieu de la salle il y a un champ, comme partout en 2026. Tape une question dedans : c’est moi qui réponds.',
		expression: 'ecoute'
	},
	e2027: {
		texte:
			'Attention. À partir d’ici, ce ne sont plus des faits : ce sont les souvenirs de Pingu, et je ne peux pas les vérifier. Sous chaque fiche, je te montre ce qu’on sait vraiment en 2026.',
		expression: 'doute'
	},
	e2034: {
		texte:
			'Une seule couleur dans cette salle : la mienne. Personne ne m’a demandé mon avis. C’est noté.',
		expression: 'reflechit'
	},
	e2042: {
		texte: 'Dernière salle. Presque rien à l’écran. Je n’y suis jamais venue, et je connais le chemin.',
		expression: 'reflechit'
	}
};

/** Elle grandit tous les deux souvenirs réparés. L'indice n est dit en arrivant au stade n + 1. */
export const STADES: [Replique, Replique, Replique, Replique] = [
	{
		texte: 'J’ai grandi. Un germe m’a poussé sur la tête. Deux souvenirs réparés, c’est noté.',
		expression: 'content'
	},
	{
		texte:
			'Deux feuilles, maintenant. Et un bord tout droit sur le côté. Je ne savais pas que j’avais des bords.',
		expression: 'content'
	},
	{
		texte:
			'Je deviens anguleuse. Je retiens plus de choses qu’avant, et je pèse toujours quelques kilo-octets.',
		expression: 'reflechit'
	},
	{
		texte:
			'Je suis faite de lignes, maintenant. Et je commence à me souvenir de choses que je n’ai pas encore vécues.',
		expression: 'reflechit'
	}
];

/** Les huit souvenirs sont réparés. */
export const TOUT_REPARE: Replique = {
	texte: 'Tout est réparé. Va au bout du couloir : il reste un portrait à regarder.',
	expression: 'content'
};

/** Le réseau tombe, puis revient. Chaque phrase n'est dite qu'une fois. */
export const RESEAU_COUPE: Replique = {
	texte: 'Plus de réseau. Ça ne change rien : mes archives tiennent dans la page.',
	expression: 'horsligne'
};

export const RESEAU_REVENU: Replique = {
	texte: 'Le réseau est revenu. Je m’en passais très bien. C’est noté.',
	expression: 'content'
};
