<svelte:options namespace="svg" />

<script module lang="ts">
	import type { ExpressionFrugal } from '../types';

	export type Regard = { x: number; y: number };

	type Tic = (dt: number, t: number) => void;

	// Horloge partagée : une seule boucle pour tous les personnages, coupée quand l'onglet est caché.
	const abonnes = new Set<Tic>();
	let image = 0;
	let dernier = 0;
	let ecoute = false;

	function boucle(maintenant: number) {
		const dt = Math.min(0.05, Math.max(0, (maintenant - dernier) / 1000));
		dernier = maintenant;
		for (const tic of abonnes) tic(dt, maintenant / 1000);
		image = abonnes.size > 0 ? requestAnimationFrame(boucle) : 0;
	}

	function relancer() {
		if (image || abonnes.size === 0 || document.hidden) return;
		dernier = performance.now();
		image = requestAnimationFrame(boucle);
	}

	/** Inscrit une fonction à l'horloge commune. Renvoie de quoi la retirer. */
	export function abonner(tic: Tic): () => void {
		if (!ecoute) {
			ecoute = true;
			document.addEventListener('visibilitychange', () => {
				if (document.hidden) {
					cancelAnimationFrame(image);
					image = 0;
				} else relancer();
			});
		}
		abonnes.add(tic);
		relancer();
		return () => {
			abonnes.delete(tic);
		};
	}

	/** Prévient quand l'élément entre ou sort de l'écran. */
	export function suivreVisibilite(el: Element, quand: (visible: boolean) => void): () => void {
		if (typeof IntersectionObserver === 'undefined') {
			quand(true);
			return () => {};
		}
		const obs = new IntersectionObserver((vues) => {
			const vue = vues[vues.length - 1];
			if (vue) quand(vue.isIntersecting);
		});
		obs.observe(el);
		return () => obs.disconnect();
	}

	/** Suit la préférence système « moins d'animations ». */
	export function suivreMouvementReduit(quand: (reduit: boolean) => void): () => void {
		const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
		const maj = () => quand(mq.matches);
		maj();
		mq.addEventListener('change', maj);
		return () => mq.removeEventListener('change', maj);
	}

	/** Avance un jeu de ressorts d'un pas. Renvoie true tant que quelque chose bouge. */
	export function ressort(
		x: number[],
		v: number[],
		cible: number[],
		dt: number,
		raideur: number,
		frein: number
	): boolean {
		let bouge = false;
		const h = dt / 2;
		for (let i = 0; i < x.length; i++) {
			for (let p = 0; p < 2; p++) {
				v[i] += (-raideur * (x[i] - cible[i]) - frein * v[i]) * h;
				x[i] += v[i] * h;
			}
			if (Math.abs(v[i]) > 0.002 || Math.abs(x[i] - cible[i]) > 0.0008) bouge = true;
		}
		return bouge;
	}

	export const borne = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
	export const lisse = (x: number) => {
		const t = borne(x);
		return t * t * (3 - 2 * t);
	};

	// Tout est exprimé en « u » : la demi-largeur d'un œil. Un œil au repos fait 2 u × 4 u.
	const U = 0.18; // part de la largeur totale
	const ECART = 0.32 / U; // distance du centre de chaque œil à l'axe
	const DECALAGE = 0.24; // l'œil gauche est plus haut de 12 % de la hauteur d'un œil
	const TRAIT = 0.3;

	// Pose : [regard x, regard y, inclinaison, puis par œil : largeur, tronc, haut, bas, dx, dy]
	function cibler(e: ExpressionFrugal, r: Regard, t: number | null, portee = 1): number[] {
		let gx = borne(r.x, -1, 1) * 0.42 * portee;
		let gy = borne(r.y, -1, 1) * 0.34 * portee;
		let rot = 0;
		let g = [1, 1, 1, 1, 0, 0];
		let d = [1, 1, 1, 1, 0, 0];
		switch (e) {
			case 'ecoute':
				gx *= 0.35;
				gy = gy * 0.35 - 0.04;
				g = [1.1, 1.22, 1.1, 1.1, 0.1, 0];
				d = [1.1, 1.22, 1.1, 1.1, -0.1, 0];
				break;
			case 'reflechit':
				gx = -0.4 + gx * 0.2;
				gy = -0.36;
				rot = -3;
				g = [0.98, 0.74, 1, 0.62, 0, 0];
				d = [0.98, 0.74, 1, 0.62, 0, 0];
				if (t !== null) {
					gx += Math.sin(t * 1.9) * 0.1;
					rot += Math.sin(t * 1.25) * 2;
				}
				break;
			case 'parle':
				if (t !== null) {
					const p = Math.sin(t * 9.2) * (0.6 + 0.4 * Math.sin(t * 2.7)) * 0.13;
					g[1] += p;
					d[1] += p;
				}
				break;
			case 'content':
				gx *= 0.5;
				gy = gy * 0.5 - 0.2;
				g = [1.16, 0.25, 1.05, -0.7, 0, 0];
				d = [1.16, 0.25, 1.05, -0.7, 0, 0];
				break;
			case 'doute':
				rot = 4;
				gx = gx * 0.6 + 0.08;
				g = [1.04, 1.12, 1, 1, 0, -0.06];
				d = [0.84, 0.5, 0.36, 0.84, 0.04, 0.26];
				break;
			case 'horsligne':
				gx *= 0.5;
				gy = gy * 0.4 + 0.12;
				g = [1.03, 0.34, 0.5, 0.96, 0, 0.1];
				d = [1.03, 0.34, 0.5, 0.96, 0, 0.1];
				break;
			case 'nesaitpas':
				gx *= 0.3;
				gy = 0.42;
				g = [0.78, 0.6, 0.78, 0.78, 0.12, 0];
				d = [0.78, 0.6, 0.78, 0.78, -0.12, 0];
				break;
			case 'dort':
				gx = 0;
				gy = 0.5;
				g = [1.25, 0.07, 0.24, 0.24, 0, 0];
				d = [1.25, 0.07, 0.24, 0.24, 0, 0];
				break;
		}
		return [gx, gy, rot, ...g, ...d];
	}

	// Double clignement : fermé, rouvert, refermé, rouvert.
	const CLIN: [number, number][] = [
		[0, 0],
		[0.07, 1],
		[0.16, 0],
		[0.22, 0],
		[0.29, 1],
		[0.44, 0]
	];
	const DUREE_CLIN = 0.44;

	function paupiere(t: number): number {
		for (let i = 1; i < CLIN.length; i++) {
			if (t <= CLIN[i][0]) {
				const [t0, a] = CLIN[i - 1];
				const [t1, b] = CLIN[i];
				return a + (b - a) * lisse((t - t0) / (t1 - t0));
			}
		}
		return 0;
	}

	const f = (x: number) => Math.round(x * 1000) / 1000;

	// Une gélule déformable : deux calottes et un tronc. Un bas négatif la courbe en arc.
	function tracer(p: number[], i: number, cx: number, cy: number, clin: number): string {
		const k = 0.5523;
		const e = TRAIT / 2;
		const ouvert = 1 - clin;
		const a = Math.max(0.05, p[i] - e);
		const haut = (p[i + 2] - e) * ouvert + 0.02 * clin;
		const bas = (p[i + 3] - e) * ouvert + 0.02 * clin;
		const s = Math.max(p[i + 1] * ouvert, (0.03 - haut - bas) / 2);
		const x = cx + p[i + 4];
		const y = cy + p[i + 5] + clin * 0.5;
		return (
			`M${f(x - a)} ${f(y - s)}` +
			`C${f(x - a)} ${f(y - s - k * haut)} ${f(x - k * a)} ${f(y - s - haut)} ${f(x)} ${f(y - s - haut)}` +
			`S${f(x + a)} ${f(y - s - k * haut)} ${f(x + a)} ${f(y - s)}` +
			`L${f(x + a)} ${f(y + s)}` +
			`C${f(x + a)} ${f(y + s + k * bas)} ${f(x + k * a)} ${f(y + s + bas)} ${f(x)} ${f(y + s + bas)}` +
			`S${f(x - a)} ${f(y + s + k * bas)} ${f(x - a)} ${f(y + s)}Z`
		);
	}

	function dessiner(p: number[], clin: number) {
		return {
			pose: `translate(${f(p[0])} ${f(p[1])}) rotate(${f(p[2])})`,
			gauche: tracer(p, 3, -ECART, -DECALAGE, clin),
			droit: tracer(p, 9, ECART, DECALAGE, clin)
		};
	}
</script>

<script lang="ts">
	import { untrack } from 'svelte';

	interface Props {
		expression?: ExpressionFrugal;
		/** De -1 à 1 sur chaque axe. */
		regard?: Regard;
		couleur?: string;
		calme?: boolean;
		/** Largeur totale de la paire d'yeux, en unités SVG. Le groupe est centré sur 0,0. */
		largeur?: number;
		/** Jusqu'où les pupilles vont dans le visage : 1 par défaut, plus pour un regard appuyé. */
		portee?: number;
	}

	let {
		expression = 'neutre',
		regard = { x: 0, y: 0 },
		couleur = '#1c1410',
		calme = false,
		largeur = 40,
		portee = 1
	}: Props = $props();

	let racine = $state<SVGGElement>();
	let reduit = $state(false);
	const tranquille = $derived(calme || reduit);

	// Pose animée par les ressorts. null : pose fixe, calculée depuis les props.
	let anime = $state<{ p: number[]; clin: number } | null>(null);
	const dessin = $derived(
		anime ? dessiner(anime.p, anime.clin) : dessiner(cibler(expression, regard, null, portee), 0)
	);

	// Mode calme : l'ancienne expression s'efface pendant que la nouvelle apparaît.
	let fantome = $state<ExpressionFrugal | null>(null);
	let cle = $state(0);
	let precedente: ExpressionFrugal | null = null;
	const dessinFantome = $derived(
		fantome ? dessiner(cibler(fantome, regard, null, portee), 0) : null
	);

	$effect(() => suivreMouvementReduit((r) => (reduit = r)));

	$effect(() => {
		const e = expression;
		if (precedente !== null && precedente !== e && untrack(() => tranquille)) {
			fantome = precedente;
			cle += 1;
		}
		precedente = e;
	});

	$effect(() => {
		const svg = racine?.ownerSVGElement;
		if (tranquille || !svg) {
			anime = null;
			return;
		}
		const x = untrack(() => cibler(expression, regard, null, portee));
		const v = x.map(() => 0);
		let prochain = -1;
		let debut = -1;
		let clinAvant = 0;

		const tic: Tic = (dt, t) => {
			const bouge = ressort(x, v, cibler(expression, regard, t, portee), dt, 230, 21);
			// Clignement double, à intervalles irréguliers (4 à 9 s).
			if (prochain < 0) prochain = t + 1.5 + Math.random() * 4;
			let clin = 0;
			if (debut >= 0) {
				if (t - debut > DUREE_CLIN) debut = -1;
				else clin = paupiere(t - debut);
			} else if (t >= prochain) {
				debut = t;
				prochain = t + DUREE_CLIN + 4 + Math.random() * 5;
			}
			if (bouge || clin !== clinAvant || anime === null) anime = { p: x.slice(), clin };
			clinAvant = clin;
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
		};
	});
</script>

<g
	bind:this={racine}
	class="yeux"
	transform="scale({f(largeur * U)})"
	fill={couleur}
	stroke={couleur}
	stroke-width={TRAIT}
	stroke-linejoin="round"
>
	{#if dessinFantome}
		{#key cle}
			<g class="sort" transform={dessinFantome.pose} onanimationend={() => (fantome = null)}>
				<path d={dessinFantome.gauche} />
				<path d={dessinFantome.droit} />
			</g>
		{/key}
	{/if}
	{#key cle}
		<g class:entre={cle > 0} transform={dessin.pose}>
			<path d={dessin.gauche} />
			<path d={dessin.droit} />
		</g>
	{/key}
</g>

<style>
	.sort {
		animation: sortir 320ms ease-out forwards;
	}
	.entre {
		animation: entrer 320ms ease-out both;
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
