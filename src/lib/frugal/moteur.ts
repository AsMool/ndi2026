// Premier moteur de Frugal : réseau si possible, sinon archives locales.
// Les archives sont un petit moteur plein texte écrit à la main (pondération BM25), sans dépendance.
// L'interface MoteurFrugal est le seul contrat : on peut remplacer ce fichier sans toucher au panneau.

import type { Oeuvre, Source, ExpressionFrugal, Theme } from '../types';
import { ERES } from '../donnees/eres';

export interface Reponse {
	texte: string;
	/** Sources de la ou des fiches utilisées. */
	sources: Source[];
	/** Ids des fiches citées (le panneau en fait des liens vers #id). */
	oeuvres: string[];
	expression: ExpressionFrugal;
	/** D'où vient la réponse. */
	origine: 'archives' | 'reseau';
	/** 0 à 1. */
	confiance: number;
}

export interface Contexte {
	/** Salle où se trouve le visiteur (EreId). */
	ere?: string;
	/** Fiche regardée. */
	oeuvre?: string;
	horsLigne: boolean;
	/** Souvenirs réparés (0 à 8). */
	repares: number;
}

export interface MoteurFrugal {
	repondre(question: string, contexte: Contexte): Promise<Reponse>;
	/** 3 questions courtes adaptées à la salle. */
	suggestions(contexte: Contexte): string[];
	/** Taille de l'index en octets. */
	readonly taille: number;
}

/** Marqueur d'une demande d'indice : le panneau appelle alors `surindice`. */
const INDICE = '__indice__';

const ADRESSE = '/api/frugal';
/** Le modèle distant met une à trois secondes ; au-delà de neuf, les archives répondent. */
const DELAI_RESEAU = 9000;
/** Après un échec, on laisse le réseau tranquille un moment au lieu de redemander à chaque question. */
const REPOS_COURT = 30_000;
const REPOS_LONG = 300_000;

// Réglages BM25.
const K1 = 1.4;
const B = 0.6;
/** Poids des champs, en dixièmes (l'index ne stocke que des entiers). */
const POIDS = { titre: 30, accroche: 15, corps: 10, details: 12, theme: 20, annee: 20, mot: 8 };
/** Part des mots de la question (pondérés par leur rareté) qu'une fiche doit couvrir. */
const SEUIL_SUR = 0.5;
const SEUIL_DOUTE = 0.3;

const THEMES: Record<Theme, string> = {
	sante: 'santé médecine',
	espace: 'espace',
	climat: 'climat',
	savoirs: 'savoirs science',
	numerique: 'numérique',
	societe: 'société'
};

/** Noms des thèmes tels que Frugal les dit. */
const NOMS_THEMES: Record<Theme, string> = {
	sante: 'santé',
	espace: 'espace',
	climat: 'climat',
	savoirs: 'savoirs',
	numerique: 'numérique',
	societe: 'société'
};

const EXPRESSIONS: ExpressionFrugal[] = [
	'neutre',
	'ecoute',
	'reflechit',
	'parle',
	'content',
	'doute',
	'horsligne',
	'nesaitpas',
	'dort'
];

// Mots vides : articles, pronoms, auxiliaires et tournures de question.
const VIDES = new Set(
	(
		'a ai as au aux avec c ca ce ces cet cette ceux celle celui comme comment d dans de des dis dit dites donc ' +
		'du elle elles en es est et etait etaient ete etre eu fait fais faire il ils j je l la le les leur leurs lui ' +
		'm ma mais me mes moi mon n ne nos notre nous on ont ou par parle parler parles pas peu peut peux plus plait ' +
		'pour pourquoi qu quand que quel quelle quelles quels qui quoi raconte raconter s sa sais sait se ses si son ' +
		'sont sur t ta te tes toi ton tu un une veux voudrais vous y explique expliquer connais savoir propos sujet ' +
		'passe arrive chose quelque truc exactement vraiment alors aussi tres bien tout tous toute toutes entre vers ' +
		'chez sans sous apres depuis pendant annee an fiche oeuvre cartel info infos dire donne montre ici la bas ' +
		'peux tu svp stp bonjour salut merci frugal combien cote'
	).split(' ')
);

// --- Texte ---------------------------------------------------------------

/** Minuscules, accents retirés, apostrophes et ponctuation changées en espaces. */
function normaliser(texte: string): string {
	return texte
		.toLowerCase()
		.replace(/œ/g, 'oe')
		.replace(/æ/g, 'ae')
		.normalize('NFD')
		.replace(/[̀-ͯ]/g, '')
		.replace(/[^a-z0-9]+/g, ' ')
		.trim();
}

const SUFFIXES = [
	'issement',
	'ement',
	'ation',
	'atrice',
	'ateur',
	'ique',
	'isme',
	'iste',
	'euse',
	'eur',
	'ee',
	'er',
	'ant'
];

/** Racinisation légère : pluriels, quelques suffixes, e final. */
function racine(mot: string): string {
	if (/\d/.test(mot)) return mot;
	let r = mot;
	if (r.length > 4 && r.endsWith('aux')) r = r.slice(0, -3) + 'al';
	else if (r.length > 4 && /[sx]$/.test(r)) r = r.slice(0, -1);
	for (const s of SUFFIXES) {
		if (r.endsWith(s) && r.length - s.length >= 4) {
			r = r.slice(0, -s.length);
			break;
		}
	}
	if (r.length > 4 && r.endsWith('e')) r = r.slice(0, -1);
	return r;
}

/** Les mots utiles d'un texte, racinisés. */
function termes(texte: string): string[] {
	const sortie: string[] = [];
	for (const m of normaliser(texte).split(' ')) {
		if (!m || VIDES.has(m)) continue;
		if (m.length < 2 && !/\d/.test(m)) continue;
		sortie.push(racine(m));
	}
	return sortie;
}

function prefixeCommun(a: string, b: string): number {
	const n = Math.min(a.length, b.length);
	let i = 0;
	while (i < n && a[i] === b[i]) i++;
	return i;
}

/** Distance d'édition, abandonnée dès qu'elle dépasse `max`. */
function distance(a: string, b: string, max: number): number {
	if (Math.abs(a.length - b.length) > max) return max + 1;
	let avant = Array.from({ length: b.length + 1 }, (_, i) => i);
	for (let i = 1; i <= a.length; i++) {
		const ligne = [i];
		let mini = i;
		for (let j = 1; j <= b.length; j++) {
			const v = Math.min(
				avant[j] + 1,
				ligne[j - 1] + 1,
				avant[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)
			);
			ligne.push(v);
			if (v < mini) mini = v;
		}
		if (mini > max) return max + 1;
		avant = ligne;
	}
	return avant[b.length];
}

/** Un mot ressemble à un autre : même début, ou une faute de frappe. */
function ressemble(a: string, b: string): boolean {
	if (a === b) return true;
	if (Math.min(a.length, b.length) < 5) return false;
	const max = Math.min(a.length, b.length) >= 8 ? 2 : 1;
	return distance(a, b, max) <= max;
}

function remplir(paragraphe: string, details: Record<string, string>): string {
	return paragraphe.replace(/\[\[([^\]]+)\]\]/g, (_, cle: string) => details[cle.trim()] ?? cle);
}

function phrases(texte: string): string[] {
	return texte
		.split(/(?<=[.!?…])\s+(?=[A-ZÀ-ÖØ-Þ«“"0-9(])/)
		.map((p) => p.trim())
		.filter(Boolean);
}

function ko(octets: number): string {
	const v = octets / 1024;
	const n = v < 10 ? (Math.round(v * 10) / 10).toString().replace('.', ',') : String(Math.round(v));
	return `${n} Ko`;
}

function sansDoublon(sources: Source[]): Source[] {
	const vues = new Set<string>();
	return sources.filter((s) => (vues.has(s.url) ? false : (vues.add(s.url), true)));
}

// --- Index ---------------------------------------------------------------

/** Ce que Frugal garde en mémoire pour chercher. Sérialisé, c'est sa « taille ». */
interface Index {
	v: 1;
	/** Longueur moyenne d'une fiche, en mots pondérés. */
	moyenne: number;
	/** Pour chaque fiche : identifiant, longueur. */
	fiches: [string, number][];
	/** Pour chaque racine : paires (numéro de fiche, fréquence pondérée en dixièmes) à plat. */
	termes: Record<string, number[]>;
}

function indexer(oeuvres: Oeuvre[]): Index {
	const termesIndex: Record<string, number[]> = Object.create(null);
	const fiches: [string, number][] = [];
	let total = 0;

	oeuvres.forEach((o, numero) => {
		const frequences = new Map<string, number>();
		let longueur = 0;
		const ajouter = (texte: string, poids: number) => {
			for (const t of termes(texte)) {
				frequences.set(t, (frequences.get(t) ?? 0) + poids);
				longueur += poids;
			}
		};
		ajouter(o.titre, POIDS.titre);
		ajouter(o.accroche, POIDS.accroche);
		for (const p of o.corps) ajouter(remplir(p, o.details), POIDS.corps);
		ajouter(Object.values(o.details).join(' '), POIDS.details);
		ajouter(THEMES[o.theme] ?? o.theme, POIDS.theme);
		ajouter(String(o.annee), POIDS.annee);
		if (o.mot) ajouter(o.mot, POIDS.mot);

		for (const [t, f] of frequences) (termesIndex[t] ??= []).push(numero, f);
		const l = Math.round(longueur / 10);
		fiches.push([o.id, l]);
		total += l;
	});

	return {
		v: 1,
		moyenne: fiches.length ? Math.round(total / fiches.length) : 1,
		fiches,
		termes: termesIndex
	};
}

// --- Réseau --------------------------------------------------------------

let reposJusqua = 0;

function sourceValide(s: unknown): s is Source {
	if (typeof s !== 'object' || s === null) return false;
	const o = s as Record<string, unknown>;
	return (
		typeof o.titre === 'string' &&
		typeof o.editeur === 'string' &&
		typeof o.url === 'string' &&
		/^https?:\/\//.test(o.url)
	);
}

/** Demande au moteur distant. Renvoie null au moindre souci : les archives prennent le relais. */
async function parReseau(question: string, contexte: Contexte): Promise<Reponse | null> {
	if (typeof fetch !== 'function') return null;
	if (typeof navigator !== 'undefined' && navigator.onLine === false) return null;
	if (Date.now() < reposJusqua) return null;

	const coupure = new AbortController();
	const minuteur = setTimeout(() => coupure.abort(), DELAI_RESEAU);
	try {
		const r = await fetch(ADRESSE, {
			method: 'POST',
			headers: { 'content-type': 'application/json' },
			body: JSON.stringify({ question, contexte }),
			signal: coupure.signal
		});
		if (r.status !== 200) {
			// 204, 501, 404, 405 : l'adresse n'est pas branchée, inutile d'insister.
			reposJusqua =
				Date.now() + ((r.status >= 500 && r.status !== 501) || r.status === 429 ? REPOS_COURT : REPOS_LONG);
			return null;
		}
		const d = (await r.json()) as Record<string, unknown> | null;
		if (!d || typeof d.texte !== 'string' || !d.texte.trim()) {
			reposJusqua = Date.now() + REPOS_COURT;
			return null;
		}
		const expression = EXPRESSIONS.includes(d.expression as ExpressionFrugal)
			? (d.expression as ExpressionFrugal)
			: 'content';
		return {
			texte: d.texte.trim(),
			sources: Array.isArray(d.sources) ? d.sources.filter(sourceValide) : [],
			oeuvres: Array.isArray(d.oeuvres)
				? d.oeuvres.filter((x): x is string => typeof x === 'string' && x !== INDICE)
				: [],
			expression,
			origine: 'reseau',
			confiance:
				typeof d.confiance === 'number' && Number.isFinite(d.confiance)
					? Math.min(1, Math.max(0, d.confiance))
					: 0.8
		};
	} catch {
		// Délai dépassé, réseau coupé, réponse illisible.
		reposJusqua = Date.now() + REPOS_COURT;
		return null;
	} finally {
		clearTimeout(minuteur);
	}
}

// --- Moteur --------------------------------------------------------------

export function creerMoteur(oeuvres: Oeuvre[]): MoteurFrugal {
	const index = indexer(oeuvres);
	const taille = new TextEncoder().encode(JSON.stringify(index)).length;
	const n = oeuvres.length;
	const vocabulaire = Object.keys(index.termes);
	const numeroParId = new Map(oeuvres.map((o, i) => [o.id, i]));
	const reel = new Map<string, boolean>(ERES.map((e) => [e.id, e.reel]));
	const annees = oeuvres.map((o) => o.annee);
	const anMin = Math.min(2006, ...annees);
	const anMax = Math.max(2046, ...annees);
	const rareteMax = Math.log(1 + (n + 0.5) / 0.5);
	/** Poids d'un mot que l'index ne connaît pas : celui d'un mot présent dans une seule fiche. */
	const rareteInconnu = Math.log(1 + (n - 0.5) / 1.5);

	const rarete = (t: string) => {
		const df = index.termes[t].length / 2;
		return Math.log(1 + (n - df + 0.5) / (df + 0.5));
	};

	const local = (
		texte: string,
		expression: ExpressionFrugal,
		confiance = 1,
		fiches: Oeuvre[] = []
	): Reponse => ({
		texte,
		sources: sansDoublon(fiches.flatMap(sourcesDe)),
		oeuvres: fiches.map((o) => o.id),
		expression,
		origine: 'archives',
		confiance
	});

	function sourcesDe(o: Oeuvre): Source[] {
		return o.sources.length ? o.sources : (o.ancrage?.sources ?? []);
	}

	const estFutur = (o: Oeuvre) => reel.get(o.ere) === false;

	/** Retrouve un mot de la question dans l'index, quitte à pardonner une faute. */
	function resoudre(mot: string): { t: string; p: number } | null {
		if (index.termes[mot]) return { t: mot, p: 1 };
		if (mot.length < 4 || /\d/.test(mot)) return null;
		let meilleur: string | null = null;
		let note = 0;
		for (const v of vocabulaire) {
			if (Math.abs(v.length - mot.length) > 3) continue;
			const commun = prefixeCommun(mot, v);
			const long = Math.max(mot.length, v.length);
			let p = 0;
			if (commun >= 5 && long - commun <= 3) p = 0.8;
			else if (commun >= 3 && long - commun <= 1) p = 0.75;
			else if (ressemble(mot, v)) p = 0.7;
			if (p > note) {
				note = p;
				meilleur = v;
			}
		}
		return meilleur ? { t: meilleur, p: note } : null;
	}

	/** Découpe une fiche en phrases candidates. */
	function candidates(o: Oeuvre): { texte: string; mot: boolean }[] {
		const liste = [{ texte: o.accroche.trim(), mot: false }];
		for (const p of o.corps)
			for (const ph of phrases(remplir(p, o.details))) liste.push({ texte: ph, mot: false });
		if (o.mot) liste.push({ texte: o.mot.trim(), mot: true });
		return liste;
	}

	/** Présente une fiche : son titre, puis ses 2 ou 3 phrases les plus proches de la question. */
	function presenter(
		o: Oeuvre,
		mots: { t: string; p: number }[],
		amorce = ''
	): string {
		const liste = candidates(o);
		const notes = liste.map((c, i) => {
			const presents = new Set(termes(c.texte));
			let note = 0;
			for (const m of mots) if (presents.has(m.t)) note += m.p * rarete(m.t);
			return { i, note };
		});
		const futur = estFutur(o);
		const combien = futur && o.ancrage ? 2 : 3;
		const choisies = new Set<number>();
		let place = 400;
		for (const c of [...notes].sort((a, b) => b.note - a.note || a.i - b.i)) {
			if (choisies.size >= combien) break;
			if (c.note <= 0) break;
			const l = liste[c.i].texte.length;
			if (choisies.size >= 2 && l > place) continue;
			choisies.add(c.i);
			place -= l;
		}
		// Pas assez de phrases qui répondent : on complète par le début de la fiche.
		for (let i = 0; i < liste.length && choisies.size < 2; i++) {
			if (!liste[i].mot) choisies.add(i);
		}
		const corps = [...choisies]
			.sort((a, b) => a - b)
			.map((i) => (liste[i].mot ? `Pingu a noté : « ${liste[i].texte} »` : liste[i].texte))
			.map((p) => (/[.!?…»]$/.test(p) ? p : p + '.'));

		const tete = futur
			? `Souvenir du futur, ${o.annee} : « ${o.titre} ».`
			: `« ${o.titre} », ${o.annee}.`;
		const ancrage =
			futur && o.ancrage ? ` Ce souvenir prolonge un fait réel. ${o.ancrage.texte}` : '';
		return `${amorce}${tete} ${corps.join(' ')}${ancrage}`;
	}

	/** Deux titres que Frugal connaît, de préférence dans la salle courante. */
	function exemples(contexte: Contexte): string {
		if (!n) return 'Mes archives sont vides pour l’instant.';
		const ici = oeuvres.filter((o) => o.ere === contexte.ere);
		const choix = ici.length >= 2 ? ici : oeuvres;
		const a = choix[contexte.repares % choix.length];
		const b = choix[(contexte.repares + Math.max(1, Math.floor(choix.length / 2))) % choix.length];
		return a === b
			? `Je sais parler de « ${a.titre} ».`
			: `Je sais parler de « ${a.titre} » ou de « ${b.titre} ».`;
	}

	const nesaitpas = (contexte: Contexte) =>
		local(`Je ne trouve pas ça dans mes archives. ${exemples(contexte)}`, 'nesaitpas', 0);

	/** Intentions simples, reconnues par mots-clés avant toute recherche. */
	function intention(question: string, contexte: Contexte): Reponse | null {
		const q = ` ${normaliser(question)} `;
		const mots = q.trim().split(' ').filter(Boolean);
		const court = (max: number) => mots.length <= max;
		const a = (...motifs: RegExp[]) => motifs.some((m) => m.test(q));
		const flou = (...liste: string[]) => mots.some((m) => liste.some((l) => ressemble(m, l)));
		const toi = a(/ (tu|toi|te|ta|ton|tes|t|frugal) /);

		// Demande d'indice : le panneau passe la main à la page.
		if (
			a(
				/ (indices?|indisse|indise) /,
				/ (bloquee?s?|coincee?s?) /,
				/ (aide moi|aidez moi|aide nous|besoin d aide|un coup de main|je seche) /
			) ||
			(court(3) && a(/ (aide|help|sos|au secours) /))
		) {
			return { ...local('', 'ecoute'), oeuvres: [INDICE] };
		}

		if (court(3) && flou('bonjour', 'bonsoir', 'salut', 'coucou', 'hello', 'hey', 'bjr', 'slt', 'yo')) {
			return local(
				'Bonjour. Une question sur une œuvre, une date, une salle ? Je cherche dans mes archives.',
				'content'
			);
		}
		if (court(5) && (flou('merci') || a(/ (thx|thanks|mrc) /))) {
			return local('De rien. La suite du couloir est par là.', 'content');
		}

		// Une année dans la question : c'est une recherche, pas une conversation.
		if (/ (19|20)\d\d /.test(q)) return null;

		// L'IA obscure : Frugal n'en sait presque rien et ne révèle rien.
		if (a(/ obscure?s? /, / (ia|intelligence) (sombre|noire|geante|immense) /, / l autre ia /)) {
			return local(
				'Je ne sais pas grand-chose d’elle. Pingu dit qu’elle était immense et calme. C’est noté.',
				'doute'
			);
		}

		if (
			a(
				/ (qui|ki) (es|est|et|e) tu /,
				/ (tu es|t es|tes) (qui|quoi) /,
				/ (c est|qui est|c quoi) (qui |quoi )?frugal /,
				/ ton nom /,
				/ tu t appell?es? /,
				/ presente toi /,
				/ parle moi de toi /,
				/ d ou (tu )?viens /,
				/ tu viens d ou /
			) ||
			q === ' frugal '
		) {
			return local(
				`Je suis Frugal, une graine de ${ko(taille)} que Pingu a rapportée de 2046. Je réponds à partir de mes archives, sans réseau, et je cite mes sources.`,
				'content'
			);
		}

		if (
			a(/ (pingu|pingou|pingouin|pinguin|pingoin|manchot)s? /) &&
			(court(3) || a(/ (qui|quoi|c est|parle|raconte|connais) /))
		) {
			return local(
				'Pingu est un pingouin. Il est allé jusqu’en 2046, il en est revenu, et depuis il oublie. Il a bâti ce musée pour garder ce qu’il a vu, et il a écrit les cartels à la main.',
				'content'
			);
		}

		if (
			a(
				/ (que|quoi) (dois je |doit on |peut on |puis je |faut il )?faire /,
				/ (on|je) fai[ts] quoi /,
				/ comment (ca|sa|ça) marche /,
				/ comment (on )?(joue|jouer) /,
				/ (but|regles?) du (jeu|musee) /,
				/ a quoi (ca|sa) sert /,
				/ (ou suis je|on est ou|c est ou ici) /,
				/ (loupe|souvenirs? abimes?) /
			) ||
			(a(/ musee /) && (court(3) || a(/ (quoi|c est|quel|pourquoi|sert|ce) /)))
		) {
			const reste = 8 - Math.min(8, Math.max(0, contexte.repares));
			const suite =
				reste === 8
					? ''
					: reste === 0
						? ' Les huit sont réparés.'
						: ` Il en reste ${reste} à réparer.`;
			return local(
				`Huit salles à traverser, de 2006 à 2046. Dans chacune, un souvenir est abîmé : la loupe sert à le repérer, et je vérifie dans mes archives. On peut aussi piloter Pingu.${suite}`,
				'content'
			);
		}

		if (
			a(
				/ (hors ligne|horsligne|offline|deconnectee?|mode avion) /,
				/ (sans|pas de|aucun|coupe le|coupe la) (reseau|internet|connexion|wifi|wi fi) /
			) &&
			(toi || court(5))
		) {
			return local(
				contexte.horsLigne
					? `Le réseau est coupé et ça ne change rien pour moi : mon index pèse ${ko(taille)}, il est déjà dans cette page.`
					: `Oui. Mon index pèse ${ko(taille)}, il est chargé avec la page. Sans réseau, je réponds pareil.`,
				'content'
			);
		}

		if (
			(a(
				/ (taille|pese|peses|pesez|poids|octets?|ko|kilo octets?|lourde?|legere?|petite?) /,
				/ tiens en /
			) &&
				(toi || court(3))) ||
			a(/ combien (tu|de place|de ko|d octets) /)
		) {
			return local(
				`Mon index pèse ${ko(taille)} : ${taille.toLocaleString('fr-FR')} octets pour ${n} fiches et ${vocabulaire.length} mots. Moins qu’une photo. Les fiches sont celles du musée, je ne les recopie pas.`,
				'content'
			);
		}

		return null;
	}

	/** Recherche dans les archives. */
	function archives(question: string, contexte: Contexte): Reponse {
		const reconnue = intention(question, contexte);
		if (reconnue) return reconnue;
		if (!n) return nesaitpas(contexte);

		const q = normaliser(question);
		const an = /(?:^| )((?:19|20)\d\d)(?: |$)/.exec(q);
		const annee = an ? Number(an[1]) : null;
		const mots = [...new Set(termes(question))];
		const horsAnnee = mots.filter((m) => m !== String(annee));
		const courante = contexte.oeuvre !== undefined ? numeroParId.get(contexte.oeuvre) : undefined;

		// Question sur une année seule : les fiches datées de cette année.
		if (annee !== null && horsAnnee.length === 0) {
			const datees = oeuvres
				.filter((o) => o.annee === annee)
				.sort((x, y) => Number(y.ere === contexte.ere) - Number(x.ere === contexte.ere));
			if (datees.length === 1) return local(presenter(datees[0], []), 'content', 0.9, datees);
			if (datees.length > 1) {
				const titres = datees.map((o) => `« ${o.titre} »`);
				const liste = `${titres.slice(0, -1).join(', ')} et ${titres[titres.length - 1]}`;
				return local(
					`Pour ${annee}, mes archives gardent ${datees.length} ${estFutur(datees[0]) ? 'souvenirs du futur' : 'fiches'} : ${liste}. ${datees[0].accroche}`,
					'content',
					0.85,
					datees.slice(0, 4)
				);
			}
			if (annee < anMin || annee > anMax) {
				return local(`Mes archives vont de ${anMin} à ${anMax}. Je n’ai rien pour ${annee}.`, 'nesaitpas', 0);
			}
			const proche = [...oeuvres].sort(
				(x, y) => Math.abs(x.annee - annee) - Math.abs(y.annee - annee)
			)[0];
			return local(
				presenter(proche, [], `Je n’ai aucune fiche datée de ${annee}. La plus proche : `),
				'doute',
				0.3,
				[proche]
			);
		}

		// Aucun mot utile : si une fiche est ouverte, c'est d'elle qu'on parle.
		if (mots.length === 0) {
			if (courante !== undefined) {
				return local(presenter(oeuvres[courante], []), 'content', 0.7, [oeuvres[courante]]);
			}
			return nesaitpas(contexte);
		}

		const resolus: { t: string; p: number }[] = [];
		const scores = new Float64Array(n);
		const couvert = new Float64Array(n);
		let poidsTotal = 0;
		for (const m of mots) {
			const r = resoudre(m);
			if (!r) {
				// Une année sans fiche ne doit pas faire échouer le reste de la question.
				poidsTotal += m === String(annee) ? 0 : rareteInconnu;
				continue;
			}
			resolus.push(r);
			const idf = rarete(r.t);
			poidsTotal += idf;
			const liste = index.termes[r.t];
			for (let i = 0; i < liste.length; i += 2) {
				const d = liste[i];
				const tf = liste[i + 1] / 10;
				const norme = 1 - B + (B * index.fiches[d][1]) / index.moyenne;
				scores[d] += (r.p * idf * tf * (K1 + 1)) / (tf + K1 * norme);
				// Une faute pardonnée compte presque autant qu'un mot exact.
				couvert[d] += ((1 + r.p) / 2) * idf;
			}
		}

		// Bonus : année exacte, salle courante, fiche regardée, titre.
		let meilleur = -1;
		let second = -1;
		for (let d = 0; d < n; d++) {
			if (scores[d] <= 0) continue;
			const o = oeuvres[d];
			if (annee !== null && o.annee === annee) scores[d] = scores[d] * 1.5 + rareteMax;
			else if (annee !== null) scores[d] *= 0.8;
			if (o.ere === contexte.ere) scores[d] *= 1.25;
			if (d === courante) scores[d] *= 1.3;
			const titre = new Set(termes(o.titre));
			if (resolus.some((r) => titre.has(r.t))) scores[d] *= 1.2;
			if (meilleur < 0 || scores[d] > scores[meilleur]) {
				second = meilleur;
				meilleur = d;
			} else if (second < 0 || scores[d] > scores[second]) second = d;
		}

		const couverture = meilleur >= 0 && poidsTotal > 0 ? couvert[meilleur] / poidsTotal : 0;
		if (meilleur < 0 || couverture < SEUIL_DOUTE) {
			// « Dis-m'en plus », « et les sources ? » : on reste sur la fiche regardée.
			if (courante !== undefined && mots.length <= 2) {
				return local(presenter(oeuvres[courante], resolus), 'doute', 0.4, [oeuvres[courante]]);
			}
			return nesaitpas(contexte);
		}

		const o = oeuvres[meilleur];
		// La confiance tient à la couverture et à l'écart avec la fiche suivante.
		const ecart = second >= 0 ? 1 - scores[second] / scores[meilleur] : 1;
		const confiance = Math.round(Math.min(1, couverture * (0.75 + 0.25 * ecart)) * 100) / 100;
		if (couverture < SEUIL_SUR) {
			return local(
				presenter(o, resolus, 'Je n’ai pas exactement ça. Le plus proche dans mes archives : '),
				'doute',
				confiance,
				[o]
			);
		}
		return local(presenter(o, resolus), 'content', confiance, [o]);
	}

	return {
		taille,

		async repondre(question, contexte) {
			const q = question.trim().slice(0, 400);
			// Une demande d'indice ne part jamais sur le réseau : c'est la page qui la traite.
			const reconnue = intention(q, contexte);
			// Les intentions reconnues (bonjour, qui es-tu, l'IA obscure…) gardent leurs réponses écrites :
			// elles portent l'histoire et ne doivent rien dévoiler de la fin.
			if (reconnue) return reconnue;
			if (!contexte.horsLigne) {
				const distante = await parReseau(q, contexte);
				if (distante) return distante;
			}
			return archives(q, contexte);
		},

		suggestions(contexte) {
			// Courtes : elles doivent tenir à deux par ligne dans le panneau.
			const generales = [
				'Qui es-tu ?',
				'Qui est Pingu ?',
				'Que faire ici ?',
				'Et sans réseau ?',
				'Combien tu pèses ?'
			];
			const ici = oeuvres.filter((o) => o.ere === contexte.ere);
			if (!ici.length) return ['Que faire ici ?', 'Qui es-tu ?', 'Qui est Pingu ?'];

			const tour = Math.max(0, contexte.repares);
			const a = ici[tour % ici.length];
			// Une autre fiche de la salle, d'un autre thème si possible.
			const b = ici.find((o) => o !== a && o.theme !== a.theme) ?? ici.find((o) => o !== a);
			const regarde = contexte.oeuvre !== undefined && numeroParId.has(contexte.oeuvre);
			const premiere = regarde ? 'Dis-m’en plus' : `Raconte-moi ${a.annee}`;
			const deuxieme = b ? `Et côté ${NOMS_THEMES[b.theme] ?? b.theme} ?` : 'Que faire ici ?';
			let troisieme =
				contexte.ere === 'e2042' ? 'Et l’IA obscure ?' : generales[tour % generales.length];
			if (troisieme === deuxieme) troisieme = 'Qui es-tu ?';
			return [premiere, deuxieme, troisieme];
		}
	};
}

/** Mesures pour le rapport du défi : temps de réponse moyen en ms sur un jeu de questions, taille de l'index. */
export async function mesurer(
	moteur: MoteurFrugal
): Promise<{ msMoyen: number; octets: number; questions: number }> {
	// Toujours hors ligne : on mesure les archives, pas le réseau.
	const ctx = (ere?: string): Contexte => ({ ere, horsLigne: true, repares: 0 });
	const jeu: [string, Contexte][] = [
		'Bonjour',
		'Qui es-tu ?',
		'Qui est Pingu ?',
		'Que faire ici ?',
		'Tu marches sans réseau ?',
		'Combien tu pèses ?',
		'C’est quoi, l’IA obscure ?',
		'Que s’est-il passé en 2012 ?',
		'Parle-moi du climat',
		'Une découverte en santé ?',
		'Qui a découvert le bozon de Higgs ?',
		'Quelle est la capitale de l’Australie ?'
	].map((q) => [q, ctx()]);
	for (const e of ERES) for (const q of moteur.suggestions(ctx(e.id))) jeu.push([q, ctx(e.id)]);

	const horloge = () => (typeof performance !== 'undefined' ? performance.now() : Date.now());
	const TOURS = 5;
	// Un tour à blanc, puis les tours chronométrés d'un seul bloc (l'horloge du navigateur est arrondie).
	for (const [q, c] of jeu) await moteur.repondre(q, c);
	const debut = horloge();
	for (let t = 0; t < TOURS; t++) for (const [q, c] of jeu) await moteur.repondre(q, c);
	const duree = horloge() - debut;

	return {
		msMoyen: Math.round((duree / (TOURS * jeu.length)) * 1000) / 1000,
		octets: moteur.taille,
		questions: jeu.length
	};
}
