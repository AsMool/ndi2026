<script lang="ts">
	// Le mur du couloir : une toile fixe derrière les salles, qui change de matière avec l'époque.
	// Sans WebGL, il reste la teinte de l'époque : le texte garde son contraste dans les deux cas.
	import { onMount, untrack } from 'svelte';
	import { creerScene, type Scene } from '../gl/scene';
	import { abonner } from '../horloge';
	import { enquete } from '../enquete.svelte';
	import { visite } from '../etat.svelte';

	/** Position continue dans le couloir : 0 (2006) à 7 (2046). */
	let { ere = 0 }: { ere?: number } = $props();

	const TEINTES = ['#a9e3da', '#c7c0b1', '#f3f0e8', '#16181d', '#f5f2eb', '#e9e7e1', '#1b1714', '#07080d'];
	const rvb = TEINTES.map((t) => [1, 3, 5].map((i) => parseInt(t.slice(i, i + 2), 16)));

	let toile: HTMLCanvasElement;
	let scene: Scene | null = null;
	let peint = $state(false);
	let aube = 0;
	let onde = -1;

	const teinte = $derived.by(() => {
		const e = Math.min(7, Math.max(0, ere));
		const a = Math.floor(e);
		const b = Math.min(7, a + 1);
		const k = e - a;
		return `rgb(${rvb[a].map((v, i) => Math.round(v + (rvb[b][i] - v) * k)).join(' ')})`;
	});

	// La barre du navigateur prend la couleur de l'époque : sur mobile, tout l'écran change de décennie.
	$effect(() => {
		document.querySelector('meta[name="theme-color"]')?.setAttribute('content', teinte);
	});

	$effect(() => {
		// Lues avant l'appel : avec `scene?.`, une scène absente au premier passage
		// empêchait Svelte de s'abonner, et le mur restait figé sur 2006.
		const reglage = { ere, defilement: visite.avance };
		scene?.regler(reglage);
	});

	// Un souvenir réparé : une onde chaude traverse le mur.
	$effect(() => {
		if (enquete.dernierRepare && !visite.calme) onde = 0;
	});

	$effect(() => {
		// Seule la version calme recrée la scène. La position et l'aube sont lues sans abonnement :
		// sinon chaque défilement détruisait le contexte WebGL et le mur clignotait.
		const calme = visite.calme;
		scene?.detruire();
		scene = creerScene(toile, 'fond', { calme });
		peint = scene !== null;
		untrack(() => {
			scene?.regler({ ere, defilement: visite.avance, aube: visite.revele ? 1 : 0, repare: 0 });
			aube = visite.revele ? 1 : 0;
		});
		return () => {
			scene?.detruire();
			scene = null;
		};
	});

	$effect(() => {
		if (visite.phase === 'musee') scene?.reprendre();
		else scene?.pause();
	});

	onMount(() => {
		const bouge = (e: PointerEvent) => scene?.pointeur(e.clientX / innerWidth, e.clientY / innerHeight);
		addEventListener('pointermove', bouge, { passive: true });
		const arret = abonner((dt) => {
			if (!scene) return;
			const cible = visite.revele ? 1 : 0;
			if (aube !== cible) {
				// L'aube se lève en six secondes ; en version calme, elle est là d'un coup.
				aube = visite.calme ? cible : Math.min(1, Math.max(0, aube + Math.sign(cible - aube) * (dt / 6)));
				scene.regler({ aube });
			}
			if (onde >= 0) {
				onde += dt / 1.7;
				if (onde >= 1) onde = -1;
				scene.regler({ repare: Math.max(0, onde) });
			}
		});
		return () => {
			removeEventListener('pointermove', bouge);
			arret();
		};
	});
</script>

<div class="fond" style:background-color={teinte} aria-hidden="true">
	<canvas bind:this={toile} class:peint></canvas>
</div>

<style>
	.fond {
		position: fixed;
		inset: 0;
		z-index: 0;
		pointer-events: none;
	}
	canvas {
		width: 100%;
		height: 100%;
		display: block;
		opacity: 0;
		transition: opacity 0.6s;
	}
	canvas.peint {
		opacity: 1;
	}
</style>
