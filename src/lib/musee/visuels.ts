// Tracés des illustrations des œuvres : dessin au trait sur une grille 120 × 120.
// Tout est en currentColor ; chaque salle colorise et encadre à sa manière.

export interface Trace {
	/** Chemin SVG. */
	d: string;
	/** Petit détail plein (étoile, point, œil) au lieu d'un trait. */
	plein?: boolean;
	/** Transformation appliquée au tracé (rotation, translation). */
	tr?: string;
}

type Pt = [number, number];
type Brut = string | Trace;

const RAD = Math.PI / 180;
const n = (v: number) => Math.round(v * 10) / 10;

// ─── Petites formes de base ───

function cercle(cx: number, cy: number, r: number): string {
	return `M${n(cx - r)} ${n(cy)}a${r} ${r} 0 1 0 ${n(2 * r)} 0a${r} ${r} 0 1 0 ${n(-2 * r)} 0Z`;
}

function ellipse(cx: number, cy: number, rx: number, ry: number): string {
	return `M${n(cx - rx)} ${n(cy)}a${rx} ${ry} 0 1 0 ${n(2 * rx)} 0a${rx} ${ry} 0 1 0 ${n(-2 * rx)} 0Z`;
}

function rect(x: number, y: number, w: number, h: number, r = 0): string {
	if (r <= 0) return `M${n(x)} ${n(y)}h${n(w)}v${n(h)}h${n(-w)}Z`;
	return (
		`M${n(x + r)} ${n(y)}h${n(w - 2 * r)}a${r} ${r} 0 0 1 ${r} ${r}v${n(h - 2 * r)}` +
		`a${r} ${r} 0 0 1 ${-r} ${r}h${n(2 * r - w)}a${r} ${r} 0 0 1 ${-r} ${-r}v${n(2 * r - h)}` +
		`a${r} ${r} 0 0 1 ${r} ${-r}Z`
	);
}

function polaire(cx: number, cy: number, r: number, angle: number): Pt {
	return [cx + r * Math.cos(angle * RAD), cy + r * Math.sin(angle * RAD)];
}

/** Arc de cercle de a0 à a1 (degrés, sens horaire à l'écran, a1 > a0). */
function arc(cx: number, cy: number, r: number, a0: number, a1: number): string {
	const [x0, y0] = polaire(cx, cy, r, a0);
	const [x1, y1] = polaire(cx, cy, r, a1);
	const grand = a1 - a0 > 180 ? 1 : 0;
	return `M${n(x0)} ${n(y0)}A${r} ${r} 0 ${grand} 1 ${n(x1)} ${n(y1)}`;
}

/** Petits traits rayonnants autour d'un centre. */
function rayons(cx: number, cy: number, r0: number, r1: number, nb: number, phase = 0, etendue = 360): string {
	let d = '';
	const pas = etendue === 360 ? 360 / nb : etendue / (nb - 1);
	for (let i = 0; i < nb; i++) {
		const [x0, y0] = polaire(cx, cy, r0, phase + i * pas);
		const [x1, y1] = polaire(cx, cy, r1, phase + i * pas);
		d += `M${n(x0)} ${n(y0)}L${n(x1)} ${n(y1)}`;
	}
	return d;
}

/** Goutte, pointe en haut ; (cx, cy) est le centre de la partie ronde. */
function goutte(cx: number, cy: number, r: number): string {
	const h = 2.1 * r;
	return (
		`M${n(cx)} ${n(cy - h)}C${n(cx + 0.25 * r)} ${n(cy - 1.4 * r)} ${n(cx + r)} ${n(cy - 0.75 * r)} ${n(cx + r)} ${n(cy)}` +
		`A${r} ${r} 0 0 1 ${n(cx - r)} ${n(cy)}C${n(cx - r)} ${n(cy - 0.75 * r)} ${n(cx - 0.25 * r)} ${n(cy - 1.4 * r)} ${n(cx)} ${n(cy - h)}Z`
	);
}

/** Feuille en amande partant de (x, y) dans une direction donnée. */
function feuille(x: number, y: number, angle: number, long: number, large = long * 0.4): string {
	const c = Math.cos(angle * RAD);
	const s = Math.sin(angle * RAD);
	const p = (u: number, v: number) => `${n(x + u * c - v * s)} ${n(y + u * s + v * c)}`;
	return `M${p(0, 0)}Q${p(long * 0.45, -large)} ${p(long, 0)}Q${p(long * 0.55, large)} ${p(0, 0)}Z`;
}

/** La graine du musée : pointe en haut, ventre rond, un pli quand elle est assez grande. */
function graine(cx: number, cy: number, h: number, angle = 0): Trace[] {
	const w = h * 0.43;
	const a = h / 2;
	const tr = `translate(${cx} ${cy}) rotate(${angle})`;
	const corps =
		`M0 ${n(-a)}C${n(0.7 * w)} ${n(-0.3 * h)} ${n(w)} ${n(-0.06 * h)} ${n(w)} ${n(0.14 * h)}` +
		`C${n(w)} ${n(0.36 * h)} ${n(0.56 * w)} ${n(a)} 0 ${n(a)}` +
		`C${n(-0.56 * w)} ${n(a)} ${n(-w)} ${n(0.36 * h)} ${n(-w)} ${n(0.14 * h)}` +
		`C${n(-w)} ${n(-0.06 * h)} ${n(-0.7 * w)} ${n(-0.3 * h)} 0 ${n(-a)}Z`;
	const pli = `M${n(-0.02 * h)} ${n(-0.2 * h)}C${n(0.1 * h)} ${n(-0.06 * h)} ${n(0.1 * h)} ${n(0.1 * h)} ${n(0.02 * h)} ${n(0.24 * h)}`;
	return h >= 18 ? [{ d: corps, tr }, { d: pli, tr }] : [{ d: corps, tr }];
}

/** Croissant de lune, ouvert vers le haut à droite. */
function croissant(cx: number, cy: number, r: number): string {
	const [x0, y0] = polaire(cx, cy, r, -100);
	const [x1, y1] = polaire(cx, cy, r, 50);
	const ri = n(r * 1.08);
	return `M${n(x0)} ${n(y0)}A${r} ${r} 0 1 0 ${n(x1)} ${n(y1)}A${ri} ${ri} 0 0 1 ${n(x0)} ${n(y0)}Z`;
}

const point = (cx: number, cy: number, r = 2): Trace => ({ d: cercle(cx, cy, r), plein: true });

// ─── Courbes calculées ───

const lisse = (pts: Pt[]) => pts.map(([x, y], i) => `${i ? 'L' : 'M'}${n(x)} ${n(y)}`).join('');

function bezier(p0: Pt, p1: Pt, p2: Pt, p3: Pt, pas = 24): Pt[] {
	const pts: Pt[] = [];
	for (let i = 0; i <= pas; i++) {
		const t = i / pas;
		const u = 1 - t;
		pts.push([
			u * u * u * p0[0] + 3 * u * u * t * p1[0] + 3 * u * t * t * p2[0] + t * t * t * p3[0],
			u * u * u * p0[1] + 3 * u * u * t * p1[1] + 3 * u * t * t * p2[1] + t * t * t * p3[1]
		]);
	}
	return pts;
}

function ellipsePts(cx: number, cy: number, rx: number, ry: number, a0: number, a1: number, pas = 4): Pt[] {
	const pts: Pt[] = [];
	const nb = Math.ceil(Math.abs(a1 - a0) / pas);
	for (let i = 0; i <= nb; i++) {
		const a = (a0 + ((a1 - a0) * i) / nb) * RAD;
		pts.push([cx + rx * Math.cos(a), cy + ry * Math.sin(a)]);
	}
	return pts;
}

function spirale(cx: number, cy: number, r0: number, r1: number, a0: number, a1: number): Pt[] {
	const pts: Pt[] = [];
	const nb = Math.ceil(Math.abs(a1 - a0) / 6);
	for (let i = 0; i <= nb; i++) {
		const t = i / nb;
		pts.push(polaire(cx, cy, r0 + (r1 - r0) * t, a0 + (a1 - a0) * t));
	}
	return pts;
}

/** Ressort (boucles d'hélice) entre deux points. */
function ressort(x0: number, y0: number, x1: number, y1: number, tours: number, r: number, recul = 0.85): Pt[] {
	const long = Math.hypot(x1 - x0, y1 - y0);
	const ux = (x1 - x0) / long;
	const uy = (y1 - y0) / long;
	const total = tours * 2 * Math.PI;
	const pts: Pt[] = [];
	for (let t = 0; t <= total + 0.001; t += 0.16) {
		const s = (long * t) / total + r * recul * Math.sin(t);
		const h = -r * Math.cos(t);
		pts.push([x0 + ux * s - uy * h, y0 + uy * s + ux * h]);
	}
	return pts;
}

/** Tirets le long d'une ligne brisée (les bouts ronds allongent chaque tiret). */
function tirets(pts: Pt[], plein = 2, vide = 6.5): string {
	let [px, py] = pts[0];
	let d = `M${n(px)} ${n(py)}`;
	let reste = plein;
	let trace = true;
	for (let i = 1; i < pts.length; i++) {
		const [qx, qy] = pts[i];
		let seg = Math.hypot(qx - px, qy - py);
		while (seg > reste) {
			const k = reste / seg;
			px += (qx - px) * k;
			py += (qy - py) * k;
			seg -= reste;
			d += `${trace ? 'L' : 'M'}${n(px)} ${n(py)}`;
			trace = !trace;
			reste = trace ? plein : vide;
		}
		reste -= seg;
		px = qx;
		py = qy;
		if (trace) d += `L${n(px)} ${n(py)}`;
	}
	return d;
}

/** Applique une transformation à un groupe de tracés. */
function avec(tr: string, ...items: Brut[]): Trace[] {
	return items.map((x) => (typeof x === 'string' ? { d: x, tr } : { ...x, tr }));
}

/** Met à l'échelle un chemin écrit en coordonnées absolues (M, L, C, Q, Z seulement). */
function echelle(d: string, k: number, dx: number, dy: number): string {
	let rang = 0;
	return (d.match(/[A-Za-z]|-?\d*\.?\d+/g) ?? [])
		.map((jeton) => {
			if (/[A-Za-z]/.test(jeton)) {
				rang = 0;
				return jeton;
			}
			const v = Number(jeton) * k + (rang++ % 2 === 0 ? dx : dy);
			return `${n(v)} `;
		})
		.join('');
}

// La Terre du musée : un disque, une côte, un continent et une île, dessinés pour un rayon de 30.
const CONTINENTS = [
	'M-24.6 -17.2C-17 -17 -10 -11 -12 -4C-14 2 -7 6 -9 12C-11 17 -17 18 -22.3 20.1',
	'M5 -20C13 -24 23 -18 23 -10C23 -4 17 -4 15 2C13 8 7 6 6 0C5 -5 -1 -8 -1 -14C-1 -18 2 -19 5 -20Z',
	'M10 14C13 12 17 14 16 17C15 20 10 19 10 14Z'
];

function terre(cx: number, cy: number, r: number): string[] {
	return [cercle(cx, cy, r), ...CONTINENTS.map((d) => echelle(d, r / 30, cx, cy))];
}

/** Rameau : une tige en arc et des feuilles alternées. */
function rameau(cx: number, cy: number, r: number, a0: number, a1: number, nb: number, long = 11): string[] {
	const sens = a1 > a0 ? 1 : -1;
	const tige = lisse(ellipsePts(cx, cy, r, r, a0, a1));
	const feuilles: string[] = [];
	for (let i = 0; i < nb; i++) {
		const a = a0 + ((a1 - a0) * (i + 0.5)) / (nb + 0.3);
		const [x, y] = polaire(cx, cy, r, a);
		const tangente = a + 90 * sens;
		feuilles.push(feuille(x, y, tangente + (i % 2 ? 40 : -40) * sens, long));
	}
	const [xf, yf] = polaire(cx, cy, r, a1);
	feuilles.push(feuille(xf, yf, a1 + 90 * sens, long));
	return [tige, ...feuilles];
}

// ─── Morceaux réutilisés ───

/** Seringue verticale, aiguille en bas, centrée sur l'origine. */
function seringue(tr: string, k = 1): Trace[] {
	const s = (v: number) => n(v * k);
	return avec(
		tr,
		`M${s(-7)} ${s(-38)}H${s(7)}`,
		`M0 ${s(-38)}V${s(-10)}`,
		`M${s(-10)} ${s(-24)}H${s(10)}`,
		rect(s(-7), s(-24), s(14), s(38), 3 * k),
		`M${s(-7)} ${s(-10)}H${s(7)}`,
		`M${s(-7)} ${s(-1)}h${s(4.5)}M${s(-7)} ${s(6.5)}h${s(4.5)}`,
		`M${s(-3)} ${s(14)}v${s(4)}h${s(6)}v${s(-4)}`,
		`M0 ${s(18)}V${s(38)}`
	);
}

/** Double hélice le long d'un axe : deux brins (écart maximal en sLarge) et leurs barreaux. */
function helice(
	s0: number,
	s1: number,
	axe: number,
	amp: number,
	periode: number,
	sLarge: number,
	barreaux: number[],
	vertical = false
): string[] {
	const ecart = (s: number) => amp * Math.cos(((s - sLarge) / periode) * 2 * Math.PI);
	const pt = (s: number, v: number): Pt => (vertical ? [v, s] : [s, v]);
	const brin = (signe: number): Pt[] => {
		const pts: Pt[] = [];
		const nb = Math.ceil((s1 - s0) / 1.5);
		for (let i = 0; i <= nb; i++) {
			const s = s0 + ((s1 - s0) * i) / nb;
			pts.push(pt(s, axe + signe * ecart(s)));
		}
		return pts;
	};
	return [
		lisse(brin(1)),
		lisse(brin(-1)),
		barreaux.map((s) => lisse([pt(s, axe - ecart(s)), pt(s, axe + ecart(s))])).join('')
	];
}

/** Flèche en contour (brin bêta) de (x0, y0) vers (x1, y1). */
function fleche(x0: number, y0: number, x1: number, y1: number, demi: number, tete: number): string {
	const long = Math.hypot(x1 - x0, y1 - y0);
	const ux = (x1 - x0) / long;
	const uy = (y1 - y0) / long;
	const p = (s: number, v: number) => `${n(x0 + ux * s - uy * v)} ${n(y0 + uy * s + ux * v)}`;
	const c = long - tete;
	return `M${p(0, -demi)}L${p(c, -demi)}L${p(c, -demi * 2)}L${p(long, 0)}L${p(c, demi * 2)}L${p(c, demi)}L${p(0, demi)}Z`;
}

/** Trace d'une particule : file droit sur une distance, puis s'enroule de plus en plus. */
function piste(angle: number, long: number, k0: number, k1 = k0, droit = 0): string {
	const pts: Pt[] = [[60, 60]];
	let x = 60;
	let y = 60;
	let a = angle * RAD;
	for (let s = 0; s < long; s++) {
		a += s < droit ? k0 : k0 + ((k1 - k0) * (s - droit)) / (long - droit);
		x += Math.cos(a);
		y += Math.sin(a);
		pts.push([x, y]);
	}
	return lisse(pts);
}

// La protéine d'AlphaFold : une hélice, un brin en flèche, une hélice, reliés par des boucles.
function proteine(): string[] {
	const a = ressort(22, 31, 68, 23, 4, 7);
	const b = ressort(30, 85, 82, 92, 4, 7);
	const finA = a[a.length - 1];
	const debutB = b[0];
	const finB = b[b.length - 1];
	const boucle1 = bezier(finA, [finA[0] + 24, finA[1] - 4], [108, 34], [97, 50]);
	const boucle2 = bezier([33, 58], [14, 60], [8, 76], debutB);
	const queue = bezier(finB, [finB[0] + 12, finB[1] + 2], [106, 84], [102, 72], 12);
	return [
		lisse([...a, ...boucle1.slice(1)]),
		fleche(97, 50, 33, 58, 4.5, 15),
		lisse([...boucle2, ...b.slice(1), ...queue.slice(1)])
	];
}

// ─── Les 26 illustrations ───

const DESSINS: Record<string, Brut[]> = {
	// Une seringue fine et un petit bouclier.
	'vaccin-hpv': [
		...seringue('translate(50 52) rotate(45)'),
		'M84 64C88 68 94 69 99 69V83C99 92 92 98 84 101C76 98 69 92 69 83V69C74 69 80 68 84 64Z',
		'M77 83l5 5l9-10',
		point(17.5, 85, 2.2)
	],

	// Un croissant de lune au-dessus d'un écran à tube, allumé.
	'nuit-info-2007': [
		rect(14, 42, 68, 52, 8),
		'M28 49Q48 47 68 49Q74.5 49.5 75 55Q76 65 75 75Q74.5 80.5 68 81Q48 83 28 81Q21.5 80.5 21 75Q20 65 21 55Q21.5 49.5 28 49Z',
		'M29 57h14M29 65h24M29 73h8',
		'M22 88h12',
		point(74, 88, 1.8),
		'M82 48L99 56V81L82 88',
		'M90.5 63v11',
		'M38 94L35 102M58 94L61 102',
		'M27 103H69',
		croissant(80, 24, 12),
		point(34, 20, 2),
		point(54, 30, 1.6),
		point(18, 30, 1.4),
		point(104, 40, 1.4)
	],

	// L'entrée de la réserve : un coin de béton qui sort de la pente, sa porte, une graine à l'abri.
	'graines-svalbard': [
		'M26 92V36H42V92',
		'M26 51H42',
		point(31, 43, 1.3),
		point(37, 46, 1.3),
		'M30.5 92V75h7V92',
		'M42 36L88 44',
		'M42 92L57 89.5',
		'M57 89.5C66 86 70 74 76 62C80 53 84 48 88 44C94 38 102 33 110 31',
		'M10 99C16 98 21 95 26 92',
		tirets([
			[50, 99],
			[72, 93]
		]),
		...graine(90, 84, 24, 20),
		point(14, 28, 1.6),
		point(62, 20, 1.6),
		point(16, 66, 1.4),
		point(92, 22, 1.4),
		point(56, 64, 1.4)
	],

	// Un télescope spatial et une étoile devant laquelle passe une petite planète.
	kepler: [
		...avec(
			'translate(44 76) rotate(40)',
			'M-10 -22V14a10 4 0 0 0 20 0V-22',
			ellipse(0, -22, 10, 4),
			rect(-30, -8, 16, 16, 2),
			'M-22 -8V8',
			'M-14 0h4',
			rect(14, -8, 16, 16, 2),
			'M22 -8V8',
			'M10 0h4'
		),
		cercle(86, 32, 12),
		rayons(86, 32, 17, 22, 8, 22.5),
		point(82, 35, 3.4)
	],

	// Une vache paisible, de face, un brin de feuille à la bouche.
	'peste-bovine': [
		'M46 73C42 62 40 52 43 42C46 31 74 31 77 42C80 52 78 62 74 73',
		ellipse(60, 82, 19, 13),
		point(53, 80, 2),
		point(67, 80, 2),
		'M53 88q7 4 14 0',
		'M42 46C34 38 22 40 16 46C22 56 34 58 42 54',
		'M78 46C86 38 98 40 104 46C98 56 86 58 78 54',
		'M47 35C39 34 32 26 35 16',
		'M73 35C81 34 88 26 85 16',
		'M47 60q4 -5 8 0',
		'M65 60q4 -5 8 0',
		'M73 91C80 96 90 93 96 85',
		feuille(96, 85, -60, 17),
		feuille(85, 94, 42, 13)
	],

	// Une collision : des traces qui jaillissent d'un point et s'enroulent, dans l'anneau du détecteur.
	higgs: [
		cercle(60, 60, 43),
		point(60, 60, 3),
		piste(-80, 58, 0.012, 0.24, 18),
		piste(128, 58, -0.012, -0.24, 18),
		piste(22, 42, 0.012),
		piste(200, 42, 0.014),
		piste(62, 26, -0.022),
		piste(250, 27, -0.022),
		tirets([polaire(60, 60, 8, -8), polaire(60, 60, 43, -8)], 2, 6),
		tirets([polaire(60, 60, 8, 165), polaire(60, 60, 43, 165)], 2, 6)
	],

	// Une double hélice coupée net par une paire de ciseaux.
	crispr: [
		...avec(
			'translate(60 64) rotate(-38)',
			cercle(-10, -50, 7),
			cercle(10, -50, 7),
			'M-6.5 -44L7 -8',
			'M6.5 -44L-7 -8',
			point(0, -26.7, 1.6),
			...helice(-52, -9, 0, 14, 46, -9, [-51, -36, -28, -13])
		),
		...avec('translate(62 69) rotate(-32)', ...helice(9, 52, 0, 14, 46, 9, [13, 28, 36, 51]))
	],

	// Un petit atterrisseur à trois pattes sur une comète, entre deux jets.
	philae: [
		rect(46, 36, 28, 22, 4),
		'M46 44H74',
		cercle(60, 51, 2.6),
		'M54 36V26',
		point(54, 23, 2),
		'M68 36l4 -7',
		'M50 58L30 87',
		'M60 58V86.5',
		'M70 58L90 87.5',
		'M10 102C13 95 20 90 28 89C34 88 36 85 42 86C48 87 52 89 60 88C68 87 72 84 78 85C84 86 86 89 92 89C100 90 106 95 110 102',
		'M40 99q5 -4 10 0',
		'M68 98q6 -4 12 0',
		tirets(
			[
				[16, 88],
				[11, 66]
			],
			2,
			5.5
		),
		tirets(
			[
				[21, 86],
				[22, 62]
			],
			2,
			5.5
		),
		tirets(
			[
				[104, 88],
				[109, 66]
			],
			2,
			5.5
		),
		tirets(
			[
				[99, 86],
				[98, 62]
			],
			2,
			5.5
		),
		point(34, 22, 1.5),
		point(86, 30, 1.5),
		point(100, 16, 1.5)
	],

	// La Terre, un fin thermomètre qui s'arrête de monter, et un rameau.
	'accord-paris': [
		...terre(46, 52, 27),
		'M90 76V22a4 4 0 0 1 8 0V76A9 9 0 1 1 90 76Z',
		point(94, 84, 4),
		'M94 80V50',
		'M103 30h4M103 40h4M101 50h6M103 60h4',
		...rameau(46, 52, 41, 62, 150, 3, 15)
	],

	// Deux astres qui spiralent l'un vers l'autre, et les ondes qui s'éloignent.
	'ondes-gravitationnelles': [
		cercle(...polaire(60, 60, 9, 165), 5.5),
		cercle(...polaire(60, 60, 9, 345), 4.5),
		lisse(spirale(60, 60, 18, 10.5, -10, 120)),
		lisse(spirale(60, 60, 18, 10.5, 170, 308)),
		arc(60, 60, 27, 20, 160),
		arc(60, 60, 27, 200, 340),
		arc(60, 60, 37, 55, 185),
		arc(60, 60, 37, 235, 365),
		arc(60, 60, 47, 95, 205),
		arc(60, 60, 47, 275, 385)
	],

	// L'anneau de lumière, plus épais en bas, et le vide au centre.
	'trou-noir': [
		cercle(60, 52, 16),
		cercle(60, 52, 24),
		arc(60, 52, 32, -40, 220),
		arc(60, 52, 40, 8, 172),
		arc(60, 52, 48, 50, 130),
		point(16, 20, 1.6),
		point(104, 18, 1.4),
		point(12, 92, 1.4),
		point(106, 96, 1.6),
		point(84, 12, 1.3)
	],

	// Deux gouttes de vaccin oral qui tombent du flacon compte-gouttes.
	'polio-afrique': [
		...avec(
			'translate(72 44) rotate(25)',
			rect(-13, -34, 26, 30, 6),
			'M-13 -24H13M-13 -12H13',
			rect(-9, -4, 18, 8, 2),
			'M-6 4L-2.5 20H2.5L6 4'
		),
		goutte(61, 80, 4.5),
		goutte(57, 100, 6.5)
	],

	// Une protéine repliée : un ruban, des hélices, des boucles.
	alphafold: [...proteine(), point(15, 27, 2.4), point(102, 66, 2.4)],

	// Une sonde file vers la petite lune d'un astéroïde ; en pointillé, l'orbite déviée.
	dart: [
		'M62 41C62 33 69 29 76 30C83 31 87 37 86 43C85 50 79 55 72 54C66 53 62 47 62 41Z',
		'M70 39a3 3 0 1 0 5 3',
		point(79, 46, 1.4),
		'M34 55C34 51 38 49.5 41 50.5C44.5 51.5 45.5 56 43.5 59C41 62 35 61 34 55Z',
		lisse(ellipsePts(72, 44, 36, 26, 172, 498)),
		tirets(ellipsePts(71, 45, 30, 17, 141, 18), 2, 6),
		...avec(
			'translate(32 88) rotate(13)',
			rect(-6, -6, 12, 12, 2.5),
			rect(-21, -4.5, 11, 9, 2),
			rect(10, -4.5, 11, 9, 2),
			'M-10 0h4M6 0h4',
			'M0 12v7M-7 11v4M7 11v4'
		),
		point(16, 24, 1.5),
		point(100, 90, 1.5),
		point(66, 98, 1.3)
	],

	// Une goutte de sang, et à l'intérieur une petite hélice réparée par un pansement.
	'crispr-therapie': [
		goutte(60, 72, 28),
		...helice(43, 62, 60, 8, 26, 49, [46, 52], true),
		...helice(80, 97, 60, 8, 26, 93, [90, 96], true),
		...avec('translate(60 71) rotate(-16)', rect(-13, -5.5, 26, 11, 5.5), point(-3, 0, 1.4), point(3, 0, 1.4))
	],

	// Le calendrier d'une année, deux marques seulement, et une seringue.
	lenacapavir: [
		rect(12, 18, 62, 60, 7),
		'M12 33H74',
		'M28 12v11M58 12v11',
		point(22, 45, 4.4),
		point(36, 45, 1.6),
		point(50, 45, 1.6),
		point(64, 45, 1.6),
		point(22, 56, 1.6),
		point(36, 56, 1.6),
		point(50, 56, 4.4),
		point(64, 56, 1.6),
		point(22, 67, 1.6),
		point(36, 67, 1.6),
		point(50, 67, 1.6),
		point(64, 67, 1.6),
		...seringue('translate(86 84) rotate(40)', 0.74)
	],

	// Un soleil, une éolienne et un panneau solaire.
	renouvelables: [
		cercle(30, 30, 9),
		rayons(30, 30, 14, 19, 8, 22.5),
		'M78.5 49L77 104M81.5 49L83 104',
		cercle(80, 44, 4),
		...[-75, 45, 165].map((a) => ({
			d: 'M-1.5 -5C-5 -12 -3.5 -24 0 -31C2 -24 2.5 -12 1.5 -5',
			tr: `translate(80 44) rotate(${a + 90})`
		})),
		'M26 72H60L48 98H12Z',
		'M19 85H54M37.3 72L24 98M48.7 72L36 98',
		'M22 98v6M40 98v6',
		'M10 104H110'
	],

	// Un vieux terminal et son curseur, la lune, et le soleil qui se lève derrière.
	'nuit-info-2026': [
		rect(20, 38, 54, 46, 8),
		rect(28, 45, 38, 26, 5),
		'M34 53l5 5l-5 5',
		{ d: rect(43, 52.5, 6, 11, 1), plein: true },
		'M30 77.5h12',
		point(64, 77.5, 1.6),
		'M18 92H76L82 104H12Z',
		tirets(
			[
				[24, 98],
				[70, 98]
			],
			1,
			6
		),
		'M79 86H110',
		'M83 86a11 11 0 0 1 22 0',
		rayons(94, 86, 16, 21, 4, 222, 96),
		croissant(34, 22, 10),
		point(58, 16, 1.6),
		point(72, 26, 1.4),
		point(98, 44, 1.4)
	],

	// Un câble coupé sous la neige, et une lampe allumée à la fenêtre.
	'hiver-sans-reseau': [
		rect(56, 37, 46, 55, 4),
		'M52 92H106',
		'M54 33C57 27 64 29 68 30.5C72 26 81 26 85 30.5C90 27 100 28 104 33',
		'M73 64L77 52H87L91 64Z',
		'M82 64V80M75 81h14',
		'M68 51l-4 -4M96 51l4 -4M82 47v-5',
		'M24 102V22',
		'M13 35H35',
		'M17 35v-6M31 35v-6',
		'M31 29C38 31 41 38 41 48V63',
		'M41 63l-2.5 4M41 63l2.5 4',
		'M17 29C14 31 11.5 34 10 38',
		'M10 104C22 98 36 106 50 101C62 97 82 103 110 99',
		point(44, 18, 1.6),
		point(48, 80, 1.4),
		point(13, 62, 1.6),
		point(33, 86, 1.4),
		point(70, 16, 1.4),
		point(98, 18, 1.6),
		point(12, 16, 1.4)
	],

	// Un appareil ouvert, un tournevis et une clé.
	'droit-reparer': [
		rect(16, 14, 46, 90, 8),
		rect(23, 46, 32, 34, 4),
		'M39 56v10M34 61h10',
		rect(24, 22, 13, 13, 2),
		cercle(49, 28.5, 5),
		'M30.5 35v11',
		'M32 91h14',
		point(22, 20, 1.3),
		point(56, 20, 1.3),
		point(22, 98, 1.3),
		point(56, 98, 1.3),
		...avec(
			'translate(80 58) rotate(-7)',
			rect(-5.5, -44, 11, 28, 5),
			'M-1.5 -38v16M2 -38v16',
			'M0 -16V30',
			'M-3 30L-2 42H2L3 30Z'
		),
		...avec(
			'translate(99 60) rotate(7)',
			'M-3.5 40V-18C-3.5 -22 -9 -22 -9 -28V-38H-4V-30H4V-38H9V-28C9 -22 3.5 -22 3.5 -18V40A3.5 3.5 0 0 1 -3.5 40Z'
		)
	],

	// Un arbre de versions qui se ramifie puis se rejoint, entre deux chevrons.
	'communs-numeriques': [
		'M26 44L12 60L26 76',
		'M94 44L108 60L94 76',
		cercle(60, 98, 5),
		cercle(60, 60, 5),
		cercle(40, 60, 5),
		cercle(80, 60, 5),
		point(60, 22, 6),
		'M60 93V65M60 55V29',
		'M55.5 96C44 90 40 78 40 65',
		'M40 55C40 42 44 30 55 24.5',
		'M64.5 96C76 90 80 78 80 65',
		'M80 55C80 42 76 30 65 24.5'
	],

	// Une graine posée dans une main ouverte ; trois points en sortent.
	graines: [
		rect(10, 76, 11, 27, 3),
		'M21 81C27 75 35 71 43 72.5C49 73.5 53 77.5 51 81.5',
		'M47 82.5C58 87 74 86 87 80.5C95 77 101 73 105 72.5C109.5 72 111 77 108 80.5C100 90.5 86 99 70 101.5C54 103.5 36 101.5 21 98.5',
		...graine(70, 72, 26),
		point(70, 48, 2.2),
		point(76, 36, 2.6),
		point(70, 23, 3)
	],

	// Un globe, un cercle complet, et une goutte : la dernière.
	'polio-fin': [
		cercle(60, 72, 22),
		...avec(
			'rotate(-18 60 72)',
			ellipse(60, 72, 9, 22),
			'M38 72H82',
			'M42 60C52 64 68 64 78 60M42 84C52 80 68 80 78 84'
		),
		cercle(60, 72, 32),
		goutte(60, 25, 7.5)
	],

	// La Terre vue de loin, sa fine couche protectrice refermée, et le soleil.
	ozone: [
		...terre(68, 70, 21),
		cercle(68, 70, 31),
		rayons(68, 70, 28, 34, 3, 78, 24),
		cercle(27, 27, 8),
		rayons(27, 27, 12.5, 16.5, 8, 0)
	],

	// Une base polaire sous les étoiles, et une graine minuscule qui s'élève.
	'premiere-graine': [
		'M10 96C40 92 80 92 110 96',
		'M14 94a30 30 0 0 1 60 0',
		'M29 93C29 78 35 68 44 64M59 93C59 78 53 68 44 64',
		'M18 79C32 75 56 75 70 79',
		'M86 93L92 46L98 93',
		'M88.5 74h7',
		point(92, 41, 2.2),
		...graine(66, 28, 16, 18),
		point(52, 56, 1.4),
		point(57, 47, 1.7),
		point(61.5, 39, 2),
		'M24 19v10M19 24h10',
		point(38, 42, 1.4),
		point(86, 20, 1.6),
		point(104, 34, 1.4),
		point(14, 50, 1.4),
		point(106, 68, 1.6)
	],

	// Un grand cadre de musée, vide : seulement deux yeux en gélule, le gauche un peu plus haut.
	'portrait-2046': [
		rect(16, 10, 88, 84, 5),
		rect(27, 21, 66, 62, 2),
		'M18 12l9 9M102 12l-9 9M18 92l9 -9M102 92l-9 -9',
		rect(46, 100, 28, 8, 2.5),
		{ d: rect(47.5, 38.5, 7, 17, 3.5), plein: true },
		{ d: rect(65.5, 42.5, 7, 17, 3.5), plein: true }
	]
};

const normalise = (items: Brut[]): Trace[] => items.map((x) => (typeof x === 'string' ? { d: x } : x));

/** Les tracés de chaque œuvre, par clé. */
export const VISUELS: Record<string, Trace[]> = Object.fromEntries(
	Object.entries(DESSINS).map(([cle, items]) => [cle, normalise(items)])
);

/** Les clés connues, dans l'ordre du musée. */
export const CLES: string[] = Object.keys(DESSINS);

/** Cadre vide pour une clé inconnue : quatre coins discrets. */
export const CADRE_VIDE: Trace[] = normalise([
	'M16 34V22a6 6 0 0 1 6 -6H34',
	'M86 16H98a6 6 0 0 1 6 6V34',
	'M104 86V98a6 6 0 0 1 -6 6H86',
	'M34 104H22a6 6 0 0 1 -6 -6V86'
]);
