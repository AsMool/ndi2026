<script lang="ts">
	import Visuel, { CLES } from '../../../lib/musee/Visuel.svelte';

	let trace = $state(true);
	let calme = $state(false);

	// Efface puis retrace : il faut laisser passer une image pour que le départ soit pris en compte.
	function retracer() {
		trace = false;
		requestAnimationFrame(() => requestAnimationFrame(() => (trace = true)));
	}

	const planches = [
		{ nom: 'Fond clair', classe: 'clair' },
		{ nom: 'Fond sombre', classe: 'sombre' }
	];
</script>

<svelte:head>
	<title>Labo : visuels des œuvres</title>
</svelte:head>

<main>
	<header>
		<h1>Visuels des œuvres</h1>
		<p>{CLES.length} dessins au trait, en <code>currentColor</code>.</p>
		<button type="button" onclick={retracer}>retracer</button>
		<label><input type="checkbox" bind:checked={calme} /> calme</label>
	</header>

	{#each planches as planche (planche.classe)}
		<section class={planche.classe} aria-label={planche.nom}>
			<h2>{planche.nom}</h2>
			<ul>
				{#each CLES as cle (cle)}
					<li>
						<div class="case"><Visuel {cle} {trace} {calme} titre={cle} /></div>
						<code>{cle}</code>
					</li>
				{/each}
				<li>
					<div class="case"><Visuel cle="inconnue" {trace} {calme} /></div>
					<code>(clé inconnue)</code>
				</li>
			</ul>
		</section>
	{/each}
</main>

<style>
	main {
		min-height: 100vh;
		font-family: var(--f-guide, system-ui, sans-serif);
		background: #f1eee8;
		color: #141821;
	}

	header {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 12px 20px;
		padding: 20px 28px;
	}

	h1 {
		margin: 0;
		font-size: 22px;
	}

	header p {
		margin: 0;
		flex: 1 1 200px;
	}

	button {
		font: inherit;
		padding: 8px 18px;
		border: 2px solid currentColor;
		border-radius: 999px;
		background: none;
		color: inherit;
		cursor: pointer;
	}

	button:hover {
		background: #141821;
		color: #f1eee8;
	}

	section {
		padding: 20px 28px 40px;
	}

	.clair {
		background: #f1eee8;
		color: #141821;
	}

	.sombre {
		background: #0b1020;
		color: #f1eee8;
	}

	h2 {
		margin: 0 0 16px;
		font-size: 14px;
		font-weight: 600;
		letter-spacing: 0.06em;
		text-transform: uppercase;
		opacity: 0.6;
	}

	ul {
		display: grid;
		grid-template-columns: repeat(auto-fill, 160px);
		gap: 28px 24px;
		margin: 0;
		padding: 0;
		list-style: none;
	}

	li {
		display: grid;
		gap: 8px;
		justify-items: center;
	}

	.case {
		width: 160px;
		height: 160px;
	}

	li code {
		font-size: 12px;
		opacity: 0.75;
	}
</style>
