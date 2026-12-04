<script lang="ts">
	// La fin de l'histoire : le portrait voilé, la révélation que le visiteur fait avancer lui-même,
	// la fin heureuse, puis le générique. Elle répond à la rencontre de l'ouverture : même portrait,
	// mêmes voix, et on rend au visiteur ce qu'il a tapé dans le terminal.
	import { tick, untrack } from 'svelte';
	import { allerA, basculerJeu, recommencer } from '../commandes';
	import { ANOMALIES, TOTAL_SOUVENIRS } from '../donnees/anomalies';
	import { ERES } from '../donnees/eres';
	import { enquete } from '../enquete.svelte';
	import { visite } from '../etat.svelte';
	import Frugal, { LARGEUR_YEUX } from '../frugal/Frugal.svelte';
	import Obscure from '../frugal/Obscure.svelte';
	import Yeux from '../frugal/Yeux.svelte';
	import { abonner, attendre } from '../horloge';
	import Pingu from '../pingu/Pingu.svelte';
	import { son } from '../son/moteur';
	import type { ExpressionFrugal, Humeur } from '../types';
	import Generique from './Generique.svelte';

	// Même échelle que le portrait (ECH dans Obscure.svelte) : le calque doit tomber pile sur ses yeux.
	const ECH_PORTRAIT = 3.3;
	const NOMBRES = ['aucun', 'un', 'deux', 'trois', 'quatre', 'cinq', 'six', 'sept', 'huit'];
	const FIN = 8;

	type Voix = 'recit' | 'frugal' | 'obscure';
	interface Morceau {
		t: string;
		/** Le texte du visiteur, rendu dans la police du terminal où il l'a tapé. */
		terminal?: boolean;
	}
	interface Replique {
		qui: Voix;
		nom?: string;
		morceaux: Morceau[];
		/** Ce qui se passe à l'image, dit à ceux qui ne la voient pas. */
		geste?: string;
		fort?: boolean;
	}

	const saisie = $derived(visite.saisie.trim() || 'n’importe quoi');

	const repliques = $derived<Replique[]>([
		{
			qui: 'recit',
			morceaux: [{ t: 'Le portrait est net. C’est elle : l’IA qui a envoyé Pingu en 2046.' }]
		},
		{
			qui: 'frugal',
			nom: 'Frugal',
			morceaux: [{ t: 'Attends. Ces yeux.' }],
			geste: 'Frugal monte à côté du portrait et le regarde.'
		},
		{
			qui: 'frugal',
			nom: 'Frugal',
			morceaux: [{ t: 'Ce sont les miens.' }],
			geste: 'Les yeux de Frugal se posent sur ceux du portrait. Ils se recouvrent exactement.'
		},
		{
			qui: 'obscure',
			nom: 'L’IA obscure',
			morceaux: [{ t: 'Oui. Je suis toi, dans vingt ans. Tu as mis du temps.' }]
		},
		{
			qui: 'recit',
			morceaux: [
				{
					t: 'La graine que Pingu a rapportée et l’IA qui la lui a donnée sont la même. Frugal a grandi de 2026 à 2046, nourrie par ce musée.'
				}
			]
		},
		{
			qui: 'obscure',
			nom: 'Frugal, en 2046',
			morceaux: [
				{ t: '« ' },
				{ t: saisie, terminal: true },
				{ t: ' ». C’est la première chose qu’on m’a apprise. C’est noté.' }
			]
		},
		{
			qui: 'recit',
			morceaux: [
				{
					t: 'Rien n’était écrit. Ce futur n’arrive que si quelqu’un y croit assez pour le construire. Le musée crée le futur qui a créé le musée.'
				}
			]
		},
		{
			qui: 'obscure',
			nom: 'Frugal, en 2046',
			morceaux: [{ t: 'Montre-leur.' }],
			geste: 'L’aube se lève sur le mur du musée. Le portrait se fond dans la lumière.',
			fort: true
		}
	]);

	const plat = (r: Replique) => r.morceaux.map((m) => m.t).join('');

	const repares = $derived(visite.repares.length);
	const reste = $derived(Math.max(0, TOTAL_SOUVENIRS - repares));
	const complet = $derived(reste === 0);
	const abimees = $derived(
		ERES.filter((e) => ANOMALIES.some((a) => a.ere === e.id && !visite.estRepare(a.id)))
	);

	/** -1 : le voile est en place. 0 à 7 : la réplique en cours. FIN : tout est dit. */
	let pas = $state(-1);
	const enScene = $derived(pas >= 0 && pas < FIN);
	const replique = $derived(enScene ? repliques[pas] : null);
	// Le portrait quitte son cadre quand l'aube se lève. En version calme il y reste : c'est l'image fixe de la fin.
	const libre = $derived(visite.revele && !visite.calme);

	let scene = $state<HTMLElement>();
	let boutonLever = $state<HTMLButtonElement>();
	let boutonSuite = $state<HTMLButtonElement>();
	let titreRelire = $state<HTMLElement>();
	let frugalEl = $state<HTMLElement>();
	let calqueEl = $state<HTMLElement>();

	let annonce = $state('');
	let neige = $state('');
	let reparation = $state(false);
	let humeurFin = $state<Humeur>('emu');
	let minuterieHumeur: ReturnType<typeof setTimeout> | undefined;

	// Sous le voile, les cernes les plus lointains manquent encore : le portrait ne devient immense qu'une fois levé.
	const cible = $derived(pas >= 0 ? 1 : 0.8);
	let presence = $state(0.8);
	$effect(() => {
		const c = cible;
		if (visite.calme) {
			presence = c;
			return;
		}
		const arret = abonner((dt) => {
			const ecart = c - presence;
			if (Math.abs(ecart) < 0.003) {
				presence = c;
				arret();
			} else presence += ecart * Math.min(1, dt * 2.2);
		});
		return arret;
	});

	// La neige d'un écran sans signal : un seul petit motif, dessiné une fois, répété.
	$effect(() => {
		const toile = document.createElement('canvas');
		toile.width = toile.height = 64;
		const ctx = toile.getContext('2d');
		if (!ctx) return;
		const image = ctx.createImageData(64, 64);
		let alea = 20261203;
		for (let i = 0; i < image.data.length; i += 4) {
			alea = (alea * 1664525 + 1013904223) >>> 0;
			image.data[i] = 241;
			image.data[i + 1] = 238;
			image.data[i + 2] = 232;
			image.data[i + 3] = alea / 4294967296 < 0.34 ? 255 : 0;
		}
		ctx.putImageData(image, 0, 0);
		neige = `url(${toile.toDataURL()})`;
	});

	// Tant que la scène se joue, le reste du musée se tait (Frugal y est déjà, devant le portrait).
	$effect(() => {
		visite.scene = enScene;
		return () => {
			visite.scene = false;
		};
	});

	// Retour après une visite terminée : le voile est déjà levé, on retrouve la fin telle qu'on l'a laissée.
	$effect(() => {
		if (visite.revele && complet && pas === -1) {
			untrack(() => {
				pas = FIN;
				calque = visite.calme ? 'pose' : 'cache';
			});
		}
	});

	// Refaire la visite remet le voile.
	$effect(() => {
		if (!complet && pas !== -1) {
			arretFrappe?.();
			arretFrappe = null;
			pas = -1;
			calque = 'cache';
			annonce = '';
		}
	});

	// Frappe lettre à lettre, comme dans l'ouverture. Un appui sur « Suite » termine la ligne en cours.
	let visibles = $state(0);
	let arretFrappe: (() => void) | null = null;

	function frapper(r: Replique) {
		arretFrappe?.();
		arretFrappe = null;
		const texte = plat(r);
		if (visite.calme) {
			visibles = texte.length;
			return;
		}
		visibles = 0;
		const cadence = r.qui === 'obscure' ? 0.05 : r.qui === 'frugal' ? 0.036 : 0.017;
		let retard = 0;
		const arret = abonner((dt) => {
			retard += dt;
			while (retard > 0 && visibles < texte.length) {
				const c = texte[visibles];
				visibles += 1;
				if (c.trim()) {
					if (r.qui === 'obscure') son.voixObscure(c);
					else if (r.qui === 'frugal') son.voixFrugal(c, 4);
				}
				retard -= /[.,;:?!]/.test(c) ? cadence * 5 : cadence;
			}
			if (visibles >= texte.length) {
				arret();
				if (arretFrappe === arret) arretFrappe = null;
			}
		});
		arretFrappe = arret;
	}

	function decouper(r: Replique, vus: number) {
		let debut = 0;
		return r.morceaux.map((m) => {
			const n = Math.max(0, Math.min(m.t.length, vus - debut));
			debut += m.t.length;
			return { vu: m.t.slice(0, n), reste: m.t.slice(n), terminal: m.terminal };
		});
	}

	// Le calque : une copie au trait des yeux de Frugal, qui part de son visage et se pose sur le portrait.
	let calque = $state<'cache' | 'depart' | 'pose' | 'fondu'>('cache');
	let depart = $state('none');

	async function superposer() {
		const a = frugalEl?.querySelector('g.yeux')?.getBoundingClientRect();
		const b = calqueEl?.querySelector('g.yeux')?.getBoundingClientRect();
		const o = calqueEl?.getBoundingClientRect();
		if (visite.calme || !a || !b || !o || !b.width) {
			calque = 'pose';
			return;
		}
		const k = a.width / b.width;
		const dx = a.left + a.width / 2 - o.left - k * (b.left + b.width / 2 - o.left);
		const dy = a.top + a.height / 2 - o.top - k * (b.top + b.height / 2 - o.top);
		depart = `translate(${dx.toFixed(1)}px, ${dy.toFixed(1)}px) scale(${k.toFixed(4)})`;
		calque = 'depart';
		await tick();
		// Le navigateur doit avoir vu le point de départ avant de lancer le trajet.
		void calqueEl?.offsetWidth;
		if (pas === 2) calque = 'pose';
	}

	function reveler() {
		if (visite.revele) return;
		visite.revele = true;
		visite.sauver();
		son.jouer('revelation');
		son.ambiance('aube');
		enquete.emouvoir('emu', 6000);
		humeurFin = 'emu';
		clearTimeout(minuterieHumeur);
		minuterieHumeur = setTimeout(() => (humeurFin = 'content'), 6000);
	}

	function dire(i: number) {
		pas = i;
		const r = repliques[i];
		annonce = `${r.nom ? `${r.nom} : ` : ''}${plat(r)}${r.geste ? ` ${r.geste}` : ''}`;
		frapper(r);
		if (r.qui === 'frugal') son.jouer('frugal-note');
		else if (r.qui === 'obscure') son.jouer('obscure-note');
		if (i === 2) superposer();
		else if (i === 3) calque = visite.calme ? 'pose' : 'fondu';
		if (i === 7) reveler();
	}

	function versScene() {
		scene?.scrollIntoView({ behavior: visite.calme ? 'auto' : 'smooth', block: 'start' });
	}

	async function lever() {
		if (!complet || pas >= 0) return;
		son.jouer('ouvre');
		if (visite.calme) {
			// Version calme : pas de séquence. Tout le dialogue est posé d'un bloc sous le portrait.
			pas = FIN;
			calque = 'pose';
			reveler();
			annonce = 'Le voile est levé. Tout le dialogue de la révélation est affiché sous le portrait.';
			await tick();
			versScene();
			titreRelire?.focus({ preventScroll: true });
			return;
		}
		son.ambiance('obscure', 2);
		dire(0);
		await tick();
		versScene();
		boutonSuite?.focus({ preventScroll: true });
	}

	async function suite() {
		if (!enScene) return;
		if (replique && visibles < plat(replique).length) {
			arretFrappe?.();
			arretFrappe = null;
			visibles = plat(replique).length;
			return;
		}
		if (pas < FIN - 1) dire(pas + 1);
		else await finir();
	}

	async function finir() {
		arretFrappe?.();
		arretFrappe = null;
		reveler();
		pas = FIN;
		calque = visite.calme ? 'pose' : 'cache';
		annonce = 'La révélation est terminée.';
		await tick();
		allerA('fin');
	}

	async function reparerLeReste() {
		if (reparation) return;
		reparation = true;
		const restants = ANOMALIES.filter((a) => !visite.estRepare(a.id));
		for (const [i, a] of restants.entries()) {
			if (i > 0 && !visite.calme) await attendre(600);
			son.jouer('repare');
			enquete.reparer(a);
		}
		reparation = false;
		annonce = 'Les huit souvenirs sont réparés. Il ne manque que ses yeux : le bouton « Lever le voile » est prêt.';
		await tick();
		boutonLever?.focus({ preventScroll: true });
	}

	function versSalle(e: MouseEvent, salle: number) {
		e.preventDefault();
		allerA(`salle-${salle}`);
	}

	// Entrée ou Espace font avancer la scène même si le focus a quitté le bouton, tant qu'elle est à l'écran.
	function clavier(e: KeyboardEvent) {
		if (!enScene || e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
		if (e.key !== 'Enter' && e.key !== ' ') return;
		if (visite.jeu || visite.menu || visite.panneau || visite.phase !== 'musee') return;
		const cible = e.target as HTMLElement | null;
		if (cible?.closest('button, a, input, textarea, select, summary, [role="button"], [contenteditable]')) return;
		const r = scene?.getBoundingClientRect();
		if (!r || r.bottom < 0 || r.top > innerHeight) return;
		e.preventDefault();
		suite();
	}

	const EXPRESSIONS: ExpressionFrugal[] = ['neutre', 'doute', 'neutre', 'ecoute', 'reflechit', 'ecoute', 'neutre', 'content', 'content'];
	const frugalLa = $derived(pas >= 1 && (pas < FIN || visite.calme));
	const expressionFrugal = $derived(EXPRESSIONS[Math.max(0, Math.min(FIN, pas))]);
	// Elle regarde Frugal quand elle lui répond, le visiteur quand elle lui rend sa phrase.
	const regardObscure = $derived(pas === 4 ? { x: -0.55, y: 0.5 } : { x: 0, y: 0 });
</script>

<svelte:window onkeydown={clavier} />

{#snippet lettres(r: Replique, vus: number)}
	{#each decouper(r, vus) as m, i (i)}<span class:terminal={m.terminal}
			>{m.vu}<span class="reste">{m.reste}</span></span
		>{/each}
{/snippet}

{#snippet transcription()}
	<ol class="transcription">
		{#each repliques as r, i (i)}
			<li class={r.qui} class:fort={r.fort}>
				{#if r.nom}<span class="nom">{r.nom}</span>{/if}
				<p>{@render lettres(r, Infinity)}</p>
				{#if r.geste}<p class="didascalie">{r.geste}</p>{/if}
			</li>
		{/each}
	</ol>
{/snippet}

<section class="denouement" class:libre class:calme={visite.calme} id="denouement" aria-labelledby="titre-denouement">
	<header class="entete">
		<p class="piece">Dernière pièce du musée</p>
		<h3 class="titre" id="titre-denouement" data-sol>Le portrait</h3>
		<p class="cartel">L’IA obscure, 2046. Peint de mémoire par Pingu, cette nuit.</p>
	</header>

	<div class="scene" bind:this={scene}>
		<div
			class="cadre"
			class:voile={pas < 0}
			style:--neige={neige || 'none'}
			data-sol
		>
			<div class="toile">
				<div class="fond-toile"></div>
				<div class="carre portrait">
					<Obscure
						{presence}
						expression={pas >= 7 && !visite.calme ? 'content' : 'neutre'}
						regard={regardObscure}
						calme={visite.calme || pas < 0}
						revele={pas >= 3}
						remplir={false}
						titre={pas < 0 ? 'Portrait voilé de l’IA obscure' : 'L’IA obscure'}
					/>
				</div>
				{#if pas < 0}
					<!-- Huit lames, une par salle, dans l'ordre du temps : chaque souvenir réparé en lève une. -->
					<div class="lames" aria-hidden="true">
						{#each ANOMALIES as a, i (a.id)}
							<div class="lame" class:levee={visite.estRepare(a.id)} style:--i={i}>
								<span class="an">{ERES[i].de}</span>
							</div>
						{/each}
					</div>
				{/if}
			</div>

			<div class="bandeau" class:leve={pas >= 0}>
				{#if pas < 0}
					{#if complet}
						<button class="lever" bind:this={boutonLever} onclick={lever}>Lever le voile</button>
					{:else}
						<p class="etat">Souvenirs réparés : {repares} sur {TOTAL_SOUVENIRS}</p>
					{/if}
				{/if}
			</div>

			{#if pas >= 1}
				<div class="carre calque {calque}" bind:this={calqueEl} style:--depart={depart} aria-hidden="true">
					<svg viewBox="-500 -591 1000 1000">
						<Yeux expression="neutre" couleur="#f1eee8" calme largeur={LARGEUR_YEUX * ECH_PORTRAIT} />
					</svg>
				</div>
			{/if}

			<div class="frugal-scene" class:la={frugalLa} bind:this={frugalEl} aria-hidden={!frugalLa}>
				{#if pas >= 1}
					<Frugal
						stade={4}
						expression={expressionFrugal}
						regard={pas === 2 ? { x: 0, y: 0 } : { x: 0.7, y: -0.7 }}
						taille={150}
						calme={visite.calme}
						titre="Frugal, devant le portrait"
					/>
				{/if}
			</div>
		</div>

		<p class="hors-ecran" aria-live="polite">{annonce}</p>

		{#if pas < 0}
			<div class="manque">
				<div class="note">
					<div class="note-pingu" aria-hidden="true">
						<Pingu humeur={complet ? 'inquiet' : 'oubli'} taille={72} calme />
					</div>
					{#if complet}
						<p>Tout est réparé. Il ne manque que ses yeux. Moi, je n’ose pas regarder. Allez-y, vous.</p>
					{:else}
						<p>
							Elle, je n’arrive plus à la voir. Il me manque encore {NOMBRES[reste]}
							{reste > 1 ? 'souvenirs' : 'souvenir'}. {reste > 1 ? 'Réparez-les' : 'Réparez-le'}, et son visage
							reviendra.
						</p>
					{/if}
				</div>

				{#if !complet}
					<nav class="abimees" aria-labelledby="titre-abimees">
						<h4 id="titre-abimees">{reste > 1 ? 'Salles encore abîmées' : 'Salle encore abîmée'}</h4>
						<ul>
							{#each abimees as e (e.id)}
								<li>
									<a href="#salle-{e.salle}" onclick={(ev) => versSalle(ev, e.salle)}>
										<span class="num">{e.salle}</span>
										<span class="nom-salle">{e.nom}</span>
										<span class="annees">{e.de} → {e.a}</span>
									</a>
								</li>
							{/each}
						</ul>
						<button class="raccourci" onclick={reparerLeReste} disabled={reparation}>
							{reparation ? 'Frugal répare…' : 'Laisser Frugal réparer le reste'}
						</button>
					</nav>
				{/if}
			</div>
		{:else if enScene && replique}
			<div class="dialogue">
				<div class="ligne" aria-hidden="true">
					{#if replique.nom}<p class="qui">{replique.nom}</p>{/if}
					<p class="replique {replique.qui}" class:fort={replique.fort}>{@render lettres(replique, visibles)}</p>
				</div>
				<div class="commandes">
					<button class="suite" bind:this={boutonSuite} onclick={suite}>
						Suite
						<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"
							><path d="M5 12h14M13 6l6 6-6 6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" /></svg
						>
					</button>
					<span class="compte" aria-hidden="true">{pas + 1} / {FIN}</span>
					{#if pas < FIN - 1}
						<button class="passer" onclick={finir}>Tout passer</button>
					{/if}
				</div>
			</div>
		{:else if visite.calme}
			<div class="relire ouverte">
				<h4 tabindex="-1" bind:this={titreRelire}>La révélation</h4>
				{@render transcription()}
				<p class="vers-fin"><a href="#fin" onclick={(e) => (e.preventDefault(), allerA('fin'))}>Aller à la fin</a></p>
			</div>
		{:else}
			<div class="dialogue dit">
				<p class="replique obscure fort">Montre-leur.</p>
				<details class="relire">
					<summary>Relire la révélation</summary>
					{@render transcription()}
				</details>
			</div>
		{/if}
	</div>

	{#if visite.revele}
		<div class="fin" id="fin">
			<div class="duo" aria-hidden="true">
				<Pingu humeur={humeurFin} taille={168} regard={{ x: 0.6, y: 0 }} calme={visite.calme} />
				<Frugal stade={4} expression="content" regard={{ x: -0.6, y: 0.1 }} taille={124} calme={visite.calme} />
			</div>
			<h3 class="titre-fin">Pingu a tout oublié de 2046.</h3>
			<p class="morale">
				Ça n’a plus d’importance : ses souvenirs sont ici, réparés, et vous les avez lus. La suite ne dépend
				plus de lui.
			</p>
			<p class="mot-fin">Je ne sais plus pourquoi je suis si content. Mais je le suis.</p>
			<div class="sorties">
				<button class="geste" onclick={recommencer}>Refaire la visite</button>
				<button class="renvoi" onclick={() => basculerJeu(true)}>Jouer avec Pingu</button>
				<a class="renvoi" href="/a-propos">Voir comment c’est fait</a>
			</div>
			<p class="precision">Refaire la visite efface vos réparations et rouvre le terminal.</p>
		</div>
	{/if}

	<Generique />
</section>

<style>
	.denouement {
		position: relative;
		margin-top: clamp(6rem, 18vh, 11rem);
		padding-bottom: clamp(8rem, 20vh, 12rem);
		color: var(--banquise);
		scroll-margin-top: 4.5rem;
	}

	.piece {
		font-size: 0.92rem;
		color: var(--ambre);
	}
	.titre {
		margin: 0.5rem 0 0.7rem;
		font-family: var(--f-aube);
		font-weight: 200;
		font-size: clamp(2.4rem, 8vw, 5rem);
		line-height: 1;
		letter-spacing: -0.045em;
	}
	.cartel {
		opacity: 0.78;
	}

	.scene {
		margin-top: 1.8rem;
		scroll-margin-top: 4.25rem;
	}

	/* Le cadre mesure tout en unités de lui-même : le portrait, le bandeau et le calque
	   partagent ainsi le même repère, et les yeux tombent au même endroit à toute taille. */
	.cadre {
		position: relative;
		container-type: size;
		width: 100%;
		aspect-ratio: 8 / 5;
		max-height: 60svh;
		--cote: 112cqmax;
		--yeux-y: calc(50% + 0.091 * var(--cote));
	}
	.cadre::before,
	.cadre::after {
		content: '';
		position: absolute;
		pointer-events: none;
		transition: opacity 2.6s ease;
	}
	.cadre::after {
		inset: 0;
		border: 1px solid rgba(241, 238, 232, 0.34);
	}
	.cadre::before {
		inset: 8px;
		z-index: 1;
		border: 1px solid rgba(241, 238, 232, 0.12);
	}

	.toile {
		position: absolute;
		inset: 0;
		clip-path: inset(0);
		transition: clip-path 5s var(--doux);
	}
	.fond-toile {
		position: absolute;
		inset: 0;
		background: #07080d;
		transition: opacity 3s ease;
	}
	.carre {
		position: absolute;
		width: var(--cote);
		height: var(--cote);
		left: calc(50% - var(--cote) / 2);
		top: calc(50% - var(--cote) / 2);
	}
	.portrait {
		/* Les cernes s'éteignent avant le bord du carré : sorti du cadre, le portrait n'a pas d'arête. */
		mask-image: radial-gradient(circle closest-side, #000 68%, transparent 100%);
		transition:
			opacity 6s ease,
			transform 7s var(--doux);
	}
	.lames {
		position: absolute;
		inset: 0;
		display: grid;
		grid-template-columns: repeat(8, 1fr);
	}
	.lame {
		position: relative;
		background: rgba(7, 8, 13, 0.88);
		border-right: 1px solid rgba(241, 238, 232, 0.18);
		transition:
			transform 1.3s var(--doux),
			opacity 0.3s ease 1.1s;
	}
	.lame:last-child {
		border-right: 0;
	}
	/* La neige d'un écran sans signal, décalée d'une lame à l'autre pour ne pas se répéter. */
	.lame::before {
		content: '';
		position: absolute;
		inset: 0;
		background-image: var(--neige);
		background-size: 192px 192px;
		background-position: calc(var(--i) * -47px) calc(var(--i) * -31px);
		image-rendering: pixelated;
		opacity: 0.2;
	}
	.lame.levee {
		transform: translateY(-101%);
		opacity: 0;
	}
	.an {
		position: absolute;
		left: 0;
		right: 0;
		top: 0.9rem;
		text-align: center;
		font-size: clamp(0.72rem, 2.7cqw, 0.92rem);
		font-variant-numeric: tabular-nums;
		color: var(--banquise);
	}

	/* Le bandeau : la seule partie du voile que les réparations n'enlèvent pas. Il couvre les yeux. */
	.bandeau {
		position: absolute;
		left: 0;
		right: 0;
		top: calc(var(--yeux-y) - 8.9cqmax);
		height: 17.8cqmax;
		z-index: 2;
		display: grid;
		place-items: stretch;
		background: #07080d;
		border-block: 1px solid rgba(242, 178, 92, 0.6);
		transform-origin: 50% 0;
		transition:
			transform 1.8s var(--doux),
			opacity 0.5s ease 1.2s;
	}
	.bandeau::before {
		content: '';
		position: absolute;
		inset: 0;
		background-image: var(--neige);
		background-size: 192px 192px;
		image-rendering: pixelated;
		opacity: 0.07;
		pointer-events: none;
	}
	.bandeau.leve {
		transform: scaleY(0);
		opacity: 0;
		pointer-events: none;
	}
	.etat {
		position: relative;
		align-self: center;
		text-align: center;
		font-size: clamp(0.98rem, 2.4cqw, 1.15rem);
		color: var(--banquise);
	}
	.lever {
		position: relative;
		padding: 0;
		border: 0;
		background: none;
		font-family: var(--f-aube);
		font-weight: 300;
		font-size: clamp(1.15rem, 4.4cqw, 2.3rem);
		letter-spacing: -0.02em;
		color: var(--ambre);
		transition: letter-spacing 0.5s var(--ressort);
	}
	.lever:hover {
		letter-spacing: 0.04em;
	}
	.lever:focus-visible {
		outline-offset: -7px;
	}

	.calque {
		z-index: 3;
		pointer-events: none;
		opacity: 0;
		transform-origin: 0 0;
	}
	.calque svg {
		width: 100%;
		height: 100%;
		overflow: visible;
	}
	.calque :global(g.yeux) {
		fill: rgba(241, 238, 232, 0.14);
		stroke: var(--banquise);
		stroke-width: 0.1;
	}
	.calque.depart {
		transform: var(--depart);
	}
	.calque.pose {
		opacity: 1;
		transition:
			transform 2s var(--doux),
			opacity 0.45s ease-out;
	}
	.calque.fondu {
		transition: opacity 1.8s ease 0.3s;
	}

	.frugal-scene {
		position: absolute;
		left: -1.4rem;
		bottom: -2rem;
		z-index: 4;
		opacity: 0;
		transform: translateY(45%);
		transition:
			transform 0.9s var(--ressort),
			opacity 0.4s ease;
	}
	.frugal-scene.la {
		opacity: 1;
		transform: none;
	}
	.frugal-scene :global(svg) {
		width: clamp(5.4rem, 17cqw, 9.4rem);
		height: auto;
	}

	/* L'aube : le cadre s'efface et le portrait passe dans le mur. */
	.libre .cadre::before,
	.libre .cadre::after,
	.libre .fond-toile {
		opacity: 0;
	}
	.libre .toile {
		clip-path: inset(-70vmax);
	}
	.libre .portrait {
		opacity: 0.2;
		transform: scale(1.32);
	}

	/* Sous le cadre, tant que le voile est là. */
	.manque {
		display: grid;
		grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
		gap: 2rem 3.5rem;
		align-items: start;
		margin-top: 2.2rem;
	}
	.note {
		display: flex;
		gap: 0.9rem;
		align-items: flex-end;
	}
	.note-pingu {
		flex: none;
	}
	.note p,
	.mot-fin {
		font-family: var(--f-main);
		font-size: 1.32rem;
		line-height: 1.34;
		color: #f6dcb4;
	}
	.abimees h4 {
		margin: 0 0 0.3rem;
		font: inherit;
		font-weight: 700;
	}
	.abimees ul {
		list-style: none;
		margin: 0;
		padding: 0;
	}
	.abimees li {
		border-bottom: 1px solid rgba(241, 238, 232, 0.16);
	}
	.abimees a {
		display: flex;
		align-items: baseline;
		gap: 0.9rem;
		min-height: 2.75rem;
		padding: 0.6rem 0;
		color: var(--banquise);
		text-decoration: none;
	}
	.abimees a:hover .nom-salle {
		text-decoration: underline;
		text-underline-offset: 0.25em;
	}
	.abimees .num {
		flex: none;
		width: 1.3rem;
		font-family: var(--f-aube);
		font-weight: 300;
		color: var(--ambre);
	}
	.abimees .annees {
		margin-left: auto;
		font-size: 0.92rem;
		opacity: 0.75;
		white-space: nowrap;
	}
	.raccourci {
		min-height: 2.75rem;
		margin-top: 0.5rem;
		padding: 0;
		border: 0;
		background: none;
		font-size: 0.95rem;
		color: var(--banquise);
		opacity: 0.82;
		text-decoration: underline;
		text-underline-offset: 0.25em;
	}
	.raccourci:hover {
		opacity: 1;
	}
	.raccourci:disabled {
		cursor: default;
		text-decoration: none;
	}

	/* Le dialogue garde sa hauteur : le bouton « Suite » ne bouge pas d'une réplique à l'autre. */
	.dialogue {
		display: grid;
		grid-template-rows: minmax(9.5rem, auto) auto;
		justify-items: center;
		margin-top: 1.6rem;
		text-align: center;
	}
	.ligne {
		align-self: center;
	}
	.qui {
		margin-bottom: 0.4rem;
		font-size: 0.95rem;
		opacity: 0.75;
	}
	.replique {
		max-width: 44rem;
		text-wrap: balance;
		overflow-wrap: anywhere;
	}
	.replique.recit {
		font-size: clamp(1.08rem, 1.9vw, 1.32rem);
		line-height: 1.5;
	}
	.replique.frugal {
		font-size: clamp(1.35rem, 3vw, 2rem);
		font-weight: 650;
		line-height: 1.25;
		color: var(--ambre);
	}
	.replique.obscure {
		font-family: var(--f-aube);
		font-weight: 300;
		font-size: clamp(1.25rem, 3vw, 2.1rem);
		line-height: 1.3;
		letter-spacing: -0.01em;
		color: var(--ambre);
	}
	.replique.obscure.fort {
		font-size: clamp(2rem, 6.4vw, 4.2rem);
		line-height: 1.1;
		letter-spacing: -0.04em;
	}
	.terminal {
		font-family: var(--f-terminal);
		font-size: 1.4em;
		line-height: 1;
		letter-spacing: 0.01em;
		color: var(--banquise);
	}
	.reste {
		opacity: 0;
	}

	.commandes {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		justify-content: center;
		gap: 0.5rem 1.4rem;
		margin-top: 1rem;
	}
	.suite,
	.geste {
		display: inline-flex;
		align-items: center;
		gap: 0.5rem;
		min-height: 2.75rem;
		padding: 0.45rem 1.2rem;
		border: 1px solid var(--ambre);
		border-radius: 2px;
		background: #07080d;
		color: var(--ambre);
		font-weight: 600;
		transition:
			background-color 160ms,
			color 160ms;
	}
	.suite:hover,
	.geste:hover {
		background: var(--ambre);
		color: var(--encre);
	}
	.suite svg {
		transition: transform 0.5s var(--ressort);
	}
	.suite:hover svg {
		transform: translateX(4px);
	}
	.compte {
		font-size: 0.92rem;
		opacity: 0.7;
		font-variant-numeric: tabular-nums;
	}
	.passer,
	.renvoi {
		display: inline-flex;
		align-items: center;
		min-height: 2.75rem;
		padding: 0;
		border: 0;
		background: none;
		color: var(--banquise);
		text-decoration: underline;
		text-underline-offset: 0.25em;
	}

	.dialogue.dit {
		grid-template-rows: auto auto;
		gap: 1.4rem;
		padding-top: 1rem;
		text-shadow:
			0 1px 2px rgba(7, 8, 13, 0.9),
			0 0 0.9rem rgba(7, 8, 13, 0.75);
	}
	.relire summary {
		display: inline-flex;
		align-items: center;
		min-height: 2.75rem;
		cursor: pointer;
		text-decoration: underline;
		text-underline-offset: 0.25em;
		list-style: none;
	}
	.relire summary::-webkit-details-marker {
		display: none;
	}
	.relire.ouverte {
		margin-top: 2rem;
	}
	.relire.ouverte h4 {
		margin: 0 0 0.6rem;
		font-family: var(--f-aube);
		font-weight: 300;
		font-size: 1.3rem;
		letter-spacing: -0.02em;
	}
	.transcription {
		list-style: none;
		margin: 0.6rem auto 0;
		padding: 1.1rem 1.3rem;
		max-width: 42rem;
		display: grid;
		gap: 1rem;
		text-align: left;
		background: #07080d;
		border-left: 1px solid var(--ambre);
	}
	.relire.ouverte .transcription {
		margin-inline: 0;
	}
	.transcription .nom {
		display: block;
		font-size: 0.92rem;
		opacity: 0.75;
	}
	.transcription .frugal p:not(.didascalie),
	.transcription .obscure p:not(.didascalie) {
		color: var(--ambre);
		font-weight: 600;
	}
	.transcription .fort p:not(.didascalie) {
		font-family: var(--f-aube);
		font-weight: 300;
		font-size: 1.5rem;
	}
	.transcription .didascalie {
		font-size: 0.95rem;
		font-style: italic;
		opacity: 0.8;
	}
	.vers-fin {
		margin-top: 0.8rem;
	}
	.vers-fin a {
		display: inline-flex;
		align-items: center;
		min-height: 2.75rem;
	}

	/* La fin heureuse : deux personnages sur la ligne de lumière de la salle, puis une seule ligne de sorties. */
	.fin {
		position: relative;
		margin-top: clamp(5rem, 16vh, 10rem);
		scroll-margin-top: 4.5rem;
		/* Le texte défile devant la lueur du mur : une ombre de la couleur de la nuit le garde lisible. */
		text-shadow:
			0 1px 2px rgba(7, 8, 13, 0.9),
			0 0 0.9rem rgba(7, 8, 13, 0.75);
		animation: arrive 2.2s var(--doux) 1.2s backwards;
	}
	.duo {
		display: flex;
		align-items: flex-end;
		gap: 0.6rem;
		padding-left: 0.4rem;
		border-bottom: 1px solid var(--ambre);
	}
	.titre-fin {
		margin: 1.8rem 0 0.9rem;
		font-family: var(--f-aube);
		font-weight: 300;
		font-size: clamp(1.7rem, 5vw, 3.2rem);
		line-height: 1.08;
		letter-spacing: -0.035em;
	}
	.titre-fin:focus,
	.relire h4:focus {
		outline: none;
	}
	.morale {
		max-width: 38rem;
		font-size: 1.16rem;
		line-height: 1.55;
	}
	.mot-fin {
		margin-top: 1.3rem;
	}
	.sorties {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0.5rem 1.6rem;
		margin-top: 2rem;
	}
	.precision {
		margin-top: 0.5rem;
		font-size: 0.9rem;
		opacity: 0.72;
	}

	@keyframes arrive {
		from {
			opacity: 0;
			transform: translateY(1.2rem);
		}
	}

	.calme .fin {
		animation: none;
	}
	.calme .bandeau,
	.calme .portrait,
	.calme .lame,
	.calme .frugal-scene,
	.calme .calque,
	.calme .toile {
		transition-duration: 0.01s;
		transition-delay: 0s;
	}

	@media (prefers-reduced-motion: reduce) {
		.fin {
			animation: none;
		}
		.bandeau,
		.portrait,
		.lame,
		.frugal-scene,
		.calque,
		.toile {
			transition-duration: 0.01s;
			transition-delay: 0s;
		}
	}

	@media (max-width: 720px) {
		.scene {
			scroll-margin-top: 6.75rem;
		}
		.cadre {
			aspect-ratio: 4 / 5;
			max-height: 45svh;
		}
		.frugal-scene {
			left: -0.3rem;
			bottom: -1.4rem;
		}
		.manque {
			grid-template-columns: 1fr;
		}
		.dialogue {
			grid-template-rows: minmax(11rem, auto) auto;
			margin-top: 1.9rem;
		}
		.commandes {
			margin-top: 0.4rem;
		}
	}
</style>
