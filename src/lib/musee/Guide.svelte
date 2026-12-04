<script lang="ts">
	import { soignerTexte } from '../typo';
	// Frugal, en bas à droite : un des trois repères qui ne changent jamais d'époque.
	// Le socle porte son portrait et ses deux gestes (indice, question). La bulle porte sa voix.
	import { onMount, tick, untrack } from 'svelte';
	import { ouvrirFrugal } from '../commandes';
	import { TOTAL_SOUVENIRS } from '../donnees/anomalies';
	import { ERES } from '../donnees/eres';
	import {
		ACCUEIL,
		ARCHIVES_ABSENTES,
		RESEAU_COUPE,
		RESEAU_REVENU,
		RETOUR,
		SALLES,
		STADES,
		TOUT_REPARE,
		type Replique
	} from '../donnees/repliques';
	import { enquete, type Parole } from '../enquete.svelte';
	import { visite } from '../etat.svelte';
	import Frugal from '../frugal/Frugal.svelte';
	import { suivreMouvementReduit } from '../frugal/Yeux.svelte';
	import type PanneauFrugal from '../frugal/Panneau.svelte';
	import type { MoteurFrugal } from '../frugal/moteur';
	import { abonner } from '../horloge';
	import { son } from '../son/moteur';
	import type { EreId, ExpressionFrugal, Source } from '../types';

	/** Caractères par seconde. */
	const VITESSE = 90;
	/** Elle ne parle pas par-dessus une parole plus récente que ça. */
	const SILENCE = 5000;
	/** Temps passé dans une salle avant qu'elle la commente. */
	const PRESENCE = 1200;

	interface Bulle {
		n: number;
		texte: string;
		expression: ExpressionFrugal;
		sources: Source[];
		/** Poids réel de la phrase : Frugal compte tout en octets. */
		octets: number;
	}

	/** Une réplique qui attend son tour. */
	interface Attente {
		replique: Replique;
		salle?: EreId;
		/** Faux : la réplique n'a plus lieu d'être, on la jette. */
		valide?: () => boolean;
		dite?: () => void;
	}

	const insecables = soignerTexte;
	const borne = (v: number) => Math.max(-1, Math.min(1, v));

	// --- Le panneau de conversation, chargé à part -------------------------------------------

	let Panneau = $state.raw<typeof PanneauFrugal | null>(null);
	let panneau = $state<ReturnType<typeof PanneauFrugal>>();
	let moteur = $state.raw<MoteurFrugal | null>(null);
	let fabrique: (() => MoteurFrugal) | null = null;
	let chargement: Promise<boolean> | null = null;
	let expressionPanneau = $state<ExpressionFrugal>('neutre');

	/** Le panneau, le moteur et les fiches arrivent après la page, pas avec elle. */
	function charger(): Promise<boolean> {
		chargement ??= Promise.all([
			import('../frugal/Panneau.svelte'),
			import('../frugal/moteur'),
			import('../donnees/oeuvres')
		]).then(
			([p, m, o]) => {
				fabrique = () => m.creerMoteur(o.OEUVRES);
				Panneau = p.default;
				return true;
			},
			() => {
				chargement = null;
				return false;
			}
		);
		return chargement;
	}

	/** L'index des archives n'est construit qu'à la première ouverture, une seule fois. */
	async function preparer(): Promise<boolean> {
		if (!(await charger()) || !fabrique) return false;
		moteur ??= fabrique();
		return true;
	}

	const contexte = $derived({
		ere: visite.ere,
		horsLigne: visite.horsLigne,
		repares: visite.repares.length
	});
	const ouvert = $derived(visite.panneau && !!Panneau && !!moteur);

	function basculerPanneau() {
		if (visite.panneau) visite.panneau = false;
		else ouvrirFrugal();
	}

	function indice() {
		son.jouer('indice');
		enquete.indice(visite.ere);
	}

	function voix(c: string) {
		if (visite.son) son.voixFrugal(c, visite.stade);
	}

	// --- La bulle ------------------------------------------------------------------------------

	let bulle = $state.raw<Bulle | null>(null);
	let ecrits = $state(0);
	/** Texte complet, donné en une fois aux lecteurs d'écran. */
	let annonce = $state.raw<{ n: number; texte: string } | null>(null);
	let cadreBulle = $state<HTMLElement>();
	let portrait = $state<HTMLButtonElement>();

	let finEcriture: (() => void) | null = null;
	let minuterieBulle: ReturnType<typeof setTimeout> | undefined;
	let echeance = 0;
	let survol = false;
	let focusDedans = false;
	// Aucune parole encore : rien à ne pas couvrir.
	let dernierDebut = -Infinity;

	const ecrit = $derived(!!bulle && ecrits < bulle.texte.length);

	function arreterEcriture() {
		finEcriture?.();
		finEcriture = null;
	}

	function montrer(p: Parole) {
		arreterEcriture();
		clearTimeout(minuterieBulle);
		const texte = insecables(p.texte);
		bulle = {
			n: p.n,
			texte,
			expression: p.expression,
			sources: (p.sources ?? []).filter((s) => /^https?:\/\//.test(s.url)),
			octets: new TextEncoder().encode(p.texte).length
		};
		annonce = { n: p.n, texte: `Frugal : ${p.texte}` };
		if (visite.calme) {
			ecrits = texte.length;
			finir();
			return;
		}
		ecrits = 0;
		let reste = 0;
		finEcriture = abonner((dt) => {
			let n = ecrits;
			reste += dt * VITESSE;
			while (reste >= 1 && n < texte.length) {
				const c = texte[n++];
				reste -= 1;
				voix(c);
				// Une respiration après chaque phrase.
				if ('.!?:'.includes(c) && texte[n] === ' ') reste -= 10;
			}
			ecrits = n;
			if (n >= texte.length) finir();
		});
	}

	/** L'écriture est finie : la bulle reste le temps de la lire, puis se referme seule. */
	function finir() {
		arreterEcriture();
		if (!bulle) return;
		ecrits = bulle.texte.length;
		echeance = performance.now() + Math.max(4000, 55 * bulle.texte.length);
		armer();
	}

	function armer() {
		clearTimeout(minuterieBulle);
		if (survol || focusDedans || !bulle || ecrit) return;
		minuterieBulle = setTimeout(() => fermerBulle(), Math.max(0, echeance - performance.now()));
	}

	/** Tant qu'on la survole ou qu'on y a le focus, elle ne se referme pas. */
	function retenir(quoi: 'survol' | 'focus', valeur: boolean) {
		if (quoi === 'survol') survol = valeur;
		else focusDedans = valeur;
		if (survol || focusDedans) clearTimeout(minuterieBulle);
		else {
			echeance = Math.max(echeance, performance.now() + 1500);
			armer();
		}
	}

	function fermerBulle() {
		arreterEcriture();
		clearTimeout(minuterieBulle);
		if (!bulle) return;
		// Le focus ne doit pas disparaître avec la bulle.
		const dedans = !!cadreBulle?.contains(document.activeElement);
		bulle = null;
		survol = false;
		focusDedans = false;
		if (dedans) portrait?.focus({ preventScroll: true });
	}

	function toucheBulle(e: KeyboardEvent) {
		if (e.key !== 'Escape') return;
		e.stopPropagation();
		e.preventDefault();
		fermerBulle();
	}

	// --- Ce que Frugal dit d'elle-même, chacune à son tour --------------------------------------

	let file: Attente[] = [];
	let relance = $state(0);
	let minuterieFile: ReturnType<typeof setTimeout> | undefined;

	function proposer(a: Attente, devant = false) {
		if (file.some((x) => x.replique === a.replique)) return;
		if (a.salle) file = file.filter((x) => !x.salle);
		if (devant) file.unshift(a);
		else file.push(a);
		relance += 1;
	}

	function tenter() {
		clearTimeout(minuterieFile);
		file = file.filter((a) => a.valide?.() !== false);
		// Pendant une conversation, les remarques sur la salle attendent : elles couperaient la parole au visiteur.
		const i = file.findIndex((a) => !(a.salle && visite.panneau));
		if (i < 0) return;
		const attente = SILENCE - (performance.now() - dernierDebut);
		if (attente > 0) {
			minuterieFile = setTimeout(() => (relance += 1), attente);
			return;
		}
		const [a] = file.splice(i, 1);
		a.dite?.();
		enquete.dire(a.replique.texte, a.replique.expression);
		if (file.length) minuterieFile = setTimeout(() => (relance += 1), SILENCE);
	}

	// Toute parole passe par ici, d'où qu'elle vienne.
	let paroleVue = 0;
	$effect(() => {
		const p = enquete.parole;
		if (!p || p.n === paroleVue) return;
		paroleVue = p.n;
		untrack(() => {
			dernierDebut = performance.now();
			// Pendant l'ouverture et pendant la révélation, elle se tait. En jeu, elle ne dit
			// que ce qu'on lui demande de dire (ce que Pingu sent) : sa file, elle, attend.
			if (visite.phase !== 'musee' || visite.scene) return;
			if (!visite.panneau) return montrer(p);
			// Conversation ouverte : la parole rejoint le fil au lieu de le recouvrir.
			const options = { expression: p.expression, sources: p.sources };
			if (panneau) return panneau.dire(p.texte, options);
			// Le panneau s'ouvre pour la première fois : on l'attend.
			preparer()
				.then(tick)
				.then(() => (visite.panneau && panneau ? panneau.dire(p.texte, options) : montrer(p)));
		});
	});

	// --- Accueil, puis une phrase par salle ----------------------------------------------------

	let accueillie = false;
	const dites = new Set<EreId>();
	let coupeDite = false;
	let revenuDit = false;
	/** Salle dont on guette l'entrée (le seuil compte comme la salle 1 tant qu'on n'y est pas entré). */
	let guet = $state<EreId | null>(null);

	function dansSalle(ere: EreId) {
		// Dans le monde 3D, l'époque affichée est celle où l'on se trouve.
		if (visite.galerie) return true;
		const salle = ERES.find((e) => e.id === ere)?.salle;
		const r = document.getElementById(`salle-${salle}`)?.getBoundingClientRect();
		return !!r && r.top <= innerHeight * 0.5 && r.bottom > 0;
	}

	function reseauCoupe() {
		if (coupeDite) return;
		proposer(
			{ replique: RESEAU_COUPE, valide: () => visite.horsLigne, dite: () => (coupeDite = true) },
			true
		);
	}

	$effect(() => {
		if (visite.phase !== 'musee') {
			untrack(() => {
				fermerBulle();
				// Le visiteur a tout recommencé : elle se présentera de nouveau.
				if (!visite.introVue && accueillie) {
					accueillie = false;
					dites.clear();
					file = [];
				}
			});
			return;
		}
		if (accueillie) return;
		const minuterie = setTimeout(() => {
			accueillie = true;
			const repares = visite.repares.length;
			proposer({ replique: repares ? RETOUR(repares) : ACCUEIL }, true);
			if (visite.horsLigne) reseauCoupe();
		}, 900);
		// Le panneau se charge quand la page est posée : il sera là même si le réseau tombe ensuite.
		const avance = setTimeout(charger, 2400);
		return () => {
			clearTimeout(minuterie);
			clearTimeout(avance);
		};
	});

	let minuteriePresence: ReturnType<typeof setTimeout> | undefined;

	/** Elle ne commente une salle que si le visiteur s'y arrête : traverser vite ne déclenche rien. */
	function attendrePresence(ere: EreId) {
		clearTimeout(minuteriePresence);
		minuteriePresence = setTimeout(() => {
			if (visite.ere !== ere || dites.has(ere)) return;
			if (!dansSalle(ere)) {
				guet = ere;
				return;
			}
			proposer({
				replique: SALLES[ere],
				salle: ere,
				valide: () => visite.ere === ere && !dites.has(ere) && dansSalle(ere),
				dite: () => dites.add(ere)
			});
		}, PRESENCE);
	}

	$effect(() => {
		const ere = visite.ere;
		if (visite.phase !== 'musee') return;
		untrack(() => {
			guet = null;
			if (!dites.has(ere)) attendrePresence(ere);
		});
		return () => clearTimeout(minuteriePresence);
	});

	// Sur le seuil, la salle 1 est déjà « la salle en cours » : on attend que le visiteur y entre vraiment.
	$effect(() => {
		const ere = guet;
		if (!ere) return;
		void visite.avance;
		if (!dansSalle(ere)) return;
		untrack(() => {
			guet = null;
			attendrePresence(ere);
		});
	});

	// --- Elle grandit tous les deux souvenirs --------------------------------------------------

	let repareVu = 0;
	$effect(() => {
		const r = enquete.dernierRepare;
		if (!r || r.n === repareVu) return;
		repareVu = r.n;
		untrack(() => {
			// Le verdict part au même instant : il passe d'abord.
			dernierDebut = performance.now();
			const total = visite.repares.length;
			if (total > 0 && total % 2 === 0) {
				const replique = STADES[total / 2 - 1];
				if (replique) proposer({ replique });
			}
			if (total >= TOTAL_SOUVENIRS) proposer({ replique: TOUT_REPARE });
		});
	});

	// La file avance dès que la place est libre.
	$effect(() => {
		void relance;
		void visite.panneau;
		if (visite.phase === 'musee' && !visite.jeu && !visite.scene && !bulle) untrack(tenter);
	});

	// --- Jeu, conversation, demandes venues de la page -----------------------------------------

	$effect(() => {
		if (visite.jeu || visite.scene) untrack(fermerBulle);
		if (visite.scene && visite.panneau) visite.panneau = false;
	});

	$effect(() => {
		if (!visite.panneau) {
			expressionPanneau = 'neutre';
			return;
		}
		untrack(async () => {
			fermerBulle();
			if (moteur || (await preparer())) return;
			visite.panneau = false;
			enquete.dire(ARCHIVES_ABSENTES.texte, ARCHIVES_ABSENTES.expression);
		});
	});

	let demandeVue = 0;
	$effect(() => {
		const d = enquete.demande;
		if (!d || d.n === demandeVue) return;
		demandeVue = d.n;
		untrack(async () => {
			ouvrirFrugal();
			if (!(await preparer())) return;
			await tick();
			panneau?.poser(d.texte);
		});
	});

	// --- Réseau --------------------------------------------------------------------------------

	/** Expression brève, posée par un événement (le réseau qui tombe). */
	let sursaut = $state<ExpressionFrugal | null>(null);
	let minuterieSursaut: ReturnType<typeof setTimeout> | undefined;
	/** Numéros des annonces d'état : négatifs, pour ne jamais croiser ceux des paroles. */
	let bascules = 0;

	function reseau() {
		const coupe = !navigator.onLine;
		if (coupe === visite.horsLigne) return;
		visite.horsLigne = coupe;
		if (!accueillie) return;
		if (coupe) {
			sursaut = 'horsligne';
			clearTimeout(minuterieSursaut);
			minuterieSursaut = setTimeout(() => (sursaut = null), 3200);
			// Sa phrase n'est dite qu'une fois : les fois suivantes, l'état est seulement annoncé.
			if (coupeDite) annonce = { n: (bascules -= 1), texte: 'Hors ligne. Frugal répond toujours.' };
			else reseauCoupe();
		} else {
			sursaut = null;
			if (revenuDit) annonce = { n: (bascules -= 1), texte: 'De nouveau en ligne.' };
			else if (coupeDite)
				proposer(
					{ replique: RESEAU_REVENU, valide: () => !visite.horsLigne, dite: () => (revenuDit = true) },
					true
				);
		}
	}

	// --- Regard --------------------------------------------------------------------------------

	let regard = $state.raw({ x: 0, y: 0 });
	let px = 0;
	let py = 0;
	let finRegard: (() => void) | null = null;
	let plaque = $state<HTMLElement>();
	/** Le pointeur est sur elle : elle le regarde de près, les yeux plus mobiles. */
	let approche = $state(false);
	let reduit = $state(false);
	/** Version calme ou préférence système : ni regard qui suit, ni penchée. */
	const tranquille = $derived(visite.calme || reduit);

	$effect(() => suivreMouvementReduit((r) => (reduit = r)));

	function lacher() {
		finRegard?.();
		finRegard = null;
	}

	function suivre(dt: number) {
		const r = (plaque ?? portrait)?.getBoundingClientRect();
		if (!r) return lacher();
		// De loin, la fenêtre entière sert d'échelle ; de près, c'est sa propre taille.
		const ex = approche ? r.width : innerWidth * 0.55;
		const ey = approche ? r.height : innerHeight * 0.6;
		const cx = borne((px - (r.left + r.width / 2)) / ex);
		const cy = borne((py - (r.top + r.height / 2)) / ey);
		const k = 1 - Math.exp(-dt * 7);
		const x = regard.x + (cx - regard.x) * k;
		const y = regard.y + (cy - regard.y) * k;
		regard = { x, y };
		// Arrivé : la boucle s'arrête jusqu'au prochain mouvement.
		if (Math.abs(cx - x) + Math.abs(cy - y) < 0.004) lacher();
	}

	function pointeur(e: PointerEvent) {
		if (tranquille || visite.phase !== 'musee') return;
		px = e.clientX;
		py = e.clientY;
		finRegard ??= abonner(suivre);
	}

	/** Le pointeur arrive sur elle ou la quitte : le regard change d'échelle, la boucle repart. */
	function approcher(e: PointerEvent, dedans: boolean) {
		approche = dedans;
		pointeur(e);
	}

	$effect(() => {
		if (!tranquille) return;
		untrack(() => {
			lacher();
			regard = { x: 0, y: 0 };
		});
	});

	$effect(() => {
		if (!visite.calme) return;
		// Une phrase en cours d'écriture s'affiche d'un coup.
		untrack(() => ecrit && finir());
	});

	const expression = $derived<ExpressionFrugal>(
		ouvert ? expressionPanneau : bulle ? bulle.expression : (sursaut ?? 'neutre')
	);

	onMount(() => {
		visite.horsLigne = !navigator.onLine;
		addEventListener('online', reseau);
		addEventListener('offline', reseau);
		return () => {
			removeEventListener('online', reseau);
			removeEventListener('offline', reseau);
			arreterEcriture();
			lacher();
			clearTimeout(minuterieBulle);
			clearTimeout(minuterieFile);
			clearTimeout(minuterieSursaut);
		};
	});
</script>

<svelte:window onpointermove={pointeur} />

<aside
	class="guide"
	class:jeu={visite.jeu}
	class:calme={visite.calme}
	class:ouvert
	class:en-scene={visite.scene}
	inert={visite.scene}
	aria-label="Frugal, guide du musée"
>
	<!-- Le texte complet est lu une fois ; l'écriture lettre à lettre n'est que visuelle. -->
	<p class="hors-ecran" aria-live="polite">
		{#if annonce}{#key annonce.n}<span>{annonce.texte}</span>{/key}{/if}
	</p>

	{#if bulle}
		<!-- svelte-ignore a11y_no_static_element_interactions -->
		<div
			class="bulle"
			bind:this={cadreBulle}
			onpointerenter={() => retenir('survol', true)}
			onpointerleave={() => retenir('survol', false)}
			onfocusin={() => retenir('focus', true)}
			onfocusout={(e) => {
				if (!cadreBulle?.contains(e.relatedTarget as Node | null)) retenir('focus', false);
			}}
			onpointerdown={() => ecrit && finir()}
			onkeydown={toucheBulle}
		>
			<!-- Le texte à venir occupe déjà sa place : la bulle ne bouge pas pendant qu'elle s'écrit. -->
			<p class="dit" aria-hidden="true" data-brut>
				<span>{bulle.texte.slice(0, ecrits)}</span>{#if ecrit}<span class="curseur"></span>{/if}<span class="avenir"
					>{bulle.texte.slice(ecrits)}</span
				>
			</p>
			<button type="button" class="fermer" onclick={fermerBulle} aria-label="Fermer la bulle de Frugal">
				<svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true">
					<path d="M3 3l10 10M13 3L3 13" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" />
				</svg>
			</button>
			<div class="pied" class:sourcee={bulle.sources.length > 0}>
				{#if bulle.sources.length}
					<span class="etiquette" class:attente={ecrit} aria-hidden="true">
						{bulle.sources.length > 1 ? 'Sources' : 'Source'}
					</span>
					<ul class="sources" class:attente={ecrit} aria-label="Sources">
						{#each bulle.sources as s (s.url)}
							<li>
								<a href={s.url} target="_blank" rel="noopener noreferrer" title={s.titre}>
									{s.editeur}<span class="hors-ecran"> : {s.titre} (nouvel onglet)</span>
								</a>
							</li>
						{/each}
					</ul>
				{/if}
				<p class="poids" aria-hidden="true">{bulle.octets} octets</p>
			</div>
		</div>
	{/if}

	<div class="socle">
		{#if visite.horsLigne}
			<p class="reseau"><span class="temoin" aria-hidden="true"></span>hors ligne</p>
			{#if !visite.jeu}<span class="filet" aria-hidden="true"></span>{/if}
		{/if}
		{#if !visite.jeu}
			<button type="button" class="geste indice" onclick={indice}>Indice</button>
			<span class="filet" aria-hidden="true"></span>
		{/if}
		<button
			type="button"
			class="geste portrait"
			bind:this={portrait}
			onclick={basculerPanneau}
			onpointerenter={(e) => approcher(e, true)}
			onpointerleave={(e) => approcher(e, false)}
			aria-expanded={visite.panneau}
			aria-label={visite.panneau ? 'Fermer la conversation avec Frugal' : 'Poser une question à Frugal'}
		>
			{#if !visite.jeu}<span class="libelle">{visite.panneau ? 'Fermer' : 'Question'}</span>{/if}
			<!-- Une invitation au survol et au focus : le nom du bouton la dit déjà aux lecteurs d'écran. -->
			{#if !visite.panneau && !bulle}<span class="appel" aria-hidden="true">Parle-moi</span>{/if}
			<span class="plaque" bind:this={plaque}>
				<Frugal
					stade={visite.stade}
					{expression}
					{regard}
					taille={visite.jeu ? 44 : 66}
					calme={visite.calme}
					parle={ecrit}
					portee={approche ? 2.4 : 1.4}
				/>
			</span>
		</button>
	</div>

	{#if Panneau && moteur}
		<Panneau
			bind:this={panneau}
			{moteur}
			{contexte}
			bind:ouvert={visite.panneau}
			calme={visite.calme}
			stade={visite.stade}
			surindice={indice}
			surcaractere={voix}
			surexpression={(e) => (expressionPanneau = e)}
		/>
	{/if}
</aside>

<style>
	/* La couche de Pingu : fond plein bleu nuit, texte banquise, ambre pour Frugal. Rien ne vient de la salle. */
	.guide {
		--filet: color-mix(in srgb, var(--banquise) 22%, var(--nuit));
		--sourd: color-mix(in srgb, var(--banquise) 72%, var(--nuit));
		--bord: 1rem;
		--haut: 4rem;
		--panneau-droite: calc(var(--bord) + env(safe-area-inset-right, 0px));
		--panneau-bas: calc(var(--bord) + var(--haut) + 0.75rem + env(safe-area-inset-bottom, 0px));

		position: fixed;
		right: var(--panneau-droite);
		bottom: calc(var(--bord) + env(safe-area-inset-bottom, 0px));
		z-index: 45;
		display: flex;
		flex-direction: column;
		align-items: flex-end;
		gap: 0.75rem;
		max-width: calc(100vw - 2 * var(--bord));
		font-family: var(--f-guide);
		font-size: 1rem;
		font-weight: 400;
		line-height: 1.45;
		letter-spacing: 0;
		text-align: left;
		color: var(--banquise);
		/* Le vide autour de la bulle et du socle laisse passer les gestes vers la page. */
		pointer-events: none;
	}

	.guide > :global(*) {
		pointer-events: auto;
	}

	/* --- Bulle --- */
	.bulle {
		position: relative;
		display: grid;
		grid-template-columns: minmax(0, 1fr) auto;
		width: fit-content;
		max-width: min(22rem, calc(100vw - 2 * var(--bord)));
		padding: 0.875rem 0.25rem 0.625rem 1rem;
		background: var(--nuit);
		border: 1px solid var(--filet);
		border-radius: 14px;
		box-shadow: 0 10px 26px rgb(0 0 0 / 0.3);
		transform-origin: calc(100% - 2rem) 100%;
		animation: eclot 0.5s var(--ressort) both;
	}

	/* La pointe désigne le portrait : c'est elle qui parle. */
	.bulle::after {
		content: '';
		position: absolute;
		right: calc(2rem - 0.4rem);
		bottom: calc(-0.4rem - 1px);
		width: 0.8rem;
		height: 0.8rem;
		background: var(--nuit);
		border: solid var(--filet);
		border-width: 0 1px 1px 0;
		transform: rotate(45deg);
	}

	@keyframes eclot {
		from {
			opacity: 0;
			transform: translateY(0.6rem) scale(0.9);
		}
	}

	@keyframes fondu {
		from {
			opacity: 0;
		}
	}

	/* Le trait ambre est sa marque : le même que dans la conversation. */
	.dit {
		margin: 0.0625rem 0 0;
		padding-left: 0.75rem;
		border-left: 2px solid var(--ambre);
		overflow-wrap: break-word;
	}

	.avenir {
		visibility: hidden;
	}

	.curseur {
		position: relative;
	}

	.curseur::after {
		content: '';
		position: absolute;
		left: 2px;
		bottom: 0.18em;
		width: 7px;
		height: 2px;
		background: var(--ambre);
	}

	.fermer {
		grid-column: 2;
		grid-row: 1;
		align-self: start;
		display: grid;
		place-items: center;
		width: 2.75rem;
		height: 2.75rem;
		margin-top: -0.625rem;
		padding: 0;
		background: none;
		border: 0;
		border-radius: 10px;
		color: var(--sourd);
	}

	.fermer:hover {
		color: var(--banquise);
		background: var(--nuit-2);
	}

	.pied {
		grid-column: 1 / -1;
		display: flex;
		flex-wrap: wrap;
		align-items: flex-end;
		gap: 0 0.625rem;
		margin-top: 0.5rem;
		padding: 0 0.75rem 0 calc(0.75rem + 2px);
		font-size: 0.8125rem;
		line-height: 1.3;
		color: var(--sourd);
	}

	.sources {
		flex: 1 1 0;
		min-width: 9rem;
		display: flex;
		flex-wrap: wrap;
		gap: 0 0.875rem;
		margin: 0;
		padding: 0;
		list-style: none;
		animation: fondu 0.3s ease both;
	}

	.attente {
		visibility: hidden;
	}

	.sources.attente {
		animation: none;
	}

	.etiquette {
		align-self: flex-start;
		line-height: 1.75rem;
	}

	.sources a {
		display: inline-flex;
		align-items: center;
		min-height: 1.75rem;
		color: var(--banquise);
		text-decoration: underline;
		text-decoration-color: color-mix(in srgb, var(--banquise) 45%, var(--nuit));
		text-decoration-thickness: 1px;
		text-underline-offset: 3px;
	}

	.sources a:hover {
		text-decoration-color: currentColor;
	}

	.poids {
		margin: 0 0 0 auto;
		line-height: 1.75rem;
		font-size: 0.75rem;
		font-variant-numeric: tabular-nums;
		white-space: nowrap;
	}

	/* --- Socle : une seule pièce, le portrait loge dans son bout rond --- */
	.socle {
		display: flex;
		align-items: center;
		height: var(--haut);
		background: var(--nuit);
		border: 1px solid var(--filet);
		border-radius: 999px;
		box-shadow: 0 6px 18px rgb(0 0 0 / 0.26);
	}

	.geste {
		display: flex;
		align-items: center;
		height: 100%;
		min-width: 2.75rem;
		padding: 0;
		background: none;
		border: 0;
		border-radius: 999px;
		color: var(--banquise);
		font-size: 0.9375rem;
		font-weight: 600;
		line-height: 1;
		white-space: nowrap;
	}

	.geste:focus-visible,
	.fermer:focus-visible,
	.sources a:focus-visible {
		outline: 3px solid var(--ambre);
		outline-offset: 2px;
	}

	.geste:focus-visible {
		border-radius: 999px;
		outline-offset: -4px;
	}

	.indice {
		padding: 0 0.95rem 0 1.25rem;
	}

	.portrait {
		position: relative;
		gap: 0.6rem;
		padding-left: 0.95rem;
	}

	.indice:hover,
	.portrait:hover .libelle {
		color: var(--ambre);
	}

	.filet {
		width: 1px;
		height: 1.5rem;
		background: var(--filet);
	}

	.plaque {
		display: grid;
		place-items: center;
		width: calc(var(--haut) - 2px);
		height: calc(var(--haut) - 2px);
		transform-origin: 50% 85%;
		transition: transform 0.5s var(--ressort);
	}

	/* Au survol, elle se penche vers le visiteur et se redresse un peu : elle écoute. */
	@media (hover: hover) and (prefers-reduced-motion: no-preference) {
		.guide:not(.calme) .portrait:hover .plaque {
			transform: translateY(-2px) rotate(-5deg) scale(1.07);
		}
	}

	@media (prefers-reduced-motion: no-preference) {
		.guide:not(.calme) .portrait:focus-visible .plaque {
			transform: translateY(-2px) rotate(-5deg) scale(1.07);
		}
	}

	/* « Parle-moi » : une petite bulle dont la pointe désigne la goutte. */
	.appel {
		position: absolute;
		right: 0;
		bottom: calc(100% + 0.875rem);
		padding: 0.4375rem 0.75rem;
		background: var(--nuit);
		border: 1px solid var(--filet);
		border-radius: 999px;
		box-shadow: 0 6px 16px rgb(0 0 0 / 0.26);
		color: var(--banquise);
		font-size: 0.875rem;
		font-weight: 600;
		line-height: 1;
		white-space: nowrap;
		/* Invisible, elle ne doit pas élargir la zone de survol. */
		pointer-events: none;
		opacity: 0;
		transform: translateY(0.375rem) scale(0.9);
		transform-origin: calc(100% - (var(--haut) - 2px) / 2) 100%;
		transition:
			opacity 0.18s ease,
			transform 0.45s var(--ressort);
	}

	.appel::after {
		content: '';
		position: absolute;
		right: calc((var(--haut) - 2px) / 2 - 0.3rem);
		bottom: calc(-0.3rem - 1px);
		width: 0.6rem;
		height: 0.6rem;
		background: var(--nuit);
		border: solid var(--filet);
		border-width: 0 1px 1px 0;
		transform: rotate(45deg);
	}

	@media (hover: hover) {
		.portrait:hover .appel {
			opacity: 1;
			transform: none;
		}
	}

	.portrait:focus-visible .appel {
		opacity: 1;
		transform: none;
	}

	/* Le dessin est plus grand que son logement : au dernier stade son anneau épouse le bout du socle, et la pousse dépasse. */
	.plaque :global(svg) {
		max-width: none;
	}

	.reseau {
		display: flex;
		align-items: center;
		gap: 0.45rem;
		margin: 0;
		padding: 0 0.9rem 0 1.15rem;
		font-size: 0.8125rem;
		line-height: 1;
		white-space: nowrap;
		color: var(--banquise);
	}

	/* Un anneau vide : la prise est débranchée, la graine reste pleine. */
	.temoin {
		width: 8px;
		height: 8px;
		border: 1.5px solid var(--ambre);
		border-radius: 50%;
	}

	/* --- En jeu : elle se fait petite et laisse le bas de l'écran aux commandes --- */
	.guide.jeu {
		--haut: 2.875rem;
	}

	.guide.jeu .socle {
		transform-origin: 100% 100%;
		animation: tasse 0.45s var(--ressort) both;
	}

	.guide.jeu .portrait {
		padding-left: 0;
	}

	@keyframes tasse {
		from {
			transform: scale(1.3);
		}
	}

	@media (any-pointer: coarse) {
		/* Le bouton de saut occupe ce coin. */
		.guide.jeu {
			bottom: calc(var(--manette-bas, 16px) + 56px + 0.75rem + env(safe-area-inset-bottom, 0px));
		}

		.sources a {
			min-height: 2.75rem;
		}

		.etiquette,
		.sourcee .poids {
			line-height: 2.75rem;
		}
	}

	/* --- Petit écran : la conversation est une feuille qui couvre le bas, le socle s'efface dessous --- */
	@media (max-width: 640px) {
		.guide {
			--bord: 0.75rem;
		}

		.guide.ouvert .socle {
			visibility: hidden;
		}
	}

	/* --- Pendant la révélation, Frugal est devant le portrait : ici, elle s'efface --- */
	.guide {
		transition: opacity 0.6s ease;
	}
	.guide.en-scene {
		opacity: 0;
		pointer-events: none;
	}

	/* --- Version calme --- */
	.guide.calme .bulle {
		animation: fondu 0.15s ease both;
	}

	.guide.calme .sources,
	.guide.calme.jeu .socle {
		animation: none;
	}

	/* L'invitation apparaît quand même, sans bouger. */
	.guide.calme .appel {
		transform: none;
		transition: opacity 0.15s ease;
	}

	@media (prefers-reduced-motion: reduce) {
		.bulle {
			animation: fondu 0.15s ease both;
		}

		.appel {
			transform: none;
			transition: opacity 0.15s ease;
		}

		.sources,
		.guide.jeu .socle {
			animation: none;
		}
	}
</style>
