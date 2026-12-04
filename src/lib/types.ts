// Contrats partagés par tout le site. Toute donnée affichée passe par ces types.

export type EreId =
	| 'e2006'
	| 'e2010'
	| 'e2014'
	| 'e2018'
	| 'e2022'
	| 'e2027'
	| 'e2034'
	| 'e2042';

export interface Ere {
	id: EreId;
	/** Numéro de salle, de 1 à 8. */
	salle: number;
	de: number;
	a: number;
	nom: string;
	/** true : faits réels et sourcés. false : souvenirs du futur, fiction assumée. */
	reel: boolean;
	/** Ce que dit le cartel d'entrée de la salle (écrit par Pingu). */
	entree: string;
	/** Une phrase sur le style d'interface de l'époque, affichée en petit sous le nom de la salle. */
	style: string;
}

export type Theme = 'sante' | 'espace' | 'climat' | 'savoirs' | 'numerique' | 'societe';

export interface Source {
	titre: string;
	editeur: string;
	url: string;
}

export interface Oeuvre {
	/** Identifiant stable en kebab-case, sert aussi d'ancre dans la page. */
	id: string;
	ere: EreId;
	annee: number;
	theme: Theme;
	titre: string;
	/** Une phrase, 140 caractères au plus. */
	accroche: string;
	/**
	 * Paragraphes du cartel. Un fait vérifiable s'écrit [[cle]] et renvoie à `details[cle]`.
	 * Exemple : "Le [[date]], le CERN annonce…" avec details.date = "4 juillet 2012".
	 */
	corps: string[];
	/** Faits vérifiables : dates, nombres, noms, lieux. 3 à 5 par œuvre. */
	details: Record<string, string>;
	/** Pour chaque détail, la phrase d'archive que Frugal cite quand on le vérifie. */
	archives: Record<string, string>;
	/** Œuvres réelles : au moins une source primaire. Œuvres prospectives : tableau vide. */
	sources: Source[];
	/** Œuvres prospectives seulement : le fait réel d'aujourd'hui que le souvenir prolonge. */
	ancrage?: { texte: string; sources: Source[] };
	/** Mot manuscrit de Pingu, une ou deux phrases, à la première personne. */
	mot?: string;
}

export type TypeAnomalie = 'detail' | 'interface' | 'changeante' | 'source' | 'salle' | 'mot';

export interface Anomalie {
	id: string;
	ere: EreId;
	oeuvre: string;
	type: TypeAnomalie;
	/** Clé du détail abîmé (type 'detail' et 'changeante'). */
	detail?: string;
	/** Texte abîmé affiché à la place du vrai. */
	faux?: string;
	/** Trois indices de Frugal, du plus vague au plus précis. */
	indices: [string, string, string];
	/** Ce que dit Frugal quand le visiteur a trouvé. */
	verdict: string;
}

/** Humeurs de Pingu. Chaque humeur a son visage, sa posture et ses gestes. */
export type Humeur =
	| 'content'
	| 'ennui'
	| 'curieux'
	| 'emerveille'
	| 'concentre'
	| 'inquiet'
	| 'panique'
	| 'fier'
	| 'malicieux'
	| 'fatigue'
	| 'dort'
	| 'nostalgique'
	| 'triste'
	| 'emu'
	| 'surpris'
	| 'etourdi'
	| 'oubli'
	| 'rit'
	| 'froid'
	| 'doute';

export type ActionPingu =
	| 'repos'
	| 'marche'
	| 'court'
	| 'saut'
	| 'chute'
	| 'atterrit'
	| 'glisse'
	| 'rebond'
	| 'secoue'
	| 'salue'
	| 'pointe'
	| 'tape';

/** Stades de croissance de Frugal : 0 graine nue … 4 forme géométrique proche de l'IA obscure. */
export type StadeFrugal = 0 | 1 | 2 | 3 | 4;

export type ExpressionFrugal =
	| 'neutre'
	| 'ecoute'
	| 'reflechit'
	| 'parle'
	| 'content'
	| 'doute'
	| 'horsligne'
	| 'nesaitpas'
	| 'dort';
