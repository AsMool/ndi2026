<script lang="ts">
	// Labo des scènes WebGL : une scène à la fois, un curseur par paramètre.
	// Raccourcis d'URL pour les captures : ?scene=fond&ere=3&calme=1&nu=1&echelle=0.5
	import { onMount } from 'svelte';
	import { creerScene, SCENES, type NomScene, type Scene } from '../../../lib/gl/scene';

	const noms: NomScene[] = ['aurore', 'tunnel', 'fond'];

	let nom = $state<NomScene>('aurore');
	let calme = $state(false);
	let enPause = $state(false);
	let nu = $state(false);
	let echelle = $state(1);
	let valeurs = $state<Record<string, number>>({ ...SCENES.aurore.defauts });
	let indisponible = $state(false);
	let ips = $state(0);
	let taille = $state('');
	let pret = $state(false);
	let canvas = $state<HTMLCanvasElement>();
	let scene: Scene | null = null;

	const bornes = (cle: string): [number, number] => SCENES[nom].bornes?.[cle] ?? [0, 1];

	function choisir(n: NomScene) {
		nom = n;
		valeurs = { ...SCENES[n].defauts };
		enPause = false;
	}

	function regler(cle: string, v: number) {
		valeurs[cle] = v;
		scene?.regler({ [cle]: v });
	}

	function basculerPause() {
		enPause = !enPause;
		if (enPause) scene?.pause();
		else scene?.reprendre();
	}

	onMount(() => {
		const q = new URLSearchParams(location.search);
		const voulu = q.get('scene') as NomScene | null;
		if (voulu && noms.includes(voulu)) choisir(voulu);
		for (const cle of Object.keys(valeurs)) {
			const v = Number(q.get(cle));
			if (q.has(cle) && Number.isFinite(v)) valeurs[cle] = v;
		}
		calme = q.get('calme') === '1';
		nu = q.get('nu') === '1';
		echelle = Number(q.get('echelle')) || 1;
		pret = true;

		// Compteur d'images du labo (cadence d'affichage, pas le coût du shader).
		let images = 0;
		let debut = performance.now();
		let raf = requestAnimationFrame(function tic(m) {
			images++;
			if (m - debut >= 1000) {
				ips = Math.round((images * 1000) / (m - debut));
				images = 0;
				debut = m;
				if (canvas) taille = `${canvas.width} × ${canvas.height}`;
			}
			raf = requestAnimationFrame(tic);
		});
		return () => cancelAnimationFrame(raf);
	});

	// Une scène par couple (nom, calme) ; le même canvas est réutilisé d'une scène à l'autre.
	$effect(() => {
		if (!pret || !canvas) return;
		const s = creerScene(canvas, nom, { calme, echelle });
		indisponible = !s;
		s?.regler($state.snapshot(valeurs));
		scene = s;
		return () => {
			s?.detruire();
			scene = null;
		};
	});

	function surPointeur(e: PointerEvent) {
		scene?.pointeur((e.clientX / innerWidth) * 2 - 1, (e.clientY / innerHeight) * 2 - 1);
	}
</script>

<svelte:head>
	<title>Labo · scènes WebGL</title>
	<meta name="robots" content="noindex" />
</svelte:head>

<svelte:window onpointermove={surPointeur} />

<div class="labo">
	<canvas bind:this={canvas} aria-hidden="true"></canvas>

	{#if indisponible}
		<p class="repli">WebGL indisponible : le site affichera un dégradé CSS.</p>
	{/if}

	{#if !nu}
		<aside class="panneau">
			<h1>Labo · scènes WebGL</h1>
			<div class="onglets" role="group" aria-label="Scène">
				{#each noms as n (n)}
					<button type="button" aria-pressed={nom === n} onclick={() => choisir(n)}>{n}</button>
				{/each}
			</div>

			{#each Object.keys(valeurs) as cle (nom + cle)}
				{@const [min, max] = bornes(cle)}
				<label>
					<span>{cle}</span>
					<input
						type="range"
						{min}
						{max}
						step="0.001"
						value={valeurs[cle]}
						oninput={(e) => regler(cle, e.currentTarget.valueAsNumber)}
					/>
					<output>{valeurs[cle].toFixed(2)}</output>
				</label>
			{/each}

			<div class="actions">
				<button type="button" aria-pressed={calme} onclick={() => (calme = !calme)}>calme</button>
				<button type="button" aria-pressed={enPause} onclick={basculerPause}>pause</button>
				<button type="button" onclick={() => choisir(nom)}>défauts</button>
			</div>
			<p class="mesure">{ips} images/s · {taille}</p>
		</aside>
	{/if}
</div>

<style>
	.labo {
		position: fixed;
		inset: 0;
		background: linear-gradient(#0b1020, #121a30);
	}
	canvas {
		display: block;
		width: 100%;
		height: 100%;
	}
	.repli {
		position: absolute;
		inset: auto 0 2rem;
		text-align: center;
		font-family: var(--f-guide);
	}
	.panneau {
		position: absolute;
		top: 1rem;
		left: 1rem;
		width: min(19rem, calc(100vw - 2rem));
		padding: 0.9rem 1rem 0.8rem;
		border-radius: 0.6rem;
		background: rgb(10 12 20 / 0.72);
		backdrop-filter: blur(10px);
		border: 1px solid rgb(255 255 255 / 0.12);
		color: #f1eee8;
		font: 0.85rem/1.3 var(--f-guide);
	}
	h1 {
		margin: 0 0 0.6rem;
		font-size: 0.85rem;
		font-weight: 600;
		letter-spacing: 0.04em;
	}
	.onglets,
	.actions {
		display: flex;
		gap: 0.35rem;
		margin-bottom: 0.7rem;
	}
	.actions {
		margin: 0.7rem 0 0.4rem;
	}
	button {
		flex: 1;
		padding: 0.35rem 0.5rem;
		border-radius: 0.35rem;
		border: 1px solid rgb(255 255 255 / 0.22);
		background: transparent;
		color: inherit;
		font: inherit;
		cursor: pointer;
	}
	button[aria-pressed='true'] {
		background: #f2b25c;
		border-color: #f2b25c;
		color: #141821;
	}
	button:focus-visible,
	input:focus-visible {
		outline: 2px solid #f2b25c;
		outline-offset: 2px;
	}
	label {
		display: grid;
		grid-template-columns: 5.6rem 1fr 2.4rem;
		align-items: center;
		gap: 0.5rem;
		padding: 0.15rem 0;
	}
	input[type='range'] {
		width: 100%;
		accent-color: #f2b25c;
	}
	output {
		text-align: right;
		font-variant-numeric: tabular-nums;
		opacity: 0.8;
	}
	.mesure {
		margin: 0;
		opacity: 0.6;
		font-variant-numeric: tabular-nums;
	}
</style>
