<script lang="ts">
	// 2006 → 2009, en deux dimensions : l'écran de l'époque, un bureau aux fenêtres bleues et brillantes.
	// Le défilement fait vivre la scène : la fenêtre des souvenirs s’ouvre,
	// Pingu traverse le bureau, l'horloge passe de 2006 à 2009, puis la session se ferme
	// en grisant l'écran, et la 3D prend le relais en 2010.
	// Couleurs des fenêtres et boutons de titre : thème XP de la bibliothèque libre XP.css (licence MIT,
	// static/xp/LICENCE-xp-css.txt). Le fond est dessiné ici : une colline et un ciel, pas une photo.
	import type { Oeuvre } from '../types';
	import Pingu from '../pingu/Pingu.svelte';

	interface Props {
		/** Avancée dans l'époque, de 0 à 1 (un peu moins de 0 pendant l'arrivée). */
		p: number;
		de: number;
		a: number;
		nom: string;
		reel: boolean;
		mot: string;
		souvenirs: Oeuvre[];
		ouvrir: (id: string) => void;
		calme: boolean;
		etroit: boolean;
	}
	let { p, de, a, nom, reel, mot, souvenirs, ouvrir, calme, etroit }: Props = $props();

	const borne = (v: number) => Math.max(0, Math.min(1, v));
	const lisse = (x0: number, x1: number, v: number) => {
		const t = borne((v - x0) / (x1 - x0));
		return t * t * (3 - 2 * t);
	};

	/** L'écran apparaît, puis s'efface à la fin pour laisser la 3D. */
	const opacite = $derived(lisse(-0.06, 0.02, p) * (1 - lisse(0.93, 1, p)));
	/** Fermeture de session : l'écran se grise doucement, comme à l'époque. */
	const gris = $derived(lisse(0.84, 0.93, p));
	const fenetre = $derived(calme ? 1 : lisse(0.02, 0.1, p));
	const annee = $derived(Math.min(a, de + Math.floor(borne(p) * (a - de + 1))));
	const xPingu = $derived(8 + borne((p - 0.05) / 0.8) * 70);
	const marche = $derived(!calme && p > 0.05 && p < 0.85);
	let selection = $state<string | null>(null);
	let ferme = $state(false);
</script>

<div
	class="xp"
	class:etroit
	class:calme
	style="opacity: {opacite}; --gris: {gris}"
	inert={opacite < 0.5}
	aria-hidden={opacite < 0.5}
>
	<svg class="fond" viewBox="0 0 1600 1000" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
		<defs>
			<linearGradient id="xp-ciel" x1="0" y1="0" x2="0" y2="1">
				<stop offset="0" stop-color="#1c5fd0" />
				<stop offset="0.45" stop-color="#4f93e8" />
				<stop offset="0.72" stop-color="#a8cdf4" />
			</linearGradient>
			<linearGradient id="xp-colline" x1="0" y1="0" x2="0" y2="1">
				<stop offset="0" stop-color="#8cc63f" />
				<stop offset="0.35" stop-color="#5fa42a" />
				<stop offset="1" stop-color="#2f6d12" />
			</linearGradient>
			<linearGradient id="xp-colline2" x1="0" y1="0" x2="0" y2="1">
				<stop offset="0" stop-color="#6aac2c" />
				<stop offset="1" stop-color="#2a6110" />
			</linearGradient>
			<radialGradient id="xp-nuage" cx="0.5" cy="0.5" r="0.5">
				<stop offset="0" stop-color="#fff" stop-opacity="0.95" />
				<stop offset="0.6" stop-color="#fff" stop-opacity="0.55" />
				<stop offset="1" stop-color="#fff" stop-opacity="0" />
			</radialGradient>
		</defs>
		<rect width="1600" height="1000" fill="url(#xp-ciel)" />
		<g fill="url(#xp-nuage)">
			<ellipse cx="300" cy="190" rx="230" ry="70" />
			<ellipse cx="430" cy="160" rx="160" ry="60" />
			<ellipse cx="1080" cy="120" rx="260" ry="62" />
			<ellipse cx="1260" cy="210" rx="190" ry="52" />
			<ellipse cx="760" cy="300" rx="200" ry="40" />
		</g>
		<path
			d="M0 700 C 180 640 380 600 620 610 C 860 620 1030 690 1240 690 C 1400 690 1520 650 1600 630 L1600 1000 L0 1000 Z"
			fill="url(#xp-colline2)"
		/>
		<path
			d="M0 760 C 260 610 560 540 860 560 C 1130 578 1340 650 1600 700 L1600 1000 L0 1000 Z"
			fill="url(#xp-colline)"
		/>
	</svg>

	<!-- Les icônes du bureau -->
	<ul class="icones" aria-label="Bureau">
		<li>
			<button class="icone" class:choisie={selection === 'dossier'} onclick={() => { selection = 'dossier'; ferme = false; }}>
				<svg viewBox="0 0 48 48" aria-hidden="true">
					<path d="M4 12h15l4 4h21v24H4z" fill="#e8b84a" />
					<path d="M4 18h40v22H4z" fill="#f7d675" />
					<path d="M4 18h40v3H4z" fill="#fff3c4" opacity="0.7" />
				</svg>
				<span>Mes souvenirs</span>
			</button>
		</li>
		{#each souvenirs.slice(0, 2) as o (o.id)}
			<li>
				<button class="icone" class:choisie={selection === o.id} onclick={() => ouvrir(o.id)} data-fiche={o.id}>
					<svg viewBox="0 0 48 48" aria-hidden="true">
						<path d="M10 4h20l10 10v30H10z" fill="#fff" stroke="#8aa2c8" />
						<path d="M30 4v10h10" fill="#dbe6f7" stroke="#8aa2c8" />
						<rect x="15" y="20" width="20" height="3" rx="1.5" fill="#3d7be0" />
						<rect x="15" y="27" width="16" height="3" rx="1.5" fill="#9bb6e0" />
						<rect x="15" y="34" width="18" height="3" rx="1.5" fill="#9bb6e0" />
					</svg>
					<span>{o.annee}.doc</span>
				</button>
			</li>
		{/each}
		<li>
			<span class="icone">
				<svg viewBox="0 0 48 48" aria-hidden="true">
					<path d="M12 14h24l-3 28H15z" fill="#d9e6f2" stroke="#7d93ad" />
					<path d="M10 10h28v5H10z" fill="#b8cbe0" stroke="#7d93ad" />
					<path d="M20 20l-1 17M28 20l1 17M24 20v17" stroke="#7d93ad" />
				</svg>
				<span>Corbeille</span>
			</span>
		</li>
	</ul>

	<!-- La fenêtre des souvenirs -->
	{#if !ferme}
		<section
			class="fenetre"
			style="opacity: {fenetre}; transform: scale({0.92 + fenetre * 0.08})"
			aria-label="Souvenirs de {de} à {a} : {nom}"
		>
			<header class="titre">
				<svg class="mini" viewBox="0 0 16 16" aria-hidden="true">
					<path d="M1 4h6l2 2h6v8H1z" fill="#f7d675" stroke="#b0841c" stroke-width="0.8" />
				</svg>
				<span class="nom">Mes souvenirs, {de} → {a}</span>
				<span class="boutons" aria-hidden="true">
					<i class="b-min"></i><i class="b-max"></i>
				</span>
				<button class="b-fermer" aria-label="Réduire la fenêtre" onclick={() => (ferme = true)}></button>
			</header>
			<nav class="menus" aria-hidden="true">
				<span>Fichier</span><span>Édition</span><span>Affichage</span><span>Favoris</span><span>Outils</span><span>?</span>
			</nav>
			<div class="adresse" aria-hidden="true">
				<span class="lib">Adresse</span>
				<span class="champ">C:\Mémoire de Pingu\{de}-{a}</span>
				<span class="ok">OK</span>
			</div>
			<div class="corps">
				<aside class="taches">
					<div class="groupe">
						<p class="entete">{nom}</p>
						<div class="contenu">
							<p class="statut">{reel ? 'Faits réels, sourcés' : 'Fiction : ce futur reste à faire'}</p>
							<p class="mot"><b>Pingu :</b> {mot}</p>
						</div>
					</div>
					<div class="groupe">
						<p class="entete">Détails</p>
						<div class="contenu">
							<p>{souvenirs.length} souvenirs de cette époque. Cliquez sur l’un d’eux pour l’ouvrir.</p>
						</div>
					</div>
				</aside>
				<ul class="liste" aria-label="Souvenirs de cette époque">
					{#each souvenirs as o (o.id)}
						<li>
							<button data-fiche={o.id} aria-haspopup="dialog" onclick={() => ouvrir(o.id)}>
								<svg viewBox="0 0 32 32" aria-hidden="true">
									<path d="M7 2h13l6 6v22H7z" fill="#fff" stroke="#8aa2c8" />
									<path d="M20 2v6h6" fill="#dbe6f7" stroke="#8aa2c8" />
									<circle cx="16" cy="19" r="6" fill="#3cae3c" />
									<path d="M11 18a6 4 0 0 1 10 0" fill="#fff" opacity="0.55" />
								</svg>
								<span class="t">{o.titre}</span>
								<span class="an">{o.annee}</span>
							</button>
						</li>
					{/each}
				</ul>
			</div>
			<footer class="barre-etat" aria-hidden="true">
				<span>{souvenirs.length} objet(s)</span>
				<span>Mémoire de Pingu</span>
			</footer>
		</section>
	{/if}

	<!-- Pingu traverse le bureau -->
	<div class="pingu" style="left: {xPingu}%" aria-hidden="true">
		<Pingu action={marche ? 'marche' : 'repos'} humeur="content" taille={etroit ? 70 : 96} {calme} fond="#f4f1ea" />
	</div>

	<!-- La barre des tâches -->
	<div class="taches-barre" aria-hidden="true">
		<span class="demarrer">
			<svg viewBox="0 0 20 20"><path d="M10 2c3 4 6 7 6 10.5A6 6 0 0 1 4 12.5C4 9 7 6 10 2z" fill="#fff" /><circle cx="8" cy="12" r="1.1" fill="#3c8d2e" /><circle cx="12" cy="12" r="1.1" fill="#3c8d2e" /></svg>
			<em>démarrer</em>
		</span>
		<span class="tache" class:active={!ferme}>
			<svg viewBox="0 0 16 16"><path d="M1 4h6l2 2h6v8H1z" fill="#f7d675" /></svg>
			Mes souvenirs, {de} → {a}
		</span>
		<span class="zone">
			<span class="horloge">{annee}</span>
		</span>
	</div>
</div>

<style>
	.xp {
		position: absolute;
		inset: 0;
		overflow: hidden;
		font-family: Tahoma, Verdana, 'DejaVu Sans', sans-serif;
		font-size: 12px;
		color: #000;
		filter: grayscale(var(--gris)) brightness(calc(1 - var(--gris) * 0.18));
		-webkit-font-smoothing: antialiased;
	}
	.fond {
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
	}

	/* Icônes du bureau */
	.icones {
		position: absolute;
		top: 76px;
		left: 14px;
		margin: 0;
		padding: 0;
		list-style: none;
		display: grid;
		gap: 18px;
	}
	.icone {
		display: grid;
		justify-items: center;
		gap: 3px;
		width: 84px;
		padding: 2px;
		background: none;
		border: 1px dotted transparent;
		color: #fff;
		font: inherit;
		font-size: 11px;
		text-align: center;
		text-shadow: 1px 1px 1px #000, 0 0 2px #000;
		cursor: default;
	}
	button.icone {
		cursor: pointer;
	}
	.icone svg {
		width: 40px;
		height: 40px;
		filter: drop-shadow(1px 2px 1px rgba(0, 0, 0, 0.35));
	}
	.icone:focus-visible,
	.icone.choisie {
		outline: none;
		border-color: #fff;
	}
	.icone.choisie span,
	.icone:focus-visible span {
		background: #316ac5;
	}

	/* Fenêtre, couleurs du thème XP de XP.css */
	.fenetre {
		position: absolute;
		top: 13vh;
		left: max(120px, 12vw);
		width: min(760px, 62vw);
		height: min(540px, 66vh);
		display: grid;
		grid-template-rows: auto auto auto 1fr auto;
		background: #ece9d8;
		padding: 0 3px 3px;
		border-top-left-radius: 8px;
		border-top-right-radius: 8px;
		box-shadow:
			inset -1px -1px #00138c,
			inset 1px 1px #0831d9,
			inset -2px -2px #001ea0,
			inset 2px 2px #166aee,
			inset -3px -3px #003bda,
			inset 3px 3px #0855dd,
			6px 10px 24px rgba(0, 0, 0, 0.35);
		transform-origin: 30% 100%;
	}
	.titre {
		display: flex;
		align-items: center;
		gap: 4px;
		height: 29px;
		margin: 0 -3px;
		padding: 3px 5px 3px 6px;
		font-family: 'Trebuchet MS', 'Fira Sans', Tahoma, sans-serif;
		font-weight: 700;
		font-size: 13px;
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
		border-top: 1px solid #0831d9;
		border-left: 1px solid #0831d9;
		border-right: 1px solid #001ea0;
		border-top-left-radius: 8px;
		border-top-right-radius: 7px;
	}
	.mini {
		width: 16px;
		height: 16px;
	}
	.nom {
		flex: 1;
		white-space: nowrap;
		overflow: hidden;
		text-overflow: ellipsis;
	}
	.boutons {
		display: flex;
		gap: 2px;
	}
	.boutons i,
	.b-fermer {
		display: block;
		width: 21px;
		height: 21px;
		background: center / 21px 21px no-repeat;
	}
	.boutons .b-min {
		background-image: url('/xp/minimize.svg');
	}
	.boutons .b-max {
		background-image: url('/xp/maximize.svg');
	}
	.b-fermer {
		margin-left: 2px;
		padding: 0;
		border: 0;
		background-color: transparent;
		background-image: url('/xp/close.svg');
		cursor: pointer;
	}
	.b-fermer:hover,
	.b-fermer:focus-visible {
		background-image: url('/xp/close-hover.svg');
		outline: none;
	}
	.menus {
		display: flex;
		gap: 0;
		padding: 2px 0;
		border-bottom: 1px solid #d8d2bd;
	}
	.menus span {
		padding: 1px 7px;
	}
	.adresse {
		display: flex;
		align-items: center;
		gap: 6px;
		padding: 3px 4px;
		border-bottom: 1px solid #d8d2bd;
		color: #444;
	}
	.champ {
		flex: 1;
		padding: 2px 4px;
		background: #fff;
		border: 1px solid #7f9db9;
		color: #000;
		white-space: nowrap;
		overflow: hidden;
	}
	.ok {
		padding: 1px 8px;
		border: 1px solid #003c74;
		border-radius: 3px;
		background: linear-gradient(180deg, #fff 0%, #ecebe5 86%, #d8d0c4 100%);
	}
	.corps {
		display: grid;
		grid-template-columns: 210px 1fr;
		min-height: 0;
		background: #fff;
		border: 1px solid #7f9db9;
	}
	/* Volet des tâches, à gauche, comme dans l'explorateur de l'époque */
	.taches {
		padding: 12px 10px;
		overflow: auto;
		background: linear-gradient(180deg, #7ba2e7 0%, #6375d6 100%);
	}
	.groupe {
		margin-bottom: 12px;
	}
	.entete {
		margin: 0;
		padding: 5px 10px;
		font-weight: 700;
		color: #215dc6;
		background: linear-gradient(90deg, #fff 0%, #c6d3f7 100%);
		border-radius: 5px 5px 0 0;
	}
	.contenu {
		padding: 8px 10px;
		background: #d6dff7;
		color: #10297b;
		border: 1px solid #fff;
		border-top: 0;
	}
	.contenu p {
		margin: 0 0 6px;
		line-height: 1.4;
	}
	.statut {
		color: #215dc6;
		font-weight: 700;
	}
	.mot {
		font-style: italic;
	}
	.liste {
		margin: 0;
		padding: 10px;
		list-style: none;
		overflow: auto;
		display: grid;
		align-content: start;
		gap: 2px;
	}
	.liste button {
		display: grid;
		grid-template-columns: 34px 1fr auto;
		align-items: center;
		gap: 8px;
		width: 100%;
		padding: 5px 8px;
		background: none;
		border: 1px solid transparent;
		font: inherit;
		font-size: 13px;
		text-align: left;
		color: #000;
		cursor: pointer;
	}
	.liste svg {
		width: 32px;
		height: 32px;
	}
	.liste button:hover {
		background: #e8eef9;
		border-color: #c5d4ef;
	}
	.liste button:focus-visible {
		outline: 1px dotted #000;
		background: #316ac5;
		color: #fff;
	}
	.liste .an {
		color: #555;
		font-size: 11px;
	}
	.liste button:focus-visible .an {
		color: #fff;
	}
	.barre-etat {
		display: flex;
		justify-content: space-between;
		padding: 3px 6px 1px;
		color: #333;
		font-size: 11px;
		box-shadow: inset 0 1px 2px #808080;
	}

	.pingu {
		position: absolute;
		bottom: 104px;
		transform: translateX(-50%);
		pointer-events: none;
		filter: drop-shadow(0 4px 3px rgba(0, 0, 0, 0.3));
	}

	/* Barre des tâches : dégradé bleu, bouton vert, zone de notification claire */
	.taches-barre {
		position: absolute;
		left: 0;
		right: 0;
		bottom: 0;
		display: flex;
		align-items: stretch;
		height: 30px;
		background: linear-gradient(
			180deg,
			#1f2f86 0,
			#3165c4 3%,
			#3682e5 6%,
			#4490e6 10%,
			#3883e5 12%,
			#2b71e0 15%,
			#2663da 18%,
			#235bd6 20%,
			#2258d5 23%,
			#2157d6 38%,
			#245ddb 54%,
			#2562df 86%,
			#245fdc 89%,
			#2158d4 92%,
			#1d4ec0 95%,
			#1941a5 98%
		);
		color: #fff;
	}
	.demarrer {
		display: flex;
		align-items: center;
		gap: 5px;
		padding: 0 22px 0 9px;
		border-radius: 0 10px 10px 0;
		background: radial-gradient(circle at 25% 30%, #6cc35e 0%, #3c8d2e 55%, #2e7424 100%);
		box-shadow:
			inset 0 1px 1px rgba(255, 255, 255, 0.55),
			inset -2px 0 3px rgba(0, 0, 0, 0.3),
			2px 0 3px rgba(0, 0, 0, 0.3);
		font-family: 'Trebuchet MS', 'Fira Sans', Tahoma, sans-serif;
		font-size: 18px;
		font-weight: 700;
		text-shadow: 1px 1px 2px rgba(0, 0, 0, 0.55);
	}
	.demarrer svg {
		width: 20px;
		height: 20px;
		filter: drop-shadow(1px 1px 1px rgba(0, 0, 0, 0.4));
	}
	.demarrer em {
		font-style: italic;
	}
	.tache {
		display: flex;
		align-items: center;
		gap: 6px;
		align-self: center;
		height: 24px;
		max-width: 200px;
		margin-left: 10px;
		padding: 0 10px;
		border-radius: 3px;
		background: #3c81f3;
		box-shadow:
			inset -1px 0 rgba(0, 0, 0, 0.3),
			inset 1px 1px 1px rgba(255, 255, 255, 0.2);
		font-size: 11px;
		white-space: nowrap;
		overflow: hidden;
	}
	.tache.active {
		background: #1e52b7;
		box-shadow:
			inset 0 0 1px 1px rgba(0, 0, 0, 0.2),
			inset 1px 0 1px rgba(0, 0, 0, 0.7);
	}
	.tache svg {
		width: 16px;
		height: 16px;
		flex: none;
	}
	.zone {
		display: flex;
		align-items: center;
		margin-left: auto;
		/* Frugal se pose au bout de la barre, à la place des petites icônes */
		margin-right: 258px;
		padding: 0 14px;
		background: linear-gradient(
			180deg,
			#0c59b9 1%,
			#139ee9 6%,
			#18b5f2 10%,
			#139beb 14%,
			#1290e8 19%,
			#0d8dea 63%,
			#0d9ff1 81%,
			#0f9eed 88%,
			#119be9 91%,
			#1392e2 94%,
			#137ed7 97%,
			#095bc9 100%
		);
		border-left: 1px solid #1042af;
		box-shadow: inset 1px 0 1px #18bbff;
		font-size: 11px;
	}

	.etroit .icones {
		display: none;
	}
	.etroit .fenetre {
		top: 70px;
		left: 10px;
		right: 10px;
		width: auto;
		height: auto;
		max-height: calc(100% - 70px - 200px);
		grid-template-rows: auto auto auto minmax(0, 1fr) auto;
	}
	.etroit .corps {
		grid-template-columns: 1fr;
		grid-template-rows: auto 1fr;
	}
	.etroit .taches {
		max-height: 30vh;
	}
	.etroit .groupe + .groupe,
	.etroit .adresse,
	.etroit .menus {
		display: none;
	}
	.etroit .zone {
		margin-right: 0;
	}
	.etroit .tache {
		display: none;
	}
	.calme .fenetre {
		transform: none !important;
	}

</style>
