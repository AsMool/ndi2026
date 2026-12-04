<script lang="ts">
	import { onMount, tick, type Component } from 'svelte';
	import { visite } from '../lib/etat.svelte';
	import { son } from '../lib/son/moteur';
	import Musee from '../lib/musee/Musee.svelte';

	// L'ouverture est chargée à la demande : qui revient au musée ne la télécharge pas.
	let Ouverture = $state<Component<{ onfini: () => void }> | null>(null);
	let pret = $state(false);

	const intro = $derived(pret && visite.phase !== 'musee');

	onMount(() => {
		visite.charger();
		// Le son est activé par défaut, mais le navigateur n'autorise l'audio qu'après un geste :
		// au premier clic, toucher ou touche, on le démarre avec l'ambiance déjà demandée.
		const gestes = ['pointerdown', 'keydown', 'touchend', 'click'] as const;
		const demarrerSon = () => {
			if (visite.son && !son.actif) son.activer().catch(() => {});
			if (visite.son ? son.actif : true) gestes.forEach((g) => removeEventListener(g, demarrerSon, true));
		};
		gestes.forEach((g) => addEventListener(g, demarrerSon, true));
		const reduit = matchMedia('(prefers-reduced-motion: reduce)');
		if (reduit.matches) visite.calme = true;
		const suit = (e: MediaQueryListEvent) => e.matches && (visite.calme = true);
		reduit.addEventListener('change', suit);
		// L'ouverture rejoue à chaque nouvelle visite ; un simple rechargement dans le même onglet la saute.
		let dejaVue = false;
		try {
			dejaVue = sessionStorage.getItem('memoire-vive:ouverture') === '1';
		} catch {
			/* stockage interdit : on rejoue */
		}
		if ((visite.introVue && dejaVue) || location.hash.length > 1) visite.phase = 'musee';
		// On arrive dans le monde 3D. Un lien vers un endroit précis, ou la version calme, ouvre la page à lire.
		if (visite.phase === 'musee' && location.hash.length <= 1 && !visite.calme) visite.galerie = true;
		pret = true;
		return () => reduit.removeEventListener('change', suit);
	});

	$effect(() => {
		document.documentElement.classList.toggle('calme', visite.calme);
	});

	$effect(() => {
		if (intro && !Ouverture) import('../lib/intro/Ouverture.svelte').then((m) => (Ouverture = m.default));
	});

	// Tant que l'ouverture joue, la page derrière ne défile pas.
	$effect(() => {
		document.documentElement.classList.toggle('en-intro', intro);
	});

	async function entrer() {
		visite.phase = 'musee';
		visite.introVue = true;
		visite.sauver();
		try {
			sessionStorage.setItem('memoire-vive:ouverture', '1');
		} catch {
			/* rien à retenir */
		}
		scrollTo(0, 0);
		visite.galerie = !visite.calme;
		if (visite.son) son.ambiance(visite.ere);
		await tick();
		document.querySelector<HTMLElement>('#entree h1')?.focus({ preventScroll: true });
	}
</script>

<svelte:head>
	<title>Mémoire vive · le musée des réussites de l’Humanité, 2006 → 2046</title>
	<meta
		name="description"
		content="Un pingouin revenu de 2046 a construit ce musée en une nuit, avant d’oublier. Huit salles, de 2006 à 2046 : les réussites déjà arrivées, et celles qui restent à faire."
	/>
	<noscript>
		<style>
			.rideau {
				display: none !important;
			}
			/* Sans script, rien ne peut déplier les sources : elles restent ouvertes. */
			.sources ul[hidden] {
				display: block !important;
			}
			.bouton-sources {
				display: none !important;
			}
		</style>
	</noscript>
</svelte:head>

<a class="lien-evitement" href="#contenu">Aller au contenu</a>

<div class="musee" inert={intro}>
	<Musee />
</div>

{#if intro && Ouverture}
	<Ouverture onfini={entrer} />
{/if}

<!-- Le rideau cache le musée le temps de savoir si l'ouverture doit jouer. Sans JavaScript, il n'existe pas. -->
{#if !pret || (intro && !Ouverture)}
	<div class="rideau" aria-hidden="true"></div>
{/if}

<style>
	.rideau {
		position: fixed;
		inset: 0;
		z-index: 90;
		background: var(--nuit);
	}
	:global(html.en-intro) {
		overflow: hidden;
	}
</style>
