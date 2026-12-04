<script lang="ts">
	// Le grand couloir en 3D : on avance en perspective, les œuvres sont posées de part et d'autre,
	// chaque salle a ses murs, son sol et sa porte. Cliquer un tableau fait entrer dans la salle,
	// où la fiche complète, la loupe et le jeu attendent. La page à lire reste intacte dessous.
	import { onMount, tick } from 'svelte';
	import { ERES } from '../donnees/eres';
	import { OEUVRES } from '../donnees/oeuvres';
	import { visite } from '../etat.svelte';
	import Pingu from '../pingu/Pingu.svelte';
	import type { EreId } from '../types';
	import Visuel from './Visuel.svelte';

	let { onposition }: { onposition?: (ere: number) => void } = $props();

	/** Distance parcourue dans le couloir pour un pixel de défilement. */
	const ALLURE = 1.5;
	/** Au-delà, la brume cache tout. */
	const LOIN = 3900;
	// Sols et murs sont peints en petit puis agrandis : quatre fois moins de large et de long, seize fois moins de mémoire graphique.
	const K = 4;

	type Cote = -1 | 0 | 1;
	interface Objet {
		cle: string;
		genre: 'titre' | 'recit' | 'porte' | 'enseigne' | 'mot' | 'tableau' | 'fin';
		pos: number;
		cote: Cote;
		ere?: (typeof ERES)[number];
		texte?: string;
		oeuvre?: (typeof OEUVRES)[number];
	}
	interface Troncon {
		id: EreId | 'seuil' | 'fin';
		debut: number;
		longueur: number;
	}

	const RECIT = [
		'Pingu, un pingouin d’une base en Antarctique, a tapé n’importe quoi dans le prompt d’une IA obscure. Elle l’a envoyé en 2046. Il y a vu une Humanité qui vit bien, avec peu.',
		'Elle l’a renvoyé chez lui avec une graine, Frugal, une IA minuscule qui marche sans réseau, et une phrase : « Montre-leur. S’ils ne rêvent pas de ce futur, il n’arrivera pas. »',
		'Depuis, il oublie. Il a construit ce couloir cette nuit, avant de tout perdre. Dans chaque salle, un de ses souvenirs s’est abîmé.'
	];

	// Le plan du couloir, calculé une fois : tout est posé le long d'un seul axe.
	const objets: Objet[] = [];
	const troncons: Troncon[] = [];
	const portes: number[] = [];
	let z = 0;
	objets.push({ cle: 'titre', genre: 'titre', pos: 1050, cote: 0 });
	RECIT.forEach((texte, i) =>
		objets.push({ cle: `recit-${i}`, genre: 'recit', pos: 1900 + i * 760, cote: i % 2 ? 1 : -1, texte })
	);
	z = 1900 + RECIT.length * 760 + 300;
	troncons.push({ id: 'seuil', debut: -1600, longueur: z + 1600 });
	for (const ere of ERES) {
		const debut = z;
		portes.push(debut);
		objets.push({ cle: `porte-${ere.id}`, genre: 'porte', pos: debut, cote: 0, ere });
		objets.push({ cle: `enseigne-${ere.id}`, genre: 'enseigne', pos: debut + 40, cote: 0, ere });
		objets.push({ cle: `mot-${ere.id}`, genre: 'mot', pos: debut + 620, cote: 1, ere, texte: ere.entree });
		const fiches = OEUVRES.filter((o) => o.ere === ere.id);
		fiches.forEach((oeuvre, k) =>
			objets.push({
				cle: oeuvre.id,
				genre: 'tableau',
				pos: debut + 1350 + k * 820,
				cote: k % 2 ? 1 : -1,
				ere,
				oeuvre
			})
		);
		z = debut + 1350 + fiches.length * 820 + 380;
		troncons.push({ id: ere.id, debut, longueur: z - debut });
	}
	const FIN = z + 900;
	objets.push({ cle: 'fin', genre: 'fin', pos: FIN, cote: 0 });
	troncons.push({ id: 'fin', debut: z, longueur: 1500 });
	const CAMERA_MAX = FIN - 640;

	let racine: HTMLElement;
	let monde: HTMLElement;
	let camera: HTMLElement;
	let voile: HTMLElement;
	let nuit: HTMLElement;
	let hauteur = $state(800);
	let etroit = $state(false);
	let salle = $state(-1);
	let devantSalle = $state(-1);
	let passe = $state(false);

	// Écarts latéraux et angles : sur un écran étroit, les tableaux se resserrent vers l'axe.
	const ecart = $derived(etroit ? 150 : 440);
	const angle = $derived(etroit ? 20 : 34);
	const mur = $derived(etroit ? 430 : 900);

	let cam = 0;
	let cible = 0;
	let regardX = 0;
	let regardY = 0;
	let visX = 0;
	let visY = 0;
	let elan = 0;
	let boucle = 0;
	const elements = new Map<string, HTMLElement>();
	const pans = new Map<number, HTMLElement>();

	function inscrire(el: HTMLElement, cle: string) {
		elements.set(cle, el);
		return { destroy: () => elements.delete(cle) };
	}
	function inscrirePan(el: HTMLElement, i: number) {
		pans.set(i, el);
		return { destroy: () => pans.delete(i) };
	}

	function place(o: Objet) {
		const x = o.cote * (o.genre === 'mot' ? ecart * 0.82 : ecart);
		const tourne = o.cote * -angle;
		const y = o.genre === 'titre' ? -40 : o.genre === 'enseigne' ? -285 : o.genre === 'porte' ? -120 : 50;
		return `translate3d(calc(-50% + ${x}px), calc(-50% + ${y}px), ${-o.pos}px) rotateY(${tourne}deg)`;
	}

	function dessiner() {
		if (!monde) return;
		const calme = visite.calme;
		cam += (cible - cam) * (calme ? 1 : 0.11);
		visX += (regardX - visX) * (calme ? 1 : 0.07);
		visY += (regardY - visY) * (calme ? 1 : 0.07);
		const pas = calme ? 0 : Math.sin(cam / 150) * 5;
		camera.style.transform = `rotateX(${(-visY * 2.2).toFixed(3)}deg) rotateY(${(visX * 3.4).toFixed(3)}deg)`;
		monde.style.transform = `translate3d(0, ${pas.toFixed(2)}px, ${(cam + elan).toFixed(1)}px)`;

		for (const o of objets) {
			const el = elements.get(o.cle);
			if (!el) continue;
			const d = o.pos - cam - elan;
			const devant = o.genre === 'porte' ? d > -700 : d > -140;
			// Les textes à lire ne se montrent que de près : de loin, ils brouilleraient ce qui est devant eux.
			const portee = o.genre === 'recit' || o.genre === 'mot' ? 1900 : LOIN;
			if (!devant || d > portee) {
				if (el.style.visibility !== 'hidden') el.style.visibility = 'hidden';
				continue;
			}
			if (el.style.visibility !== 'visible') el.style.visibility = 'visible';
			const brume = Math.min(1, (portee - d) / (portee === LOIN ? 1700 : 500));
			const pres = o.genre === 'porte' ? 1 : Math.min(1, Math.max(0, (d + 140) / 260));
			el.style.opacity = (brume * pres).toFixed(3);
		}
		troncons.forEach((t, i) => {
			const el = pans.get(i);
			if (!el) return;
			const vu = t.debut + t.longueur > cam - 900 && t.debut < cam + LOIN;
			const v = vu ? 'visible' : 'hidden';
			if (el.style.visibility !== v) el.style.visibility = v;
		});

		// L'entrée est de nuit ; le ciel de la première salle se lève en approchant de sa porte.
		if (nuit) nuit.style.opacity = Math.min(1, Math.max(0, (portes[0] - 500 - cam) / 1400)).toFixed(3);

		// Où en est-on : la salle en cours, et une position continue pour le fond animé.
		let n = -1;
		for (let i = 0; i < portes.length; i++) if (cam + 320 >= portes[i]) n = i;
		if (n !== salle) salle = n;
		let m = -1;
		for (let i = 0; i < portes.length; i++) if (cam + 1700 >= portes[i]) m = i;
		if (m !== devantSalle) devantSalle = m;
		const sousPorte = n >= 0 && n < portes.length - 1 ? portes[n + 1] - 700 : Infinity;
		const glisse = n < 0 ? 0 : n + Math.min(1, Math.max(0, (cam - sousPorte) / 700));
		onposition?.(Math.min(7, glisse));
		const p = cam > 40;
		if (p !== passe) passe = p;

		if (Math.abs(cible - cam) > 0.4 || Math.abs(regardX - visX) > 0.002 || Math.abs(regardY - visY) > 0.002 || elan)
			boucle = requestAnimationFrame(dessiner);
		else boucle = 0;
	}
	function relancer() {
		if (!boucle) boucle = requestAnimationFrame(dessiner);
	}

	function defile() {
		cible = Math.min(CAMERA_MAX, racine.scrollTop * ALLURE);
		relancer();
	}
	function pointe(e: PointerEvent) {
		if (e.pointerType === 'touch' || visite.calme) return;
		regardX = (e.clientX / innerWidth) * 2 - 1;
		regardY = (e.clientY / innerHeight) * 2 - 1;
		relancer();
	}
	function mesurer() {
		hauteur = innerHeight;
		etroit = innerWidth < 760;
		relancer();
	}

	function allerVers(pos: number, doux = true) {
		racine.scrollTo({ top: Math.max(0, pos) / ALLURE, behavior: doux && !visite.calme ? 'smooth' : 'auto' });
	}
	function versSalle(i: number) {
		allerVers(portes[i] - 420);
	}

	/** Quitte le couloir par un tableau, une porte ou le bouton : la page à lire s'ouvre au bon endroit. */
	async function sortir(ancre: string, depuis?: Objet) {
		if (!visite.calme && depuis) {
			// On fonce vers le tableau, le voile prend la couleur de la salle, et on est dedans.
			voile.classList.add('monte');
			const depart = performance.now();
			const vise = Math.max(0, depuis.pos - cam - 120);
			await new Promise<void>((fini) => {
				const pousse = (t: number) => {
					const k = Math.min(1, (t - depart) / 420);
					elan = vise * k * k;
					relancer();
					if (k < 1) requestAnimationFrame(pousse);
					else fini();
				};
				requestAnimationFrame(pousse);
			});
		}
		visite.galerie = false;
		await tick();
		elan = 0;
		voile?.classList.remove('monte');
		const el = document.getElementById(ancre);
		if (el) {
			el.scrollIntoView({ behavior: 'auto', block: 'start' });
			const titre = el.querySelector<HTMLElement>('h1, h2, h3') ?? el;
			if (!titre.hasAttribute('tabindex')) titre.setAttribute('tabindex', '-1');
			titre.focus({ preventScroll: true });
		}
	}

	function touches(e: KeyboardEvent) {
		if (!visite.galerie || visite.menu || visite.panneau || e.ctrlKey || e.metaKey || e.altKey) return;
		const el = e.target as HTMLElement | null;
		if (el?.closest('input, textarea, select, [contenteditable]')) return;
		const pas = e.key === 'ArrowDown' || e.key === 'ArrowUp' ? 160 : innerHeight * 0.8;
		if (e.key === 'ArrowDown' || e.key === 'PageDown' || (e.key === ' ' && el?.tagName !== 'BUTTON')) {
			racine.scrollBy({ top: pas, behavior: visite.calme ? 'auto' : 'smooth' });
			e.preventDefault();
		} else if (e.key === 'ArrowUp' || e.key === 'PageUp') {
			racine.scrollBy({ top: -pas, behavior: visite.calme ? 'auto' : 'smooth' });
			e.preventDefault();
		} else if (e.key === 'Home') allerVers(0);
		else if (e.key === 'End') allerVers(CAMERA_MAX);
	}

	// Au clavier, le tableau qui reçoit le focus vient se placer devant le visiteur.
	function approcher(o: Objet) {
		if (Math.abs(o.pos - 560 - cible) > 500) allerVers(o.pos - 560);
	}

	onMount(() => {
		mesurer();
		// On reprend à la salle où l'on était dans la page à lire.
		const i = ERES.findIndex((e) => e.id === visite.ere);
		if (scrollY > innerHeight * 0.6 && i >= 0) {
			racine.scrollTop = (portes[i] - 420) / ALLURE;
			cam = cible = portes[i] - 420;
		}
		else if (!visite.calme) cam = -900;
		document.documentElement.classList.add('en-galerie');
		relancer();
		racine.focus({ preventScroll: true });
		return () => {
			cancelAnimationFrame(boucle);
			document.documentElement.classList.remove('en-galerie');
		};
	});

	// Le plan du musée et le rail demandent une salle : la caméra y va.
	$effect(() => {
		const c = visite.cible3d;
		if (c && racine) versSalle(c.salle - 1);
	});

	const ereCourante = $derived(salle >= 0 ? ERES[salle] : null);
</script>

<svelte:window onresize={mesurer} onkeydown={touches} />

<!-- svelte-ignore a11y_no_noninteractive_tabindex -->
<div
	class="galerie"
	class:etroit
	class:calme={visite.calme}
	bind:this={racine}
	onscroll={defile}
	onpointermove={pointe}
	tabindex="0"
	role="region"
	aria-label="Le couloir du musée, en trois dimensions"
>
	<div class="course" style:height="{CAMERA_MAX / ALLURE + hauteur}px">
		<div class="vue">
			<div class="nuit" bind:this={nuit} aria-hidden="true"></div>
			<div class="camera" bind:this={camera}>
				<div class="monde" bind:this={monde}>
					{#each troncons as t, i (t.id)}
						<div class="pan e-{t.id}" use:inscrirePan={i}>
							<div
								class="sol"
								style:width="{(mur * 2) / K}px"
								style:height="{t.longueur / K}px"
								style:transform="translate3d(-50%, 330px, {-t.debut}px) rotateX(-90deg) scale({K})"
							></div>
							<div
								class="plafond"
								style:width="{(mur * 2) / K}px"
								style:height="{t.longueur / K}px"
								style:transform="translate3d(-50%, -570px, {-t.debut}px) rotateX(-90deg) scale({K})"
							></div>
							<div
								class="mur"
								style:width="{t.longueur / K}px"
								style:height="{900 / K}px"
								style:transform="translate3d({-mur}px, -570px, {-t.debut}px) rotateY(90deg) scale({K})"
							></div>
							<div
								class="mur"
								style:width="{t.longueur / K}px"
								style:height="{900 / K}px"
								style:transform="translate3d({mur}px, -570px, {-t.debut}px) rotateY(90deg) scale({K})"
							></div>
						</div>
					{/each}

					{#each objets as o (o.cle)}
						{#if o.genre === 'titre'}
							<div class="objet titre" use:inscrire={o.cle} style:transform={place(o)}>
								<p class="sur">Le musée des réussites de l’Humanité, 2006 → 2046</p>
								<h2>Mémoire vive</h2>
								<p class="consigne">Faites défiler pour avancer dans le couloir.</p>
							</div>
						{:else if o.genre === 'recit'}
							<div class="objet recit" use:inscrire={o.cle} style:transform={place(o)}>
								{#if o.cle === 'recit-0'}<Pingu humeur="content" taille={96} calme />{/if}
								<p>{o.texte}</p>
							</div>
						{:else if o.genre === 'porte' && o.ere}
							<div
								class="objet porte e-{o.ere.id}"
								use:inscrire={o.cle}
								style:transform={place(o)}
								style:width="{mur * 2}px"
								aria-hidden="true"
							></div>
						{:else if o.genre === 'enseigne' && o.ere}
							<div class="objet enseigne e-{o.ere.id}" use:inscrire={o.cle} style:transform={place(o)}>
								<p class="rang">Salle {o.ere.salle} sur 8 · {o.ere.reel ? 'faits réels, sourcés' : 'souvenirs du futur'}</p>
								<p class="ans">{o.ere.de} → {o.ere.a}</p>
								<h3>{o.ere.nom}</h3>
							</div>
						{:else if o.genre === 'mot' && o.ere}
							<div class="objet mot" use:inscrire={o.cle} style:transform={place(o)}>
								<Pingu humeur={o.ere.reel ? 'content' : 'nostalgique'} taille={84} calme />
								<p>{o.texte}</p>
							</div>
						{:else if o.genre === 'tableau' && o.oeuvre && o.ere}
							<button
								class="objet tableau e-{o.ere.id}"
								use:inscrire={o.cle}
								style:transform={place(o)}
								onclick={() => sortir(o.oeuvre!.id, o)}
								onfocus={() => approcher(o)}
							>
								<span class="toile"><Visuel cle={o.oeuvre.id} trace calme /></span>
								<span class="an">{o.oeuvre.annee}</span>
								<span class="nom">{o.oeuvre.titre}</span>
								<span class="entrer">Entrer dans la salle</span>
							</button>
						{:else if o.genre === 'fin'}
							<div class="objet fin" use:inscrire={o.cle} style:transform={place(o)}>
								<p class="sur">Au bout du couloir</p>
								<h3>Le portrait</h3>
								<p>L’IA obscure, peinte de mémoire par Pingu. Chaque souvenir réparé lève un peu son voile.</p>
								<button onclick={() => sortir('denouement')}>Aller devant le portrait</button>
							</div>
						{/if}
					{/each}
				</div>
			</div>

			<div class="brume e-{devantSalle >= 0 ? ERES[devantSalle].id : 'seuil'}" aria-hidden="true"></div>
			<div class="voile e-{ereCourante?.id ?? 'seuil'}" bind:this={voile} aria-hidden="true"></div>

			<div class="repere" class:passe>
				<nav class="salles" aria-label="Salles du couloir">
					{#each ERES as e, i (e.id)}
						<button
							class:ici={i === salle}
							aria-current={i === salle ? 'location' : undefined}
							aria-label="Salle {e.salle}, {e.de} à {e.a}, {e.nom}"
							onclick={() => versSalle(i)}
						>
							<span>{e.de}</span>
						</button>
					{/each}
				</nav>
				<p class="ou" aria-live="polite">
					{#if ereCourante}
						Salle {ereCourante.salle} · {ereCourante.nom}
					{:else}
						L’entrée
					{/if}
				</p>
				<button class="lire" onclick={() => sortir(ereCourante ? `salle-${ereCourante.salle}` : 'entree')}>
					Lire cette salle en page
				</button>
			</div>
		</div>
	</div>
</div>

<style>
	.galerie {
		position: fixed;
		inset: 0;
		z-index: 20;
		overflow-y: auto;
		overflow-x: hidden;
		overscroll-behavior: contain;
		scrollbar-width: none;
		outline: none;
		color: var(--banquise);
	}
	.galerie::-webkit-scrollbar {
		display: none;
	}
	.vue {
		position: sticky;
		top: 0;
		height: 100svh;
		overflow: hidden;
		perspective: 900px;
		perspective-origin: 50% 46%;
	}
	.camera,
	.monde,
	.pan {
		position: absolute;
		inset: 0;
		transform-style: preserve-3d;
		/* Ces plans n'ont pas de matière : sans cela, ils arrêtent les clics avant les tableaux. */
		pointer-events: none;
	}
	.tableau,
	.fin button {
		pointer-events: auto;
	}
	.monde {
		will-change: transform;
	}
	.objet,
	.sol,
	.plafond,
	.mur {
		position: absolute;
		left: 50%;
		top: 50%;
	}
	.objet {
		visibility: hidden;
		backface-visibility: hidden;
	}

	/* --- Les époques : chaque tronçon a sa matière, comme dans la page --- */
	.e-seuil,
	.e-fin {
		--paroi: #0b1020;
		--plancher: #070b18;
		--trait: rgba(142, 166, 238, 0.28);
		--carte: #121a30;
		--encre: #f1eee8;
		--vif: #f2b25c;
	}
	.e-e2006 {
		--brume: rgba(196, 236, 255, 0.82);
		--paroi: linear-gradient(#bfeaff, #4aa6e8 46%, #1f6fd0 47%, #6fc3f2);
		--plancher: linear-gradient(90deg, #d8f3ff, #ffffff 50%, #d8f3ff);
		--trait: rgba(31, 111, 208, 0.35);
		--carte: linear-gradient(#ffffff, #e4f3ff);
		--encre: #0d3f7a;
		--vif: #5cb615;
		--police: Tahoma, Verdana, 'DejaVu Sans', sans-serif;
		--rayon: 18px;
	}
	.e-e2010 {
		--brume: rgba(199, 192, 177, 0.85);
		--paroi: repeating-linear-gradient(90deg, #5d3f27 0 2px, #55381f 2px 4px);
		--plancher: repeating-linear-gradient(90deg, #cdc3b1 0 1px, #c2b7a3 1px 2px);
		--trait: rgba(90, 61, 37, 0.4);
		--carte: #f6efdc;
		--encre: #3b2a1a;
		--vif: #a8281e;
		--police: 'Lobster', cursive;
		--rayon: 4px;
	}
	.e-e2014 {
		--brume: rgba(243, 240, 232, 0.92);
		--titre: #14393a;
		--paroi: #0d7c71;
		--plancher: #f3f0e8;
		--trait: rgba(13, 124, 113, 0.3);
		--carte: #ffffff;
		--encre: #1d2b33;
		--vif: #c9412e;
		--police: 'Lato', sans-serif;
		--rayon: 0px;
	}
	.e-e2018 {
		--brume: rgba(16, 18, 22, 0.9);
		--paroi: #1b1e25;
		--plancher: #101216;
		--trait: rgba(140, 150, 255, 0.22);
		--carte: #22262f;
		--encre: #eceef4;
		--vif: #8c96ff;
		--police: 'Poppins', sans-serif;
		--rayon: 26px;
	}
	.e-e2022 {
		--brume: rgba(241, 237, 226, 0.92);
		--titre: #1b1b1f;
		--paroi: #f1ede2;
		--plancher: #e4dfd0;
		--trait: rgba(27, 27, 31, 0.2);
		--carte: #d9f26a;
		--encre: #1b1b1f;
		--vif: #1b1b1f;
		--police: 'Instrument Serif', Georgia, serif;
		--rayon: 30px;
	}
	.e-e2027 {
		--brume: rgba(227, 225, 218, 0.94);
		--titre: #141414;
		--paroi: #e3e1da;
		--plancher: #d6d3ca;
		--trait: rgba(20, 20, 20, 0.28);
		--carte: #f4f2ec;
		--encre: #141414;
		--vif: #141414;
		--police: 'Literata Variable', Georgia, serif;
		--rayon: 2px;
	}
	.e-e2034 {
		--brume: rgba(18, 15, 13, 0.9);
		--titre: #f2b25c;
		--paroi: #1d1815;
		--plancher: #120f0d;
		--trait: rgba(242, 178, 92, 0.3);
		--carte: #241d19;
		--encre: #f2b25c;
		--vif: #f2b25c;
		--police: var(--f-guide);
		--rayon: 6px;
	}
	.e-e2042 {
		--brume: rgba(7, 8, 13, 0.7);
		--paroi: rgba(7, 8, 13, 0.55);
		--plancher: #090a11;
		--trait: rgba(255, 143, 122, 0.3);
		--carte: rgba(12, 13, 20, 0.86);
		--encre: #f1eee8;
		--vif: #ff8f7a;
		--police: var(--f-aube);
		--rayon: 0px;
	}

	.sol {
		transform-origin: 50% 0;
		background:
			repeating-linear-gradient(to bottom, var(--trait) 0 1px, transparent 1px 51.25px),
			linear-gradient(90deg, transparent 0 49.85%, var(--trait) 49.85% 50.15%, transparent 50.15%),
			var(--plancher);
	}
	/* Pas de plafond plein : des rampes de lumière, pour que le ciel de l'époque reste visible. */
	.plafond {
		transform-origin: 50% 0;
		background:
			linear-gradient(90deg, transparent 0 30%, var(--vif) 30% 30.6%, transparent 30.6% 69.4%, var(--vif) 69.4% 70%, transparent 70%),
			repeating-linear-gradient(to bottom, var(--trait) 0 2.5px, transparent 2.5px 102.5px);
		opacity: 0.7;
	}
	.mur {
		transform-origin: 0 0;
		background:
			linear-gradient(to bottom, transparent 0 94%, var(--trait) 94% 94.5%, transparent 94.5%),
			var(--paroi);
		-webkit-mask-image: linear-gradient(to right, #000 0 62%, transparent 100%);
		mask-image: linear-gradient(to right, #000 0 62%, transparent 100%);
	}
	.e-seuil .mur,
	.e-fin .mur {
		opacity: 0.5;
	}

	/* --- La porte de chaque salle : on passe dessous --- */
	.porte {
		height: 900px;
		border: 22px solid var(--vif);
		border-bottom: 0;
		box-shadow:
			0 0 0 1px var(--trait),
			inset 0 0 120px color-mix(in srgb, var(--vif) 22%, transparent);
		backface-visibility: visible;
		pointer-events: none;
	}
	.enseigne {
		width: max-content;
		max-width: 1500px;
		text-align: center;
		color: var(--titre, var(--banquise));
	}
	.enseigne:not(.e-e2014, .e-e2022, .e-e2027) {
		text-shadow: 0 2px 30px rgba(5, 8, 18, 0.55);
	}
	.enseigne .rang {
		font-size: 26px;
		letter-spacing: 0.01em;
	}
	.enseigne .ans {
		font-family: var(--f-aube);
		font-weight: 200;
		font-size: 210px;
		line-height: 0.95;
		letter-spacing: -0.04em;
		white-space: nowrap;
	}
	.enseigne h3 {
		margin: 0;
		font-family: var(--police, var(--f-guide));
		font-size: 92px;
		font-weight: 400;
		line-height: 1.05;
	}

	/* --- L'entrée --- */
	.titre {
		width: max-content;
		text-align: center;
	}
	.titre .sur {
		font-size: 30px;
		color: var(--ambre);
	}
	.titre h2 {
		margin: 0.1em 0 0.18em;
		font-family: var(--f-aube);
		font-weight: 200;
		font-size: 250px;
		line-height: 0.92;
		letter-spacing: -0.045em;
		white-space: nowrap;
		background: linear-gradient(100deg, #8ea6ee 0%, #f1eee8 38%, #f1eee8 62%, #ff8f7a 100%);
		-webkit-background-clip: text;
		background-clip: text;
		color: transparent;
	}
	.titre .consigne {
		font-size: 30px;
	}
	.recit,
	.mot {
		width: 520px;
		display: grid;
		gap: 18px;
		justify-items: start;
	}
	.recit p {
		font-size: 33px;
		line-height: 1.32;
		text-wrap: pretty;
	}
	.mot {
		width: 430px;
		padding: 26px 28px;
		background: #fff8c9;
		color: #2a2415;
		border-radius: 4px;
		box-shadow: 0 30px 60px rgba(5, 8, 18, 0.35);
	}
	.mot p {
		font-family: var(--f-main);
		font-size: 30px;
		line-height: 1.28;
	}

	/* --- Les tableaux --- */
	.tableau {
		width: 430px;
		padding: 26px 26px 24px;
		display: grid;
		gap: 6px;
		justify-items: start;
		text-align: left;
		background: var(--carte);
		color: var(--encre);
		border: 0;
		border-radius: var(--rayon, 8px);
		font-family: var(--police, var(--f-guide));
		box-shadow:
			0 0 0 1px var(--trait),
			0 46px 80px rgba(5, 8, 18, 0.42);
		cursor: pointer;
		transition: box-shadow 0.25s ease;
	}
	.tableau:hover,
	.tableau:focus-visible {
		box-shadow:
			0 0 0 5px var(--vif),
			0 46px 80px rgba(5, 8, 18, 0.5);
	}
	.tableau:focus-visible {
		outline: none;
	}
	.toile {
		display: block;
		width: 100%;
		aspect-ratio: 1.12;
		padding: 18px 60px;
		margin-bottom: 10px;
		border-radius: calc(var(--rayon, 8px) * 0.6);
		box-shadow: inset 0 0 0 2px var(--trait);
		color: var(--encre);
	}
	.toile :global(svg) {
		width: 100%;
		height: 100%;
	}
	.an {
		font-size: 58px;
		line-height: 1;
		font-variant-numeric: tabular-nums;
		color: var(--vif);
	}
	.e-e2022 .an,
	.e-e2027 .an {
		color: var(--encre);
	}
	.nom {
		font-size: 34px;
		line-height: 1.12;
		text-wrap: balance;
	}
	.entrer {
		margin-top: 10px;
		font-family: var(--f-guide);
		font-size: 21px;
		text-decoration: underline;
		text-underline-offset: 0.2em;
	}
	.e-e2018.tableau {
		box-shadow:
			-14px -14px 34px rgba(255, 255, 255, 0.04),
			18px 26px 60px rgba(0, 0, 0, 0.6);
	}
	.e-e2010.tableau {
		transform-origin: 50% 50%;
		padding-bottom: 40px;
	}

	/* --- Le bout du couloir --- */
	.fin {
		width: 760px;
		text-align: center;
		display: grid;
		gap: 14px;
		justify-items: center;
	}
	.fin .sur {
		font-size: 26px;
		color: var(--ambre);
	}
	.fin h3 {
		margin: 0;
		font-family: var(--f-aube);
		font-weight: 200;
		font-size: 150px;
		line-height: 1;
		letter-spacing: -0.04em;
	}
	.fin p {
		font-size: 28px;
		max-width: 620px;
	}
	.fin button {
		margin-top: 16px;
		padding: 18px 34px;
		font-size: 28px;
		font-weight: 650;
		background: var(--ambre);
		color: #1b1206;
		border: 0;
	}

	/* --- Brume, voile de passage, repères --- */
	.nuit {
		position: absolute;
		inset: 0;
		pointer-events: none;
		background: linear-gradient(#0b1020 0%, #0b1020 58%, #101936 100%);
	}
	.brume {
		position: absolute;
		inset: 0;
		pointer-events: none;
		background: radial-gradient(ellipse 30% 26% at 50% 46%, var(--brume, rgba(11, 16, 32, 0.9)) 0%, transparent 78%);
	}
	.voile {
		position: absolute;
		inset: 0;
		pointer-events: none;
		opacity: 0;
		background: var(--carte, var(--nuit));
		transition: opacity 0.42s ease-in;
	}
	.voile:global(.monte) {
		opacity: 1;
	}
	.repere {
		position: absolute;
		left: 50%;
		bottom: calc(1rem + env(safe-area-inset-bottom, 0px));
		transform: translateX(-50%);
		display: grid;
		justify-items: center;
		gap: 0.45rem;
		padding: 0.6rem 0.9rem 0.7rem;
		background: var(--nuit);
		border: 1px solid color-mix(in srgb, var(--banquise) 22%, var(--nuit));
		border-radius: 14px;
		font-family: var(--f-guide);
		font-size: 0.95rem;
		max-width: calc(100vw - 9.5rem);
	}
	.salles {
		display: flex;
		gap: 0.15rem;
	}
	.salles button {
		min-width: 2.75rem;
		min-height: 2rem;
		padding: 0 0.3rem;
		background: none;
		border: 0;
		border-radius: 6px;
		color: var(--banquise-2);
		font-family: var(--f-terminal);
		font-size: 1.05rem;
	}
	.salles button.ici {
		background: var(--banquise);
		color: var(--nuit);
	}
	.ou {
		font-weight: 600;
	}
	.lire {
		background: none;
		border: 0;
		padding: 0.2rem 0.4rem;
		color: var(--banquise);
		text-decoration: underline;
		text-underline-offset: 0.2em;
	}

	.etroit .recit {
		width: 360px;
	}
	.etroit .mot {
		width: 330px;
	}
	.etroit .tableau {
		width: 330px;
	}
	.etroit .titre h2 {
		font-size: 150px;
	}
	.etroit .enseigne .ans {
		font-size: 80px;
	}
	.etroit .enseigne h3 {
		font-size: 62px;
	}
	.etroit .repere {
		max-width: calc(100vw - 1.5rem);
		bottom: calc(5.4rem + env(safe-area-inset-bottom, 0px));
	}
	.etroit .salles button {
		min-width: 2.2rem;
		font-size: 0.9rem;
	}
</style>
