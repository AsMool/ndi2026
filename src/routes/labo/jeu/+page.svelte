<script lang="ts">
	// Banc d'essai du moteur de jeu : une longue page dont les éléments servent de plateformes.
	import { onMount } from 'svelte';
	import { creerMoteur, type Moteur, type Poisson } from '../../../lib/jeu/moteur';
	import Manette from '../../../lib/jeu/Manette.svelte';

	const LARGEUR = 44;
	const HAUTEUR = 52;

	let moteur = $state.raw<Moteur | null>(null);
	let actif = $state(false);
	let poissons = $state<Poisson[]>([]);
	let texte = $state('à l’arrêt');
	let dernier = $state('—');
	let manette = $state(false);
	let joueur = $state<HTMLElement>();

	const compte = { saut: 0, atterrissage: 0, rebond: 0, poisson: 0, reapparition: 0, quitter: 0 };

	function copierPoissons(m: Moteur) {
		poissons = m.poissons.map((p) => ({ ...p }));
	}

	function nom(el: Element | null): string {
		if (!el) return 'bas du document';
		return el.id ? `#${el.id}` : el.tagName.toLowerCase();
	}

	function basculer() {
		const m = moteur;
		if (!m) return;
		if (m.actif) m.arreter();
		else m.demarrer();
		actif = m.actif;
		if (!actif) texte = 'à l’arrêt';
	}

	onMount(() => {
		const m = creerMoteur({
			largeur: LARGEUR,
			hauteur: HAUTEUR,
			surImage(e) {
				// Le moteur peut avoir été lancé sans passer par le bouton.
				if (!actif) actif = true;
				if (joueur) {
					joueur.style.transform = `translate3d(${e.x - LARGEUR / 2}px, ${e.y - HAUTEUR}px, 0)`;
					joueur.dataset.action = e.action;
					joueur.dataset.sens = String(e.sens);
				}
				texte =
					`x ${e.x.toFixed(0)}  y ${e.y.toFixed(0)}\n` +
					`vx ${e.vx.toFixed(0)}  vy ${e.vy.toFixed(0)}\n` +
					`action ${e.action}  sens ${e.sens > 0 ? '→' : '←'}\n` +
					`sol ${e.auSol ? nom(e.sol) : 'en l’air'}`;
			},
			surSaut() {
				compte.saut++;
				dernier = 'saut';
			},
			surAtterrissage(el, vitesse) {
				compte.atterrissage++;
				dernier = `atterrissage sur ${nom(el)} à ${vitesse.toFixed(0)} px/s`;
			},
			surRebond(el) {
				compte.rebond++;
				dernier = `rebond sur ${nom(el)}`;
			},
			surPoisson(p) {
				compte.poisson++;
				dernier = `poisson ${p.id}`;
				copierPoissons(m);
			},
			surReapparition() {
				compte.reapparition++;
				dernier = 'réapparition';
			},
			surQuitter() {
				compte.quitter++;
				m.arreter();
				actif = false;
				texte = 'à l’arrêt';
				dernier = 'quitté (Échap)';
			}
		});
		m.semerPoissons();
		copierPoissons(m);
		moteur = m;

		const recaler = () => setTimeout(() => copierPoissons(m), 400);
		window.addEventListener('resize', recaler);

		// Prises pour les essais automatisés.
		const w = window as unknown as Record<string, unknown>;
		w.__jeu = m;
		w.__compte = compte;

		return () => {
			window.removeEventListener('resize', recaler);
			delete w.__jeu;
			delete w.__compte;
			m.detruire();
		};
	});
</script>

<svelte:head>
	<title>Labo · moteur de jeu</title>
</svelte:head>

<div class="labo">
	<aside class="tableau" aria-label="État du moteur">
		<button type="button" id="bascule" onclick={basculer} disabled={!moteur}>
			{actif ? 'Arrêter' : 'Démarrer'}
		</button>
		<label><input type="checkbox" bind:checked={manette} /> Manette</label>
		<pre id="etat">{texte}</pre>
		<p id="evenement">{dernier}</p>
		<p>Poissons : {poissons.filter((p) => p.pris).length} / {poissons.length}</p>
	</aside>

	<section class="ecran">
		<h1 id="titre" data-sol>Labo du jeu</h1>
		<p class="chapeau">
			Flèches, ZQSD ou WASD pour bouger. Espace pour sauter, une seconde fois pour battre des
			ailes. Bas pour passer à travers, Maj pour glisser sur le ventre. Échap pour quitter.
		</p>

		<div class="escalier">
			<article id="carte-a" class="carte" data-sol>
				<h3>Marche basse</h3>
				<p>On part d’ici.</p>
			</article>
			<article id="carte-b" class="carte" data-sol>
				<h3>Marche du milieu</h3>
				<p>Un saut plus haut.</p>
			</article>
			<article id="carte-c" class="carte" data-sol>
				<h3>Marche haute</h3>
				<p>Et encore un.</p>
			</article>
		</div>

		<div class="rangee">
			<button type="button" id="tremplin" class="tremplin" data-sol="rebond">Trampoline</button>
			<div id="sol-temoin" class="barre" data-sol>sol témoin</div>
			<button type="button" id="tremplin-2" class="tremplin" data-sol="rebond">Trampoline</button>
		</div>
	</section>

	<section class="ecran">
		<h2 id="titre-glace" data-sol>La patinoire</h2>
		<hr id="glace" data-sol="glace" />

		<ul id="liste" class="etages">
			<li id="etage-1" data-sol>Premier étage</li>
			<li id="etage-2" data-sol>Deuxième étage</li>
			<li id="etage-3" data-sol>Troisième étage</li>
			<li id="etage-4" data-sol>Quatrième étage</li>
			<li id="etage-5" data-sol>Cinquième étage</li>
		</ul>

		<div class="rangee">
			<div id="invisible" class="barre fantome" data-sol>invisible (ignoré)</div>
			<span id="etroit" data-sol>ici</span>
			<label class="champ">
				Saisie libre
				<input id="saisie" type="text" placeholder="les touches ne bougent pas Pingu ici" />
			</label>
		</div>
	</section>

	<section class="ecran">
		<h2 id="titre-cartes" data-sol>Les cartels</h2>
		<div class="grille">
			{#each ['un', 'deux', 'trois', 'quatre', 'cinq', 'six'] as n (n)}
				<article id={`cartel-${n}`} class="carte" data-sol>
					<h3 data-sol>Cartel {n}</h3>
					<p>Un titre dans une carte : deux plateformes emboîtées.</p>
					<button type="button" class="tremplin petit" data-sol="rebond">Rebond</button>
				</article>
			{/each}
		</div>
		<p id="pied" class="pied" data-sol>Fin de la page. Le bas du document est un sol plein.</p>
	</section>

	<div class="scene" aria-hidden="true">
		{#each poissons as p (p.id)}
			<span class="poisson" class:pris={p.pris} style:left="{p.x}px" style:top="{p.y}px"></span>
		{/each}
		<div
			class="joueur"
			class:cache={!actif}
			bind:this={joueur}
			style:width="{LARGEUR}px"
			style:height="{HAUTEUR}px"
		>
			<i></i>
		</div>
	</div>
</div>

{#if moteur}
	<Manette {moteur} forcer={manette} />
{/if}

<style>
	.labo {
		position: relative;
		font-family: var(--f-guide);
		color: var(--banquise);
		background: var(--nuit);
		overflow: clip;
	}

	.ecran {
		min-height: 100vh;
		max-width: 1080px;
		margin: 0 auto;
		padding: 96px 32px 48px;
	}

	h1,
	h2 {
		width: fit-content;
		margin: 0 0 16px;
		font-weight: 700;
		line-height: 1.1;
	}

	h1 {
		font-size: 56px;
	}

	h2 {
		font-size: 40px;
	}

	.chapeau {
		max-width: 60ch;
		margin: 0 0 40px;
		color: var(--banquise-2);
		line-height: 1.5;
	}

	.escalier {
		display: flex;
		gap: 56px;
		align-items: flex-end;
		margin-bottom: 150px;
	}

	.escalier .carte:nth-child(2) {
		margin-bottom: 110px;
	}

	.escalier .carte:nth-child(3) {
		margin-bottom: 220px;
	}

	.carte {
		width: 250px;
		padding: 16px 18px;
		border: 1px solid rgb(241 238 232 / 0.25);
		border-radius: 10px;
		background: var(--nuit-2);
	}

	.carte h3 {
		width: fit-content;
		margin: 0 0 6px;
		font-size: 18px;
	}

	.carte p {
		margin: 0;
		color: var(--banquise-2);
		font-size: 15px;
		line-height: 1.4;
	}

	.rangee {
		display: flex;
		gap: 40px;
		align-items: center;
		margin-top: 120px;
	}

	.tremplin {
		padding: 12px 28px;
		border: 2px solid var(--ambre);
		border-radius: 999px;
		background: transparent;
		color: var(--ambre);
		font: inherit;
		font-weight: 700;
		cursor: pointer;
	}

	.tremplin.petit {
		margin-top: 12px;
		padding: 6px 16px;
		font-size: 14px;
	}

	.barre {
		flex: 1;
		padding: 10px 16px;
		border-top: 3px solid var(--banquise);
		color: var(--banquise-2);
		font-size: 14px;
	}

	.fantome {
		opacity: 0;
	}

	#etroit {
		font-size: 12px;
	}

	hr {
		height: 6px;
		margin: 150px 0 120px;
		border: 0;
		border-radius: 3px;
		background: linear-gradient(90deg, #bfe4ff, #ffffff 50%, #bfe4ff);
	}

	.etages {
		display: flex;
		flex-direction: column-reverse;
		gap: 62px;
		width: 320px;
		margin: 0 0 0 auto;
		padding: 0;
		list-style: none;
	}

	.etages li {
		padding: 8px 14px;
		border-top: 3px solid var(--pingu-bleu);
		background: rgb(51 82 160 / 0.18);
		font-size: 15px;
	}

	.champ {
		display: grid;
		gap: 6px;
		margin-left: auto;
		font-size: 14px;
	}

	.champ input {
		width: 320px;
		padding: 10px 12px;
		border: 1px solid rgb(241 238 232 / 0.4);
		border-radius: 6px;
		background: var(--nuit-2);
		color: inherit;
		font: inherit;
	}

	.grille {
		display: grid;
		grid-template-columns: repeat(3, 250px);
		gap: 150px 90px;
		margin-top: 110px;
	}

	.pied {
		width: fit-content;
		margin: 140px 0 0;
		color: var(--banquise-2);
	}

	.tableau {
		position: fixed;
		z-index: 70;
		top: 12px;
		right: 12px;
		width: 232px;
		padding: 12px;
		border: 1px solid rgb(241 238 232 / 0.3);
		border-radius: 8px;
		background: rgb(11 16 32 / 0.88);
		font-size: 13px;
	}

	.tableau button {
		width: 100%;
		padding: 8px;
		border: 1px solid var(--banquise);
		border-radius: 6px;
		background: var(--banquise);
		color: var(--encre);
		font: inherit;
		font-weight: 700;
		cursor: pointer;
	}

	.tableau label {
		display: flex;
		gap: 6px;
		align-items: center;
		margin-top: 8px;
	}

	.tableau pre {
		margin: 8px 0;
		font-family: var(--f-terminal);
		font-size: 17px;
		line-height: 1.15;
		white-space: pre-wrap;
	}

	.tableau p {
		margin: 4px 0 0;
		color: var(--banquise-2);
	}

	.scene {
		position: absolute;
		top: 0;
		left: 0;
		width: 0;
		height: 0;
		pointer-events: none;
	}

	.joueur {
		position: absolute;
		top: 0;
		left: 0;
		border-radius: 14px 14px 8px 8px;
		background: linear-gradient(160deg, var(--pingu-bleu), var(--pingu-rouge));
		will-change: transform;
	}

	.joueur.cache {
		display: none;
	}

	/* Un œil, pour voir de quel côté il regarde. */
	.joueur i {
		position: absolute;
		top: 12px;
		right: 8px;
		width: 8px;
		height: 8px;
		border-radius: 50%;
		background: var(--banquise);
	}

	.joueur:global([data-sens='-1']) i {
		right: auto;
		left: 8px;
	}

	.joueur:global([data-action='glisse']) {
		border-radius: 8px 22px 22px 8px;
		outline: 2px solid var(--ambre);
	}

	.joueur:global([data-action='atterrit']) {
		outline: 2px solid var(--banquise);
	}

	.poisson {
		position: absolute;
		width: 14px;
		height: 14px;
		margin: -7px 0 0 -7px;
		border-radius: 50%;
		background: var(--ambre);
		box-shadow: 0 0 0 3px rgb(242 178 92 / 0.25);
		transition: opacity 0.2s, transform 0.2s;
	}

	.poisson.pris {
		opacity: 0;
		transform: scale(2);
	}
</style>
