<script lang="ts">
	import { soignerTexte } from '../typo';
	// Panneau de conversation de Frugal. Il ne dessine pas le personnage : la page le pose à côté.
	// Position réglable par la page : --panneau-droite, --panneau-bas (20 px par défaut).
	import { tick, untrack } from 'svelte';
	import type { ExpressionFrugal, Source } from '../types';
	import type { Contexte, MoteurFrugal, Reponse } from './moteur';

	interface Props {
		moteur: MoteurFrugal;
		contexte: Contexte;
		ouvert: boolean;
		calme?: boolean;
		/** 0 à 4 : sert seulement à l'en-tête. */
		stade: number;
		/** Expression que le portrait doit prendre. */
		surexpression?: (e: ExpressionFrugal) => void;
		/** Bouton « Un indice » et demandes d'indice. */
		surindice?: () => void;
		/** Appelé pour chaque caractère affiché (la page y branche la voix). */
		surcaractere?: (c: string) => void;
	}

	let {
		moteur,
		contexte,
		ouvert = $bindable(false),
		calme = false,
		stade,
		surexpression,
		surindice,
		surcaractere
	}: Props = $props();

	interface Message {
		id: number;
		de: 'frugal' | 'visiteur';
		texte: string;
		/** Nombre de caractères déjà affichés. */
		affiche: number;
		sources: Source[];
		oeuvres: string[];
		origine?: 'archives' | 'reseau';
		/** Temps de réponse mesuré, en ms. */
		ms?: number;
		expression: ExpressionFrugal;
	}

	const STADES = ['graine', 'jeune pousse', 'pousse', 'presque grande', 'grande'];
	const ACCUEIL = 'Pose-moi une question sur une œuvre\u00a0: je cherche dans mes archives et je cite mes sources.';
	/** Caractères par seconde. */
	const VITESSE = 120;
	const INDICE = '__indice__';

	const uid = $props.id();

	let messages = $state<Message[]>([
		{ id: 0, de: 'frugal', texte: ACCUEIL, affiche: 0, sources: [], oeuvres: [], expression: 'neutre' }
	]);
	let saisie = $state('');
	let enCalcul = $state(false);
	let cadre = $state<HTMLElement>();
	let fil = $state<HTMLElement>();
	let champ = $state<HTMLInputElement>();

	let prochain = 1;
	let declencheur: HTMLElement | null = null;
	let trame = 0;
	let dernier = 0;
	let reste = 0;
	let ecoute = false;

	const nomStade = $derived(STADES[Math.min(4, Math.max(0, Math.round(stade) || 0))]);
	const suggestions = $derived(moteur.suggestions(contexte).slice(0, 3));
	const poids = $derived.by(() => {
		const v = moteur.taille / 1024;
		return v < 10 ? (Math.round(v * 10) / 10).toString().replace('.', ',') : String(Math.round(v));
	});

	const enAttente = () => messages.find((m) => m.de === 'frugal' && m.affiche < m.texte.length);

	/** Affichage progressif : une boucle par image, quelques caractères à la fois. */
	function boucle(t: number) {
		const m = enAttente();
		if (!m || !ouvert) {
			trame = 0;
			return;
		}
		if (!dernier) {
			dernier = t;
			surexpression?.('parle');
		}
		reste += ((t - dernier) * VITESSE) / 1000;
		dernier = t;
		while (reste >= 1 && m.affiche < m.texte.length) {
			const c = m.texte[m.affiche];
			m.affiche += 1;
			reste -= 1;
			surcaractere?.(c);
			// Petite respiration après une phrase.
			if ('.!?:'.includes(c) && m.texte[m.affiche] === ' ') reste -= 12;
		}
		if (m.affiche >= m.texte.length) {
			dernier = 0;
			reste = 0;
			surexpression?.(m.expression);
		}
		trame = requestAnimationFrame(boucle);
	}

	function demarrer() {
		if (!ouvert || trame || !enAttente()) return;
		if (calme) {
			terminer();
			return;
		}
		dernier = 0;
		reste = 0;
		trame = requestAnimationFrame(boucle);
	}

	/** Affiche tout de suite ce qui restait à écrire. */
	function terminer() {
		if (trame) cancelAnimationFrame(trame);
		trame = 0;
		dernier = 0;
		reste = 0;
		let derniere: Message | undefined;
		for (const m of messages) {
			if (m.de === 'frugal' && m.affiche < m.texte.length) {
				m.affiche = m.texte.length;
				derniere = m;
			}
		}
		if (derniere) surexpression?.(derniere.expression);
	}

	// Le fil s'écrit après le passage de la typographie sur la page : les insécables se posent ici.
	const insecables = soignerTexte;

	function ajouter(m: Omit<Message, 'id' | 'affiche'>) {
		terminer();
		const texte = m.de === 'frugal' ? insecables(m.texte) : m.texte;
		messages.push({ ...m, texte, id: prochain++, affiche: m.de === 'visiteur' ? texte.length : 0 });
		if (m.de === 'frugal') demarrer();
	}

	/** La page fait parler Frugal de sa propre initiative. */
	export function dire(texte: string, options?: { expression?: ExpressionFrugal; sources?: Source[] }) {
		if (!texte.trim()) return;
		ajouter({
			de: 'frugal',
			texte: texte.trim(),
			sources: options?.sources ?? [],
			oeuvres: [],
			expression: options?.expression ?? 'neutre'
		});
	}

	function demanderIndice() {
		if (surindice) surindice();
		else dire('Je n’ai pas d’indice à donner ici.', { expression: 'nesaitpas' });
	}

	const pause = (ms: number) => new Promise<void>((ok) => setTimeout(ok, ms));

	async function envoyer(texte: string) {
		const question = texte.trim();
		if (!question || enCalcul) return;
		ajouter({ de: 'visiteur', texte: question, sources: [], oeuvres: [], expression: 'neutre' });
		saisie = '';
		ecoute = false;
		enCalcul = true;
		surexpression?.('reflechit');

		const debut = performance.now();
		let r: Reponse;
		try {
			r = await moteur.repondre(question, { ...contexte });
		} catch {
			r = {
				texte: 'Je n’ai pas réussi à chercher. Repose ta question telle quelle.',
				sources: [],
				oeuvres: [],
				expression: 'nesaitpas',
				origine: 'archives',
				confiance: 0
			};
		}
		const ms = performance.now() - debut;
		// Les archives répondent en moins d'une milliseconde : on laisse aux trois points le temps d'exister.
		const battement = (calme ? 140 : 360) - ms;
		if (battement > 0) await pause(battement);
		enCalcul = false;

		if (r.oeuvres[0] === INDICE) {
			demanderIndice();
			return;
		}
		ajouter({
			de: 'frugal',
			texte: r.texte,
			sources: r.sources.filter((s) => /^https?:\/\//.test(s.url)),
			oeuvres: r.oeuvres,
			origine: r.origine,
			ms,
			expression: r.expression
		});
	}

	/** La page pose une question à la place du visiteur (champ de la salle 5, liens). */
	export async function poser(question: string) {
		// Une réponse est déjà en route : la question attend son tour au lieu d'être perdue.
		for (let i = 0; enCalcul && i < 60; i++) await pause(80);
		await envoyer(question);
	}

	function surSaisie() {
		const actif = saisie.trim().length > 0;
		if (actif && !ecoute) surexpression?.('ecoute');
		if (!actif && ecoute) surexpression?.('neutre');
		ecoute = actif;
	}

	async function fermer() {
		ouvert = false;
		await tick();
		if (declencheur?.isConnected && declencheur !== document.body) declencheur.focus();
		declencheur = null;
	}

	function surTouche(e: KeyboardEvent) {
		if (e.key === 'Escape') {
			e.stopPropagation();
			e.preventDefault();
			fermer();
			return;
		}
		// Une touche interrompt l'affichage progressif.
		if (trame && !['Shift', 'Control', 'Alt', 'Meta', 'Tab'].includes(e.key)) terminer();
	}

	function surPointeur() {
		if (trame) terminer();
	}

	/** Sur mobile la feuille couvre la page : on la referme pour laisser voir la fiche. */
	function versFiche() {
		if (typeof matchMedia === 'function' && matchMedia('(max-width: 640px)').matches) ouvert = false;
	}

	function duree(ms: number): string {
		if (ms < 1) return 'moins de 1 ms';
		if (ms < 1000) return `${Math.round(ms)} ms`;
		return `${(Math.round(ms / 100) / 10).toString().replace('.', ',')} s`;
	}

	// Ouverture : on retient qui a ouvert, on donne le focus, on reprend l'écriture en attente.
	$effect(() => {
		if (ouvert) {
			const actif = document.activeElement;
			declencheur = actif instanceof HTMLElement ? actif : null;
			tick().then(() => {
				if (!ouvert) return;
				const tactile = typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches;
				// Sur écran tactile, viser le champ ferait monter le clavier par-dessus la feuille.
				(tactile ? cadre : champ)?.focus({ preventScroll: true });
				demarrer();
			});
		} else {
			untrack(terminer);
		}
	});

	// Le fil suit la dernière ligne.
	$effect(() => {
		void messages.length;
		void messages[messages.length - 1]?.affiche;
		void enCalcul;
		if (fil) fil.scrollTop = fil.scrollHeight;
	});
</script>

{#if ouvert}
	<div
		class="panneau"
		class:calme
		role="dialog"
		aria-modal="false"
		aria-labelledby="{uid}-titre"
		tabindex="-1"
		bind:this={cadre}
		onkeydown={surTouche}
		onpointerdown={surPointeur}
	>
		<header class="entete">
			<div class="identite">
				<h2 id="{uid}-titre" class="nom">
					Frugal <span class="stade">· {nomStade}</span>
				</h2>
				<p class="etat">
					<span>je tiens en {poids}&nbsp;Ko</span>
					<span class="reseau" role="status">
						{#if contexte.horsLigne}<span class="temoin" aria-hidden="true"></span>Sans réseau. Mes archives
							suffisent.{/if}
					</span>
				</p>
			</div>
			<button type="button" class="fermer" onclick={fermer} aria-label="Fermer la conversation">
				<svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true">
					<path d="M3 3l10 10M13 3L3 13" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" />
				</svg>
			</button>
		</header>

		<!-- svelte-ignore a11y_no_noninteractive_tabindex -->
		<div
			class="fil"
			bind:this={fil}
			role="log"
			aria-live="polite"
			aria-relevant="additions"
			aria-label="Conversation avec Frugal"
			tabindex="0"
		>
			{#each messages as m (m.id)}
				{#if m.de === 'visiteur'}
					<p class="visiteur"><span class="sr">Question : </span>{m.texte}</p>
				{:else}
					{@const fini = m.affiche >= m.texte.length}
					<article class="frugal" class:incertain={m.expression === 'nesaitpas'}>
						<!-- Le texte complet est lu une fois ; l'écriture lettre à lettre n'est que visuelle. -->
						<p class="texte">
							<span class="sr">Frugal : {m.texte}</span>
							<span aria-hidden="true">{m.texte.slice(0, m.affiche)}</span
							>{#if !fini}<span class="curseur" aria-hidden="true"></span>{/if}
						</p>
						{#if fini && (m.sources.length || m.oeuvres.length || m.origine)}
							<footer class="pied">
								{#if m.sources.length}
									<ul class="sources" aria-label="Sources">
										{#each m.sources as s (s.url)}
											<li>
												<a href={s.url} target="_blank" rel="noopener noreferrer">
													<span class="editeur">{s.editeur}</span>
													<span class="titre-source">{s.titre}</span>
													<span class="sr">(nouvel onglet)</span>
												</a>
											</li>
										{/each}
									</ul>
								{/if}
								<p class="origine">
									{#if m.origine}
										<span>{m.origine === 'reseau' ? 'réseau' : 'archives locales'}</span>
										{#if m.ms !== undefined}<span class="ms">{duree(m.ms)}</span>{/if}
									{/if}
									{#each m.oeuvres as id, i (id)}
										<a class="fiche" href="#{id}" onclick={versFiche}>
											{m.oeuvres.length > 1 ? `Voir la fiche ${i + 1}` : 'Voir la fiche'}
										</a>
									{/each}
								</p>
							</footer>
						{/if}
					</article>
				{/if}
			{/each}
			{#if enCalcul}
				<p class="reflexion">
					<span class="sr">Frugal cherche.</span>
					<span class="points" aria-hidden="true"><i></i><i></i><i></i></span>
				</p>
			{/if}
		</div>

		<div class="pistes">
			<ul class="suggestions" aria-label="Questions suggérées">
				{#each suggestions as s (s)}
					<li><button type="button" class="piste" disabled={enCalcul} onclick={() => envoyer(s)}>{s}</button></li>
				{/each}
				{#if surindice}
					<li>
						<button type="button" class="piste indice" disabled={enCalcul} onclick={demanderIndice}>
							<svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true">
								<circle cx="6.8" cy="6.8" r="4.3" fill="none" stroke="currentColor" stroke-width="1.5" />
								<path d="M10.2 10.2L14 14" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" />
							</svg>
							Un indice
						</button>
					</li>
				{/if}
			</ul>
		</div>

		<form
			class="saisie"
			onsubmit={(e) => {
				e.preventDefault();
				envoyer(saisie);
			}}
		>
			<label class="sr" for="{uid}-champ">Question pour Frugal</label>
			<input
				id="{uid}-champ"
				bind:this={champ}
				bind:value={saisie}
				oninput={surSaisie}
				type="text"
				enterkeyhint="send"
				autocomplete="off"
				maxlength="400"
				placeholder="Une œuvre, une date, une salle…"
			/>
			<button type="submit" class="envoi" disabled={enCalcul || !saisie.trim()} aria-label="Envoyer la question">
				<svg viewBox="0 0 16 16" width="18" height="18" aria-hidden="true">
					<path d="M8 13V3M3.5 7.5L8 3l4.5 4.5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" />
				</svg>
			</button>
		</form>
	</div>
{/if}

<style>
	/* Une des trois choses qui ne changent jamais d'époque : aucune couleur héritée de la salle. */
	.panneau {
		--fond: #0b1020;
		--fond-2: #121a30;
		--texte: #f1eee8;
		--sourd: rgb(241 238 232 / 0.68);
		--filet: rgb(241 238 232 / 0.16);
		--ambre: #f2b25c;

		position: fixed;
		right: var(--panneau-droite, 20px);
		bottom: var(--panneau-bas, 20px);
		z-index: 80;
		display: flex;
		flex-direction: column;
		width: 380px;
		max-width: calc(100vw - 24px);
		height: min(620px, calc(100dvh - var(--panneau-bas, 20px) - 20px));
		background: var(--fond);
		color: var(--texte);
		border: 1px solid var(--filet);
		border-radius: 14px;
		box-shadow: 0 18px 48px rgb(0 0 0 / 0.42);
		font-family: var(--f-guide, system-ui, sans-serif);
		font-size: 1rem;
		line-height: 1.5;
		text-align: left;
		letter-spacing: 0;
		overflow: hidden;
		transform-origin: 100% 100%;
		animation: sortie 0.5s var(--ressort, cubic-bezier(0.22, 1, 0.36, 1)) both;
	}

	.panneau:focus {
		outline: none;
	}

	.panneau :global(:focus-visible),
	.panneau:focus-visible {
		outline: 2px solid var(--ambre);
		outline-offset: 2px;
		border-radius: 8px;
	}

	@keyframes sortie {
		from {
			opacity: 0;
			transform: translateY(18px) scale(0.94);
		}
	}

	@keyframes fondu {
		from {
			opacity: 0;
		}
	}

	.sr {
		position: absolute;
		width: 1px;
		height: 1px;
		overflow: hidden;
		clip-path: inset(50%);
		white-space: nowrap;
	}

	/* En-tête */
	.entete {
		display: flex;
		align-items: flex-start;
		gap: 8px;
		padding: 14px 8px 12px 20px;
		border-bottom: 1px solid var(--filet);
	}

	.identite {
		flex: 1;
		min-width: 0;
		padding-top: 2px;
	}

	.nom {
		margin: 0;
		font-size: 1.0625rem;
		font-weight: 700;
		line-height: 1.3;
		color: var(--ambre);
	}

	.stade {
		font-weight: 400;
		color: var(--sourd);
	}

	.etat {
		margin: 2px 0 0;
		font-size: 0.8125rem;
		line-height: 1.45;
		color: var(--sourd);
	}

	.etat > span {
		display: block;
	}

	.reseau {
		color: var(--texte);
	}

	.temoin {
		display: inline-block;
		width: 7px;
		height: 7px;
		margin-right: 7px;
		border: 1.5px solid var(--ambre);
		border-radius: 50%;
		vertical-align: 1px;
	}

	.fermer {
		flex: none;
		display: grid;
		place-items: center;
		width: 44px;
		height: 44px;
		padding: 0;
		background: none;
		border: 0;
		border-radius: 8px;
		color: var(--sourd);
		cursor: pointer;
	}

	.fermer:hover {
		color: var(--texte);
		background: var(--fond-2);
	}

	/* Fil */
	.fil {
		flex: 1;
		min-height: 0;
		overflow-y: auto;
		overscroll-behavior: contain;
		padding: 20px 20px 8px;
		scrollbar-width: thin;
		scrollbar-color: var(--filet) transparent;
	}

	.fil:focus-visible {
		outline-offset: -3px;
	}

	.frugal {
		margin: 0 0 22px;
		padding-left: 14px;
		border-left: 2px solid var(--ambre);
	}

	/* Elle ne sait pas : le trait s'interrompt. */
	.frugal.incertain {
		border-left-style: dashed;
		border-left-color: rgb(242 178 92 / 0.7);
	}

	.texte {
		margin: 0;
		white-space: pre-line;
		overflow-wrap: anywhere;
	}

	.curseur {
		display: inline-block;
		width: 7px;
		height: 2px;
		margin-left: 2px;
		background: var(--ambre);
		vertical-align: baseline;
	}

	.pied {
		margin-top: 6px;
		font-size: 0.8125rem;
		line-height: 1.35;
		color: var(--sourd);
		animation: fondu 0.4s ease both;
	}

	.sources {
		margin: 0;
		padding: 0;
		list-style: none;
	}

	.sources a {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		align-content: center;
		column-gap: 6px;
		min-height: 44px;
		padding: 4px 0;
		color: var(--sourd);
		text-decoration: none;
	}

	.editeur {
		color: var(--texte);
	}

	.titre-source {
		text-decoration: underline;
		text-decoration-color: rgb(241 238 232 / 0.35);
		text-decoration-thickness: 1px;
		text-underline-offset: 3px;
	}

	.sources a:hover .titre-source,
	.fiche:hover {
		color: var(--texte);
		text-decoration-color: currentColor;
	}

	.origine {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0 5px;
		margin: 0;
		min-height: 24px;
	}

	.ms::before {
		content: '· ';
	}

	.fiche {
		display: inline-flex;
		align-items: center;
		min-height: 44px;
		margin-left: auto;
		padding: 0 2px;
		color: var(--sourd);
		text-decoration: underline;
		text-decoration-color: rgb(241 238 232 / 0.35);
		text-decoration-thickness: 1px;
		text-underline-offset: 3px;
	}

	.fiche + .fiche {
		margin-left: 6px;
	}

	.visiteur {
		width: fit-content;
		max-width: 82%;
		margin: 0 0 22px auto;
		padding: 7px 12px;
		background: var(--fond-2);
		border-radius: 8px;
		font-size: 0.9375rem;
		color: rgb(241 238 232 / 0.82);
		overflow-wrap: anywhere;
	}

	/* Réflexion : trois points qui respirent. */
	.reflexion {
		margin: 0 0 22px;
		padding: 8px 0 8px 14px;
		border-left: 2px solid rgb(242 178 92 / 0.45);
	}

	.points {
		display: flex;
		gap: 7px;
		height: 8px;
		align-items: center;
	}

	.points i {
		width: 6px;
		height: 6px;
		border-radius: 50%;
		background: var(--ambre);
		animation: souffle 1.5s ease-in-out infinite both;
	}

	.points i:nth-child(2) {
		animation-delay: 0.2s;
	}

	.points i:nth-child(3) {
		animation-delay: 0.4s;
	}

	@keyframes souffle {
		0%,
		100% {
			opacity: 0.3;
			transform: scale(0.72);
		}
		45% {
			opacity: 1;
			transform: scale(1.15);
		}
	}

	/* Suggestions */
	.pistes {
		padding: 4px 20px 0;
	}

	.suggestions {
		display: flex;
		flex-wrap: wrap;
		gap: 8px;
		margin: 0;
		padding: 0;
		list-style: none;
	}

	.piste {
		display: inline-flex;
		align-items: center;
		gap: 7px;
		min-height: 44px;
		padding: 6px 12px;
		background: none;
		border: 1px solid rgb(241 238 232 / 0.26);
		border-radius: 8px;
		color: var(--texte);
		font: inherit;
		font-size: 0.875rem;
		line-height: 1.25;
		text-align: left;
		cursor: pointer;
	}

	.piste:hover:not(:disabled) {
		border-color: rgb(241 238 232 / 0.6);
		background: var(--fond-2);
	}

	.piste:disabled,
	.envoi:disabled {
		opacity: 0.45;
		cursor: default;
	}

	.piste.indice {
		background: var(--fond-2);
		border-color: transparent;
	}

	.piste.indice:hover:not(:disabled) {
		border-color: rgb(241 238 232 / 0.6);
	}

	/* Saisie */
	.saisie {
		display: flex;
		gap: 8px;
		padding: 12px 20px calc(16px + env(safe-area-inset-bottom, 0px));
	}

	.saisie input {
		flex: 1;
		min-width: 0;
		height: 44px;
		padding: 0 12px;
		background: var(--fond-2);
		border: 1px solid rgb(241 238 232 / 0.3);
		border-radius: 8px;
		color: var(--texte);
		font: inherit;
		font-size: 1rem;
	}

	.saisie input::placeholder {
		color: rgb(241 238 232 / 0.6);
		opacity: 1;
	}

	.saisie input:focus-visible {
		outline-offset: 0;
		border-color: var(--ambre);
	}

	.envoi {
		flex: none;
		display: grid;
		place-items: center;
		width: 44px;
		height: 44px;
		padding: 0;
		background: var(--texte);
		border: 0;
		border-radius: 8px;
		color: var(--fond);
		cursor: pointer;
	}

	/* Mobile : une feuille qui monte du bas, sur toute la largeur. */
	@media (max-width: 640px) {
		.panneau {
			right: 0;
			bottom: 0;
			left: 0;
			width: 100%;
			max-width: none;
			height: min(78dvh, 640px);
			border-width: 1px 0 0;
			border-radius: 14px 14px 0 0;
			transform-origin: 50% 100%;
			animation-name: montee;
		}

		.entete {
			padding-left: 16px;
		}

		.fil {
			padding-inline: 16px;
		}

		.pistes {
			padding-inline: 16px;
		}

		.saisie {
			padding-inline: 16px;
		}
	}

	@keyframes montee {
		from {
			transform: translateY(100%);
		}
	}

	/* Version calme : fondu seul, points fixes. */
	.panneau.calme {
		animation: fondu 0.2s ease both;
	}

	.calme .points i {
		animation: none;
		opacity: 0.8;
	}

	.calme .pied {
		animation: none;
	}

	@media (prefers-reduced-motion: reduce) {
		.panneau {
			animation: fondu 0.2s ease both;
		}

		.points i {
			animation: none;
			opacity: 0.8;
		}

		.pied {
			animation: none;
		}
	}
</style>
