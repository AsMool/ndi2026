<script lang="ts">
	// Provisoire : le vrai guide arrive.
	import { enquete } from '../enquete.svelte';
	import { visite } from '../etat.svelte';
	import Frugal from '../frugal/Frugal.svelte';
</script>

<aside class="guide" aria-label="Frugal, guide du musée">
	{#if enquete.parole}
		<p class="bulle" aria-live="polite">{enquete.parole.texte}</p>
	{/if}
	<button onclick={() => enquete.indice(visite.ere)} aria-label="Demander un indice à Frugal">
		<Frugal stade={visite.stade} expression={enquete.parole?.expression ?? 'neutre'} taille={72} calme={visite.calme} />
	</button>
</aside>

<style>
	.guide {
		position: fixed;
		right: 1rem;
		bottom: 1rem;
		z-index: 45;
		display: flex;
		align-items: flex-end;
		gap: 0.5rem;
	}
	.bulle {
		max-width: 20rem;
		background: var(--nuit);
		color: var(--banquise);
		padding: 0.7rem 0.9rem;
		border-radius: 14px;
	}
	button {
		background: none;
		border: 0;
		padding: 0;
	}
</style>
