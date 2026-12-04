<script lang="ts">
	// Provisoire : la vraie barre arrive.
	import { basculerJeu, basculerLoupe, basculerSon } from '../commandes';
	import { visite } from '../etat.svelte';
</script>

<header class="barre">
	<button onclick={() => basculerLoupe()} aria-pressed={visite.loupe}>Loupe</button>
	<button onclick={() => basculerJeu()} aria-pressed={visite.jeu}>Jouer</button>
	<button onclick={basculerSon} aria-pressed={visite.son}>Son</button>
	<button onclick={() => (visite.menu = true)}>Menu</button>
</header>

<style>
	.barre {
		position: fixed;
		top: 0.75rem;
		right: 0.75rem;
		z-index: 40;
		display: flex;
		gap: 0.4rem;
	}
	button {
		background: var(--nuit);
		color: var(--banquise);
		border: 0;
		border-radius: 999px;
		padding: 0.45rem 0.9rem;
	}
</style>
