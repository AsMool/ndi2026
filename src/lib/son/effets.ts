// Les effets ponctuels. Chaque recette crée un ou deux traits, qui se libèrent seuls.
import type { Effet } from './moteur';
import { MOTIF, Trait, alea, arche, borne, demi, graine, penta, type Socle } from './outils';

export interface Jeu {
	/** Transposition demandée, en demi-tons. */
	hauteur: number;
	/** La même, en rapport de fréquences. */
	ratio: number;
	volume: number;
	pan: number;
	/** Note de la salle en cours, en demi-tons depuis ré 4. */
	salle: number;
}

type Recette = (s: Socle, t: number, o: Jeu) => void;

/** Le motif ré, fa dièse, la, à l'octave et à la vitesse voulues. */
function motif(
	tr: Trait,
	t: number,
	octave: number,
	pas: number,
	ratio: number,
	note: { vol: number; attaque: number; duree: number; eclat: number },
	derniere = 1
) {
	MOTIF.forEach((n, i) =>
		graine(tr, t + i * pas, demi(n + 12 * octave) * ratio, {
			...note,
			duree: note.duree * (i === 2 ? derniere : 1)
		})
	);
}

/** Courbe en escalier : réduit la résolution du signal. */
function escalier(marches: number): Float32Array<ArrayBuffer> {
	const c = new Float32Array(1024);
	for (let i = 0; i < c.length; i++) {
		const x = (i / (c.length - 1)) * 2 - 1;
		c[i] = Math.round(x * marches) / marches;
	}
	return c;
}

const touche: Recette = (s, t, o) => {
	const r = o.ratio * alea(0.88, 1.14);
	const tr = new Trait(s, { vol: 1.7 * o.volume * alea(0.8, 1.1), pan: o.pan + alea(-0.2, 0.2) });
	// le claquement, puis le fond de course
	tr.souffle('bandpass', 2300 * r, 1.4, t, 0.5, 0.002, 0.03);
	const c = tr.ton('sine', 190 * r, t, 0.45, 0.003, 0.05);
	c.frequency.exponentialRampToValueAtTime(105 * r, t + 0.045);
	// la remontée de la touche, plus faible
	tr.souffle('bandpass', 3000 * r, 1.8, t + alea(0.06, 0.1), 0.13, 0.002, 0.02);
	tr.clore();
};

const valider: Recette = (s, t, o) => {
	const r = o.ratio * alea(0.95, 1.05);
	const tr = new Trait(s, { vol: 1.6 * o.volume, pan: o.pan, reverb: 0.06 });
	tr.souffle('bandpass', 1500 * r, 1.1, t, 0.5, 0.003, 0.05);
	const c = tr.ton('sine', 130 * r, t, 0.6, 0.004, 0.1);
	c.frequency.exponentialRampToValueAtTime(68 * r, t + 0.08);
	// le ressort de la grande touche
	tr.souffle('bandpass', 2100 * r, 1.5, t + 0.11, 0.16, 0.003, 0.03);
	tr.ton('sine', 150 * r, t + 0.11, 0.12, 0.004, 0.05);
	tr.clore();
};

const aspire: Recette = (s, t, o) => {
	const d = 1.6;
	const tr = new Trait(s, { vol: 0.8 * o.volume, pan: o.pan, reverb: 0.3 });
	// souffle inversé : il enfle puis se coupe net
	const gb = tr.gain(0);
	gb.gain.setValueAtTime(0.002, t);
	gb.gain.exponentialRampToValueAtTime(0.4, t + d);
	gb.gain.linearRampToValueAtTime(0, t + d + 0.05);
	const fb = tr.filtre('bandpass', 180, 1.1, gb);
	fb.frequency.setValueAtTime(180, t);
	fb.frequency.exponentialRampToValueAtTime(3000, t + d);
	tr.bruit(t, t + d + 0.08).connect(fb);
	// la montée : deux octaves de ré
	const gt = tr.gain(0);
	gt.gain.setValueAtTime(0.002, t);
	gt.gain.exponentialRampToValueAtTime(0.16, t + d);
	gt.gain.linearRampToValueAtTime(0, t + d + 0.05);
	const ft = tr.filtre('lowpass', 1600, 0.7, gt);
	const m = tr.osc('triangle', demi(-12) * o.ratio, t, t + d + 0.08);
	m.frequency.setValueAtTime(demi(-12) * o.ratio, t);
	m.frequency.exponentialRampToValueAtTime(demi(12) * o.ratio, t + d);
	m.connect(ft);
	tr.clore();
};

const retour: Recette = (s, t, o) => {
	const tr = new Trait(s, { vol: 1.4 * o.volume, pan: o.pan, reverb: 0.25 });
	const c = tr.ton('sine', 96 * o.ratio, t, 0.7, 0.006, 0.5);
	c.frequency.exponentialRampToValueAtTime(36 * o.ratio, t + 0.28);
	tr.souffle('lowpass', 380, 0.7, t, 0.5, 0.005, 0.18);
	tr.clore();
};

const glitch: Recette = (s, t, o) => {
	const d = 0.26;
	const tr = new Trait(s, { vol: 0.34 * o.volume, pan: o.pan });
	// porte hachée au hasard
	const porte = tr.gain(0);
	const doux = tr.filtre('lowpass', 3200, 0.5, porte);
	const bande = tr.filtre('bandpass', 1400 * o.ratio, 0.8, doux);
	const ecrase = s.ctx.createWaveShaper();
	ecrase.curve = escalier(5);
	ecrase.connect(doux);
	const pasN = 22;
	const notes = [-12, 0, 7, 12, 19];
	const o1 = tr.osc('sine', demi(0), t, t + d + 0.02);
	const go = tr.gain(0.5, ecrase);
	o1.connect(go);
	for (let i = 0; i < pasN; i++) {
		const q = t + (i * d) / pasN;
		porte.gain.setValueAtTime(Math.random() < 0.35 ? 0 : alea(0.3, 1), q);
		if (i % 3 === 0)
			o1.frequency.setValueAtTime(
				demi(notes[Math.floor(Math.random() * notes.length)]) * o.ratio,
				q
			);
	}
	porte.gain.setValueAtTime(0, t + d);
	const gn = tr.gain(0.6, bande);
	tr.bruit(t, t + d + 0.02, 0.6).connect(gn);
	tr.clore();
};

const repare: Recette = (s, t, o) => {
	const tr = new Trait(s, { vol: 0.42 * o.volume, pan: o.pan, reverb: 0.28 });
	const note = { vol: 0.5, attaque: 0.005, duree: 0.25, eclat: 0.9 };
	// élan : ré 4, la 4
	graine(tr, t, demi(0) * o.ratio, { ...note, vol: 0.35 });
	graine(tr, t + 0.065, demi(7) * o.ratio, { ...note, vol: 0.4 });
	// puis le motif, à la vitesse de Frugal
	motif(tr, t + 0.14, 1, 0.085, o.ratio, note, 4);
	tr.ton('sine', demi(24) * o.ratio, t + 0.31, 0.07, 0.01, 0.8);
	tr.clore();
};

const indice: Recette = (s, t, o) => {
	const tr = new Trait(s, { vol: 0.62 * o.volume, pan: o.pan, reverb: 0.22 });
	tr.ton('sine', demi(9) * o.ratio, t, 0.3, 0.02, 0.35);
	tr.ton('sine', demi(16) * o.ratio, t + 0.11, 0.26, 0.02, 0.6);
	tr.clore();
};

const erreur: Recette = (s, t, o) => {
	const tr = new Trait(s, { vol: 0.5 * o.volume, pan: o.pan });
	const mat = tr.filtre('lowpass', 750, 0.5);
	tr.ton('triangle', demi(4) * o.ratio, t, 0.5, 0.008, 0.15, mat);
	tr.ton('triangle', demi(2) * o.ratio, t + 0.17, 0.45, 0.008, 0.17, mat);
	tr.clore();
};

const saut: Recette = (s, t, o) => {
	const tr = new Trait(s, { vol: 1.5 * o.volume, pan: o.pan });
	const g = tr.gain(0);
	arche(g.gain, t, 0.3, 0.03, 0.02, 0.13);
	const f = tr.filtre('bandpass', 500, 1.2, g);
	f.frequency.setValueAtTime(500 * o.ratio, t);
	f.frequency.exponentialRampToValueAtTime(1900 * o.ratio, t + 0.16);
	tr.bruit(t, t + 0.2).connect(f);
	const m = tr.ton('sine', 280 * o.ratio, t, 0.14, 0.02, 0.14);
	m.frequency.exponentialRampToValueAtTime(580 * o.ratio, t + 0.13);
	tr.clore();
};

const atterrit: Recette = (s, t, o) => {
	// ici le volume est la force de l'impact
	const v = borne(o.volume, 0.1, 1.5);
	const tr = new Trait(s, { vol: 0.33 + 0.78 * v, pan: o.pan });
	const c = tr.ton('sine', 118 * o.ratio, t, 0.6, 0.005, 0.1 + 0.12 * v);
	c.frequency.exponentialRampToValueAtTime(50 * o.ratio, t + 0.1);
	tr.souffle('lowpass', 300 + 150 * v, 0.6, t, 0.35, 0.004, 0.07);
	tr.clore();
};

const rebond: Recette = (s, t, o) => {
	const d = 0.32;
	const tr = new Trait(s, { vol: 1.1 * o.volume, pan: o.pan });
	const doux = tr.filtre('lowpass', 1800, 0.6);
	const m = tr.ton('triangle', 230 * o.ratio, t, 0.5, 0.006, d - 0.02, doux);
	// ressort : la hauteur monte en tremblant de moins en moins
	const c = new Float32Array(64);
	for (let i = 0; i < c.length; i++) {
		const x = i / (c.length - 1);
		c[i] =
			230 * o.ratio * (1 + 0.9 * x) * (1 + 0.22 * Math.exp(-5 * x) * Math.sin(2 * Math.PI * 4 * x));
	}
	m.frequency.setValueCurveAtTime(c, t, d);
	tr.clore();
};

const glisse: Recette = (s, t, o) => {
	const tr = new Trait(s, { vol: 0.5 * o.volume, pan: o.pan });
	const g = tr.gain(0);
	arche(g.gain, t, 0.3, 0.05, 0.18, 0.25);
	const f = tr.filtre('bandpass', 3000, 0.9, g);
	f.frequency.setValueAtTime(3000 * o.ratio, t);
	f.frequency.exponentialRampToValueAtTime(1900 * o.ratio, t + 0.45);
	const h = tr.filtre('highpass', 1100, 0.5, f);
	tr.bruit(t, t + 0.5).connect(h);
	tr.clore();
};

const poisson: Recette = (s, t, o) => {
	// la hauteur compte ici en degrés de la gamme : chaque poisson monte d'une note
	const f = penta(5 + borne(Math.round(o.hauteur), 0, 9));
	const tr = new Trait(s, { vol: 1.2 * o.volume, pan: o.pan, reverb: 0.22 });
	const m = tr.ton('sine', f * 0.55, t, 0.5, 0.005, 0.24);
	m.frequency.exponentialRampToValueAtTime(f, t + 0.035);
	tr.ton('sine', f * 2, t + 0.03, 0.1, 0.004, 0.12);
	tr.clore();
};

const pas: Recette = (s, t, o) => {
	const tr = new Trait(s, { vol: 1.2 * o.volume * alea(0.7, 1), pan: o.pan + alea(-0.1, 0.1) });
	tr.souffle('lowpass', alea(520, 760), 0.6, t, 0.4, 0.003, 0.03);
	tr.ton('sine', alea(140, 190) * o.ratio, t, 0.3, 0.003, 0.035);
	tr.clore();
};

const porte: Recette = (s, t, o) => {
	const tr = new Trait(s, { vol: 0.6 * o.volume, pan: o.pan, reverb: 0.35 });
	const g = tr.gain(0);
	arche(g.gain, t, 0.24, 0.35, 0.05, 0.6);
	const f = tr.filtre('bandpass', 350, 0.8, g);
	f.frequency.setValueAtTime(350, t);
	f.frequency.exponentialRampToValueAtTime(1300, t + 0.4);
	f.frequency.exponentialRampToValueAtTime(600, t + 1);
	tr.bruit(t, t + 1.05).connect(f);
	// la note de la salle où l'on entre
	graine(tr, t + 0.3, demi(o.salle) * o.ratio, { vol: 0.4, attaque: 0.03, duree: 1.4, eclat: 0.6 });
	tr.clore();
};

/** Deux notes minuscules, montantes ou descendantes. */
const deuxNotes =
	(a: number, b: number): Recette =>
	(s, t, o) => {
		const tr = new Trait(s, { vol: 0.4 * o.volume, pan: o.pan });
		tr.ton('sine', demi(a) * o.ratio, t, 0.4, 0.005, 0.07);
		tr.ton('sine', demi(b) * o.ratio, t + 0.055, 0.4, 0.005, 0.1);
		tr.clore();
	};

const survol: Recette = (s, t, o) => {
	const tr = new Trait(s, { vol: 0.3 * o.volume, pan: o.pan });
	tr.ton('sine', demi(19) * o.ratio, t, 0.5, 0.005, 0.045);
	tr.clore();
};

const clic: Recette = (s, t, o) => {
	const tr = new Trait(s, { vol: 0.8 * o.volume, pan: o.pan });
	tr.souffle('bandpass', 1900 * o.ratio, 2, t, 0.5, 0.002, 0.012);
	tr.ton('sine', 520 * o.ratio, t, 0.4, 0.002, 0.03);
	tr.clore();
};

const frugalNote: Recette = (s, t, o) => {
	const tr = new Trait(s, { vol: 0.42 * o.volume, pan: o.pan, reverb: 0.15 });
	motif(tr, t, 1, 0.085, o.ratio, { vol: 0.5, attaque: 0.005, duree: 0.25, eclat: 1 }, 2.2);
	tr.clore();
};

const obscureNote: Recette = (s, t, o) => {
	// le même motif, deux octaves plus bas, presque dix fois plus lent
	const tr = new Trait(s, { vol: 0.5 * o.volume, pan: o.pan, reverb: 0.5 });
	motif(tr, t, -1, 0.8, o.ratio, { vol: 0.5, attaque: 0.09, duree: 3.2, eclat: 1 }, 1.3);
	tr.clore();
};

const revelation: Recette = (s, t, o) => {
	// le motif à toutes les octaves : chaque octave a sa place dans l'espace
	const octaves = [
		{ k: -2, vol: 0.5, pan: 0 },
		{ k: -1, vol: 0.55, pan: -0.45 },
		{ k: 0, vol: 0.5, pan: 0.45 },
		{ k: 1, vol: 0.3, pan: -0.75 },
		{ k: 2, vol: 0.13, pan: 0.75 }
	];
	for (const { k, vol, pan } of octaves) {
		const tr = new Trait(s, { vol: 0.3 * o.volume, pan: borne(pan + o.pan, -1, 1), reverb: 0.5 });
		MOTIF.forEach((n, i) => {
			const q = t + i * 0.85;
			const f = demi(n + 12 * k) * o.ratio;
			const voix = (frequence: number, niveau: number) => {
				const g = tr.gain(0);
				g.gain.setValueAtTime(0, q);
				g.gain.linearRampToValueAtTime(niveau, q + 0.05 + 0.03 * (2 - k));
				g.gain.setTargetAtTime(niveau * 0.55, q + 0.2, 0.4);
				g.gain.setTargetAtTime(0, t + 3.7, 0.42);
				tr.osc('sine', frequence, q, t + 6).connect(g);
			};
			voix(f, vol);
			if (k >= 0 && k < 2) voix(f * 2, vol * 0.16);
		});
		tr.clore();
	}
};

export const EFFETS: Record<Effet, Recette> = {
	touche,
	valider,
	aspire,
	retour,
	glitch,
	repare,
	indice,
	erreur,
	saut,
	atterrit,
	rebond,
	glisse,
	poisson,
	pas,
	porte,
	ouvre: deuxNotes(12, 19),
	ferme: deuxNotes(19, 12),
	survol,
	clic,
	'frugal-note': frugalNote,
	'obscure-note': obscureNote,
	revelation
};
