<script lang="ts" module>
	/** Dans la boîte du composant, les pieds touchent le sol à cette fraction de la hauteur. */
	export const SOL_PINGU = (228 + 44) / 284;
</script>

<script lang="ts">
	import { onMount } from 'svelte';
	import { abonner } from '../horloge';
	import type { ActionPingu, Humeur } from '../types';
	import {
		HUMEURS,
		REPOS,
		DUREE_GESTE,
		NOM_HUMEUR,
		NOM_ACTION,
		ajouterGeste,
		type Geste,
		type Pose
	} from './humeurs';

	interface Props {
		humeur?: Humeur;
		action?: ActionPingu;
		/** Direction du mouvement : 1 vers la droite, -1 vers la gauche. */
		sens?: 1 | -1;
		/** Ce qu'il regarde, de -1 à 1 sur chaque axe. */
		regard?: { x: number; y: number };
		parle?: boolean;
		/** Hauteur en pixels. */
		taille?: number;
		calme?: boolean;
		/** Cadence de marche, 1 = normale. */
		vitesse?: number;
		/** Couleur de remplissage du corps. Transparent : dessin au trait pur, comme le logo. */
		fond?: string;
		ombre?: boolean;
		titre?: string;
	}

	let {
		humeur = 'content',
		action = 'repos',
		sens = 1,
		regard = { x: 0, y: 0 },
		parle = false,
		taille = 120,
		calme = false,
		vitesse = 1,
		fond = 'transparent',
		ombre = false,
		titre
	}: Props = $props();

	const uid = $props.id();
	const def = $derived(HUMEURS[humeur]);
	const effets = $derived(def.effets ?? []);

	// Références vers les tracés : la boucle écrit directement dedans, sans passer par le rendu.
	let svg: SVGSVGElement;
	let gTout: SVGGElement;
	let gTete: SVGGElement;
	let gAileG: SVGGElement;
	let gAileD: SVGGElement;
	let gOeilG: SVGGElement;
	let gOeilD: SVGGElement;
	let pOeilG: SVGPathElement;
	let pOeilD: SVGPathElement;
	let cPupG: SVGCircleElement;
	let cPupD: SVGCircleElement;
	let gSpecG: SVGGElement;
	let gSpecD: SVGGElement;
	let gBec: SVGGElement;
	let pBecBas: SVGPathElement;
	let pBouche: SVGPathElement;
	let pFlancG: SVGPathElement;
	let pFlancD: SVGPathElement;
	let pCorps: SVGPathElement;
	let gPiedG: SVGGElement;
	let gPiedD: SVGGElement;
	let eOmbre = $state<SVGEllipseElement>();
	let gEffets: SVGGElement;

	const CLES = Object.keys(REPOS) as (keyof Pose)[];
	const pose: Pose = { ...REPOS };
	const vit: Record<string, number> = Object.fromEntries(CLES.map((k) => [k, 0]));
	const cible: Pose = { ...REPOS };
	const sortie: Pose = { ...REPOS };

	// Raideur et amortissement des ressorts : le visage est vif, les ailes rebondissent.
	const RESSORT: Partial<Record<keyof Pose, [number, number]>> = {
		ag: [150, 11],
		ad: [150, 11],
		sx: [260, 13],
		sy: [260, 13],
		by: [300, 22],
		rot: [120, 14],
		pen: [140, 13],
		tr: [150, 14],
		tourne: [130, 16]
	};
	const VISAGE: [number, number] = [320, 26];
	const CORPS: [number, number] = [170, 17];
	const estVisage = (k: string) => k[0] === 'g' || k[0] === 'a' || k === 'pup' || k === 'bec';

	interface GesteActif {
		g: Geste;
		t0: number;
		cote: 1 | -1;
	}
	let gestes: GesteActif[] = [];
	let horloge = 0;
	let phase = 0;
	let prochainGeste = 2 + Math.random() * 2;
	let graine = Math.random() * 100;
	let visible = true;

	/** Déclenche un geste ponctuel par-dessus l'humeur en cours. */
	export function geste(g: Geste, cote: 1 | -1 = sens) {
		gestes.push({ g, t0: horloge, cote });
		if (calme) dessinerFixe();
	}

	function viserCible(dt: number) {
		Object.assign(cible, REPOS, def.pose);
		const d = def;

		// Regard : les pupilles et un peu la tête.
		const rx = Math.max(-1, Math.min(1, regard.x)) * d.suit;
		const ry = Math.max(-1, Math.min(1, regard.y)) * d.suit;
		cible.gx += rx * 3;
		cible.gy += ry * 2.4;
		cible.tourne += rx * 0.45;
		cible.ty += ry * 1.6;

		// Respiration et petits mouvements continus.
		const r = Math.sin(horloge * 1.9 * d.rythme + graine);
		cible.sy += r * 0.012 * d.souffle;
		cible.sx -= r * 0.006 * d.souffle;
		cible.ag += r * 1.6 * d.souffle;
		cible.ad += r * 1.6 * d.souffle;
		if (d.berce) cible.pen += Math.sin(horloge * 0.9 + graine) * d.berce;
		if (d.tremble) {
			cible.tx += Math.sin(horloge * 47 + graine) * 0.9 * d.tremble;
			cible.pen += Math.sin(horloge * 39) * 0.8 * d.tremble;
		}
		if (parle) {
			const v = Math.abs(Math.sin(horloge * 13)) * (0.6 + 0.4 * Math.sin(horloge * 5.3));
			cible.bec += 0.12 + v * 0.42;
			cible.ty -= v * 0.8;
		}

		// Déplacements.
		switch (action) {
			case 'marche': {
				phase += dt * 9.5 * vitesse;
				const s = Math.sin(phase);
				cible.pen += s * 6.5;
				cible.by -= Math.abs(s) * 2.6;
				cible.pg += Math.max(0, s) * 7;
				cible.pd += Math.max(0, -s) * 7;
				cible.ag += 7 + s * 6;
				cible.ad += 7 - s * 6;
				cible.tourne += sens * 0.7;
				break;
			}
			case 'court': {
				phase += dt * 16 * vitesse;
				const s = Math.sin(phase);
				cible.pen += sens * 8 + s * 5;
				cible.by -= Math.abs(s) * 4.5;
				cible.pg += Math.max(0, s) * 9;
				cible.pd += Math.max(0, -s) * 9;
				cible.ag += 34;
				cible.ad += 34;
				cible.tourne += sens * 0.9;
				break;
			}
			case 'saut':
			case 'rebond':
				cible.sy += 0.1;
				cible.sx -= 0.07;
				cible.ag += 64;
				cible.ad += 64;
				cible.pg += 5;
				cible.pd += 5;
				cible.tourne += sens * 0.45;
				cible.ty -= 2;
				break;
			case 'chute': {
				const b = Math.sin(horloge * 30) * 13;
				cible.sy += 0.05;
				cible.ag += 84 + b;
				cible.ad += 84 - b;
				cible.bec += 0.35;
				cible.pg += 3;
				cible.pd += 3;
				cible.ghG -= 2;
				cible.ghD -= 2;
				break;
			}
			case 'atterrit':
				cible.sy -= 0.2;
				cible.sx += 0.16;
				cible.ag += 26;
				cible.ad += 26;
				break;
			case 'glisse':
				cible.rot = sens * 84;
				cible.ag += 30;
				cible.ad += 30;
				cible.ty -= 3;
				cible.bec += 0.2;
				break;
			case 'secoue':
				ajouterGeste('secoue', (horloge * 1.3) % 1, cible, sens);
				break;
			case 'salue':
				ajouterGeste('salue', 0.25 + ((horloge * 0.7) % 0.5), cible, sens);
				break;
			case 'pointe':
				ajouterGeste('pointe', 0.5, cible, sens);
				break;
			case 'tape':
				ajouterGeste('tape', (horloge * 4.2) % 1, cible, sens);
				break;
		}

		// Gestes en cours.
		gestes = gestes.filter((a) => horloge - a.t0 < DUREE_GESTE[a.g]);
		for (const a of gestes) ajouterGeste(a.g, (horloge - a.t0) / DUREE_GESTE[a.g], cible, a.cote);

		// Gestes spontanés, seulement à l'arrêt.
		if (action === 'repos' && horloge > prochainGeste && d.gestes.length) {
			const g = d.gestes[Math.floor(Math.random() * d.gestes.length)];
			gestes.push({ g, t0: horloge, cote: Math.random() < 0.5 ? 1 : -1 });
			prochainGeste = horloge + d.delai * (0.5 + Math.random());
		}
	}

	function avancer(dt: number) {
		for (const k of CLES) {
			const [raide, amorti] = RESSORT[k] ?? (estVisage(k) ? VISAGE : CORPS);
			const a = raide * (cible[k] - pose[k]) - amorti * vit[k];
			vit[k] += a * dt;
			pose[k] += vit[k] * dt;
		}
	}

	const f = (n: number) => n.toFixed(2);

	function oeil(h: number, b: number, w: number) {
		const ch = h / 0.75;
		const cb = b / 0.75;
		const a = w * 0.58;
		return `M${f(-w)} 0C${f(-a)} ${f(ch)} ${f(a)} ${f(ch)} ${f(w)} 0C${f(a)} ${f(cb)} ${f(-a)} ${f(cb)} ${f(-w)} 0Z`;
	}

	function dessiner(p: Pose) {
		const ang = (p.tr * Math.PI) / 180;
		const co = Math.cos(ang);
		const si = Math.sin(ang);
		const tx = p.tx + p.tourne * 1.6;
		const T = (x: number, y: number) => {
			const dx = x - 100;
			const dy = y - 50;
			return `${f(100 + dx * co - dy * si + tx)} ${f(50 + dx * si + dy * co + p.ty)}`;
		};

		// Corps entier : penché et écrasé autour des pieds, basculé pour la glissade.
		const glisse = Math.min(1, Math.abs(p.rot) / 84);
		gTout.setAttribute(
			'transform',
			`translate(0 ${f(p.by + glisse * 34)}) rotate(${f(p.rot)} 100 176) translate(100 228) rotate(${f(p.pen)}) scale(${f(p.sx)} ${f(p.sy)}) translate(-100 -228)`
		);
		gTete.setAttribute('transform', `translate(${f(tx)} ${f(p.ty)}) rotate(${f(p.tr)} 100 50)`);

		// Les flancs suivent la tête : la ligne reste continue quand il bouge.
		const hautG = T(54.5, 34);
		const hautD = T(145.5, 34);
		const mG = T(54.5, 60);
		const mD = T(145.5, 60);
		const flancG = `C${mG} 52 77 46.3 85C40 93 33.5 110 30.5 129.5`;
		const flancD = `C${mD} 148 77 153.7 85C160 93 166.5 110 169.5 129.5`;
		pFlancG.setAttribute('d', `M${hautG}${flancG}`);
		pFlancD.setAttribute('d', `M${hautD}${flancD}`);
		pCorps.setAttribute(
			'd',
			`M${hautG}C${T(54.5, 14)} ${T(76, 4)} ${T(100, 4)}C${T(124, 4)} ${T(145.5, 14)} ${hautD}${flancD}C160 149 150 164 139 177.5C128 190 115 202 100 213C85 202 72 190 61 177.5C50 164 40 149 30.5 129.5C33.5 110 40 93 46.3 85C52 77 ${mG} ${hautG}Z`
		);

		gAileG.setAttribute('transform', `rotate(${f(p.ag)} 54.5 49)`);
		gAileD.setAttribute('transform', `rotate(${f(-p.ad)} 145.5 49)`);

		// Visage : les traits glissent quand il tourne la tête.
		const special = Math.max(p.aEtoile, p.aCroix, p.aChevron, p.aSpirale);
		const base = Math.max(0, 1 - special * 1.4);
		const dxO = p.tourne * 5.5;
		const wG = p.gwG * (1 - 0.28 * Math.max(0, -p.tourne));
		const wD = p.gwD * (1 - 0.28 * Math.max(0, p.tourne));
		gOeilG.setAttribute('transform', `translate(${f(79.6 + dxO)} 38.9) rotate(${f(p.grG)})`);
		gOeilD.setAttribute('transform', `translate(${f(117.5 + dxO)} 38.9) rotate(${f(-p.grD)})`);
		pOeilG.setAttribute('d', oeil(p.ghG, p.gbG, wG));
		pOeilD.setAttribute('d', oeil(p.ghD, p.gbD, wD));
		pOeilG.style.opacity = pOeilD.style.opacity = f(base);
		const ouvG = Math.max(0, Math.min(1, (p.gbG - p.ghG) / 8));
		const ouvD = Math.max(0, Math.min(1, (p.gbD - p.ghD) / 8));
		const rp = Math.max(0, p.pup) * base;
		cPupG.setAttribute('r', f(rp * ouvG));
		cPupD.setAttribute('r', f(rp * ouvD));
		cPupG.setAttribute('cx', f(p.gx));
		cPupD.setAttribute('cx', f(p.gx));
		cPupG.setAttribute('cy', f((p.ghG + p.gbG) / 2 + p.gy * 0.7));
		cPupD.setAttribute('cy', f((p.ghD + p.gbD) / 2 + p.gy * 0.7));
		gSpecG.style.opacity = gSpecD.style.opacity = f(Math.min(1, special * 1.4));
		const eS = 0.55 + 0.45 * special;
		gSpecG.setAttribute('transform', `translate(${f(79.6 + dxO)} 37) scale(${f(eS)})`);
		gSpecD.setAttribute('transform', `translate(${f(117.5 + dxO)} 37) scale(${f(eS)})`);

		const bec = Math.max(0, Math.min(1.1, p.bec));
		gBec.setAttribute('transform', `translate(${f(p.tourne * 8)} 0) rotate(${f(p.becr)} 100 70)`);
		pBecBas.setAttribute('transform', `translate(0 ${f(bec * 9.5)})`);
		pBouche.setAttribute(
			'd',
			`M84.5 71Q100 79.6 115.5 71L${f(114.6)} ${f(73 + bec * 9.5)}Q100 ${f(81 + bec * 9.5)} ${f(85.4)} ${f(73 + bec * 9.5)}Z`
		);
		pBouche.style.opacity = f(Math.min(1, bec * 3));

		gPiedG.setAttribute('transform', `translate(0 ${f(-p.pg)}) rotate(${f(-p.pg * 2.2)} 84 226)`);
		gPiedD.setAttribute('transform', `translate(0 ${f(-p.pd)}) rotate(${f(p.pd * 2.2)} 116 226)`);
		if (eOmbre) {
			const e = Math.max(0.35, 1 + p.by / 40);
			eOmbre.setAttribute('rx', f(46 * e + glisse * 30));
			eOmbre.style.opacity = f(0.16 * e);
		}
		gEffets.setAttribute('transform', `translate(${f(tx)} ${f(p.ty + p.by)})`);
	}

	function image(dt: number) {
		if (!visible) return;
		horloge += dt;
		viserCible(dt);
		avancer(dt);
		// Les yeux spéciaux ne passent jamais sous zéro.
		Object.assign(sortie, pose);
		sortie.aEtoile = Math.max(0, pose.aEtoile);
		sortie.aCroix = Math.max(0, pose.aCroix);
		sortie.aChevron = Math.max(0, pose.aChevron);
		sortie.aSpirale = Math.max(0, pose.aSpirale);
		dessiner(sortie);
	}

	/** Version calme : la pose de l'humeur, sans boucle. */
	function dessinerFixe() {
		horloge = 0.8;
		viserCible(0);
		Object.assign(pose, cible);
		dessiner(pose);
	}

	onMount(() => {
		const obs = new IntersectionObserver((e) => (visible = e[0].isIntersecting), {
			rootMargin: '80px'
		});
		obs.observe(svg);
		return () => obs.disconnect();
	});

	$effect(() => {
		if (calme) {
			// Lecture des dépendances : la pose se met à jour quand l'humeur ou l'action change.
			void [humeur, action, sens, regard.x, regard.y, parle];
			dessinerFixe();
			return;
		}
		return abonner(image);
	});

	const etiquette = $derived(
		titre ?? `Pingu, ${NOM_HUMEUR[humeur]}${action !== 'repos' ? `, ${NOM_ACTION[action]}` : ''}`
	);
</script>

<svg
	bind:this={svg}
	class="pingu"
	class:efface={effets.includes('efface')}
	class:calme
	viewBox="-40 -44 280 284"
	width={taille * (280 / 284)}
	height={taille}
	role="img"
	aria-label={etiquette}
	style:--fond={fond}
>
	<defs>
		<linearGradient id="{uid}-d" gradientUnits="userSpaceOnUse" x1="50" y1="94" x2="116" y2="136">
			<stop offset="0" stop-color="#3352a0" />
			<stop offset="1" stop-color="#e73333" />
		</linearGradient>
	</defs>

	{#if ombre}
		<ellipse bind:this={eOmbre} class="ombre" cx="100" cy="231" rx="46" ry="5" />
	{/if}

	<g bind:this={gTout} stroke="url(#{uid}-d)" fill="none" stroke-linecap="round" stroke-linejoin="round">
		<g bind:this={gPiedG}>
			<path class="pied" d="M95 228.5H71.5C72.5 221.5 79 216.5 88 216.5" />
		</g>
		<g bind:this={gPiedD}>
			<path class="pied" d="M105 228.5H128.5C127.5 221.5 121 216.5 112 216.5" />
		</g>

		<path bind:this={pCorps} class="remplissage" stroke="none" />

		<g class="trait">
			<path bind:this={pFlancG} />
			<path bind:this={pFlancD} />
			<path d="M30.5 129.5C40 149 50 164 61 177.5C72 190 85 202 100 213C115 202 128 190 139 177.5C150 164 160 149 169.5 129.5" />
			<path d="M62 177C61 160 63 138 74 124C81 116 90 113.8 100 113.8C110 113.8 119 116 126 124C137 138 139 160 138 177" />
			<g bind:this={gAileG}>
				<path d="M54.5 49C40 52 26 57 15 63.5C16 88 22 112 30.5 129.5" />
				<path d="M61 90C65.5 104 64 120 58.5 132C55 140 51 147 46.5 153.5" />
			</g>
			<g bind:this={gAileD}>
				<path d="M145.5 49C160 52 174 57 185 63.5C184 88 178 112 169.5 129.5" />
				<path d="M139 90C134.5 104 136 120 141.5 132C145 140 149 147 153.5 153.5" />
			</g>
		</g>

		<g bind:this={gTete}>
			<path class="trait" d="M54.5 34C54.5 14 76 4 100 4C124 4 145.5 14 145.5 34" />

			<g bind:this={gOeilG} class="oeil">
				<path bind:this={pOeilG} />
				<circle bind:this={cPupG} class="pupille" r="0" />
			</g>
			<g bind:this={gOeilD} class="oeil">
				<path bind:this={pOeilD} />
				<circle bind:this={cPupD} class="pupille" r="0" />
			</g>

			<g bind:this={gSpecG} class="oeil special" opacity="0">
				{#if humeur === 'emerveille'}
					<path class="plein" d="M0-11C1.6-3.6 3.6-1.6 11 0C3.6 1.6 1.6 3.6 0 11C-1.6 3.6-3.6 1.6-11 0C-3.6-1.6-1.6-3.6 0-11Z" />
				{:else if humeur === 'panique'}
					<path d="M-7-7L6 0L-7 7" />
				{:else if humeur === 'etourdi'}
					<path class="spirale" d="M0 0C2.4-1.4 4 1.6 2 3.6C-0.8 6.4-5.4 3.6-5 -0.8C-4.4-6.4 2.8-9 7 -5C11 -1 9.4 6.6 4 9.4" />
				{:else}
					<path d="M-6-6L6 6M6-6L-6 6" />
				{/if}
			</g>
			<g bind:this={gSpecD} class="oeil special" opacity="0">
				{#if humeur === 'emerveille'}
					<path class="plein" d="M0-11C1.6-3.6 3.6-1.6 11 0C3.6 1.6 1.6 3.6 0 11C-1.6 3.6-3.6 1.6-11 0C-3.6-1.6-1.6-3.6 0-11Z" />
				{:else if humeur === 'panique'}
					<path d="M7-7L-6 0L7 7" />
				{:else if humeur === 'etourdi'}
					<path class="spirale" d="M0 0C-2.4-1.4-4 1.6-2 3.6C0.8 6.4 5.4 3.6 5 -0.8C4.4-6.4-2.8-9-7 -5C-11 -1-9.4 6.6-4 9.4" />
				{:else}
					<path d="M-6-6L6 6M6-6L-6 6" />
				{/if}
			</g>

			<g bind:this={gBec} class="bec">
				<path bind:this={pBouche} class="bouche" stroke="none" />
				<path fill="url(#{uid}-d)" d="M79.6 66.2L100 56L120.6 66.2Q100 81.8 79.6 66.2Z" />
				<path bind:this={pBecBas} fill="url(#{uid}-d)" d="M84.2 72.2Q100 80.2 115.6 72.2L100 86Z" />
			</g>
		</g>

		<g bind:this={gEffets} class="effets">
			{#if effets.includes('zzz')}
				<g class="zzz">
					<path d="M150 6h9l-9 10h9" />
					<path d="M166-10h7l-7 8h7" />
					<path d="M178-24h5l-5 6h5" />
				</g>
			{/if}
			{#if effets.includes('goutte')}
				<path class="goutte" d="M152 14C152 14 146 22 146 26.5A6 6 0 0 0 158 26.5C158 22 152 14 152 14Z" />
			{/if}
			{#if effets.includes('eclats')}
				<g class="eclats">
					<path d="M168 2v14M161 9h14" />
					<path d="M28-6v10M23-1h10" />
					<path d="M182 44v8M178 48h8" />
				</g>
			{/if}
			{#if effets.includes('exclam')}
				<g class="exclam">
					<path d="M100-34v17" />
					<path d="M100-7v.1" />
				</g>
			{/if}
			{#if effets.includes('interro')}
				<g class="interro">
					<path d="M150-18C150-26 162-27 162-19C162-13 155-13 155-6" />
					<path d="M155 2v.1" />
				</g>
			{/if}
			{#if effets.includes('larmes')}
				<g class="larmes">
					<path d="M72 46C72 46 68.5 51 68.5 53.6A3.5 3.5 0 0 0 75.5 53.6C75.5 51 72 46 72 46Z" />
					<path d="M126 46C126 46 122.5 51 122.5 53.6A3.5 3.5 0 0 0 129.5 53.6C129.5 51 126 46 126 46Z" />
				</g>
			{/if}
			{#if effets.includes('etoiles')}
				<g class="orbite">
					<g class="tourne">
						<path d="M-34 0l2.6 5.4 5.9.8-4.3 4.1 1 5.9L-34 13.4l-5.2 2.8 1-5.9-4.3-4.1 5.9-.8Z" />
						<path d="M30-6l2 4.2 4.6.6-3.3 3.2.8 4.6L30 4.4l-4.1 2.2.8-4.6-3.3-3.2 4.6-.6Z" />
						<path d="M0 22l1.6 3.3 3.6.5-2.6 2.5.6 3.6L0 30.2l-3.2 1.7.6-3.6-2.6-2.5 3.6-.5Z" />
					</g>
				</g>
			{/if}
			{#if effets.includes('souffle')}
				<g class="buee">
					<path d="M128 78C128 73 136 72 137 77C142 75 146 81 142 84.5C144 89 137 92 134 88.5C130 91 124 86 128 78Z" />
				</g>
			{/if}
		</g>
	</g>
</svg>

<style>
	.pingu {
		display: block;
		overflow: visible;
		flex: none;
	}
	.trait,
	.effets {
		stroke-width: 7;
	}
	.remplissage {
		fill: var(--fond, transparent);
	}
	.pied {
		stroke-width: 6;
		fill: var(--fond, transparent);
	}
	.oeil {
		stroke-width: 5.4;
	}
	.pupille {
		fill: #4a4f9a;
		stroke: none;
	}
	.special .plein {
		fill: #f2b25c;
		stroke: #f2b25c;
		stroke-width: 1.5;
	}
	.special .spirale {
		stroke-width: 3.6;
	}
	.bec path {
		stroke-width: 1.6;
	}
	.bec .bouche {
		fill: #2b1a36;
	}
	.ombre {
		fill: currentColor;
		opacity: 0.16;
	}

	.effets {
		stroke-width: 5;
	}
	.goutte,
	.larmes path {
		stroke: #6f8fe0;
		stroke-width: 3.4;
		fill: rgba(111, 143, 224, 0.25);
	}
	.goutte {
		animation: coule 1.5s ease-in infinite;
		transform-box: fill-box;
		transform-origin: 50% 0;
	}
	.larmes path {
		animation: pleure 1.9s ease-in infinite;
		transform-box: fill-box;
	}
	.larmes path:last-child {
		animation-delay: 0.8s;
	}
	.zzz path {
		stroke-width: 4;
		animation: ronfle 2.8s ease-in-out infinite;
		transform-box: fill-box;
		transform-origin: 0 100%;
	}
	.zzz path:nth-child(2) {
		animation-delay: 0.5s;
	}
	.zzz path:nth-child(3) {
		animation-delay: 1s;
	}
	.eclats path {
		stroke: #f2b25c;
		stroke-width: 3.6;
		animation: scintille 1.4s ease-in-out infinite;
		transform-box: fill-box;
		transform-origin: center;
	}
	.eclats path:nth-child(2) {
		animation-delay: 0.45s;
	}
	.eclats path:nth-child(3) {
		animation-delay: 0.9s;
	}
	.exclam,
	.interro {
		stroke-width: 6.5;
		animation: surgit 0.5s var(--ressort) both;
		transform-box: fill-box;
		transform-origin: 50% 100%;
	}
	.interro {
		animation: surgit 0.5s var(--ressort) both, hesite 2.2s ease-in-out 0.5s infinite;
	}
	.orbite {
		transform: translate(100px, -14px) scale(1, 0.38);
	}
	.tourne {
		stroke: #f2b25c;
		stroke-width: 3;
		animation: orbite 1.6s linear infinite;
	}
	.buee path {
		stroke: currentColor;
		stroke-width: 2.6;
		opacity: 0;
		animation: buee 2.6s ease-out infinite;
		transform-box: fill-box;
		transform-origin: 0 50%;
	}

	/* Le souvenir s'efface : le trait se défait. */
	.efface .trait path {
		stroke-dasharray: 9 7 2 7;
		animation: defait 1.1s linear infinite;
	}
	.efface {
		animation: vacille 2.6s steps(1) infinite;
	}

	@keyframes coule {
		0% {
			transform: translateY(-4px) scale(0.5);
			opacity: 0;
		}
		25% {
			opacity: 1;
			transform: none;
		}
		100% {
			transform: translateY(26px);
			opacity: 0;
		}
	}
	@keyframes pleure {
		0% {
			transform: scale(0.4);
			opacity: 0;
		}
		30% {
			transform: none;
			opacity: 1;
		}
		100% {
			transform: translateY(22px);
			opacity: 0;
		}
	}
	@keyframes ronfle {
		0% {
			transform: translate(-6px, 8px) scale(0.5);
			opacity: 0;
		}
		40% {
			opacity: 1;
		}
		100% {
			transform: translate(8px, -14px) scale(1.1);
			opacity: 0;
		}
	}
	@keyframes scintille {
		0%,
		100% {
			transform: scale(0.3) rotate(0deg);
			opacity: 0;
		}
		50% {
			transform: scale(1) rotate(45deg);
			opacity: 1;
		}
	}
	@keyframes surgit {
		from {
			transform: scale(0) translateY(10px);
			opacity: 0;
		}
	}
	@keyframes hesite {
		50% {
			transform: rotate(12deg);
		}
	}
	@keyframes orbite {
		to {
			transform: rotate(360deg);
		}
	}
	@keyframes buee {
		0% {
			transform: scale(0.3);
			opacity: 0;
		}
		30% {
			opacity: 0.7;
		}
		100% {
			transform: translate(22px, -8px) scale(1.5);
			opacity: 0;
		}
	}
	@keyframes defait {
		to {
			stroke-dashoffset: -25;
		}
	}
	@keyframes vacille {
		0%,
		100% {
			opacity: 1;
			transform: none;
		}
		7% {
			opacity: 0.35;
			transform: translateX(3px);
		}
		9% {
			opacity: 1;
			transform: none;
		}
		52% {
			opacity: 0.6;
			transform: translateX(-2px) skewX(-4deg);
		}
		55% {
			opacity: 1;
			transform: none;
		}
	}

	.calme :global(*),
	.calme {
		animation: none !important;
	}
	@media (prefers-reduced-motion: reduce) {
		.pingu,
		.pingu :global(*) {
			animation: none !important;
		}
		.buee path {
			opacity: 0;
		}
	}
</style>
