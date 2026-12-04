// Mesure des niveaux par rendu hors ligne : le même graphe, sans haut-parleur.
import type { Ambiance, Effet } from './moteur';
import { Graphe } from './graphe';

export interface Mesure {
	nom: string;
	genre: 'effet' | 'voix' | 'ambiance';
	/** Durée audible, en secondes. */
	duree: number;
	crete: number;
	rms: number;
	creteDb: number;
	rmsDb: number;
	/** Part d'énergie au-dessus de 6 kHz environ, en dB par rapport au total. */
	aigusDb: number;
	verdict: 'ok' | 'silence voulu' | 'silence' | 'saturé' | 'trop fort';
}

const FE = 44100;
type FabriqueHorsLigne = new (canaux: number, longueur: number, fe: number) => OfflineAudioContext;

const db = (x: number) => (x > 0 ? 20 * Math.log10(x) : -Infinity);

async function rendre(duree: number, preparer: (g: Graphe) => void): Promise<AudioBuffer> {
	const OAC: FabriqueHorsLigne | undefined =
		window.OfflineAudioContext ??
		(window as unknown as { webkitOfflineAudioContext?: FabriqueHorsLigne })
			.webkitOfflineAudioContext;
	if (!OAC) throw new Error('rendu hors ligne indisponible');
	const ctx = new OAC(2, Math.ceil(FE * duree), FE);
	preparer(new Graphe(ctx));
	return ctx.startRendering();
}

/** Crête et RMS, sur la partie audible (effets) ou à partir de `de` secondes (ambiances). */
function niveaux(b: AudioBuffer, de: number, audibleSeulement: boolean) {
	const g = b.getChannelData(0);
	const d = b.numberOfChannels > 1 ? b.getChannelData(1) : g;
	let debut = Math.floor(de * b.sampleRate);
	let fin = g.length;
	if (audibleSeulement) {
		const seuil = 0.001;
		while (debut < fin && Math.abs(g[debut]) < seuil && Math.abs(d[debut]) < seuil) debut++;
		while (fin > debut && Math.abs(g[fin - 1]) < seuil && Math.abs(d[fin - 1]) < seuil) fin--;
	}
	let crete = 0;
	let somme = 0;
	// passe-haut du premier ordre vers 6 kHz : repère les sons stridents
	const k = 1 / (1 + (2 * Math.PI * 6000) / b.sampleRate);
	let haut = 0;
	let sommeHaut = 0;
	for (let i = debut; i < fin; i++) {
		if (i > 0) haut = k * (haut + g[i] - g[i - 1]);
		sommeHaut += haut * haut;
		const a = Math.abs(g[i]);
		const c = Math.abs(d[i]);
		if (a > crete) crete = a;
		if (c > crete) crete = c;
		somme += (g[i] * g[i] + d[i] * d[i]) / 2;
	}
	const rms = fin > debut ? Math.sqrt(somme / (fin - debut)) : 0;
	const aigus = fin > debut ? Math.sqrt(sommeHaut / (fin - debut)) : 0;
	return { crete, rms, aigus, duree: (fin - debut) / b.sampleRate };
}

function bilan(
	nom: string,
	genre: Mesure['genre'],
	n: { crete: number; rms: number; aigus: number; duree: number },
	silenceVoulu = false
): Mesure {
	const rmsDb = db(n.rms);
	let verdict: Mesure['verdict'] = 'ok';
	if (n.crete < 0.002) verdict = silenceVoulu ? 'silence voulu' : 'silence';
	else if (n.crete >= 0.9) verdict = 'saturé';
	else if (genre === 'ambiance' && rmsDb > -20) verdict = 'trop fort';
	return {
		nom,
		genre,
		duree: n.duree,
		crete: n.crete,
		rms: n.rms,
		creteDb: db(n.crete),
		rmsDb,
		aigusDb: n.rms > 0 ? db(n.aigus / n.rms) : -Infinity,
		verdict
	};
}

const LONGS: Partial<Record<Effet, number>> = {
	aspire: 5,
	retour: 4,
	repare: 5,
	porte: 5,
	'obscure-note': 10,
	revelation: 10
};

export async function mesurerEffet(
	effet: Effet,
	options?: { hauteur?: number; volume?: number; pan?: number },
	nom: string = effet
): Promise<Mesure> {
	const b = await rendre(LONGS[effet] ?? 3.5, (g) => g.jouer(effet, options));
	return bilan(nom, 'effet', niveaux(b, 0, true));
}

export async function mesurerVoix(qui: 'frugal' | 'obscure', stade = 0): Promise<Mesure> {
	const b = await rendre(qui === 'obscure' ? 7 : 3, (g) =>
		qui === 'obscure' ? g.voixObscure('a') : g.voixFrugal('a', stade)
	);
	return bilan(qui === 'obscure' ? 'voix obscure' : `voix Frugal, stade ${stade}`, 'voix', niveaux(b, 0, true));
}

export async function mesurerAmbiance(
	ambiance: Ambiance,
	reglages: Record<string, number> = {},
	nom: string = ambiance,
	duree = 26,
	silenceVoulu = false
): Promise<Mesure> {
	const b = await rendre(duree, (g) => {
		Object.assign(g.reglages, reglages);
		g.ambiance(ambiance, 0.5);
		g.planifier(duree);
	});
	// on laisse passer le fondu d'entrée
	return bilan(nom, 'ambiance', niveaux(b, 2, false), silenceVoulu);
}

export const EFFETS_LISTE: Effet[] = [
	'touche',
	'valider',
	'aspire',
	'retour',
	'glitch',
	'repare',
	'indice',
	'erreur',
	'saut',
	'atterrit',
	'rebond',
	'glisse',
	'poisson',
	'pas',
	'porte',
	'ouvre',
	'ferme',
	'survol',
	'clic',
	'frugal-note',
	'obscure-note',
	'revelation'
];

export const AMBIANCES_LISTE: Ambiance[] = [
	'silence',
	'banquise',
	'tunnel',
	'obscure',
	'e2006',
	'e2010',
	'e2014',
	'e2018',
	'e2022',
	'e2027',
	'e2034',
	'e2042',
	'aube'
];

/** Mesure tout, une chose après l'autre, et prévient à chaque résultat. */
export async function mesurerTout(surResultat: (m: Mesure) => void): Promise<void> {
	for (const e of EFFETS_LISTE) surResultat(await mesurerEffet(e));
	surResultat(await mesurerEffet('atterrit', { volume: 0.2 }, 'atterrit (doux)'));
	surResultat(await mesurerEffet('atterrit', { volume: 1.5 }, 'atterrit (fort)'));
	surResultat(await mesurerEffet('poisson', { hauteur: 9 }, 'poisson (rang 9)'));
	surResultat(await mesurerVoix('frugal', 0));
	surResultat(await mesurerVoix('frugal', 4));
	surResultat(await mesurerVoix('obscure'));
	for (const a of AMBIANCES_LISTE) {
		if (a === 'silence') continue;
		if (a === 'tunnel') {
			// à 1, le tunnel s'est ouvert sur le silence : c'est voulu
			for (const x of [0, 0.5, 0.8, 0.92, 1])
				surResultat(await mesurerAmbiance(a, { avance: x }, `tunnel (avance ${x})`, 12, x === 1));
		} else if (a === 'aube') {
			for (const x of [0, 0.5, 1])
				surResultat(await mesurerAmbiance(a, { aube: x }, `aube (${x})`, 12));
		} else surResultat(await mesurerAmbiance(a));
	}
}
