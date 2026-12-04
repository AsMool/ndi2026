<script lang="ts">
	// Le menu est le plan du musée : le couloir dessiné le long de l'axe du temps,
	// puis un accès direct à chaque défi, les réglages et les gestes de la visite.
	import { tick } from 'svelte';
	import {
		allerA,
		basculerCalme,
		basculerJeu,
		basculerLoupe,
		basculerSon,
		ouvrirFrugal,
		recommencer,
		revoirIntro
	} from '../commandes';
	import { ANOMALIE_PAR_ERE, TOTAL_SOUVENIRS } from '../donnees/anomalies';
	import { ERES } from '../donnees/eres';
	import { visite } from '../etat.svelte';
	import type { EreId } from '../types';
	import { clicSimple, surLeSeuil } from './repere';
	import Souvenir from './Souvenir.svelte';

	// Chaque salle est nommée dans la police de son époque : le plan résume quarante ans de lettres.
	const LETTRES: Record<EreId, string> = {
		e2006: 'font-family: Tahoma, Verdana, sans-serif; font-weight: 700; font-size: 1.12rem',
		e2010: "font-family: 'Lobster', cursive; font-size: 1.38rem",
		e2014: "font-family: 'Lato', sans-serif; font-weight: 300; font-size: 1.36rem",
		e2018: "font-family: 'Poppins', sans-serif; font-weight: 600; font-size: 1.16rem",
		e2022: "font-family: 'Instrument Serif', Georgia, serif; font-size: 1.5rem",
		e2027: "font-family: 'Literata Variable', Georgia, serif; font-size: 1.2rem",
		e2034: 'font-family: var(--f-guide); font-weight: 500; font-size: 1.22rem',
		e2042: 'font-family: var(--f-aube); font-weight: 300; font-size: 1.04rem'
	};
	const DERNIERE = ERES.length - 1;

	let dialogue = $state<HTMLDialogElement>();
	let boutonRecommencer = $state<HTMLButtonElement>();
	let boutonAnnuler = $state<HTMLButtonElement>();
	let confirme = $state(false);
	let seuil = $state(true);

	const repares = $derived(ERES.filter((e) => visite.estRepare(ANOMALIE_PAR_ERE[e.id].id)).length);

	$effect(() => {
		const d = dialogue;
		if (!d) return;
		if (visite.menu && !d.open) {
			confirme = false;
			seuil = surLeSeuil();
			d.showModal();
		} else if (!visite.menu && d.open) d.close();
	});

	function fermer() {
		dialogue?.close();
		visite.menu = false;
	}

	/** Ferme d'abord : tant que le plan est ouvert, la page est inerte et ne peut pas recevoir le focus. */
	function puis(geste: () => void) {
		fermer();
		geste();
	}

	function versSalle(e: MouseEvent, cible: string) {
		if (!clicSimple(e)) return;
		e.preventDefault();
		puis(() => allerA(cible));
	}

	function versFilm(e: MouseEvent) {
		if (!clicSimple(e)) return;
		e.preventDefault();
		puis(() => allerA(document.getElementById('generique') ? 'generique' : 'salle-8'));
	}

	async function demanderConfirmation() {
		confirme = true;
		await tick();
		boutonAnnuler?.focus();
	}

	async function annuler() {
		confirme = false;
		await tick();
		boutonRecommencer?.focus();
	}
</script>

<!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_noninteractive_element_interactions -->
<dialog
	bind:this={dialogue}
	aria-labelledby="plan-titre"
	onclose={() => {
		visite.menu = false;
		confirme = false;
	}}
	onclick={(e) => e.target === dialogue && fermer()}
>
	<div class="feuille">
		<header class="tete">
			<div>
				<h2 id="plan-titre">Plan du musée</h2>
				<p class="bilan">
					Un couloir, huit salles, de 2006 à 2046.
					<span class="compte">
						<Souvenir repare={repares > 0} taille={13} />
						{repares}
						{repares > 1 ? 'souvenirs réparés' : 'souvenir réparé'} sur {TOTAL_SOUVENIRS}
					</span>
				</p>
			</div>
			<button class="fermer" onclick={fermer}>
				<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M6.5 6.5l11 11M17.5 6.5l-11 11" /></svg>
				Fermer
			</button>
		</header>

		<section class="salles" aria-labelledby="plan-salles">
			<h3 id="plan-salles">Les salles</h3>
			<ol>
				{#each ERES as ere, i (ere.id)}
					{@const repare = visite.estRepare(ANOMALIE_PAR_ERE[ere.id].id)}
					{@const ici = !seuil && visite.ere === ere.id}
					{#if i > 0 && !ere.reel && ERES[i - 1].reel}
						<!-- La même phrase ouvre le cartel de la salle : ici, elle marque seulement la frontière sur le plan. -->
						<li class="frontiere" style:--t={(i - 0.5) / DERNIERE} aria-hidden="true">
							<span>À partir d’ici, je raconte ce que j’ai vu.</span>
						</li>
					{/if}
					<li class:futur={!ere.reel} class:premier={i === 0} class:dernier={i === DERNIERE} style:--t={i / DERNIERE}>
						<a
							href="#salle-{ere.salle}"
							class:ici
							aria-current={ici ? 'location' : undefined}
							onclick={(e) => versSalle(e, `salle-${ere.salle}`)}
						>
							<span class="point"><Souvenir {repare} taille={16} /></span>
							<span class="ligne-1">
								<span class="hors-ecran">Salle {ere.salle}, {ere.de} à {ere.a} :</span>
								<span class="annees" aria-hidden="true">{ere.de} → {ere.a}</span>
								{#if ici}<span class="ici-note">vous êtes ici</span>{/if}
							</span>
							<span class="nom" style={LETTRES[ere.id]}>{ere.nom}</span>
							<span class="ligne-3">
								<span class="hors-ecran">, </span>
								<span class="nature">{ere.reel ? 'faits réels' : 'souvenirs du futur'}</span>
								<span class="hors-ecran">, </span>
								<span class="etat" class:repare>{repare ? 'souvenir réparé' : 'souvenir abîmé'}</span>
							</span>
						</a>
					</li>
				{/each}
			</ol>
		</section>

		<div class="suite">
			<section class="defis" aria-labelledby="plan-defis">
				<h3 id="plan-defis">Les défis</h3>
				<ul>
					<li>
						<div class="defi-texte">
							<h4>Le pingouin prend la page</h4>
							<p>
								Défi de KPS, à l’ESIEA. Pilotez Pingu : les titres et les cartels deviennent ses plateformes.
							</p>
						</div>
						<div class="defi-gestes">
							<button class="geste" onclick={() => puis(() => basculerJeu(true))}>Jouer avec Pingu</button>
							<a class="renvoi" href="/pingu">L’atelier de Pingu</a>
						</div>
					</li>
					<li>
						<div class="defi-texte">
							<h4>Frugal AI</h4>
							<p>Frugal pèse quelques kilo-octets et répond sans réseau. Posez-lui une question.</p>
						</div>
						<div class="defi-gestes">
							<button class="geste" onclick={() => puis(ouvrirFrugal)}>Parler à Frugal</button>
						</div>
					</li>
					<li>
						<div class="defi-texte">
							<h4>Bug dans la matrice</h4>
							<p>
								Un détail cloche dans chaque salle. Sortez la loupe, cliquez dessus : Frugal vérifie et répare.
							</p>
						</div>
						<div class="defi-gestes">
							<button class="geste" onclick={() => puis(() => basculerLoupe(true))}>Sortir la loupe</button>
						</div>
					</li>
					<li>
						<div class="defi-texte">
							<h4>Prends tes ailes</h4>
							<p>Le défi de la sobriété : toute la visite tient dans moins de 300 Mo de mémoire.</p>
						</div>
						<div class="defi-gestes">
							<a class="geste" href="/a-propos#sobriete">Voir comment</a>
						</div>
					</li>
					<li>
						<div class="defi-texte">
							<h4>TELEVORA</h4>
							<p>Un film de 30 secondes, projeté au bout du couloir.</p>
						</div>
						<div class="defi-gestes">
							<a class="geste" href="#generique" onclick={versFilm}>Voir le film</a>
						</div>
					</li>
				</ul>
			</section>

			<section class="reglages" aria-labelledby="plan-reglages">
				<h3 id="plan-reglages">Réglages</h3>
				<ul>
					<li>
						<button class="bascule" role="switch" aria-checked={visite.son} onclick={basculerSon}>
							<span class="bascule-nom">Son</span>
							<span class="bascule-etat" aria-hidden="true">{visite.son ? 'activé' : 'coupé'}</span>
							<span class="glissiere" aria-hidden="true"></span>
						</button>
					</li>
					<li>
						<button class="bascule" role="switch" aria-checked={visite.calme} onclick={basculerCalme}>
							<span class="bascule-nom">Version calme</span>
							<span class="bascule-etat" aria-hidden="true">{visite.calme ? 'sans animation' : 'animations'}</span>
							<span class="glissiere" aria-hidden="true"></span>
						</button>
					</li>
					<li>
						<button class="bascule" role="switch" aria-checked={visite.loupe} onclick={() => basculerLoupe()}>
							<span class="bascule-nom">Loupe</span>
							<span class="bascule-etat" aria-hidden="true">{visite.loupe ? 'sortie' : 'rangée'}</span>
							<span class="glissiere" aria-hidden="true"></span>
						</button>
					</li>
				</ul>
			</section>

			<section class="visite" aria-labelledby="plan-visite">
				<h3 id="plan-visite">La visite</h3>
				<div class="actions">
					<button class="renvoi" onclick={() => puis(revoirIntro)}>Revoir l’ouverture</button>
					<a class="renvoi" href="/histoire">L’histoire</a>
					<a class="renvoi" href="/a-propos">À propos et crédits</a>
					{#if confirme}
						<div class="confirmation" role="group" aria-labelledby="plan-question">
							<p id="plan-question">
								{#if repares > 0}
									La visite repart du terminal et {repares > 1
										? `vos ${repares} souvenirs réparés seront de nouveau abîmés`
										: 'votre souvenir réparé sera de nouveau abîmé'}.
								{:else}
									La visite repart du terminal, comme la première fois.
								{/if}
							</p>
							<button class="geste" bind:this={boutonAnnuler} onclick={annuler}>Annuler</button>
							<button class="geste danger" onclick={() => puis(recommencer)}>Oui, recommencer</button>
						</div>
					{:else}
						<button class="renvoi" bind:this={boutonRecommencer} onclick={demanderConfirmation}>
							Recommencer la visite
						</button>
					{/if}
				</div>
			</section>
		</div>
	</div>
</dialog>

<style>
	dialog {
		--axe-bleu: color-mix(in oklab, var(--pingu-bleu), #fff 34%);
		--axe-rouge: color-mix(in oklab, var(--pingu-rouge), #fff 8%);
		--bord: color-mix(in srgb, var(--banquise) 17%, var(--nuit));
		--discret: color-mix(in srgb, var(--banquise) 72%, var(--nuit));
		--souvenir-fond: var(--nuit);

		/* Le plan sort du bord droit, là où se trouve le bouton Menu. */
		position: fixed;
		inset: 0 0 0 auto;
		width: min(64rem, 100vw);
		max-width: none;
		height: 100dvh;
		max-height: none;
		margin: 0;
		padding: 0;
		border: 0;
		border-left: 1px solid var(--bord);
		background: var(--nuit);
		/* La feuille déborde à droite : le ressort peut dépasser sans montrer la page derrière. */
		box-shadow: 5rem 0 0 var(--nuit);
		color: var(--banquise);
		font-family: var(--f-guide);
		overflow-y: auto;
		overscroll-behavior: contain;
	}
	dialog[open] {
		transition:
			transform 560ms var(--ressort),
			opacity 140ms linear;
	}
	@starting-style {
		dialog[open] {
			transform: translateX(4rem);
			opacity: 0;
		}
	}
	dialog::backdrop {
		background: color-mix(in srgb, var(--nuit) 72%, transparent);
	}
	:global(html.calme) dialog[open] {
		transition: none;
	}

	.feuille {
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		gap: 2rem;
		min-height: 100%;
		padding: 1.1rem 1.1rem 2.5rem;
		align-content: start;
	}

	.tete {
		display: flex;
		align-items: flex-start;
		justify-content: space-between;
		gap: 1rem;
	}
	h2 {
		font-size: clamp(1.9rem, 1.2rem + 2.6vw, 3rem);
		line-height: 1.05;
		font-weight: 700;
		letter-spacing: -0.015em;
	}
	.bilan {
		margin-top: 0.5rem;
		color: var(--discret);
		font-size: 0.98rem;
	}
	.compte {
		display: inline-flex;
		align-items: center;
		gap: 0.4rem;
		margin-left: 0.35rem;
		color: var(--banquise);
		white-space: nowrap;
	}
	.fermer {
		flex: none;
		display: flex;
		align-items: center;
		gap: 0.4rem;
		height: 2.75rem;
		padding: 0 0.85rem 0 0.65rem;
		background: var(--banquise);
		color: var(--nuit);
		border: 0;
		border-radius: 10px;
		font-weight: 700;
		font-size: 0.95rem;
	}
	.fermer svg {
		fill: none;
		stroke: currentColor;
		stroke-width: 2;
		stroke-linecap: round;
	}

	h3 {
		margin-bottom: 0.7rem;
		font-size: 0.95rem;
		font-weight: 700;
		color: var(--discret);
	}

	ol,
	ul {
		margin: 0;
		padding: 0;
		list-style: none;
	}

	/* Les salles : le couloir, tracé de haut en bas dans le dégradé de Pingu. */
	.salles li {
		--c: color-mix(in oklab, var(--axe-rouge) calc(var(--t) * 100%), var(--axe-bleu));
		position: relative;
	}
	.salles li::before {
		content: '';
		position: absolute;
		left: calc(0.75rem + 8px - 1.5px);
		top: 0;
		bottom: 0;
		width: 3px;
		background: var(--c);
	}
	.salles li.premier::before {
		top: 50%;
	}
	.salles li.dernier::before {
		bottom: 50%;
	}
	/* À partir de 2027, le trait est en pointillé : c'est là que finit le réel. */
	.salles li.futur::before,
	.salles li.frontiere::before {
		-webkit-mask-image: repeating-linear-gradient(to bottom, #000 0 5px, transparent 5px 10px);
		mask-image: repeating-linear-gradient(to bottom, #000 0 5px, transparent 5px 10px);
	}
	.frontiere {
		padding: 0.5rem 0 0.35rem 3rem;
		font-family: var(--f-main);
		font-size: 1.08rem;
		line-height: 1.25;
		color: var(--banquise);
	}
	.frontiere span {
		display: inline-block;
		transform: rotate(-1.5deg);
	}

	.salles a {
		position: relative;
		display: grid;
		grid-template-columns: 16px minmax(0, 1fr);
		column-gap: 1.25rem;
		align-items: center;
		min-height: 4.6rem;
		padding: 0.45rem 0.75rem;
		border-radius: 10px;
		color: inherit;
		text-decoration: none;
	}
	.salles a:hover {
		background: color-mix(in srgb, var(--banquise) 9%, var(--nuit));
	}
	.salles a:hover .nom {
		text-decoration: underline;
		text-decoration-thickness: 1px;
		text-underline-offset: 0.2em;
	}
	.salles a:focus-visible {
		outline-offset: -3px;
		border-radius: 10px;
	}
	.point {
		grid-row: 1 / span 3;
		display: block;
		width: 16px;
		height: 16px;
	}
	.salles a:hover .point {
		--souvenir-fond: color-mix(in srgb, var(--banquise) 9%, var(--nuit));
	}
	.ligne-1,
	.ligne-3 {
		grid-column: 2;
		display: flex;
		align-items: baseline;
		flex-wrap: wrap;
		gap: 0 0.4rem;
		font-size: 0.86rem;
		line-height: 1.3;
	}
	.annees {
		font-variant-numeric: tabular-nums;
		color: var(--c);
		font-weight: 700;
	}
	.nom {
		grid-column: 2;
		line-height: 1.2;
		color: var(--banquise);
	}
	.nature {
		color: var(--discret);
	}
	.etat {
		color: var(--discret);
	}
	.etat::before {
		content: '· ';
	}
	/* L'ambre de Frugal : c'est elle qui a réparé. */
	.etat.repare {
		color: var(--ambre);
	}
	.salles a.ici .annees {
		padding: 0.05rem 0.4rem;
		margin-left: -0.4rem;
		border-radius: 5px;
		background: var(--banquise);
		color: var(--nuit);
	}
	.ici-note {
		margin-left: 0.3rem;
		font-family: var(--f-main);
		font-size: 1.02rem;
		line-height: 1;
		color: var(--banquise);
	}

	.suite {
		display: grid;
		gap: 2rem;
		align-content: start;
	}

	/* Les défis : un répertoire à filets, pas des cartes. */
	.defis li {
		display: grid;
		gap: 0.6rem;
		padding: 0.9rem 0;
		border-top: 1px solid var(--bord);
	}
	.defis li:last-child {
		border-bottom: 1px solid var(--bord);
	}
	h4 {
		margin: 0;
		font-size: 1.08rem;
		line-height: 1.25;
		font-weight: 700;
	}
	.defi-texte p {
		margin-top: 0.15rem;
		max-width: 34rem;
		font-size: 0.93rem;
		line-height: 1.45;
		color: var(--discret);
	}
	.defi-gestes {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0.3rem 1rem;
	}

	.geste {
		display: inline-flex;
		align-items: center;
		justify-content: center;
		min-height: 2.75rem;
		padding: 0 1rem;
		background: none;
		border: 1.5px solid var(--banquise);
		border-radius: 10px;
		color: var(--banquise);
		font-size: 0.95rem;
		font-weight: 700;
		white-space: nowrap;
		text-decoration: none;
		transition:
			background-color 120ms linear,
			color 120ms linear;
	}
	.geste:hover {
		background: var(--banquise);
		color: var(--nuit);
	}
	.geste.danger {
		border-color: var(--banquise);
		background: var(--banquise);
		color: var(--nuit);
	}
	.renvoi {
		display: inline-flex;
		align-items: center;
		min-height: 2.75rem;
		padding: 0;
		background: none;
		border: 0;
		color: var(--banquise);
		font-size: 0.95rem;
		text-align: left;
		text-decoration: underline;
		text-decoration-thickness: 1px;
		text-underline-offset: 0.24em;
	}
	.renvoi:hover {
		text-decoration-thickness: 2px;
	}

	.reglages ul {
		display: grid;
		gap: 0;
	}
	.bascule {
		display: grid;
		grid-template-columns: auto 1fr auto;
		align-items: center;
		gap: 0.75rem;
		width: 100%;
		min-height: 2.75rem;
		padding: 0.2rem 0;
		background: none;
		border: 0;
		border-top: 1px solid var(--bord);
		text-align: left;
		font-size: 1rem;
	}
	.reglages li:last-child .bascule {
		border-bottom: 1px solid var(--bord);
	}
	.bascule-nom {
		font-weight: 700;
	}
	.bascule-etat {
		font-size: 0.9rem;
		color: var(--discret);
	}
	.glissiere {
		position: relative;
		width: 2.7rem;
		height: 1.5rem;
		border: 1.5px solid var(--banquise);
		border-radius: 999px;
		transition: background-color 120ms linear;
	}
	.glissiere::after {
		content: '';
		position: absolute;
		top: 50%;
		left: 0.2rem;
		width: 0.95rem;
		height: 0.95rem;
		margin-top: -0.475rem;
		border-radius: 50%;
		background: var(--banquise);
		transition: transform 380ms var(--ressort);
	}
	.bascule[aria-checked='true'] .glissiere {
		background: var(--banquise);
	}
	.bascule[aria-checked='true'] .glissiere::after {
		background: var(--nuit);
		transform: translateX(1.15rem);
	}
	:global(html.calme) .glissiere::after,
	:global(html.calme) .geste {
		transition: none;
	}

	.actions {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0 1.6rem;
	}
	.confirmation {
		flex-basis: 100%;
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0.6rem;
		margin-top: 0.4rem;
		padding: 0.85rem 0.9rem 0.9rem;
		border: 1.5px dashed var(--banquise);
		border-radius: 10px 10px 10px 3px;
	}
	.confirmation p {
		flex-basis: 100%;
		font-size: 0.95rem;
		line-height: 1.45;
	}

	@media (min-width: 860px) {
		.feuille {
			grid-template-columns: minmax(0, 0.78fr) minmax(0, 1.1fr);
			column-gap: 3rem;
			row-gap: 1.5rem;
			padding: 1.5rem 2.2rem 2rem 2rem;
		}
		.tete {
			grid-column: 1 / -1;
		}
		.suite {
			gap: 1.4rem;
		}
		.defis li {
			grid-template-columns: minmax(0, 1fr) auto;
			align-items: center;
			column-gap: 1.2rem;
			padding: 0.7rem 0;
		}
		.defi-gestes {
			flex-direction: column;
			align-items: flex-end;
			gap: 0;
		}
		/* Trois interrupteurs côte à côte : le nom au-dessus, l'état en dessous. */
		.reglages ul {
			grid-template-columns: auto auto auto;
			justify-content: space-between;
			column-gap: 1.5rem;
		}
		.bascule {
			white-space: nowrap;
		}
		.bascule {
			grid-template-columns: minmax(0, 1fr) auto;
			gap: 0 0.9rem;
			padding: 0.45rem 0;
			border-bottom: 1px solid var(--bord);
		}
		.bascule-nom {
			grid-column: 1;
		}
		.bascule-etat {
			grid-column: 1;
			grid-row: 2;
		}
		.glissiere {
			grid-column: 2;
			grid-row: 1 / span 2;
		}
	}

	/* Écran bas : les salles se resserrent pour que tout le plan tienne sans défiler. */
	@media (min-width: 860px) and (max-height: 880px) {
		.salles a {
			min-height: 4.1rem;
			padding-block: 0.25rem;
		}
		.defis li {
			padding: 0.5rem 0;
		}
	}
</style>
