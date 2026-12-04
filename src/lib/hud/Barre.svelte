<script lang="ts">
	// La barre : le nom du musée et les quatre gestes du visiteur.
	// Elle flotte sans bandeau, pour que chaque salle monte jusqu'en haut de l'écran.
	import { allerA, basculerJeu, basculerLoupe, basculerSon } from '../commandes';
	import { visite } from '../etat.svelte';
	import { clicSimple, surLeSeuil } from './repere';

	let seuil = $state(true);

	$effect(() => {
		// Le défilement met `avance` à jour : c'est lui qui déclenche la mesure.
		void visite.avance;
		seuil = surLeSeuil();
	});

	function haut(e: MouseEvent) {
		if (!clicSimple(e)) return;
		e.preventDefault();
		allerA('entree');
	}
</script>

<header class="barre">
	<!-- Sur le seuil, le grand titre dit déjà le nom : la barre le garde pour la suite. -->
	<a class="nom" class:efface={seuil} href="#entree" onclick={haut}>
		<span class="axe" aria-hidden="true"></span>
		Mémoire vive
		<span class="hors-ecran">, retour à l’entrée</span>
	</a>

	<div class="droite">
		<div class="commandes" role="group" aria-label="Commandes de la visite">
			<button
				class="commande"
				class:active={visite.loupe}
				aria-label="Loupe"
				aria-pressed={visite.loupe}
				aria-keyshortcuts="L"
				onclick={() => basculerLoupe()}
			>
				<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">
					<circle class="verre" cx="10.4" cy="10.4" r="6.3" />
					<path d="M15.1 15.1 20.4 20.4" />
					<path class="reflet" d="M7.5 10a3.1 3.1 0 0 1 2.6-2.5" />
				</svg>
				<span class="libelle" aria-hidden="true">Loupe</span>
				<kbd aria-hidden="true">L</kbd>
			</button>

			<button
				class="commande"
				class:active={visite.jeu}
				aria-label={visite.jeu ? 'Quitter le jeu' : 'Jouer'}
				aria-keyshortcuts="J"
				onclick={() => basculerJeu()}
			>
				<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">
					{#if visite.jeu}
						<path d="M6.5 6.5l11 11M17.5 6.5l-11 11" />
					{:else}
						<!-- Pingu, de face : les yeux fermés et souriants de la mascotte. -->
						<path
							d="M12 2.9c-2.8 0-4.7 2.1-4.7 5v8.3c0 2.6 1.9 4.4 4.7 4.4s4.7-1.8 4.7-4.4V7.9c0-2.9-1.9-5-4.7-5z"
						/>
						<path d="M7.3 10.4c-1.7 1.2-2.9 3-3.3 5.1M16.7 10.4c1.7 1.2 2.9 3 3.3 5.1" />
						<path class="yeux" d="M9.3 7.9l.95-.95.95.95M12.8 7.9l.95-.95.95.95" />
						<path class="plein" d="M10.8 10h2.4L12 11.8z" />
					{/if}
				</svg>
				<span class="libelle" aria-hidden="true">{visite.jeu ? 'Quitter le jeu' : 'Jouer'}</span>
				<kbd aria-hidden="true">J</kbd>
			</button>

			<button
				class="commande"
				aria-label={visite.son ? 'Son activé' : 'Son coupé'}
				title={visite.son ? 'Couper le son' : 'Activer le son'}
				onclick={basculerSon}
			>
				<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">
					<path d="M3.8 9.6v4.8h3.3l4.4 3.7V5.9L7.1 9.6z" />
					{#if visite.son}
						<path d="M15 9.3a3.9 3.9 0 0 1 0 5.4M17.7 6.7a7.6 7.6 0 0 1 0 10.6" />
					{:else}
						<path d="M15.6 9.6l4.8 4.8M20.4 9.6l-4.8 4.8" />
					{/if}
				</svg>
				<span class="libelle" aria-hidden="true">{visite.son ? 'Son activé' : 'Son coupé'}</span>
			</button>

			<button
				class="commande"
				aria-label="Menu"
				aria-haspopup="dialog"
				aria-expanded={visite.menu}
				onclick={() => (visite.menu = true)}
			>
				<!-- Deux traits pleins et un pointillé : comme le rail, où le futur est en pointillé. -->
				<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">
					<path d="M4 7h16M4 12h16" />
					<path d="M4 17h16" stroke-dasharray="0 4" />
				</svg>
				<span class="libelle" aria-hidden="true">Menu</span>
			</button>
		</div>

		<!-- La loupe est un mode : tant qu'elle est sortie, la barre le dit en toutes lettres. -->
		<p class="mode" class:sortie={visite.loupe} role="status">
			{#if visite.loupe}
				<strong>Loupe sortie.</strong> Choisissez le détail qui cloche.
				<span class="echap"><kbd>Échap</kbd> pour la ranger.</span>
			{/if}
		</p>
	</div>
</header>

<style>
	.barre {
		--bord: color-mix(in srgb, var(--banquise) 17%, var(--nuit));

		position: fixed;
		z-index: 40;
		top: 0.5rem;
		left: 0.55rem;
		right: 0.55rem;
		display: flex;
		align-items: flex-start;
		justify-content: space-between;
		gap: 0.5rem;
		font-family: var(--f-guide);
		color: var(--banquise);
		/* Le vide entre le nom et les commandes laisse passer les clics vers la page. */
		pointer-events: none;
	}

	.nom,
	.commandes,
	.mode {
		pointer-events: auto;
		background: var(--nuit);
		border: 1px solid var(--bord);
	}

	.nom {
		display: flex;
		align-items: center;
		gap: 0.55rem;
		min-height: calc(2.75rem + 8px);
		padding: 0 0.95rem 0 0.75rem;
		border-radius: 14px;
		font-weight: 700;
		font-size: 1rem;
		letter-spacing: 0.005em;
		white-space: nowrap;
		text-decoration: none;
		transition:
			opacity 160ms linear,
			transform 480ms var(--ressort),
			visibility 0s;
	}
	.nom:hover {
		text-decoration: underline;
		text-underline-offset: 0.22em;
	}
	.nom.efface {
		visibility: hidden;
		opacity: 0;
		transform: translateY(-0.6rem);
		transition:
			opacity 160ms linear,
			transform 160ms linear,
			visibility 0s 160ms;
	}
	/* L'axe du temps en miniature : bleu 2006 en haut, rouge 2046 en bas. */
	.axe {
		flex: none;
		width: 3px;
		height: 1.25rem;
		border-radius: 2px;
		background: linear-gradient(
			to bottom,
			color-mix(in oklab, var(--pingu-bleu), #fff 34%),
			color-mix(in oklab, var(--pingu-violet), #fff 26%) 55%,
			var(--pingu-rouge)
		);
	}

	.droite {
		display: flex;
		flex-direction: column;
		align-items: flex-end;
		gap: 0.4rem;
		margin-left: auto;
	}

	.commandes {
		display: flex;
		gap: 2px;
		padding: 3px;
		border-radius: 14px;
	}

	.commande {
		display: flex;
		align-items: center;
		justify-content: center;
		gap: 0.45rem;
		min-width: 2.75rem;
		height: 2.75rem;
		padding: 0 0.7rem;
		background: none;
		border: 0;
		border-radius: 10px;
		font-size: 0.95rem;
		line-height: 1;
		white-space: nowrap;
		transition:
			background-color 120ms linear,
			color 120ms linear;
	}
	.commande:hover {
		background: color-mix(in srgb, var(--banquise) 13%, var(--nuit));
	}
	.commande:active svg {
		transform: scale(0.88);
	}
	.commande:focus-visible {
		outline-offset: 2px;
		border-radius: 10px;
	}
	/* Banquise pleine, encre nuit : sur toute la couche de Pingu, l'inversion veut dire « en ce moment ». */
	.commande.active,
	.commande.active:hover {
		background: var(--banquise);
		color: var(--nuit);
		font-weight: 700;
	}

	svg {
		flex: none;
		fill: none;
		stroke: currentColor;
		stroke-width: 1.8;
		stroke-linecap: round;
		stroke-linejoin: round;
		transition: transform 380ms var(--ressort);
	}
	.plein {
		fill: currentColor;
		stroke: none;
	}
	.yeux {
		stroke-width: 1.5;
	}
	.reflet {
		stroke-width: 1.4;
	}
	.active .verre {
		fill: color-mix(in srgb, var(--nuit) 16%, transparent);
	}

	kbd {
		font: inherit;
		font-size: 0.72rem;
		font-weight: 700;
		line-height: 1;
		padding: 0.2rem 0.34rem 0.18rem;
		border: 1px solid currentColor;
		border-bottom-width: 2px;
		border-radius: 4px;
		opacity: 0.75;
	}
	.commande kbd {
		display: none;
	}

	.mode {
		max-width: min(24rem, 100vw - 1.1rem);
		padding: 0.42rem 0.8rem 0.46rem;
		border-color: var(--banquise);
		border-radius: 10px 3px 10px 10px;
		background: var(--banquise);
		color: var(--nuit);
		font-size: 0.9rem;
		line-height: 1.35;
		opacity: 0;
		transform: translateY(-0.5rem);
		pointer-events: none;
		transition:
			opacity 120ms linear,
			transform 460ms var(--ressort);
	}
	.mode.sortie {
		opacity: 1;
		transform: none;
		pointer-events: auto;
	}
	.mode kbd {
		opacity: 1;
	}

	:global(html.calme) .nom,
	:global(html.calme) .nom.efface,
	:global(html.calme) .mode,
	:global(html.calme) svg {
		transition: none;
	}

	/* Sous 1000 px : icônes seules, et la note de la loupe passe sous le rail horizontal. */
	@media (max-width: 999.98px) {
		.libelle {
			display: none;
		}
		.commande {
			padding: 0;
		}
		.nom {
			padding: 0 0.8rem 0 0.65rem;
			font-size: 0.95rem;
		}
		.mode {
			margin-top: 2.35rem;
			font-size: 0.85rem;
		}
	}

	@media (min-width: 1000px) and (hover: hover) {
		.commande kbd {
			display: block;
		}
	}
	@media (hover: none) {
		.echap {
			display: none;
		}
	}

	@media print {
		.barre {
			display: none;
		}
	}
</style>
