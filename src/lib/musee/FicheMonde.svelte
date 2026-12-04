<script lang="ts">
	// Un souvenir ouvert sans quitter le monde : la carte sort de la profondeur, le monde reste
	// derrière, assombri et flou. La fiche porte la matière de son époque (salles.css) et la loupe
	// y répare les détails comme dans la page à lire.
	import './salles.css';
	import { onMount, tick } from 'svelte';
	import { cubicIn } from 'svelte/easing';
	import { ERES } from '../donnees/eres';
	import { OEUVRES } from '../donnees/oeuvres';
	import { ANOMALIES, ANOMALIE_PAR_ERE, TOTAL_SOUVENIRS } from '../donnees/anomalies';
	import { enquete } from '../enquete.svelte';
	import { visite } from '../etat.svelte';
	import { son } from '../son/moteur';
	import type { Anomalie, EreId, Oeuvre as TOeuvre } from '../types';
	import Oeuvre from './Oeuvre.svelte';

	interface Props {
		/** Identifiant de la fiche ouverte. */
		id: string;
		/** Le visiteur passe à une autre fiche de la même époque. */
		onaller: (id: string) => void;
		onfermer: () => void;
	}
	let { id, onaller, onfermer }: Props = $props();

	// Les teintes du mur de la page à lire : le texte de chaque époque est pensé pour elles.
	const TEINTES: Record<EreId, string> = {
		e2006: '#a9e3da',
		e2010: '#c7c0b1',
		e2014: '#f3f0e8',
		e2018: '#16181d',
		e2022: '#f5f2eb',
		e2027: '#e9e7e1',
		e2034: '#1b1714',
		e2042: '#07080d'
	};
	const ORDINAUX = ['première', 'deuxième', 'troisième', 'quatrième', 'cinquième', 'sixième', 'septième', 'huitième'];

	const oeuvre = $derived(OEUVRES.find((o) => o.id === id) ?? OEUVRES[0]);
	const ere = $derived(ERES.find((e) => e.id === oeuvre.ere) ?? ERES[0]);
	const liste = $derived(OEUVRES.filter((o) => o.ere === ere.id));
	const rang = $derived(liste.findIndex((o) => o.id === oeuvre.id));
	const precedente = $derived<TOeuvre | undefined>(liste[rang - 1]);
	const suivante = $derived<TOeuvre | undefined>(liste[rang + 1]);
	const salleAbimee = $derived(ere.id === 'e2034' && enquete.estActive(ANOMALIE_PAR_ERE.e2034.id));
	const signatureAbimee = $derived(enquete.estActive(ANOMALIE_PAR_ERE.e2042.id));

	let carte: HTMLElement;
	let boutonPrecedent = $state<HTMLButtonElement>();
	let boutonSuivant = $state<HTMLButtonElement>();
	let annonce = $state('');

	// --- La loupe : les mêmes vérifications que dans la page à lire ---------------------------

	function reparer(a: Anomalie, el: HTMLElement) {
		el.classList.add('vient-de-reparer');
		setTimeout(() => el.classList.remove('vient-de-reparer'), 1800);
		son.jouer('repare');
		enquete.reparer(a);
	}

	function verifier(o: TOeuvre, cible: { type: 'detail' | 'source' | 'bouton'; cle?: string; el: HTMLElement }) {
		const a = ANOMALIES.find(
			(x) =>
				x.oeuvre === o.id &&
				enquete.estActive(x.id) &&
				((cible.type === 'detail' && (x.type === 'detail' || x.type === 'changeante') && x.detail === cible.cle) ||
					(cible.type === 'source' && x.type === 'source') ||
					(cible.type === 'bouton' && x.type === 'interface'))
		);
		if (a) return reparer(a, cible.el);
		son.jouer('clic');
		if (cible.type === 'detail' && cible.cle) {
			const archive = o.archives?.[cible.cle];
			enquete.dire(
				archive ? `Rien à réparer ici. ${archive}` : 'Rien à réparer ici : mes archives disent la même chose.',
				'parle',
				o.sources
			);
		}
	}

	// Le numéro de salle et la signature de Pingu vivent sur le cartel de la salle : la fiche les reprend.
	function verifierSalle(el: HTMLElement) {
		const a = ANOMALIE_PAR_ERE[ere.id];
		if (a?.type === 'salle' && enquete.estActive(a.id)) return reparer(a, el);
		son.jouer('clic');
		enquete.dire(`Rien à réparer ici : c’est bien la ${ORDINAUX[ere.salle - 1]} salle sur huit.`, 'parle');
	}

	function verifierSignature(el: HTMLElement) {
		const a = ANOMALIE_PAR_ERE.e2042;
		if (enquete.estActive(a.id)) return reparer(a, el);
		son.jouer('clic');
		enquete.dire('Rien à réparer ici : c’est bien cette nuit, du 3 au 4 décembre 2026.', 'parle');
	}

	function touche(e: KeyboardEvent, f: () => void) {
		if (e.key === 'Enter' || e.key === ' ') {
			e.preventDefault();
			f();
		}
	}

	// --- Navigation et clavier -----------------------------------------------------------------

	async function aller(o: TOeuvre | undefined, depuis?: HTMLElement) {
		if (!o) return;
		onaller(o.id);
		await tick();
		carte.scrollTop = 0;
		annonce = `Souvenir ${rang + 1} sur ${liste.length} : ${o.titre}`;
		// Au bout de la liste, le bouton pressé s'éteint : le focus passe à l'autre.
		if (depuis && (depuis as HTMLButtonElement).disabled) {
			(depuis === boutonSuivant ? boutonPrecedent : boutonSuivant)?.focus();
		}
	}

	const FOCALISABLES =
		'a[href], button:not([disabled]), input:not([disabled]), select, textarea, [tabindex]:not([tabindex="-1"])';

	function clavier(e: KeyboardEvent) {
		if (e.key === 'Tab') {
			// Le focus tourne dans la carte tant qu'elle est ouverte.
			const cibles = [...carte.querySelectorAll<HTMLElement>(FOCALISABLES)].filter(
				(el) => !el.closest('[hidden]') && el.getClientRects().length > 0
			);
			if (!cibles.length) return e.preventDefault();
			const premier = cibles[0];
			const dernier = cibles[cibles.length - 1];
			const ici = document.activeElement;
			if (e.shiftKey && (ici === premier || ici === carte)) {
				e.preventDefault();
				dernier.focus();
			} else if (!e.shiftKey && ici === dernier) {
				e.preventDefault();
				premier.focus();
			}
			return;
		}
		if (e.ctrlKey || e.metaKey || e.altKey || e.shiftKey) return;
		const el = e.target as HTMLElement | null;
		if (el?.closest('input, textarea, select, [contenteditable]')) return;
		if (e.key === 'ArrowLeft' && precedente) {
			e.preventDefault();
			aller(precedente, boutonPrecedent);
		} else if (e.key === 'ArrowRight' && suivante) {
			e.preventDefault();
			aller(suivante, boutonSuivant);
		}
	}

	// Échap ferme la fiche, où que soit le focus. Loupe sortie, la première pression range la loupe
	// (la page s'en charge) : on écoute avant elle pour ne pas fermer du même coup.
	function echap(e: KeyboardEvent) {
		if (e.key !== 'Escape' || visite.menu || visite.panneau || visite.loupe) return;
		e.preventDefault();
		onfermer();
	}

	onMount(() => {
		carte.focus({ preventScroll: true });
		addEventListener('keydown', echap, true);
		return () => removeEventListener('keydown', echap, true);
	});

	/** La carte recule et s'efface quand on la ferme. */
	function partir(_n: Element) {
		return {
			duration: visite.calme ? 0 : 240,
			easing: cubicIn,
			css: (t: number) => `opacity: ${t}; --recul: ${0.92 + 0.08 * t}`
		};
	}
</script>

<div class="fiche-monde" class:calme={visite.calme} class:loupe={visite.loupe} style:--teinte={TEINTES[ere.id]} out:partir>
	<!-- Un clic à côté de la carte la ferme ; au clavier, Échap et le bouton Fermer font de même. -->
	<!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
	<div class="voile" aria-hidden="true" onclick={onfermer}></div>

	<div
		class="carte"
		bind:this={carte}
		role="dialog"
		aria-modal="true"
		aria-label="{oeuvre.titre}, {oeuvre.annee}"
		tabindex="-1"
		onkeydown={clavier}
	>
		<header class="tete">
			<p class="ou">
				<span class="ere">{ere.de} → {ere.a} · {ere.nom}</span>
				<span class="rang">Souvenir {rang + 1} sur {liste.length}</span>
			</p>
			<div class="gestes">
				<button
					bind:this={boutonPrecedent}
					disabled={!precedente}
					aria-label={precedente ? `Souvenir précédent : ${precedente.titre}` : 'Pas de souvenir avant celui-ci'}
					onclick={(e) => aller(precedente, e.currentTarget)}
				>
					<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M15 5l-7 7 7 7" /></svg>
					<span class="libelle">Précédent</span>
				</button>
				<button
					bind:this={boutonSuivant}
					disabled={!suivante}
					aria-label={suivante ? `Souvenir suivant : ${suivante.titre}` : 'Pas de souvenir après celui-ci'}
					onclick={(e) => aller(suivante, e.currentTarget)}
				>
					<span class="libelle">Suivant</span>
					<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M9 5l7 7-7 7" /></svg>
				</button>
				<button class="fermer" aria-label="Fermer la fiche et revenir au monde" onclick={onfermer}>
					<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18" /></svg>
					<span class="libelle">Fermer</span>
				</button>
			</div>
		</header>

		<div class="couloir" class:loupe={visite.loupe} class:calme={visite.calme}>
			<section class="salle skin-{ere.id}" class:gresille={enquete.gresille === `salle-${ere.id}`} data-ere={ere.id}>
				<div class="salle-dedans">
					<div class="cartel-salle">
						<p class="numero">
							<!-- svelte-ignore a11y_no_noninteractive_tabindex -->
							<span
								class="detail num"
								class:abime={salleAbimee}
								class:montree={enquete.montre === 'salle-neuf' && ere.id === 'e2034'}
								role={visite.loupe ? 'button' : undefined}
								tabindex={visite.loupe ? 0 : undefined}
								onclick={(e) => visite.loupe && verifierSalle(e.currentTarget)}
								onkeydown={(e) => visite.loupe && touche(e, () => verifierSalle(e.currentTarget as HTMLElement))}
								>{salleAbimee ? 'Salle 9' : `Salle ${ere.salle}`}</span
							>
							sur 8
							<span class="nature">{ere.reel ? 'Faits réels, sourcés' : 'Souvenirs du futur, fiction assumée'}</span>
						</p>
						{#if ere.id === 'e2042'}
							<p class="signature">
								Pingu, base antarctique, nuit du 3 au 4 décembre
								<!-- svelte-ignore a11y_no_noninteractive_tabindex -->
								<span
									class="detail"
									class:abime={signatureAbimee}
									class:montree={enquete.montre === 'signature'}
									role={visite.loupe ? 'button' : undefined}
									tabindex={visite.loupe ? 0 : undefined}
									onclick={(e) => visite.loupe && verifierSignature(e.currentTarget)}
									onkeydown={(e) => visite.loupe && touche(e, () => verifierSignature(e.currentTarget as HTMLElement))}
									>{signatureAbimee ? '2062' : '2026'}</span
								>
							</p>
						{/if}
					</div>

					<div class="oeuvres">
						{#key oeuvre.id}
							<div class="glisse">
								<Oeuvre {oeuvre} reel={ere.reel} {rang} onverifie={(c) => verifier(oeuvre, c)} />
							</div>
						{/key}
					</div>
				</div>
			</section>
		</div>

		<p class="hors-ecran" aria-live="polite">{annonce}</p>
		<p class="hors-ecran" aria-live="polite">{visite.repares.length} souvenirs réparés sur {TOTAL_SOUVENIRS}.</p>
	</div>
</div>

<style>
	.fiche-monde {
		position: fixed;
		inset: 0;
		z-index: 5;
		display: flex;
		flex-direction: column;
		align-items: center;
		padding: calc(4.4rem + env(safe-area-inset-top, 0px)) calc(1rem + env(safe-area-inset-right, 0px))
			calc(1rem + env(safe-area-inset-bottom, 0px)) calc(1rem + env(safe-area-inset-left, 0px));
		font-family: var(--f-guide);
	}

	/* Loupe sortie, la barre affiche sa note sous les commandes : la carte descend pour la laisser lire. */
	.fiche-monde.loupe {
		padding-top: calc(7rem + env(safe-area-inset-top, 0px));
	}
	@media (max-width: 999.98px) {
		.fiche-monde.loupe {
			padding-top: calc(10.25rem + env(safe-area-inset-top, 0px));
		}
	}

	/* Le monde reste là, derrière, assombri et flou. */
	.voile {
		position: absolute;
		inset: 0;
		background: rgba(4, 6, 14, 0.55);
		-webkit-backdrop-filter: blur(8px) saturate(0.8);
		backdrop-filter: blur(8px) saturate(0.8);
		animation: voile 0.6s ease both;
	}

	/* La carte vient de la profondeur, avec le ressort du musée. */
	.carte {
		position: relative;
		flex: 0 1 auto;
		min-height: 0;
		width: min(62rem, 100%);
		overflow: auto;
		overscroll-behavior: contain;
		/* Le monde bloque les gestes tactiles ; la carte, elle, se fait défiler au doigt. */
		touch-action: pan-y;
		-webkit-overflow-scrolling: touch;
		background: var(--teinte);
		border-radius: 14px;
		box-shadow:
			0 30px 80px rgba(0, 0, 0, 0.55),
			0 0 0 1px rgba(244, 241, 234, 0.12);
		outline: none;
		scale: var(--recul, 1);
		animation: surgit 0.9s var(--ressort) both;
	}
	.carte:focus-visible {
		box-shadow:
			0 30px 80px rgba(0, 0, 0, 0.55),
			0 0 0 3px var(--ambre, #f2b25c);
	}

	/* La tête reste celle du monde : bleu nuit et banquise, quelle que soit l'époque. */
	.tete {
		position: sticky;
		top: 0;
		z-index: 2;
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		justify-content: space-between;
		gap: 0.4rem 1rem;
		padding: 0.55rem 0.6rem 0.55rem 1rem;
		background: rgba(7, 11, 24, 0.92);
		color: #f4f1ea;
		-webkit-backdrop-filter: blur(8px);
		backdrop-filter: blur(8px);
	}
	.ou {
		display: flex;
		flex-wrap: wrap;
		gap: 0.1rem 0.8rem;
		align-items: baseline;
		margin: 0;
		min-width: 0;
		font-size: 0.9rem;
	}
	.ere {
		font-weight: 650;
	}
	.rang {
		color: #b9b6c4;
		font-size: 0.85rem;
	}
	.gestes {
		display: flex;
		gap: 0.35rem;
		margin-left: auto;
	}
	.gestes button {
		display: inline-flex;
		align-items: center;
		gap: 0.35rem;
		min-height: 2.6rem;
		min-width: 2.6rem;
		justify-content: center;
		padding: 0 0.8rem;
		background: rgba(244, 241, 234, 0.06);
		border: 1px solid rgba(244, 241, 234, 0.22);
		border-radius: 999px;
		color: inherit;
		font: inherit;
		font-size: 0.88rem;
		font-weight: 600;
	}
	.gestes button:hover:not(:disabled) {
		border-color: var(--ambre, #f2b25c);
		color: var(--ambre, #f2b25c);
	}
	.gestes button:disabled {
		opacity: 0.35;
	}
	.gestes .fermer {
		background: #f4f1ea;
		color: #0b1020;
		border-color: transparent;
	}
	.gestes .fermer:hover {
		background: var(--ambre, #f2b25c);
		color: #1a1206 !important;
	}
	.gestes svg {
		fill: none;
		stroke: currentColor;
		stroke-width: 2.2;
		stroke-linecap: round;
		stroke-linejoin: round;
	}

	/* --- La salle, réduite à une seule fiche --- */
	.fiche-monde :global(.couloir) {
		--marge: clamp(0.75rem, 3vw, 2rem);
		z-index: 1;
	}
	.fiche-monde :global(.salle) {
		padding: clamp(1rem, 3vw, 2rem) 0 clamp(4.5rem, 10vh, 6rem);
	}
	.fiche-monde :global(.oeuvres) {
		display: block;
		margin-top: 0;
	}
	.fiche-monde :global(.oeuvre) {
		scroll-margin-top: 4rem;
	}
	.cartel-salle {
		margin-bottom: 1rem;
		padding: 0 var(--marge);
	}
	.fiche-monde :global(.skin-e2006 .cartel-salle) {
		margin: 0;
		padding-top: 1rem;
		background: #eaf3fc;
	}
	.fiche-monde :global(.skin-e2014 .cartel-salle) {
		color: #0d5d55;
	}
	.cartel-salle .numero,
	.cartel-salle .signature {
		margin: 0;
	}
	.cartel-salle .signature {
		margin-top: 0.4rem;
	}

	.glisse {
		animation: glisse 0.45s var(--doux, ease) both;
	}

	/* Version calme : tout est déjà en place. */
	.calme .voile,
	.calme .carte,
	.calme .glisse {
		animation: none;
	}
	@media (prefers-reduced-motion: reduce) {
		.voile,
		.carte,
		.glisse {
			animation: none;
		}
	}

	/* --- Téléphone --- */
	@media (max-width: 560px) {
		.fiche-monde {
			padding: calc(4rem + env(safe-area-inset-top, 0px)) 0.5rem calc(0.5rem + env(safe-area-inset-bottom, 0px));
		}
		.fiche-monde.loupe {
			padding-top: calc(10.25rem + env(safe-area-inset-top, 0px));
		}
		.tete {
			padding: 0.45rem 0.45rem 0.45rem 0.8rem;
		}
		.gestes button {
			padding: 0 0.55rem;
		}
		.gestes button:not(.fermer) .libelle {
			position: absolute;
			width: 1px;
			height: 1px;
			overflow: hidden;
			clip-path: inset(50%);
			white-space: nowrap;
		}
	}

	@keyframes voile {
		from {
			opacity: 0;
		}
	}
	@keyframes surgit {
		from {
			opacity: 0;
			transform: perspective(900px) translate3d(0, 2rem, -360px);
		}
	}
	@keyframes glisse {
		from {
			opacity: 0;
			transform: translateY(0.8rem);
		}
	}
</style>
