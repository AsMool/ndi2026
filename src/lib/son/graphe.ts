// Le graphe audio. Il ne connaît que `BaseAudioContext` : le même code sert en direct et hors ligne.
import type { Ambiance, Effet } from './moteur';
import { AMBIANCES, NOTE_SALLE, type Couche } from './ambiances';
import { EFFETS } from './effets';
import { Trait, borne, fini, graine, penta, type Socle } from './outils';

/** Réponse impulsionnelle : un bruit qui s'éteint en s'assombrissant. */
function reponse(c: BaseAudioContext, duree = 2.4): AudioBuffer {
	const n = Math.floor(c.sampleRate * duree);
	const b = c.createBuffer(2, n, c.sampleRate);
	for (let canal = 0; canal < 2; canal++) {
		const d = b.getChannelData(canal);
		let y = 0;
		for (let i = 0; i < n; i++) {
			const x = i / n;
			y += (0.55 - 0.47 * x) * (Math.random() * 2 - 1 - y);
			d[i] = y * Math.exp(-6.2 * x) * Math.min(1, i / 400);
		}
	}
	return b;
}

function bruitBlanc(c: BaseAudioContext): AudioBuffer {
	const b = c.createBuffer(1, c.sampleRate * 2, c.sampleRate);
	const d = b.getChannelData(0);
	for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
	return b;
}

/** Rang d'une lettre dans la gamme, -1 pour ce qui ne se prononce pas. */
function degre(caractere: string): number {
	if (!caractere || !/[\p{L}\p{N}]/u.test(caractere)) return -1;
	return caractere.normalize('NFD').toLowerCase().charCodeAt(0) % 5;
}

interface Courante {
	sortie: GainNode;
	envoi: GainNode;
	couche: Couche;
}

export class Graphe implements Socle {
	readonly maitre: GainNode;
	readonly effets: GainNode;
	readonly ambiances: GainNode;
	readonly reverb: ConvolverNode;
	readonly bruitBlanc: AudioBuffer;
	actifs = 0;
	/** Paramètres continus, gardés pour l'ambiance qui en voudra. */
	readonly reglages: Record<string, number> = {};

	private nom: Ambiance = 'silence';
	private courante: Courante | null = null;
	private planifie = 0;
	private readonly derniers = new Map<string, number>();

	constructor(readonly ctx: BaseAudioContext) {
		const c = ctx;
		// sortie : gain général, compresseur doux, puis un écrêteur arrondi qui ne dépasse jamais 0,72
		this.maitre = c.createGain();
		const niveau = c.createGain();
		niveau.gain.value = 0.5;
		const comp = c.createDynamicsCompressor();
		comp.threshold.value = -16;
		comp.knee.value = 12;
		comp.ratio.value = 6;
		comp.attack.value = 0.004;
		comp.release.value = 0.22;
		const ecreteur = c.createWaveShaper();
		const courbe = new Float32Array(2049);
		for (let i = 0; i < courbe.length; i++) {
			const x = (i / (courbe.length - 1)) * 2 - 1;
			courbe[i] = 0.9 * Math.tanh(x / 0.9);
		}
		ecreteur.curve = courbe;
		this.maitre.connect(niveau);
		niveau.connect(comp);
		comp.connect(ecreteur);
		ecreteur.connect(c.destination);

		this.effets = c.createGain();
		this.effets.gain.value = 0.8;
		this.effets.connect(this.maitre);
		// les ambiances restent très en retrait
		this.ambiances = c.createGain();
		this.ambiances.gain.value = 0.32;
		this.ambiances.connect(this.maitre);

		this.bruitBlanc = bruitBlanc(c);
		this.reverb = c.createConvolver();
		this.reverb.buffer = reponse(c);
		const retour = c.createGain();
		retour.gain.value = 0.7;
		this.reverb.connect(retour);
		retour.connect(this.maitre);
	}

	get ambianceEnCours(): Ambiance {
		return this.nom;
	}

	/** Appelle `fn` quand l'horloge audio atteint `t`. */
	private apres(t: number, fn: () => void) {
		const o = this.ctx.createOscillator();
		const z = this.ctx.createGain();
		z.gain.value = 0;
		o.connect(z);
		z.connect(this.maitre);
		o.onended = () => {
			z.disconnect();
			fn();
		};
		o.start();
		o.stop(t);
	}

	ambiance(nom: Ambiance, fondu = 1.5) {
		if (nom === this.nom) return;
		const t = this.ctx.currentTime;
		const f = Math.max(0.03, fini(fondu, 1.5));
		const ancienne = this.courante;
		if (ancienne) {
			const g = ancienne.sortie.gain;
			g.cancelScheduledValues(t);
			g.setValueAtTime(g.value, t);
			g.linearRampToValueAtTime(0, t + f);
			ancienne.couche.arreter(t + f + 0.05);
			this.apres(t + f + 0.1, () => {
				ancienne.sortie.disconnect();
				ancienne.envoi.disconnect();
			});
		}
		this.nom = nom;
		this.courante = null;
		const fabrique = AMBIANCES[nom];
		if (!fabrique) return;
		const sortie = this.ctx.createGain();
		sortie.gain.setValueAtTime(0, t);
		sortie.gain.linearRampToValueAtTime(1, t + f);
		sortie.connect(this.ambiances);
		const envoi = this.ctx.createGain();
		sortie.connect(envoi);
		envoi.connect(this.reverb);
		const couche = fabrique(this, sortie, t, this.reglages);
		envoi.gain.value = couche.reverb ?? 0;
		this.courante = { sortie, envoi, couche };
		this.planifie = t;
	}

	/** Programme les événements de l'ambiance jusqu'à `horizon` secondes devant l'horloge. */
	planifier(horizon: number) {
		const p = this.courante?.couche;
		if (!p?.planifier) return;
		const t = this.ctx.currentTime;
		const de = Math.max(this.planifie, t);
		const a = t + horizon;
		if (a <= de) return;
		p.planifier(de, a);
		this.planifie = a;
	}

	regler(cle: string, valeur: number) {
		if (!Number.isFinite(valeur)) return;
		this.reglages[cle] = valeur;
		this.courante?.couche.regler?.(cle, valeur, this.ctx.currentTime, 0.18);
	}

	/** Laisse passer un appel s'il est assez éloigné du précédent de même nom. */
	private cadence(cle: string, t: number, ecart: number): boolean {
		const d = this.derniers.get(cle);
		if (d !== undefined && t - d < ecart) return false;
		this.derniers.set(cle, t);
		return true;
	}

	jouer(effet: Effet, o: { hauteur?: number; volume?: number; pan?: number } = {}) {
		const recette = EFFETS[effet];
		if (!recette || this.actifs > 48) return;
		const t = this.ctx.currentTime + 0.005;
		if (!this.cadence(effet, t, 0.012)) return;
		const hauteur = fini(o.hauteur, 0);
		recette(this, t, {
			hauteur,
			ratio: 2 ** (borne(hauteur, -24, 24) / 12),
			volume: borne(fini(o.volume, 1), 0, 2),
			pan: borne(fini(o.pan, 0), -1, 1),
			salle: NOTE_SALLE[this.nom] ?? 0
		});
	}

	voixFrugal(caractere: string, stade: number) {
		const d = degre(caractere);
		const t = this.ctx.currentTime + 0.005;
		if (d < 0 || this.actifs > 48 || !this.cadence('voix-frugal', t, 0.04)) return;
		// chaque stade descend de deux degrés et arrondit le timbre
		const st = borne(Math.round(fini(stade, 0)), 0, 4);
		const tr = new Trait(this, { vol: 0.8 - 0.05 * st, reverb: 0.08 + 0.05 * st });
		graine(tr, t, penta(5 + d - 2 * st), {
			vol: 0.5,
			attaque: 0.004 + 0.004 * st,
			duree: 0.13 + 0.035 * st,
			eclat: 1 - 0.22 * st
		});
		tr.clore();
	}

	voixObscure(caractere: string) {
		const d = degre(caractere);
		const t = this.ctx.currentTime + 0.005;
		if (d < 0 || !this.cadence('voix-obscure', t, 0.32)) return;
		// la gamme de Frugal, deux octaves plus bas, avec une longue queue
		const tr = new Trait(this, { vol: 0.42, reverb: 0.5 });
		graine(tr, t, penta(d - 5), { vol: 0.5, attaque: 0.08, duree: 2.6, eclat: 1 });
		tr.clore();
	}
}
