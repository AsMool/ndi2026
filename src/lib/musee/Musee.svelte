<script lang="ts">
	// Le musée entier : le mur, le couloir, et les trois repères qui ne changent jamais d'époque
	// (le rail du temps, Frugal en bas à droite, Pingu sur la page).
	import { basculerGalerie, basculerJeu, basculerLoupe } from '../commandes';
	import { enquete } from '../enquete.svelte';
	import { visite } from '../etat.svelte';
	import Barre from '../hud/Barre.svelte';
	import Menu from '../hud/Menu.svelte';
	import Rail from '../hud/Rail.svelte';
	import Compagnon from './Compagnon.svelte';
	import Couloir from './Couloir.svelte';
	import Fond from './Fond.svelte';
	import Galerie from './Galerie.svelte';
	import Guide from './Guide.svelte';

	let ere = $state(0);

	function clavier(e: KeyboardEvent) {
		if (visite.phase !== 'musee' || e.ctrlKey || e.metaKey || e.altKey) return;
		const cible = e.target as HTMLElement | null;
		if (cible?.closest('input, textarea, select, [contenteditable]')) return;
		const touche = e.key.toLowerCase();
		if (touche === 'l') basculerLoupe();
		else if (touche === 'j') basculerJeu();
		else if (touche === 'escape' && visite.loupe && !visite.jeu && !visite.menu && !visite.panneau) basculerLoupe(false);
	}
</script>

<svelte:window onkeydown={clavier} />

<Fond {ere} />
<Barre />
<div class="lecture" class:cache={visite.galerie} inert={visite.galerie}>
	<Rail />
	<main id="contenu">
		<Couloir
			onposition={(e) => {
				if (!visite.galerie) ere = e;
			}}
			ondemande={(q) => enquete.demander(q)}
			onjouer={() => basculerJeu(true)}
		/>
	</main>
	<Compagnon />
</div>
{#if visite.galerie}
	<Galerie onposition={(e) => (ere = e)} />
{:else if visite.phase === 'musee' && !visite.jeu && !visite.scene}
	<button class="vers-3d" onclick={() => basculerGalerie(true)}>
		<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
			<path d="M3 20 9 7h6l6 13M9 7v13M15 7v13M3 20h18" />
		</svg>
		Couloir 3D
	</button>
{/if}
<Guide />
<Menu />

<style>
	.lecture.cache,
	.lecture.cache :global(.porteur) {
		visibility: hidden !important;
	}
	.vers-3d {
		position: fixed;
		left: calc(0.75rem + env(safe-area-inset-left, 0px));
		bottom: calc(0.75rem + env(safe-area-inset-bottom, 0px));
		z-index: 36;
		display: inline-flex;
		align-items: center;
		gap: 0.5rem;
		min-height: 2.9rem;
		padding: 0 1rem;
		background: var(--nuit);
		color: var(--banquise);
		border: 1px solid color-mix(in srgb, var(--banquise) 26%, var(--nuit));
		border-radius: 999px;
		font-family: var(--f-guide);
		font-weight: 650;
		font-size: 0.95rem;
	}
	.vers-3d:hover {
		border-color: var(--ambre);
		color: var(--ambre);
	}
	.vers-3d svg {
		fill: none;
		stroke: currentColor;
		stroke-width: 1.7;
		stroke-linecap: round;
		stroke-linejoin: round;
	}
</style>
