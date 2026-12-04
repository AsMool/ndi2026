// Les ambiances : peu de nœuds permanents, et des événements semés au fil du temps.
import type { Ambiance } from './moteur';
import { Trait, alea, arche, demi, lisse, penta, type Socle } from './outils';

export interface Couche {
	/** Part de l'ambiance envoyée à la réverbération. */
	reverb?: number;
	/** Programme les événements génératifs entre deux instants. */
	planifier?(de: number, a: number): void;
	/** `tau` : constante de temps du glissement, 0 pour une valeur immédiate. */
	regler?(cle: string, valeur: number, t: number, tau: number): void;
	arreter(t: number): void;
}

export type Fabrique = (
	s: Socle,
	sortie: AudioNode,
	t: number,
	reglages: Readonly<Record<string, number>>
) => Couche;

function brancher(de: AudioNode, vers: AudioNode | AudioParam) {
	if (vers instanceof AudioNode) de.connect(vers);
	else de.connect(vers);
}

function glisser(p: AudioParam, v: number, t: number, tau: number) {
	if (tau > 0) p.setTargetAtTime(v, t, tau);
	else p.setValueAtTime(v, t);
}

/** Crée les nœuds permanents d'une ambiance et sait les arrêter. */
class Atelier {
	private readonly sources: AudioScheduledSourceNode[] = [];
	constructor(
		readonly s: Socle,
		readonly t: number
	) {}

	gain(v: number, vers: AudioNode | AudioParam): GainNode {
		const g = this.s.ctx.createGain();
		g.gain.value = v;
		brancher(g, vers);
		return g;
	}

	filtre(type: BiquadFilterType, f: number, q: number, vers: AudioNode): BiquadFilterNode {
		const b = this.s.ctx.createBiquadFilter();
		b.type = type;
		b.frequency.value = f;
		b.Q.value = q;
		b.connect(vers);
		return b;
	}

	/** Oscillateur tenu, derrière son propre gain. */
	osc(type: OscillatorType, f: number, vers: AudioNode | AudioParam, niveau = 1): OscillatorNode {
		const o = this.s.ctx.createOscillator();
		o.type = type;
		o.frequency.value = f;
		o.connect(this.gain(niveau, vers));
		o.start(this.t);
		this.sources.push(o);
		return o;
	}

	/** Oscillation lente appliquée à un paramètre. */
	lfo(f: number, profondeur: number, vers: AudioParam) {
		return this.osc('sine', f, vers, profondeur);
	}

	boucle(tampon: AudioBuffer, vers: AudioNode, vitesse = 1, decalage = 0): AudioBufferSourceNode {
		const b = this.s.ctx.createBufferSource();
		b.buffer = tampon;
		b.loop = true;
		b.playbackRate.value = vitesse;
		b.connect(vers);
		b.start(this.t, decalage);
		this.sources.push(b);
		return b;
	}

	bruit(vers: AudioNode, vitesse = 1) {
		return this.boucle(this.s.bruitBlanc, vers, vitesse, Math.random());
	}

	/** Démarre une source montée à la main et la suit comme les autres. */
	lancer(n: OscillatorNode | AudioBufferSourceNode, decalage = 0) {
		if (n instanceof AudioBufferSourceNode) n.start(this.t, decalage);
		else n.start(this.t);
		this.sources.push(n);
	}

	arreter(t: number) {
		for (const n of this.sources) {
			try {
				n.stop(t);
			} catch {
				/* déjà arrêtée */
			}
		}
	}
}

/** Sème des événements à intervalles variables. */
function semeur(intervalle: () => number, semer: (t: number) => void, premier = 0.4) {
	let prochain = -1;
	return (de: number, a: number) => {
		if (prochain < 0) prochain = de + premier;
		else if (prochain < de) prochain = de + intervalle() * Math.random();
		while (prochain < a) {
			semer(prochain);
			prochain += intervalle();
		}
	};
}

const entier = (a: number, b: number) => Math.floor(alea(a, b + 1));

// ─── La base, le voyage, l'IA obscure ───

const banquise: Fabrique = (s, sortie, t) => {
	const a = new Atelier(s, t);
	// vent froid : un bruit filtré qui respire lentement
	const gv = a.gain(0.26, sortie);
	const fv = a.filtre('bandpass', 430, 0.7, gv);
	a.bruit(fv, 0.8);
	a.lfo(0.07, 190, fv.frequency);
	a.lfo(0.045, 0.12, gv.gain);
	// bourdon grave
	a.osc('sine', demi(-24), sortie, 0.11);
	// vieil écran cathodique : le ronflement du secteur et son grésillement
	a.osc('sawtooth', 49, a.filtre('lowpass', 240, 0.7, sortie), 0.07);
	a.osc('sawtooth', 98, a.filtre('bandpass', 1180, 4, sortie), 0.02);
	// de rares craquements de glace
	const craquer = semeur(
		() => alea(7, 16),
		(q) => {
			const tr = new Trait(s, { vers: sortie, pan: alea(-0.7, 0.7), vol: alea(0.5, 1) });
			let x = q;
			for (let i = entier(2, 5); i > 0; i--) {
				tr.souffle('bandpass', alea(1500, 3600), 3, x, alea(0.25, 0.6), 0.002, alea(0.012, 0.04));
				x += alea(0.02, 0.11);
			}
			if (Math.random() < 0.5) {
				const o = tr.ton('sine', 260, q, 0.3, 0.003, 0.09);
				o.frequency.exponentialRampToValueAtTime(110, q + 0.08);
			}
			tr.clore();
		},
		2.5
	);
	return { reverb: 0.25, planifier: craquer, arreter: (q) => a.arreter(q) };
};

const tunnel: Fabrique = (s, sortie, t, r) => {
	const c = s.ctx;
	const a = new Atelier(s, t);
	const ouverture = a.filtre('highpass', 30, 0.5, sortie);
	const bus = a.gain(0, ouverture);
	// une rampe en boucle pilote la hauteur et le volume de chaque voix
	const rampe = c.createBuffer(1, c.sampleRate, c.sampleRate);
	const d = rampe.getChannelData(0);
	for (let i = 0; i < d.length; i++) d[i] = (i / d.length) * 2 - 1;
	const cloche = new Float32Array(513);
	for (let i = 0; i < cloche.length; i++) cloche[i] = Math.cos(Math.PI * (i / 512 - 0.5)) ** 2;
	const N = 4;
	const voix = a.gain(0.11, bus);
	const rampes: AudioBufferSourceNode[] = [];
	for (let i = 0; i < N; i++) {
		// chaque voix monte de quatre octaves, une octave au-dessus de la précédente
		const niveau = a.gain(0, voix);
		const o = c.createOscillator();
		o.frequency.value = demi(0);
		o.connect(niveau);
		const forme = c.createWaveShaper();
		forme.curve = cloche;
		forme.connect(niveau.gain);
		const b = c.createBufferSource();
		b.buffer = rampe;
		b.loop = true;
		b.connect(a.gain(2400, o.detune));
		b.connect(forme);
		a.lancer(o);
		a.lancer(b, i / N);
		rampes.push(b);
	}
	// le souffle du déplacement
	const gs = a.gain(0.05, bus);
	const fs = a.filtre('bandpass', 400, 0.7, gs);
	a.bruit(fs);

	const regler = (cle: string, x: number, q: number, tau: number) => {
		if (cle !== 'avance') return;
		const v = Math.min(1, Math.max(0, x));
		// la fin du voyage : tout s'éclaircit et s'éteint
		const fin = lisse(0.8, 1, v);
		for (const b of rampes) glisser(b.playbackRate, 0.1 + 0.55 * v * v, q, tau);
		glisser(fs.frequency, 400 + 2600 * v, q, tau);
		glisser(gs.gain, 0.05 + 0.22 * v, q, tau);
		glisser(bus.gain, (0.5 + 0.5 * v) * (1 - fin), q, tau);
		glisser(ouverture.frequency, 30 + 4000 * fin * fin, q, tau);
	};
	regler('avance', r.avance ?? 0, t, 0);
	return {
		reverb: 0.2,
		regler,
		arreter: (q) => a.arreter(q)
	};
};

const obscure: Fabrique = (s, sortie, t) => {
	const a = new Atelier(s, t);
	const bus = a.gain(0.6, sortie);
	// ré majeur très ouvert ; chaque note est doublée à une fraction de hertz : l'accord bat
	const notes: [number, number, number][] = [
		[demi(-24), 0.31, 0.2],
		[demi(-17), 0.43, 0.13],
		[demi(-8), 0.57, 0.07],
		[demi(-5), 0.23, 0.035]
	];
	for (const [f, battement, niveau] of notes) {
		const g = a.gain(niveau, bus);
		a.osc('sine', f, g);
		a.osc('sine', f + battement, g);
	}
	a.lfo(0.04, 0.15, bus.gain);
	return { reverb: 0.5, arreter: (q) => a.arreter(q) };
};

// ─── Les huit salles ───

/** 2006 : clochettes cristallines, brillantes, espacées. */
const e2006: Fabrique = (s, sortie) => {
	const cloche = (q: number, d: number, vol: number) => {
		const f = penta(d);
		const tr = new Trait(s, { vers: sortie, pan: alea(-0.6, 0.6), vol });
		tr.ton('sine', f, q, 0.5, 0.004, 1.8);
		tr.ton('sine', f * 2, q, 0.2, 0.004, 0.9);
		tr.ton('sine', f * 4.2, q, 0.07, 0.003, 0.25);
		tr.clore();
	};
	return {
		reverb: 0.5,
		planifier: semeur(
			() => alea(1.8, 4.4),
			(q) => {
				const d = entier(5, 12);
				cloche(q, d, alea(0.5, 0.8));
				if (Math.random() < 0.35) cloche(q + alea(0.12, 0.22), d + entier(1, 2), 0.4);
			}
		),
		arreter: () => {}
	};
};

/** 2010 : nappe chaude et quelques notes de bois. */
const e2010: Fabrique = (s, sortie, t) => {
	const a = new Atelier(s, t);
	const f = a.filtre('lowpass', 520, 0.5, sortie);
	a.osc('triangle', demi(-12), f, 0.16);
	a.osc('triangle', demi(-5) + 0.3, f, 0.12);
	a.osc('triangle', demi(4), f, 0.08);
	a.lfo(0.06, 150, f.frequency);
	return {
		reverb: 0.3,
		planifier: semeur(
			() => alea(3.5, 8),
			(q) => {
				const n = penta(entier(-5, 3));
				const tr = new Trait(s, { vers: sortie, pan: alea(-0.4, 0.4), vol: alea(0.5, 0.8) });
				tr.ton('sine', n, q, 0.5, 0.004, 0.55);
				tr.ton('sine', n * 4, q, 0.1, 0.003, 0.07);
				tr.clore();
			},
			2
		),
		arreter: (q) => a.arreter(q)
	};
};

/** 2014 : notes pures, nettes, très espacées. */
const e2014: Fabrique = (s, sortie) => {
	let cote = 1;
	return {
		reverb: 0.12,
		planifier: semeur(
			() => alea(4, 7.5),
			(q) => {
				cote = -cote;
				const tr = new Trait(s, { vers: sortie, pan: 0.35 * cote, vol: 0.7 });
				tr.ton('sine', penta(entier(0, 9)), q, 0.5, 0.006, 1.3);
				tr.clore();
			},
			0.8
		),
		arreter: () => {}
	};
};

/** 2018 : accords feutrés qui se relaient lentement. */
const e2018: Fabrique = (s, sortie) => {
	const accords = [
		[-15, -8, -5, 0],
		[-19, -12, -8, -3],
		[-20, -12, -5, 2]
	];
	let n = 0;
	return {
		reverb: 0.4,
		planifier: semeur(
			() => alea(7.5, 9),
			(q) => {
				const tr = new Trait(s, { vers: sortie, vol: 0.8 });
				const voile = tr.filtre('lowpass', 620, 0.5);
				for (const note of accords[n++ % accords.length]) {
					const g = tr.gain(0, voile);
					arche(g.gain, q, 0.13, 3, 2, 4.5);
					tr.osc('triangle', demi(note) + alea(-0.3, 0.3), q, q + 9.6).connect(g);
				}
				tr.clore();
			},
			0.1
		),
		arreter: () => {}
	};
};

const grains = new WeakMap<BaseAudioContext, AudioBuffer>();

/** Huit secondes de grains (notes brèves et sable), calculées une fois et jouées en boucle. */
function tamponGrains(c: BaseAudioContext): AudioBuffer {
	const pret = grains.get(c);
	if (pret) return pret;
	const fe = c.sampleRate;
	const n = Math.floor(fe * 8);
	const b = c.createBuffer(2, n, fe);
	for (let k = 0; k < 210; k++) {
		const d = b.getChannelData(k % 2);
		const sable = k % 4 === 3;
		const long = Math.floor(fe * (sable ? alea(0.008, 0.03) : alea(0.035, 0.11)));
		const debut = Math.floor(Math.random() * n);
		const amp = sable ? alea(0.02, 0.05) : alea(0.06, 0.2);
		const w = (2 * Math.PI * penta(entier(0, 11))) / fe;
		for (let i = 0; i < long; i++) {
			const fenetre = 0.5 - 0.5 * Math.cos((2 * Math.PI * i) / long);
			const x = sable ? Math.random() * 2 - 1 : Math.sin(w * i);
			d[(debut + i) % n] += amp * fenetre * x;
		}
	}
	grains.set(c, b);
	return b;
}

/** 2022 : texture granuleuse douce. */
const e2022: Fabrique = (s, sortie, t) => {
	const a = new Atelier(s, t);
	const f = a.filtre('lowpass', 3400, 0.5, sortie);
	const tampon = tamponGrains(s.ctx);
	// la même boucle à l'octave inférieure, deux fois plus lente : le dessin ne se répète pas
	a.boucle(tampon, a.gain(0.5, f), 1);
	a.boucle(tampon, a.gain(0.6, f), 0.5, 3);
	return { reverb: 0.3, arreter: (q) => a.arreter(q) };
};

/** 2027 : presque rien, quelques notes mates comme sur du papier. */
const e2027: Fabrique = (s, sortie) => {
	const note = (q: number, d: number, vol: number) => {
		const tr = new Trait(s, { vers: sortie, pan: alea(-0.3, 0.3), vol });
		tr.ton('triangle', penta(d), q, 0.6, 0.008, 0.22, tr.filtre('lowpass', 480, 0.5));
		tr.souffle('bandpass', 2600, 0.7, q, 0.05, 0.01, 0.07);
		tr.clore();
	};
	return {
		reverb: 0,
		planifier: semeur(
			() => alea(5.5, 10),
			(q) => {
				const d = entier(-2, 4);
				note(q, d, 0.8);
				if (Math.random() < 0.4) note(q + 0.36, d - entier(1, 2), 0.6);
			},
			1.2
		),
		arreter: () => {}
	};
};

/** 2034 : un bourdon chaud et bas. */
const e2034: Fabrique = (s, sortie, t) => {
	const a = new Atelier(s, t);
	const bus = a.gain(0.6, sortie);
	a.osc('triangle', demi(-24), a.filtre('lowpass', 220, 0.5, bus), 0.3);
	a.osc('sine', demi(-17) + 0.2, bus, 0.11);
	a.osc('sine', demi(-12) - 0.25, bus, 0.07);
	a.lfo(0.05, 0.13, bus.gain);
	return { reverb: 0.15, arreter: (q) => a.arreter(q) };
};

/** 2042 : un seul son tenu, très pur. C'est le la que l'aube gardera au centre de son accord. */
const e2042: Fabrique = (s, sortie, t) => {
	const a = new Atelier(s, t);
	const bus = a.gain(0.085, sortie);
	a.osc('sine', demi(7), bus);
	a.lfo(0.07, 0.02, bus.gain);
	return { reverb: 0.3, arreter: (q) => a.arreter(q) };
};

/** L'aube : autour du la tenu, l'accord de ré s'ouvre vers le grave et l'aigu. */
const aube: Fabrique = (s, sortie, t, r) => {
	const a = new Atelier(s, t);
	const bus = a.gain(1, sortie);
	// [note, entrée, pleine présence, niveau]
	const voix: [number, number, number, number][] = [
		[7, -1, 0, 0.085],
		[0, 0.05, 0.3, 0.08],
		[4, 0.15, 0.45, 0.06],
		[-5, 0.3, 0.6, 0.07],
		[12, 0.4, 0.7, 0.045],
		[-12, 0.5, 0.85, 0.08],
		[16, 0.6, 0.95, 0.028],
		[19, 0.7, 1, 0.016],
		[-24, 0.75, 1, 0.07]
	];
	const niveaux = voix.map(([note]) => {
		const g = a.gain(0, bus);
		a.osc('sine', demi(note) + (note === 7 ? 0 : alea(-0.2, 0.2)), g);
		return g;
	});
	a.lfo(0.06, 0.08, bus.gain);
	const regler = (cle: string, x: number, q: number, tau: number) => {
		if (cle !== 'aube') return;
		voix.forEach(([, de, plein, niveau], i) =>
			glisser(niveaux[i].gain, niveau * lisse(de, plein, x), q, tau)
		);
	};
	regler('aube', r.aube ?? 0, t, 0);
	return { reverb: 0.45, regler, arreter: (q) => a.arreter(q) };
};

export const AMBIANCES: Partial<Record<Ambiance, Fabrique>> = {
	banquise,
	tunnel,
	obscure,
	e2006,
	e2010,
	e2014,
	e2018,
	e2022,
	e2027,
	e2034,
	e2042,
	aube
};

/** Note de chaque salle, en demi-tons depuis ré 4 : la visite monte la gamme de ré, de ré à ré. */
export const NOTE_SALLE: Partial<Record<Ambiance, number>> = {
	obscure: -12,
	e2006: 0,
	e2010: 2,
	e2014: 4,
	e2018: 5,
	e2022: 7,
	e2027: 9,
	e2034: 11,
	e2042: 12,
	aube: 12
};
