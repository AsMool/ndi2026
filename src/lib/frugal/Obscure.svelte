<script module lang="ts">
	import type { ExpressionFrugal } from '../types';
	import { ANNEAU, FOYER, LARGEUR_YEUX, tracerGraine } from './Frugal.svelte';
	import { borne, lisse } from './Yeux.svelte';

	// La même graine que Frugal, agrandie, le regard posé sur 0,0.
	const ECH = 3.3;
	const GRAINE = tracerGraine(0, ECH, [0, 0]);

	interface Ligne {
		/** Rang depuis le centre : règle l'ordre d'apparition et d'éclairage. */
		i: number;
		k: number;
		rot: number;
		/** Opacité au repos, puis une fois révélée. */
		o: number;
		or: number;
		/** Épaisseur compensée de l'échelle. */
		trait: number;
		bord: boolean;
	}

	const DEDANS = 15;
	const DEHORS = 26;

	// Des cernes : serrés à l'intérieur de la graine, de plus en plus lâches au-delà.
	const LIGNES: Ligne[] = [];
	for (let n = 0; n < DEDANS + DEHORS; n++) {
		const dedans = n < DEDANS;
		const bord = n === DEDANS - 1;
		const j = n - DEDANS + 1;
		const flou = Math.sin(n * 12.9898) * 0.5;
		const k = dedans
			? bord
				? 1
				: 0.6 + 0.4 * Math.pow(n / (DEDANS - 1), 0.92) + flou * 0.007
			: 1 + Math.pow(j / DEHORS, 1.45) * 3.4 + flou * 0.012;
		const loin = dedans ? 0 : j / DEHORS;
		LIGNES.push({
			i: n,
			k,
			rot: bord ? 0 : Math.sin(n * 1.7) * (dedans ? 0.5 : 1.1),
			o: dedans ? (n % 4 === 2 ? 0.3 : 0.19) : 0.035 + 0.15 * Math.pow(1 - loin, 1.3),
			or: bord ? 1 : dedans ? 0.42 + 0.3 * (n / DEDANS) : 0.05 + 0.3 * Math.pow(1 - loin, 1.6),
			trait: (bord ? 1.5 : 1.15) / k,
			bord
		});
	}

	const f = (x: number) => Math.round(x * 1000) / 1000;
</script>

<script lang="ts">
	import Yeux, { suivreMouvementReduit, suivreVisibilite, type Regard } from './Yeux.svelte';

	interface Props {
		/** 0 : rien. 0.3 : seuls les yeux sont ouverts dans le noir. 1 : toutes les lignes. */
		presence?: number;
		expression?: ExpressionFrugal;
		/** De -1 à 1 sur chaque axe. */
		regard?: Regard;
		calme?: boolean;
		/** Dénouement : les lignes s'éclairent du centre vers l'extérieur. */
		revele?: boolean;
		/** true : remplit son cadre en débordant. false : tient entière dans son cadre. */
		remplir?: boolean;
		/** Texte lu par les lecteurs d'écran. */
		titre?: string;
	}

	let {
		presence = 1,
		expression = 'neutre',
		regard = { x: 0, y: 0 },
		calme = false,
		revele = false,
		remplir = true,
		titre = 'L’IA obscure'
	}: Props = $props();

	const uid = $props.id();

	let svg = $state<SVGSVGElement>();
	let reduit = $state(false);
	let visible = $state(true);
	let onglet = $state(true);
	const tranquille = $derived(calme || reduit);

	const p = $derived(borne(presence));
	// Les yeux s'ouvrent d'abord, seuls.
	const opYeux = $derived(lisse(p / 0.16));
	const ouverture = $derived(0.06 + 0.94 * lisse((p - 0.05) / 0.25));
	// Puis les lignes viennent, du centre vers les bords.
	const avance = $derived(((p - 0.3) / 0.7) * (LIGNES.length + 10));
	const total = LIGNES.length;

	$effect(() => suivreMouvementReduit((r) => (reduit = r)));

	// Le souffle s'arrête hors écran ou quand l'onglet est caché.
	$effect(() => {
		if (!svg) return;
		const fin = suivreVisibilite(svg, (v) => (visible = v));
		const maj = () => (onglet = !document.hidden);
		maj();
		document.addEventListener('visibilitychange', maj);
		return () => {
			fin();
			document.removeEventListener('visibilitychange', maj);
		};
	});
</script>

<svg
	bind:this={svg}
	class="obscure"
	class:revele
	class:tranquille
	class:pause={!visible || !onglet}
	class:absente={p <= 0}
	viewBox="-500 -591 1000 1000"
	preserveAspectRatio="xMidYMid {remplir ? 'slice' : 'meet'}"
	role="img"
	aria-labelledby="{uid}-titre"
	aria-hidden={p <= 0}
>
	<title id="{uid}-titre">{titre}</title>
	<defs>
		<path id="{uid}-graine" d={GRAINE} />
	</defs>

	<!-- Au dénouement, l'intérieur de la graine se teinte à peine. -->
	<use class="fond" href="#{uid}-graine" style:--i={total * 0.35} />

	{#each LIGNES as l (l.i)}
		<g class="ligne" style:--i={l.i} style:opacity={f(lisse((avance - l.i) / 10))}>
			<use
				class="trait"
				class:bord={l.bord}
				href="#{uid}-graine"
				transform="rotate({f(l.rot)}) scale({f(l.k)})"
				stroke-width={f(l.trait)}
				style:--o={f(l.o)}
				style:--or={f(l.or)}
			/>
		</g>
	{/each}

	<!-- Le même anneau que Frugal au stade 4. -->
	<g class="ligne" style:--i={total * 0.5} style:opacity={f(lisse((avance - total * 0.5) / 10))}>
		<circle
			class="trait"
			cx={(ANNEAU.cx - FOYER[0]) * ECH}
			cy={(ANNEAU.cy - FOYER[1]) * ECH}
			r={ANNEAU.r * ECH}
			stroke-width="1.3"
			style:--o={0.2}
			style:--or={0.6}
		/>
	</g>

	<g class="yeux" style:opacity={f(opYeux)} transform="scale(1 {f(ouverture)})">
		<Yeux {expression} {regard} couleur="#f2b25c" {calme} largeur={LARGEUR_YEUX * ECH} />
	</g>
</svg>

<style>
	.obscure {
		display: block;
		width: 100%;
		height: 100%;
		overflow: hidden;
	}
	.absente {
		visibility: hidden;
	}

	.ligne {
		animation: souffle 6.5s ease-in-out infinite alternate;
		animation-delay: calc(var(--i) * -170ms);
	}
	.trait {
		fill: none;
		stroke: #f2b25c;
		stroke-opacity: var(--o);
		transition: stroke-opacity 1400ms cubic-bezier(0.22, 1, 0.36, 1);
		transition-delay: calc(var(--i) * 12ms);
	}
	.fond {
		fill: #f2b25c;
		fill-opacity: 0;
		transition: fill-opacity 2400ms ease-out;
	}

	.revele .trait {
		stroke-opacity: var(--or);
		transition-delay: calc(var(--i) * 70ms);
	}
	.revele .trait.bord {
		stroke-width: 2.4;
	}
	.revele .fond {
		fill-opacity: 0.07;
		transition-delay: 900ms;
	}

	.yeux {
		filter: drop-shadow(0 0 14px rgba(242, 178, 92, 0.35));
	}

	.pause .ligne {
		animation-play-state: paused;
	}
	.tranquille .ligne {
		animation: none;
	}
	.tranquille .trait,
	.tranquille.revele .trait {
		transition-delay: 0ms;
		transition-duration: 600ms;
	}

	@keyframes souffle {
		from {
			transform: scale(0.99);
		}
		to {
			transform: scale(1.014);
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.ligne {
			animation: none;
		}
		.trait,
		.revele .trait {
			transition-delay: 0ms;
			transition-duration: 600ms;
		}
	}
</style>
