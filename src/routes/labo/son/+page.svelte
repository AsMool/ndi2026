<script lang="ts">
	import { onDestroy } from 'svelte';
	import { son, type Ambiance, type Effet } from '../../../lib/son/moteur';
	import {
		AMBIANCES_LISTE,
		EFFETS_LISTE,
		mesurerTout,
		type Mesure
	} from '../../../lib/son/mesure';

	const groupes: { titre: string; effets: Effet[] }[] = [
		{ titre: 'Terminal et voyage', effets: ['touche', 'valider', 'aspire', 'retour'] },
		{ titre: 'Enquête', effets: ['glitch', 'repare', 'indice', 'erreur'] },
		{ titre: 'Jeu', effets: ['saut', 'atterrit', 'rebond', 'glisse', 'poisson', 'pas'] },
		{ titre: 'Interface', effets: ['porte', 'ouvre', 'ferme', 'survol', 'clic'] },
		{ titre: 'Le motif', effets: ['frugal-note', 'obscure-note', 'revelation'] }
	];

	let ambiance = $state<Ambiance>('silence');
	let hauteur = $state(0);
	let volume = $state(1);
	let pan = $state(0);
	let avance = $state(0);
	let aube = $state(0);
	let stade = $state(0);
	let texte = $state('C’est noté. Je garde tout ce que tu répares.');
	let dit = $state('');
	let mesures = $state<Mesure[]>([]);
	let mesureEnCours = $state(false);
	let erreurMesure = $state('');
	let rangPoisson = 0;
	let minuterie: ReturnType<typeof setInterval> | null = null;

	const attendu = EFFETS_LISTE.length + AMBIANCES_LISTE.length + 11;

	function basculer() {
		if (son.actif) son.couper();
		else void son.activer();
	}

	function jouer(effet: Effet) {
		// en labo, chaque poisson monte d'un rang tant que le curseur de hauteur est à zéro
		const h = effet === 'poisson' && hauteur === 0 ? rangPoisson++ % 10 : hauteur;
		son.jouer(effet, { hauteur: h, volume, pan });
	}

	function choisir(nom: Ambiance) {
		ambiance = nom;
		son.ambiance(nom);
	}

	function taire() {
		if (minuterie) clearInterval(minuterie);
		minuterie = null;
	}

	/** Affiche le texte lettre à lettre, une note par caractère. */
	function parler(qui: 'frugal' | 'obscure') {
		taire();
		dit = '';
		const lettres = [...texte];
		let i = 0;
		minuterie = setInterval(
			() => {
				if (i >= lettres.length) return taire();
				const c = lettres[i++];
				dit += c;
				if (qui === 'frugal') son.voixFrugal(c, stade);
				else son.voixObscure(c);
			},
			qui === 'frugal' ? 48 : 340
		);
	}

	async function mesurer() {
		mesureEnCours = true;
		erreurMesure = '';
		mesures = [];
		try {
			await mesurerTout((m) => (mesures = [...mesures, m]));
		} catch (e) {
			erreurMesure = e instanceof Error ? e.message : 'mesure impossible';
		}
		mesureEnCours = false;
	}

	const dB = (x: number) => (Number.isFinite(x) ? x.toFixed(1) : '−∞');

	$effect(() => son.regler('avance', avance));
	$effect(() => son.regler('aube', aube));

	onDestroy(() => {
		taire();
		son.ambiance('silence', 0.5);
	});
</script>

<svelte:head>
	<title>Labo son · Mémoire vive</title>
	<meta name="robots" content="noindex" />
</svelte:head>

<main>
	<header>
		<p class="sur">Labo</p>
		<h1>Son</h1>
		<p class="chapeau">
			Tout est synthétisé dans le navigateur. Rien n’existe tant que le son n’est pas activé.
		</p>
		<button class="grand" class:actif={son.actif} aria-pressed={son.actif} onclick={basculer}>
			{son.actif ? 'Couper le son' : 'Activer le son'}
		</button>
		<span class="etat" role="status">{son.actif ? 'Son actif' : 'Son coupé'}</span>
	</header>

	<section aria-labelledby="t-effets">
		<h2 id="t-effets">Effets</h2>
		<div class="reglages">
			<label>
				Hauteur <output>{hauteur}</output>
				<input type="range" min="-12" max="12" step="1" bind:value={hauteur} />
			</label>
			<label>
				Volume <output>{volume.toFixed(2)}</output>
				<input type="range" min="0" max="1.5" step="0.05" bind:value={volume} />
			</label>
			<label>
				Panoramique <output>{pan.toFixed(1)}</output>
				<input type="range" min="-1" max="1" step="0.1" bind:value={pan} />
			</label>
		</div>
		{#each groupes as g (g.titre)}
			<h3>{g.titre}</h3>
			<div class="grille">
				{#each g.effets as e (e)}
					<button data-effet={e} onclick={() => jouer(e)}>{e}</button>
				{/each}
			</div>
		{/each}
	</section>

	<section aria-labelledby="t-ambiances">
		<h2 id="t-ambiances">Ambiances</h2>
		<div class="grille">
			{#each AMBIANCES_LISTE as a (a)}
				<button data-ambiance={a} aria-pressed={ambiance === a} onclick={() => choisir(a)}>
					{a}
				</button>
			{/each}
		</div>
		<div class="reglages">
			<label>
				avance (tunnel) <output>{avance.toFixed(2)}</output>
				<input id="avance" type="range" min="0" max="1" step="0.01" bind:value={avance} />
			</label>
			<label>
				aube <output>{aube.toFixed(2)}</output>
				<input id="aube" type="range" min="0" max="1" step="0.01" bind:value={aube} />
			</label>
		</div>
	</section>

	<section aria-labelledby="t-voix">
		<h2 id="t-voix">Voix</h2>
		<label class="champ">
			Texte à dire
			<input id="texte" type="text" bind:value={texte} />
		</label>
		<div class="reglages">
			<label>
				Stade de Frugal <output>{stade}</output>
				<input id="stade" type="range" min="0" max="4" step="1" bind:value={stade} />
			</label>
		</div>
		<div class="grille">
			<button id="dire-frugal" onclick={() => parler('frugal')}>Frugal le dit</button>
			<button id="dire-obscure" onclick={() => parler('obscure')}>L’IA obscure le dit</button>
			<button onclick={taire}>Arrêter</button>
		</div>
		<p class="bulle" aria-live="off">{dit}&nbsp;</p>
	</section>

	<section aria-labelledby="t-niveaux">
		<h2 id="t-niveaux">Niveaux mesurés</h2>
		<p class="note">
			Rendu hors ligne du même graphe. Attendu : aucune crête au-dessus de 0,9 ; aucune ambiance
			au-dessus de −20 dB RMS ; aucun silence, sauf le tunnel arrivé au bout. La colonne « aigus »
			donne la part d’énergie au-dessus de 6 kHz.
		</p>
		<button id="mesurer" class="grand" disabled={mesureEnCours} onclick={mesurer}>
			{mesureEnCours ? `Mesure… ${mesures.length} / ${attendu}` : 'Mesurer tout'}
		</button>
		{#if erreurMesure}<p class="alerte" role="alert">{erreurMesure}</p>{/if}
		{#if mesures.length}
			<div class="defile">
				<table id="niveaux" data-fini={!mesureEnCours}>
					<thead>
						<tr>
							<th scope="col">Son</th>
							<th scope="col">Genre</th>
							<th scope="col" class="n">Crête</th>
							<th scope="col" class="n">Crête (dB)</th>
							<th scope="col" class="n">RMS (dB)</th>
							<th scope="col" class="n">Aigus (dB)</th>
							<th scope="col" class="n">Durée (s)</th>
							<th scope="col">Verdict</th>
						</tr>
					</thead>
					<tbody>
						{#each mesures as m (m.nom)}
							<tr data-nom={m.nom} data-verdict={m.verdict}>
								<th scope="row">{m.nom}</th>
								<td>{m.genre}</td>
								<td class="n">{m.crete.toFixed(3)}</td>
								<td class="n">{dB(m.creteDb)}</td>
								<td class="n">{dB(m.rmsDb)}</td>
								<td class="n">{dB(m.aigusDb)}</td>
								<td class="n">{m.duree.toFixed(2)}</td>
								<td class="verdict">{m.verdict}</td>
							</tr>
						{/each}
					</tbody>
				</table>
			</div>
		{/if}
	</section>
</main>

<style>
	main {
		max-width: 62rem;
		margin: 0 auto;
		padding: 2.5rem 1.25rem 5rem;
		font-family: var(--f-guide);
		color: var(--banquise);
	}
	header {
		margin-bottom: 2.5rem;
	}
	.sur {
		margin: 0;
		font-family: var(--f-terminal);
		font-size: 1.25rem;
		letter-spacing: 0.08em;
		text-transform: uppercase;
		color: var(--ambre);
	}
	h1 {
		margin: 0 0 0.5rem;
		font-family: var(--f-aube);
		font-weight: 300;
		font-size: clamp(2.2rem, 6vw, 3.4rem);
		line-height: 1.05;
	}
	.chapeau {
		max-width: 38rem;
		margin: 0 0 1.25rem;
		color: var(--banquise-2);
	}
	section {
		margin-top: 2.5rem;
		padding-top: 1.5rem;
		border-top: 1px solid color-mix(in srgb, var(--banquise) 16%, transparent);
	}
	h2 {
		margin: 0 0 1rem;
		font-size: 1.35rem;
		font-weight: 600;
	}
	h3 {
		margin: 1.25rem 0 0.5rem;
		font-size: 0.85rem;
		font-weight: 600;
		letter-spacing: 0.06em;
		text-transform: uppercase;
		color: var(--banquise-2);
	}
	.grille {
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(9.5rem, 1fr));
		gap: 0.5rem;
	}
	button {
		min-height: 2.75rem;
		padding: 0.5rem 0.85rem;
		border: 1px solid color-mix(in srgb, var(--banquise) 22%, transparent);
		border-radius: 0.5rem;
		background: var(--nuit-2);
		color: inherit;
		font: inherit;
		font-size: 0.95rem;
		text-align: left;
		cursor: pointer;
		transition:
			border-color 0.15s,
			background 0.15s;
	}
	button:hover {
		border-color: var(--ambre);
	}
	button:active {
		background: color-mix(in srgb, var(--ambre) 18%, var(--nuit-2));
	}
	button:focus-visible,
	input:focus-visible {
		outline: 2px solid var(--ambre);
		outline-offset: 2px;
	}
	button[aria-pressed='true'] {
		border-color: var(--ambre);
		background: color-mix(in srgb, var(--ambre) 16%, var(--nuit-2));
	}
	button:disabled {
		opacity: 0.6;
		cursor: progress;
	}
	.grand {
		padding: 0.7rem 1.25rem;
		font-weight: 600;
		text-align: center;
	}
	.grand.actif {
		background: var(--ambre);
		border-color: var(--ambre);
		color: var(--encre);
	}
	.etat {
		margin-left: 0.75rem;
		font-size: 0.9rem;
		color: var(--banquise-2);
	}
	.reglages {
		display: grid;
		grid-template-columns: repeat(auto-fit, minmax(13rem, 1fr));
		gap: 0.75rem 1.5rem;
		margin: 1rem 0;
	}
	label {
		display: block;
		font-size: 0.9rem;
		color: var(--banquise-2);
	}
	output {
		float: right;
		font-variant-numeric: tabular-nums;
		color: var(--banquise);
	}
	input[type='range'] {
		display: block;
		width: 100%;
		margin-top: 0.35rem;
		accent-color: var(--ambre);
	}
	.champ input {
		display: block;
		width: 100%;
		margin-top: 0.35rem;
		padding: 0.6rem 0.75rem;
		border: 1px solid color-mix(in srgb, var(--banquise) 22%, transparent);
		border-radius: 0.5rem;
		background: var(--nuit-2);
		color: var(--banquise);
		font: inherit;
		font-size: 1rem;
	}
	.bulle {
		min-height: 3.2rem;
		margin: 1rem 0 0;
		padding: 0.75rem 1rem;
		border-left: 3px solid var(--ambre);
		background: var(--nuit-2);
		border-radius: 0 0.5rem 0.5rem 0;
	}
	.note {
		max-width: 44rem;
		margin: 0 0 1rem;
		font-size: 0.95rem;
		color: var(--banquise-2);
	}
	.alerte {
		color: var(--pingu-rouge);
	}
	.defile {
		margin-top: 1.25rem;
		overflow-x: auto;
	}
	table {
		width: 100%;
		border-collapse: collapse;
		font-size: 0.92rem;
		font-variant-numeric: tabular-nums;
	}
	th,
	td {
		padding: 0.4rem 0.75rem 0.4rem 0;
		border-bottom: 1px solid color-mix(in srgb, var(--banquise) 12%, transparent);
		text-align: left;
		white-space: nowrap;
	}
	thead th {
		font-size: 0.78rem;
		font-weight: 600;
		letter-spacing: 0.05em;
		text-transform: uppercase;
		color: var(--banquise-2);
	}
	tbody th {
		font-weight: 500;
	}
	.n {
		text-align: right;
	}
	.verdict {
		color: var(--ambre);
	}
	tr:not([data-verdict='ok'], [data-verdict='silence voulu']) .verdict {
		color: var(--pingu-rouge);
		font-weight: 700;
	}
</style>
