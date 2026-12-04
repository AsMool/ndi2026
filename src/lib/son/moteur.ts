// Tout le son du site, synthétisé dans le navigateur. Coupé par défaut : rien n'existe avant `activer()`.
import { etat } from './actif.svelte';
import { Graphe } from './graphe';

export type Ambiance =
	| 'silence'
	| 'banquise'
	| 'tunnel'
	| 'obscure'
	| 'e2006'
	| 'e2010'
	| 'e2014'
	| 'e2018'
	| 'e2022'
	| 'e2027'
	| 'e2034'
	| 'e2042'
	| 'aube';

export type Effet =
	| 'touche'
	| 'valider'
	| 'aspire'
	| 'retour'
	| 'glitch'
	| 'repare'
	| 'indice'
	| 'erreur'
	| 'saut'
	| 'atterrit'
	| 'rebond'
	| 'glisse'
	| 'poisson'
	| 'pas'
	| 'porte'
	| 'ouvre'
	| 'ferme'
	| 'survol'
	| 'clic'
	| 'frugal-note'
	| 'obscure-note'
	| 'revelation';

export interface Son {
	readonly actif: boolean;
	/** Crée le contexte audio. À appeler depuis un geste du visiteur. */
	activer(): Promise<void>;
	/** Fondu puis mise en sommeil du contexte. */
	couper(): void;
	/** Fondu croisé vers une ambiance, en secondes (défaut 1,5). Retenue si le son est coupé. */
	ambiance(nom: Ambiance, fondu?: number): void;
	/**
	 * `hauteur` : transposition en demi-tons ; pour 'poisson', rang dans la gamme (0, 1, 2…).
	 * `volume` : 0 à 2 ; pour 'atterrit', force de l'impact. `pan` : -1 à 1.
	 * 'porte' joue la note de l'ambiance en cours : appeler `ambiance()` d'abord.
	 */
	jouer(effet: Effet, options?: { hauteur?: number; volume?: number; pan?: number }): void;
	/** Voix de Frugal : une petite note par caractère affiché. `stade` 0–4 : plus Frugal grandit, plus la voix descend et s'arrondit. */
	voixFrugal(caractere: string, stade: number): void;
	/** Voix de l'IA obscure : le même timbre et la même gamme que Frugal, deux octaves plus bas, très lente, avec une longue résonance. */
	voixObscure(caractere: string): void;
	/** Paramètre continu d'une ambiance ('tunnel' : avance 0–1 ; 'aube' : aube 0–1). */
	regler(cle: string, valeur: number): void;
}

type FabriqueContexte = new (options?: AudioContextOptions) => AudioContext;

const pause = (ms: number) => new Promise<void>((ok) => setTimeout(ok, ms));

class Direct implements Son {
	private ctx: AudioContext | null = null;
	private graphe: Graphe | null = null;
	private voulue: Ambiance = 'silence';
	private readonly reglages: Record<string, number> = {};
	private pouls: ReturnType<typeof setInterval> | null = null;
	private sommeil: ReturnType<typeof setTimeout> | null = null;
	private enCours: Promise<void> | null = null;

	get actif() {
		return etat.actif;
	}

	activer(): Promise<void> {
		this.enCours ??= this.allumer().finally(() => {
			this.enCours = null;
		});
		return this.enCours;
	}

	private async allumer() {
		if (typeof window === 'undefined') return;
		try {
			if (!this.ctx) {
				const AC: FabriqueContexte | undefined =
					window.AudioContext ??
					(window as unknown as { webkitAudioContext?: FabriqueContexte }).webkitAudioContext;
				if (!AC) return;
				this.ctx = new AC({ latencyHint: 'interactive' });
				this.graphe = new Graphe(this.ctx);
				this.graphe.maitre.gain.value = 0;
				Object.assign(this.graphe.reglages, this.reglages);
				document.addEventListener('visibilitychange', this.veiller);
			}
			const c = this.ctx;
			const g = this.graphe;
			if (!g) return;
			if (this.sommeil) clearTimeout(this.sommeil);
			this.sommeil = null;
			// sans geste du visiteur, le navigateur laisse la promesse en attente
			await Promise.race([c.resume(), pause(1000)]);
			if (c.state !== 'running') return;
			etat.actif = true;
			this.fondre(1, 0.4);
			g.ambiance(this.voulue, 1.5);
			this.battre();
		} catch {
			/* audio indisponible : le site reste muet */
		}
	}

	couper() {
		etat.actif = false;
		const c = this.ctx;
		const g = this.graphe;
		if (!c || !g) return;
		this.calmer();
		try {
			this.fondre(0, 0.25);
			g.ambiance('silence', 0.25);
		} catch {
			/* rien à éteindre */
		}
		if (this.sommeil) clearTimeout(this.sommeil);
		this.sommeil = setTimeout(() => {
			this.sommeil = null;
			if (!etat.actif) c.suspend().catch(() => {});
		}, 500);
	}

	ambiance(nom: Ambiance, fondu = 1.5) {
		this.voulue = nom;
		if (!etat.actif || !this.graphe) return;
		try {
			this.graphe.ambiance(nom, fondu);
			this.graphe.planifier(1.2);
		} catch {
			/* muet */
		}
	}

	jouer(effet: Effet, options?: { hauteur?: number; volume?: number; pan?: number }) {
		if (!etat.actif || !this.graphe) return;
		try {
			this.graphe.jouer(effet, options);
		} catch {
			/* muet */
		}
	}

	voixFrugal(caractere: string, stade: number) {
		if (!etat.actif || !this.graphe) return;
		try {
			this.graphe.voixFrugal(caractere, stade);
		} catch {
			/* muet */
		}
	}

	voixObscure(caractere: string) {
		if (!etat.actif || !this.graphe) return;
		try {
			this.graphe.voixObscure(caractere);
		} catch {
			/* muet */
		}
	}

	regler(cle: string, valeur: number) {
		if (!Number.isFinite(valeur)) return;
		this.reglages[cle] = valeur;
		try {
			this.graphe?.regler(cle, valeur);
		} catch {
			/* muet */
		}
	}

	/** Fondu du volume général. */
	private fondre(vers: number, duree: number) {
		const c = this.ctx;
		const p = this.graphe?.maitre.gain;
		if (!c || !p) return;
		const t = c.currentTime;
		p.cancelScheduledValues(t);
		p.setValueAtTime(p.value, t);
		p.linearRampToValueAtTime(vers, t + duree);
	}

	/** Le pouls : programme un peu à l'avance les événements des ambiances. */
	private battre() {
		if (this.pouls) return;
		this.graphe?.planifier(1.2);
		this.pouls = setInterval(() => {
			try {
				this.graphe?.planifier(1.2);
			} catch {
				/* muet */
			}
		}, 400);
	}

	private calmer() {
		if (this.pouls) clearInterval(this.pouls);
		this.pouls = null;
	}

	/** Onglet caché : on suspend tout. Onglet revenu : on reprend si le son est actif. */
	private readonly veiller = () => {
		const c = this.ctx;
		if (!c) return;
		if (document.hidden) {
			this.calmer();
			c.suspend().catch(() => {});
		} else if (etat.actif) {
			c.resume()
				.then(() => this.battre())
				.catch(() => {});
		}
	};
}

export const son: Son = new Direct();
