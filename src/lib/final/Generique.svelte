<script lang="ts">
	// Le générique : l'écran du film, puis un accès en un geste à chaque défi relevé.
	import { basculerJeu, basculerLoupe, ouvrirFrugal } from '../commandes';
	import { DEFIS, FILM, type GesteDefi } from '../donnees/generique';
	import Pingu from '../pingu/Pingu.svelte';

	const GESTES: Record<GesteDefi, () => void> = {
		jeu: () => basculerJeu(true),
		frugal: ouvrirFrugal,
		loupe: () => basculerLoupe(true)
	};

	// Les graduations d'une amorce de pellicule : douze traits autour du cercle.
	const GRADUATIONS = Array.from({ length: 12 }, (_, i) => i * 30);
</script>

<section class="generique" id="generique" aria-labelledby="titre-generique">
	<h3 class="titre" id="titre-generique" data-sol>Le générique</h3>
	<p class="chapeau">
		Un film de {FILM.duree} secondes en 3D, réalisé par l’équipe pour le défi TELEVORA.
	</p>

	<figure class="film">
		{#if FILM.disponible}
			<!-- svelte-ignore a11y_media_has_caption -->
			<video controls preload="none" playsinline poster={FILM.affiche || undefined} aria-label={FILM.titre}>
				<source src={FILM.src} type="video/mp4" />
				<track kind="captions" src={FILM.soustitres} srclang="fr" label="Français" default />
				<a href={FILM.src}>Télécharger le film</a>
			</video>
			<figcaption class="legende">{FILM.titre}, {FILM.duree} secondes. Sous-titres en français.</figcaption>
		{:else}
			<div class="ecran" data-sol>
				<svg class="amorce" viewBox="-60 -60 120 120" aria-hidden="true">
					<circle r="52" />
					<circle r="38" />
					<path d="M-58 0H58M0 -58V58" />
					{#each GRADUATIONS as angle (angle)}
						<path d="M0 -52V-46" transform="rotate({angle})" />
					{/each}
					<!-- L'aiguille d'une amorce, arrêtée : rien ne tourne tant que le film n'est pas là. -->
					<path class="aiguille" d="M0 0L0 -52" transform="rotate(48)" />
				</svg>
				<p class="annonce">Le film de la nuit arrive ici.</p>
				<span class="coin c1" aria-hidden="true"></span>
				<span class="coin c2" aria-hidden="true"></span>
				<span class="coin c3" aria-hidden="true"></span>
				<span class="coin c4" aria-hidden="true"></span>
			</div>
			<figcaption class="attente">
				<span class="gardien" aria-hidden="true"><Pingu humeur="curieux" taille={62} calme /></span>
				<span class="mot">Il n’est pas encore fini. Je garde votre place.</span>
				<span class="fiche">{FILM.duree} secondes, en 3D, sous-titré. L’équipe le termine cette nuit.</span>
			</figcaption>
		{/if}
	</figure>

	<h4 class="sous-titre" id="titre-defis">Les défis relevés</h4>
	<ul class="defis" aria-labelledby="titre-defis">
		{#each DEFIS as d (d.id)}
			<li>
				<div class="defi-texte">
					<p class="defi-nom">{d.nom}</p>
					<p>{d.texte}</p>
				</div>
				<div class="defi-gestes">
					{#if d.geste}
						{@const action = d.geste.action}
						<button class="geste" onclick={() => GESTES[action]()}>{d.geste.libelle}</button>
					{/if}
					{#if d.lien}
						<a class={d.geste ? 'renvoi' : 'geste'} href={d.lien.href}>{d.lien.libelle}</a>
					{/if}
				</div>
			</li>
		{/each}
	</ul>

	<p class="credits">
		<a href="/a-propos">À propos : l’équipe, la licence, les crédits et l’usage de l’IA</a>
	</p>
	<p class="signe">Mémoire vive. Nuit de l’Info, du 3 au 4 décembre 2026.</p>
</section>

<style>
	.generique {
		margin-top: clamp(6rem, 18vh, 11rem);
		padding-top: clamp(3rem, 8vh, 5rem);
		border-top: 1px solid rgba(241, 238, 232, 0.16);
		scroll-margin-top: 4rem;
		/* Après la révélation, le texte défile devant la lueur du mur : cette ombre le garde lisible. */
		text-shadow:
			0 1px 2px rgba(7, 8, 13, 0.9),
			0 0 0.9rem rgba(7, 8, 13, 0.75);
	}
	.titre {
		margin: 0;
		font-family: var(--f-aube);
		font-weight: 200;
		font-size: clamp(2rem, 6vw, 3.6rem);
		line-height: 1;
		letter-spacing: -0.04em;
	}
	.chapeau {
		margin-top: 0.9rem;
		max-width: 38rem;
		opacity: 0.82;
	}

	.film {
		margin-top: 2rem;
	}
	video {
		display: block;
		width: 100%;
		aspect-ratio: 16 / 9;
		background: #000;
	}
	.legende {
		margin-top: 0.6rem;
		font-size: 0.92rem;
		opacity: 0.8;
	}

	/* Un écran éteint, pas un trou : un fond plein, des repères de cadrage, une amorce arrêtée. */
	.ecran {
		position: relative;
		aspect-ratio: 16 / 9;
		display: grid;
		align-content: center;
		justify-items: center;
		gap: clamp(0.6rem, 2.4vw, 1.6rem);
		padding: 1.25rem;
		background: #0b0d14;
		border: 1px solid rgba(241, 238, 232, 0.2);
		text-align: center;
	}
	.amorce {
		width: clamp(3.6rem, 17%, 9.5rem);
		overflow: visible;
		fill: none;
		stroke: var(--banquise);
		stroke-width: 0.8;
		stroke-opacity: 0.42;
	}
	.amorce .aiguille {
		stroke: var(--ambre);
		stroke-width: 1.6;
		stroke-opacity: 1;
		stroke-linecap: round;
	}
	.annonce {
		font-family: var(--f-aube);
		font-weight: 300;
		font-size: clamp(1.02rem, 3.1vw, 2rem);
		line-height: 1.2;
		letter-spacing: -0.02em;
		text-wrap: balance;
	}
	.coin {
		position: absolute;
		width: clamp(0.7rem, 2.4vw, 1.4rem);
		aspect-ratio: 1;
		border: 0 solid rgba(241, 238, 232, 0.5);
	}
	.c1 {
		top: 0.7rem;
		left: 0.7rem;
		border-top-width: 1px;
		border-left-width: 1px;
	}
	.c2 {
		top: 0.7rem;
		right: 0.7rem;
		border-top-width: 1px;
		border-right-width: 1px;
	}
	.c3 {
		bottom: 0.7rem;
		left: 0.7rem;
		border-bottom-width: 1px;
		border-left-width: 1px;
	}
	.c4 {
		bottom: 0.7rem;
		right: 0.7rem;
		border-bottom-width: 1px;
		border-right-width: 1px;
	}

	.attente {
		display: grid;
		grid-template-columns: auto minmax(0, 1fr);
		column-gap: 0.8rem;
		align-items: end;
		margin-top: 0.5rem;
	}
	.gardien {
		grid-row: span 2;
	}
	.mot {
		font-family: var(--f-main);
		font-size: 1.28rem;
		line-height: 1.3;
		color: #f6dcb4;
	}
	.fiche {
		align-self: start;
		font-size: 0.92rem;
		opacity: 0.8;
	}

	.sous-titre {
		margin: clamp(3rem, 9vh, 5rem) 0 0.4rem;
		font-family: var(--f-aube);
		font-weight: 300;
		font-size: clamp(1.25rem, 2.8vw, 1.7rem);
		letter-spacing: -0.02em;
	}

	/* Un répertoire à filets, comme dans le menu : on y retrouve les défis au même endroit. */
	.defis {
		list-style: none;
		margin: 0;
		padding: 0;
	}
	.defis li {
		display: grid;
		grid-template-columns: minmax(0, 1fr) auto;
		gap: 0.6rem 2rem;
		align-items: center;
		padding: 1.1rem 0;
		border-bottom: 1px solid rgba(241, 238, 232, 0.16);
	}
	.defi-nom {
		font-weight: 700;
	}
	.defi-texte p + p {
		margin-top: 0.15rem;
		font-size: 0.98rem;
		opacity: 0.82;
		max-width: 34rem;
	}
	.defi-gestes {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		justify-content: flex-end;
		gap: 0.4rem 1.2rem;
	}
	.geste {
		display: inline-flex;
		align-items: center;
		min-height: 2.75rem;
		padding: 0.45rem 1.05rem;
		border: 1px solid var(--ambre);
		border-radius: 2px;
		background: #07080d;
		color: var(--ambre);
		font-weight: 600;
		text-decoration: none;
		white-space: nowrap;
		text-shadow: none;
		transition:
			background-color 160ms,
			color 160ms;
	}
	.geste:hover {
		background: var(--ambre);
		color: var(--encre);
	}
	.renvoi {
		display: inline-flex;
		align-items: center;
		min-height: 2.75rem;
		text-underline-offset: 0.25em;
	}

	.credits {
		margin-top: 2.2rem;
	}
	.credits a {
		display: inline-flex;
		align-items: center;
		min-height: 2.75rem;
		text-underline-offset: 0.25em;
	}
	.signe {
		margin-top: 1.6rem;
		font-size: 0.92rem;
		opacity: 0.72;
	}

	@media (max-width: 640px) {
		.defis li {
			grid-template-columns: 1fr;
		}
		.defi-gestes {
			justify-content: flex-start;
		}
	}
</style>
