<script module lang="ts">
	import type { ExpressionFrugal, StadeFrugal } from '../types';
	import { borne, lisse } from './Yeux.svelte';

	type Pt = [number, number];
	type Segment = [Pt, Pt, Pt, Pt];

	export const AMBRE = '#f2b25c';
	export const AMBRE_SOMBRE = '#b9772a';
	export const ENCRE_YEUX = '#1c1410';

	/** Centre des yeux : tout ce qui grandit ou se répète le fait autour de ce point. */
	export const FOYER: Pt = [0, 22];
	/** Largeur de la paire d'yeux, dans le repère de la graine. */
	export const LARGEUR_YEUX = 46;
	/** Anneau du stade 4 (et orbite du stade 3), dans le repère de la graine. */
	export const ANNEAU = { cx: 2, cy: -8, r: 100 };

	// La graine : une goutte dont la pointe penche à droite. Quatre courbes, sens horaire depuis la pointe.
	const POINTE: Pt = [12, -82];
	const BASE: Segment[] = [
		[POINTE, [20, -61], [58, -30], [58, 14]],
		[[58, 14], [58, 52], [35, 74], [2, 74]],
		[[2, 74], [-32, 74], [-58, 50], [-58, 10]],
		[[-58, 10], [-58, -36], [-4, -53], POINTE]
	];

	const milieu = (a: Pt, b: Pt, t = 0.5): Pt => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];

	function couper([a, b, c, d]: Segment): Segment[] {
		const ab = milieu(a, b);
		const bc = milieu(b, c);
		const cd = milieu(c, d);
		const abc = milieu(ab, bc);
		const bcd = milieu(bc, cd);
		const m = milieu(abc, bcd);
		return [
			[a, ab, abc, m],
			[m, bcd, cd, d]
		];
	}

	// Huit segments : leurs extrémités sont les sommets de la version facettée.
	const SEGMENTS: Segment[] = BASE.flatMap(couper);
	const SOMMETS: Pt[] = SEGMENTS.map((s) => s[0]);
	// La « table » de la gemme : un pan central qui garde le visage dégagé.
	const TABLE: Pt[] = [
		[-15, -23],
		[25, -21],
		[41, 12],
		[25, 54],
		[-23, 54],
		[-41, 9]
	];

	const f = (x: number) => Math.round(x * 100) / 100;

	/**
	 * Trace la silhouette. `facettes` : de 0 (courbe) à 1 (pan droit), par segment ou pour tous.
	 * Les points sont mis à l'échelle autour du foyer, puis posés sur `centre`.
	 */
	export function tracerGraine(facettes: number | number[] = 0, ech = 1, centre: Pt = FOYER): string {
		const pos = (p: Pt) =>
			`${f((p[0] - FOYER[0]) * ech + centre[0])} ${f((p[1] - FOYER[1]) * ech + centre[1])}`;
		let d = `M${pos(SEGMENTS[0][0])}`;
		SEGMENTS.forEach(([a, b, c, e], i) => {
			const k = typeof facettes === 'number' ? facettes : (facettes[i] ?? 0);
			d += `C${pos(milieu(b, milieu(a, e, 1 / 3), k))} ${pos(milieu(c, milieu(a, e, 2 / 3), k))} ${pos(e)}`;
		});
		return d + 'Z';
	}

	// Pousse et feuilles : [angle, longueur, demi-largeur, courbure] pour chaque stade.
	const FEUILLE_A = [
		[-84, 0, 0.4, 0.4],
		[-80, 28, 1.2, 0.4],
		[-124, 46, 3.5, 0.2],
		[-138, 32, 0, 0.44],
		[-138, 0, 0, 0.44]
	];
	const FEUILLE_B = [
		[-62, 0, 0, -0.2],
		[-62, 0, 0, -0.2],
		[-50, 35, 3.1, -0.22],
		[-42, 32, 0, -0.44],
		[-42, 0, 0, -0.44]
	];
	const BOURGEON = [0, 4.2, 0, 0, 0];

	function entre(table: number[][], s: number): number[] {
		const i = Math.min(3, Math.max(0, Math.floor(s)));
		const t = lisse(s - i);
		return table[i].map((a, j) => a + (table[i + 1][j] - a) * t);
	}

	function feuille(base: Pt, [angle, long, demi, courbe]: number[]) {
		const r = (angle * Math.PI) / 180;
		const dx = Math.cos(r);
		const dy = Math.sin(r);
		const bout: Pt = [base[0] + dx * long, base[1] + dy * long];
		const mx = base[0] + dx * long * 0.5 - dy * courbe * long;
		const my = base[1] + dy * long * 0.5 + dx * courbe * long;
		const ox = -dy * demi * 2;
		const oy = dx * demi * 2;
		return {
			bout,
			d: `M${f(base[0])} ${f(base[1])}Q${f(mx + ox)} ${f(my + oy)} ${f(bout[0])} ${f(bout[1])}Q${f(mx - ox)} ${f(my - oy)} ${f(base[0])} ${f(base[1])}Z`
		};
	}

	const poly = (pts: Pt[]) => pts.map((p) => `${f(p[0])},${f(p[1])}`).join(' ');

	/** Toute la géométrie de la graine pour un stade continu (0 à 4). */
	function geometrie(s: number) {
		const ech = 0.9 + 0.1 * lisse(s / 2);
		const pos = (p: Pt): Pt => [
			(p[0] - FOYER[0]) * ech + FOYER[0],
			(p[1] - FOYER[1]) * ech + FOYER[1]
		];
		const retour = 1 - lisse(s - 3);
		const coupe = lisse(s - 1) * retour;
		const pans = lisse(s - 2) * retour;
		const facettes = [pans, coupe, pans, pans, pans, pans, pans, pans];

		const pointe = pos(POINTE);
		const base: Pt = [pointe[0] - 0.5, pointe[1] + 3];
		const a = feuille(base, entre(FEUILLE_A, s));
		const b = feuille(base, entre(FEUILLE_B, s));
		const i = Math.min(3, Math.max(0, Math.floor(s)));
		const bourgeon = BOURGEON[i] + (BOURGEON[i + 1] - BOURGEON[i]) * lisse(s - i);

		const S = SOMMETS.map(pos);
		const T = TABLE.map(pos);
		// Les pans débordent un peu : le masque du corps les recoupe au bord.
		const X = SOMMETS.map((p): Pt => pos([p[0] * 1.3, (p[1] - 10) * 1.3 + 10]));
		const fin = 1 - lisse((s - 3.15) / 0.85);
		const premier = lisse((s - 1.3) / 0.7) * fin;
		const autres = lisse((s - 2.2) / 0.8) * fin;

		return {
			corps: tracerGraine(facettes, ech),
			feuilleA: a.d,
			feuilleB: b.d,
			feuilles: lisse(s * 4) * (1 - lisse((s - 3.6) / 0.4)),
			traitFeuille: 3.2 - 0.8 * lisse(s - 2),
			bourgeon: { x: f(a.bout[0]), y: f(a.bout[1]), r: f(bourgeon) },
			// Volume : un croissant d'ombre, puis des pans.
			ombre: 1 - lisse((s - 2.15) / 0.85),
			// Lumière en haut à gauche : les pans de droite et du bas sont plus sombres.
			plans: [
				{ pts: poly([T[1], S[1], X[1], X[2], S[2], T[2]]), op: premier * 0.4 },
				{ pts: poly([T[2], S[2], X[2], X[3], S[3], T[3]]), op: autres * 0.66 },
				{ pts: poly([T[3], S[3], X[3], X[4], X[5], S[5], T[4]]), op: autres * 0.5 },
				{ pts: poly([T[4], S[5], X[5], X[6], S[6], T[5]]), op: autres * 0.16 }
			],
			opArete1: premier,
			opArete2: autres,
			arete1: `M${poly([S[1]])}L${poly([T[1]])}L${poly([T[2]])}L${poly([S[2]])}`,
			arete2: `M${poly([T[2]])}L${poly([T[3]])}L${poly([T[4]])}L${poly([T[5]])}L${poly([T[0]])}L${poly([T[1]])}M${poly([T[3]])}L${poly([S[3]])}M${poly([T[4]])}L${poly([S[5]])}M${poly([T[5]])}L${poly([S[6]])}M${poly([T[0]])}L${poly([S[7]])}`,
			// Stade 4 : le plein se retire, il reste des lignes emboîtées.
			plein: 1 - 0.82 * lisse((s - 3.1) / 0.9),
			lignes: lisse((s - 3.15) / 0.85),
			cernes: [0.875, 0.75].map((k) => tracerGraine(0, k * ech)),
			coeur: tracerGraine(0, 0.625 * ech),
			point: lisse((s - 2.3) / 0.7) * (1 - lisse((s - 3.4) / 0.5)),
			anneau: lisse(s - 3)
		};
	}

	// Posture du corps : [x, y, inclinaison, largeur, hauteur]
	function posture(e: ExpressionFrugal, rx: number, ry: number): number[] {
		const p = [rx * 1.6, ry * 1.2, rx * 1.4, 1, 1];
		switch (e) {
			case 'ecoute':
				p[1] -= 2;
				p[4] += 0.025;
				break;
			case 'reflechit':
				p[2] -= 4;
				break;
			case 'content':
				p[1] -= 3;
				p[3] += 0.02;
				break;
			case 'doute':
				p[2] += 6;
				break;
			case 'nesaitpas':
				p[1] += 3;
				p[4] -= 0.035;
				p[3] += 0.02;
				break;
			case 'dort':
				p[1] += 5;
				p[2] += 4;
				p[4] -= 0.04;
				p[3] += 0.025;
				break;
		}
		return p;
	}

	const PIVOT = 74; // le bas de la graine : elle respire vers le haut

	function transformer(p: number[]): string {
		return `translate(${f(p[0])} ${f(p[1])}) rotate(${f(p[2])} 0 40) translate(0 ${PIVOT}) scale(${Math.round(p[3] * 1000) / 1000} ${Math.round(p[4] * 1000) / 1000}) translate(0 ${-PIVOT})`;
	}
</script>

<script lang="ts">
	import { untrack } from 'svelte';
	import Yeux, {
		abonner,
		ressort,
		suivreMouvementReduit,
		suivreVisibilite,
		type Regard
	} from './Yeux.svelte';

	interface Props {
		/** 0 graine nue … 4 forme faite de lignes. */
		stade?: StadeFrugal;
		expression?: ExpressionFrugal;
		/** De -1 à 1 sur chaque axe. */
		regard?: Regard;
		/** Côté du dessin, en pixels. */
		taille?: number;
		calme?: boolean;
		parle?: boolean;
		/** Texte lu par les lecteurs d'écran. */
		titre?: string;
		/** Portée du regard, transmise aux yeux (1 par défaut). */
		portee?: number;
	}

	let {
		stade = 0,
		expression = 'neutre',
		regard = { x: 0, y: 0 },
		taille = 120,
		calme = false,
		parle = false,
		titre = 'Frugal',
		portee = 1
	}: Props = $props();

	const uid = $props.id();

	let svg = $state<SVGSVGElement>();
	let reduit = $state(false);
	const tranquille = $derived(calme || reduit);

	// Valeurs animées. null : dessin fixe, calculé depuis les props.
	let stadeAnime = $state<number | null>(null);
	let corpsAnime = $state<number[] | null>(null);
	let angle = $state(-0.9);
	let joie = $state(false);

	const rx = $derived(borne(regard.x, -1, 1));
	const ry = $derived(borne(regard.y, -1, 1));
	const g = $derived(geometrie(stadeAnime ?? stade));
	const pose = $derived(transformer(corpsAnime ?? posture(expression, rx, ry)));
	const point = $derived({
		x: f(ANNEAU.cx + Math.cos(angle) * ANNEAU.r),
		y: f(ANNEAU.cy + Math.sin(angle) * ANNEAU.r)
	});
	const visage = $derived<ExpressionFrugal>(
		joie ? 'content' : parle && expression === 'neutre' ? 'parle' : expression
	);

	// Mode calme : fondu croisé entre l'ancien stade et le nouveau.
	let fantome = $state<number | null>(null);
	let cle = $state(0);
	const gFantome = $derived(fantome === null ? null : geometrie(fantome));

	let stadeAvant: number | null = null;
	let elan = 0; // sursaut en attente, lu par la boucle
	let finJoie: ReturnType<typeof setTimeout> | undefined;

	$effect(() => suivreMouvementReduit((r) => (reduit = r)));

	$effect(() => {
		const s = stade;
		if (stadeAvant !== null && s !== stadeAvant) {
			if (untrack(() => tranquille)) {
				fantome = stadeAvant;
				cle += 1;
			} else if (s > stadeAvant) {
				// Petit sursaut de joie quand elle grandit.
				elan = 1;
				joie = true;
				clearTimeout(finJoie);
				finJoie = setTimeout(() => (joie = false), 1150);
			}
		}
		stadeAvant = s;
	});

	$effect(() => {
		if (tranquille || !svg) {
			stadeAnime = null;
			corpsAnime = null;
			return;
		}
		const x = untrack(() => posture(expression, rx, ry));
		const v = x.map(() => 0);
		const xs = [untrack(() => stade as number)];
		const vs = [0];
		const phase = Math.random() * 6;

		const tic = (dt: number, t: number) => {
			const c = posture(expression, rx, ry);
			const lent = expression === 'dort' || expression === 'horsligne';
			// Elle flotte et respire.
			c[1] += Math.sin((t + phase) * (lent ? 0.95 : 1.45)) * (lent ? 2.2 : 3.6);
			const souffle = Math.sin((t + phase) * (lent ? 1.25 : 1.9)) * (lent ? 0.018 : 0.014);
			c[4] += souffle;
			c[3] -= souffle * 0.6;
			if (expression === 'reflechit') c[2] += Math.sin(t * 1.25) * 2.4;
			if (parle || expression === 'parle') {
				const p = Math.abs(Math.sin(t * 9.2)) * (0.6 + 0.4 * Math.sin(t * 2.7)) * 0.026;
				c[4] += p;
				c[3] -= p * 0.5;
			}
			if (elan) {
				elan = 0;
				v[1] -= 150;
				v[4] += 1.5;
				v[3] -= 0.9;
			}
			ressort(x, v, c, dt, 130, 13);
			ressort(xs, vs, [stade], dt, 42, 9.5);
			corpsAnime = x.slice();
			if (stadeAnime === null || Math.abs(xs[0] - stadeAnime) > 0.0004) stadeAnime = xs[0];
			if (xs[0] > 2.2 && xs[0] < 4) angle += dt * 0.62;
		};

		let stop: (() => void) | null = null;
		const fin = suivreVisibilite(svg, (visible) => {
			if (visible && !stop) stop = abonner(tic);
			else if (!visible && stop) {
				stop();
				stop = null;
			}
		});
		return () => {
			fin();
			stop?.();
			clearTimeout(finJoie);
		};
	});
</script>

{#snippet graine(q: ReturnType<typeof geometrie>, n: string)}
	<defs>
		<mask id="{uid}-dedans{n}" maskUnits="userSpaceOnUse" x="-130" y="-150" width="260" height="270">
			<path d={q.corps} fill="#fff" stroke="#fff" stroke-width="7" stroke-linejoin="round" />
		</mask>
		<mask id="{uid}-dehors{n}" maskUnits="userSpaceOnUse" x="-130" y="-150" width="260" height="270">
			<rect x="-130" y="-150" width="260" height="270" fill="#fff" />
			<path d={q.corps} fill="#000" stroke="#000" stroke-width="7" stroke-linejoin="round" />
		</mask>
	</defs>

	<!-- Anneau : il se trace le long de l'orbite du point. -->
	{#if q.anneau > 0.001}
		<circle
			class="anneau"
			cx={ANNEAU.cx}
			cy={ANNEAU.cy}
			r={ANNEAU.r}
			pathLength="1"
			stroke-dasharray="1"
			stroke-dashoffset={f(1 - q.anneau)}
			transform="rotate({f((angle * 180) / Math.PI)} {ANNEAU.cx} {ANNEAU.cy})"
		/>
	{/if}

	<!-- Pousse, feuilles, puis arcs. -->
	{#if q.feuilles > 0.001}
		<g opacity={f(q.feuilles)} stroke-linejoin="round">
			<g fill={AMBRE_SOMBRE} stroke={AMBRE_SOMBRE} stroke-width={f(q.traitFeuille + 2.4)}>
				<path d={q.feuilleA} />
				<path d={q.feuilleB} />
				{#if q.bourgeon.r > 0.05}<circle cx={q.bourgeon.x} cy={q.bourgeon.y} r={q.bourgeon.r} />{/if}
			</g>
			<g fill={AMBRE} stroke={AMBRE} stroke-width={f(q.traitFeuille)}>
				<path d={q.feuilleA} />
				<path d={q.feuilleB} />
				{#if q.bourgeon.r > 0.05}<circle cx={q.bourgeon.x} cy={q.bourgeon.y} r={q.bourgeon.r} />{/if}
			</g>
		</g>
	{/if}

	<!-- Liseré : garde la graine lisible sur fond clair. -->
	<path
		class="lisere"
		d={q.corps}
		mask="url(#{uid}-dehors{n})"
		stroke-width={f(9.4 + 0.6 * q.lignes)}
	/>

	<!-- Corps plein. -->
	<g opacity={f(q.plein)}>
		<path d={q.corps} fill={AMBRE} stroke={AMBRE} stroke-width="7" stroke-linejoin="round" />
	</g>

	<!-- Modelé : un seul ton plus sombre. -->
	<g mask="url(#{uid}-dedans{n})">
		{#if q.ombre > 0.001}
			<g opacity={f(q.ombre)}>
				<rect x="-130" y="-150" width="260" height="270" fill={AMBRE_SOMBRE} />
				<path
					d={q.corps}
					fill={AMBRE}
					stroke={AMBRE}
					stroke-width="7"
					stroke-linejoin="round"
					transform="translate(-6.5 -7.5)"
				/>
			</g>
		{/if}
		{#each q.plans as plan, i (i)}
			{#if plan.op > 0.001}
				<polygon points={plan.pts} fill={AMBRE_SOMBRE} opacity={f(plan.op)} />
			{/if}
		{/each}
		{#if q.opArete1 > 0.001}<path class="arete" d={q.arete1} opacity={f(q.opArete1)} />{/if}
		{#if q.opArete2 > 0.001}<path class="arete" d={q.arete2} opacity={f(q.opArete2)} />{/if}
	</g>

	<!-- Stade 4 : cernes emboîtés autour du regard. -->
	{#if q.lignes > 0.001}
		<g opacity={f(q.lignes)}>
			{#each q.cernes as d, i (i)}
				<path class="cerne" {d} />
			{/each}
			<path class="coeur" d={q.coeur} />
		</g>
	{/if}

	<!-- Petit point en orbite. -->
	{#if q.point > 0.001}
		<circle class="point" cx={point.x} cy={point.y} r="3.6" opacity={f(q.point)} />
	{/if}
{/snippet}

<svg
	bind:this={svg}
	class="frugal"
	viewBox="-120 -132 240 240"
	width={taille}
	height={taille}
	role="img"
	aria-labelledby="{uid}-titre"
>
	<title id="{uid}-titre">{titre}</title>
	<g transform={pose}>
		{#if gFantome}
			{#key cle}
				<g class="sort" onanimationend={() => (fantome = null)}>
					{@render graine(gFantome, 'b')}
				</g>
			{/key}
		{/if}
		{#key cle}
			<g class:entre={cle > 0}>
				{@render graine(g, 'a')}
			</g>
		{/key}
		<g transform="translate({FOYER[0]} {FOYER[1]})">
			<Yeux
				expression={visage}
				regard={{ x: rx, y: ry }}
				couleur={ENCRE_YEUX}
				{calme}
				largeur={LARGEUR_YEUX}
				{portee}
			/>
		</g>
	</g>
</svg>

<style>
	.frugal {
		display: block;
		overflow: visible;
		flex: none;
	}
	.lisere {
		fill: none;
		stroke: #b9772a;
		stroke-linejoin: round;
	}
	.arete {
		fill: none;
		stroke: #b9772a;
		stroke-width: 1.3;
		stroke-linejoin: round;
		stroke-linecap: round;
	}
	.cerne {
		fill: #f2b25c;
		fill-opacity: 0.2;
		stroke: #f2b25c;
		stroke-width: 1.3;
		stroke-linejoin: round;
	}
	.coeur {
		fill: #f2b25c;
		stroke: #f2b25c;
		stroke-width: 1.3;
		stroke-linejoin: round;
	}
	.anneau {
		fill: none;
		stroke: #f2b25c;
		stroke-width: 1.4;
		stroke-linecap: round;
	}
	.point {
		fill: #f2b25c;
		stroke: #b9772a;
		stroke-width: 1;
	}
	.sort {
		animation: sortir 420ms ease-out forwards;
	}
	.entre {
		animation: entrer 420ms ease-out both;
	}
	@keyframes sortir {
		to {
			opacity: 0;
		}
	}
	@keyframes entrer {
		from {
			opacity: 0;
		}
	}
</style>
