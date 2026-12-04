<script lang="ts">
	// Manette tactile : gauche, droite, saut. Visible sur les écrans tactiles seulement.
	import type { Moteur, ToucheJeu } from './moteur';

	let { moteur, forcer = false }: { moteur: Moteur; forcer?: boolean } = $props();

	function tenir(touche: ToucheJeu) {
		return (noeud: HTMLButtonElement) => {
			const appui = (e: PointerEvent) => {
				e.preventDefault();
				moteur.appuyer(touche, true);
			};
			const relache = () => moteur.appuyer(touche, false);
			const rien = (e: Event) => e.preventDefault();
			noeud.addEventListener('pointerdown', appui);
			noeud.addEventListener('pointerup', relache);
			noeud.addEventListener('pointercancel', relache);
			noeud.addEventListener('pointerleave', relache);
			noeud.addEventListener('contextmenu', rien);
			return () => {
				relache();
				noeud.removeEventListener('pointerdown', appui);
				noeud.removeEventListener('pointerup', relache);
				noeud.removeEventListener('pointercancel', relache);
				noeud.removeEventListener('pointerleave', relache);
				noeud.removeEventListener('contextmenu', rien);
			};
		};
	}
</script>

<div class="manette" class:forcer role="group" aria-label="Commandes du jeu">
	<div class="cote">
		<button type="button" aria-label="Aller à gauche" {@attach tenir('gauche')}>
			<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M14.5 5.5 8 12l6.5 6.5" /></svg>
		</button>
		<button type="button" aria-label="Aller à droite" {@attach tenir('droite')}>
			<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9.5 5.5 16 12l-6.5 6.5" /></svg>
		</button>
	</div>
	<button type="button" aria-label="Sauter" {@attach tenir('saut')}>
		<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5.5 14.5 12 8l6.5 6.5" /></svg>
	</button>
</div>

<style>
	.manette {
		display: none;
		position: fixed;
		z-index: 60;
		left: calc(16px + env(safe-area-inset-left, 0px));
		right: calc(16px + env(safe-area-inset-right, 0px));
		bottom: calc(var(--manette-bas, 16px) + env(safe-area-inset-bottom, 0px));
		justify-content: space-between;
		align-items: flex-end;
		/* Le vide entre les boutons laisse passer les gestes vers la page. */
		pointer-events: none;
	}

	.manette.forcer {
		display: flex;
	}

	@media (any-pointer: coarse) {
		.manette {
			display: flex;
		}
	}

	.cote {
		display: flex;
		gap: 12px;
	}

	button {
		pointer-events: auto;
		display: grid;
		place-items: center;
		width: 56px;
		height: 56px;
		padding: 0;
		border: 1.5px solid rgb(241 238 232 / 0.55);
		border-radius: 50%;
		background: rgb(11 16 32 / 0.8);
		color: #f1eee8;
		cursor: pointer;
		touch-action: none;
		user-select: none;
		-webkit-user-select: none;
		-webkit-touch-callout: none;
		-webkit-tap-highlight-color: transparent;
	}

	button:active {
		border-color: #f1eee8;
		background: rgb(11 16 32 / 0.95);
	}

	button:focus-visible {
		outline: 2px solid #f1eee8;
		outline-offset: 3px;
	}

	svg {
		width: 26px;
		height: 26px;
		fill: none;
		stroke: currentColor;
		stroke-width: 2.25;
		stroke-linecap: round;
		stroke-linejoin: round;
		pointer-events: none;
	}
</style>
