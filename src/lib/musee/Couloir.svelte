<script lang="ts">
	import '@fontsource/lobster/latin-400.css';
	import '@fontsource/pt-sans/latin-400.css';
	import '@fontsource/pt-sans/latin-700.css';
	import '@fontsource/lato/latin-300.css';
	import '@fontsource/lato/latin-400.css';
	import '@fontsource/lato/latin-700.css';
	import '@fontsource/poppins/latin-400.css';
	import '@fontsource/poppins/latin-600.css';
	import '@fontsource/instrument-serif/latin-400.css';
	import '@fontsource-variable/instrument-sans';
	import '@fontsource-variable/literata';
	import './salles.css';

	import { onMount } from 'svelte';
	import { ERES } from '../donnees/eres';
	import { OEUVRES } from '../donnees/oeuvres';
	import { ANOMALIES, ANOMALIE_PAR_ERE, TOTAL_SOUVENIRS } from '../donnees/anomalies';
	import { basculerLoupe } from '../commandes';
	import { enquete } from '../enquete.svelte';
	import { visite } from '../etat.svelte';
	import { son } from '../son/moteur';
	import type { Anomalie, EreId, Oeuvre as TOeuvre } from '../types';
	import Oeuvre from './Oeuvre.svelte';
	import Objet from './Objet.svelte';
	import Denouement from '../final/Denouement.svelte';
	import Pingu from '../pingu/Pingu.svelte';

	interface Props {
		/** Position continue dans les salles (0 à 7), pour le fond. */
		onposition: (ere: number, avance: number) => void;
		/** Le visiteur pose une question depuis le champ de la salle 5. */
		ondemande: (question: string) => void;
		onjouer: () => void;
	}
	let { onposition, ondemande, onjouer }: Props = $props();

	const parEre = Object.fromEntries(
		ERES.map((e) => [e.id, OEUVRES.filter((o) => o.ere === e.id)])
	) as Record<EreId, TOeuvre[]>;

	const ORDINAUX = ['première', 'deuxième', 'troisième', 'quatrième', 'cinquième', 'sixième', 'septième', 'huitième'];

	let salles: HTMLElement[] = $state([]);
	let question = $state('');
	let clair = $state(false);
	let rafraichit = $state(false);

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

	function verifierSalle(ere: EreId, salle: number, el: HTMLElement) {
		const a = ANOMALIE_PAR_ERE[ere];
		if (a?.type === 'salle' && enquete.estActive(a.id)) return reparer(a, el);
		son.jouer('clic');
		enquete.dire(`Rien à réparer ici : c’est bien la ${ORDINAUX[salle - 1]} salle sur huit.`, 'parle');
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

	function demander(e: SubmitEvent) {
		e.preventDefault();
		if (!question.trim()) return;
		ondemande(question.trim());
		question = '';
	}

	onMount(() => {
		let prevue = 0;
		let derniere: EreId | null = null;
		function mesurer() {
			prevue = 0;
			const milieu = innerHeight * 0.5;
			let index = 0;
			let flottant = 0;
			for (let i = 0; i < salles.length; i++) {
				const r = salles[i]?.getBoundingClientRect();
				if (!r) continue;
				if (r.top <= milieu) {
					index = i;
					// Le fond commence à changer dans le dernier tiers d'écran avant la salle suivante.
					const reste = r.bottom - milieu;
					const fondu = Math.max(0, Math.min(1, 1 - reste / (innerHeight * 0.6)));
					flottant = i + (i < salles.length - 1 ? fondu : 0);
				}
			}
			const ere = ERES[index].id;
			if (ere !== derniere) {
				if (derniere !== null) {
					// L'ambiance d'abord : la porte sonne la note de la salle où l'on entre.
					son.ambiance(ere);
					son.jouer('porte');
					// La comète change de nom chaque fois qu'on quitte sa salle : fausse à la première visite,
					// juste à la deuxième, et ainsi de suite.
					if (derniere === 'e2014') enquete.bascule = !enquete.bascule;
					// Le papier électronique se rafraîchit d'un coup quand on entre dans sa salle.
					if (ere === 'e2027' && !visite.calme) {
						rafraichit = true;
						setTimeout(() => (rafraichit = false), 600);
					}
				}
				derniere = ere;
				visite.ere = ere;
			}
			const total = document.documentElement.scrollHeight - innerHeight;
			const avance = total > 0 ? Math.max(0, Math.min(1, scrollY / total)) : 0;
			visite.avance = avance;
			onposition(flottant, avance);
		}
		function demande() {
			if (!prevue) prevue = requestAnimationFrame(mesurer);
		}
		addEventListener('scroll', demande, { passive: true });
		addEventListener('resize', demande);
		mesurer();
		return () => {
			removeEventListener('scroll', demande);
			removeEventListener('resize', demande);
			cancelAnimationFrame(prevue);
		};
	});
</script>

<div class="couloir" class:loupe={visite.loupe} class:calme={visite.calme}>
	<header class="seuil" id="entree">
		<div class="seuil-texte">
			<p class="seuil-sur">Le musée des réussites de l’Humanité, 2006 → 2046</p>
			<h1 data-sol tabindex="-1">Mémoire vive</h1>
			<div class="histoire">
				<p>
					Pingu, un pingouin d’une base en Antarctique, a tapé n’importe quoi dans le prompt d’une
					IA obscure. Elle l’a envoyé en 2046. Il y a vu une Humanité qui vit bien, avec peu.
				</p>
				<p>
					Elle l’a renvoyé chez lui avec une graine, <strong>Frugal</strong>, une IA minuscule qui
					marche sans réseau, et une phrase : « Montre-leur. S’ils ne rêvent pas de ce futur, il
					n’arrivera pas. »
				</p>
				<p>
					Depuis, il oublie. Il a construit ce couloir cette nuit, avant de tout perdre. Dans chaque
					salle, un de ses souvenirs s’est abîmé.
				</p>
			</div>
		</div>

		<ol class="gestes">
			<li data-sol>
				<span class="geste-nom">Avancez</span>
				<span>Huit salles, de 2006 à 2046. L’interface change d’époque avec vous.</span>
			</li>
			<li data-sol>
				<span class="geste-nom">Sortez la loupe</span>
				<span>
					Un détail cloche dans chaque salle. Cliquez dessus : Frugal vérifie et répare.
					<button class="lien" onclick={() => basculerLoupe()}>
						{visite.loupe ? 'Ranger la loupe' : 'Sortir la loupe'} (touche L)
					</button>
				</span>
			</li>
			<li data-sol>
				<span class="geste-nom">Prenez Pingu</span>
				<span>
					Pilotez-le : la page devient son terrain de jeu. Il sent les souvenirs abîmés.
					<button class="lien" onclick={onjouer}>Jouer (touche J)</button>
				</span>
			</li>
		</ol>
		<a class="descendre" href="#salle-1" data-sol="rebond">Entrer en 2006</a>
	</header>

	{#each ERES as ere, i (ere.id)}
		{@const anomalieSalle = ere.id === 'e2034' && enquete.estActive(ANOMALIE_PAR_ERE.e2034.id)}
		<section
			bind:this={salles[i]}
			class="salle skin-{ere.id}"
			class:clair={ere.id === 'e2018' && clair}
			class:rafraichit={ere.id === 'e2027' && rafraichit}
			class:gresille={enquete.gresille === `salle-${ere.id}`}
			id="salle-{ere.salle}"
			data-ere={ere.id}
			aria-labelledby="titre-{ere.id}"
		>
			<div class="salle-dedans">
				<header class="entree">
					<p class="numero">
						<!-- svelte-ignore a11y_no_noninteractive_tabindex -->
						<span
							class="detail num"
							class:abime={anomalieSalle}
							class:montree={enquete.montre === 'salle-neuf' && ere.id === 'e2034'}
							role={visite.loupe ? 'button' : undefined}
							tabindex={visite.loupe ? 0 : undefined}
							onclick={(e) => visite.loupe && verifierSalle(ere.id, ere.salle, e.currentTarget)}
							onkeydown={(e) =>
								visite.loupe && touche(e, () => verifierSalle(ere.id, ere.salle, e.currentTarget as HTMLElement))}
							>{anomalieSalle ? 'Salle 9' : `Salle ${ere.salle}`}</span
						>
						sur 8
						<span class="nature">{ere.reel ? 'Faits réels, sourcés' : 'Souvenirs du futur, fiction assumée'}</span>
					</p>
					<h2 id="titre-{ere.id}" data-sol>
						<span class="annees">{ere.de} → {ere.a}</span>
						<span class="nom">{ere.nom}</span>
					</h2>
					<p class="style-epoque">{ere.style}</p>
					<div class="mot-entree" data-sol>
						<div class="mot-pingu" aria-hidden="true">
							<Pingu humeur={ere.reel ? 'content' : 'nostalgique'} taille={64} calme />
						</div>
						<p>{ere.entree}</p>
					</div>

					{#if ere.id === 'e2014'}<Objet ere={ere.id} />{/if}

					{#if ere.id === 'e2018'}
						<label class="interrupteur">
							<input type="checkbox" role="switch" bind:checked={clair} />
							<span class="glissiere" aria-hidden="true"></span>
							<span>{clair ? 'Mode clair' : 'Mode sombre'}</span>
						</label>
					{/if}

					{#if ere.id === 'e2042'}
						<p class="signature">
							Pingu, base antarctique, nuit du 3 au 4 décembre
							<!-- svelte-ignore a11y_no_noninteractive_tabindex -->
							<span
								class="detail"
								class:abime={enquete.estActive(ANOMALIE_PAR_ERE.e2042.id)}
								class:montree={enquete.montre === 'signature'}
								role={visite.loupe ? 'button' : undefined}
								tabindex={visite.loupe ? 0 : undefined}
								onclick={(e) => visite.loupe && verifierSignature(e.currentTarget)}
								onkeydown={(e) => visite.loupe && touche(e, () => verifierSignature(e.currentTarget as HTMLElement))}
								>{enquete.estActive(ANOMALIE_PAR_ERE.e2042.id) ? '2062' : '2026'}</span
							>
						</p>
					{/if}
				</header>

				<div class="oeuvres">
					{#if ere.id === 'e2010'}<Objet ere={ere.id} />{/if}
					{#each parEre[ere.id] as o, j (o.id)}
						<Oeuvre oeuvre={o} reel={ere.reel} rang={j} onverifie={(c) => verifier(o, c)} />
					{/each}
					{#if ere.id === 'e2006' || ere.id === 'e2034'}<Objet ere={ere.id} />{/if}

					{#if ere.id === 'e2022'}
						<form class="oeuvre case-question" onsubmit={demander} data-sol>
							<label for="question-frugal">Une question sur le musée ?</label>
							<div class="champ">
								<input
									id="question-frugal"
									bind:value={question}
									placeholder="Demandez à Frugal. Elle répond même sans réseau."
									autocomplete="off"
								/>
								<button type="submit" aria-label="Envoyer la question à Frugal" data-sol="rebond">
									<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"
										><path d="M5 12h14M13 6l6 6-6 6" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" /></svg
									>
								</button>
							</div>
						</form>
						<div class="oeuvre case-terminal" data-sol>
							<p class="case-legende">Pièce n° 0 · le terminal de la base</p>
							<pre aria-label="Ce que vous avez tapé dans le terminal">&gt; {visite.saisie || 'n’importe quoi'}
reçu.
C’est noté.</pre>
							<p class="case-note">Ce que vous avez tapé pour venir jusqu’ici. Gardez-le en tête.</p>
						</div>
					{/if}
				</div>

				{#if ere.id === 'e2042'}
					<Denouement />
				{/if}
			</div>
		</section>
	{/each}

	<p class="hors-ecran" aria-live="polite">
		{visite.repares.length} souvenirs réparés sur {TOTAL_SOUVENIRS}.
	</p>
</div>
