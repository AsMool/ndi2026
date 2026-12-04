<script lang="ts">
	import { soignerTexte } from '../typo';
	// Pingu sur la page. Seul, il vit sur le bord des éléments pendant qu'on lit.
	// Quand le visiteur le prend (touche J, clic sur lui), la page devient son terrain de jeu.
	import { untrack } from 'svelte';
	import { basculerJeu } from '../commandes';
	import { enquete } from '../enquete.svelte';
	import { visite } from '../etat.svelte';
	import { abonner } from '../horloge';
	import Manette from '../jeu/Manette.svelte';
	import { creerMoteur, type EtatJoueur, type Moteur, type Poisson } from '../jeu/moteur';
	import { NOM_HUMEUR } from '../pingu/humeurs';
	import Pingu, { SOL_PINGU } from '../pingu/Pingu.svelte';
	import { son } from '../son/moteur';
	import type { ActionPingu, EreId, Humeur } from '../types';
	import { PENSEES, pensee, tirer } from './compagnon/pensees';
	import { adopter, chercher, suivre, type Perchoir } from './compagnon/perchoirs';

	/** Secondes sans geste du visiteur avant que Pingu s'ennuie, puis s'endorme. */
	const ENNUI = 28;
	const DORT = 58;
	/** Hauteurs d'écran avalées en une demi-seconde qui lui donnent le tournis, puis la panique. */
	const TOURNIS = 1.5;
	const PANIQUE = 5;

	// Chaque salle a son caractère. À partir de 2027 il regrette, puis il oublie.
	const PALETTES: Record<EreId, Humeur[]> = {
		e2006: ['content', 'rit', 'malicieux'],
		e2010: ['malicieux', 'content', 'curieux'],
		e2014: ['emerveille', 'content', 'curieux'],
		e2018: ['fatigue', 'curieux', 'froid'],
		e2022: ['content', 'curieux', 'malicieux'],
		e2027: ['nostalgique', 'emerveille', 'nostalgique', 'triste'],
		e2034: ['doute', 'nostalgique', 'oubli'],
		e2042: ['oubli', 'doute', 'oubli']
	};
	// Souvenir de la salle réparé : la mémoire lui revient, il ne s'efface plus.
	const RETROUVE: Humeur[] = ['nostalgique', 'emerveille', 'content'];
	const APRES: Humeur[] = ['content', 'rit', 'fier'];

	const uid = $props.id();

	let couche = $state<HTMLElement>();
	let porteur = $state<HTMLElement>();
	let pingu = $state<ReturnType<typeof Pingu>>();

	let largeurEcran = $state(1440);
	const taille = $derived(largeurEcran >= 1000 ? 84 : largeurEcran >= 640 ? 72 : 58);
	/** Le corps dessiné est plus étroit que la boîte du dessin. */
	const corps = $derived({ largeur: Math.round(taille * 0.42), hauteur: Math.round(taille * 0.78) });
	const reserveHaut = $derived(largeurEcran >= 1000 ? 64 : 104);

	let action = $state<ActionPingu>('repos');
	let sens = $state<1 | -1>(1);
	let regard = $state({ x: 0, y: 0 });
	let humeurSalle = $state<Humeur>('content');
	let humeurLoupe = $state<Humeur>('curieux');
	let breve = $state<Humeur | null>(null);
	/** 0 éveillé, 1 il s'ennuie, 2 il dort. */
	let sommeil = $state<0 | 1 | 2>(0);
	let surAbimee = $state(false);
	let present = $state(false);

	let texteBulle = $state('');
	let bulleVisible = $state(false);
	let bulleAGauche = $state(false);

	let moteur = $state.raw<Moteur | null>(null);
	let poissons = $state.raw<Poisson[]>([]);
	let decalage = $state({ x: 0, y: 0 });
	let annonce = $state('');

	const prisTotal = $derived(poissons.reduce((n, p) => n + (p.pris ? 1 : 0), 0));

	const humeur = $derived<Humeur>(
		visite.humeurForcee ??
			breve ??
			(visite.jeu
				? humeurSalle
				: sommeil === 2
					? 'dort'
					: sommeil === 1
						? 'ennui'
						: visite.loupe
							? humeurLoupe
							: surAbimee
								? 'inquiet'
								: humeurSalle)
	);

	// ───────────── État hors réactivité : écrit à chaque image ─────────────

	/** Milieu des pieds, en coordonnées de document. */
	let px = 0;
	let py = 0;
	let mode: 'absent' | 'pose' | 'vol' = 'absent';
	let perchoir: Perchoir | null = null;
	/** Position le long du perchoir, depuis son bord gauche. */
	let rel = 0;
	let cibleMarche: number | null = null;
	let court = false;
	let glisseVers: number | null = null;

	interface Vol {
		x0: number;
		y0: number;
		x1: number;
		y1: number;
		/** Hauteur de la cloche au-dessus de la ligne droite. */
		h: number;
		duree: number;
		t: number;
		tombe: boolean;
		/** Il quitte l'écran par le bas. */
		sortie: boolean;
	}
	let vol: Vol | null = null;

	let tPause = 1.5;
	let tAtterri = 0;
	let tHumeur = 10;
	let iHumeur = 0;
	let tPensee = 6;
	let tDepart = 18;
	let tGresille = 3;
	let tTic = 0;
	let tRegard = 0;
	let tReessai = 0;
	let tInactif = 0;
	let tDefilCalme = 1;
	let tTournis = 0;
	let parcouru = 0;
	let dernierSy = 0;
	let mx = -1;
	let my = -1;

	let minuterieBreve: ReturnType<typeof setTimeout> | undefined;
	let minuterieBulle: ReturnType<typeof setTimeout> | undefined;
	let debutBulle = 0;

	const borne = (v: number, min: number, max: number) => (v < min ? min : v > max ? max : v);
	const insecable = soignerTexte;

	function poserAction(a: ActionPingu) {
		if (a !== action) action = a;
	}

	function poserSens(s: 1 | -1) {
		if (s !== sens) sens = s;
	}

	function dessiner() {
		if (porteur) porteur.style.transform = `translate3d(${(px - decalage.x).toFixed(1)}px, ${(py - decalage.y).toFixed(1)}px, 0)`;
	}

	function emouvoir(h: Humeur, ms: number) {
		breve = h;
		clearTimeout(minuterieBreve);
		minuterieBreve = setTimeout(() => (breve = null), ms);
	}

	/** Une pensée écrite à la main au-dessus de sa tête. `priorite` : elle peut couper la précédente. */
	function penser(texte: string | null, ms = 4800, priorite = false) {
		if (!texte || visite.calme || !present) return;
		const maintenant = performance.now();
		if (!priorite && bulleVisible && maintenant - debutBulle < 3000) return;
		debutBulle = maintenant;
		// Trop près du haut, la bulle passerait sous la barre.
		if (py - scrollY - corps.hauteur - 70 < reserveHaut) return;
		texteBulle = insecable(texte);
		bulleAGauche = px - scrollX > innerWidth * 0.5;
		bulleVisible = true;
		clearTimeout(minuterieBulle);
		minuterieBulle = setTimeout(() => (bulleVisible = false), ms);
	}

	function palette(): Humeur[] {
		if (visite.revele) return APRES;
		const e = visite.ere;
		if ((e === 'e2034' || e === 'e2042') && !enquete.active(e)) return RETROUVE;
		return PALETTES[e];
	}

	function estAbime(p: Perchoir | null): boolean {
		if (!p?.oeuvre || !p.ere) return false;
		return enquete.active(p.ere as EreId)?.oeuvre === p.oeuvre;
	}

	// ───────────── Vie autonome ─────────────

	function lancerVol(x0: number, y0: number, x1: number, y1: number, tombe: boolean, sortie = false) {
		const distance = Math.hypot(x1 - x0, y1 - y0);
		vol = {
			x0,
			y0,
			x1,
			y1,
			h: tombe ? 0 : 34 + Math.min(110, distance * 0.22),
			duree: tombe ? borne(Math.sqrt(Math.abs(y1 - y0) / 1300), 0.32, 0.85) : borne(0.4 + distance / 1000, 0.46, 1),
			t: 0,
			tombe,
			sortie
		};
		mode = 'vol';
		px = x0;
		py = y0;
		cibleMarche = null;
		surAbimee = false;
		bulleVisible = false;
		present = true;
		if (Math.abs(x1 - x0) > 4) poserSens(x1 > x0 ? 1 : -1);
		poserAction(tombe ? 'chute' : 'saut');
		if (!tombe) son.jouer('saut', { volume: 0.3 });
	}

	function avancerVol(dt: number) {
		const v = vol;
		if (!v) return;
		v.t += dt;
		const s = Math.min(1, v.t / v.duree);
		px = v.x0 + (v.x1 - v.x0) * s;
		if (v.tombe) {
			py = v.y0 + (v.y1 - v.y0) * s * s;
		} else {
			py = v.y0 + (v.y1 - v.y0) * s - 4 * v.h * s * (1 - s);
			poserAction(v.y1 - v.y0 - 4 * v.h * (1 - 2 * s) < 0 ? 'saut' : 'chute');
		}
		if (s < 1) return;

		vol = null;
		if (v.sortie) {
			present = false;
			mode = 'absent';
			perchoir = null;
			return;
		}
		mode = 'pose';
		if (perchoir) {
			if (suivre(perchoir) !== null) py = perchoir.y;
			rel = px - perchoir.x1;
			surAbimee = estAbime(perchoir);
			tGresille = 0.5;
		}
		tAtterri = 0.24;
		tPause = 1.2 + Math.random() * 2;
		poserAction('atterrit');
		son.jouer('atterrit', { volume: v.tombe ? 0.5 : 0.3 });
		if (v.tombe) pingu?.geste('secoue');
	}

	/** Change de perchoir. `spontane` : par envie, pas parce que l'ancien a quitté l'écran. */
	function demenager(spontane: boolean) {
		const cible = chercher({
			...corps,
			reserveHaut,
			eviter: perchoir?.el,
			abimee: enquete.active(visite.ere)?.oeuvre || null
		});
		const sy = scrollY;
		const vh = innerHeight;
		const visible = present && py - sy > reserveHaut * 0.5 && py - corps.hauteur - sy < vh;

		if (!cible || (spontane && cible.el === perchoir?.el)) {
			if (spontane) return;
			if (!visible) {
				present = false;
				mode = 'absent';
				perchoir = null;
			} else if (!perchoir) {
				// Plus rien sous ses pattes et nulle part où aller : il tombe hors de l'écran.
				lancerVol(px, py, px, Math.min(sy + vh + taille, document.documentElement.scrollHeight), true, true);
			}
			return;
		}

		let x0 = px;
		let y0 = py;
		let tombe = false;
		if (!visible) {
			// Il arrive du côté où on l'a laissé : par le haut s'il était au-dessus, par le bas sinon.
			const duHaut = !present || py < sy + vh / 2 || sy + vh + taille > document.documentElement.scrollHeight;
			x0 = cible.x + (Math.random() - 0.5) * (duHaut ? 50 : 200);
			y0 = duHaut ? sy - 10 : sy + vh + taille;
			tombe = duHaut;
		}

		// Longue traversée : il touche le bord un peu avant et finit sur le ventre.
		let x1 = cible.x;
		glisseVers = null;
		const dx = cible.x - x0;
		if (!tombe && Math.abs(dx) > 280) {
			const avant = cible.x - Math.sign(dx) * 86;
			const demi = corps.largeur / 2;
			if (avant > cible.x1 + demi && avant < cible.x2 - demi) {
				x1 = avant;
				glisseVers = cible.x;
			}
		}
		perchoir = cible;
		lancerVol(x0, y0, x1, cible.y, tombe);
	}

	function gresiller() {
		const p = perchoir;
		if (p?.oeuvre && p.ere && enquete.poser(p.oeuvre, p.ere as EreId)) {
			son.jouer('glitch', { volume: 0.35 });
			pingu?.geste('frisson');
		} else {
			surAbimee = false;
		}
	}

	function vivre(dt: number) {
		if (tAtterri > 0) {
			tAtterri -= dt;
			if (tAtterri > 0) return;
			if (glisseVers === null) poserAction('repos');
		}
		const p = perchoir;
		if (!p) return;

		if (glisseVers !== null) {
			const d = glisseVers - (p.x1 + rel);
			const pas = Math.min(Math.abs(d), Math.max(70, Math.abs(d) * 5) * dt);
			poserAction('glisse');
			rel += Math.sign(d) * pas;
			px = p.x1 + rel;
			if (Math.abs(d) - pas < 1) {
				glisseVers = null;
				poserAction('repos');
				tPause = 1.4;
			}
			return;
		}

		if (sommeil) {
			cibleMarche = null;
			poserAction('repos');
			return;
		}

		tHumeur -= dt;
		if (tHumeur <= 0) {
			const choix = palette();
			iHumeur = (iHumeur + 1) % choix.length;
			humeurSalle = choix[iHumeur];
			tHumeur = 9 + Math.random() * 7;
		}

		tPensee -= dt;
		if (tPensee <= 0) {
			tPensee = 11 + Math.random() * 9;
			if (surAbimee && Math.random() < 0.6) penser(tirer(PENSEES.abimee));
			else if (visite.loupe && Math.random() < 0.5) penser(tirer(PENSEES.loupe));
			else penser(pensee(visite.ere, visite.saisie));
		}

		if (surAbimee) {
			tGresille -= dt;
			if (tGresille <= 0) {
				tGresille = 5 + Math.random() * 4;
				gresiller();
			}
		}

		tDepart -= dt;
		if (tDepart <= 0 && !bulleVisible) {
			tDepart = 16 + Math.random() * 14;
			demenager(true);
			if (mode !== 'pose') return;
		}

		if (cibleMarche !== null) {
			const d = cibleMarche - (p.x1 + rel);
			const pas = Math.min(Math.abs(d), (court ? 150 : 46) * dt);
			rel += Math.sign(d) * pas;
			px = p.x1 + rel;
			if (Math.abs(d) - pas < 0.5) {
				cibleMarche = null;
				poserAction('repos');
				tPause = 1.8 + Math.random() * 4.5;
			}
		} else {
			tPause -= dt;
			if (tPause > 0) return;
			const but = p.zone[0] + Math.random() * (p.zone[1] - p.zone[0]);
			const d = but - px;
			if (Math.abs(d) < 14) {
				tPause = 1.5 + Math.random() * 2;
				return;
			}
			cibleMarche = but;
			court = Math.abs(d) > 100 && Math.random() < 0.5;
			poserSens(d > 0 ? 1 : -1);
			poserAction(court ? 'court' : 'marche');
		}
	}

	function mesurerOrigine() {
		if (!couche) return;
		const o = couche.getBoundingClientRect();
		const x = Math.round(o.left + scrollX);
		const y = Math.round(o.top + scrollY);
		if (x !== decalage.x || y !== decalage.y) decalage = { x, y };
	}

	/** Quatre fois par seconde : le perchoir a-t-il bougé, Pingu est-il encore à l'écran ? */
	function tic() {
		mesurerOrigine();
		if (mode === 'vol') return;
		if (mode === 'pose' && perchoir) {
			const dx = suivre(perchoir);
			if (dx === null) {
				perchoir = null;
			} else {
				if (cibleMarche !== null) cibleMarche += dx;
				if (glisseVers !== null) glisseVers += dx;
				px = perchoir.x1 + rel;
				py = perchoir.y;
			}
		}
		const sy = scrollY;
		const enVue =
			mode === 'pose' &&
			perchoir !== null &&
			py - corps.hauteur - sy >= reserveHaut - 6 &&
			py - sy <= innerHeight - 6;
		if (enVue) return;
		// Tant que la page file, il ne court pas après : il attend qu'elle se pose.
		if (tDefilCalme < 0.3) return;
		if (mode === 'absent') {
			tReessai -= 0.25;
			if (tReessai > 0) return;
			tReessai = 0.75;
		}
		demenager(false);
	}

	function suivreRegard() {
		let x = 0;
		let y = 0;
		if (mx >= 0) {
			x = borne((mx - (px - scrollX)) / 320, -1, 1);
			y = borne((my - (py - scrollY - corps.hauteur * 0.7)) / 260, -1, 1);
		}
		if (Math.abs(x - regard.x) > 0.05 || Math.abs(y - regard.y) > 0.05) regard = { x, y };
	}

	function image(dt: number) {
		// Défilement : chemin parcouru sur la dernière demi-seconde, pour le tournis,
		// et temps écoulé depuis que la page s'est posée.
		const sy = scrollY;
		const pas = Math.abs(sy - dernierSy);
		dernierSy = sy;
		parcouru = parcouru * Math.exp(-dt / 0.5) + pas;
		tDefilCalme = pas > 0.5 ? 0 : tDefilCalme + dt;
		tTournis -= dt;
		if (parcouru > TOURNIS * innerHeight && tTournis <= 0) {
			tTournis = 5;
			emouvoir(parcouru > PANIQUE * innerHeight ? 'panique' : 'etourdi', 2800);
			setTimeout(() => penser(tirer(PENSEES.vertige)), 1300);
		}

		tInactif += dt;
		const s = tInactif > DORT ? 2 : tInactif > ENNUI ? 1 : 0;
		if (s !== sommeil) {
			sommeil = s;
			if (s === 1) penser(tirer(PENSEES.ennui));
			if (s === 2) bulleVisible = false;
		}

		tTic -= dt;
		if (tTic <= 0) {
			tTic = 0.25;
			tic();
		}
		tRegard -= dt;
		if (tRegard <= 0) {
			tRegard = 0.1;
			suivreRegard();
		}

		if (mode === 'vol') avancerVol(dt);
		else if (mode === 'pose') vivre(dt);
		dessiner();
	}

	/** Le visiteur a bougé. S'il dormait, Pingu sursaute. */
	function reveiller() {
		tInactif = 0;
		if (sommeil === 2) {
			emouvoir('surpris', 1700);
			pingu?.geste('sursaut');
			setTimeout(() => penser(tirer(PENSEES.reveil)), 900);
		}
		if (sommeil) sommeil = 0;
	}

	function surPointeur(e: PointerEvent) {
		if (e.pointerType === 'mouse') {
			mx = e.clientX;
			my = e.clientY;
		}
		reveiller();
	}

	$effect(() => {
		if (visite.phase !== 'musee' || visite.calme || visite.jeu) return;
		tInactif = 0;
		tTic = 0;
		dernierSy = scrollY;
		const arreter = abonner(image);
		const passif = { passive: true } as const;
		addEventListener('pointermove', surPointeur, passif);
		addEventListener('pointerdown', reveiller, passif);
		addEventListener('keydown', reveiller, passif);
		addEventListener('scroll', reveiller, passif);
		return () => {
			arreter();
			removeEventListener('pointermove', surPointeur);
			removeEventListener('pointerdown', reveiller);
			removeEventListener('keydown', reveiller);
			removeEventListener('scroll', reveiller);
		};
	});

	$effect(() => {
		const mesure = () => (largeurEcran = innerWidth);
		mesure();
		addEventListener('resize', mesure);
		return () => removeEventListener('resize', mesure);
	});

	// ───────────── Ce qui se passe dans le musée ─────────────

	// La salle change, ou son souvenir vient d'être réparé : il change de caractère tout de suite.
	$effect(() => {
		const choix = palette();
		untrack(() => {
			iHumeur = 0;
			humeurSalle = choix[0];
			tHumeur = 9 + Math.random() * 6;
			if (surAbimee && !estAbime(perchoir)) surAbimee = false;
		});
	});

	let reparationVue = 0;
	$effect(() => {
		const r = enquete.dernierRepare;
		if (!r || r.n === reparationVue) return;
		reparationVue = r.n;
		untrack(() => {
			pingu?.geste('bond');
			if (surAbimee && !estAbime(perchoir)) surAbimee = false;
			penser(tirer(PENSEES.repare), 4800, true);
		});
	});

	$effect(() => {
		if (!visite.loupe) return;
		humeurLoupe = 'curieux';
		const m = setTimeout(() => (humeurLoupe = 'concentre'), 5000);
		const p = setTimeout(() => penser(tirer(PENSEES.loupe)), 1300);
		return () => {
			clearTimeout(m);
			clearTimeout(p);
		};
	});

	let reveleVu = false;
	$effect(() => {
		if (!visite.revele || reveleVu) return;
		reveleVu = true;
		untrack(() => emouvoir('emu', 8000));
		const p = setTimeout(() => penser(tirer(PENSEES.revele), 6000), 8200);
		return () => clearTimeout(p);
	});

	// Version calme : il quitte son perchoir. S'il revient, ce sera en tombant du haut.
	$effect(() => {
		if (!visite.calme) return;
		untrack(() => {
			mode = 'absent';
			perchoir = null;
			vol = null;
			present = false;
			bulleVisible = false;
			surAbimee = false;
			sommeil = 0;
			if (!visite.jeu) action = 'repos';
		});
	});

	// ───────────── Jeu ─────────────

	let tPas = 0;
	let rattrapage = 0;
	let tReleve = 0;
	let empreinte = 0;
	let serie = 0;
	let dernierPoisson = 0;
	let dernierGresil = 0;
	const senties = new Set<string>();

	function copierPoissons(m: Moteur) {
		poissons = m.poissons.map((p) => ({ ...p }));
		empreinte = m.poissons.reduce((n, p) => n + p.x + p.y, 0);
	}

	function surImage(e: EtatJoueur, dt: number, m: Moteur) {
		px = e.x;
		// Parti des lettres d'un titre, il rejoint le haut de la boîte en douceur plutôt que d'un coup.
		rattrapage *= Math.exp(-dt * 14);
		if (rattrapage < 0.5) rattrapage = 0;
		py = e.y + rattrapage;
		dessiner();
		poserAction(e.action);
		poserSens(e.sens);

		if (e.auSol && (e.action === 'marche' || e.action === 'court')) {
			tPas -= dt;
			if (tPas <= 0) {
				tPas = e.action === 'court' ? 0.17 : 0.27;
				son.jouer('pas', { volume: 0.6, pan: borne(((px - scrollX) / innerWidth) * 2 - 1, -1, 1) });
			}
		} else {
			tPas = 0.06;
		}

		// La mise en page bouge (fiches qui s'ouvrent, polices) : les poissons suivent leur élément.
		tReleve -= dt;
		if (tReleve <= 0) {
			tReleve = 0.5;
			mesurerOrigine();
			// La bulle suit le côté où il reste de la place.
			if (bulleVisible) bulleAGauche = px - scrollX > innerWidth * 0.5;
			if (m.poissons.reduce((n, p) => n + p.x + p.y, 0) !== empreinte) copierPoissons(m);
		}
	}

	function surAtterrissage(el: Element | null, vitesse: number) {
		if (vitesse > 80) son.jouer('atterrit', { volume: borne(vitesse / 900, 0.3, 1.4) });
		if (!(el instanceof HTMLElement)) return;
		const ere = el.closest<HTMLElement>('[data-ere]')?.dataset.ere as EreId | undefined;
		if (!ere) return;
		const anomalie = enquete.active(ere);
		if (!anomalie) return;
		const oeuvre = el.closest<HTMLElement>('[data-oeuvre]')?.dataset.oeuvre ?? '';
		const maintenant = performance.now();
		// Un souvenir abîmé qui touche toute la salle ne grésille pas à chaque pas.
		if (!anomalie.oeuvre && maintenant - dernierGresil < 6000) return;
		if (!enquete.poser(oeuvre, ere)) return;
		dernierGresil = maintenant;
		son.jouer('glitch');
		emouvoir('inquiet', 2800);
		pingu?.geste('frisson');
		const cle = anomalie.oeuvre || `salle-${ere}`;
		if (senties.has(cle)) return;
		senties.add(cle);
		enquete.dire(
			anomalie.oeuvre
				? 'Pingu le sent : quelque chose cloche sur cette fiche.'
				: 'Pingu le sent : quelque chose cloche dans cette salle.',
			'doute'
		);
		penser(tirer(PENSEES.abimee), 3600, true);
	}

	function surPoisson(p: Poisson) {
		const maintenant = performance.now();
		serie = maintenant - dernierPoisson < 2500 ? serie + 1 : 0;
		dernierPoisson = maintenant;
		son.jouer('poisson', { hauteur: serie % 8 });
		poissons = poissons.map((q) => (q.id === p.id ? { ...q, pris: true } : q));
		if (!visite.poissons.includes(p.id)) {
			visite.poissons = [...visite.poissons, p.id];
			visite.sauver();
		}
	}

	function demarrerJeu(): Moteur {
		const m: Moteur = creerMoteur({
			largeur: corps.largeur,
			hauteur: corps.hauteur,
			poissonsPris: visite.poissons,
			surImage: (e, dt) => surImage(e, dt, m),
			surSaut: () => son.jouer('saut'),
			surAtterrissage,
			surRebond: () => son.jouer('rebond'),
			surPoisson,
			surReapparition: () => {
				emouvoir('surpris', 1400);
				pingu?.geste('secoue');
			},
			surQuitter: () => basculerJeu(false)
		});
		m.semerPoissons();
		copierPoissons(m);
		mesurerOrigine();

		const sy = scrollY;
		const enVue = !visite.calme && present && py - corps.hauteur - sy > 0 && py - sy < innerHeight;
		// Il part de là où il est. S'il n'est pas à l'écran, le moteur choisit un élément visible.
		// Le moteur ne connaît que les boîtes : posé sur les lettres d'un titre, il repart du haut de la boîte.
		rattrapage = 0;
		if (enVue) {
			rattrapage = mode === 'pose' && perchoir ? perchoir.retraitY : 0;
			m.demarrer({ x: px, y: py - rattrapage - 2 });
		} else {
			m.demarrer();
		}

		vol = null;
		glisseVers = null;
		cibleMarche = null;
		bulleVisible = false;
		surAbimee = false;
		sommeil = 0;
		present = true;
		px = m.etat.x;
		py = m.etat.y + rattrapage;
		dessiner();
		moteur = m;
		annonce =
			'Jeu lancé. Flèches gauche et droite pour marcher, Espace pour sauter, flèche bas pour descendre, Échap pour quitter.';
		setTimeout(() => penser(tirer(PENSEES.jeu), 3200), 700);
		return m;
	}

	function arreterJeu(m: Moteur) {
		const e = m.etat;
		const sol = e.auSol && e.sol instanceof HTMLElement ? e.sol : null;
		px = e.x;
		py = e.y;
		rattrapage = 0;
		m.detruire();
		moteur = null;
		poissons = [];
		annonce = 'Jeu quitté. Pingu reprend sa visite.';
		bulleVisible = false;
		if (visite.calme) {
			action = 'repos';
			return;
		}
		// Il reprend sa vie là où le visiteur l'a laissé : sur son élément, ou en sautant vers le plus proche.
		perchoir = sol ? adopter(sol, px, corps.largeur) : null;
		mode = 'pose';
		tPause = 2;
		tDepart = 14 + Math.random() * 10;
		tPensee = 5;
		if (perchoir) {
			rel = px - perchoir.x1;
			surAbimee = estAbime(perchoir);
			poserAction('repos');
		} else {
			tDefilCalme = 1;
			demenager(false);
		}
	}

	$effect(() => {
		if (visite.phase !== 'musee' || !visite.jeu) return;
		const m = untrack(demarrerJeu);
		return () => untrack(() => arreterJeu(m));
	});

	// Prise pour les essais automatisés.
	$effect(() => {
		if (!import.meta.env.DEV) return;
		const w = window as unknown as Record<string, unknown>;
		w.__pingu = {
			etat: () => ({ x: px, y: py, mode, humeur, action, sommeil, surAbimee, present, sol: perchoir?.el ?? null }),
			inactif: (s: number) => (tInactif = s),
			moteur: () => moteur
		};
		return () => {
			delete w.__pingu;
		};
	});
</script>

{#if visite.phase === 'musee'}
	<div
		class="couche"
		class:calme={visite.calme}
		class:jeu={visite.jeu}
		bind:this={couche}
		style:--corps-l="{corps.largeur}px"
		style:--corps-h="{corps.hauteur}px"
		style:--cible-l="{Math.max(44, corps.largeur + 10)}px"
		style:--cible-h="{Math.max(44, corps.hauteur)}px"
	>
		<svg class="reserve" width="0" height="0" aria-hidden="true">
			<defs>
				<linearGradient id="{uid}-trait" x1="0" y1="0" x2="1" y2="1">
					<stop offset="0" stop-color="#3352a0" />
					<stop offset="1" stop-color="#e73333" />
				</linearGradient>
				<symbol id="{uid}-poisson" viewBox="0 0 30 20">
					<path
						class="arete"
						stroke="url(#{uid}-trait)"
						d="M3 10C7 3.5 15.5 3 21 10C15.5 17 7 16.5 3 10ZM21 10L27.5 4.5V15.5Z"
					/>
					<circle cx="8.6" cy="8.6" r="1.4" fill="#3352a0" />
				</symbol>
			</defs>
		</svg>

		{#if visite.jeu}
			<div class="banc" aria-hidden="true">
				{#each poissons as p (p.id)}
					<svg class="poisson" class:pris={p.pris} style:left="{p.x - decalage.x}px" style:top="{p.y - decalage.y}px">
						<use href="#{uid}-poisson" />
					</svg>
				{/each}
			</div>
		{/if}

		<div class="porteur" class:present bind:this={porteur}>
			<p class="bulle" class:visible={bulleVisible} class:a-gauche={bulleAGauche} aria-hidden="true">{texteBulle}</p>
			<button
				type="button"
				class="pingu"
				data-pingu
				aria-label="Jouer avec Pingu"
				aria-pressed={visite.jeu}
				aria-describedby="{uid}-humeur"
				onclick={() => basculerJeu()}
				onpointerenter={(e) => e.pointerType === 'mouse' && !visite.jeu && !sommeil && pingu?.geste('salue')}
			>
				<span class="dessin" style:bottom="{-(1 - SOL_PINGU) * taille}px">
					<Pingu
						bind:this={pingu}
						{humeur}
						{action}
						{sens}
						{regard}
						{taille}
						calme={visite.calme}
						fond="var(--banquise)"
					/>
				</span>
			</button>
			<span class="hors-ecran" id="{uid}-humeur">Humeur de Pingu : {NOM_HUMEUR[humeur]}</span>
		</div>
	</div>

	<p class="hors-ecran" role="status">{annonce}</p>

	{#if visite.jeu}
		<div class="aide">
			<p class="touches" aria-hidden="true">
				<kbd>←</kbd><kbd>→</kbd> marcher <span class="point">·</span> <kbd>Espace</kbd> sauter
				<span class="point">·</span> <kbd>↓</kbd> descendre <span class="point">·</span> <kbd>Échap</kbd> quitter
			</p>
			<p class="compte">
				<svg viewBox="0 0 30 20" width="24" height="16" aria-hidden="true"><use href="#{uid}-poisson" /></svg>
				<span aria-hidden="true">{prisTotal} <span class="total">/ {poissons.length}</span></span>
				<span class="hors-ecran">{prisTotal} poissons ramassés sur {poissons.length}</span>
			</p>
			<button type="button" class="quitter" onclick={() => basculerJeu(false)}>Quitter<span class="hors-ecran"> le jeu</span></button>
		</div>
		{#if moteur}
			<Manette {moteur} />
		{/if}
	{/if}
{/if}

<style>
	/* Une couche posée sur le document entier : Pingu défile avec la page, comme s'il y était dessiné. */
	.couche {
		position: absolute;
		z-index: 30;
		top: 0;
		left: 0;
		width: 0;
		height: 0;
		pointer-events: none;
	}

	.reserve {
		position: absolute;
	}

	.porteur {
		position: absolute;
		top: 0;
		left: 0;
		width: 0;
		height: 0;
		visibility: hidden;
		will-change: transform;
	}

	.porteur.present {
		visibility: visible;
	}

	/* Version calme : posé dans le coin, sans promenade. En jeu, il retrouve la page. */
	.couche.calme:not(.jeu) .porteur {
		position: fixed;
		top: auto;
		left: calc(0.9rem + var(--cible-l) / 2 + env(safe-area-inset-left, 0px));
		bottom: calc(0.9rem + env(safe-area-inset-bottom, 0px));
		visibility: visible;
		transform: none !important;
	}

	.pingu {
		position: absolute;
		left: calc(var(--cible-l) / -2);
		bottom: 0;
		width: var(--cible-l);
		height: var(--cible-h);
		padding: 0;
		border: 0;
		border-radius: 45% 45% 30% 30%;
		background: none;
		pointer-events: auto;
		touch-action: manipulation;
		-webkit-tap-highlight-color: transparent;
	}

	.dessin {
		position: absolute;
		left: 50%;
		width: max-content;
		transform: translateX(-50%);
		pointer-events: none;
	}

	.dessin :global(svg) {
		max-width: none;
	}

	/* La pensée de Pingu : écrite à la main, sur le fond plein de sa couche pour tenir sur toutes les salles. */
	.bulle {
		position: absolute;
		left: -0.9rem;
		bottom: calc(var(--corps-h) + 1.1rem);
		width: max-content;
		max-width: min(15rem, 62vw);
		padding: 0.42rem 0.75rem 0.36rem;
		background: var(--nuit);
		color: var(--banquise);
		border: 1.5px solid var(--banquise);
		border-radius: 15px 17px 16px 5px;
		font-family: var(--f-main);
		font-size: 1rem;
		line-height: 1.25;
		opacity: 0;
		transform: translateY(8px) scale(0.5) rotate(-1.5deg);
		transform-origin: 1rem 100%;
		transition:
			transform 0.22s ease-in,
			opacity 0.18s;
	}

	.bulle.visible {
		opacity: 1;
		transform: rotate(-1.5deg);
		transition:
			transform 0.6s var(--ressort),
			opacity 0.12s;
	}

	/* Deux ronds qui montent de sa tête : il pense, il ne parle pas. */
	.bulle::before,
	.bulle::after {
		content: '';
		position: absolute;
		left: 0.75rem;
		bottom: -0.62rem;
		width: 0.42rem;
		height: 0.42rem;
		background: var(--nuit);
		border: 1.5px solid var(--banquise);
		border-radius: 50%;
	}

	.bulle::after {
		left: 0.5rem;
		bottom: -1.02rem;
		width: 0.24rem;
		height: 0.24rem;
	}

	.bulle.a-gauche {
		left: auto;
		right: -0.9rem;
		border-radius: 17px 15px 5px 16px;
		transform: translateY(8px) scale(0.5) rotate(1.5deg);
		transform-origin: calc(100% - 1rem) 100%;
	}

	.bulle.a-gauche.visible {
		transform: rotate(1.5deg);
	}

	.bulle.a-gauche::before {
		left: auto;
		right: 0.75rem;
	}

	.bulle.a-gauche::after {
		left: auto;
		right: 0.5rem;
	}

	/* Poissons : le trait de Pingu, pas une pastille. */
	.poisson {
		position: absolute;
		width: 30px;
		max-width: none;
		height: 20px;
		margin: -10px 0 0 -15px;
		overflow: visible;
		transition:
			transform 0.45s var(--ressort),
			opacity 0.3s 0.1s;
	}

	.poisson:nth-child(3n + 1) {
		transform: rotate(-9deg);
	}

	.poisson:nth-child(3n + 2) {
		transform: scaleX(-1) rotate(-6deg);
	}

	.poisson.pris {
		opacity: 0;
		transform: translateY(-22px) scale(1.5) rotate(18deg);
	}

	.arete {
		fill: var(--banquise);
		stroke-width: 2.2;
		stroke-linejoin: round;
		stroke-linecap: round;
	}

	/* Bandelette d'aide : la couche de Pingu, en bas, au milieu. */
	.aide {
		position: fixed;
		z-index: 30;
		left: 50%;
		bottom: calc(0.9rem + env(safe-area-inset-bottom, 0px));
		transform: translateX(-50%);
		display: flex;
		align-items: center;
		gap: 1rem;
		padding: 0.25rem 0.3rem 0.25rem 0.9rem;
		background: var(--nuit);
		color: var(--banquise);
		border: 1px solid color-mix(in srgb, var(--banquise) 24%, var(--nuit));
		border-radius: 0.6rem 0.6rem 0.6rem 0.2rem;
		font-family: var(--f-guide);
		font-size: 0.875rem;
		line-height: 1.2;
		white-space: nowrap;
	}

	.touches {
		display: flex;
		align-items: center;
		gap: 0.35rem;
	}

	.point {
		margin: 0 0.15rem;
		color: color-mix(in srgb, var(--banquise) 55%, var(--nuit));
	}

	kbd {
		min-width: 1.5rem;
		padding: 0.1rem 0.35rem;
		border: 1px solid color-mix(in srgb, var(--banquise) 45%, var(--nuit));
		border-bottom-width: 2px;
		border-radius: 4px;
		font: inherit;
		font-size: 0.8125rem;
		text-align: center;
	}

	.compte {
		display: flex;
		align-items: center;
		gap: 0.4rem;
		font-variant-numeric: tabular-nums;
	}

	.quitter {
		min-height: 2.75rem;
		padding: 0 0.9rem;
		border: 1px solid color-mix(in srgb, var(--banquise) 45%, var(--nuit));
		border-radius: 0.4rem 0.4rem 0.4rem 0.1rem;
		background: transparent;
		font-weight: 700;
	}

	.quitter:hover {
		background: var(--banquise);
		color: var(--encre);
	}

	/* Au doigt, la manette remplace les touches : la bandelette se glisse entre ses boutons. */
	@media (any-pointer: coarse), (max-width: 760px) {
		.touches {
			display: none;
		}
	}

	@media (any-pointer: coarse) {
		.aide {
			bottom: calc(var(--manette-bas, 16px) + 3px + env(safe-area-inset-bottom, 0px));
			gap: 0.5rem;
			padding-left: 0.6rem;
		}
	}

	/* Petit écran tactile : deux boutons à gauche, un à droite. Le milieu libre est décalé d'autant. */
	@media (any-pointer: coarse) and (max-width: 520px) {
		.aide {
			left: calc(50% + 34px);
		}

		.total {
			display: none;
		}

		.quitter {
			padding: 0 0.7rem;
		}
	}

	.couche.calme .bulle,
	.couche.calme .poisson {
		transition: opacity 0.15s;
	}

	@media (prefers-reduced-motion: reduce) {
		.bulle,
		.poisson {
			transition: opacity 0.15s;
		}
	}
</style>
