<script lang="ts">
	// Le musée en trois dimensions : on suit Pingu dans sa mémoire, d'une époque à l'autre.
	// Le défilement fait avancer la caméra ; le panneau raconte l'époque et ouvre ses souvenirs
	// sur place, en fiche complète, sans quitter le monde. La loupe y marche comme dans la page.
	import { onMount, tick } from 'svelte';
	import { revoirIntro } from '../commandes';
	import { ANOMALIES } from '../donnees/anomalies';
	import { ERES } from '../donnees/eres';
	import { OEUVRES } from '../donnees/oeuvres';
	import { enquete } from '../enquete.svelte';
	import { visite } from '../etat.svelte';
	import { soignerTexte } from '../typo';
	import { son } from '../son/moteur';
	import type { EreId } from '../types';
	import type { Monde } from '../monde/scene';
	import FicheMonde from './FicheMonde.svelte';
	import Scene2006 from './Scene2006.svelte';

	/** Distance de molette pour tout le voyage, en écrans. */
	const ECRANS = 12;
	/** Vitesse maximale du voyage (part du trajet par seconde). Le ciel, lui, change toujours en fondu. */
	const VMAX = 0.3;
	// Recopiés de la scène, pour ne pas la charger avant d'en avoir besoin.
	const DEBUT = 0.06;
	const PART = 0.105;

	let racine: HTMLElement;
	let toile: HTMLCanvasElement;
	let monde: Monde | null = null;
	let pret = $state(false);
	let echec = $state(false);
	let etroit = $state(false);
	let u = $state(0);
	let cible = 0;
	let rx = 0, ry = 0, vx = 0, vy = 0;
	let boucle = 0;
	let avant = 0;
	let fiche = $state<string | null>(null);

	const salle = $derived(u < DEBUT - 0.005 ? -1 : Math.min(7, Math.floor((u - DEBUT) / PART)));
	const ere = $derived(salle >= 0 ? ERES[salle] : null);
	const souvenirs = $derived(ere ? OEUVRES.filter((o) => o.ere === ere.id) : []);
	const auBout = $derived(u > DEBUT + 7.55 * PART);
	/** La révélation : on continue à défiler, la nuée devient Frugal. */
	const avantTwist = $derived(u < 0.905);
	const twist = $derived(u > 0.962);
	const PHRASE = '« Ce sont les miens. »';
	let phrase = $state('');
	$effect(() => {
		if (!twist) {
			phrase = '';
			return;
		}
		if (visite.calme) {
			phrase = PHRASE;
			return;
		}
		let i = 0;
		const m = setInterval(() => {
			i++;
			phrase = PHRASE.slice(0, i);
			if (i >= PHRASE.length) clearInterval(m);
		}, 70);
		return () => clearInterval(m);
	});
	/** 2006 → 2009 se vit en deux dimensions, sur l'écran de l'époque ; la 3D commence en 2010. */
	const p2d = $derived((u - DEBUT) / PART);
	const en2d = $derived(p2d > -0.07 && p2d < 1);
	const premiere = ERES[0];
	const souvenirs2d = OEUVRES.filter((o) => o.ere === premiere.id);

	// L'époque traversée devient l'époque du musée : Frugal la commente, le son change d'ambiance.
	let derniere: EreId | null = null;
	$effect(() => {
		const id = ere?.id;
		if (!id) return;
		// Comme dans la page : la comète change de nom chaque fois qu'on quitte sa salle.
		if (derniere === 'e2014' && id !== 'e2014') enquete.bascule = !enquete.bascule;
		derniere = id;
		if (visite.ere === id) return;
		visite.ere = id;
		if (visite.son) son.ambiance(id);
	});

	// La phrase de Pingu s'écrit à chaque nouvelle époque.
	let ecrit = $state('');
	$effect(() => {
		const texte = ere ? soignerTexte(ere.entree) : '';
		if (visite.calme) {
			ecrit = texte;
			return;
		}
		ecrit = '';
		let i = 0;
		const minuterie = setInterval(() => {
			i += 2;
			ecrit = texte.slice(0, i);
			if (i >= texte.length) clearInterval(minuterie);
		}, 22);
		return () => clearInterval(minuterie);
	});

	function dessiner(t: number) {
		const dt = Math.min(0.05, (t - (avant || t)) / 1000);
		avant = t;
		const ecart = cible - u;
		const pas = Math.max(-VMAX * dt, Math.min(VMAX * dt, ecart * Math.min(1, dt * 4)));
		if (Math.abs(ecart) > 0.00002) u += pas;
		vx += (rx - vx) * 0.05;
		vy += (ry - vy) * 0.05;
		if (monde) {
			monde.poser(u, vx, vy);
			// Le dernier bout du voyage : la nuée prend la forme de Frugal, ses yeux s'allument.
			const fin = Math.min(1, Math.max(0, (u - 0.905) / 0.075));
			monde.reveler(fin);
			// Le bureau de 2006 couvre tout l'écran : la 3D ne calcule rien derrière.
			const p = (u - DEBUT) / PART;
			if (!(p > 0.03 && p < 0.9)) monde.dessiner(t / 1000);
		}
		boucle = requestAnimationFrame(dessiner);
	}

	// La molette, le doigt et le clavier font avancer une position virtuelle : rien ne défile vraiment,
	// la page derrière reste immobile.
	const borner = (v: number) => Math.max(0, Math.min(1, v));
	function pousser(px: number) {
		cible = borner(cible + px / (ECRANS * innerHeight));
	}
	function molette(e: WheelEvent) {
		if (visite.menu || visite.panneau || fiche) return;
		const el = e.target as HTMLElement | null;
		// Le panneau du récit défile pour lui-même s'il déborde.
		const recit = el?.closest<HTMLElement>('.recit');
		if (recit && recit.scrollHeight > recit.clientHeight + 2) return;
		pousser(e.deltaMode === 1 ? e.deltaY * 40 : e.deltaMode === 2 ? e.deltaY * innerHeight : e.deltaY);
	}
	let doigt: number | null = null;
	function toucheDebut(e: TouchEvent) {
		doigt = e.touches[0]?.clientY ?? null;
	}
	function toucheBouge(e: TouchEvent) {
		if (doigt === null || fiche) return;
		const y = e.touches[0].clientY;
		if ((e.target as HTMLElement | null)?.closest('.recit, .fiche')) {
			doigt = y;
			return;
		}
		pousser((doigt - y) * 2.2);
		doigt = y;
	}
	function pointe(e: PointerEvent) {
		if (e.pointerType === 'touch' || visite.calme) return;
		rx = (e.clientX / innerWidth) * 2 - 1;
		ry = (e.clientY / innerHeight) * 2 - 1;
	}
	function mesurer() {
		etroit = innerWidth < 760;
		monde?.taille(innerWidth, innerHeight);
	}

	function allerA(v: number) {
		cible = borner(v);
	}
	const versSalle = (i: number) => allerA(DEBUT + (i + 0.08) * PART);

	/** Quitte le monde pour la page à lire, à l'endroit demandé. */
	async function sortir(ancre: string) {
		visite.galerie = false;
		await tick();
		const el = document.getElementById(ancre);
		if (el) {
			el.scrollIntoView({ behavior: 'auto', block: 'start' });
			const titre = el.querySelector<HTMLElement>('h1, h2, h3') ?? el;
			if (!titre.hasAttribute('tabindex')) titre.setAttribute('tabindex', '-1');
			titre.focus({ preventScroll: true });
		}
	}

	/** Ouvre un souvenir en fiche, par-dessus le monde. */
	function ouvrir(id: string) {
		fiche = id;
	}

	/** Referme la fiche : le focus revient au souvenir correspondant dans le récit. */
	async function fermer() {
		const id = fiche;
		fiche = null;
		await tick();
		const bouton = id ? racine?.querySelector<HTMLElement>(`[data-fiche="${id}"]`) : null;
		(bouton ?? racine)?.focus({ preventScroll: true });
	}

	function touches(e: KeyboardEvent) {
		if (!visite.galerie || visite.menu || visite.panneau || e.ctrlKey || e.metaKey || e.altKey) return;
		const el = e.target as HTMLElement | null;
		if (el?.closest('input, textarea, select, [contenteditable]')) return;
		if (fiche) return;
		const pas = e.key === 'ArrowDown' || e.key === 'ArrowUp' ? 220 : innerHeight * 0.9;
		if (e.key === 'ArrowDown' || e.key === 'ArrowRight' || e.key === 'PageDown' || (e.key === ' ' && el?.tagName !== 'BUTTON')) {
			pousser(pas);
			e.preventDefault();
		} else if (e.key === 'ArrowUp' || e.key === 'ArrowLeft' || e.key === 'PageUp') {
			pousser(-pas);
			e.preventDefault();
		} else if (e.key === 'Home') allerA(0);
		else if (e.key === 'End') allerA(1);
	}

	onMount(() => {
		etroit = innerWidth < 760;
		document.documentElement.classList.add('en-galerie');
		// On reprend à l'époque où l'on était dans la page à lire.
		const i = ERES.findIndex((e) => e.id === visite.ere);
		if (scrollY > innerHeight * 0.6 && i >= 0) {
			const v = DEBUT + (i + 0.08) * PART;
			u = cible = v;
		}
		let fini = false;
		import('../monde/scene')
			.then(({ creerMonde }) => creerMonde(toile, { etroit, saisie: visite.saisie }))
			.then((m) => {
				if (fini) return m.detruire();
				monde = m;
				mesurer();
				pret = true;
			})
			.catch(() => (echec = true));
		boucle = requestAnimationFrame(dessiner);
		racine.focus({ preventScroll: true });
		return () => {
			fini = true;
			cancelAnimationFrame(boucle);
			monde?.detruire();
			monde = null;
			document.documentElement.classList.remove('en-galerie');
		};
	});

	// Sans WebGL, on lit la page.
	$effect(() => {
		if (echec) visite.galerie = false;
	});

	// Le plan du musée et le rail demandent une salle : la fiche ouverte se range, la caméra y va.
	$effect(() => {
		const c = visite.cible3d;
		if (c && racine) {
			fiche = null;
			versSalle(c.salle - 1);
		}
	});

	// Le monde montre les époques dont un souvenir reste abîmé.
	$effect(() => {
		const abimees = ERES.map((e) => ANOMALIES.some((a) => a.ere === e.id && !visite.estRepare(a.id)));
		if (pret && monde) monde.abimer(abimees);
	});
</script>

<svelte:window onresize={mesurer} onkeydown={touches} />

<!-- svelte-ignore a11y_no_noninteractive_tabindex -->
<div
	class="monde3d"
	class:etroit
	class:pret
	bind:this={racine}
	onwheel={molette}
	ontouchstart={toucheDebut}
	ontouchmove={toucheBouge}
	onpointermove={pointe}
	tabindex="0"
	role="region"
	aria-label="Le musée en trois dimensions : faites défiler pour avancer"
>
	<canvas bind:this={toile} aria-hidden="true"></canvas>

	{#if en2d}
		<div class="plan2d" inert={fiche !== null}>
			<Scene2006
				p={p2d}
				de={premiere.de}
				a={premiere.a}
				nom={premiere.nom}
				reel={premiere.reel}
				mot={salle === 0 ? ecrit : soignerTexte(premiere.entree)}
				souvenirs={souvenirs2d}
				ouvrir={ouvrir}
				calme={visite.calme}
				{etroit}
			/>
		</div>
	{/if}

	<div class="hud" inert={fiche !== null}>
		{#if salle < 0}
			<div class="accueil">
				<p class="sur">Le musée des réussites de l’Humanité, 2006 → 2046</p>
				<h2>Mémoire vive</h2>
				<p class="lore">
					Pingu revient de 2046. Il a vu une Humanité qui vit bien, avec peu. Avant de tout oublier, il vous emmène
					dans sa mémoire. La petite lumière qui le suit, c’est Frugal.
				</p>
				<p class="indice"><span aria-hidden="true">↓</span> Faites défiler pour le suivre</p>
				<a class="vers-histoire" href="/histoire">Lire son histoire</a>
			</div>
		{:else if ere && !auBout && salle !== 0}
			{#key ere.id}
				<section class="recit e-{ere.id}" aria-live="polite">
					<p class="annees">{ere.de} → {ere.a}</p>
					<h2>{ere.nom}</h2>
					<p class="statut">{ere.reel ? 'Faits réels, sourcés' : 'Fiction : ce futur reste à faire'}</p>
					<p class="mot"><span class="qui">Pingu</span> {ecrit}</p>
					<ul class="souvenirs" aria-label="Souvenirs de cette époque">
						{#each souvenirs as o (o.id)}
							<li>
								<button data-fiche={o.id} aria-haspopup="dialog" onclick={() => ouvrir(o.id)}>
									<span class="an">{o.annee}</span>
									<span class="titre">{o.titre}</span>
								</button>
							</li>
						{/each}
					</ul>
				</section>
			{/key}
		{:else if auBout && avantTwist}
			<div class="bout">
				<p class="sur">Au bout de la mémoire</p>
				<h2>L’IA obscure</h2>
				<p class="lore">
					C’est elle qui a envoyé Pingu. Frugal la regarde, et quelque chose lui semble familier.
				</p>
				<p class="indice"><span aria-hidden="true">↓</span> Continuez à défiler</p>
			</div>
		{:else if twist}
			<div class="bout twist" aria-live="polite">
				<p class="sur">Frugal, vingt ans plus tard</p>
				<h2 aria-label={PHRASE}>{phrase}<span class="curseur" aria-hidden="true"></span></h2>
				<p class="lore">
					Ces yeux sont les siens. L’IA obscure, c’est Frugal : la petite graine de quelques kilo-octets a grandi
					avec tout ce qu’on lui a appris. C’est elle qui a envoyé Pingu, pour que ce futur arrive.
				</p>
				<button class="aller" onclick={() => sortir('denouement')}>Voir le dénouement</button>
			</div>
		{/if}

		<nav class="rail" class:sur-barre={en2d} aria-label="Époques">
			{#each ERES as e, i (e.id)}
				<button
					class:ici={i === salle}
					class:fiction={!e.reel}
					aria-current={i === salle ? 'location' : undefined}
					aria-label="{e.de} à {e.a}, {e.nom}"
					onclick={() => versSalle(i)}
				>
					{e.de}
				</button>
			{/each}
		</nav>

		<div class="liens">
			<button onclick={revoirIntro}>Revoir l’ouverture</button>
			<button onclick={() => sortir(ere ? `salle-${ere.salle}` : 'entree')}>Version texte</button>
		</div>

		{#if !pret}
			<p class="charge" role="status">La mémoire de Pingu se charge…</p>
		{/if}
	</div>

	{#if fiche}
		<FicheMonde id={fiche} onaller={(id) => (fiche = id)} onfermer={fermer} />
	{/if}
</div>

<style>
	.monde3d {
		position: fixed;
		inset: 0;
		z-index: 20;
		overflow: hidden;
		touch-action: none;
		outline: none;
		color: #f4f1ea;
		background: #070b18;
	}
	.monde3d::-webkit-scrollbar {
		display: none;
	}
	canvas {
		position: fixed;
		inset: 0;
		width: 100vw;
		height: 100vh;
		height: 100dvh;
		display: block;
		opacity: 0;
		transition: opacity 1.2s ease;
	}
	.pret canvas {
		opacity: 1;
	}
	.course {
		pointer-events: none;
	}
	.plan2d {
		position: fixed;
		inset: 0;
	}
	.rail.sur-barre {
		bottom: calc(2.6rem + env(safe-area-inset-bottom, 0px));
	}
	.hud {
		position: fixed;
		inset: 0;
		pointer-events: none;
		font-family: var(--f-guide);
	}
	.hud a,
	.hud button {
		pointer-events: auto;
	}

	/* --- L'accueil et le bout du voyage --- */
	.accueil,
	/* Fin : le texte se range en bas à gauche, le nuage et Pingu gardent le centre. */
	.bout {
		position: absolute;
		inset: 0;
		display: grid;
		align-content: end;
		justify-content: start;
		justify-items: start;
		text-align: left;
		padding: 0 1.5rem calc(7rem + env(safe-area-inset-bottom, 0px)) clamp(1.5rem, 5vw, 4.5rem) !important;
		animation: apparait 1.4s ease both;
	}
	.bout .lore {
		max-width: 26rem;
	}
	.twist {
		animation: apparait 1.8s ease both;
	}
	.twist h2 {
		font-size: clamp(2.2rem, 4.6vw, 4.2rem);
		color: #ffd9a0;
		text-shadow: 0 0 28px rgba(242, 178, 92, 0.55);
		min-height: 1em;
	}
	.twist .sur {
		letter-spacing: 0.02em;
	}
	.twist .curseur {
		display: inline-block;
		width: 0.06em;
		height: 0.8em;
		margin-left: 0.06em;
		background: #ffd9a0;
		vertical-align: -0.05em;
		opacity: 0.7;
	}
	.sur {
		margin: 0;
		color: var(--ambre, #f2b25c);
		font-size: 1rem;
	}
	.bout h2 {
		margin: 0.3rem 0 0.8rem;
		font-family: var(--f-aube);
		font-weight: 200;
		font-size: clamp(2.6rem, 6vw, 5.2rem);
		line-height: 0.95;
		letter-spacing: -0.04em;
	}
	.accueil h2 {
		margin: 0.3rem 0 1rem;
		font-family: var(--f-aube);
		font-weight: 200;
		font-size: clamp(3.2rem, 11vw, 9rem);
		line-height: 0.95;
		letter-spacing: -0.04em;
	}
	.lore {
		max-width: 34rem;
		margin: 0;
		font-size: 1.12rem;
		line-height: 1.55;
		color: #d9d6cf;
		text-shadow: 0 1px 18px rgba(4, 6, 14, 0.8);
	}
	.vers-histoire {
		margin-top: 1rem;
		padding: 0.6rem 1rem;
		color: var(--ambre, #f2b25c);
		font-size: 0.95rem;
		text-decoration: underline;
		text-underline-offset: 0.25em;
	}
	.indice {
		margin-top: 2.4rem;
		font-size: 0.95rem;
		color: #b9b6c4;
	}
	.indice span {
		display: inline-block;
		animation: descend 1.8s ease-in-out infinite;
	}
	.aller {
		margin-top: 1.6rem;
		min-height: 3rem;
		padding: 0 1.4rem;
		border: 0;
		border-radius: 4px;
		background: var(--ambre, #f2b25c);
		color: #1a1206;
		font: inherit;
		font-weight: 700;
		font-size: 1.05rem;
	}

	/* --- Le récit d'une époque : chacun dans sa matière --- */
	.recit {
		position: absolute;
		left: calc(1.25rem + env(safe-area-inset-left, 0px));
		bottom: calc(5.5rem + env(safe-area-inset-bottom, 0px));
		width: min(26rem, calc(100vw - 2.5rem));
		max-height: calc(100vh - 11rem);
		overflow: auto;
		pointer-events: auto;
		padding: 1.3rem 1.4rem 1.1rem;
		background: var(--fond-r, rgba(9, 12, 24, 0.82));
		color: var(--encre-r, #f4f1ea);
		border-radius: var(--rayon-r, 10px);
		box-shadow: 0 18px 50px rgba(0, 0, 0, 0.28);
		-webkit-backdrop-filter: blur(10px);
		backdrop-filter: blur(10px);
		animation: entre 0.7s cubic-bezier(0.2, 0.8, 0.2, 1) both;
	}
	.annees {
		margin: 0;
		font-family: var(--police-r, var(--f-aube));
		font-size: 2.4rem;
		line-height: 1;
		letter-spacing: -0.02em;
	}
	.recit h2 {
		margin: 0.35rem 0 0.2rem;
		font-family: var(--police-r, var(--f-guide));
		font-size: 1.5rem;
		font-weight: 600;
	}
	.statut {
		margin: 0 0 0.9rem;
		font-size: 0.85rem;
		opacity: 0.75;
	}
	.mot {
		margin: 0 0 1rem;
		min-height: 4.5em;
		font-family: var(--f-main);
		font-size: 1.05rem;
		line-height: 1.45;
	}
	.qui {
		display: inline-block;
		margin-right: 0.3rem;
		padding: 0 0.4rem;
		border-radius: 3px;
		background: var(--vif-r, #f2b25c);
		color: var(--sur-vif-r, #1a1206);
		font-family: var(--f-guide);
		font-size: 0.78rem;
		font-weight: 700;
		vertical-align: 0.15em;
	}
	.souvenirs {
		list-style: none;
		margin: 0;
		padding: 0;
		display: grid;
		gap: 0.2rem;
	}
	.souvenirs button {
		display: flex;
		gap: 0.7rem;
		align-items: baseline;
		width: 100%;
		min-height: 2.6rem;
		padding: 0.45rem 0.6rem;
		background: none;
		border: 0;
		border-radius: calc(var(--rayon-r, 10px) * 0.6);
		color: inherit;
		font: inherit;
		text-align: left;
	}
	.souvenirs button:hover,
	.souvenirs button:focus-visible {
		background: color-mix(in srgb, var(--vif-r, #f2b25c) 22%, transparent);
	}
	.souvenirs .an {
		flex: none;
		font-weight: 700;
		color: var(--vif-r, #f2b25c);
	}
	.souvenirs .titre {
		text-decoration: underline;
		text-decoration-color: color-mix(in srgb, currentColor 35%, transparent);
		text-underline-offset: 0.2em;
	}

	/* Chaque époque garde la matière de son web. */
	.e-e2006 {
		--fond-r: linear-gradient(#ffffff, #dff2ff);
		--encre-r: #0d3f7a;
		--vif-r: #5cb615;
		--sur-vif-r: #fff;
		--rayon-r: 18px;
		--police-r: Tahoma, Verdana, sans-serif;
		box-shadow: inset 0 1px 0 #fff, 0 12px 40px rgba(13, 63, 122, 0.3);
	}
	.e-e2010 {
		--fond-r: #f6efdc;
		--encre-r: #3b2a1a;
		--vif-r: #a8281e;
		--sur-vif-r: #fff;
		--rayon-r: 6px;
		--police-r: 'Lobster', cursive;
		outline: 2px dashed rgba(90, 61, 37, 0.45);
		outline-offset: -8px;
	}
	.e-e2014 {
		--fond-r: #ffffff;
		--encre-r: #1d2b33;
		--vif-r: #c9412e;
		--sur-vif-r: #fff;
		--rayon-r: 0px;
		--police-r: 'Lato', sans-serif;
		box-shadow: 14px 14px 0 rgba(13, 124, 113, 0.35);
		-webkit-backdrop-filter: none;
		backdrop-filter: none;
	}
	.e-e2018 {
		--fond-r: rgba(27, 30, 37, 0.92);
		--encre-r: #eceef4;
		--vif-r: #8c96ff;
		--rayon-r: 26px;
		--police-r: 'Poppins', sans-serif;
	}
	.e-e2022 {
		--fond-r: #f1ede2;
		--encre-r: #1b1b1f;
		--vif-r: #d9f26a;
		--rayon-r: 28px;
		--police-r: 'Instrument Serif', Georgia, serif;
	}
	.e-e2022 .souvenirs .an {
		color: #5d6b0c;
	}
	/* 2027 : l'éblouissement, un écran de verre lumineux qui en fait trop. */
	.e-e2027 {
		--fond-r: linear-gradient(160deg, rgba(10, 40, 70, 0.78), rgba(4, 18, 36, 0.86));
		--encre-r: #e8fbff;
		--vif-r: #7cf7ff;
		--sur-vif-r: #04121f;
		--rayon-r: 16px;
		--police-r: 'Poppins', sans-serif;
		border: 1px solid rgba(124, 247, 255, 0.55);
		box-shadow:
			0 0 0 1px rgba(124, 247, 255, 0.15),
			0 0 40px rgba(60, 200, 255, 0.35);
	}
	.e-e2034 {
		--fond-r: rgba(18, 15, 13, 0.9);
		--encre-r: #f2b25c;
		--vif-r: #f2b25c;
		--rayon-r: 4px;
		--police-r: var(--f-terminal);
		border: 1px solid rgba(242, 178, 92, 0.4);
		box-shadow: none;
	}
	.e-e2034 .annees {
		font-size: 3rem;
	}
	.e-e2042 {
		--fond-r: rgba(10, 11, 20, 0.6);
		--encre-r: #fff1e8;
		--vif-r: #ff8f7a;
		--rayon-r: 0px;
		--police-r: var(--f-aube);
	}
	.e-e2042 .annees {
		font-weight: 200;
	}

	/* --- Le rail des époques et les liens --- */
	.rail {
		position: absolute;
		left: 50%;
		bottom: calc(1rem + env(safe-area-inset-bottom, 0px));
		transform: translateX(-50%);
		display: flex;
		gap: 0.1rem;
		padding: 0.3rem;
		background: rgba(7, 11, 24, 0.78);
		border-radius: 999px;
		-webkit-backdrop-filter: blur(8px);
		backdrop-filter: blur(8px);
	}
	.rail button {
		min-width: 2.9rem;
		min-height: 2.2rem;
		padding: 0 0.35rem;
		background: none;
		border: 0;
		border-radius: 999px;
		color: #c9c6d2;
		font-family: var(--f-terminal);
		font-size: 1.1rem;
	}
	.rail button.fiction {
		color: #f2c48a;
	}
	.rail button:hover {
		color: #fff;
	}
	.rail button.ici {
		background: #f4f1ea;
		color: #0b1020;
	}
	.liens {
		position: absolute;
		top: calc(0.9rem + env(safe-area-inset-top, 0px));
		left: calc(1rem + env(safe-area-inset-left, 0px));
		display: flex;
		gap: 0.4rem;
	}
	.liens button {
		min-height: 2.6rem;
		padding: 0 0.9rem;
		background: rgba(7, 11, 24, 0.72);
		border: 1px solid rgba(244, 241, 234, 0.2);
		border-radius: 999px;
		color: #f4f1ea;
		font: inherit;
		font-size: 0.9rem;
		font-weight: 600;
	}
	.liens button:hover {
		border-color: var(--ambre, #f2b25c);
	}
	.charge {
		position: absolute;
		left: 50%;
		top: 60%;
		transform: translateX(-50%);
		color: #b9b6c4;
	}

	/* --- Téléphone : le récit passe en haut, plus court --- */
	.etroit .recit {
		top: calc(4.4rem + env(safe-area-inset-top, 0px));
		bottom: auto;
		left: 0.75rem;
		width: calc(100vw - 1.5rem);
		max-height: 36vh;
		padding: 0.9rem 1rem 0.7rem;
	}
	.etroit .bout {
		justify-content: center;
		justify-items: center;
		text-align: center;
		padding: 0 1.25rem calc(13rem + env(safe-area-inset-bottom, 0px)) !important;
	}
	.etroit .annees {
		font-size: 1.7rem;
	}
	.etroit .recit h2 {
		font-size: 1.2rem;
	}
	.etroit .mot {
		min-height: 0;
		font-size: 0.95rem;
	}
	.etroit .rail {
		left: 0.75rem;
		right: 0.75rem;
		transform: none;
		bottom: calc(5.2rem + env(safe-area-inset-bottom, 0px));
		justify-content: space-between;
	}
	.etroit .rail button {
		min-width: 0;
		flex: 1;
		font-size: 0.95rem;
	}
	.etroit .liens {
		top: auto;
		bottom: calc(8.6rem + env(safe-area-inset-bottom, 0px));
		left: 0.75rem;
	}
	.etroit .liens button {
		min-height: 2.3rem;
		font-size: 0.82rem;
	}

	@keyframes entre {
		from {
			opacity: 0;
			transform: translateY(14px);
		}
	}
	@keyframes apparait {
		from {
			opacity: 0;
		}
	}
	@keyframes descend {
		50% {
			transform: translateY(5px);
		}
	}
</style>
