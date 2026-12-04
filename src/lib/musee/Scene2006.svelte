<script lang="ts">
	// 2006 → 2009 en deux dimensions : une scène illustrée dans le style du web de ces années-là.
	// Tout brille : ciel bleu, collines vertes, bulles de verre, sol miroir, boutons en gel.
	// Le défilement fait traverser la scène à Pingu, de gauche à droite, en parallaxe (les plans lointains
	// glissent moins vite). Les souvenirs sont des panneaux brillants le long du chemin. Au bout, une
	// grande bulle : on entre dedans, et la 3D commence en 2010.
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

	let l = $state(1440);
	let h = $state(900);

	/** Largeur du monde, en unités : la hauteur de l'écran vaut 1000 unités. */
	const MONDE = 5200;
	/** Où Pingu se tient à l'écran, en part de la largeur. */
	const ICI = $derived(etroit ? 0.28 : 0.3);
	/** Avancée de la marche : le bout du chemin s'arrête devant la bulle. */
	const pp = $derived(borne(p / 0.9));
	/** Unités → pixels. */
	const k = $derived(h / 1000);
	const largeurMonde = $derived(MONDE * k);
	/** Décalage du plan principal : à 0 le début du monde, à 1 Pingu arrive devant la bulle. */
	const BULLE = 4720;
	const decalage = $derived(pp * (BULLE * k - l * ICI));

	/** Un plan lointain glisse moins vite : `f` est sa part du mouvement. */
	const plan = (f: number) => ({ x: -decalage * f, w: l + (largeurMonde - l) * f + 400 });

	const p1 = $derived(plan(0.12));
	const p2 = $derived(plan(0.35));
	const p3 = $derived(plan(0.6));

	const opacite = $derived(lisse(-0.06, 0.02, p) * (1 - lisse(0.94, 1, p)));
	/** On plonge dans la bulle au bout du chemin. */
	const plonge = $derived(lisse(0.88, 1, p));
	const annee = $derived(Math.min(a, de + Math.floor(pp * (a - de + 1))));

	// Pingu marche tant que la scène bouge, dans le sens du mouvement.
	let bouge = $state(false);
	let sens = $state<1 | -1>(1);
	let avant = 0;
	let minuterie: ReturnType<typeof setTimeout> | undefined;
	$effect(() => {
		const v = pp;
		if (Math.abs(v - avant) > 0.0004) {
			sens = v > avant ? 1 : -1;
			bouge = true;
			clearTimeout(minuterie);
			minuterie = setTimeout(() => (bouge = false), 180);
		}
		avant = v;
	});

	/** Les souvenirs, posés entre les objets. */
	const POSES = [1380, 2280, 3180, 4080];
	const x0Pingu = $derived(decalage + l * ICI);
	const proche = $derived(
		souvenirs.findIndex((_, i) => Math.abs((POSES[i] ?? 0) * k - x0Pingu) < 260 * k)
	);

	// Bulles du plan moyen : positions fixes, tirées une fois.
	const BULLES = Array.from({ length: 22 }, (_, i) => {
		const r = (n: number) => {
			const x = Math.sin(i * 127.1 + n * 311.7) * 43758.5453;
			return x - Math.floor(x);
		};
		return { x: r(1) * 3600, y: 120 + r(2) * 520, r: 18 + r(3) * 70, d: 4 + r(4) * 5, t: r(5) * 4 };
	});
</script>

<div
	class="s2006"
	class:etroit
	class:calme
	bind:clientWidth={l}
	bind:clientHeight={h}
	style="opacity: {opacite}"
	inert={opacite < 0.5}
	aria-hidden={opacite < 0.5}
>
	<div class="monde" style="transform: scale({1 + plonge * 0.6}); transform-origin: {ICI * 100 + 8}% 58%">
		<!-- Ciel -->
		<svg class="ciel" viewBox="0 0 1600 1000" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
			<defs>
				<linearGradient id="s6-ciel" x1="0" y1="0" x2="0" y2="1">
					<stop offset="0" stop-color="#2e86e8" />
					<stop offset="0.55" stop-color="#8fcaff" />
					<stop offset="0.8" stop-color="#e6f5ff" />
				</linearGradient>
				<radialGradient id="s6-soleil" cx="0.5" cy="0.5" r="0.5">
					<stop offset="0" stop-color="#fffbe6" />
					<stop offset="0.25" stop-color="#fff3b8" stop-opacity="0.9" />
					<stop offset="1" stop-color="#fff3b8" stop-opacity="0" />
				</radialGradient>
			</defs>
			<rect width="1600" height="1000" fill="url(#s6-ciel)" />
			<circle cx="1300" cy="170" r="260" fill="url(#s6-soleil)" />
			<g fill="#fff" opacity="0.14">
				{#each Array.from({ length: 12 }) as _, i (i)}
					<path d="M1300 170 L{1300 + Math.cos((i / 12) * Math.PI * 2) * 1400} {170 + Math.sin((i / 12) * Math.PI * 2) * 1400} L{1300 + Math.cos((i / 12 + 0.025) * Math.PI * 2) * 1400} {170 + Math.sin((i / 12 + 0.025) * Math.PI * 2) * 1400}Z" />
				{/each}
			</g>
		</svg>

		<!-- Grandes vagues brillantes, le motif de toutes les pages d'accueil de l'époque -->
		<svg class="plan" style="width: {p1.w}px; transform: translateX({p1.x}px)" viewBox="0 0 {(p1.w / h) * 1000} 1000" preserveAspectRatio="xMinYMax meet" aria-hidden="true">
			<defs>
				<linearGradient id="s6-vague" x1="0" y1="0" x2="1" y2="0">
					<stop offset="0" stop-color="#ffffff" stop-opacity="0" />
					<stop offset="0.5" stop-color="#ffffff" stop-opacity="0.55" />
					<stop offset="1" stop-color="#ffffff" stop-opacity="0" />
				</linearGradient>
			</defs>
			{#each [0, 1, 2] as i (i)}
				<path
					d="M-100 {470 + i * 40} C 500 {300 + i * 60}, 1100 {640 - i * 30}, 1900 {420 + i * 50} S 3300 {330 + i * 40}, 4200 {500 - i * 20}"
					fill="none"
					stroke="url(#s6-vague)"
					stroke-width={46 - i * 14}
					stroke-linecap="round"
				/>
			{/each}
		</svg>

		<!-- Collines -->
		<svg class="plan" style="width: {p2.w}px; transform: translateX({p2.x}px)" viewBox="0 0 {(p2.w / h) * 1000} 1000" preserveAspectRatio="xMinYMax meet" aria-hidden="true">
			<defs>
				<linearGradient id="s6-colline" x1="0" y1="0" x2="0" y2="1">
					<stop offset="0" stop-color="#a6dc4a" />
					<stop offset="0.3" stop-color="#6cb52c" />
					<stop offset="1" stop-color="#2f7a14" />
				</linearGradient>
				<linearGradient id="s6-colline-loin" x1="0" y1="0" x2="0" y2="1">
					<stop offset="0" stop-color="#9fd06a" />
					<stop offset="1" stop-color="#4e9a2c" />
				</linearGradient>
			</defs>
			<path d="M0 700 C 400 560 800 560 1200 640 S 2000 560 2600 620 S 3400 560 4400 650 L4400 1000 L0 1000Z" fill="url(#s6-colline-loin)" opacity="0.85" />
			<path d="M0 760 C 500 600 900 620 1400 700 S 2300 590 2900 680 S 3800 620 4600 720 L4600 1000 L0 1000Z" fill="url(#s6-colline)" />
			<path d="M200 700 C 600 625 900 630 1300 690" fill="none" stroke="#fff" stroke-opacity="0.35" stroke-width="8" stroke-linecap="round" />
			<path d="M2000 640 C 2300 610 2600 615 2850 660" fill="none" stroke="#fff" stroke-opacity="0.3" stroke-width="7" stroke-linecap="round" />
		</svg>

		<!-- Bulles de verre -->
		<svg class="plan" style="width: {p3.w}px; transform: translateX({p3.x}px)" viewBox="0 0 {(p3.w / h) * 1000} 1000" preserveAspectRatio="xMinYMax meet" aria-hidden="true">
			<defs>
				<radialGradient id="s6-bulle" cx="0.38" cy="0.32" r="0.7">
					<stop offset="0" stop-color="#ffffff" stop-opacity="0.75" />
					<stop offset="0.45" stop-color="#bfe6ff" stop-opacity="0.25" />
					<stop offset="0.85" stop-color="#5fb3f5" stop-opacity="0.35" />
					<stop offset="1" stop-color="#ffffff" stop-opacity="0.8" />
				</radialGradient>
			</defs>
			{#each BULLES as b, i (i)}
				<g class="flotte" style="--d: {b.d}s; --t: -{b.t}s">
					<circle cx={b.x} cy={b.y} r={b.r} fill="url(#s6-bulle)" />
					<ellipse cx={b.x - b.r * 0.32} cy={b.y - b.r * 0.42} rx={b.r * 0.38} ry={b.r * 0.18} fill="#fff" opacity="0.85" transform="rotate(-28 {b.x - b.r * 0.32} {b.y - b.r * 0.42})" />
				</g>
			{/each}
		</svg>

		<!-- Le chemin : sol miroir et objets de l'époque -->
		<div class="principal" style="width: {largeurMonde}px; transform: translateX({-decalage}px)">
			<svg class="objets" viewBox="0 0 {MONDE} 1000" preserveAspectRatio="xMinYMax meet" aria-hidden="true">
				<defs>
					<linearGradient id="s6-sol" x1="0" y1="0" x2="0" y2="1">
						<stop offset="0" stop-color="#ffffff" />
						<stop offset="0.25" stop-color="#eef7ff" />
						<stop offset="1" stop-color="#bcdcf6" />
					</linearGradient>
					<linearGradient id="s6-reflet" x1="0" y1="0" x2="0" y2="1">
						<stop offset="0" stop-color="#fff" stop-opacity="0.45" />
						<stop offset="1" stop-color="#fff" stop-opacity="0" />
					</linearGradient>
					<mask id="s6-fond-miroir">
						<rect x="0" y="790" width={MONDE} height="210" fill="url(#s6-reflet)" />
					</mask>
					<linearGradient id="s6-gloss" x1="0" y1="0" x2="0" y2="1">
						<stop offset="0" stop-color="#fff" stop-opacity="0.85" />
						<stop offset="1" stop-color="#fff" stop-opacity="0.05" />
					</linearGradient>
					<linearGradient id="s6-beige" x1="0" y1="0" x2="1" y2="1">
						<stop offset="0" stop-color="#f1ecdc" />
						<stop offset="1" stop-color="#c9c1a8" />
					</linearGradient>
					<linearGradient id="s6-ecran" x1="0" y1="0" x2="0" y2="1">
						<stop offset="0" stop-color="#2a7ae2" />
						<stop offset="0.7" stop-color="#5aa7f2" />
						<stop offset="0.71" stop-color="#4fa83a" />
						<stop offset="1" stop-color="#2f7d1c" />
					</linearGradient>
					<linearGradient id="s6-alu" x1="0" y1="0" x2="1" y2="0">
						<stop offset="0" stop-color="#8e99a6" />
						<stop offset="0.45" stop-color="#eef2f6" />
						<stop offset="1" stop-color="#7d8794" />
					</linearGradient>
					<linearGradient id="s6-orange" x1="0" y1="0" x2="0" y2="1">
						<stop offset="0" stop-color="#ffb24a" />
						<stop offset="1" stop-color="#e5650a" />
					</linearGradient>
					<radialGradient id="s6-portail" cx="0.4" cy="0.35" r="0.65">
						<stop offset="0" stop-color="#ffffff" stop-opacity="0.95" />
						<stop offset="0.5" stop-color="#9fd8ff" stop-opacity="0.45" />
						<stop offset="0.9" stop-color="#2f8de6" stop-opacity="0.6" />
						<stop offset="1" stop-color="#ffffff" stop-opacity="0.9" />
					</radialGradient>
					<g id="s6-choses">
						<!-- Un écran cathodique beige, son bureau bleu et sa colline -->
						<g transform="translate(760 420)">
							<rect x="0" y="0" width="300" height="250" rx="22" fill="url(#s6-beige)" stroke="#a89f86" stroke-width="3" />
							<rect x="28" y="26" width="244" height="180" rx="8" fill="url(#s6-ecran)" />
							<rect x="28" y="190" width="244" height="16" fill="#245edb" />
							<rect x="28" y="190" width="54" height="16" rx="6" fill="#3c9a3c" />
							<rect x="60" y="60" width="140" height="90" rx="5" fill="#ece9d8" stroke="#0a46d8" stroke-width="3" />
							<rect x="60" y="60" width="140" height="16" rx="4" fill="#0a5fe0" />
							<rect x="28" y="26" width="244" height="80" rx="8" fill="url(#s6-gloss)" opacity="0.35" />
							<rect x="110" y="250" width="80" height="40" fill="#c9c1a8" />
							<rect x="60" y="290" width="180" height="18" rx="8" fill="url(#s6-beige)" stroke="#a89f86" stroke-width="2" />
						</g>
						<!-- Un téléphone à clapet, ouvert -->
						<g transform="translate(1720 380) rotate(-8)">
							<rect x="0" y="0" width="150" height="190" rx="26" fill="url(#s6-alu)" stroke="#5f6a76" stroke-width="3" />
							<rect x="20" y="22" width="110" height="140" rx="10" fill="#0b1f3a" />
							<rect x="26" y="28" width="98" height="128" rx="6" fill="#3fa7ff" />
							<rect x="26" y="28" width="98" height="50" rx="6" fill="url(#s6-gloss)" opacity="0.5" />
							<rect x="6" y="200" width="138" height="200" rx="26" fill="url(#s6-alu)" stroke="#5f6a76" stroke-width="3" />
							{#each [0, 1, 2, 3] as r (r)}
								{#each [0, 1, 2] as c (c)}
									<rect x={30 + c * 34} y={255 + r * 32} width="26" height="18" rx="7" fill="#dfe5ec" stroke="#8e99a6" />
								{/each}
							{/each}
							<ellipse cx="75" cy="225" rx="26" ry="12" fill="#cfd6de" stroke="#8e99a6" />
						</g>
						<!-- Un baladeur blanc et ses écouteurs -->
						<g transform="translate(2700 520)">
							<rect x="0" y="0" width="120" height="200" rx="22" fill="#fbfbfb" stroke="#c9ced6" stroke-width="3" />
							<rect x="14" y="16" width="92" height="70" rx="6" fill="#9fc6ef" />
							<circle cx="60" cy="140" r="38" fill="#eef0f3" stroke="#c9ced6" stroke-width="3" />
							<circle cx="60" cy="140" r="14" fill="#fbfbfb" stroke="#c9ced6" stroke-width="3" />
							<path d="M60 0 C 60 -60 20 -80 -10 -120" stroke="#fff" stroke-width="5" fill="none" />
						</g>
						<!-- Le carré orange des flux, et le macaron « bêta » -->
						<g transform="translate(3460 470)">
							<rect x="0" y="0" width="200" height="200" rx="40" fill="url(#s6-orange)" stroke="#c35208" stroke-width="3" />
							<circle cx="52" cy="148" r="20" fill="#fff" />
							<path d="M40 92 a68 68 0 0 1 68 68 M40 44 a116 116 0 0 1 116 116" stroke="#fff" stroke-width="22" fill="none" stroke-linecap="round" />
							<rect x="0" y="0" width="200" height="90" rx="40" fill="url(#s6-gloss)" opacity="0.5" />
						</g>
						<g transform="translate(3720 380) rotate(12)">
							<polygon
								points={Array.from({ length: 24 }, (_, i) => {
									const r = i % 2 ? 62 : 80;
									const t = (i / 24) * Math.PI * 2;
									return `${Math.cos(t) * r},${Math.sin(t) * r}`;
								}).join(' ')}
								fill="#e8262f"
								stroke="#a8141b"
								stroke-width="3"
							/>
							<text x="0" y="12" text-anchor="middle" font-family="Arial, sans-serif" font-weight="700" font-size="34" fill="#fff">bêta</text>
						</g>
						<!-- La bulle du bout : on y entre, et c'est 2010 -->
						<g transform="translate({BULLE} 470)">
							<circle cx="0" cy="0" r="250" fill="url(#s6-portail)" stroke="#fff" stroke-width="4" stroke-opacity="0.8" />
							<ellipse cx="-90" cy="-120" rx="110" ry="46" fill="#fff" opacity="0.8" transform="rotate(-30 -90 -120)" />
						</g>
					</g>
				</defs>
				<rect x="-2000" y="790" width={MONDE + 4000} height="210" fill="url(#s6-sol)" />
				<rect x="-2000" y="788" width={MONDE + 4000} height="3" fill="#fff" />
				<use href="#s6-choses" />
				<!-- Le reflet de tout ce qui est posé, dans le sol brillant -->
				<g mask="url(#s6-fond-miroir)">
					<use href="#s6-choses" transform="translate(0 1580) scale(1 -1)" opacity="0.5" />
				</g>
				<text x={BULLE} y="490" text-anchor="middle" class="t-bulle">2010 →</text>
			</svg>

			{#each souvenirs as o, i (o.id)}
				<button
					class="panneau"
					class:proche={i === proche}
					style="left: {((POSES[i] ?? 0) / MONDE) * 100}%"
					data-fiche={o.id}
					aria-haspopup="dialog"
					onclick={() => ouvrir(o.id)}
				>
					<span class="an">{o.annee}</span>
					<span class="titre">{o.titre}</span>
					<span class="lire">Lire</span>
				</button>
			{/each}
		</div>

		<div class="pingu" style="left: {ICI * 100}%">
			<Pingu action={bouge && !calme ? 'marche' : 'repos'} {sens} humeur="content" taille={etroit ? 104 : 150} {calme} fond="#f7fbff" />
		</div>
	</div>

	<!-- L'étiquette de l'époque, en haut, comme l'en-tête brillant d'une page de 2006 -->
	<header class="entete" aria-label="Époque : {de} à {a}, {nom}">
		<p class="annees"><span>{de}</span> → <span>{a}</span></p>
		<h2>{nom}</h2>
		<p class="statut">{reel ? 'Faits réels, sourcés' : 'Fiction : ce futur reste à faire'}</p>
		<p class="mot"><b>Pingu</b> {mot}</p>
	</header>

	<p class="compteur" aria-hidden="true">{annee}</p>
</div>

<style>
	.s2006 {
		position: absolute;
		inset: 0;
		overflow: hidden;
		font-family: 'Trebuchet MS', 'Lucida Grande', Verdana, sans-serif;
		color: #0d2f5c;
		background: #8fcaff;
	}
	.monde {
		position: absolute;
		inset: 0;
		will-change: transform;
	}
	.ciel {
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
	}
	.plan {
		position: absolute;
		left: 0;
		bottom: 0;
		height: 100%;
		max-width: none;
		will-change: transform;
	}
	.principal {
		position: absolute;
		left: 0;
		top: 0;
		height: 100%;
		will-change: transform;
	}
	.objets {
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
		max-width: none;
		overflow: visible;
	}
	.t-bulle {
		font-family: 'Trebuchet MS', Verdana, sans-serif;
		font-weight: 700;
		font-size: 64px;
		fill: #fff;
		paint-order: stroke;
		stroke: #1e6fd0;
		stroke-width: 6px;
	}
	.flotte {
		animation: flotte var(--d) ease-in-out var(--t) infinite alternate;
	}
	@keyframes flotte {
		to {
			transform: translateY(-18px);
		}
	}

	/* Les souvenirs : des boutons en gel, la signature du web de 2006 */
	.panneau {
		position: absolute;
		top: 40%;
		transform: translateX(-50%);
		display: grid;
		gap: 0.25rem;
		width: min(250px, 60vw);
		padding: 0.9rem 1.1rem 1rem;
		border: 1px solid #1561b3;
		border-radius: 20px;
		background: linear-gradient(180deg, #8fd6ff 0%, #3a9cf0 50%, #1d7ad8 51%, #2f95f0 100%);
		box-shadow:
			inset 0 1px 0 rgba(255, 255, 255, 0.8),
			0 6px 14px rgba(13, 47, 92, 0.35);
		color: #fff;
		font: inherit;
		text-align: left;
		text-shadow: 0 1px 1px rgba(0, 40, 100, 0.6);
		cursor: pointer;
		transition: transform 0.25s ease, box-shadow 0.25s ease;
	}
	.panneau::after {
		/* le petit pied du panneau, jusqu'au sol */
		content: '';
		position: absolute;
		left: 50%;
		top: 100%;
		width: 6px;
		height: 22vh;
		margin-left: -3px;
		background: linear-gradient(90deg, #8e99a6, #eef2f6, #7d8794);
		z-index: -1;
	}
	.panneau .an {
		font-size: 2rem;
		font-weight: 700;
		line-height: 1;
	}
	.panneau .titre {
		font-size: 1rem;
		line-height: 1.25;
	}
	.panneau .lire {
		justify-self: start;
		margin-top: 0.4rem;
		padding: 0.15rem 0.8rem;
		border-radius: 999px;
		background: linear-gradient(180deg, #c8f27a 0%, #79c02a 50%, #5aa516 51%, #7ccf2c 100%);
		border: 1px solid #3f7f12;
		font-size: 0.85rem;
		font-weight: 700;
	}
	.panneau:hover,
	.panneau:focus-visible,
	.panneau.proche {
		transform: translateX(-50%) scale(1.06);
		box-shadow:
			inset 0 1px 0 rgba(255, 255, 255, 0.8),
			0 0 0 4px rgba(255, 255, 255, 0.7),
			0 10px 22px rgba(13, 47, 92, 0.4);
	}
	.panneau:focus-visible {
		outline: 3px solid #0d2f5c;
		outline-offset: 4px;
	}

	.pingu {
		position: absolute;
		bottom: 19%;
		transform: translateX(-50%);
		pointer-events: none;
		filter: drop-shadow(0 6px 4px rgba(13, 47, 92, 0.25));
	}

	.entete {
		position: absolute;
		top: 76px;
		left: clamp(1rem, 3vw, 2.5rem);
		width: min(380px, calc(100% - 2rem));
		padding: 0 0 1rem;
		border-radius: 14px;
		background: linear-gradient(180deg, #ffffff 0%, #f1f8ff 100%);
		border: 1px solid #9cc4ec;
		box-shadow: 0 8px 22px rgba(13, 47, 92, 0.25);
		overflow: hidden;
	}
	.entete .annees {
		margin: 0;
		padding: 0.55rem 1rem 0.5rem;
		font-size: 1.6rem;
		font-weight: 700;
		color: #fff;
		text-shadow: 0 1px 1px rgba(0, 40, 100, 0.6);
		background: linear-gradient(180deg, #7cc8ff 0%, #2f8fe8 50%, #1a74d2 51%, #3a9cf0 100%);
	}
	.entete h2 {
		margin: 0.7rem 1rem 0.1rem;
		font-size: 1.35rem;
		color: #0d4e9c;
	}
	.entete .statut {
		margin: 0 1rem 0.6rem;
		font-size: 0.8rem;
		color: #3f7f12;
		font-weight: 700;
	}
	.entete .mot {
		margin: 0 1rem;
		font-size: 0.95rem;
		line-height: 1.45;
		min-height: 4.3em;
		color: #23466f;
	}
	.entete .mot b {
		display: inline-block;
		margin-right: 0.3rem;
		padding: 0 0.45rem;
		border-radius: 999px;
		background: linear-gradient(180deg, #ff9c9c, #e2343a);
		color: #fff;
		font-size: 0.75rem;
		vertical-align: 0.1em;
	}
	.compteur {
		position: absolute;
		right: clamp(1rem, 3vw, 2.5rem);
		top: 80px;
		margin: 0;
		font-size: clamp(3rem, 9vw, 7rem);
		font-weight: 700;
		letter-spacing: -0.03em;
		color: #fff;
		text-shadow:
			0 2px 0 #9cc4ec,
			0 6px 18px rgba(13, 47, 92, 0.3);
		pointer-events: none;
	}

	.etroit .entete {
		top: 64px;
		left: 12px;
		width: calc(100% - 24px);
		padding-bottom: 0.7rem;
	}
	.etroit .entete .annees {
		font-size: 1.2rem;
	}
	.etroit .entete h2 {
		font-size: 1.1rem;
	}
	.etroit .entete .mot {
		font-size: 0.85rem;
		min-height: 0;
	}
	.etroit .compteur {
		display: none;
	}
	.etroit .panneau {
		top: 46%;
		width: 210px;
		padding: 0.7rem 0.9rem 0.8rem;
	}
	.etroit .panneau .an {
		font-size: 1.5rem;
	}

	.calme .flotte {
		animation: none;
	}
	.calme .panneau {
		transition: none;
	}
	@media (prefers-reduced-motion: reduce) {
		.flotte {
			animation: none;
		}
	}
</style>
