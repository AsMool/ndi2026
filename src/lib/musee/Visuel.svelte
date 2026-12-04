<script lang="ts" module>
	// Les clés connues, pour qui veut lister les œuvres illustrées.
	export { CLES } from './visuels';
</script>

<script lang="ts">
	import { VISUELS, CADRE_VIDE } from './visuels';

	interface Props {
		/** Identifiant de l'œuvre. */
		cle: string;
		/** Passe de false à true : le dessin se trace. */
		trace?: boolean;
		/** Aucun mouvement : le dessin apparaît d'un coup. */
		calme?: boolean;
		/** Texte de remplacement ; sans lui, le dessin est décoratif. */
		titre?: string;
	}

	let { cle, trace = true, calme = false, titre }: Props = $props();

	const connu = $derived(Object.hasOwn(VISUELS, cle));
	const traces = $derived(connu ? VISUELS[cle] : CADRE_VIDE);
	// Rang de chaque tracé entre 0 et 1 : sert au décalage du départ.
	const dernier = $derived(Math.max(1, traces.length - 1));
</script>

<svg
	class="visuel"
	class:trace
	class:calme
	class:inconnu={!connu}
	viewBox="0 0 120 120"
	xmlns="http://www.w3.org/2000/svg"
	role={titre ? 'img' : undefined}
	aria-hidden={titre ? undefined : 'true'}
	focusable="false"
>
	{#if titre}<title>{titre}</title>{/if}
	{#each traces as t, i (i)}
		<path d={t.d} transform={t.tr} class:plein={t.plein} pathLength="1" style:--rang={i / dernier} />
	{/each}
</svg>

<style>
	.visuel {
		display: block;
		width: 100%;
		height: auto;
		aspect-ratio: 1;
		overflow: visible;
	}

	/* Trait unique : épaisseur constante, bouts et jonctions ronds, aucun remplissage. */
	path {
		fill: none;
		stroke: currentColor;
		stroke-width: 3;
		stroke-linecap: round;
		stroke-linejoin: round;
		/* Chaque tracé mesure 1 : un seul tiret le couvre, le décalage le cache. */
		stroke-dasharray: 1.01 1.5;
		stroke-dashoffset: 1.03;
	}

	path.plein {
		fill: currentColor;
		stroke: none;
		opacity: 0;
	}

	/* 900 ms au total : 520 ms par tracé, départs étalés sur 380 ms. */
	.trace path {
		stroke-dashoffset: 0;
		transition: stroke-dashoffset 520ms cubic-bezier(0.4, 0, 0.2, 1) calc(var(--rang) * 380ms);
	}

	.trace path.plein {
		opacity: 1;
		transition: opacity 260ms ease-out calc(var(--rang) * 380ms + 260ms);
	}

	.inconnu {
		opacity: 0.35;
	}

	.calme path,
	.calme path.plein {
		transition: none;
	}

	@media (prefers-reduced-motion: reduce) {
		.visuel path,
		.visuel path.plein {
			transition: none;
		}
	}
</style>
