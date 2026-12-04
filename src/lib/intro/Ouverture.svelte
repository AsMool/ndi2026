<script lang="ts">
	import { onMount, tick, untrack } from 'svelte';
	import { abonner, attendre } from '../horloge';
	import { visite } from '../etat.svelte';
	import { son } from '../son/moteur';
	import { creerScene, type Scene } from '../gl/scene';
	import Pingu from '../pingu/Pingu.svelte';
	import Frugal from '../frugal/Frugal.svelte';
	import Obscure from '../frugal/Obscure.svelte';
	import type { Humeur, ActionPingu, ExpressionFrugal } from '../types';

	interface Props {
		onfini: () => void;
	}
	let { onfini }: Props = $props();

	type Etape = 'base' | 'envoi' | 'tunnel' | 'rencontre' | 'retour';
	type Voix = 'obscure' | 'recit';

	let etape = $state<Etape>('base');
	let saisie = $state('');
	let lignesTerminal = $state<string[]>([]);
	let aspire = $state(false);
	let eclair = $state<'' | 'ambre' | 'blanc'>('');
	let annee = $state(2026);
	/** Avancée de Pingu sur l'axe 2026 → 2046, de 0 à 1. */
	let trajet = $state(0);
	let arrive = $state(false);
	let presence = $state(0);
	let expression = $state<ExpressionFrugal>('neutre');
	let graine = $state<'cachee' | 'haut' | 'bas' | 'rangee'>('cachee');
	let secousse = $state(false);
	/** Les fenêtres d'erreur qui s'empilent sur l'écran du terminal, à la manière de 2006. */
	let erreurs = $state<number[]>([]);
	let autorise = $state(false);
	let replique = $state<{ qui: Voix; texte: string; fort?: boolean } | null>(null);
	let affiche = $state(0);
	let annonce = $state('');
	let peutSuivre = $state(false);
	/** Durée de la tenue en cours (0 : pas de compte à rebours), et son rang pour relancer la jauge. */
	let attente = $state(0);
	let tourAttente = $state(0);
	let humeur = $state<Humeur>('ennui');
	let action = $state<ActionPingu>('repos');
	let regard = $state({ x: -0.8, y: 0.1 });
	let pinguTombe = $state(false);
	let oublie = $state(false);
	let frugalSort = $state(false);
	let pret = $state(false);
	let autoTape = $state(false);

	let largeur = $state(1280);
	let lScene = $state(0);
	let hScene = $state(0);
	let lRail = $state(0);
	let generation = $state(0);

	let racine: HTMLElement;
	let champ = $state<HTMLInputElement>();
	let boutonSuite = $state<HTMLButtonElement>();
	let boutonEntrer = $state<HTMLButtonElement>();
	let toileAurore = $state<HTMLCanvasElement>();
	let toileTunnel = $state<HTMLCanvasElement>();
	let aurore: Scene | null = null;
	let tunnel: Scene | null = null;
	let pAurore: Record<string, number> = { intensite: 0.7, vent: 0.4, aspiration: 0 };
	let pTunnel: Record<string, number> = { avance: 0, vitesse: 0.3, chaos: 0, fondu: 0 };
	let annule = false;
	let suivant: (() => void) | null = null;
	let armer: (() => void) | null = null;
	let dernierAppui = 0;

	const calme = $derived(visite.calme);
	const petit = $derived(largeur < 760);
	const TOUCHES = 'azertyuiopqsdfghjklmwxcvbn';
	interface Erreur {
		titre: string;
		texte: string;
		boutons: string[];
		icone: 'stop' | 'alerte' | 'question';
	}
	/** Le terminal n'a jamais vu de message pareil : il empile ses erreurs, puis cède. */
	const ERREURS: Erreur[] = [
		{
			titre: 'Horloge système',
			texte: 'L’horloge de la base indique 2046. Continuer quand même ?',
			boutons: ['Oui', 'Non'],
			icone: 'question'
		},
		{
			titre: 'port2046.exe',
			texte: 'port2046.exe a rencontré un problème et doit fermer. Nous sommes désolés du désagrément.',
			boutons: ['Envoyer le rapport', 'Ne pas envoyer'],
			icone: 'stop'
		},
		{
			titre: 'Mémoire insuffisante',
			texte: 'Vingt ans ne tiennent pas dans 64 Ko. Fermez quelques années et réessayez.',
			boutons: ['OK'],
			icone: 'alerte'
		},
		{
			titre: 'Demande d’accès',
			texte: 'Un programme inconnu veut emmener Pingu en 2046. Autoriser ?',
			boutons: ['Autoriser', 'Refuser'],
			icone: 'question'
		}
	];
	const TEXTE_VOYAGE = 'Le terminal l’avale. Vingt ans passent en quelques secondes.';

	// La rencontre se cale sur la hauteur libre au-dessus du texte : les yeux de l'IA obscure
	// occupent tout l'espace entre la barre et Pingu, sans jamais en sortir.
	const taillePingu2046 = $derived(Math.round(Math.max(56, Math.min(104, hScene * 0.17))));
	const hautYeux = $derived(petit ? 120 : 72);
	const zoneYeux = $derived(Math.max(36, hScene - 18 - taillePingu2046 - 14 - hautYeux));
	// La paire d'yeux fait 15 % de la largeur du dessin et 12 % de sa hauteur.
	const tailleObscure = $derived(Math.round(Math.min(lScene * 4.05, hScene * 3.4, zoneYeux * 7.9)));
	const yYeux = $derived(Math.round(hautYeux + zoneYeux / 2));
	const yGraine = $derived(
		graine === 'cachee' || graine === 'haut'
			? yYeux + tailleObscure * 0.085
			: graine === 'bas'
				? hScene - 18 - taillePingu2046 - 60
				: hScene - 18 - taillePingu2046 * 0.45
	);
	const taillePinguRetour = $derived(Math.round(Math.max(130, Math.min(250, hScene * 0.38))));

	/** Espaces insécables de la typographie française, pour qu'un signe ne commence jamais une ligne. */
	const typo = (s: string) => s.replace(/ ([:;?!»])/g, ' $1').replace(/« /g, '« ');

	/** Anime une valeur de 0 à 1 sur la durée donnée. En version calme, saute à la fin. */
	function animer(ms: number, f: (t: number) => void, courbe = (t: number) => t) {
		return new Promise<void>((fin) => {
			if (calme || annule) {
				f(1);
				fin();
				return;
			}
			// Le temps réel, pas le nombre d'images : la durée tient même sur une machine lente.
			const debut = performance.now();
			const arret = abonner(() => {
				const t = calme || annule ? 1 : Math.min(1, (performance.now() - debut) / ms);
				f(courbe(t));
				if (t >= 1) {
					arret();
					fin();
				}
			});
		});
	}
	const douce = (t: number) => t * t * (3 - 2 * t);
	const entre = (t: number) => t * t * t;

	/** Petit délai de mise en scène : nul en version calme. */
	const delai = (ms: number) => (calme || annule ? Promise.resolve() : attendre(ms));

	/** Attend la durée donnée, ou que le visiteur demande la suite. En version calme, seul le visiteur décide. */
	function pause(ms: number) {
		return new Promise<void>((fin) => {
			if (annule) return fin();
			let id: ReturnType<typeof setTimeout> | undefined;
			const fini = () => {
				clearTimeout(id);
				suivant = null;
				armer = null;
				attente = 0;
				fin();
			};
			suivant = fini;
			armer = () => {
				clearTimeout(id);
				attente = calme ? 0 : ms;
				tourAttente++;
				if (!calme) id = setTimeout(fini, ms);
			};
			armer();
		});
	}

	async function dire(
		qui: Voix,
		brut: string,
		options: { tenue?: number; fort?: boolean; sansPause?: boolean } = {}
	) {
		if (annule) return;
		const texte = typo(brut);
		replique = { qui, texte, fort: options.fort };
		annonce = (qui === 'obscure' ? 'L’IA obscure : ' : '') + texte;
		affiche = 0;
		peutSuivre = true;
		const pas = qui === 'obscure' ? 48 : 22;
		const debut = performance.now();
		let coupe = false;
		suivant = () => (coupe = true);
		for (let i = 1; i <= texte.length && !annule && !coupe && !calme; i++) {
			affiche = i;
			const c = texte[i - 1];
			if (qui === 'obscure' && c.trim()) son.voixObscure(c);
			await attendre(/[.,;:?!]/.test(c) ? pas * 5 : pas);
		}
		affiche = texte.length;
		suivant = null;
		if (options.sansPause || annule) return;
		// Le temps de lire à vitesse normale (19 signes par seconde), frappe comprise.
		const lecture = (texte.length / 19) * 1000 + 500;
		await pause(Math.max(options.tenue ?? 900, lecture - (performance.now() - debut)));
	}

	function suite() {
		suivant?.();
	}

	function reglerAurore(p: Record<string, number>) {
		pAurore = { ...pAurore, ...p };
		aurore?.regler(p);
	}
	function reglerTunnel(p: Record<string, number>) {
		pTunnel = { ...pTunnel, ...p };
		tunnel?.regler(p);
	}

	/** Le visiteur change de version en cours de route : les fonds repartent dans le bon mode. */
	async function refaireScenes() {
		aurore?.detruire();
		tunnel?.detruire();
		aurore = tunnel = null;
		generation++;
		await tick();
		if (annule) return;
		if (toileAurore) {
			aurore = creerScene(toileAurore, 'aurore', { calme });
			aurore?.regler(pAurore);
		}
		if (toileTunnel) {
			tunnel = creerScene(toileTunnel, 'tunnel', { calme });
			tunnel?.regler(pTunnel);
			if (etape === 'rencontre') tunnel?.pause();
		}
	}

	function reagit() {
		autoTape = false;
		dernierAppui = performance.now();
		son.jouer('touche');
		if (humeur === 'ennui') humeur = 'curieux';
		action = 'tape';
		regard = { x: -0.9, y: 0.3 };
	}

	async function pinguTapeSeul() {
		// Personne ne tape : Pingu s'en charge. L'histoire avance même sans toucher au clavier.
		// En version calme, rien ne part tout seul.
		await attendre(9000);
		while (!annule && !calme && etape === 'base' && performance.now() - dernierAppui > 8500) {
			autoTape = true;
			humeur = 'curieux';
			action = 'tape';
			if (saisie.length >= 13) {
				await attendre(1200);
				if (autoTape && etape === 'base' && !calme) envoyer();
				return;
			}
			saisie += TOUCHES[Math.floor(Math.random() * TOUCHES.length)];
			son.jouer('touche');
			await attendre(140 + Math.random() * 260);
		}
		if (!annule && etape === 'base') pinguTapeSeul();
	}

	function soumettre(e: SubmitEvent) {
		e.preventDefault();
		envoyer();
	}

	async function envoyer() {
		if (etape !== 'base') return;
		if (!saisie.trim()) {
			for (let i = 0; i < 11; i++) saisie += TOUCHES[Math.floor(Math.random() * TOUCHES.length)];
		}
		etape = 'envoi';
		action = 'repos';
		autoTape = false;
		visite.saisie = saisie.trim().slice(0, 60);
		visite.sauver();
		son.jouer('valider');
		const envoi = `> ${visite.saisie}`;
		const recu = typo(`reçu : « ${visite.saisie} »`);
		annonce = typo(
			`Message envoyé. Le terminal répond : ${recu}. C’est noté. Puis les fenêtres d’erreur s’empilent : ${ERREURS.map((e) => e.texte).join(' ')} La demande d’accès est acceptée.`
		);
		if (calme) {
			lignesTerminal = [envoi, recu, 'C’est noté.'];
			erreurs = ERREURS.map((_, i) => i);
			autorise = true;
			humeur = 'surpris';
			peutSuivre = true;
			await pause(0);
		} else {
			lignesTerminal = [envoi];
			await delai(700);
			lignesTerminal = [...lignesTerminal, recu];
			await delai(800);
			lignesTerminal = [...lignesTerminal, 'C’est noté.'];
			son.jouer('obscure-note');
			humeur = 'doute';
			await delai(1100);
			for (let i = 0; i < ERREURS.length && !annule; i++) {
				erreurs = [...erreurs, i];
				son.jouer('erreur');
				humeur = i < 2 ? 'surpris' : 'inquiet';
				await delai(i === 0 ? 900 : 650);
			}
			// Personne ne clique : la dernière fenêtre accepte toute seule.
			autorise = true;
			son.jouer('clic');
			await delai(700);
		}
		if (annule) return;

		if (!calme) {
			// Tout est aspiré dans l'écran.
			aspire = true;
			humeur = 'panique';
			son.jouer('aspire');
			await animer(1900, (t) => reglerAurore({ aspiration: t, intensite: 0.7 + t * 0.3 }), entre);
			await delai(240);
		}
		if (annule) return;
		voyage();
	}

	async function voyage() {
		etape = 'tunnel';
		aurore?.detruire();
		aurore = null;
		pTunnel = { avance: calme ? 0.55 : 0, vitesse: 0.3, chaos: 0, fondu: 0 };
		await tick();
		tunnel = toileTunnel ? creerScene(toileTunnel, 'tunnel', { calme }) : null;
		tunnel?.regler(pTunnel);
		son.ambiance('tunnel', 0.4);
		eclair = '';
		humeur = 'panique';
		action = 'chute';
		replique = { qui: 'recit', texte: TEXTE_VOYAGE };
		affiche = TEXTE_VOYAGE.length;
		annonce = `${TEXTE_VOYAGE} 2026, puis 2046.`;

		await animer(
			6200,
			(t) => {
				const a = t * 0.86;
				reglerTunnel({ avance: a, vitesse: 0.25 + Math.sin(t * Math.PI) * 0.3 });
				son.regler('avance', a);
				annee = Math.round(2026 + t * 20);
				trajet = t;
			},
			douce
		);
		annee = 2046;
		trajet = 1;
		arrive = true;
		humeur = 'etourdi';
		if (calme) {
			reglerTunnel({ avance: 0.55, vitesse: 0.3 });
			peutSuivre = true;
			await pause(0);
		} else {
			await animer(
				2300,
				(t) => {
					reglerTunnel({ avance: 0.86 + t * 0.14, vitesse: 0.3 * (1 - t) });
					son.regler('avance', 0.86 + t * 0.14);
				},
				douce
			);
		}
		if (annule) return;
		rencontre();
	}

	async function rencontre() {
		replique = null;
		etape = 'rencontre';
		action = 'repos';
		humeur = 'inquiet';
		regard = { x: 0, y: -1 };
		expression = 'neutre';
		reglerTunnel({ avance: 1, vitesse: 0 });
		tunnel?.pointeur(0, 0);
		son.ambiance('obscure', 2);
		await animer(1800, (t) => (presence = t * 0.3), douce);
		// Le fond du tunnel s'est effacé : il ne calcule plus rien pendant qu'elle parle.
		tunnel?.pause();
		humeur = 'surpris';
		await dire('obscure', 'Tu as tapé n’importe quoi.', { tenue: 1100 });
		son.jouer('obscure-note');
		await dire('obscure', 'C’est noté.', { tenue: 1200 });
		humeur = 'emerveille';
		animer(3200, (t) => (presence = 0.3 + t * 0.7), douce);
		await dire(
			'recit',
			'Autour de lui, 2046. Des années dures sont passées par là. On y vit pourtant bien : avec peu, et intelligemment.'
		);
		humeur = 'curieux';
		await dire('obscure', 'Tu ne peux pas rester. Le passage ne tient pas.', { tenue: 1200 });
		graine = 'haut';
		await delai(400);
		graine = 'bas';
		await dire('obscure', 'Emporte ceci.', { tenue: 1700 });
		graine = 'rangee';
		son.jouer('frugal-note');
		await dire(
			'recit',
			'Dans sa balise, elle glisse une graine : Frugal, une IA de quelques kilo-octets qui marche sans réseau. Elle grandira.'
		);
		humeur = 'emu';
		expression = 'content';
		await dire('obscure', 'Montre-leur. S’ils ne rêvent pas de ce futur, il n’arrivera pas.', {
			tenue: 3000,
			fort: true
		});
		if (annule) return;
		retour();
	}

	async function retour() {
		replique = null;
		humeur = 'panique';
		action = 'chute';
		son.jouer('retour');
		son.ambiance('silence', 0.3);
		presence = 0;
		graine = 'cachee';
		if (!calme) {
			// Le passage se referme : le tunnel revient, à l'envers, sans à-coups.
			secousse = true;
			tunnel?.reprendre();
			await animer(1600, (t) => reglerTunnel({ avance: 1 - t, chaos: 0.1, vitesse: 0.35 }), douce);
			await delai(200);
		}
		if (annule) return;
		etape = 'retour';
		tunnel?.detruire();
		tunnel = null;
		son.ambiance('banquise', 1.5);
		await tick();
		eclair = '';
		pinguTombe = true;
		action = 'chute';
		await delai(780);
		action = 'atterrit';
		son.jouer('atterrit');
		humeur = 'etourdi';
		await delai(320);
		action = 'repos';
		await dire(
			'recit',
			'3 décembre 2026. Pour Pingu, le voyage a duré quelques minutes. Ici, six mois ont passé.'
		);
		if (!calme) action = 'secoue';
		humeur = 'oubli';
		oublie = true;
		delai(900).then(() => (action = 'repos'));
		await dire(
			'recit',
			'Ce qu’il a vu en 2046 s’efface déjà de sa mémoire. Il lui reste une nuit, la Nuit de l’Info, pour le montrer.'
		);
		action = 'repos';
		humeur = 'content';
		regard = { x: 0.9, y: 0.3 };
		frugalSort = true;
		son.jouer('frugal-note');
		await dire(
			'recit',
			'De sa balise sort Frugal. Ensemble, ils construisent un musée : vingt ans derrière nous, vingt ans devant.',
			{ sansPause: true }
		);
		if (annule) return;
		peutSuivre = false;
		pret = true;
	}

	function terminer() {
		if (annule) return;
		annule = true;
		suivant?.();
		son.ambiance('silence', 0.6);
		if (!visite.saisie) visite.saisie = saisie.trim().slice(0, 60);
		visite.introVue = true;
		visite.sauver();
		onfini();
	}

	function basculerSon() {
		visite.sonChoisi = true;
		if (son.actif) {
			son.couper();
			visite.son = false;
			visite.sauver();
		} else {
			son.activer().then(() => {
				visite.son = true;
				visite.sauver();
				son.ambiance(
					etape === 'tunnel'
						? 'tunnel'
						: etape === 'rencontre'
							? 'obscure'
							: etape === 'envoi'
								? 'silence'
								: 'banquise'
				);
			});
		}
	}

	/** Filet pour les navigateurs sans overflow: clip : l'ouverture ne défile jamais. */
	function recaler() {
		if (racine.scrollTop || racine.scrollLeft) racine.scrollTo(0, 0);
	}

	function basculerCalme() {
		visite.calme = !visite.calme;
		visite.sauver();
	}

	function pointeur(e: PointerEvent) {
		const x = (e.clientX / innerWidth) * 2 - 1;
		const y = (e.clientY / innerHeight) * 2 - 1;
		aurore?.pointeur(x, y);
		if (etape === 'tunnel') tunnel?.pointeur(x, y);
		if (etape === 'base' && action !== 'tape') regard = { x: x * 0.6 - 0.4, y };
	}

	function clavier(e: KeyboardEvent) {
		if (annule || e.defaultPrevented) return;
		if (e.key === 'Escape') {
			e.preventDefault();
			terminer();
			return;
		}
		// Entrée ou Espace font avancer le récit, même si le focus n'est sur aucun bouton.
		const cible = e.target as HTMLElement | null;
		if (cible?.closest('button, input, a, select, textarea')) return;
		if (etape !== 'base' && suivant && (e.key === 'Enter' || e.key === ' ' || e.key === 'ArrowRight')) {
			e.preventDefault();
			suite();
		}
	}

	/** Donne le focus au bouton du récit si le visiteur n'en a pas déjà un dans l'ouverture. */
	function reprendreFocus(bouton: HTMLElement | undefined) {
		if (!bouton || !racine) return;
		const a = document.activeElement;
		if (a && a !== document.body && racine.contains(a)) return;
		bouton.focus({ preventScroll: true });
	}

	$effect(() => {
		reprendreFocus(boutonEntrer ?? boutonSuite);
	});

	let premierPassage = true;
	$effect(() => {
		void calme;
		if (premierPassage) {
			premierPassage = false;
			return;
		}
		untrack(() => {
			armer?.();
			refaireScenes();
		});
	});

	onMount(() => {
		aurore = toileAurore ? creerScene(toileAurore, 'aurore', { calme }) : null;
		aurore?.regler(pAurore);
		dernierAppui = performance.now();
		pinguTapeSeul();
		champ?.focus({ preventScroll: true });
		const relache = setInterval(() => {
			if (etape === 'base' && action === 'tape' && performance.now() - dernierAppui > 500 && !autoTape)
				action = 'repos';
		}, 250);
		return () => {
			annule = true;
			suivant?.();
			clearInterval(relache);
			aurore?.detruire();
			tunnel?.detruire();
		};
	});

	const texteVisible = $derived(replique ? replique.texte.slice(0, affiche) : '');
	const avecTexte = $derived(etape === 'tunnel' || etape === 'rencontre' || etape === 'retour');
</script>

<svelte:window onpointermove={pointeur} onkeydown={clavier} />

<section
	bind:this={racine}
	bind:clientWidth={largeur}
	class="ouverture etape-{etape}"
	class:aspire
	class:calme
	class:secousse
	onscroll={recaler}
	aria-label="Ouverture : comment Pingu est allé en 2046"
>
	{#key generation}
		{#if etape === 'base' || etape === 'envoi'}
			<canvas bind:this={toileAurore} class="toile aurore" aria-hidden="true"></canvas>
		{/if}
		{#if etape === 'tunnel' || etape === 'rencontre'}
			<canvas bind:this={toileTunnel} class="toile tunnel" aria-hidden="true"></canvas>
		{/if}
	{/key}

	<div class="commandes">
		<button class="discret" onclick={basculerSon} aria-pressed={visite.son}>
			<i class="voyant" aria-hidden="true"></i>Son
		</button>
		<button class="discret" onclick={basculerCalme} aria-pressed={visite.calme} aria-label="Version calme">
			<i class="voyant" aria-hidden="true"></i><span class="long">Version calme</span><span
				class="court">Calme</span
			>
		</button>
		<button class="passer" onclick={terminer} aria-keyshortcuts="Escape">Passer l’intro</button>
	</div>

	<!-- Une seule zone d'annonce, toujours présente : chaque texte qui apparaît y passe. -->
	<p class="hors-ecran" aria-live="polite" aria-atomic="true">{annonce}</p>

	{#if etape === 'base' || etape === 'envoi'}
		<div class="base">
			<div class="fenetre" aria-hidden="true"><i></i><i></i><i></i></div>

			<header class="recit-haut">
				<p class="lieu">Antarctique, 21 juin 2026 · nuit polaire</p>
				<h1>
					Pingu, le pingouin de la base, s’ennuie. Il n’y a pas de réseau, et sur le vieux terminal
					une IA que personne ne connaît attend un message.
				</h1>
			</header>

			<div class="poste">
				<div class="terminal">
					<div class="ecran" onclick={() => champ?.focus()} role="presentation">
						<div class="defile">
							<div class="texte">
								<p class="ligne dim">KPS-OS · base antarctique · hivernage, jour 48</p>
								<p class="ligne dim">21 juin 2026, 03 h 12. Dehors : −63 °C.</p>
								<p class="ligne dim">Réseau : aucun. Comme d’habitude.</p>
								<p class="ligne">&nbsp;</p>
								<p class="ligne">Un service inconnu écoute sur le port 2046.</p>
								<p class="ligne">Il attend un message.</p>
								<p class="ligne">&nbsp;</p>
								{#if etape === 'base'}
									<form id="message-terminal" class="invite" onsubmit={soumettre}>
										<span aria-hidden="true">&gt;&nbsp;</span>
										<span class="tape" aria-hidden="true">{saisie}<b class="curseur"></b></span>
										<input
											bind:this={champ}
											bind:value={saisie}
											oninput={reagit}
											aria-label="Votre message au terminal : tapez n’importe quoi, puis Entrée"
											maxlength="60"
											autocomplete="off"
											autocapitalize="off"
											autocorrect="off"
											spellcheck="false"
											enterkeyhint="send"
										/>
									</form>
								{:else}
									{#each lignesTerminal as l, i (i)}
										<p class="ligne">{l || ' '}</p>
									{/each}
								{/if}
							</div>
						</div>
						{#each erreurs as n (n)}
							{@const e = ERREURS[n]}
							<div class="erreur" style="--n: {n}" aria-hidden="true">
								<p class="e-titre"><span>{e.titre}</span><i class="e-fermer"></i></p>
								<div class="e-corps">
									<i class="e-icone {e.icone}"></i>
									<p>{e.texte}</p>
								</div>
								<p class="e-boutons">
									{#each e.boutons as b, j (b)}
										<span class:defaut={j === 0} class:presse={autorise && n === ERREURS.length - 1 && j === 0}>{b}</span>
									{/each}
								</p>
							</div>
						{/each}
						<i class="chauffe" aria-hidden="true"></i>
					</div>
					<div class="socle" aria-hidden="true"></div>
				</div>

				<div class="pingu-base">
					<Pingu {humeur} {action} {regard} {calme} sens={-1} taille={petit ? 128 : 230} fond="#0d1326" />
				</div>
			</div>

			<!-- Après l'envoi la consigne reste en place, invisible : le moniteur ne bouge pas d'un pixel. -->
			<div class="consigne" class:partie={etape !== 'base'}>
				<p>
					<span class="au-clavier"><strong>Tapez n’importe quoi</strong>, puis Entrée.</span>
					<span class="au-doigt"><strong>Touchez l’écran</strong> et tapez n’importe quoi.</span>
				</p>
				<button class="envoyer" type="submit" form="message-terminal">Envoyer</button>
			</div>
		</div>
	{/if}

	{#if avecTexte}
		<div class="scene" bind:clientWidth={lScene} bind:clientHeight={hScene}>
			{#if etape === 'tunnel'}
				<div class="voyage">
					<p class="annee" class:arrive aria-hidden="true">{annee}</p>
					<div class="axe" bind:clientWidth={lRail} aria-hidden="true">
						<i class="trait"></i>
						<i class="trait parcouru" style:clip-path="inset(-2px {(1 - trajet) * 100}% -2px 0)"></i>
						<span class="borne depart">2026</span>
						<span class="borne arrivee" class:arrive>2046</span>
						<div class="pingu-vol" style:transform="translateX({trajet * lRail}px)">
							<div class="culbute">
								<Pingu {humeur} action="chute" {calme} taille={petit ? 72 : 104} fond="#0b1020" />
							</div>
						</div>
					</div>
				</div>
			{/if}

			{#if etape === 'rencontre'}
				<p class="lieu lieu-scene">2046 · vingt ans plus tard</p>
				<div
					class="geante"
					style:--s="{tailleObscure}px"
					style:transform="translateY({yYeux}px)"
				>
					<Obscure {presence} {calme} {expression} regard={{ x: 0, y: 0.55 }} titre="L’IA obscure" />
				</div>
				<i class="horizon" aria-hidden="true"></i>
				<div
					class="graine graine-{graine}"
					style:transform="translateY({yGraine}px) scale({graine === 'rangee' ? 0.2 : graine === 'bas' ? 0.8 : 1})"
					aria-hidden="true"
				>
					<Frugal stade={0} expression="neutre" taille={56} {calme} titre="Frugal" />
				</div>
				<div class="pingu-2046" style:font-size="{taillePingu2046}px">
					<Pingu {humeur} {action} {regard} {calme} taille={taillePingu2046} fond="#07080d" />
					<i class="balise" class:allumee={graine === 'rangee'} aria-hidden="true"></i>
				</div>
			{/if}

			{#if etape === 'retour'}
				<p class="lieu lieu-scene">Antarctique, 3 décembre 2026 · six mois plus tard</p>
				<div class="decor" aria-hidden="true">
					<i class="soleil"></i>
					<i class="cretes loin"></i>
					<i class="cretes"></i>
					<svg class="station" viewBox="0 0 120 70">
						<path d="M96 18V1M90 6h12" stroke="#5b6680" stroke-width="2" fill="none" />
						<path d="M24 44v18M59 44v18M94 44v18" stroke="#5b6680" stroke-width="3" fill="none" />
						<path d="M14 30q0-14 16-14h58q16 0 16 14v14H14z" fill="#a8483a" />
						<path d="M14 37h90v7H14z" fill="#873328" />
						<rect x="28" y="23" width="12" height="9" rx="2" fill="#f2b25c" />
						<rect x="50" y="23" width="12" height="9" rx="2" fill="#27314f" />
						<rect x="72" y="23" width="12" height="9" rx="2" fill="#27314f" />
					</svg>
					<i class="banquise"></i>
				</div>
				<div class="pingu-retour" class:tombe={pinguTombe} style:font-size="{taillePinguRetour}px">
					<div class="eclats" class:oublie aria-hidden="true">
						<i></i><i></i><i></i><i></i><i></i><i></i><i></i>
					</div>
					<Pingu {humeur} {action} {calme} {regard} taille={taillePinguRetour} fond="#f4f7fb" ombre />
					<i class="balise allumee" aria-hidden="true"></i>
				</div>
				<div
					class="frugal-retour"
					class:sort={frugalSort}
					style:--depart="{taillePinguRetour * 0.16}px"
					style:--arrivee="{taillePinguRetour * (petit ? 0.42 : 0.56)}px"
				>
					<Frugal
						stade={0}
						expression="content"
						taille={Math.round(taillePinguRetour * 0.36)}
						{calme}
						titre="Frugal"
					/>
				</div>
			{/if}
		</div>
	{/if}

	{#if avecTexte || peutSuivre}
		<div class="bas" class:avec-texte={avecTexte}>
			{#if avecTexte}
				<div class="replique">
					{#if replique}
						<p
							class="voix-{replique.qui}"
							class:fort={replique.fort}
							aria-hidden="true"
						>
							{texteVisible}<span class="reste">{replique.texte.slice(affiche)}</span>
						</p>
					{/if}
				</div>
			{/if}
			<div class="pied">
				{#if pret}
					<button bind:this={boutonEntrer} class="entrer" onclick={terminer}>Entrer dans le musée</button>
				{:else if peutSuivre}
					<button bind:this={boutonSuite} class="suite" onclick={suite}>
						Suite
						{#if attente > 0}
							{#key tourAttente}
								<i class="jauge" style:animation-duration="{attente}ms" aria-hidden="true"></i>
							{/key}
						{/if}
					</button>
				{/if}
			</div>
		</div>
	{/if}

	{#if eclair}
		<div class="eclair {eclair}" aria-hidden="true"></div>
	{/if}
</section>

<style>
	.ouverture {
		--marge: clamp(1rem, 3vw, 2.75rem);
		--haut: clamp(4.5rem, 9vh, 6rem);
		position: fixed;
		inset: 0;
		z-index: 100;
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		grid-template-rows: minmax(0, 1fr) auto;
		/* clip, pas hidden : rien ne peut faire défiler l'ouverture, même une prise de focus. */
		overflow: hidden;
		overflow: clip;
		background: linear-gradient(#0b1020, #121a30 70%, #1b2440);
		color: var(--banquise);
		font-family: var(--f-guide);
	}
	.toile {
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
		max-width: none;
	}
	.etape-rencontre,
	.etape-tunnel {
		background: #07080d;
	}
	/* Devant l'IA obscure il ne reste que le vide : le tunnel s'efface, puis revient quand le passage lâche. */
	.etape-rencontre .tunnel {
		opacity: 0;
		transition: opacity 1.4s ease-out;
	}
	.etape-rencontre.secousse .tunnel {
		opacity: 1;
		transition: opacity 0.9s ease-in;
	}

	.commandes {
		position: absolute;
		top: clamp(0.75rem, 2vw, 1.5rem);
		right: clamp(0.75rem, 2vw, 1.5rem);
		z-index: 20;
		display: flex;
		gap: 0.5rem;
		align-items: center;
	}
	.commandes button {
		display: inline-flex;
		align-items: center;
		gap: 0.5rem;
		min-height: 2.75rem;
		padding: 0 1rem;
		border-radius: 999px;
		border: 1px solid #47506b;
		background: var(--nuit);
		color: var(--banquise);
		font-size: 0.92rem;
		white-space: nowrap;
	}
	.commandes .passer {
		background: var(--banquise);
		color: var(--encre);
		border-color: var(--banquise);
		font-weight: 700;
	}
	.voyant {
		width: 0.6rem;
		height: 0.6rem;
		border-radius: 50%;
		border: 1.5px solid currentColor;
		flex: none;
	}
	.commandes button[aria-pressed='true'] {
		border-color: var(--ambre);
	}
	.commandes button[aria-pressed='true'] .voyant {
		background: var(--ambre);
		border-color: var(--ambre);
	}
	.court {
		display: none;
	}
	.etape-retour .commandes .discret {
		background: #fff;
		color: var(--encre);
		border-color: #7d8798;
	}
	.etape-retour .commandes .passer {
		background: var(--encre);
		color: var(--banquise);
		border-color: var(--encre);
	}
	.etape-retour .commandes button[aria-pressed='true'] {
		border-color: var(--ambre-sombre);
	}
	.etape-retour .commandes button[aria-pressed='true'] .voyant {
		background: var(--ambre-sombre);
		border-color: var(--ambre-sombre);
	}

	.lieu {
		font-family: var(--f-terminal);
		font-size: 1.35rem;
		line-height: 1.15;
		color: var(--ambre);
		letter-spacing: 0.02em;
	}
	.lieu-scene {
		position: absolute;
		top: var(--haut);
		left: var(--marge);
		right: var(--marge);
		z-index: 3;
		animation: apparait 0.8s var(--doux) both;
	}
	.etape-retour .lieu {
		color: #24407f;
	}

	/* La base */
	.base {
		grid-column: 1;
		grid-row: 1 / -1;
		position: relative;
		min-height: 0;
		display: grid;
		grid-template-rows: auto minmax(0, 1fr) auto;
		padding: var(--haut) var(--marge) clamp(0.9rem, 3vh, 2rem);
		gap: 1rem;
	}
	.base::after {
		/* Le plancher de la base : tout ce qui est devant la fenêtre. */
		content: '';
		position: absolute;
		inset: auto 0 0 0;
		height: 17%;
		background: linear-gradient(#0a0e1c, #05070f);
		border-top: 1px solid rgba(241, 238, 232, 0.08);
		z-index: 0;
	}
	.fenetre {
		position: absolute;
		inset: 0 0 17% 0;
		pointer-events: none;
	}
	.fenetre i {
		position: absolute;
		background: #070a14;
	}
	.fenetre i:nth-child(1) {
		left: 27%;
		top: 0;
		bottom: 0;
		width: 10px;
	}
	.fenetre i:nth-child(2) {
		left: 73%;
		top: 0;
		bottom: 0;
		width: 10px;
	}
	.fenetre i:nth-child(3) {
		left: 0;
		right: 0;
		top: 0;
		height: 14px;
	}
	.recit-haut {
		position: relative;
		z-index: 2;
		max-width: 44rem;
	}
	h1 {
		font-size: clamp(1.2rem, 2.3vw, 1.9rem);
		line-height: 1.32;
		font-weight: 500;
		text-wrap: pretty;
		margin-top: 0.35rem;
		text-shadow: 0 1px 12px rgba(11, 16, 32, 0.9);
	}
	.poste {
		position: relative;
		z-index: 2;
		align-self: end;
		display: flex;
		align-items: flex-end;
		justify-content: center;
		gap: clamp(0.5rem, 3vw, 3rem);
		padding-bottom: 3vh;
		min-height: 0;
	}
	.terminal {
		/* Jamais plus haut que la place libre : l'écran garde ses proportions même sur un petit téléphone. */
		flex: 0 1 min(600px, 62vh);
		min-width: 0;
		filter: drop-shadow(0 30px 40px rgba(0, 0, 0, 0.55));
		transition: transform 1.9s cubic-bezier(0.7, 0, 0.84, 0);
	}
	.ecran {
		--bord: clamp(10px, 2vw, 18px);
		position: relative;
		aspect-ratio: 4 / 3;
		border-radius: 26px / 30px;
		border: var(--bord) solid #cfc9bb;
		border-bottom-width: clamp(16px, 3vw, 30px);
		background: radial-gradient(120% 90% at 50% 45%, #241707 0%, #120b04 70%, #070402 100%);
		box-shadow:
			inset 0 0 0 2px #8f8a7c,
			inset 0 0 60px rgba(0, 0, 0, 0.8),
			0 0 0 2px #a8a294;
		font-family: var(--f-terminal);
		font-size: clamp(1.05rem, 2.6vw, 1.55rem);
		line-height: 1.12;
		color: var(--ambre);
		text-shadow: 0 0 9px rgba(242, 178, 92, 0.65);
		overflow: hidden;
		cursor: text;
	}
	.ecran:has(input:focus-visible) {
		outline: 3px solid var(--ambre);
		outline-offset: 4px;
	}
	/* Comme un vrai terminal : le texte part du haut, et quand l'écran est plein les lignes du haut sortent. */
	.defile {
		--m: clamp(0.8rem, 2.6vw, 1.8rem);
		position: absolute;
		inset: var(--m);
		/* Un nombre entier de lignes : le défilement ne coupe jamais une ligne en deux. */
		bottom: auto;
		height: calc(100% - 2 * var(--m));
		height: round(down, calc(100% - 2 * var(--m)), 1.12em);
		display: flex;
		flex-direction: column;
		justify-content: flex-end;
		overflow: hidden;
	}
	.texte {
		flex: none;
		margin-bottom: auto;
	}
	.ecran::before {
		/* Lignes de balayage du tube. */
		content: '';
		position: absolute;
		inset: 0;
		z-index: 1;
		background: repeating-linear-gradient(rgba(0, 0, 0, 0.26) 0 1px, transparent 1px 3px);
		pointer-events: none;
	}
	.ecran::after {
		content: '';
		position: absolute;
		inset: 0;
		z-index: 1;
		background: radial-gradient(60% 40% at 30% 12%, rgba(255, 255, 255, 0.07), transparent);
		pointer-events: none;
	}
	.chauffe {
		position: absolute;
		inset: 0;
		z-index: 2;
		background: radial-gradient(120% 90% at 50% 45%, #fff3da 0%, #f2b25c 55%, #7a4a12 100%);
		opacity: 0;
		pointer-events: none;
		transition: opacity 1.9s cubic-bezier(0.7, 0, 0.84, 0);
	}
	.aspire .chauffe {
		opacity: 1;
	}
	.socle {
		width: 46%;
		height: 16px;
		margin: 0 auto;
		background: linear-gradient(#bdb7a8, #8f8a7c);
		border-radius: 0 0 10px 10px;
	}
	.ligne {
		white-space: pre-wrap;
		overflow-wrap: anywhere;
	}
	.dim {
		opacity: 0.62;
	}
	/* Fenêtres d'erreur, couleurs du thème XP (XP.css, licence MIT) : posées sur l'écran du terminal,
	   pas sur celui du visiteur. */
	.erreur {
		position: absolute;
		z-index: 1;
		left: calc(10% + var(--n) * 5%);
		top: calc(8% + var(--n) * 9%);
		width: min(78%, 330px);
		padding: 0 3px 3px;
		background: #ece9d8;
		border-top-left-radius: 7px;
		border-top-right-radius: 7px;
		box-shadow:
			inset -1px -1px #00138c,
			inset 1px 1px #0831d9,
			inset -2px -2px #001ea0,
			inset 2px 2px #166aee,
			inset -3px -3px #003bda,
			inset 3px 3px #0855dd,
			4px 6px 14px rgba(0, 0, 0, 0.5);
		font-family: Tahoma, Verdana, 'DejaVu Sans', sans-serif;
		font-size: clamp(9px, 1.5vw, 12px);
		line-height: 1.35;
		color: #000;
		text-shadow: none;
		cursor: default;
		animation: surgit 0.18s ease-out both;
	}
	.erreur p {
		margin: 0;
	}
	.e-titre {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 6px;
		margin: 0 -3px !important;
		padding: 3px 4px 3px 7px;
		font-family: 'Trebuchet MS', 'Fira Sans', Tahoma, sans-serif;
		font-weight: 700;
		color: #fff;
		text-shadow: 1px 1px #0f1089;
		background: linear-gradient(
			180deg,
			#0997ff 0%,
			#0053ee 8%,
			#0050ee 40%,
			#0066ff 88%,
			#0066ff 93%,
			#005bff 95%,
			#003dd7 96%,
			#003dd7 100%
		);
		border-top-left-radius: 7px;
		border-top-right-radius: 6px;
	}
	.e-titre span {
		white-space: nowrap;
		overflow: hidden;
		text-overflow: ellipsis;
	}
	.e-fermer {
		flex: none;
		width: 1.6em;
		height: 1.6em;
		background: url('/xp/close.svg') center / contain no-repeat;
	}
	.e-corps {
		display: flex;
		gap: 0.8em;
		align-items: flex-start;
		padding: 0.9em 0.8em 0.6em;
	}
	.e-icone {
		flex: none;
		display: grid;
		place-items: center;
		width: 2.6em;
		height: 2.6em;
		border-radius: 50%;
		font-style: normal;
		font-weight: 700;
		font-size: 1.1em;
		color: #fff;
		box-shadow: inset 0 -3px 5px rgba(0, 0, 0, 0.25), 0 1px 2px rgba(0, 0, 0, 0.3);
	}
	.e-icone.stop {
		background: radial-gradient(circle at 35% 30%, #ff8a7a, #d81e05 70%);
	}
	.e-icone.stop::before {
		content: '×';
		font-size: 1.5em;
		line-height: 1;
	}
	.e-icone.question {
		background: radial-gradient(circle at 35% 30%, #9cc4ff, #1f5fd6 70%);
	}
	.e-icone.question::before {
		content: '?';
	}
	.e-icone.alerte {
		border-radius: 0;
		clip-path: polygon(50% 0, 100% 100%, 0 100%);
		background: linear-gradient(#ffe46b, #f2b705);
		color: #000;
		box-shadow: none;
		padding-top: 0.5em;
	}
	.e-icone.alerte::before {
		content: '!';
	}
	.e-boutons {
		display: flex;
		justify-content: center;
		flex-wrap: wrap;
		gap: 0.5em;
		padding: 0.2em 0.6em 0.6em;
	}
	.e-boutons span {
		min-width: 6em;
		padding: 0.25em 0.8em;
		text-align: center;
		border: 1px solid #003c74;
		border-radius: 3px;
		background: linear-gradient(180deg, #fff 0%, #ecebe5 86%, #d8d0c4 100%);
	}
	.e-boutons .defaut {
		box-shadow:
			inset -1px 1px #cee7ff,
			inset 1px 2px #98b8ea,
			inset -2px 2px #bcd4f6,
			inset 1px -1px #89ade4,
			inset 2px -2px #89ade4;
	}
	.e-boutons .presse {
		background: linear-gradient(180deg, #cdcac3 0%, #e3e3db 8%, #e5e5de 94%, #f2f2f1 100%);
		box-shadow: none;
	}
	@keyframes surgit {
		from {
			opacity: 0;
			transform: scale(0.96);
		}
	}
	.invite {
		display: flex;
		position: relative;
		min-height: 1.12em;
	}
	.invite input {
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
		padding: 0;
		opacity: 0;
		border: 0;
		background: none;
		/* 16 px au moins : en dessous, certains téléphones zooment à la prise de focus. */
		font-size: 1rem;
	}
	.tape {
		overflow-wrap: anywhere;
		min-width: 0;
	}
	.curseur {
		display: inline-block;
		width: 0.55em;
		height: 0.9em;
		margin-left: 2px;
		vertical-align: -0.08em;
		background: var(--ambre);
		animation: clignote 1s steps(2) infinite;
	}
	/* Sans le focus, le curseur est creux, comme dans un terminal : on voit qu'il faut toucher l'écran. */
	.invite:not(:focus-within) .curseur {
		background: transparent;
		box-shadow: inset 0 0 0 2px var(--ambre);
		animation: none;
	}
	.pingu-base {
		flex: none;
		margin-bottom: -6px;
		transition:
			transform 1.7s cubic-bezier(0.7, 0, 0.84, 0),
			opacity 0.4s 1.3s;
	}
	.aspire .pingu-base {
		transform: translate(-28vw, -16vh) rotate(-540deg) scale(0.05);
		opacity: 0;
	}
	.aspire .terminal {
		transform: scale(1.5);
	}
	.aspire .recit-haut {
		opacity: 0;
		transition: opacity 0.6s;
	}
	.consigne {
		position: relative;
		z-index: 2;
		display: flex;
		align-items: center;
		justify-content: center;
		gap: 0.5rem 1rem;
		min-height: 3.4rem;
		font-size: 1.1rem;
		text-align: center;
	}
	.consigne.partie {
		visibility: hidden;
	}
	.consigne strong {
		color: var(--ambre);
	}
	.au-doigt {
		display: none;
	}
	@media (pointer: coarse) {
		.au-clavier {
			display: none;
		}
		.au-doigt {
			display: inline;
		}
	}
	.envoyer,
	.entrer,
	.suite {
		position: relative;
		min-height: 3rem;
		padding: 0 1.4rem;
		border-radius: 999px;
		border: 1.5px solid var(--ambre);
		background: var(--nuit);
		color: var(--ambre);
		font-weight: 700;
		white-space: nowrap;
		transition:
			background 0.2s,
			color 0.2s,
			transform 0.3s var(--ressort);
	}
	.envoyer:hover {
		background: var(--ambre);
		color: var(--encre);
	}
	.envoyer:active,
	.entrer:active,
	.suite:active {
		transform: scale(0.96);
	}

	/* Scène et bas d'écran : le texte a sa place réservée, la scène prend le reste. */
	.scene {
		grid-column: 1;
		grid-row: 1;
		position: relative;
		min-height: 0;
	}
	.bas {
		grid-column: 1;
		grid-row: 2;
		position: relative;
		z-index: 10;
		display: grid;
		justify-items: center;
		padding: 0 1rem max(clamp(0.9rem, 3vh, 2rem), env(safe-area-inset-bottom));
	}
	.replique {
		display: grid;
		align-content: center;
		width: min(47rem, 100%);
		min-height: clamp(6.5rem, 19vh, 10.5rem);
		padding-top: 0.5rem;
		text-align: center;
		text-wrap: balance;
	}
	.etape-rencontre .bas::before {
		/* Les cernes de l'IA obscure passent derrière le texte : on les éteint là où on lit. */
		content: '';
		position: absolute;
		inset: -2.5rem 0 0 0;
		z-index: -1;
		background: linear-gradient(transparent, #07080d 2.5rem);
	}
	.voix-obscure {
		font-family: var(--f-aube);
		font-weight: 300;
		font-size: clamp(1.2rem, 3vw, 2.1rem);
		line-height: 1.3;
		color: var(--ambre);
		letter-spacing: -0.01em;
	}
	.voix-obscure.fort {
		font-size: clamp(1.3rem, 3.7vw, 2.7rem);
		line-height: 1.2;
	}
	.voix-recit {
		font-size: clamp(1.05rem, 1.9vw, 1.35rem);
		line-height: 1.5;
		color: var(--banquise);
	}
	.etape-retour .voix-recit {
		color: var(--encre);
	}
	.reste {
		opacity: 0;
	}
	.pied {
		display: grid;
		place-items: center;
		min-height: 3.6rem;
	}
	.suite {
		min-height: 2.75rem;
		border-color: #6b7286;
		color: var(--banquise);
		font-weight: 500;
		overflow: hidden;
	}
	.suite:hover {
		border-color: var(--banquise);
	}
	.etape-retour .suite {
		background: #fff;
		border-color: #5b6475;
		color: var(--encre);
	}
	/* Le temps qu'il reste avant que le récit avance tout seul. */
	.jauge {
		position: absolute;
		inset: auto 0 0 0;
		height: 3px;
		background: var(--ambre);
		transform-origin: left;
		animation: jauge linear both;
	}
	.etape-retour .jauge {
		background: var(--pingu-bleu);
	}
	.entrer {
		background: var(--encre);
		border-color: var(--encre);
		color: var(--banquise);
		font-size: 1.1rem;
		min-height: 3.4rem;
		padding: 0 2rem;
		animation: apparait 0.6s var(--doux) both;
	}
	.entrer:hover {
		background: var(--pingu-bleu);
		border-color: var(--pingu-bleu);
		color: #fff;
	}

	/* Le voyage */
	.voyage {
		position: absolute;
		inset: 0;
		display: grid;
		align-content: center;
		justify-items: center;
		gap: clamp(0.5rem, 3vh, 2rem);
		padding-top: 3.5rem;
	}
	.annee {
		font-family: var(--f-aube);
		font-weight: 200;
		font-size: clamp(4.2rem, 21vw, 17rem);
		letter-spacing: -0.04em;
		line-height: 0.95;
		font-variant-numeric: tabular-nums;
		color: var(--banquise);
		/* Une ombre sombre détache les chiffres des lignes du tunnel. */
		text-shadow: 0 0 0.35em #07080d;
		transition:
			color 0.7s,
			transform 0.9s var(--ressort);
	}
	.annee.arrive {
		color: var(--ambre);
		transform: scale(1.05);
	}
	/* L'axe du temps apparaît ici pour la première fois : bleu en 2026, rouge en 2046. */
	.axe {
		position: relative;
		width: min(36rem, 76vw);
		height: clamp(5.2rem, 14vh, 7.4rem);
	}
	.trait {
		position: absolute;
		left: 0;
		right: 0;
		bottom: 1.9rem;
		height: 4px;
		border-radius: 2px;
		background: #666d83;
	}
	.parcouru {
		background: linear-gradient(90deg, var(--pingu-bleu), var(--pingu-violet), var(--pingu-rouge));
	}
	.borne {
		position: absolute;
		bottom: 0;
		font-family: var(--f-terminal);
		font-size: 1.45rem;
		line-height: 1;
		color: var(--banquise);
		transition: color 0.7s;
	}
	.depart {
		left: 0;
	}
	.arrivee {
		right: 0;
	}
	.arrivee.arrive {
		color: var(--ambre);
	}
	.pingu-vol {
		position: absolute;
		left: 0;
		bottom: 2.3rem;
	}
	.culbute {
		translate: -50% 0;
		animation: culbute 2.2s linear infinite;
	}

	/* 2046 */
	.geante {
		position: absolute;
		left: 50%;
		top: 0;
		width: 0;
		height: 0;
		pointer-events: none;
	}
	.geante :global(svg) {
		position: absolute;
		width: var(--s);
		height: var(--s);
		max-width: none;
		left: calc(var(--s) / -2);
		/* Les yeux sont à 59,1 % de la hauteur du dessin. */
		top: calc(var(--s) * -0.591);
	}
	.horizon {
		position: absolute;
		left: 0;
		right: 0;
		bottom: 18px;
		height: 1px;
		background: linear-gradient(90deg, transparent, var(--ambre) 32%, var(--ambre) 68%, transparent);
		opacity: 0.9;
		animation: trace 1.8s var(--doux) both;
	}
	.pingu-2046 {
		position: absolute;
		left: 50%;
		bottom: 18px;
		translate: -50% 0;
		animation: descend 2s var(--doux) both;
	}
	.graine {
		position: absolute;
		left: 50%;
		top: 0;
		margin-left: -28px;
		opacity: 0;
		transition:
			transform 2.2s var(--doux),
			opacity 0.6s;
	}
	.graine-haut,
	.graine-bas {
		opacity: 1;
	}
	.graine-rangee {
		transition:
			transform 0.9s var(--doux),
			opacity 0.5s 0.5s;
	}
	/* La balise GPS de Pingu : un bracelet à la patte, avec un voyant. */
	.balise {
		position: absolute;
		left: 56%;
		bottom: 2.5%;
		width: 0.1em;
		height: 0.055em;
		min-width: 9px;
		min-height: 5px;
		border-radius: 2px;
		background: #27314f;
		box-shadow: inset 0 0 0 1px #8e98b3;
	}
	.balise::after {
		content: '';
		position: absolute;
		inset: 25% 20%;
		border-radius: 1px;
		background: #5b6680;
		transition: background 0.4s;
	}
	.balise.allumee::after {
		background: var(--ambre);
	}

	/* Le retour */
	.etape-retour {
		background: linear-gradient(#a9c8ea 0%, #d6e5f4 48%, #f2f7fc 78%);
		color: var(--encre);
	}
	.decor {
		position: absolute;
		inset: 0;
	}
	.soleil {
		position: absolute;
		right: 17%;
		bottom: 47%;
		width: clamp(44px, 8vmin, 84px);
		aspect-ratio: 1;
		border-radius: 50%;
		background: #fff8e4;
	}
	.cretes {
		position: absolute;
		left: 0;
		right: 0;
		bottom: 36%;
		height: 9%;
		background: #c3d6eb;
		clip-path: polygon(
			0 100%,
			0 62%,
			9% 40%,
			15% 58%,
			24% 22%,
			31% 50%,
			40% 66%,
			52% 44%,
			60% 60%,
			71% 30%,
			78% 52%,
			88% 38%,
			100% 64%,
			100% 100%
		);
	}
	.cretes.loin {
		height: 13%;
		background: #b4cbe4;
		clip-path: polygon(0 100%, 0 70%, 12% 30%, 22% 64%, 38% 78%, 55% 20%, 66% 58%, 84% 72%, 93% 46%, 100% 60%, 100% 100%);
	}
	.station {
		position: absolute;
		left: clamp(1rem, 12%, 14rem);
		bottom: calc(36% - 6px);
		width: clamp(64px, 9vw, 120px);
		height: auto;
		max-width: none;
	}
	.banquise {
		position: absolute;
		inset: 64% 0 0 0;
		background: linear-gradient(#ffffff, #f1f5fb);
		border-top: 2px solid #b9cbe0;
	}
	/* La glace continue sous le texte. */
	.etape-retour .bas {
		background: linear-gradient(#f1f5fb, #e3ecf6);
	}
	.pingu-retour {
		position: absolute;
		left: 50%;
		bottom: 7%;
		transform: translate(-64%, -120vh);
	}
	.pingu-retour.tombe {
		transform: translate(-64%, 0);
		transition: transform 0.78s cubic-bezier(0.5, 0, 1, 0.6);
	}
	.frugal-retour {
		position: absolute;
		left: 50%;
		bottom: 7%;
		transform: translate(var(--depart), 0) scale(0);
		transform-origin: 50% 100%;
		transition: transform 0.9s var(--ressort);
	}
	.frugal-retour.sort {
		transform: translate(var(--arrivee), 0) scale(1);
	}
	/* Des éclats de 2046 qui quittent sa tête : ce qu'il oublie. */
	.eclats {
		position: absolute;
		left: 18%;
		right: 18%;
		top: -6%;
		height: 0.2em;
	}
	.eclats i {
		position: absolute;
		bottom: 0;
		width: 0.035em;
		height: 0.035em;
		min-width: 6px;
		min-height: 6px;
		background: var(--ambre-sombre);
		opacity: 0;
	}
	.eclats i:nth-child(1) { left: 6%; }
	.eclats i:nth-child(2) { left: 22%; bottom: 30%; }
	.eclats i:nth-child(3) { left: 38%; bottom: 8%; }
	.eclats i:nth-child(4) { left: 52%; bottom: 44%; }
	.eclats i:nth-child(5) { left: 66%; bottom: 14%; }
	.eclats i:nth-child(6) { left: 80%; bottom: 36%; }
	.eclats i:nth-child(7) { left: 92%; }
	.eclats.oublie i {
		animation: s-efface 2.6s ease-out both;
	}
	.eclats.oublie i:nth-child(2n) { animation-delay: 0.35s; }
	.eclats.oublie i:nth-child(3n) { animation-delay: 0.7s; }

	.eclair {
		position: absolute;
		inset: 0;
		z-index: 30;
		animation: eclair 1.1s ease-in-out both;
	}
	.eclair.ambre {
		background: #ffe7bd;
	}
	.eclair.blanc {
		background: #fff;
	}

	@keyframes clignote {
		50% {
			opacity: 0;
		}
	}
	@keyframes culbute {
		to {
			rotate: 360deg;
		}
	}
	@keyframes descend {
		from {
			transform: translateY(-60vh);
			opacity: 0;
		}
	}
	@keyframes trace {
		from {
			transform: scaleX(0);
			opacity: 0;
		}
	}
	@keyframes apparait {
		from {
			opacity: 0;
			transform: translateY(10px);
		}
	}
	@keyframes jauge {
		from {
			transform: scaleX(0);
		}
	}
	@keyframes s-efface {
		0% {
			opacity: 0;
			transform: none;
		}
		20% {
			opacity: 0.9;
		}
		100% {
			opacity: 0;
			transform: translateY(-0.28em) rotate(40deg);
		}
	}
	/* Une lueur qui monte et redescend, jamais un écran blanc d'un coup. */
	@keyframes eclair {
		0% {
			opacity: 0;
		}
		45% {
			opacity: 0.32;
		}
		100% {
			opacity: 0.18;
		}
	}

	@media (max-width: 760px) {
		.long {
			display: none;
		}
		.court {
			display: inline;
		}
		.commandes button {
			padding: 0 0.8rem;
		}
		.lieu {
			font-size: 1.1rem;
		}
		h1 {
			font-size: 1.1rem;
		}
		/* Pas la place côte à côte : Pingu se tient au sol, à droite de la consigne. */
		.poste {
			position: static;
			padding-bottom: 0;
		}
		.terminal {
			position: relative;
			z-index: 2;
		}
		.pingu-base {
			position: absolute;
			right: 0.25rem;
			bottom: 1.5rem;
			z-index: 3;
			margin: 0;
		}
		.consigne {
			flex-wrap: wrap;
			justify-content: flex-start;
			padding-right: 6.5rem;
			font-size: 1rem;
			text-align: left;
		}
	}

	/* Version calme : les mêmes écrans, sans boucle ni mouvement. */
	.calme .curseur,
	.calme .erreur,
	.calme .culbute,
	.calme .pingu-2046,
	.calme .horizon,
	.calme .lieu-scene,
	.calme .entrer,
	.calme .eclair {
		animation: none;
	}
	.calme .culbute {
		rotate: -18deg;
	}
	.calme .eclats.oublie i {
		animation: none;
		opacity: 0.55;
		transform: translateY(-0.1em);
	}
	.calme .pingu-base,
	.calme .terminal,
	.calme .chauffe,
	.calme .graine,
	.calme .annee,
	.calme .tunnel,
	.calme .pingu-retour.tombe,
	.calme .frugal-retour {
		transition: none;
	}
	@media (prefers-reduced-motion: reduce) {
		.curseur,
		.erreur,
		.culbute,
		.pingu-2046,
		.horizon,
		.lieu-scene,
		.entrer,
		.eclair,
		.jauge {
			animation: none;
		}
	}
</style>
