<script lang="ts">
	import { enquete } from '../enquete.svelte';
	import { visite } from '../etat.svelte';
	import { ANOMALIES } from '../donnees/anomalies';
	import type { Oeuvre } from '../types';
	import Visuel from './Visuel.svelte';

	interface Props {
		oeuvre: Oeuvre;
		reel: boolean;
		rang: number;
		/** Le visiteur a désigné un endroit avec la loupe. */
		onverifie: (cible: { type: 'detail' | 'source' | 'bouton'; cle?: string; el: HTMLElement }) => void;
	}
	let { oeuvre, reel, rang, onverifie }: Props = $props();

	const THEMES: Record<string, string> = {
		sante: 'Santé',
		espace: 'Espace',
		climat: 'Climat',
		savoirs: 'Savoirs',
		numerique: 'Numérique',
		societe: 'Société'
	};

	let racine: HTMLElement;
	let vue = $state(false);
	// Dans les salles du futur, les sources sont celles de l'ancrage réel : on les montre d'emblée.
	// svelte-ignore state_referenced_locally
	let ouvert = $state(!reel);

	// Découpe « Le [[date]], le CERN… » en morceaux de texte et en détails vérifiables.
	type Morceau = { texte: string } | { cle: string };
	function decouper(p: string): Morceau[] {
		const sortie: Morceau[] = [];
		let i = 0;
		for (const m of p.matchAll(/\[\[([\w-]+)\]\]/g)) {
			if (m.index! > i) sortie.push({ texte: p.slice(i, m.index) });
			sortie.push({ cle: m[1] });
			i = m.index! + m[0].length;
		}
		if (i < p.length) sortie.push({ texte: p.slice(i) });
		return sortie;
	}
	const corps = $derived(oeuvre.corps.map(decouper));

	const anomalieBouton = $derived(
		ANOMALIES.find((a) => a.type === 'interface' && a.oeuvre === oeuvre.id && !visite.estRepare(a.id))
	);
	const anomalieSource = $derived(
		ANOMALIES.find((a) => a.type === 'source' && a.oeuvre === oeuvre.id && !visite.estRepare(a.id))
	);
	const sources = $derived(oeuvre.ancrage ? oeuvre.ancrage.sources : oeuvre.sources);
	const gresille = $derived(enquete.gresille === oeuvre.id);
	const montree = $derived(
		enquete.montre !== null && ANOMALIES.find((a) => a.id === enquete.montre)?.oeuvre === oeuvre.id
	);

	function touche(e: KeyboardEvent, f: () => void) {
		if (e.key === 'Enter' || e.key === ' ') {
			e.preventDefault();
			f();
		}
	}

	function basculerSources(e: MouseEvent) {
		if (visite.loupe && anomalieBouton) {
			e.preventDefault();
			onverifie({ type: 'bouton', el: e.currentTarget as HTMLElement });
			return;
		}
		ouvert = !ouvert;
	}

	$effect(() => {
		const obs = new IntersectionObserver(
			(e) => {
				if (e[0].isIntersecting) {
					vue = true;
					obs.disconnect();
				}
			},
			{ rootMargin: '0px 0px -12% 0px' }
		);
		obs.observe(racine);
		return () => obs.disconnect();
	});
</script>

{#snippet detail(cle: string)}
	{@const faux = enquete.abime(oeuvre.id, cle)}
	<!-- svelte-ignore a11y_no_noninteractive_tabindex -->
	<span
		class="detail"
		class:abime={faux !== null}
		role={visite.loupe ? 'button' : undefined}
		tabindex={visite.loupe ? 0 : undefined}
		aria-label={visite.loupe ? `Vérifier : ${faux ?? oeuvre.details[cle]}` : undefined}
		onclick={(e) => visite.loupe && onverifie({ type: 'detail', cle, el: e.currentTarget })}
		onkeydown={(e) =>
			visite.loupe && touche(e, () => onverifie({ type: 'detail', cle, el: e.currentTarget as HTMLElement }))}
		>{faux ?? oeuvre.details[cle] ?? cle}</span
	>
{/snippet}

<article
	bind:this={racine}
	class="oeuvre theme-{oeuvre.theme} rang-{rang % 4}"
	class:vue
	class:gresille
	class:montree
	class:futur={!reel}
	id={oeuvre.id}
	data-oeuvre={oeuvre.id}
	aria-labelledby="{oeuvre.id}-titre"
>
	<div class="cadre" data-sol>
		<div class="visuel">
			<Visuel cle={oeuvre.id} trace={vue} calme={visite.calme} />
		</div>
		<p class="annee" aria-hidden="true">{oeuvre.annee}</p>
	</div>

	<div class="cartel">
		<p class="meta">
			<span class="an">{oeuvre.annee}</span>
			<span class="theme">{THEMES[oeuvre.theme]}</span>
			{#if !reel}<span class="souvenir">Souvenir du futur</span>{/if}
		</p>
		<h3 id="{oeuvre.id}-titre" data-sol>{oeuvre.titre}</h3>
		<p class="accroche">{oeuvre.accroche}</p>

		<div class="corps">
			{#each corps as morceaux, i (i)}
				<p>
					{#each morceaux as m, j (j)}{#if 'cle' in m}{@render detail(m.cle)}{:else}{m.texte}{/if}{/each}
				</p>
			{/each}
		</div>

		{#if oeuvre.mot}
			<p class="mot" data-sol><span class="hors-ecran">Mot de Pingu : </span>{oeuvre.mot}</p>
		{/if}

		{#if oeuvre.ancrage}
			<div class="ancrage">
				<p class="ancrage-titre">Ce qu’on sait vraiment, en 2026</p>
				<p>{oeuvre.ancrage.texte}</p>
			</div>
		{/if}

		{#if sources.length}
			<div class="sources" class:ouvert>
				<button
					class="bouton-sources"
					class:anachronique={!!anomalieBouton}
					data-sol="rebond"
					aria-expanded={ouvert}
					aria-controls="{oeuvre.id}-sources"
					onclick={basculerSources}
				>
					{ouvert ? 'Masquer les sources' : `Sources (${sources.length})`}
				</button>
				<ul id="{oeuvre.id}-sources" hidden={!ouvert}>
					{#each sources as s (s.url)}
						<li>
							<a href={s.url} target="_blank" rel="noopener noreferrer">{s.titre}</a>
							<span class="editeur">{s.editeur}</span>
							<!-- svelte-ignore a11y_no_noninteractive_tabindex -->
							<span
								class="consulte"
								class:detail={!!anomalieSource}
								role={visite.loupe && anomalieSource ? 'button' : undefined}
								tabindex={visite.loupe && anomalieSource ? 0 : undefined}
								onclick={(e) =>
									visite.loupe && anomalieSource && onverifie({ type: 'source', el: e.currentTarget })}
								onkeydown={(e) =>
									visite.loupe &&
									anomalieSource &&
									touche(e, () => onverifie({ type: 'source', el: e.currentTarget as HTMLElement }))}
								>consulté le {anomalieSource ? anomalieSource.faux : '3 décembre 2026'}</span
							>
						</li>
					{/each}
				</ul>
			</div>
		{/if}
	</div>
</article>
