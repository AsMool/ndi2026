<script lang="ts">
	import Pingu from '../../lib/pingu/Pingu.svelte';
	import { HUMEURS, NOM_HUMEUR, NOM_ACTION, DUREE_GESTE, type Geste } from '../../lib/pingu/humeurs';
	import type { ActionPingu, Humeur } from '../../lib/types';

	const humeurs = Object.keys(HUMEURS) as Humeur[];
	const actions = Object.keys(NOM_ACTION) as ActionPingu[];
	const gestes = Object.keys(DUREE_GESTE) as Geste[];

	let humeur = $state<Humeur>('content');
	let action = $state<ActionPingu>('repos');
	let parle = $state(false);
	let calme = $state(false);
	let regard = $state({ x: 0, y: 0 });
	let grand: ReturnType<typeof Pingu>;
	let scene: HTMLElement;

	function suivre(e: PointerEvent) {
		const r = scene.getBoundingClientRect();
		regard = {
			x: ((e.clientX - r.left) / r.width) * 2 - 1,
			y: ((e.clientY - r.top) / r.height) * 2 - 1
		};
	}
</script>

<svelte:head>
	<title>Pingu, toutes ses humeurs · Mémoire vive</title>
</svelte:head>

<main class="atelier">
	<header>
		<a href="/">Retour au musée</a> · <a href="/a-propos">À propos et crédits</a>
		<h1>Pingu</h1>
		<p>
			La mascotte de KPS, redessinée trait pour trait puis articulée. Vingt humeurs, douze
			déplacements, dix-neuf gestes. Rien n’est une image : tout est calculé par des ressorts, et
			chaque humeur glisse vers la suivante.
		</p>
	</header>

	<section class="scene" bind:this={scene} onpointermove={suivre} aria-label="Pingu en grand">
		<Pingu bind:this={grand} {humeur} {action} {parle} {calme} {regard} taille={360} ombre />
		<p class="etat">{NOM_HUMEUR[humeur]}{action !== 'repos' ? ` · ${NOM_ACTION[action]}` : ''}</p>
	</section>

	<section class="reglages">
		<h2>Humeurs</h2>
		<div class="boutons">
			{#each humeurs as h}
				<button aria-pressed={humeur === h} onclick={() => (humeur = h)}>{NOM_HUMEUR[h]}</button>
			{/each}
		</div>
		<h2>Déplacements</h2>
		<div class="boutons">
			{#each actions as a}
				<button aria-pressed={action === a} onclick={() => (action = a)}>{NOM_ACTION[a]}</button>
			{/each}
		</div>
		<h2>Gestes</h2>
		<div class="boutons">
			{#each gestes as g}
				<button onclick={() => grand.geste(g)}>{g}</button>
			{/each}
		</div>
		<div class="boutons">
			<button aria-pressed={parle} onclick={() => (parle = !parle)}>il parle</button>
			<button aria-pressed={calme} onclick={() => (calme = !calme)}>version calme</button>
		</div>
	</section>

	<section class="planche" aria-label="Toutes les humeurs">
		{#each humeurs as h}
			<figure>
				<Pingu humeur={h} taille={150} {calme} />
				<figcaption>{NOM_HUMEUR[h]}</figcaption>
			</figure>
		{/each}
	</section>
</main>

<style>
	.atelier {
		min-height: 100vh;
		background: var(--banquise);
		color: var(--encre);
		padding: clamp(1.25rem, 4vw, 3.5rem);
		display: grid;
		gap: 2.5rem;
		grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
		align-items: start;
	}
	header {
		grid-column: 1 / -1;
		max-width: 46rem;
	}
	header a {
		font-size: 0.95rem;
	}
	h1 {
		font-family: var(--f-aube);
		font-weight: 300;
		font-size: clamp(3rem, 9vw, 6.5rem);
		line-height: 1;
		letter-spacing: -0.03em;
		margin: 0.6rem 0 1rem;
	}
	h2 {
		font-size: 0.95rem;
		font-weight: 700;
		margin: 1.4rem 0 0.6rem;
	}
	.scene {
		position: sticky;
		top: 1.5rem;
		display: grid;
		place-items: center;
		min-height: 30rem;
		border-radius: 18px;
		background: #fff;
		box-shadow: inset 0 0 0 1px rgba(20, 24, 33, 0.08);
	}
	.etat {
		font-family: var(--f-main);
		font-size: 1.5rem;
		margin-top: -1rem;
	}
	.boutons {
		display: flex;
		flex-wrap: wrap;
		gap: 0.4rem;
		margin-bottom: 0.6rem;
	}
	button {
		border: 1px solid rgba(20, 24, 33, 0.25);
		background: transparent;
		border-radius: 999px;
		padding: 0.4rem 0.9rem;
		min-height: 2.5rem;
	}
	button[aria-pressed='true'] {
		background: var(--encre);
		color: var(--banquise);
	}
	.planche {
		grid-column: 1 / -1;
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(170px, 1fr));
		gap: 1rem;
	}
	figure {
		display: grid;
		justify-items: center;
		padding: 1rem 0.5rem;
		background: #fff;
		border-radius: 14px;
	}
	figcaption {
		font-family: var(--f-main);
		font-size: 1.15rem;
	}
	@media (max-width: 800px) {
		.atelier {
			grid-template-columns: 1fr;
		}
		.scene {
			position: static;
			min-height: 24rem;
		}
	}
</style>
