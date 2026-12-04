<script lang="ts">
	// Un objet d'interface par époque : on ne décrit pas le style d'une décennie, on le fait manipuler.
	// 2006 : compteur de visites et nuage de mots-clés. 2010 : glisser pour déverrouiller.
	// 2014 : les trois barres, qui ouvrent le vrai menu du musée.
	// 2034 : la page affiche ce qu'elle coûte, mesuré pour de vrai.
	import { onMount, tick } from 'svelte';
	import { OEUVRES } from '../donnees/oeuvres';
	import { visite } from '../etat.svelte';
	import { son } from '../son/moteur';
	import type { EreId, Theme } from '../types';

	let { ere }: { ere: EreId } = $props();

	const NOMS: Record<Theme, string> = {
		sante: 'santé',
		espace: 'espace',
		climat: 'climat',
		savoirs: 'savoirs',
		numerique: 'numérique',
		societe: 'société'
	};

	// Nuage de mots-clés : la taille d'un mot suit le nombre de fiches du thème.
	const nuage = (Object.keys(NOMS) as Theme[])
		.map((t) => {
			const fiches = OEUVRES.filter((o) => o.theme === t);
			return { nom: NOMS[t], nombre: fiches.length, premiere: fiches[0]?.id };
		})
		.filter((t) => t.premiere);
	const maxi = Math.max(...nuage.map((t) => t.nombre));

	// Compteur de visites : il ne compte que les vôtres, dans votre navigateur.
	let visites = $state(1);
	const chiffres = $derived(String(visites).padStart(7, '0').split(''));

	// Glisser pour déverrouiller.
	let glisse = $state(0);
	let ouvert = $state(false);
	let carnet = $state<HTMLElement>();

	async function deverrouiller() {
		ouvert = true;
		son.jouer('ouvre');
		await tick();
		carnet?.focus();
	}
	function glisser() {
		if (glisse >= 96) deverrouiller();
	}
	// Lâché avant le bout : le curseur revient, comme sur les téléphones de l'époque.
	function relache() {
		if (!ouvert && glisse < 96) glisse = 0;
	}
	// Au clavier : de grands pas, et Entrée ouvre directement.
	function clavier(e: KeyboardEvent) {
		const pas = e.key === 'ArrowRight' || e.key === 'ArrowUp' ? 25 : e.key === 'ArrowLeft' || e.key === 'ArrowDown' ? -25 : 0;
		if (pas) {
			e.preventDefault();
			glisse = Math.min(100, Math.max(0, glisse + pas));
			glisser();
		} else if (e.key === 'Enter' || e.key === ' ' || e.key === 'End') {
			e.preventDefault();
			glisse = 100;
			deverrouiller();
		}
	}
	function refermer() {
		ouvert = false;
		glisse = 0;
		son.jouer('ferme');
	}

	// Ce que coûte la page.
	let poids = $state('mesure en cours');
	let memoire = $state('mesure en cours');
	let medias = $state('0');
	let tiers = $state('0');

	function mesurer() {
		const res = performance.getEntriesByType('resource') as PerformanceResourceTiming[];
		const nav = performance.getEntriesByType('navigation') as PerformanceNavigationTiming[];
		const octets = [...nav, ...res].reduce((s, e) => s + (e.encodedBodySize || 0), 0);
		poids = `${Math.round(octets / 1024).toLocaleString('fr-FR')} Ko en ${res.length + 1} fichiers`;
		const tas = (performance as unknown as { memory?: { usedJSHeapSize: number } }).memory?.usedJSHeapSize;
		memoire = tas
			? `${Math.round(tas / 1048576)} Mo de JavaScript, sur les 300 que le défi autorise`
			: 'ce navigateur ne la donne pas';
		medias = String(
			res.filter((e) => /^(img|audio|video)$/.test(e.initiatorType) || /\.(png|jpe?g|webp|gif|mp3|ogg|mp4|webm)(\?|$)/.test(e.name)).length
		);
		tiers = String(res.filter((e) => !e.name.startsWith(location.origin)).length);
	}

	onMount(() => {
		if (ere === 'e2006') {
			try {
				let n = Number(localStorage.getItem('memoire-vive:visites') ?? 0);
				if (!sessionStorage.getItem('memoire-vive:compte')) {
					n += 1;
					localStorage.setItem('memoire-vive:visites', String(n));
					sessionStorage.setItem('memoire-vive:compte', '1');
				}
				visites = Math.max(1, n);
			} catch {
				/* stockage interdit : le compteur reste à 1 */
			}
		}
		if (ere === 'e2034') {
			mesurer();
			const minuterie = setInterval(() => !document.hidden && mesurer(), 5000);
			return () => clearInterval(minuterie);
		}
	});
</script>

{#if ere === 'e2006'}
	<aside class="objet o2006" aria-label="Objets d’époque : compteur de visites et nuage de mots-clés">
		<div class="boite" data-sol>
			<h3>Compteur de visites</h3>
			<p class="chiffres" role="img" aria-label="{visites} {visites > 1 ? 'visites' : 'visite'}">
				{#each chiffres as c, i (i)}<span aria-hidden="true">{c}</span>{/each}
			</p>
			<p class="petit">Ce sont les vôtres. Le compteur vit dans votre navigateur : rien n’est envoyé.</p>
		</div>
		<div class="boite" data-sol>
			<h3>Nuage de mots-clés</h3>
			<ul class="nuage">
				{#each nuage as t (t.nom)}
					<li>
						<a href="#{t.premiere}" style:font-size="{0.95 + (t.nombre / maxi) * 1.15}em"
							>{t.nom}<span class="hors-ecran">, {t.nombre} fiches</span></a
						>
					</li>
				{/each}
			</ul>
			<p class="petit">Plus un thème revient dans le musée, plus son mot est gros. On naviguait comme ça.</p>
		</div>
	</aside>
{:else if ere === 'e2010'}
	<aside class="objet o2010" aria-label="Objet d’époque : le carnet d’adresses verrouillé">
		{#if !ouvert}
			<div class="verrou" data-sol>
				<input
					type="range"
					min="0"
					max="100"
					bind:value={glisse}
					aria-label="Faire glisser jusqu’au bout, ou appuyer sur Entrée, pour déverrouiller le carnet d’adresses de Pingu"
					oninput={glisser}
					onpointerup={relache}
					onpointercancel={relache}
					onkeydown={clavier}
				/>
				<span class="invite" aria-hidden="true" style:opacity={Math.max(0, 1 - glisse / 45)}
					>faire glisser pour déverrouiller</span
				>
			</div>
		{:else}
			<div class="carnet" bind:this={carnet} tabindex="-1" data-sol>
				<h3>Carnet d’adresses</h3>
				<dl>
					<div>
						<dt>Pingu</dt>
						<dd class="adresse">Base antarctique, dortoir 2</dd>
						<dd class="note">C’est moi. Je garde ce musée. J’oublie un peu plus chaque heure.</dd>
					</div>
					<div>
						<dt>Frugal</dt>
						<dd class="adresse">Dans ma balise GPS</dd>
						<dd class="note">
							Une IA de quelques kilo-octets. Elle marche sans réseau, et elle grandit quand on répare un souvenir.
						</dd>
					</div>
					<div>
						<dt>L’IA obscure</dt>
						<dd class="adresse">2046. Je n’ai pas l’adresse.</dd>
						<dd class="note">
							Immense, calme. C’est elle qui m’a renvoyé ici. Elle dit « C’est noté. » quand on lui parle. Je ne sais
							plus à qui elle me fait penser.
						</dd>
					</div>
				</dl>
				<button type="button" onclick={refermer}>Refermer le carnet</button>
			</div>
		{/if}
	</aside>
{:else if ere === 'e2014'}
	<aside class="objet o2014" aria-label="Objet d’époque : le menu à trois barres">
		<button type="button" onclick={() => (visite.menu = true)} aria-haspopup="dialog" data-sol="rebond">
			<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"
				><path d="M3 6h18M3 12h18M3 18h18" fill="none" stroke="currentColor" stroke-width="2" /></svg
			>
			<span>Menu</span>
		</button>
		<p>Et tout le reste, on l’a rangé derrière trois barres. Celles-ci ouvrent le vrai plan du musée.</p>
	</aside>
{:else if ere === 'e2034'}
	<aside class="objet o2034" aria-label="Objet d’époque : ce que coûte cette page" data-sol>
		<h3>Ce que coûte cette page</h3>
		<dl>
			<div>
				<dt>Poids reçu</dt>
				<dd>{poids}</dd>
			</div>
			<div>
				<dt>Mémoire</dt>
				<dd>{memoire}</dd>
			</div>
			<div>
				<dt>Images, sons et vidéos chargés</dt>
				<dd>{medias}</dd>
			</div>
			<div>
				<dt>Appels à d’autres sites</dt>
				<dd>{tiers}</dd>
			</div>
		</dl>
		<p class="petit">
			Dans mes souvenirs de 2034, chaque page affichait son coût. Celle-ci le fait pour de vrai : ces chiffres sont
			mesurés à l’instant, dans votre navigateur.
		</p>
	</aside>
{/if}

<style>
	h3 {
		margin: 0;
	}

	/* 2006 : deux boîtes à en-tête brillant, comme dans une colonne de blog. */
	.o2006 {
		display: grid;
		grid-template-columns: minmax(0, 0.8fr) minmax(0, 1.2fr);
		gap: 1.2rem;
	}
	.o2006 .boite {
		border: 1px solid #b6cee8;
		border-radius: 8px;
		background: #fff;
		overflow: hidden;
		box-shadow: 0 1px 3px rgba(0, 50, 110, 0.18);
	}
	.o2006 h3 {
		padding: 0.35rem 0.8rem;
		font-size: 0.82rem;
		font-weight: bold;
		color: #fff;
		text-shadow: 0 1px 1px rgba(0, 45, 100, 0.65);
		background: linear-gradient(#7cc0f5 0%, #4c9be6 49%, #2f80d6 50%, #1f69bf 100%);
		border-bottom: 1px solid #14529c;
	}
	.o2006 .chiffres {
		display: flex;
		gap: 2px;
		margin: 0.8rem 0.8rem 0.5rem;
	}
	.o2006 .chiffres span {
		width: 1.25em;
		padding: 0.15em 0;
		text-align: center;
		font: bold 1.35rem/1.2 'Courier New', monospace;
		color: #d8ffd0;
		background: linear-gradient(#333 0%, #111 49%, #000 50%, #1c1c1c 100%);
		border-radius: 3px;
		box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.25);
	}
	.o2006 .petit {
		margin: 0 0.8rem 0.8rem;
		font-size: 0.8rem;
		color: #46627f;
	}
	.nuage {
		list-style: none;
		margin: 0;
		padding: 0.6rem 0.8rem 0.3rem;
		display: flex;
		flex-wrap: wrap;
		align-items: baseline;
		gap: 0.1rem 0.9rem;
		line-height: 1.15;
	}
	.nuage a {
		color: #1b62b5;
		font-weight: bold;
		text-decoration: none;
	}
	.nuage li:nth-child(even) a {
		color: #4f8a0d;
	}
	.nuage a:hover {
		text-decoration: underline;
	}

	/* 2010 : la glissière en métal brossé, puis le carnet à lignes. */
	.verrou {
		position: relative;
		width: min(100%, 25rem);
		height: 3.5rem;
		border-radius: 14px;
		background: linear-gradient(#1c1b1a, #3b3936);
		box-shadow:
			inset 0 2px 5px rgba(0, 0, 0, 0.75),
			0 1px 0 rgba(255, 255, 255, 0.35);
	}
	.verrou input {
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
		margin: 0;
		padding: 0 5px;
		background: none;
		appearance: none;
		-webkit-appearance: none;
		cursor: grab;
	}
	.verrou input::-webkit-slider-runnable-track {
		height: 100%;
		background: none;
	}
	.verrou input::-moz-range-track {
		height: 100%;
		background: none;
	}
	.verrou input::-webkit-slider-thumb {
		-webkit-appearance: none;
		width: 4.4rem;
		height: 2.8rem;
		margin-top: 0.35rem;
		border: 1px solid #8d8d8d;
		border-radius: 10px;
		background:
			url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24'%3E%3Cpath d='M5 12h13M12 5l7 7-7 7' fill='none' stroke='%23777' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'/%3E%3C/svg%3E")
				center / 1.5rem no-repeat,
			linear-gradient(#fff 0%, #e3e3e3 49%, #cfcfcf 50%, #ededed 100%);
		box-shadow: 0 1px 3px rgba(0, 0, 0, 0.6);
	}
	.verrou input::-moz-range-thumb {
		width: 4.4rem;
		height: 2.8rem;
		border: 1px solid #8d8d8d;
		border-radius: 10px;
		background:
			url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24'%3E%3Cpath d='M5 12h13M12 5l7 7-7 7' fill='none' stroke='%23777' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'/%3E%3C/svg%3E")
				center / 1.5rem no-repeat,
			linear-gradient(#fff 0%, #e3e3e3 49%, #cfcfcf 50%, #ededed 100%);
		box-shadow: 0 1px 3px rgba(0, 0, 0, 0.6);
	}
	.verrou input:focus-visible {
		outline: 3px solid #ffd76a;
		outline-offset: 3px;
		border-radius: 14px;
	}
	.invite {
		position: absolute;
		inset: 0 0 0 5.2rem;
		display: grid;
		place-items: center;
		font-size: 1.05rem;
		color: #d9d5cc;
		text-shadow: 0 -1px 0 #000;
		pointer-events: none;
	}
	.carnet {
		position: relative;
		max-width: 44rem;
		padding: 1.4rem 1.6rem 1.4rem 3.4rem;
		color: #2b2a3a;
		background:
			linear-gradient(90deg, transparent 2.4rem, #e59a9a 2.4rem, #e59a9a calc(2.4rem + 1.5px), transparent 0),
			repeating-linear-gradient(#fffdf2 0 1.9rem, #c3d6ea 1.9rem calc(1.9rem + 1px));
		border-radius: 3px 10px 10px 3px;
		box-shadow:
			-7px 0 0 #5a3c22,
			0 3px 10px rgba(40, 25, 10, 0.45);
		line-height: 1.9rem;
	}
	.carnet:focus-visible {
		outline: 3px solid #b0412e;
		outline-offset: 4px;
	}
	.carnet h3 {
		font-family: 'Lobster', cursive;
		font-weight: 400;
		font-size: 1.9rem;
		line-height: 1.9rem;
		color: #7a2a1c;
	}
	.carnet dl {
		margin: 0;
	}
	.carnet dl > div {
		margin-top: 1.9rem;
	}
	.carnet dt {
		font-weight: 700;
		font-size: 1.1rem;
	}
	.carnet dd {
		margin: 0;
	}
	.carnet .adresse {
		font-style: italic;
		color: #5b5046;
	}
	.carnet .note {
		font-family: var(--f-main);
		font-size: 1.25rem;
	}
	.carnet button {
		margin-top: 1.9rem;
		height: 1.9rem;
		padding: 0 1rem;
		border: 1px solid #1d1d1d;
		border-radius: 5px;
		font-weight: 700;
		font-size: 0.86rem;
		color: #fff;
		text-shadow: 0 -1px 0 #000;
		background: linear-gradient(#5a5a5a 0%, #3a3a3a 49%, #262626 50%, #2f2f2f 100%);
		cursor: pointer;
	}

	/* 2014 : un bouton fantôme et trois barres. */
	.o2014 {
		margin-top: 2rem;
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 1rem 1.4rem;
	}
	.o2014 button {
		display: inline-flex;
		align-items: center;
		gap: 0.7rem;
		min-height: 3rem;
		padding: 0 1.4rem;
		border: 2px solid currentColor;
		background: transparent;
		color: inherit;
		font-weight: 700;
		font-size: 0.8rem;
		letter-spacing: 0.18em;
		text-transform: uppercase;
		cursor: pointer;
		transition:
			background-color 0.2s,
			color 0.2s;
	}
	.o2014 button:hover {
		background: #fff;
		color: #0d7c71;
	}
	.o2014 p {
		max-width: 26rem;
		font-weight: 300;
	}

	/* 2034 : un relevé, rien de plus. */
	.o2034 {
		padding: 1.4rem 0 1.6rem;
		border-top: 1px solid rgba(242, 178, 92, 0.35);
	}
	.o2034 h3 {
		font-size: 1rem;
		font-weight: 600;
		color: #f6dcb4;
	}
	.o2034 dl {
		margin: 0.8rem 0 0;
		display: grid;
		gap: 0.25rem;
	}
	.o2034 dl > div {
		display: flex;
		flex-wrap: wrap;
		justify-content: space-between;
		gap: 0.2rem 1.5rem;
		padding: 0.3rem 0;
		border-bottom: 1px dotted rgba(242, 178, 92, 0.3);
	}
	.o2034 dt {
		color: #d9a55a;
	}
	.o2034 dd {
		margin: 0;
		color: #f6dcb4;
		font-variant-numeric: tabular-nums;
		text-align: right;
	}
	.o2034 .petit {
		margin-top: 0.9rem;
		font-size: 0.92rem;
		color: #d9a55a;
		max-width: 38rem;
	}

	@media (max-width: 700px) {
		.o2006 {
			grid-template-columns: 1fr;
		}
	}
</style>
