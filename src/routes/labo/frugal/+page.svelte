<script lang="ts">
	import Frugal from '../../../lib/frugal/Frugal.svelte';
	import Obscure from '../../../lib/frugal/Obscure.svelte';
	import type { ExpressionFrugal, StadeFrugal } from '../../../lib/types';

	const STADES: StadeFrugal[] = [0, 1, 2, 3, 4];
	const NOMS_STADES = ['graine nue', 'un germe', 'deux feuilles, une facette', 'facettée', 'lignes'];
	const EXPRESSIONS: ExpressionFrugal[] = [
		'neutre',
		'ecoute',
		'reflechit',
		'parle',
		'content',
		'doute',
		'horsligne',
		'nesaitpas',
		'dort'
	];

	let calme = $state(false);
	let suivre = $state(false);
	let regard = $state({ x: 0, y: 0 });

	// Démonstration des transitions.
	let stade = $state<StadeFrugal>(0);
	let expression = $state<ExpressionFrugal>('neutre');
	let parle = $state(false);
	let defile = $state(false);

	// IA obscure.
	let presence = $state(1);
	let revele = $state(false);
	let expressionObscure = $state<ExpressionFrugal>('neutre');
	let remplir = $state(true);

	const suivant = () => (stade = ((stade + 1) % 5) as StadeFrugal);

	$effect(() => {
		if (!defile) return;
		const id = setInterval(suivant, 2400);
		return () => clearInterval(id);
	});

	function pointeur(e: PointerEvent) {
		if (!suivre) return;
		regard = {
			x: (e.clientX / window.innerWidth) * 2 - 1,
			y: (e.clientY / window.innerHeight) * 2 - 1
		};
	}

	$effect(() => {
		if (!suivre) regard = { x: 0, y: 0 };
	});
</script>

<svelte:head>
	<title>Labo · Frugal et l'IA obscure</title>
	<meta name="robots" content="noindex" />
</svelte:head>

<svelte:window onpointermove={pointeur} />

<main class="labo">
	<header>
		<h1>Labo · Frugal et l'IA obscure</h1>
		<p>Deux personnages, les mêmes yeux. Page de vérification, hors parcours.</p>
		<div class="reglages">
			<label><input type="checkbox" bind:checked={calme} /> mode calme</label>
			<label><input type="checkbox" bind:checked={suivre} /> le regard suit le pointeur</label>
		</div>
	</header>

	<section aria-labelledby="t-stades">
		<h2 id="t-stades">Les cinq stades</h2>
		<div class="rangee sombre" data-test="stades-sombre">
			{#each STADES as s (s)}
				<figure>
					<Frugal stade={s} taille={168} {calme} {regard} titre="Frugal, stade {s}" />
					<figcaption><b>{s}</b> {NOMS_STADES[s]}</figcaption>
				</figure>
			{/each}
		</div>
		<div class="rangee clair" data-test="stades-clair">
			{#each STADES as s (s)}
				<figure>
					<Frugal stade={s} taille={168} {calme} {regard} titre="Frugal, stade {s}, fond clair" />
					<figcaption><b>{s}</b> {NOMS_STADES[s]}</figcaption>
				</figure>
			{/each}
		</div>
		<div class="rangee sombre petite" data-test="stades-petits">
			{#each STADES as s (s)}
				<Frugal stade={s} taille={64} {calme} {regard} titre="Frugal, stade {s}, petite taille" />
			{/each}
			<span class="note">64 px, la taille du coin d'écran</span>
		</div>
	</section>

	<section aria-labelledby="t-expr">
		<h2 id="t-expr">Les expressions</h2>
		<div class="grille sombre" data-test="expressions-sombre">
			{#each EXPRESSIONS as e (e)}
				<figure>
					<Frugal stade={1} expression={e} taille={132} {calme} {regard} titre="Frugal, {e}" />
					<figcaption>{e}</figcaption>
				</figure>
			{/each}
		</div>
		<div class="grille clair" data-test="expressions-clair">
			{#each EXPRESSIONS as e (e)}
				<figure>
					<Frugal stade={3} expression={e} taille={132} {calme} {regard} titre="Frugal, {e}, fond clair" />
					<figcaption>{e}</figcaption>
				</figure>
			{/each}
		</div>
	</section>

	<section aria-labelledby="t-trans">
		<h2 id="t-trans">Transitions</h2>
		<div class="scene sombre" data-test="transitions">
			<Frugal {stade} {expression} {parle} {calme} {regard} taille={280} titre="Frugal, stade {stade}" />
			<div class="commandes">
				<p class="etat">stade <b>{stade}</b> · {NOMS_STADES[stade]}</p>
				<div class="boutons">
					<button type="button" onclick={suivant} data-test="suivant">Stade suivant</button>
					<button type="button" aria-pressed={defile} onclick={() => (defile = !defile)}>
						{defile ? 'Arrêter le défilement' : 'Faire défiler les stades'}
					</button>
				</div>
				<div class="boutons" role="group" aria-label="Stade">
					{#each STADES as s (s)}
						<button type="button" aria-pressed={stade === s} onclick={() => (stade = s)}>{s}</button>
					{/each}
				</div>
				<div class="boutons" role="group" aria-label="Expression">
					{#each EXPRESSIONS as e (e)}
						<button type="button" aria-pressed={expression === e} onclick={() => (expression = e)}>
							{e}
						</button>
					{/each}
				</div>
				<label><input type="checkbox" bind:checked={parle} /> elle parle</label>
			</div>
		</div>
	</section>

	<section aria-labelledby="t-obscure">
		<h2 id="t-obscure">L'IA obscure</h2>
		<div class="cadre" data-test="obscure">
			<Obscure {presence} {revele} expression={expressionObscure} {calme} {regard} {remplir} />
		</div>
		<div class="commandes ligne">
			<label class="curseur">
				presence <output>{presence.toFixed(2)}</output>
				<input type="range" min="0" max="1" step="0.01" bind:value={presence} data-test="presence" />
			</label>
			<button type="button" aria-pressed={revele} onclick={() => (revele = !revele)} data-test="revele">
				revele
			</button>
			<label><input type="checkbox" bind:checked={remplir} /> remplir le cadre</label>
			<label>
				expression
				<select bind:value={expressionObscure}>
					{#each EXPRESSIONS as e (e)}<option value={e}>{e}</option>{/each}
				</select>
			</label>
		</div>
	</section>

	<section aria-labelledby="t-famille">
		<h2 id="t-famille">L'air de famille</h2>
		<div class="famille" data-test="famille">
			<figure>
				<Frugal stade={4} taille={300} {calme} {regard} titre="Frugal au stade 4" />
				<figcaption>Frugal, stade 4</figcaption>
			</figure>
			<figure>
				<div class="portrait">
					<Obscure presence={1} revele {calme} {regard} remplir={false} />
				</div>
				<figcaption>L'IA obscure, révélée</figcaption>
			</figure>
			<figure>
				<div class="portrait">
					<Obscure presence={0.3} {calme} {regard} remplir={false} />
				</div>
				<figcaption>presence 0.3 : les yeux seuls</figcaption>
			</figure>
		</div>
	</section>
</main>

<style>
	.labo {
		min-height: 100vh;
		padding: 32px clamp(16px, 4vw, 56px) 96px;
		background: #0b1020;
		color: #f1eee8;
		font-family: var(--f-guide, system-ui, sans-serif);
		line-height: 1.4;
	}
	header {
		margin-bottom: 8px;
	}
	h1 {
		margin: 0 0 4px;
		font-size: 22px;
		font-weight: 650;
	}
	header p {
		margin: 0 0 14px;
		color: #9aa3b8;
	}
	h2 {
		margin: 44px 0 14px;
		font-size: 13px;
		font-weight: 600;
		letter-spacing: 0.08em;
		text-transform: uppercase;
		color: #f2b25c;
	}
	.reglages,
	.commandes.ligne {
		display: flex;
		flex-wrap: wrap;
		gap: 10px 22px;
		align-items: center;
	}
	label {
		display: inline-flex;
		gap: 8px;
		align-items: center;
		font-size: 14px;
	}

	.rangee,
	.grille,
	.scene,
	.famille {
		border-radius: 14px;
		padding: 22px;
	}
	.sombre {
		background: #0b1020;
		box-shadow: inset 0 0 0 1px #232c47;
	}
	.clair {
		margin-top: 12px;
		background: #f1eee8;
		color: #141821;
	}
	.rangee {
		display: flex;
		flex-wrap: wrap;
		justify-content: space-around;
		gap: 8px;
	}
	.rangee.petite {
		margin-top: 12px;
		justify-content: flex-start;
		align-items: center;
		gap: 18px;
		padding: 14px 22px;
	}
	.note {
		margin-left: 8px;
		font-size: 13px;
		color: #9aa3b8;
	}
	.grille {
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(140px, 1fr));
		gap: 10px 4px;
	}
	figure {
		margin: 0;
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 4px;
	}
	figcaption {
		font-size: 13px;
		opacity: 0.75;
		text-align: center;
	}

	.scene {
		display: flex;
		flex-wrap: wrap;
		gap: 16px 40px;
		align-items: center;
	}
	.commandes {
		display: grid;
		gap: 12px;
		flex: 1 1 320px;
	}
	.etat {
		margin: 0;
		font-size: 15px;
	}
	.boutons {
		display: flex;
		flex-wrap: wrap;
		gap: 6px;
	}
	button,
	select {
		font: inherit;
		font-size: 14px;
		min-height: 34px;
		padding: 4px 12px;
		border-radius: 8px;
		border: 1px solid #39446a;
		background: #121a30;
		color: inherit;
		cursor: pointer;
	}
	button:hover {
		border-color: #f2b25c;
	}
	button[aria-pressed='true'] {
		background: #f2b25c;
		border-color: #f2b25c;
		color: #141821;
	}
	button:focus-visible,
	select:focus-visible,
	input:focus-visible {
		outline: 2px solid #f2b25c;
		outline-offset: 2px;
	}
	input[type='checkbox'],
	input[type='range'] {
		accent-color: #f2b25c;
	}

	.cadre {
		height: min(70vh, 620px);
		border-radius: 14px;
		background: #000;
		overflow: hidden;
		margin-bottom: 14px;
	}
	.curseur input {
		width: 220px;
	}
	.curseur output {
		font-variant-numeric: tabular-nums;
		min-width: 4ch;
	}

	.famille {
		display: flex;
		flex-wrap: wrap;
		justify-content: space-around;
		align-items: flex-end;
		gap: 24px;
		background: #000;
	}
	.portrait {
		width: min(340px, 80vw);
		aspect-ratio: 1;
	}
</style>
