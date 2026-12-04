// Outils communs du son : notes, hasard, enveloppes et « traits » (petits graphes jetables).

/** Ré 4, la note de base. Tout le site est en ré majeur / si mineur. */
export const RE4 = 293.6648;
/** Fréquence à n demi-tons du ré 4. */
export const demi = (n: number) => RE4 * 2 ** (n / 12);
const PENTA = [0, 2, 4, 7, 9];
/** Degré d de la pentatonique de ré (ré mi fa# la si), 0 = ré 4, 5 = ré 5, -5 = ré 3. */
export const penta = (d: number) =>
	demi(12 * Math.floor(d / 5) + PENTA[((Math.round(d) % 5) + 5) % 5]);
/** Le motif commun à Frugal et à l'IA obscure : ré, fa dièse, la. */
export const MOTIF = [0, 4, 7] as const;

export const alea = (a: number, b: number) => a + Math.random() * (b - a);
export const borne = (x: number, a: number, b: number) => Math.min(b, Math.max(a, x));
export const fini = (x: number | undefined, defaut: number) =>
	typeof x === 'number' && Number.isFinite(x) ? x : defaut;
export const lisse = (a: number, b: number, x: number) => {
	const u = borne((x - a) / (b - a), 0, 1);
	return u * u * (3 - 2 * u);
};

/** Ce qu'un trait attend du graphe qui l'accueille. */
export interface Socle {
	readonly ctx: BaseAudioContext;
	/** Bus des effets ponctuels. */
	readonly effets: AudioNode;
	/** Entrée de la réverbération partagée. */
	readonly reverb: AudioNode;
	readonly bruitBlanc: AudioBuffer;
	/** Nombre de traits encore branchés. */
	actifs: number;
}

/** Attaque linéaire puis décroissance exponentielle : jamais de clic. */
export function percu(p: AudioParam, t: number, crete: number, attaque: number, duree: number) {
	p.setValueAtTime(0, t);
	p.linearRampToValueAtTime(crete, t + attaque);
	p.setTargetAtTime(0, t + attaque, duree / 6);
}

/** Montée, tenue, descente. */
export function arche(
	p: AudioParam,
	t: number,
	crete: number,
	montee: number,
	tenue: number,
	descente: number
) {
	p.setValueAtTime(0, t);
	p.linearRampToValueAtTime(crete, t + montee);
	p.setValueAtTime(crete, t + montee + tenue);
	p.linearRampToValueAtTime(0, t + montee + tenue + descente);
}

export interface OptionsTrait {
	vol?: number;
	pan?: number;
	/** Part envoyée à la réverbération. */
	reverb?: number;
	/** Sortie du trait (par défaut le bus des effets). */
	vers?: AudioNode;
}

/**
 * Un trait : quelques sources éphémères derrière un seul gain.
 * `clore()` débranche tout quand la dernière source s'arrête.
 */
export class Trait {
	readonly entree: GainNode;
	private readonly ctx: BaseAudioContext;
	private readonly bouts: AudioNode[] = [];
	private derniere: AudioScheduledSourceNode | null = null;
	private fin = 0;

	constructor(
		private readonly s: Socle,
		o: OptionsTrait = {}
	) {
		const c = (this.ctx = s.ctx);
		this.entree = c.createGain();
		this.entree.gain.value = o.vol ?? 1;
		let bout: AudioNode = this.entree;
		if (o.pan && typeof c.createStereoPanner === 'function') {
			const p = c.createStereoPanner();
			p.pan.value = borne(o.pan, -1, 1);
			bout.connect(p);
			bout = p;
		}
		bout.connect(o.vers ?? s.effets);
		this.bouts.push(bout);
		if (o.reverb) {
			const e = c.createGain();
			e.gain.value = o.reverb;
			bout.connect(e);
			e.connect(s.reverb);
			this.bouts.push(e);
		}
		s.actifs++;
	}

	private suivre(n: AudioScheduledSourceNode, fin: number) {
		n.stop(fin);
		if (fin >= this.fin) {
			this.fin = fin;
			this.derniere = n;
		}
	}

	osc(type: OscillatorType, f: number, debut: number, fin: number): OscillatorNode {
		const o = this.ctx.createOscillator();
		o.type = type;
		o.frequency.value = f;
		o.start(debut);
		this.suivre(o, fin);
		return o;
	}

	bruit(debut: number, fin: number, vitesse = 1): AudioBufferSourceNode {
		const b = this.ctx.createBufferSource();
		b.buffer = this.s.bruitBlanc;
		b.loop = true;
		b.playbackRate.value = vitesse;
		b.start(debut, Math.random() * (this.s.bruitBlanc.duration - 0.2));
		this.suivre(b, fin);
		return b;
	}

	gain(v = 0, vers: AudioNode = this.entree): GainNode {
		const g = this.ctx.createGain();
		g.gain.value = v;
		g.connect(vers);
		return g;
	}

	filtre(type: BiquadFilterType, f: number, q = 0.7, vers: AudioNode = this.entree) {
		const b = this.ctx.createBiquadFilter();
		b.type = type;
		b.frequency.value = f;
		b.Q.value = q;
		b.connect(vers);
		return b;
	}

	/** Oscillateur + enveloppe percussive. Rend l'oscillateur pour animer sa hauteur. */
	ton(
		type: OscillatorType,
		f: number,
		t: number,
		crete: number,
		attaque: number,
		duree: number,
		vers: AudioNode = this.entree
	): OscillatorNode {
		const o = this.osc(type, f, t, t + attaque + duree);
		const g = this.gain(0, vers);
		percu(g.gain, t, crete, attaque, duree);
		o.connect(g);
		return o;
	}

	/** Bruit filtré + enveloppe percussive. Rend le filtre pour l'animer. */
	souffle(
		type: BiquadFilterType,
		f: number,
		q: number,
		t: number,
		crete: number,
		attaque: number,
		duree: number,
		vers: AudioNode = this.entree
	): BiquadFilterNode {
		const g = this.gain(0, vers);
		percu(g.gain, t, crete, attaque, duree);
		const b = this.filtre(type, f, q, g);
		this.bruit(t, t + attaque + duree).connect(b);
		return b;
	}

	/** À appeler une fois toutes les sources créées. */
	clore() {
		const liberer = () => {
			for (const b of this.bouts) b.disconnect();
			this.s.actifs--;
		};
		if (this.derniere) this.derniere.onended = liberer;
		else liberer();
	}
}

export interface Graine {
	vol: number;
	attaque: number;
	duree: number;
	/** 0 : sinus rond, 1 : note claire avec ses deux partiels. */
	eclat: number;
}

/** Le timbre de Frugal et de l'IA obscure : une note de graine, fondamentale et deux partiels brefs. */
export function graine(tr: Trait, t: number, f: number, o: Graine) {
	tr.ton('sine', f, t, o.vol, o.attaque, o.duree);
	if (o.eclat > 0.05) {
		tr.ton('sine', f * 2, t, o.vol * 0.3 * o.eclat, o.attaque, o.duree * 0.5);
		tr.ton('sine', f * 3, t, o.vol * 0.12 * o.eclat, o.attaque, o.duree * 0.3);
	}
}
