<script lang="ts">
	import { EQUIPE, MESURES } from '../../lib/donnees/equipe';
	import { ERES } from '../../lib/donnees/eres';
	import Frugal from '../../lib/frugal/Frugal.svelte';
	import Pingu from '../../lib/pingu/Pingu.svelte';
	import type { ExpressionFrugal } from '../../lib/types';

	const SOMMAIRE = [
		{ id: 'projet', titre: 'Le projet' },
		{ id: 'equipe', titre: 'L’équipe' },
		{ id: 'sujet', titre: 'Le sujet' },
		{ id: 'methode', titre: 'Réel et fiction' },
		{ id: 'accessibilite', titre: 'Accessibilité' },
		{ id: 'sobriete', titre: 'Sobriété' },
		{ id: 'frugal', titre: 'Frugal' },
		{ id: 'defis', titre: 'Les défis' },
		{ id: 'credits', titre: 'Crédits et licences' },
		{ id: 'ia', titre: 'Usage de l’IA' }
	];

	const POLICES = [
		{
			nom: 'Atkinson Hyperlegible Next',
			ou: 'les repères du musée, la salle 7 et cette page',
			droits: '© 2020-2024 The Atkinson Hyperlegible Next Project Authors'
		},
		{ nom: 'Kalam', ou: 'l’écriture de Pingu', droits: '© 2014 Indian Type Foundry' },
		{ nom: 'VT323', ou: 'le terminal de la base', droits: '© 2011 The VT323 Project Authors' },
		{ nom: 'Unbounded', ou: 'la salle 8 et les titres', droits: '© 2022 The Unbounded Project Authors' },
		{ nom: 'Lobster', ou: 'la salle 2', droits: '© 2010 The Lobster Project Authors' },
		{ nom: 'PT Sans', ou: 'la salle 2', droits: '© 2009 ParaType Ltd.' },
		{ nom: 'Lato', ou: 'la salle 3', droits: '© 2010-2011 tyPoland Lukasz Dziedzic' },
		{ nom: 'Poppins', ou: 'la salle 4', droits: '© 2020 The Poppins Project Authors' },
		{ nom: 'Instrument Serif', ou: 'la salle 5', droits: '© 2022 The Instrument Serif Project Authors' },
		{ nom: 'Instrument Sans', ou: 'la salle 5', droits: '© 2022 The Instrument Sans Project Authors' },
		{ nom: 'Literata', ou: 'la salle 6', droits: '© 2017 The Literata Project Authors' }
	];

	// La mesure de Frugal se refait sur l'appareil du visiteur : le moteur et les fiches
	// ne sont téléchargés que s'il la demande.
	interface Releve {
		octets: number;
		ms: number;
		questions: number;
		fiches: number;
	}
	let releve = $state<Releve | null>(null);
	let etat = $state<'repos' | 'mesure' | 'echec'>('repos');

	const expression = $derived<ExpressionFrugal>(
		etat === 'mesure' ? 'reflechit' : etat === 'echec' ? 'doute' : releve ? 'content' : 'neutre'
	);

	async function mesurerFrugal() {
		if (etat === 'mesure') return;
		etat = 'mesure';
		try {
			const [m, o] = await Promise.all([
				import('../../lib/frugal/moteur'),
				import('../../lib/donnees/oeuvres')
			]);
			const r = await m.mesurer(m.creerMoteur(o.OEUVRES));
			releve = { octets: r.octets, ms: r.msMoyen, questions: r.questions, fiches: o.OEUVRES.length };
			etat = 'repos';
		} catch {
			etat = 'echec';
		}
	}

	const nombre = (v: number, decimales: number) =>
		v.toLocaleString('fr-FR', { maximumFractionDigits: decimales });
</script>

<svelte:head>
	<title>À propos · Mémoire vive</title>
	<meta
		name="description"
		content="L’équipe, le sujet, ce qui est réel et ce qui est inventé, l’accessibilité, la sobriété, les défis, les crédits et l’usage de l’IA du musée Mémoire vive."
	/>
</svelte:head>

{#snippet retour()}
	<a class="retour" href="/">
		<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
			<path d="M19 12H5M11 6l-6 6 6 6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" />
		</svg>
		Retour au musée
	</a>
{/snippet}

{#snippet salles(reel: boolean)}
	<ul class="salles" class:futur={!reel}>
		{#each ERES.filter((e) => e.reel === reel) as e (e.id)}
			<li>
				<a href="/#salle-{e.salle}">
					<span class="s-num">Salle {e.salle}</span>
					<span class="s-ans">{e.de} → {e.a}</span>
					<span class="s-nom">{e.nom}</span>
				</a>
			</li>
		{/each}
	</ul>
{/snippet}

<a class="lien-evitement" href="#contenu">Aller au contenu</a>

<div class="page">
	<div class="colonne">
		<header class="tete">
			{@render retour()}
			<h1>À propos</h1>
			<div class="trait" aria-hidden="true"></div>
			<p class="chapo">
				Mémoire vive, le musée des réussites de l’Humanité, <span class="soude">2006 → 2046</span>. Un site
				de l’{EQUIPE.nom} pour la Nuit de l’Info 2026.
			</p>

			<div class="billet">
				<div class="billet-pingu" aria-hidden="true">
					<Pingu humeur="fier" taille={92} calme />
				</div>
				<p>
					J’ai monté ce musée en une nuit, avec une graine dans ma balise et de gros trous de mémoire.
					Ici, on vous dit ce qui est vrai, ce qui est inventé, et qui a tenu le tournevis.
				</p>
				<p class="billet-signe">Pingu</p>
			</div>

			<nav aria-labelledby="titre-sommaire">
				<h2 id="titre-sommaire" class="hors-ecran">Sommaire</h2>
				<ol class="sommaire">
					{#each SOMMAIRE as s (s.id)}
						<li><a href="#{s.id}">{s.titre}</a></li>
					{/each}
				</ol>
			</nav>
		</header>

		<main id="contenu" class="parties">
			<div class="axe" aria-hidden="true"></div>

			<section id="projet" aria-labelledby="t-projet">
				<h2 id="t-projet">Le projet</h2>
				<p>
					Mémoire vive est un musée des réussites de l’Humanité, de 2006 à 2046, qui tient dans une seule
					page : un couloir de huit salles où l’interface change d’époque en même temps que les œuvres.
				</p>
				<p>
					Pingu, un pingouin revenu de 2046, l’a construit en une nuit pendant que ses souvenirs
					s’effaçaient : dans chaque salle un détail s’est abîmé, et c’est à vous de le repérer pour que
					Frugal, la petite IA qui l’accompagne, le répare.
				</p>
				<p>
					Les faits passés sont sourcés, le futur est une fiction annoncée comme telle, et tout se visite
					au clavier, sans réseau et sans fichier lourd.
				</p>
			</section>

			<section id="equipe" aria-labelledby="t-equipe">
				<h2 id="t-equipe">L’équipe</h2>
				<p>{EQUIPE.nom}, Nuit de l’Info 2026. Le site a été construit dans la nuit du 3 au 4 décembre 2026.</p>
				<ul class="membres">
					{#each EQUIPE.membres as m (m.nom)}
						<li>
							<span class="membre-nom">{m.nom}</span>
							{#if m.role}<span class="membre-role">{m.role}</span>{/if}
						</li>
					{/each}
				</ul>
			</section>

			<section id="sujet" aria-labelledby="t-sujet">
				<h2 id="t-sujet">Le sujet</h2>
				<p>
					Le sujet national de la Nuit de l’Info 2026 raconte ceci. En tapant n’importe quoi dans le prompt
					d’une obscure IA, on est projeté vingt ans plus tard, en 2046. Malgré des événements parfois
					terribles, l’Humanité y vit et se développe intelligemment. Le voyage est court. De retour en
					2026, quelques minutes avant la Nuit, il faut construire un musée des réussites de l’Humanité,
					de 2006 à 2046, ouvert au plus grand nombre, alors que les souvenirs du futur s’effacent déjà.
				</p>
				<h3>Ce que demande le sujet, ce que fait le musée</h3>
				<dl class="reponses">
					<div>
						<dt>Taper n’importe quoi dans le prompt</dt>
						<dd>
							La visite commence devant le terminal d’une base antarctique. Vous tapez ce que vous voulez,
							comme Pingu. Ce que vous avez tapé est exposé dans la salle 5, et revient à la toute fin.
						</dd>
					</div>
					<div>
						<dt>Un musée des réussites, de 2006 à 2046</dt>
						<dd>
							Huit salles dans l’ordre du temps. Santé, espace, climat, savoirs, numérique, société :
							chaque fiche raconte une réussite, avec sa date et ses sources.
						</dd>
					</div>
					<div>
						<dt>Des souvenirs qui s’effacent, un temps qui presse</dt>
						<dd>
							Dans chaque salle, un souvenir de Pingu s’est abîmé. Chaque réparation fait grandir Frugal et
							lève un peu le voile de la dernière salle.
						</dd>
					</div>
					<div>
						<dt>Un musée ouvert au plus grand nombre</dt>
						<dd>
							Tout se fait au clavier, une version calme remplace les animations, et le texte des salles se
							lit sans JavaScript. Le détail est dans la partie <a href="#accessibilite">Accessibilité</a>.
						</dd>
					</div>
					<div>
						<dt>Donner envie de construire cet avenir</dt>
						<dd>
							Les trois dernières salles racontent un futur sobre où l’on vit bien avec peu. Chaque
							souvenir du futur prolonge un fait d’aujourd’hui, cité avec sa source.
						</dd>
					</div>
				</dl>
			</section>

			<section id="methode" aria-labelledby="t-methode">
				<h2 id="t-methode">Réel et fiction</h2>
				<p>
					Le musée ne mélange jamais ce qui est arrivé et ce que Pingu raconte. Le cartel d’entrée de
					chaque salle le dit, et chaque fiche aussi.
				</p>

				<h3>Salles 1 à 5, de 2006 à 2026 : des faits réels</h3>
				<p>
					Chaque fait a été vérifié sur les sources citées sous sa fiche (bouton « Sources »), toutes
					consultées le 3 décembre 2026. Avec la loupe, chaque date, chaque nombre et chaque nom peut
					être contrôlé : Frugal cite l’archive qui le confirme.
				</p>
				{@render salles(true)}

				<h3>Salles 6 à 8, de 2027 à 2046 : une fiction assumée</h3>
				<p>
					Ce sont les souvenirs de Pingu. Chaque fiche porte la mention « Souvenir du futur » et un
					encadré « Ce qu’on sait vraiment, en 2026 », qui donne le fait réel que le souvenir prolonge,
					avec ses sources.
				</p>
				{@render salles(false)}

				<h3>Les huit souvenirs abîmés</h3>
				<p>
					Ce sont des incohérences internes : un détail qui contredit sa propre fiche, sa salle ou une
					autre fiche. Il suffit de lire et de compter pour les trouver. Aucune ne demande de connaître
					le futur, et aucune ne se confond avec la fiction des salles 6 à 8.
				</p>
			</section>

			<section id="accessibilite" aria-labelledby="t-accessibilite">
				<h2 id="t-accessibilite">Accessibilité</h2>
				<p>Le sujet demande un musée ouvert à toutes et tous. Voici ce qui est fait, pas ce qui est prévu.</p>
				<ul class="faits">
					<li>
						<strong>Tout au clavier.</strong> Un lien « Aller au contenu » ouvre la page. Le rail du temps,
						le menu, les fiches, Frugal et la fin se parcourent avec <kbd>Tab</kbd> et <kbd>Entrée</kbd>. Le
						focus est toujours visible : un contour ambre de 3 pixels.
					</li>
					<li>
						<strong>La loupe au clavier.</strong> <kbd>L</kbd> la sort, <kbd>Échap</kbd> la range. Chaque
						détail vérifiable devient un bouton : <kbd>Tab</kbd> pour y aller, <kbd>Entrée</kbd> ou
						<kbd>Espace</kbd> pour le faire vérifier par Frugal.
					</li>
					<li>
						<strong>Le jeu au clavier et au doigt.</strong> <kbd>J</kbd> pour prendre Pingu, les flèches
						pour marcher, <kbd>Espace</kbd> pour sauter, <kbd>↓</kbd> pour descendre, <kbd>Échap</kbd> pour
						le lâcher. Sur un écran tactile, une manette s’affiche en bas.
					</li>
					<li>
						<strong>Si vous ne trouvez pas.</strong> Frugal donne trois indices par salle, du plus vague au
						plus précis. Après le troisième, elle désigne l’endroit à l’écran. Dans la dernière salle, la
						liste des salles encore abîmées y ramène en un clic, et le bouton « Laisser Frugal réparer le
						reste » ouvre la fin sans chercher.
					</li>
					<li>
						<strong>Une version calme, complète.</strong> Elle s’active toute seule si votre système
						demande moins d’animations, ou depuis le menu. Plus aucune animation en boucle, des
						transitions courtes, et la même histoire en entier.
					</li>
					<li>
						<strong>Sans JavaScript.</strong> Les huit salles et leurs fiches sont écrites dans la page dès
						le chargement : le musée se lit sans script, sources dépliées sous chaque fiche. L’ouverture,
						la loupe, le jeu et Frugal en ont besoin.
					</li>
					<li>
						<strong>Lecteurs d’écran.</strong> La page est déclarée en français, les titres suivent l’ordre
						des salles, et ce qui apparaît est annoncé : les paroles de Frugal, le compte des souvenirs
						réparés.
					</li>
					<li>
						<strong>Contrastes.</strong> Les couleurs de chaque époque ont été corrigées pour viser le
						niveau AA. Les aplats de 2014, par exemple, sont plus profonds que ceux de l’époque pour que
						le texte blanc reste lisible.
					</li>
					<li>
						<strong>Son.</strong> Coupé par défaut. Il ne démarre que si vous l’activez.
					</li>
				</ul>
			</section>

			<section id="sobriete" aria-labelledby="t-sobriete">
				<h2 id="t-sobriete">Sobriété</h2>
				<p>
					Le défi « Prends tes ailes » demande que la visite tienne dans 300 Mo de mémoire au plus. Les
					techniques employées :
				</p>
				<ul class="faits">
					<li>
						<strong>Dans le navigateur, une seule dépendance d’exécution : Three.js, pour le monde en 3D.</strong> Elle n’est
						téléchargée qu’au moment d’y entrer. Les objets y sont construits en code (aucun modèle à
						télécharger), chaque époque n’est dessinée que lorsqu’on s’en approche, et la vitesse du voyage
						est plafonnée. Ni bibliothèque d’animation, ni bibliothèque de son.
					</li>
					<li>
						<strong>Aucune image, aucun son, aucune vidéo à télécharger dans les salles.</strong> Les
						illustrations sont des SVG écrits dans le code, les fonds sont des shaders, les sons sont
						synthétisés dans le navigateur. Les seuls fichiers image du site sont ses icônes
						d’installation. Le film du défi TELEVORA, au bout du couloir, ne se charge que si vous lancez
						la lecture.
					</li>
					<li>
						<strong>Chargement à la demande.</strong> L’ouverture n’est téléchargée que si elle doit
						jouer. Le panneau de Frugal, son moteur et ses fiches arrivent à part, une fois la page posée.
					</li>
					<li>
						<strong>Polices auto-hébergées.</strong> Aucun serveur de polices extérieur, et seuls les
						caractères latins sont servis.
					</li>
					<li>
						<strong>Shaders bridés.</strong> Leur résolution est plafonnée (densité de pixels limitée à
						1,5) et ils s’arrêtent dès qu’ils sortent de l’écran ou que l’onglet est caché.
					</li>
					<li>
						<strong>Une seule horloge d’animation.</strong> Tout ce qui bouge s’abonne à la même boucle.
						Elle s’arrête quand plus rien ne l’écoute.
					</li>
					<li>
						<strong>Hors ligne après la première visite.</strong> Un service worker garde le musée en
						cache : les fichiers qui n’ont pas changé ne sont jamais retéléchargés.
					</li>
				</ul>

				<table class="mesures">
					<caption>Mesures</caption>
					<thead>
						<tr>
							<th scope="col">Ce qui est mesuré</th>
							<th scope="col">Valeur et méthode</th>
						</tr>
					</thead>
					<tbody>
						{#each MESURES as m (m.quoi)}
							<tr>
								<th scope="row">{m.quoi}</th>
								<td>
									<span class="valeur" class:attente={m.valeur === null}>{m.valeur ?? 'à mesurer'}</span>
									<span class="comment">{m.comment}</span>
								</td>
							</tr>
						{/each}
					</tbody>
				</table>
			</section>

			<section id="frugal" aria-labelledby="t-frugal">
				<h2 id="t-frugal">Frugal</h2>
				<div class="presente">
					<p>
						Frugal est la guide du musée. Dans l’histoire, c’est une graine : une IA de quelques
						kilo-octets qui marche sans réseau. Dans le code aussi.
					</p>
					<div aria-hidden="true">
						<Frugal stade={0} {expression} taille={88} calme />
					</div>
				</div>
				<ul class="faits">
					<li>
						<strong>Elle répond depuis ses archives.</strong> Un index plein texte des fiches du musée,
						écrit à la main (pondération BM25), sans bibliothèque et sans modèle à télécharger.
					</li>
					<li>
						<strong>Elle cite ses sources</strong> et renvoie vers les fiches dont elle parle.
					</li>
					<li>
						<strong>Elle dit quand elle ne sait pas</strong>, au lieu d’inventer.
					</li>
					<li>
						<strong>Elle mène l’enquête avec vous.</strong> Trois indices par salle, et c’est elle qui
						vérifie puis répare.
					</li>
					<li>
						<strong>Elle grandit.</strong> Un stade toutes les deux réparations, de la graine nue à une
						forme faite de lignes.
					</li>
					<li>
						<strong>Le réseau est facultatif.</strong> Si un moteur distant est branché, elle l’essaie
						pendant 2,5 secondes au plus, puis répond depuis ses archives, sans message d’erreur.
						Aujourd’hui aucun moteur distant n’est branché : tout ce qu’elle dit est calculé dans votre
						navigateur.
					</li>
				</ul>
				<p>
					Son index pèse environ 16 Ko et elle répond en moins d’une milliseconde, sans réseau. Dans le
					musée, son panneau affiche son poids et le temps de chaque réponse. Vous pouvez refaire la
					mesure ici, sur votre appareil.
				</p>
				<div class="mesure-frugal">
					<button class="mesurer" onclick={mesurerFrugal} disabled={etat === 'mesure'}>
						{releve ? 'Refaire la mesure' : 'Mesurer sur cet appareil'}
					</button>
					<p class="releve" aria-live="polite">
						{#if etat === 'mesure'}
							Mesure en cours.
						{:else if etat === 'echec'}
							La mesure n’a pas pu se faire. Dans le musée, le panneau de Frugal affiche les mêmes
							chiffres.
						{:else if releve}
							Index de <strong>{nombre(releve.octets / 1024, 1)}&nbsp;Ko</strong>
							({nombre(releve.octets, 0)}&nbsp;octets) pour {releve.fiches} fiches. Réponse en
							<strong
								>{releve.ms < 0.001 ? 'moins de 0,001' : nombre(releve.ms, 3)}&nbsp;ms</strong
							>
							en moyenne, sur {releve.questions} questions posées sans réseau.
						{/if}
					</p>
				</div>
			</section>

			<section id="defis" aria-labelledby="t-defis">
				<h2 id="t-defis">Les défis</h2>
				<p>Chaque défi se joue dans le musée lui-même. Un clic suffit pour y arriver.</p>
				<ul class="defis">
					<li>
						<h3>Sujet national : le musée</h3>
						<p>Le parcours complet, du terminal de la base à l’aube de 2046.</p>
						<p class="acces">
							<a href="/">Ouvrir le musée</a>
							<a href="/#salle-1">Entrer par la salle 1</a>
						</p>
					</li>
					<li>
						<h3>Le pingouin prend la page</h3>
						<p>
							Pingu, la mascotte de KPS, se pilote dans la page du musée. Les titres, les cartels et les
							boutons deviennent ses plateformes, et il sent les souvenirs abîmés.
						</p>
						<p class="acces">
							<a href="/#entree">Jouer dans le musée (touche J)</a>
							<a href="/pingu">L’atelier de Pingu</a>
						</p>
					</li>
					<li>
						<h3>Frugal AI</h3>
						<p>Frugal répond sans réseau, depuis un index de quelques kilo-octets. Elle est en bas à droite de chaque salle.</p>
						<p class="acces">
							<a href="/#salle-5">Lui écrire depuis la salle 5</a>
							<a href="#frugal">Ce qu’elle fait, ce qu’elle pèse</a>
						</p>
					</li>
					<li>
						<h3>Bug dans la matrice</h3>
						<p>
							Un souvenir abîmé dans chaque salle. Sortez la loupe (touche L) et désignez le détail qui
							cloche. L’inventaire des huit anomalies est dans le dépôt, fichier
							<code>docs/anomalies.md</code> : c’est la solution, à lire après avoir joué.
						</p>
						<p class="acces">
							<a href="/#salle-1">Commencer l’enquête en salle 1</a>
						</p>
					</li>
					<li>
						<h3>Prends tes ailes</h3>
						<p>Toute la visite doit tenir dans 300 Mo de mémoire.</p>
						<p class="acces">
							<a href="#sobriete">Les techniques et les mesures</a>
						</p>
					</li>
					<li>
						<h3>TELEVORA</h3>
						<p>Un film de 30 secondes en 3D, projeté au bout du couloir.</p>
						<p class="acces">
							<a href="/#generique">Aller à la projection</a>
						</p>
					</li>
				</ul>
			</section>

			<section id="credits" aria-labelledby="t-credits">
				<h2 id="t-credits">Crédits et licences</h2>

				<h3>Code</h3>
				<p>
					Le code du site est publié sous licence MIT (fichier <code>LICENSE</code> du dépôt). Il est
					construit avec SvelteKit, Svelte et Vite (licence MIT) et TypeScript (licence Apache 2.0).
				</p>

				<h3>Polices</h3>
				<p>
					Onze familles, toutes sous licence SIL Open Font License 1.1, servies depuis le site grâce aux
					paquets Fontsource. La salle 1 utilise les polices de votre ordinateur, comme en 2006.
				</p>
				<ul class="polices">
					{#each POLICES as p (p.nom)}
						<li>
							<span class="police-nom">{p.nom}</span>
							<span class="police-ou">{p.ou}</span>
							<span class="police-droits">{p.droits}</span>
						</li>
					{/each}
				</ul>

				<h3>Pingu</h3>
				<p>
					Pingu est la mascotte de l’association KPS (Kernel Panic Systems, ESIEA Paris). Il a été
					redessiné en SVG pour ce site, d’après le logo de l’association, puis articulé.
				</p>

				<h3>Tout le reste</h3>
				<p>
					Les dessins des fiches, les décors, les shaders et les sons sont faits maison. Aucun logo,
					aucune icône, aucun fond d’écran de marque : les styles d’époque sont évoqués, pas copiés. Les
					sources des faits sont citées sous chaque fiche.
				</p>

				<h3>Vie privée</h3>
				<p>
					Aucun cookie, aucun traceur, aucun script venu d’ailleurs. Votre progression et vos réglages
					restent dans le stockage local de votre navigateur.
				</p>
			</section>

			<section id="ia" aria-labelledby="t-ia">
				<h2 id="t-ia">Usage de l’IA</h2>
				<p>
					Une partie du code, des textes et des dessins de ce site a été produite avec l’aide
					d’assistants d’IA générative, puis relue, vérifiée et corrigée par l’équipe.
				</p>
				<p>
					Les faits des salles 1 à 5 ont été vérifiés sur les sources citées sous chaque fiche.
				</p>
				<p>
					Frugal n’est pas un grand modèle de langage. C’est un moteur de recherche de quelques
					kilo-octets, écrit pour ce musée, qui tourne dans votre navigateur. L’IA obscure est un
					personnage : ses répliques sont écrites d’avance.
				</p>
			</section>
		</main>

		<footer class="pied">
			{@render retour()}
			<p>Code sous licence MIT. © 2026 {EQUIPE.nom}, Nuit de l’Info.</p>
		</footer>
	</div>
</div>

<style>
	.page {
		min-height: 100vh;
		background: var(--nuit);
		color: var(--banquise);
		padding: clamp(1rem, 4vw, 3rem) clamp(1rem, 5vw, 3rem) 4rem;
		line-height: 1.6;
	}
	.colonne {
		max-width: 43rem;
		margin-inline: auto;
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

	/* --- En-tête -------------------------------------------------------------------------- */

	.retour {
		display: inline-flex;
		align-items: center;
		gap: 0.55rem;
		min-height: 2.75rem;
		font-weight: 600;
		text-decoration: none;
	}
	.retour svg {
		transition: transform 0.45s var(--ressort);
	}
	.retour:hover svg {
		transform: translateX(-5px);
	}
	.retour:hover {
		text-decoration: underline;
		text-decoration-thickness: 2px;
	}

	h1 {
		font-family: var(--f-aube);
		font-weight: 300;
		font-size: clamp(2.5rem, 9vw, 4.25rem);
		line-height: 1.05;
		letter-spacing: -0.03em;
		margin-top: clamp(1.5rem, 5vw, 3rem);
	}
	/* Le dégradé de Pingu est l'axe du temps du site : il signe le titre, puis longe la page. */
	.trait {
		width: 5.5rem;
		height: 3px;
		margin: 1.1rem 0 1.25rem;
		background: linear-gradient(90deg, var(--pingu-bleu), var(--pingu-violet), var(--pingu-rouge));
	}
	.chapo {
		font-size: 1.2rem;
		line-height: 1.45;
		max-width: 34rem;
	}
	.soude {
		white-space: nowrap;
	}

	/* Le billet de Pingu : du papier, parce qu'il écrit à la main. */
	.billet {
		display: grid;
		grid-template-columns: auto minmax(0, 1fr);
		column-gap: 1.1rem;
		align-items: center;
		margin: 2.25rem 0 2.5rem;
		padding: 1rem 1.25rem 0.9rem 1rem;
		background: var(--banquise);
		color: var(--encre);
		font-family: var(--f-main);
		font-size: 1.22rem;
		line-height: 1.4;
		border-radius: 2px;
		transform: rotate(-0.7deg);
	}
	.billet-pingu {
		grid-row: span 2;
	}
	.billet-signe {
		font-weight: 700;
		text-align: right;
	}

	.sommaire {
		padding-left: 1.7rem;
		columns: 2;
		column-gap: 2.5rem;
	}
	.sommaire li {
		break-inside: avoid;
	}
	.sommaire li::marker {
		color: var(--banquise-2);
		font-variant-numeric: tabular-nums;
	}
	.sommaire a {
		display: inline-flex;
		align-items: center;
		min-height: 2.75rem;
		padding-left: 0.2rem;
	}

	/* --- Parties -------------------------------------------------------------------------- */

	.parties {
		position: relative;
		counter-reset: partie;
		margin-top: 2.5rem;
	}
	.axe {
		display: none;
	}
	section {
		counter-increment: partie;
		padding: 2.25rem 0 0.75rem;
		border-top: 1px solid rgba(241, 238, 232, 0.16);
		scroll-margin-top: 0.5rem;
	}
	section > :global(* + *) {
		margin-top: 0.9rem;
	}

	section > h2 {
		position: relative;
		font-family: var(--f-aube);
		font-weight: 400;
		font-size: clamp(1.3rem, 4.4vw, 1.6rem);
		line-height: 1.2;
		letter-spacing: -0.015em;
	}
	section > h2::before {
		content: counter(partie, decimal-leading-zero);
		margin-right: 0.7rem;
		font-family: var(--f-guide);
		font-size: 0.85rem;
		font-weight: 400;
		letter-spacing: 0;
		color: var(--banquise-2);
		font-variant-numeric: tabular-nums;
		vertical-align: 0.25em;
	}
	h3 {
		font-size: 1.08rem;
		font-weight: 700;
		line-height: 1.35;
	}
	section > h3 {
		margin-top: 1.9rem;
	}

	code {
		font-family: ui-monospace, 'Cascadia Mono', 'DejaVu Sans Mono', monospace;
		font-size: 0.88em;
		padding: 0.1em 0.35em;
		background: var(--nuit-2);
		border-radius: 3px;
		overflow-wrap: anywhere;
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

	.membres {
		list-style: none;
		padding: 0;
	}
	.membres li {
		display: flex;
		flex-wrap: wrap;
		gap: 0.2rem 0.9rem;
		padding: 0.55rem 0;
		border-top: 1px solid rgba(241, 238, 232, 0.16);
	}
	.membres li:last-child {
		border-bottom: 1px solid rgba(241, 238, 232, 0.16);
	}
	.membre-nom {
		font-weight: 700;
	}
	.membre-role {
		color: var(--banquise-2);
	}

	.reponses > div {
		padding: 0.9rem 0;
		border-top: 1px solid rgba(241, 238, 232, 0.16);
	}
	.reponses dt {
		font-style: italic;
		color: var(--banquise-2);
	}
	.reponses dd {
		margin: 0.25rem 0 0;
	}

	/* Bleu pour le passé, ambre pour le futur : les deux couleurs que le musée donne au temps. */
	.salles {
		list-style: none;
		padding: 0;
		border-left: 3px solid var(--pingu-bleu);
	}
	.salles.futur {
		border-left-color: var(--ambre);
	}
	.salles a {
		display: grid;
		grid-template-columns: 4.1rem 7.2rem minmax(0, 1fr);
		column-gap: 0.7rem;
		align-items: center;
		min-height: 2.75rem;
		padding: 0.3rem 0 0.3rem 0.9rem;
		text-decoration: none;
	}
	.salles li + li a {
		border-top: 1px solid rgba(241, 238, 232, 0.12);
	}
	.s-num {
		font-weight: 700;
	}
	.s-ans {
		font-variant-numeric: tabular-nums;
		color: var(--banquise-2);
	}
	.salles a:hover .s-nom {
		text-decoration: underline;
		text-decoration-thickness: 2px;
		text-underline-offset: 0.22em;
	}

	.faits {
		list-style: none;
		padding: 0;
	}
	.faits li {
		padding: 0.7rem 0;
		border-top: 1px solid rgba(241, 238, 232, 0.12);
	}

	.mesures {
		width: 100%;
		border-collapse: collapse;
		margin-top: 1.9rem;
	}
	.mesures caption {
		text-align: left;
		font-weight: 700;
		font-size: 1.08rem;
		padding-bottom: 0.5rem;
	}
	.mesures th,
	.mesures td {
		text-align: left;
		vertical-align: top;
		padding: 0.7rem 0.9rem 0.7rem 0;
		border-top: 1px solid rgba(241, 238, 232, 0.16);
	}
	.mesures thead th {
		font-size: 0.9rem;
		font-weight: 400;
		color: var(--banquise-2);
		border-top: 0;
		padding-top: 0;
	}
	.mesures tbody th {
		width: 42%;
		font-weight: 400;
	}
	.mesures td {
		padding-right: 0;
	}
	.valeur {
		display: block;
		font-weight: 700;
		font-variant-numeric: tabular-nums;
	}
	.valeur.attente {
		font-weight: 400;
		font-style: italic;
		color: var(--banquise-2);
	}
	.comment {
		display: block;
		font-size: 0.9rem;
		line-height: 1.45;
		color: var(--banquise-2);
	}

	.presente {
		display: grid;
		grid-template-columns: minmax(0, 1fr) auto;
		column-gap: 1.25rem;
		align-items: center;
	}
	.mesure-frugal {
		display: grid;
		gap: 0.7rem;
		justify-items: start;
	}
	/* L'ambre est la couleur de Frugal : ce bouton lui parle. */
	.mesurer {
		min-height: 2.75rem;
		padding: 0.5rem 1.1rem;
		background: var(--ambre);
		color: var(--encre);
		border: 0;
		border-radius: 8px;
		font-weight: 700;
		transition: transform 0.4s var(--ressort);
	}
	.mesurer:hover {
		transform: translateY(-2px);
	}
	.mesurer:active {
		transform: translateY(1px);
	}
	.mesurer:disabled {
		opacity: 0.6;
		cursor: default;
		transform: none;
	}
	.mesurer:focus-visible {
		outline-color: var(--banquise);
	}
	.releve {
		min-height: 3.2em;
	}

	.defis {
		list-style: none;
		padding: 0;
	}
	.defis li {
		padding: 1rem 0 0.9rem;
		border-top: 1px solid rgba(241, 238, 232, 0.16);
	}
	.defis li > :global(* + *) {
		margin-top: 0.3rem;
	}
	.acces {
		display: flex;
		flex-wrap: wrap;
		gap: 0 1.6rem;
	}
	.acces a {
		display: inline-flex;
		align-items: center;
		min-height: 2.75rem;
		font-weight: 600;
	}

	.polices {
		list-style: none;
		padding: 0;
	}
	.polices li {
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		padding: 0.55rem 0;
		border-top: 1px solid rgba(241, 238, 232, 0.12);
	}
	.police-nom {
		font-weight: 700;
	}
	.police-droits {
		font-size: 0.9rem;
		color: var(--banquise-2);
	}

	.pied {
		margin-top: 2.5rem;
		padding-top: 1.5rem;
		border-top: 1px solid rgba(241, 238, 232, 0.16);
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		justify-content: space-between;
		gap: 0.5rem 2rem;
	}
	.pied p {
		font-size: 0.9rem;
		color: var(--banquise-2);
	}

	@media (max-width: 30rem) {
		.sommaire {
			columns: 1;
		}
		.billet {
			font-size: 1.12rem;
		}
	}

	@media (min-width: 40rem) {
		.reponses > div {
			display: grid;
			grid-template-columns: 15rem minmax(0, 1fr);
			column-gap: 1.75rem;
		}
		.reponses dd {
			margin: 0;
		}
		.polices li {
			grid-template-columns: 14rem minmax(0, 1fr);
			column-gap: 1.25rem;
		}
		.police-nom {
			grid-row: span 2;
		}
	}

	/* Grand écran : l'axe du temps longe la colonne, chaque partie y pose un repère. */
	@media (min-width: 62rem) {
		.axe {
			display: block;
			position: absolute;
			left: -3rem;
			top: 0;
			bottom: 0;
			width: 2px;
			background: linear-gradient(180deg, var(--pingu-bleu), var(--pingu-violet) 55%, var(--pingu-rouge));
		}
		section {
			border-top: 0;
			padding: 1.25rem 0 2.25rem;
		}
		section > h2::before {
			position: absolute;
			right: calc(100% + 4rem);
			top: 0.5em;
			margin: 0;
			vertical-align: baseline;
		}
		section > h2::after {
			content: '';
			position: absolute;
			left: calc(-3rem - 5px);
			top: 0.42em;
			width: 12px;
			height: 12px;
			border-radius: 50%;
			background: var(--nuit);
			border: 2px solid var(--banquise);
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.retour svg,
		.mesurer {
			transition: none;
		}
	}
	:global(html.calme) .retour svg,
	:global(html.calme) .mesurer {
		transition: none;
	}
</style>
