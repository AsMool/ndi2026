<script lang="ts">
	// Le rail du temps : où l'on est dans le couloir, et quels souvenirs sont réparés.
	import { onMount } from 'svelte';
	import { allerA } from '../commandes';
	import { ANOMALIE_PAR_ERE } from '../donnees/anomalies';
	import { ERES } from '../donnees/eres';
	import { enquete } from '../enquete.svelte';
	import { visite } from '../etat.svelte';
	import type { EreId } from '../types';
	import Souvenir from './Souvenir.svelte';

	const N = ERES.length;
	const DERNIERE = N - 1;
	const FICTION = ERES.findIndex((e) => !e.reel);
	// Sur petit écran, le dernier tronçon (2042 → 2046) ne mesure qu'une demi-case.
	const LONGUEUR_H = DERNIERE + 0.5;

	/** Haut de chaque salle dans la page, pour que la ligne atteigne un arrêt quand on entre dans sa salle. */
	let hauts = $state<number[]>([]);
	let course = $state(0);
	let vue = $state(0);
	let bond = $state<{ ere: EreId; n: number } | null>(null);

	function mesurer() {
		const y = scrollY;
		const relevés: number[] = [];
		for (const e of ERES) {
			const el = document.getElementById(`salle-${e.salle}`);
			if (!el) {
				hauts = [];
				return;
			}
			relevés.push(el.getBoundingClientRect().top + y);
		}
		hauts = relevés;
		vue = innerHeight;
		course = document.documentElement.scrollHeight - innerHeight;
	}

	/** Position dans le couloir : -1 sur le seuil, puis de 0 (porte de 2006) à 8 (2046). */
	const position = $derived.by(() => {
		if (hauts.length !== N || course <= 0) return visite.avance * N;
		const milieu = visite.avance * course + vue / 2;
		if (milieu < hauts[0]) return -1;
		for (let i = DERNIERE; i >= 0; i--) {
			if (milieu < hauts[i]) continue;
			const suivant = i < DERNIERE ? hauts[i + 1] : course + vue / 2;
			return i + Math.min(1, (milieu - hauts[i]) / Math.max(1, suivant - hauts[i]));
		}
		return 0;
	});
	const p = $derived(Math.max(0, Math.min(N, position)));
	const courante = $derived(position < 0 ? null : visite.ere);

	onMount(() => {
		mesurer();
		// La hauteur de la page change quand les polices arrivent ou qu'une fiche s'ouvre.
		const guet = new ResizeObserver(mesurer);
		guet.observe(document.body);
		addEventListener('resize', mesurer);
		return () => {
			guet.disconnect();
			removeEventListener('resize', mesurer);
		};
	});

	let vu = enquete.dernierRepare?.n ?? 0;
	$effect(() => {
		const d = enquete.dernierRepare;
		if (!d || d.n === vu) return;
		vu = d.n;
		bond = { ere: d.anomalie.ere, n: d.n };
		const m = setTimeout(() => (bond = null), 1400);
		return () => clearTimeout(m);
	});

	function aller(e: MouseEvent, salle: number) {
		if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
		e.preventDefault();
		allerA(`salle-${salle}`);
	}
</script>

<nav
	class="rail"
	class:jeu={visite.jeu}
	aria-label="Salles du musée"
	style:--f-v={p / N}
	style:--f-h={(Math.min(p, DERNIERE) + Math.max(0, p - DERNIERE) * 0.5) / LONGUEUR_H}
	style:--fiction-v="{(FICTION / N) * 100}%"
	style:--fiction-h="{(FICTION / LONGUEUR_H) * 100}%"
>
	<div class="piste" aria-hidden="true">
		<div class="masque"><div class="degrade"></div></div>
		<div class="pointilles"></div>
	</div>
	<ol>
		{#each ERES as ere (ere.id)}
			{@const repare = visite.estRepare(ANOMALIE_PAR_ERE[ere.id].id)}
			{@const ici = courante === ere.id}
			{@const saute = bond?.ere === ere.id}
			<li>
				<a
					href="#salle-{ere.salle}"
					class:ici
					aria-current={ici ? 'location' : undefined}
					onclick={(e) => aller(e, ere.salle)}
				>
					{#key saute ? bond?.n : 0}
						<span class="point" class:saute><Souvenir {repare} /></span>
					{/key}
					<span class="hors-ecran">Salle {ere.salle}, </span>
					<span class="annee">{ere.de}</span>
					<span class="hors-ecran">
						à {ere.a}, {ere.nom}. {repare ? 'Souvenir réparé' : 'Souvenir abîmé'}.
					</span>
					<span class="etiquette" aria-hidden="true">
						<strong>{ere.nom}</strong>
						<span>{ere.de} → {ere.a} · {repare ? 'souvenir réparé' : 'souvenir abîmé'}</span>
					</span>
				</a>
			</li>
		{/each}
		<li class="fin" aria-hidden="true"><span class="annee">{ERES[DERNIERE].a}</span></li>
	</ol>
</nav>

<style>
	.rail {
		/* Le bleu et le violet de Pingu sont éclaircis : sur le bleu nuit, les teintes du logo passent sous 3:1. */
		--axe-bleu: color-mix(in oklab, var(--pingu-bleu), #fff 34%);
		--axe-violet: color-mix(in oklab, var(--pingu-violet), #fff 26%);
		--axe-rouge: color-mix(in oklab, var(--pingu-rouge), #fff 8%);
		--trait: color-mix(in srgb, var(--banquise) 38%, var(--nuit));
		--bord: color-mix(in srgb, var(--banquise) 17%, var(--nuit));
		--souvenir-fond: var(--nuit);
		--p: 0.5rem;
		--h: min(2.75rem, (100svh - 9rem) / 9);
		--colonne: 0.5rem;

		position: fixed;
		z-index: 35;
		left: 0.55rem;
		top: 50%;
		width: 4.3rem;
		padding: var(--p) 0;
		transform: translateY(-50%);
		background: var(--nuit);
		border: 1px solid var(--bord);
		border-radius: 14px;
		color: var(--banquise);
		font-family: var(--f-guide);
	}

	ol {
		position: relative;
		margin: 0;
		padding: 0;
		list-style: none;
	}
	li {
		height: var(--h);
	}
	a,
	.fin {
		position: relative;
		display: flex;
		align-items: center;
		gap: 0.3rem;
		height: 100%;
		padding-left: var(--colonne);
		color: inherit;
		text-decoration: none;
	}
	a:focus-visible {
		outline-offset: -3px;
		border-radius: 10px;
	}

	.point {
		display: block;
		flex: none;
		width: 14px;
		height: 14px;
		color: var(--banquise);
	}
	.point.saute {
		animation: bond 900ms var(--ressort) both;
	}
	@keyframes bond {
		from {
			transform: translateY(-11px) scale(2.1);
		}
	}

	.annee {
		padding: 0.12rem 0.32rem;
		border-radius: 5px;
		font-size: 0.8rem;
		line-height: 1.2;
		font-variant-numeric: tabular-nums;
		color: var(--banquise-2);
	}
	a:hover .annee {
		color: var(--banquise);
		text-decoration: underline;
		text-underline-offset: 0.2em;
	}
	/* Banquise pleine, encre nuit : sur toute la couche de Pingu, l'inversion veut dire « ici, maintenant ». */
	a.ici .annee {
		background: var(--banquise);
		color: var(--nuit);
		font-weight: 700;
		text-decoration: none;
	}
	.fin {
		padding-left: calc(var(--colonne) + 14px + 0.3rem);
	}
	.fin .annee {
		color: var(--axe-rouge);
	}

	/* La ligne : un trait fin pour le chemin, épaissi par le dégradé là où l'on est passé. */
	.piste {
		position: absolute;
		left: calc(var(--colonne) + 7px - 1.5px);
		top: calc(var(--p) + var(--h) / 2);
		bottom: calc(var(--p) + var(--h) / 2);
		width: 3px;
		background: linear-gradient(to right, transparent 1px, var(--trait) 1px 2px, transparent 2px);
	}
	.piste::after {
		content: '';
		position: absolute;
		left: -4px;
		bottom: -1px;
		width: 11px;
		height: 2px;
		border-radius: 1px;
		background: var(--axe-rouge);
	}
	/* Le dégradé reste à sa place ; seul le cache glisse (deux translations opposées). */
	.masque,
	.degrade {
		position: absolute;
		inset: 0;
	}
	.masque {
		overflow: hidden;
		transform: translateY(calc((var(--f-v) - 1) * 100%));
	}
	.degrade {
		background: linear-gradient(to bottom, var(--axe-bleu), var(--axe-violet) 55%, var(--axe-rouge));
		transform: translateY(calc((1 - var(--f-v)) * 100%));
	}
	/* À partir de 2027, la ligne est en pointillé : c'est là que finit le réel. */
	.pointilles {
		position: absolute;
		inset: var(--fiction-v) 0 0 0;
		background: repeating-linear-gradient(to bottom, transparent 0 4px, var(--nuit) 4px 8px);
	}

	.etiquette {
		position: absolute;
		left: calc(100% + 0.6rem);
		top: 50%;
		display: grid;
		gap: 0.1rem;
		padding: 0.45rem 0.8rem 0.5rem;
		translate: 0 -50%;
		background: var(--nuit);
		border: 1px solid var(--bord);
		border-radius: 3px 9px 9px 3px;
		white-space: nowrap;
		font-size: 0.82rem;
		line-height: 1.3;
		color: var(--banquise-2);
		pointer-events: none;
		opacity: 0;
		transform: translateX(-0.5rem);
		transition:
			opacity 120ms linear,
			transform 420ms var(--ressort);
	}
	.etiquette strong {
		font-size: 0.98rem;
		color: var(--banquise);
	}
	a:hover .etiquette,
	a:focus-visible .etiquette {
		opacity: 1;
		transform: none;
	}

	:global(html.calme) .point.saute {
		animation: none;
	}
	:global(html.calme) .etiquette {
		transition: none;
	}

	@media (max-width: 999.98px) {
		.rail {
			left: 0.5rem;
			right: 0.5rem;
			top: 4.2rem;
			width: auto;
			height: 1.9rem;
			padding: 0 var(--p);
			transform: none;
			border-radius: 0.95rem;
		}
		.rail.jeu {
			display: none;
		}
		ol {
			display: flex;
			height: 100%;
		}
		li {
			position: relative;
			flex: 1 1 0;
			height: 100%;
		}
		/* La bande reste fine ; la cible tactile dépasse au-dessus et au-dessous pour faire 44 px. */
		a {
			position: absolute;
			left: 0;
			right: 0;
			top: 50%;
			height: 2.75rem;
			padding: 0;
			justify-content: center;
			gap: 0.15rem;
			translate: 0 -50%;
		}
		a:focus-visible {
			outline-offset: -8px;
		}
		.annee {
			display: none;
		}
		a.ici .annee {
			display: block;
			font-size: 0.74rem;
			padding: 0.08rem 0.26rem;
		}
		.fin,
		.etiquette {
			display: none;
		}
		.piste {
			left: calc(var(--p) + (100% - 2 * var(--p)) / 16);
			right: calc(var(--p) + 2px);
			top: calc(50% - 1.5px);
			bottom: auto;
			width: auto;
			height: 3px;
			background: linear-gradient(to bottom, transparent 1px, var(--trait) 1px 2px, transparent 2px);
		}
		.piste::after {
			left: auto;
			right: -2px;
			bottom: -4px;
			width: 2px;
			height: 11px;
		}
		.masque {
			transform: translateX(calc((var(--f-h) - 1) * 100%));
		}
		.degrade {
			background: linear-gradient(to right, var(--axe-bleu), var(--axe-violet) 55%, var(--axe-rouge));
			transform: translateX(calc((1 - var(--f-h)) * 100%));
		}
		.pointilles {
			inset: 0 0 0 var(--fiction-h);
			background: repeating-linear-gradient(to right, transparent 0 4px, var(--nuit) 4px 8px);
		}
	}

	@media print {
		.rail {
			display: none;
		}
	}
</style>
