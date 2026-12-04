<script lang="ts">
	// Banc d'essai du panneau de Frugal et de son moteur hors ligne.
	import { onMount } from 'svelte';
	import Panneau from '../../../lib/frugal/Panneau.svelte';
	import { creerMoteur, mesurer } from '../../../lib/frugal/moteur';
	import type { Contexte } from '../../../lib/frugal/moteur';
	import { ERES } from '../../../lib/donnees/eres';
	import type { ExpressionFrugal, Oeuvre } from '../../../lib/types';

	// Les vraies fiches si le fichier existe déjà, sinon les quatre fiches d'essai ci-dessous.
	const trouve = import.meta.glob<{ OEUVRES?: Oeuvre[] }>('../../../lib/donnees/oeuvres.ts', {
		eager: true
	});
	const reelles = Object.values(trouve)[0]?.OEUVRES;

	const ESSAI: Oeuvre[] = [
		{
			id: 'essai-boson-de-higgs',
			ere: 'e2010',
			annee: 2012,
			theme: 'savoirs',
			titre: 'Le boson de Higgs',
			accroche: 'Une particule prédite en 1964, observée près de cinquante ans plus tard.',
			corps: [
				'Le [[date]], le CERN annonce que ses deux expériences, [[experiences]], observent une nouvelle particule. Sa masse est d’environ [[masse]].',
				'C’est le boson que la théorie attendait pour expliquer la masse des particules. En [[nobel]], le prix Nobel de physique revient à François Englert et Peter Higgs.'
			],
			details: {
				date: '4 juillet 2012',
				experiences: 'ATLAS et CMS',
				masse: '125 GeV',
				nobel: '2013'
			},
			archives: {
				date: 'Communiqué du CERN daté du 4 juillet 2012.',
				experiences: 'Les deux expériences citées sont ATLAS et CMS.',
				masse: 'La masse annoncée se situe autour de 125 à 126 GeV.',
				nobel: 'Prix Nobel de physique 2013 : François Englert et Peter Higgs.'
			},
			sources: [
				{
					titre: 'Les expériences du CERN observent une particule compatible avec le boson de Higgs',
					editeur: 'CERN',
					url: 'https://home.cern/fr/news/press-release/cern/cern-experiments-observe-particle-consistent-long-sought-higgs-boson'
				}
			],
			mot: 'J’ai gardé le communiqué. Il tient en une page.'
		},
		{
			id: 'essai-philae',
			ere: 'e2014',
			annee: 2014,
			theme: 'espace',
			titre: 'Philae se pose sur une comète',
			accroche: 'Pour la première fois, un engin se pose en douceur sur le noyau d’une comète.',
			corps: [
				'Le [[date]], l’atterrisseur Philae se détache de la sonde Rosetta et touche la comète [[comete]].',
				'La sonde avait quitté la Terre en [[depart]] : dix ans de voyage pour sept heures de descente. La mission est menée par [[agence]].'
			],
			details: {
				date: '12 novembre 2014',
				comete: '67P/Tchourioumov-Guérassimenko',
				depart: 'mars 2004',
				agence: 'l’Agence spatiale européenne'
			},
			archives: {
				date: 'L’atterrissage est confirmé le 12 novembre 2014.',
				comete: 'La cible est la comète 67P/Tchourioumov-Guérassimenko.',
				depart: 'Rosetta a été lancée le 2 mars 2004.',
				agence: 'Rosetta est une mission de l’Agence spatiale européenne.'
			},
			sources: [
				{
					titre: 'Touchdown! Rosetta’s Philae probe lands on comet',
					editeur: 'Agence spatiale européenne',
					url: 'https://www.esa.int/Science_Exploration/Space_Science/Rosetta/Touchdown!_Rosetta_s_Philae_probe_lands_on_comet'
				}
			]
		},
		{
			id: 'essai-accord-de-paris',
			ere: 'e2014',
			annee: 2015,
			theme: 'climat',
			titre: 'L’Accord de Paris',
			accroche: 'Presque tous les pays du monde signent le même texte sur le climat.',
			corps: [
				'Le [[date]], à la fin de la COP21, [[parties]] adoptent l’Accord de Paris.',
				'L’objectif : contenir le réchauffement nettement en dessous de [[limite]] et poursuivre l’effort vers 1,5 °C. L’accord entre en vigueur le [[vigueur]].'
			],
			details: {
				date: '12 décembre 2015',
				parties: '196 parties',
				limite: '2 °C',
				vigueur: '4 novembre 2016'
			},
			archives: {
				date: 'L’accord est adopté le 12 décembre 2015.',
				parties: 'Il est adopté par 196 parties à la COP21.',
				limite: 'Le texte vise nettement en dessous de 2 °C.',
				vigueur: 'Entrée en vigueur le 4 novembre 2016.'
			},
			sources: [
				{
					titre: 'The Paris Agreement',
					editeur: 'CCNUCC',
					url: 'https://unfccc.int/process-and-meetings/the-paris-agreement'
				}
			],
			mot: 'Ce soir-là, quelqu’un a tapé avec un petit marteau vert. Je m’en souviens.'
		},
		{
			id: 'essai-calcul-compte',
			ere: 'e2027',
			annee: 2029,
			theme: 'numerique',
			titre: 'Le calcul compté',
			accroche: 'Fiche d’essai : le jour où chaque calcul a affiché ce qu’il coûtait.',
			corps: [
				'En [[annee]], les services en ligne affichent l’énergie dépensée par chaque demande, en [[unite]].',
				'On découvre qu’une petite machine locale suffit pour la plupart des questions.'
			],
			details: { annee: '2029', unite: 'wattheures' },
			archives: {
				annee: 'Souvenir du futur daté de 2029.',
				unite: 'L’affichage se fait en wattheures.'
			},
			sources: [],
			ancrage: {
				texte:
					'en 2024, les centres de données ont consommé environ 415 TWh, soit près de 1,5 % de l’électricité mondiale.',
				sources: [
					{
						titre: 'Energy and AI',
						editeur: 'Agence internationale de l’énergie',
						url: 'https://www.iea.org/reports/energy-and-ai'
					}
				]
			}
		}
	];

	const oeuvres = reelles?.length ? reelles : ESSAI;
	const moteur = creerMoteur(oeuvres);

	let panneau = $state<ReturnType<typeof Panneau>>();
	let ouvert = $state(true);
	let horsLigne = $state(false);
	let calme = $state(false);
	let stade = $state(0);
	let ere = $state('e2010');
	let repares = $state(0);
	let oeuvre = $state('');
	let expression = $state<ExpressionFrugal>('neutre');
	let caracteres = $state(0);
	let indices = $state(0);
	let mesure = $state<{ msMoyen: number; octets: number; questions: number } | null>(null);

	const contexte = $derived<Contexte>({
		ere: ere || undefined,
		oeuvre: oeuvre || undefined,
		horsLigne,
		repares
	});

	const INDICES = [
		'Regarde les dates de cette salle : l’une d’elles ne colle pas.',
		'Compare le cartel et la source. Un chiffre a bougé.',
		'C’est dans la deuxième fiche, à la première ligne.'
	];

	function donnerIndice() {
		panneau?.dire(INDICES[indices % INDICES.length], { expression: 'doute' });
		indices += 1;
	}

	async function lancerMesure() {
		mesure = null;
		mesure = await mesurer(moteur);
	}

	onMount(() => {
		calme = matchMedia('(prefers-reduced-motion: reduce)').matches;
		lancerMesure();
	});
</script>

<svelte:head>
	<title>Labo · dialogue de Frugal</title>
	<meta name="robots" content="noindex" />
</svelte:head>

<main class="labo">
	<h1>Labo · dialogue de Frugal</h1>
	<p class="chapo">
		{reelles?.length ? `${oeuvres.length} fiches du musée.` : `${oeuvres.length} fiches d’essai (les vraies ne sont pas encore là).`}
	</p>

	<section aria-labelledby="t-reglages">
		<h2 id="t-reglages">Réglages</h2>
		<div class="reglages">
			<label class="bascule">
				<input type="checkbox" bind:checked={horsLigne} />
				<span>Hors ligne</span>
			</label>
			<label class="bascule">
				<input type="checkbox" bind:checked={calme} />
				<span>Version calme</span>
			</label>
			<label>
				<span>Salle</span>
				<select bind:value={ere}>
					<option value="">aucune</option>
					{#each ERES as e (e.id)}
						<option value={e.id}>{e.salle} · {e.nom}</option>
					{/each}
				</select>
			</label>
			<label>
				<span>Fiche regardée</span>
				<select bind:value={oeuvre}>
					<option value="">aucune</option>
					{#each oeuvres as o (o.id)}
						<option value={o.id}>{o.annee} · {o.titre}</option>
					{/each}
				</select>
			</label>
			<label>
				<span>Stade ({stade})</span>
				<input type="range" min="0" max="4" step="1" bind:value={stade} />
			</label>
			<label>
				<span>Souvenirs réparés ({repares})</span>
				<input type="range" min="0" max="8" step="1" bind:value={repares} />
			</label>
		</div>
		<div class="actions">
			<button type="button" onclick={() => (ouvert = !ouvert)} aria-expanded={ouvert}>
				{ouvert ? 'Fermer le panneau' : 'Ouvrir le panneau'}
			</button>
			<button
				type="button"
				onclick={() =>
					panneau?.dire('Ce souvenir était abîmé : la date avait glissé d’un an. C’est noté.', {
						expression: 'content',
						sources: oeuvres[0].sources
					})}
			>
				Faire parler Frugal
			</button>
		</div>
	</section>

	<section aria-labelledby="t-mesures">
		<h2 id="t-mesures">Mesures</h2>
		{#if mesure}
			<dl class="mesures">
				<div>
					<dt>Index</dt>
					<dd>{mesure.octets.toLocaleString('fr-FR')} octets</dd>
				</div>
				<div>
					<dt>Réponse moyenne</dt>
					<dd>{mesure.msMoyen.toLocaleString('fr-FR')} ms</dd>
				</div>
				<div>
					<dt>Jeu d’essai</dt>
					<dd>{mesure.questions} questions</dd>
				</div>
			</dl>
		{:else}
			<p>Mesure en cours…</p>
		{/if}
		<button type="button" onclick={lancerMesure}>Mesurer à nouveau</button>
	</section>

	<section aria-labelledby="t-signaux">
		<h2 id="t-signaux">Ce que le panneau annonce à la page</h2>
		<dl class="mesures">
			<div>
				<dt>Expression</dt>
				<dd data-essai="expression">{expression}</dd>
			</div>
			<div>
				<dt>Caractères dits</dt>
				<dd>{caracteres}</dd>
			</div>
			<div>
				<dt>Indices demandés</dt>
				<dd data-essai="indices">{indices}</dd>
			</div>
		</dl>
	</section>

	<section aria-labelledby="t-fiches">
		<h2 id="t-fiches">Fiches</h2>
		<ul class="fiches">
			{#each oeuvres as o (o.id)}
				<li id={o.id}><strong>{o.annee}</strong> {o.titre}</li>
			{/each}
		</ul>
	</section>
</main>

<Panneau
	bind:this={panneau}
	bind:ouvert
	{moteur}
	{contexte}
	{calme}
	{stade}
	surexpression={(e) => (expression = e)}
	surindice={donnerIndice}
	surcaractere={() => (caracteres += 1)}
/>

<style>
	.labo {
		max-width: 46rem;
		padding: 2rem 1.25rem 6rem;
		font-family: var(--f-guide);
	}

	h1 {
		font-size: 1.5rem;
		line-height: 1.2;
	}

	.chapo {
		margin-top: 0.25rem;
		opacity: 0.75;
	}

	h2 {
		margin: 2rem 0 0.75rem;
		font-size: 1rem;
		font-weight: 700;
	}

	.reglages {
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(13rem, 1fr));
		gap: 0.75rem 1.5rem;
	}

	label {
		display: grid;
		gap: 0.25rem;
		font-size: 0.9375rem;
	}

	.bascule {
		display: flex;
		align-items: center;
		gap: 0.6rem;
		min-height: 44px;
	}

	.bascule input {
		width: 1.25rem;
		height: 1.25rem;
		accent-color: var(--ambre);
	}

	select,
	button {
		min-height: 44px;
		padding: 0 0.9rem;
		background: var(--nuit-2);
		border: 1px solid rgb(241 238 232 / 0.3);
		border-radius: 8px;
	}

	select {
		width: 100%;
	}

	input[type='range'] {
		min-height: 44px;
		accent-color: var(--ambre);
	}

	.actions {
		display: flex;
		flex-wrap: wrap;
		gap: 0.75rem;
		margin-top: 1rem;
	}

	.mesures {
		display: flex;
		flex-wrap: wrap;
		gap: 0.75rem 2.5rem;
		margin: 0 0 1rem;
	}

	dt {
		font-size: 0.8125rem;
		opacity: 0.75;
	}

	dd {
		margin: 0;
		font-size: 1.25rem;
		font-variant-numeric: tabular-nums;
	}

	.fiches {
		padding-left: 1.1rem;
		font-size: 0.9375rem;
	}

	.fiches li {
		scroll-margin-top: 1rem;
	}
</style>
