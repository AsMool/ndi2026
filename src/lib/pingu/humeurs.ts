import type { ActionPingu, Humeur } from '../types';

/**
 * La pose de Pingu : une vingtaine de nombres. Chaque humeur donne une cible,
 * et des ressorts y amènent la pose courante. Rien ne saute d'un état à l'autre.
 */
export interface Pose {
	/** Tête : décalage, inclinaison, rotation façon trois quarts (-1 gauche, 1 droite). */
	tx: number;
	ty: number;
	tr: number;
	tourne: number;
	/** Corps : penché (degrés), écrasement, saut, bascule complète (glissade). */
	pen: number;
	sx: number;
	sy: number;
	by: number;
	rot: number;
	/** Ailes : angle d'ouverture en degrés. */
	ag: number;
	ad: number;
	/** Yeux, gauche puis droit : sommet de la paupière haute, de la basse, demi-largeur, inclinaison. */
	ghG: number;
	gbG: number;
	gwG: number;
	grG: number;
	ghD: number;
	gbD: number;
	gwD: number;
	grD: number;
	/** Pupilles : rayon et direction du regard. */
	pup: number;
	gx: number;
	gy: number;
	/** Bec : ouverture 0..1 et inclinaison. */
	bec: number;
	becr: number;
	/** Pieds levés. */
	pg: number;
	pd: number;
	/** Yeux spéciaux (0..1) : étoiles, croix, chevrons, spirales. */
	aEtoile: number;
	aCroix: number;
	aChevron: number;
	aSpirale: number;
}

export const REPOS: Pose = {
	tx: 0,
	ty: 0,
	tr: 0,
	tourne: 0,
	pen: 0,
	sx: 1,
	sy: 1,
	by: 0,
	rot: 0,
	ag: 0,
	ad: 0,
	ghG: -6.5,
	gbG: -6.5,
	gwG: 8.4,
	grG: 0,
	ghD: -6.5,
	gbD: -6.5,
	gwD: 8.4,
	grD: 0,
	pup: 0,
	gx: 0,
	gy: 0,
	bec: 0,
	becr: 0,
	pg: 0,
	pd: 0,
	aEtoile: 0,
	aCroix: 0,
	aChevron: 0,
	aSpirale: 0
};

export type Effet =
	| 'zzz'
	| 'goutte'
	| 'eclats'
	| 'exclam'
	| 'interro'
	| 'larmes'
	| 'etoiles'
	| 'souffle'
	| 'efface';

export type Geste =
	| 'cligne'
	| 'bond'
	| 'baille'
	| 'gauche'
	| 'droite'
	| 'tapepied'
	| 'hausse'
	| 'non'
	| 'oui'
	| 'frisson'
	| 'soupir'
	| 'sursaut'
	| 'salue'
	| 'secoue'
	| 'bat'
	| 'rire'
	| 'penche'
	| 'pointe'
	| 'tape';

export interface DefHumeur {
	pose: Partial<Pose>;
	/** Amplitude et vitesse de la respiration. */
	souffle: number;
	rythme: number;
	/** Tremblement continu (froid, peur). */
	tremble?: number;
	/** Balancement lent du corps. */
	berce?: number;
	effets?: Effet[];
	/** Gestes spontanés et délai moyen entre deux gestes, en secondes. */
	gestes: Geste[];
	delai: number;
	/** Les yeux suivent le regard demandé (curseur). */
	suit: number;
}

const yeux = (h: number, b: number, w = 8.4, r = 0): Partial<Pose> => ({
	ghG: h,
	gbG: b,
	gwG: w,
	grG: r,
	ghD: h,
	gbD: b,
	gwD: w,
	grD: r
});

export const HUMEURS: Record<Humeur, DefHumeur> = {
	content: {
		pose: {},
		souffle: 1,
		rythme: 1,
		gestes: ['cligne', 'cligne', 'penche', 'gauche', 'droite', 'bond'],
		delai: 4.5,
		suit: 0.6
	},
	ennui: {
		pose: { ...yeux(-0.6, 4.2, 8.6), pup: 2.3, gy: 1.4, ty: 3, tr: 5, ag: -3, ad: -3, sy: 0.97 },
		souffle: 1.5,
		rythme: 0.6,
		gestes: ['soupir', 'tapepied', 'gauche', 'droite', 'baille', 'cligne'],
		delai: 3.2,
		suit: 0.15
	},
	curieux: {
		pose: { ...yeux(-7.4, 6.6, 7.6), pup: 3, ty: -2, tr: -7, pen: 4, ag: 6, ad: 2 },
		souffle: 0.8,
		rythme: 1.2,
		gestes: ['penche', 'cligne', 'gauche', 'droite', 'oui'],
		delai: 2.8,
		suit: 1
	},
	emerveille: {
		pose: {
			...yeux(-9, 8.4, 8.8),
			aEtoile: 1,
			bec: 0.55,
			ty: -4,
			ag: 34,
			ad: 34,
			sy: 1.04,
			sx: 0.98
		},
		souffle: 1.2,
		rythme: 1.6,
		effets: ['eclats'],
		gestes: ['bond', 'bat', 'cligne'],
		delai: 2.2,
		suit: 0.8
	},
	concentre: {
		pose: { ...yeux(-2.4, 4.4, 8.2, 13), pup: 2.5, gy: 1, ty: 2, pen: 5, ag: -4, ad: -4 },
		souffle: 0.5,
		rythme: 0.9,
		gestes: ['cligne', 'oui'],
		delai: 5,
		suit: 0.9
	},
	inquiet: {
		pose: { ...yeux(-8, 6, 7.4, -13), pup: 1.8, ty: 1, ag: -6, ad: -6, sx: 0.97 },
		souffle: 1.3,
		rythme: 2,
		tremble: 0.5,
		effets: ['goutte'],
		gestes: ['gauche', 'droite', 'gauche', 'frisson', 'cligne'],
		delai: 1.6,
		suit: 0.3
	},
	panique: {
		pose: { aChevron: 1, bec: 0.75, ty: -3, ag: 70, ad: 70, sy: 1.05 },
		souffle: 1.6,
		rythme: 3.2,
		tremble: 1.3,
		effets: ['goutte', 'exclam'],
		gestes: ['bat', 'bat', 'bond', 'non'],
		delai: 0.7,
		suit: 0
	},
	fier: {
		pose: { ...yeux(-7.5, -7.5, 9), ty: -5, tr: -3, sx: 1.06, sy: 1.03, ag: 14, ad: 14 },
		souffle: 1.6,
		rythme: 0.7,
		effets: ['eclats'],
		gestes: ['oui', 'cligne', 'bond'],
		delai: 3.5,
		suit: 0.2
	},
	malicieux: {
		pose: {
			ghG: -6.5,
			gbG: -6.5,
			gwG: 8.4,
			grG: 0,
			ghD: -3.4,
			gbD: 5,
			gwD: 8,
			grD: 10,
			pup: 2.6,
			gx: 2.6,
			tr: 8,
			becr: 7,
			ag: 4,
			ad: 26
		},
		souffle: 0.9,
		rythme: 1,
		gestes: ['rire', 'cligne', 'hausse', 'penche'],
		delai: 3,
		suit: 0.4
	},
	fatigue: {
		pose: { ...yeux(1.2, 6.4, 8.4, -9), pup: 2, gy: 2.4, ty: 5, tr: 6, ag: -6, ad: -6, sy: 0.95 },
		souffle: 1.8,
		rythme: 0.5,
		berce: 3,
		gestes: ['baille', 'cligne', 'cligne', 'soupir'],
		delai: 3.4,
		suit: 0.1
	},
	dort: {
		pose: { ...yeux(4.6, 4.6, 8.2), ty: 7, tr: 11, ag: -7, ad: -7, sy: 0.94, sx: 1.03 },
		souffle: 2.6,
		rythme: 0.38,
		effets: ['zzz'],
		gestes: ['frisson'],
		delai: 9,
		suit: 0
	},
	nostalgique: {
		pose: { ...yeux(-5.4, 4.6, 8.2, -5), pup: 2.7, gx: -2.2, gy: -2.6, ty: -1, tr: -6 },
		souffle: 1.4,
		rythme: 0.55,
		berce: 2.4,
		gestes: ['soupir', 'cligne', 'penche'],
		delai: 4.5,
		suit: 0.1
	},
	triste: {
		pose: { ...yeux(-3, 6.8, 8, -17), pup: 2.5, gy: 2.6, ty: 6, tr: 4, ag: -8, ad: -8, sy: 0.95 },
		souffle: 1.2,
		rythme: 0.6,
		effets: ['larmes'],
		gestes: ['soupir', 'cligne', 'non'],
		delai: 4,
		suit: 0.1
	},
	emu: {
		pose: { ...yeux(-7, -7, 8.8, -4), ty: -1, tr: -4, ag: -9, ad: -9, bec: 0.2 },
		souffle: 1.7,
		rythme: 0.9,
		effets: ['larmes', 'eclats'],
		gestes: ['oui', 'frisson', 'cligne'],
		delai: 3,
		suit: 0.3
	},
	surpris: {
		pose: {
			...yeux(-10.5, 9.5, 7),
			pup: 1.6,
			bec: 0.85,
			ty: -5,
			ag: 48,
			ad: 48,
			sy: 1.08,
			sx: 0.95
		},
		souffle: 0.6,
		rythme: 2,
		effets: ['exclam'],
		gestes: ['cligne', 'sursaut'],
		delai: 2.4,
		suit: 0.9
	},
	etourdi: {
		pose: { aSpirale: 1, bec: 0.3, ty: 3, ag: -4, ad: -4 },
		souffle: 1,
		rythme: 0.8,
		berce: 9,
		effets: ['etoiles'],
		gestes: ['non'],
		delai: 3,
		suit: 0
	},
	oubli: {
		pose: { ...yeux(-4.6, 4.6, 5.6), ty: 2, tr: 9, ag: -5, ad: -5 },
		souffle: 0.7,
		rythme: 0.7,
		tremble: 0.25,
		effets: ['interro', 'efface'],
		gestes: ['gauche', 'droite', 'penche', 'cligne'],
		delai: 2.4,
		suit: 0
	},
	rit: {
		pose: { ...yeux(-7.4, -7.4, 7.6), bec: 0.6, ty: -2, ag: 18, ad: 18 },
		souffle: 1,
		rythme: 2.4,
		gestes: ['rire', 'rire', 'bond'],
		delai: 1,
		suit: 0.2
	},
	froid: {
		pose: { ...yeux(-2, 2.6, 8, 12), ty: 3, ag: -10, ad: -10, sx: 0.95, sy: 0.97 },
		souffle: 1,
		rythme: 1.6,
		tremble: 1.1,
		effets: ['souffle'],
		gestes: ['frisson', 'frisson', 'tapepied'],
		delai: 1.8,
		suit: 0.1
	},
	doute: {
		pose: {
			ghG: -7.6,
			gbG: 6.4,
			gwG: 8,
			grG: 0,
			ghD: -2.6,
			gbD: 4,
			gwD: 7.6,
			grD: 8,
			pup: 2.5,
			tr: 10,
			ty: 1,
			ad: 20
		},
		souffle: 0.9,
		rythme: 0.9,
		effets: ['interro'],
		gestes: ['penche', 'cligne', 'hausse'],
		delai: 3,
		suit: 0.7
	}
};

/** Libellé lisible de chaque humeur, pour l'accessibilité et la galerie. */
export const NOM_HUMEUR: Record<Humeur, string> = {
	content: 'content',
	ennui: 'il s’ennuie',
	curieux: 'curieux',
	emerveille: 'émerveillé',
	concentre: 'concentré',
	inquiet: 'inquiet',
	panique: 'paniqué',
	fier: 'fier',
	malicieux: 'malicieux',
	fatigue: 'fatigué',
	dort: 'endormi',
	nostalgique: 'nostalgique',
	triste: 'triste',
	emu: 'ému',
	surpris: 'surpris',
	etourdi: 'étourdi',
	oubli: 'il oublie',
	rit: 'il rit',
	froid: 'il a froid',
	doute: 'il doute'
};

export const NOM_ACTION: Record<ActionPingu, string> = {
	repos: 'immobile',
	marche: 'il marche',
	court: 'il court',
	saut: 'il saute',
	chute: 'il tombe',
	atterrit: 'il se pose',
	glisse: 'il glisse sur le ventre',
	rebond: 'il rebondit',
	secoue: 'il secoue la neige',
	salue: 'il salue',
	pointe: 'il montre du doigt',
	tape: 'il tape au clavier'
};

/** Durée de chaque geste en secondes. */
export const DUREE_GESTE: Record<Geste, number> = {
	cligne: 0.22,
	bond: 0.5,
	baille: 2.2,
	gauche: 1.1,
	droite: 1.1,
	tapepied: 0.9,
	hausse: 0.7,
	non: 0.8,
	oui: 0.7,
	frisson: 0.5,
	soupir: 1.5,
	sursaut: 0.4,
	salue: 1.4,
	secoue: 0.8,
	bat: 0.6,
	rire: 0.9,
	penche: 1.4,
	pointe: 1.6,
	tape: 0.5
};

const cloche = (t: number) => Math.sin(Math.PI * t);
const entree = (t: number, a = 0.2) => Math.min(1, t / a) * Math.min(1, (1 - t) / a);

/** Ce qu'un geste ajoute à la pose, pour t allant de 0 à 1. */
export function ajouterGeste(g: Geste, t: number, p: Pose, cote: 1 | -1): void {
	const c = cloche(t);
	const e = entree(t);
	switch (g) {
		case 'cligne': {
			// Yeux ouverts : ils se ferment. Yeux déjà fermés : ils se plissent.
			const mG = (p.ghG + p.gbG) / 2;
			const mD = (p.ghD + p.gbD) / 2;
			p.ghG += (mG + 1.2 - p.ghG) * c;
			p.gbG += (mG + 1.2 - p.gbG) * c;
			p.ghD += (mD + 1.2 - p.ghD) * c;
			p.gbD += (mD + 1.2 - p.gbD) * c;
			p.pup *= 1 - c;
			break;
		}
		case 'bond':
			p.by -= c * 15;
			p.sy += Math.sin(Math.PI * 2 * t) * -0.07 + c * 0.05;
			p.sx -= c * 0.04;
			p.ag += c * 30;
			p.ad += c * 30;
			p.pg += c * 4;
			p.pd += c * 4;
			break;
		case 'baille':
			p.bec += e * 1 - p.bec * e;
			p.tr -= e * 7;
			p.ty -= e * 4;
			p.ag += e * 46;
			p.ad += e * 46;
			p.ghG += (4 - p.ghG) * e;
			p.gbG += (4 - p.gbG) * e;
			p.ghD += (4 - p.ghD) * e;
			p.gbD += (4 - p.gbD) * e;
			p.pup *= 1 - e;
			p.sy += e * 0.05;
			break;
		case 'gauche':
			p.tourne -= e;
			p.gx -= e * 2;
			break;
		case 'droite':
			p.tourne += e;
			p.gx += e * 2;
			break;
		case 'tapepied':
			p.pd += Math.max(0, Math.sin(t * Math.PI * 6)) * 5;
			break;
		case 'hausse':
			p.ag += c * 34;
			p.ad += c * 34;
			p.ty += c * 2;
			break;
		case 'non':
			p.tourne += Math.sin(t * Math.PI * 4) * e;
			break;
		case 'oui':
			p.ty += Math.sin(t * Math.PI * 4) * 3.5 * e;
			break;
		case 'frisson':
			p.tx += Math.sin(t * Math.PI * 18) * 1.6 * e;
			p.pen += Math.sin(t * Math.PI * 18) * 2 * e;
			p.ag -= e * 6;
			p.ad -= e * 6;
			break;
		case 'soupir':
			p.sy += t < 0.35 ? (t / 0.35) * 0.05 : (1 - (t - 0.35) / 0.65) * 0.05 - c * 0.06;
			p.ty += t > 0.35 ? cloche((t - 0.35) / 0.65) * 4 : 0;
			p.bec += t > 0.35 ? cloche((t - 0.35) / 0.65) * 0.25 : 0;
			break;
		case 'sursaut':
			p.by -= c * 9;
			p.sy += c * 0.08;
			p.ag += c * 40;
			p.ad += c * 40;
			break;
		case 'salue': {
			const vague = 104 + Math.sin(t * Math.PI * 6) * 16;
			if (cote > 0) p.ad += (vague - p.ad) * e;
			else p.ag += (vague - p.ag) * e;
			p.tr += e * 4 * cote;
			break;
		}
		case 'secoue':
			p.pen += Math.sin(t * Math.PI * 14) * 11 * e;
			p.tourne += Math.sin(t * Math.PI * 14 + 0.6) * 0.6 * e;
			p.ag += e * 22;
			p.ad += e * 22;
			break;
		case 'bat': {
			const b = Math.abs(Math.sin(t * Math.PI * 4));
			p.ag += b * 46 * e;
			p.ad += b * 46 * e;
			break;
		}
		case 'rire': {
			const r = Math.abs(Math.sin(t * Math.PI * 5));
			p.by -= r * 4 * e;
			p.bec += r * 0.35 * e;
			p.ty -= r * 1.5 * e;
			break;
		}
		case 'penche':
			p.tr += e * 9 * cote;
			p.tx += e * 2 * cote;
			break;
		case 'pointe':
			if (cote > 0) p.ad += (88 - p.ad) * e;
			else p.ag += (88 - p.ag) * e;
			p.pen += e * 6 * cote;
			p.tourne += e * 0.8 * cote;
			break;
		case 'tape': {
			const a = Math.sin(t * Math.PI * 2);
			p.ag += 26 + a * 16;
			p.ad += 26 - a * 16;
			p.ty += 2;
			break;
		}
	}
}
