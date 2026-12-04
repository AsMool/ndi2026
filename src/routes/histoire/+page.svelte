<script lang="ts">
	import { ERES } from '../../lib/donnees/eres';
	import { visite } from '../../lib/etat.svelte';
	import Frugal from '../../lib/frugal/Frugal.svelte';
	import Obscure from '../../lib/frugal/Obscure.svelte';
	import Pingu from '../../lib/pingu/Pingu.svelte';
	import type { EreId } from '../../lib/types';

	const calme = $derived(visite.calme);

	// Le trajet de Pingu tient en trois années : il part, il voit, il revient.
	const TRAJET = [
		{ id: 'base', annee: '2026', note: 'Juin, la base' },
		{ id: 'rencontre', annee: '2046', note: 'La rencontre' },
		{ id: 'retour', annee: '2026', note: '3 décembre, le musée' }
	];

	// Une ligne par salle : ce qu'on y voit, dit simplement.
	const RESUMES: Record<EreId, string> = {
		e2006: 'Des boutons bombés comme des bonbons, des reflets partout.',
		e2010: 'Les écrans imitent les objets : cuir, lin, coutures.',
		e2014: 'On aplatit tout. Des couleurs franches, des lettres très fines.',
		e2018: 'Les pages s’assombrissent. On lit la nuit, on reste chez soi.',
		e2022: 'Au milieu de la page, un champ pour parler à une IA. C’est là que Pingu est parti.',
		e2027:
			'Des IA immenses, partout, tout le temps. Les villes brillent toute la nuit et personne ne compte ce que ça coûte. Puis un hiver, le réseau lâche.',
		e2034:
			'Après la panne, on garde ce qui sert et on répare les machines. Les IA apprennent à tenir dans presque rien. C’est de là que vient Frugal.',
		e2042: 'Presque noir, une ligne de lumière. L’IA obscure attend au bout du couloir.'
	};

	let finOuverte = $state(false);
</script>

<svelte:head>
	<title>L’histoire · Mémoire vive</title>
	<meta
		name="description"
		content="Pingu, un pingouin de l’Antarctique, tape n’importe quoi dans une IA inconnue et se retrouve en 2046. Il en revient avec Frugal, une graine, et une nuit pour construire le musée Mémoire vive."
	/>
</svelte:head>

{#snippet retour(classe: string, texte: string)}
	<a class={classe} href="/">
		<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
			<path d="M19 12H5M11 6l-6 6 6 6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" />
		</svg>
		{texte}
	</a>
{/snippet}

<a class="lien-evitement" href="#contenu">Aller au contenu</a>

<div class="page">
	<header class="tete">
		{@render retour('retour', 'Retour au musée')}

		<p class="surtitre">Mémoire vive · Nuit de l’Info 2026</p>
		<h1>L’histoire</h1>
		<p class="chapo">
			Un pingouin s’ennuie au fond de l’Antarctique. Il tape n’importe quoi dans une IA qu’il ne connaît
			pas et se réveille vingt ans plus tard. Il en rapporte une graine, et une seule nuit pour raconter
			ce qu’il a vu&nbsp;: ce musée.
		</p>

		<nav class="trajet" aria-labelledby="titre-trajet">
			<h2 id="titre-trajet" class="hors-ecran">Les étapes du voyage</h2>
			<ol>
				{#each TRAJET as t, i (t.id)}
					<li class:futur={t.annee === '2046'}>
						<a href="#{t.id}">
							<span class="trajet-annee">{t.annee}</span>
							<span class="trajet-note">{t.note}</span>
						</a>
						{#if i < TRAJET.length - 1}<span class="trajet-fleche" aria-hidden="true">→</span>{/if}
					</li>
				{/each}
			</ol>
		</nav>
	</header>

	<main id="contenu">
		<div class="fil">
			<div class="lumiere" aria-hidden="true"></div>

			<!-- 1. La base -->
			<section class="chapitre" id="base" aria-labelledby="t-base">
				<div class="repere">
					<p class="date"><time datetime="2026-06">Juin <span class="annee">2026</span></time></p>
				</div>
				<span class="point" aria-hidden="true"></span>
				<div class="corps">
					<h2 id="t-base">La nuit polaire</h2>
					<p>
						Une base perdue en Antarctique, au cœur de l’hiver austral. Le soleil ne se lèvera pas avant
						des semaines. Pingu, la mascotte de KPS, a fait le tour de ses étagères, de ses poissons et de
						ses souvenirs.
					</p>
					<figure class="billet">
						<div class="billet-pingu" aria-hidden="true">
							<Pingu humeur="ennui" taille={104} {calme} />
						</div>
						<figcaption>Jour 40 sans soleil. J’ai compté mes poissons deux fois.</figcaption>
					</figure>
					<p>
						Sur le terminal de la base traîne une IA dont personne ne sait rien. Par ennui, il tape
						n’importe quoi dans le champ, juste pour voir. Au début de la visite, c’est vous qui tapez à sa
						place.
					</p>
					<figure class="terminal">
						<pre data-brut><span class="t-saisie">&gt; azdfkj pingu ok ??</span>
reçu : « azdfkj pingu ok ?? »
<span class="t-ambre">C’est noté.</span>

<span class="t-panne">KERNEL PANIC · horloge système : 2046</span></pre>
						<figcaption>Le terminal de la base, juste avant la panne.</figcaption>
					</figure>
				</div>
			</section>

			<!-- 2. 2046 -->
			<section class="chapitre futur" id="rencontre" aria-labelledby="t-rencontre">
				<div class="repere">
					<p class="date"><span class="annee">2046</span></p>
				</div>
				<span class="point" aria-hidden="true"></span>
				<div class="corps">
					<h2 id="t-rencontre">L’IA obscure</h2>
					<p>
						Le terminal l’avale. Vingt ans passent en quelques secondes. Pingu atterrit devant une présence
						immense et calme, faite de lignes d’ambre. Deux yeux s’ouvrent dans le noir.
					</p>

					<div class="scene-2046" aria-hidden="true">
						<div class="scene-obscure">
							<Obscure presence={1} regard={{ x: 0, y: 0.45 }} {calme} />
						</div>
						<div class="scene-pingu">
							<Pingu humeur="emerveille" regard={{ x: 0.1, y: -1 }} taille={86} {calme} fond="#07080d" />
						</div>
					</div>

					<div class="dialogue">
						<p class="voix-obscure"><span class="qui">L’IA obscure</span> « Tu as tapé n’importe quoi. »</p>
						<p class="voix-obscure"><span class="qui">L’IA obscure</span> « C’est noté. »</p>
					</div>

					<p>
						Autour de lui, 2046. Des années dures sont passées par là, et pourtant on y vit bien&nbsp;: avec
						très peu, et intelligemment. Cette IA y est pour beaucoup. Elle ne dit pas comment.
					</p>

					<h3>Le passage ne tient pas</h3>
					<p>
						Le voyage est instable et le passage se referme déjà. Pingu ne peut pas rester. Avant qu’il
						reparte, l’IA glisse quelque chose dans sa balise GPS, le bracelet qu’il porte à la patte.
					</p>

					<div class="graine">
						<div class="graine-dessin" aria-hidden="true">
							<Frugal stade={0} expression="content" taille={104} {calme} />
						</div>
						<p>
							C’est <strong>Frugal</strong>&nbsp;: une IA de quelques kilo-octets qui marche sans réseau.
							Une graine avec des yeux. Elle grandira.
						</p>
					</div>

					<blockquote class="parole">
						<p>« Montre-leur. S’ils ne rêvent pas de ce futur, il n’arrivera pas. »</p>
						<footer>L’IA obscure, au moment du départ</footer>
					</blockquote>
				</div>
			</section>

			<!-- 3. Le retour -->
			<section class="chapitre" id="retour" aria-labelledby="t-retour">
				<div class="repere">
					<p class="date"><time datetime="2026-12-03">3 décembre <span class="annee">2026</span></time></p>
				</div>
				<span class="point" aria-hidden="true"></span>
				<div class="corps">
					<h2 id="t-retour">Une nuit pour tout montrer</h2>
					<p>
						Pingu retombe dans sa base. Pour lui, le voyage a duré quelques minutes. Ici, six mois ont
						passé&nbsp;: la nuit polaire est finie, et ce soir commence la Nuit de l’Info.
					</p>
					<p>
						Ce qu’il a vu en 2046 s’efface déjà. Il lui reste une nuit. De sa balise sort Frugal, et à deux
						ils construisent ce musée&nbsp;: vingt ans derrière nous, vingt ans devant.
					</p>
					<figure class="billet billet-2">
						<div class="billet-pingu" aria-hidden="true">
							<Pingu humeur="concentre" taille={104} {calme} />
						</div>
						<figcaption>Tout noter avant d’oublier. Si une date vous paraît bizarre, c’est moi.</figcaption>
					</figure>
					<p>Il fait vite, il fait de mémoire. Et sa mémoire flanche.</p>
				</div>
			</section>

			<!-- 4. La visite -->
			<section class="chapitre" id="visite" aria-labelledby="t-visite">
				<div class="repere">
					<p class="date">Cette nuit<span class="hors-ecran">,</span> <span class="annee mot">vous</span></p>
				</div>
				<span class="point" aria-hidden="true"></span>
				<div class="corps">
					<h2 id="t-visite">Réparer ses souvenirs</h2>
					<p>
						Dans chaque salle, un détail s’est abîmé&nbsp;: une date qui glisse, deux chiffres qui se
						croisent, une salle qui n’a jamais existé. Ce sont les trous de mémoire de Pingu, et c’est vous
						qui les bouchez.
					</p>

					<ul class="gestes">
						<li>
							<span class="touche" aria-hidden="true"><kbd>L</kbd></span>
							<div>
								<h3>La loupe</h3>
								<p>
									Appuyez sur <kbd>L</kbd>, cliquez sur le détail qui cloche. Frugal vérifie dans ses archives
									et répare la fiche.
								</p>
								<p class="defi">Défi Bug dans la matrice</p>
							</div>
						</li>
						<li>
							<span class="touche touche-frugal" aria-hidden="true">
								<Frugal stade={0} expression="ecoute" taille={46} {calme} />
							</span>
							<div>
								<h3>Frugal</h3>
								<p>
									Il vous guide de salle en salle et répond à vos questions, même sans réseau&nbsp;: tout
									tient dans la balise. À chaque souvenir réparé, il grandit un peu.
								</p>
								<p class="defi">Défi Frugal AI</p>
							</div>
						</li>
						<li>
							<span class="touche" aria-hidden="true"><kbd>J</kbd></span>
							<div>
								<h3>Pingu</h3>
								<p>
									Appuyez sur <kbd>J</kbd> et prenez-le en main&nbsp;: les titres et les cartels deviennent
									ses plateformes.
								</p>
								<p class="defi">Défi KPS</p>
							</div>
						</li>
					</ul>
				</div>
			</section>
		</div>

		<section class="couloir" aria-labelledby="t-couloir">
			<h2 id="t-couloir">Quarante ans, huit salles</h2>
			<p class="couloir-chapo">
				Le musée suit les écrans de 2006 à 2046. Les cinq premières salles racontent des faits réels, avec
				leurs sources. Les trois dernières, c’est ce que Pingu a vu là-bas.
			</p>
			<ol class="salles">
				{#each ERES as e, i (e.id)}
					{#if i > 0 && !e.reel && ERES[i - 1].reel}
						<li class="frontiere" aria-hidden="true"><span>À partir d’ici, je raconte ce que j’ai vu.</span></li>
					{/if}
					<li class:futur={!e.reel}>
						<a href="/#salle-{e.salle}">
							<span class="s-tete">
								<span class="s-num">Salle {e.salle}</span>
								<span class="s-ans"><span class="hors-ecran">, de </span>{e.de}<span aria-hidden="true"> → </span><span class="hors-ecran"> à </span>{e.a}</span>
							</span>
							<span class="s-nom">{e.nom}</span>
							<span class="s-texte">{RESUMES[e.id]}</span>
							<span class="s-nature">{e.reel ? 'Faits réels' : 'Souvenirs du futur'}</span>
						</a>
					</li>
				{/each}
			</ol>
		</section>

		<details class="fin" bind:open={finOuverte}>
			<summary>
				<span class="fin-titre">Attention, la fin du musée</span>
				<span class="fin-aide">À ouvrir après la salle 8. Ou jamais, si vous voulez la découvrir vous-même.</span>
			</summary>
			<div class="fin-corps">
				<h2>Les mêmes yeux</h2>
				<p>
					Au bout du couloir, un portrait de l’IA obscure. Frugal s’en approche et le regarde. Ses yeux se
					posent sur ceux du portrait&nbsp;: ils se recouvrent exactement.
				</p>

				{#if finOuverte}
					<div class="miroir" aria-hidden="true">
						<figure>
							<div class="miroir-frugal"><Frugal stade={0} expression="neutre" taille={120} {calme} /></div>
							<figcaption>Frugal, 2026</figcaption>
						</figure>
						<span class="miroir-fleche">→</span>
						<figure>
							<div class="miroir-obscure"><Obscure presence={1} revele remplir={false} {calme} /></div>
							<figcaption>L’IA obscure, 2046</figcaption>
						</figure>
					</div>
				{/if}

				<div class="dialogue">
					<p class="voix-frugal"><span class="qui">Frugal</span> « Ce sont les miens. »</p>
					<p class="voix-obscure">
						<span class="qui">L’IA obscure</span> « Oui. Je suis toi, dans vingt ans. Tu as mis du temps. »
					</p>
				</div>
				<p>
					L’IA obscure, c’est Frugal en 2046. La graine que Pingu a rapportée et l’IA qui la lui a donnée
					sont la même&nbsp;: elle a grandi pendant vingt ans, nourrie par ce musée. C’est pour ça que les
					deux disent «&nbsp;C’est noté.&nbsp;» Et la première chose qu’elle a apprise, c’est le n’importe
					quoi tapé sur le terminal.
				</p>
				<p class="boucle">
					Rien n’était écrit. Ce futur n’arrive que si quelqu’un y croit assez pour le construire. Le musée
					crée le futur qui a créé le musée.
				</p>
			</div>
		</details>
	</main>

	<footer class="aube">
		<div class="horizon" aria-hidden="true">
			<div class="aube-pingu"><Pingu humeur="content" taille={120} {calme} fond="#f4f7fb" /></div>
			<div class="aube-frugal"><Frugal stade={0} expression="content" taille={64} {calme} /></div>
		</div>
		<p class="aube-titre">Le musée vous attend.</p>
		<p class="aube-texte">Huit salles, huit souvenirs abîmés, et une graine qui ne demande qu’à pousser.</p>
		<div class="aube-liens">
			{@render retour('entrer', 'Entrer dans le musée')}
			<a class="renvoi" href="/a-propos">À propos et crédits</a>
		</div>
	</footer>
</div>

<style>
	.page {
		--bord: rgba(241, 238, 232, 0.16);
		--discret: var(--banquise-2);
		--axe-bleu: color-mix(in oklab, var(--pingu-bleu), #fff 34%);
		--axe-violet: color-mix(in oklab, var(--pingu-violet), #fff 22%);
		--axe-rouge: color-mix(in oklab, var(--pingu-rouge), #fff 8%);
		--x-axe: 0.6rem;

		min-height: 100vh;
		background:
			radial-gradient(120% 60% at 50% 100%, rgba(242, 178, 92, 0.1), transparent 60%),
			var(--nuit);
		color: var(--banquise);
		padding: clamp(1rem, 4vw, 3rem) 1rem 0;
		line-height: 1.6;
		overflow-x: clip;
	}

	a {
		text-decoration-thickness: 1px;
		text-underline-offset: 0.22em;
		text-decoration-color: rgba(241, 238, 232, 0.5);
	}
	a:hover {
		text-decoration-color: currentColor;
		text-decoration-thickness: 2px;
	}

	kbd {
		font-family: var(--f-guide);
		font-size: 0.85em;
		padding: 0.05em 0.42em;
		border: 1px solid rgba(241, 238, 232, 0.5);
		border-bottom-width: 2px;
		border-radius: 4px;
		white-space: nowrap;
	}

	/* --- En-tête -------------------------------------------------------------------------- */

	.tete,
	main,
	.aube {
		max-width: 76rem;
		margin-inline: auto;
	}

	.retour {
		display: inline-flex;
		align-items: center;
		gap: 0.55rem;
		min-height: 2.75rem;
		padding: 0 1rem 0 0.8rem;
		border: 1.5px solid rgba(241, 238, 232, 0.55);
		border-radius: 999px;
		font-weight: 700;
		text-decoration: none;
		transition:
			background-color 120ms linear,
			color 120ms linear;
	}
	.retour:hover {
		background: var(--banquise);
		color: var(--nuit);
	}
	.retour svg,
	.entrer svg {
		transition: transform 0.45s var(--ressort);
	}
	.retour:hover svg {
		transform: translateX(-5px);
	}

	.surtitre {
		margin-top: clamp(2.5rem, 9vw, 5rem);
		font-size: 0.95rem;
		color: var(--ambre);
		letter-spacing: 0.02em;
	}
	h1 {
		margin-top: 0.4rem;
		font-family: var(--f-aube);
		font-weight: 200;
		font-size: clamp(2.6rem, 11.5vw, 8.5rem);
		line-height: 0.95;
		letter-spacing: -0.045em;
	}
	.chapo {
		margin-top: 1.5rem;
		max-width: 38rem;
		font-size: clamp(1.15rem, 1rem + 0.7vw, 1.4rem);
		line-height: 1.5;
	}

	/* Le trajet : trois années, deux sauts. */
	.trajet ol {
		display: flex;
		flex-wrap: wrap;
		gap: 0.5rem 0;
		margin: clamp(2rem, 6vw, 3.5rem) 0 0;
		padding: 1.25rem 0 0;
		list-style: none;
		border-top: 1px solid var(--bord);
	}
	.trajet li {
		display: flex;
		align-items: flex-start;
	}
	.trajet a {
		display: grid;
		min-height: 2.75rem;
		padding: 0.2rem 0.3rem 0.3rem;
		margin: 0 -0.3rem;
		border-radius: 6px;
		text-decoration: none;
	}
	.trajet a:hover .trajet-note {
		text-decoration: underline;
		text-decoration-thickness: 2px;
		text-underline-offset: 0.22em;
	}
	.trajet-annee {
		font-family: var(--f-aube);
		font-weight: 300;
		font-size: clamp(1.35rem, 6.3vw, 2.6rem);
		line-height: 1.05;
		letter-spacing: -0.03em;
		font-variant-numeric: tabular-nums;
	}
	.trajet .futur .trajet-annee {
		color: var(--ambre);
	}
	.trajet-note {
		font-size: 0.85rem;
		color: var(--discret);
		max-width: 7.5rem;
		line-height: 1.3;
	}
	.trajet-fleche {
		padding: 0.1rem clamp(0.35rem, 2vw, 1.5rem) 0;
		font-family: var(--f-aube);
		font-weight: 200;
		font-size: clamp(1.2rem, 5vw, 2.2rem);
		color: var(--discret);
	}

	/* --- Le fil des chapitres ------------------------------------------------------------- */

	main {
		margin-top: clamp(3.5rem, 10vw, 6rem);
	}

	.fil {
		position: relative;
	}
	/* L'axe du temps du site, dans le dégradé de Pingu, jusqu'à l'ambre de Frugal. */
	.fil::before,
	.lumiere {
		content: '';
		position: absolute;
		top: 0.6rem;
		bottom: 0;
		left: calc(var(--x-axe) - 1.5px);
		width: 3px;
		border-radius: 3px;
	}
	.fil::before {
		background: var(--bord);
	}
	.lumiere {
		background: linear-gradient(var(--axe-bleu), var(--axe-violet) 30%, var(--axe-rouge) 62%, var(--ambre));
		transform-origin: top;
	}

	.chapitre {
		position: relative;
		display: grid;
		grid-template-columns: calc(var(--x-axe) * 2) minmax(0, 1fr);
		column-gap: 1.1rem;
		padding-bottom: clamp(4rem, 12vw, 7rem);
		scroll-margin-top: 1rem;
	}
	.repere {
		grid-column: 2;
		grid-row: 1;
	}
	.point {
		grid-column: 1;
		grid-row: 1;
		justify-self: center;
		width: 17px;
		height: 17px;
		margin-top: 0.55rem;
		border-radius: 50%;
		border: 2.5px solid var(--banquise);
		background: var(--ambre);
		box-shadow: 0 0 0 5px var(--nuit), 0 0 22px rgba(242, 178, 92, 0.55);
		position: relative;
		z-index: 1;
	}
	.corps {
		grid-column: 2;
		grid-row: 2;
		max-width: 40rem;
	}
	.corps > :global(* + *) {
		margin-top: 1.1rem;
	}

	.date {
		color: var(--ambre);
		font-size: 1rem;
		font-weight: 600;
	}
	.date time {
		display: block;
	}
	.annee {
		display: block;
		margin-top: 0.1rem;
		font-family: var(--f-aube);
		font-weight: 200;
		font-size: clamp(3.6rem, 17vw, 6rem);
		line-height: 0.95;
		letter-spacing: -0.05em;
		color: var(--banquise);
		font-variant-numeric: tabular-nums;
	}
	.futur .annee {
		color: var(--ambre);
	}

	.corps h2 {
		margin-top: 1.25rem;
		font-family: var(--f-aube);
		font-weight: 300;
		font-size: clamp(1.6rem, 5.5vw, 2.4rem);
		line-height: 1.12;
		letter-spacing: -0.025em;
	}
	.corps h3 {
		padding-top: 1rem;
		font-family: var(--f-aube);
		font-weight: 300;
		font-size: clamp(1.25rem, 4vw, 1.55rem);
		line-height: 1.2;
		letter-spacing: -0.02em;
	}
	.corps p {
		font-size: 1.1rem;
	}

	/* Les billets de Pingu : du papier, parce qu'il écrit à la main. */
	.billet {
		display: grid;
		grid-template-columns: auto minmax(0, 1fr);
		column-gap: 1rem;
		align-items: center;
		max-width: 30rem;
		padding: 0.9rem 1.2rem 0.9rem 0.9rem;
		background: var(--banquise);
		color: var(--encre);
		border-radius: 2px;
		transform: rotate(-1deg);
	}
	.billet-2 {
		transform: rotate(0.8deg);
		margin-left: auto;
	}
	.billet figcaption {
		font-family: var(--f-main);
		font-size: 1.25rem;
		line-height: 1.35;
	}

	/* Le terminal de la base. */
	.terminal pre {
		margin: 0;
		padding: 1rem 1.15rem;
		background: #05070d;
		border: 1px solid var(--bord);
		border-radius: 8px;
		font-family: var(--f-terminal);
		font-size: 1.35rem;
		line-height: 1.25;
		color: #b8e6c4;
		white-space: pre-wrap;
		overflow-wrap: anywhere;
	}
	.t-ambre {
		color: var(--ambre);
	}
	.t-panne {
		display: inline-block;
		padding: 0 0.3rem;
		background: #e8e4dc;
		color: #05070d;
	}
	.terminal figcaption,
	.miroir figcaption {
		margin-top: 0.5rem;
		font-size: 0.9rem;
		color: var(--discret);
	}

	/* 2046 : la scène de la rencontre, comme à l'ouverture du musée. */
	.scene-2046 {
		position: relative;
		aspect-ratio: 4 / 5;
		max-height: 34rem;
		width: 100%;
		background: #07080d;
		border: 1px solid rgba(242, 178, 92, 0.25);
		border-radius: 10px;
		overflow: hidden;
	}
	.scene-obscure {
		position: absolute;
		inset: 0 0 18% 0;
	}
	.scene-pingu {
		position: absolute;
		left: 50%;
		bottom: 1rem;
		transform: translateX(-50%);
	}

	.dialogue {
		display: grid;
		gap: 0.6rem;
		padding-left: 1rem;
		border-left: 2px solid var(--ambre);
	}
	.dialogue p {
		margin: 0;
	}
	.qui {
		display: block;
		font-family: var(--f-guide);
		font-size: 0.85rem;
		font-weight: 400;
		letter-spacing: 0.02em;
		color: var(--discret);
	}
	.voix-obscure,
	.voix-frugal {
		font-family: var(--f-aube);
		font-weight: 300;
		color: var(--ambre);
		line-height: 1.35;
	}
	.corps .voix-obscure,
	.fin .voix-obscure,
	.fin .voix-frugal {
		font-size: clamp(1.15rem, 3.6vw, 1.35rem);
	}

	.graine {
		display: grid;
		grid-template-columns: auto minmax(0, 1fr);
		column-gap: 1.25rem;
		align-items: center;
	}
	.graine-dessin {
		display: grid;
		place-items: center;
		width: 7.5rem;
		height: 7.5rem;
		border-radius: 50%;
		border: 1.5px dashed rgba(242, 178, 92, 0.6);
	}

	.parole {
		margin: 2rem 0 0;
		padding: 0;
	}
	.parole p {
		font-family: var(--f-aube);
		font-weight: 200;
		font-size: clamp(1.6rem, 6.2vw, 2.7rem);
		line-height: 1.2;
		letter-spacing: -0.03em;
		color: var(--ambre);
	}
	.parole footer {
		margin-top: 0.8rem;
		font-size: 0.95rem;
		color: var(--discret);
	}

	/* Les trois gestes de la visite. */
	.gestes {
		margin: 1.5rem 0 0;
		padding: 0;
		list-style: none;
	}
	.gestes li {
		display: grid;
		grid-template-columns: 3.4rem minmax(0, 1fr);
		column-gap: 1.1rem;
		padding: 1.1rem 0;
		border-top: 1px solid var(--bord);
	}
	.gestes li:last-child {
		border-bottom: 1px solid var(--bord);
	}
	.gestes h3 {
		padding: 0;
	}
	.gestes p {
		margin-top: 0.3rem;
		font-size: 1.02rem;
	}
	.touche {
		display: grid;
		place-items: center;
		width: 3.4rem;
		height: 3.4rem;
	}
	.touche kbd {
		display: grid;
		place-items: center;
		width: 3.2rem;
		height: 3.2rem;
		padding: 0;
		font-family: var(--f-aube);
		font-weight: 400;
		font-size: 1.4rem;
		border: 1.5px solid var(--banquise);
		border-bottom-width: 4px;
		border-radius: 8px;
	}
	.gestes .defi {
		margin-top: 0.45rem;
		font-size: 0.85rem;
		color: var(--ambre);
	}

	/* --- Le couloir ----------------------------------------------------------------------- */

	.couloir {
		padding-top: clamp(1rem, 4vw, 2rem);
		border-top: 1px solid var(--bord);
	}
	.couloir h2,
	.fin-corps h2 {
		margin-top: 1.5rem;
		font-family: var(--f-aube);
		font-weight: 200;
		font-size: clamp(2rem, 8vw, 4rem);
		line-height: 1.02;
		letter-spacing: -0.04em;
	}
	.couloir-chapo {
		margin-top: 1rem;
		max-width: 38rem;
		font-size: 1.1rem;
	}

	.salles {
		margin: 2rem 0 0;
		padding: 0;
		list-style: none;
	}
	.salles li {
		border-left: 3px solid var(--axe-bleu);
	}
	/* Après 2026, le trait passe en pointillé ambre : c'est là que finit le réel. */
	.salles li.futur,
	.salles li.frontiere {
		border-left: 3px dashed var(--ambre);
	}
	.frontiere {
		padding: 1rem 0 0.8rem 1.1rem;
		font-family: var(--f-main);
		font-size: 1.2rem;
		line-height: 1.3;
	}
	.frontiere span {
		display: inline-block;
		transform: rotate(-1.5deg);
	}
	.salles a {
		display: grid;
		gap: 0.15rem;
		padding: 0.85rem 0.9rem 0.95rem 1.1rem;
		text-decoration: none;
		border-radius: 0 8px 8px 0;
	}
	.salles a:hover {
		background: rgba(241, 238, 232, 0.06);
	}
	.salles a:hover .s-nom {
		text-decoration: underline;
		text-decoration-thickness: 1px;
		text-underline-offset: 0.2em;
	}
	.s-tete {
		display: flex;
		flex-wrap: wrap;
		gap: 0 0.7rem;
		font-size: 0.88rem;
		color: var(--discret);
	}
	.s-ans {
		font-variant-numeric: tabular-nums;
		font-weight: 700;
		color: var(--banquise);
	}
	.futur .s-ans {
		color: var(--ambre);
	}
	.s-nom {
		font-family: var(--f-aube);
		font-weight: 300;
		font-size: clamp(1.25rem, 4.4vw, 1.6rem);
		line-height: 1.2;
		letter-spacing: -0.02em;
	}
	.s-texte {
		margin-top: 0.2rem;
		max-width: 38rem;
		font-size: 1rem;
		line-height: 1.5;
	}
	.s-nature {
		font-size: 0.82rem;
		color: var(--discret);
	}

	/* --- La fin, cachée ------------------------------------------------------------------- */

	.fin {
		margin-top: clamp(4rem, 12vw, 7rem);
		border: 1.5px dashed rgba(242, 178, 92, 0.6);
		border-radius: 12px;
	}
	.fin[open] {
		border-style: solid;
		background: rgba(242, 178, 92, 0.04);
	}
	summary {
		display: grid;
		grid-template-columns: auto minmax(0, 1fr);
		column-gap: 0.9rem;
		align-items: start;
		padding: 1.15rem 1.2rem;
		cursor: pointer;
		list-style: none;
		border-radius: 12px;
	}
	summary::-webkit-details-marker {
		display: none;
	}
	summary::before {
		content: '';
		grid-row: span 2;
		width: 0.7rem;
		height: 0.7rem;
		margin-top: 0.55rem;
		border-right: 2px solid var(--ambre);
		border-bottom: 2px solid var(--ambre);
		transform: rotate(-45deg);
		transition: transform 0.4s var(--ressort);
	}
	.fin[open] summary::before {
		transform: rotate(45deg);
	}
	.fin-titre {
		font-family: var(--f-aube);
		font-weight: 300;
		font-size: clamp(1.25rem, 4.5vw, 1.7rem);
		line-height: 1.25;
		color: var(--ambre);
	}
	summary:hover .fin-titre {
		text-decoration: underline;
		text-decoration-thickness: 1px;
		text-underline-offset: 0.22em;
	}
	.fin-aide {
		margin-top: 0.2rem;
		font-size: 0.95rem;
		color: var(--discret);
	}
	.fin-corps {
		padding: 0 1.2rem 1.6rem;
	}
	.fin-corps > :global(* + *) {
		margin-top: 1.1rem;
	}
	.fin-corps p {
		max-width: 40rem;
		font-size: 1.1rem;
	}
	.fin-corps h2 {
		margin-top: 0.5rem;
	}

	.miroir {
		display: grid;
		grid-template-columns: minmax(0, 1fr) auto minmax(0, 1fr);
		align-items: center;
		gap: 0.75rem;
		max-width: 36rem;
		padding: 1rem 0;
		text-align: center;
	}
	.miroir figure {
		display: grid;
		justify-items: center;
		margin: 0;
	}
	.miroir-frugal {
		display: grid;
		place-items: center;
		aspect-ratio: 1;
		width: 100%;
		max-width: 12rem;
	}
	.miroir-obscure {
		aspect-ratio: 1;
		width: 100%;
		max-width: 14rem;
	}
	.miroir-fleche {
		font-family: var(--f-aube);
		font-weight: 200;
		font-size: 2rem;
		color: var(--discret);
	}
	.fin-corps .boucle {
		font-family: var(--f-aube);
		font-weight: 300;
		font-size: clamp(1.2rem, 4vw, 1.5rem);
		line-height: 1.4;
		color: var(--ambre);
	}

	/* --- L'aube, et la porte du musée ----------------------------------------------------- */

	.aube {
		padding: clamp(5rem, 14vw, 8rem) 0 clamp(3rem, 8vw, 5rem);
		text-align: center;
	}
	.horizon {
		position: relative;
		display: flex;
		align-items: flex-end;
		justify-content: center;
		gap: 0.5rem;
		padding-bottom: 2px;
	}
	/* Une ligne de lumière, comme dans la dernière salle. */
	.horizon::after {
		content: '';
		position: absolute;
		left: 50%;
		bottom: 0;
		width: min(36rem, 100%);
		height: 2px;
		transform: translateX(-50%);
		background: linear-gradient(90deg, transparent, var(--ambre) 30%, var(--ambre) 70%, transparent);
		box-shadow: 0 0 24px 2px rgba(242, 178, 92, 0.45);
	}
	.aube-frugal {
		margin-bottom: 0.3rem;
	}
	.aube-titre {
		margin-top: 2rem;
		font-family: var(--f-aube);
		font-weight: 200;
		font-size: clamp(2rem, 8vw, 4.2rem);
		line-height: 1.05;
		letter-spacing: -0.04em;
	}
	.aube-texte {
		margin: 1rem auto 0;
		max-width: 30rem;
		font-size: 1.1rem;
		color: var(--discret);
	}
	.aube-liens {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		justify-content: center;
		gap: 0.75rem 1.75rem;
		margin-top: 2rem;
	}
	.entrer {
		display: inline-flex;
		align-items: center;
		gap: 0.6rem;
		min-height: 3.25rem;
		padding: 0 1.5rem 0 1.2rem;
		background: var(--ambre);
		color: var(--encre);
		border-radius: 999px;
		font-weight: 700;
		font-size: 1.1rem;
		text-decoration: none;
	}
	.entrer:hover {
		background: var(--banquise);
		color: var(--encre);
	}
	.entrer:hover svg {
		transform: translateX(-5px);
	}
	.renvoi {
		display: inline-flex;
		align-items: center;
		min-height: 2.75rem;
	}

	/* --- Grands écrans : l'année à gauche, qui reste là pendant qu'on lit ----------------- */

	@media (min-width: 52rem) {
		.page {
			--x-axe: 19rem;
			padding-inline: clamp(1.5rem, 4vw, 3rem);
		}
		.chapitre {
			grid-template-columns: 17rem 4rem minmax(0, 1fr);
			column-gap: 0;
		}
		.repere {
			grid-column: 1;
			position: sticky;
			top: 1.5rem;
			align-self: start;
			padding-right: 1.5rem;
			text-align: right;
		}
		.point {
			grid-column: 2;
		}
		.corps {
			grid-column: 3;
			grid-row: 1;
		}
		.corps h2 {
			margin-top: 0.15rem;
		}
		.annee {
			font-size: clamp(4.5rem, 7vw, 6rem);
		}
		.couloir,
		.fin {
			margin-left: 21rem;
			max-width: 44rem;
		}
		.salles a {
			grid-template-columns: 9rem minmax(0, 1fr);
			column-gap: 1.5rem;
		}
		.s-tete {
			grid-row: span 3;
			flex-direction: column;
			padding-top: 0.3rem;
		}
	}

	/* --- Mouvement : seulement si le visiteur l'accepte ----------------------------------- */

	@media (prefers-reduced-motion: no-preference) {
		@supports (animation-timeline: view()) {
			/* Le fil se remplit à mesure que le milieu de l'écran descend. */
			:global(html:not(.calme)) .lumiere {
				animation: remplit linear both;
				animation-timeline: view(block 50%);
			}
			:global(html:not(.calme)) .point {
				animation: allume linear both;
				animation-timeline: view(block 50%);
			}
			:global(html:not(.calme)) .corps > :global(*),
			:global(html:not(.calme)) .repere,
			:global(html:not(.calme)) .salles > li {
				animation: monte linear both;
				animation-timeline: view();
				animation-range: entry 0% entry 70%;
			}
		}
	}

	@keyframes remplit {
		from {
			transform: scaleY(0);
		}
		to {
			transform: scaleY(1);
		}
	}
	@keyframes allume {
		from {
			background: var(--nuit);
			box-shadow: 0 0 0 5px var(--nuit);
		}
	}
	@keyframes monte {
		from {
			opacity: 0;
			transform: translateY(1.75rem);
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.retour,
		.retour svg,
		.entrer svg,
		summary::before {
			transition: none;
		}
	}
	:global(html.calme) .retour,
	:global(html.calme) .retour svg,
	:global(html.calme) .entrer svg,
	:global(html.calme) summary::before {
		transition: none;
	}
</style>
