<script lang="ts">
	// Le point de souvenir, partagé par le rail et le plan. La forme change autant que la couleur :
	// un anneau ébréché tant que le souvenir est abîmé, un disque plein une fois réparé.
	interface Props {
		repare: boolean;
		taille?: number;
	}
	let { repare, taille = 14 }: Props = $props();
</script>

<svg class="souvenir" viewBox="-7 -7 14 14" width={taille} height={taille} aria-hidden="true">
	<circle class="fond" r="6.8" />
	{#if repare}
		<circle class="plein" r="4.7" />
	{:else}
		<circle class="anneau" r="4" stroke-dasharray="19.4 5.8" transform="rotate(-78)" />
	{/if}
</svg>

<style>
	.souvenir {
		flex: none;
		overflow: visible;
	}
	/* Le fond coupe la ligne du temps sous le point, pour que l'anneau reste creux. */
	.fond {
		fill: var(--souvenir-fond, transparent);
	}
	.plein {
		fill: var(--ambre);
	}
	.anneau {
		fill: none;
		stroke: currentColor;
		stroke-width: 1.7;
		stroke-linecap: round;
	}
</style>
