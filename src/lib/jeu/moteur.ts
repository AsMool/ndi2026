// Moteur du mini-jeu : Pingu marche, saute et se pose sur les éléments de la page.
// Tout est en coordonnées de document. Pas fixe à 120 Hz, aucune dépendance.

import type { ActionPingu } from '../types';

export interface EtatJoueur {
	/** Milieu des pieds, coordonnées de document. */
	x: number;
	y: number;
	vx: number;
	vy: number;
	auSol: boolean;
	sens: 1 | -1;
	action: ActionPingu;
	/** Élément sur lequel il se tient (null en l'air ou sur le bas du document). */
	sol: Element | null;
}

export interface Poisson {
	id: string;
	x: number;
	y: number;
	pris: boolean;
}

export interface OptionsMoteur {
	selecteur?: string;
	largeur?: number;
	hauteur?: number;
	/** À chaque image affichée. `dt` en secondes. */
	surImage?: (etat: EtatJoueur, dt: number) => void;
	/** `el` vaut null pour le bas du document. `vitesse` : vitesse verticale à l'impact, en px/s. */
	surAtterrissage?: (el: Element | null, vitesse: number) => void;
	surSaut?: () => void;
	surRebond?: (el: Element) => void;
	surPoisson?: (p: Poisson) => void;
	surReapparition?: () => void;
	surQuitter?: () => void;
	/** Identifiants déjà ramassés (sauvegarde). */
	poissonsPris?: string[];
}

export type ToucheJeu = 'gauche' | 'droite' | 'saut' | 'bas' | 'glisse';

export interface Moteur {
	/** Objet muté en place. */
	readonly etat: EtatJoueur;
	readonly poissons: Poisson[];
	readonly actif: boolean;
	/** Sans argument : sur la plateforme visible la plus proche du centre de l'écran. */
	demarrer(depuis?: { x: number; y: number }): void;
	arreter(): void;
	poser(x: number, y: number): void;
	appuyer(touche: ToucheJeu, enfonce: boolean): void;
	semerPoissons(): void;
	detruire(): void;
}

/** Réglages de physique. Distances en pixels, temps en secondes. */
export const REGLAGES = {
	gravite: 2200,
	/** La descente est plus lourde que la montée. */
	graviteChute: 1.35,
	/** Saut tenu : on flotte un peu près du sommet. */
	graviteSommet: 0.6,
	seuilSommet: 110,
	chuteMax: 1150,

	vitesseMarche: 170,
	vitesseCourse: 310,
	/** Temps de marche tenue avant d'atteindre la course. */
	tempsElan: 0.5,
	accelSol: 2200,
	frottementSol: 2400,
	accelAir: 1300,
	frottementAir: 220,
	accelGlace: 380,
	frottementGlace: 130,

	saut: 900,
	/** Relâcher pendant la montée multiplie la vitesse par ce facteur. */
	coupeSaut: 0.45,
	battement: 620,
	coyote: 0.09,
	tamponSaut: 0.11,
	rebond: 1150,
	rebondTenu: 1350,

	glisseMin: 430,
	glisseMax: 540,
	glisseGain: 1.3,
	frottementGlisse: 520,
	glisseFin: 80,
	glisseDuree: 1.1,
	glisseRepos: 0.2,
	/** Vitesse à partir de laquelle « bas » lance une glissade au lieu de traverser. */
	seuilGlisseBas: 200,
	tamponGlisse: 0.12,

	atterrit: 0.14,
	/** Marche tolérée entre deux plateformes voisines. */
	marche: 6,
	largeurMin: 24,

	/** Caméra : bande verticale (part de la hauteur d'écran) et raideur du suivi (1/s). */
	bandeHaut: 0.35,
	bandeBas: 0.6,
	bandeGauche: 0.25,
	bandeDroite: 0.75,
	suiviCamera: 8,
	pauseVisiteur: 1.2,
	horsEcran: 1.5,

	scan: 0.25,
	porteeScan: 1.5,
	hauteurPoisson: 36,
	ecartPoisson: 34,
	rayonPoisson: 14
} as const;

const PAS = 1 / 120;
const PAS_MAX = 12;

type TypeSol = 'sol' | 'rebond' | 'glace';

interface Plateforme {
	el: Element;
	type: TypeSol;
	x1: number;
	x2: number;
	y: number;
}

interface Ancre {
	el: Element;
	poisson: Poisson;
	rang: number;
	total: number;
}

const TOUCHES: Record<string, ToucheJeu> = {
	arrowleft: 'gauche',
	q: 'gauche',
	a: 'gauche',
	arrowright: 'droite',
	d: 'droite',
	arrowup: 'saut',
	' ': 'saut',
	z: 'saut',
	w: 'saut',
	arrowdown: 'bas',
	s: 'bas',
	shift: 'glisse'
};

const LISTE_TOUCHES: ToucheJeu[] = ['gauche', 'droite', 'saut', 'bas', 'glisse'];

function approche(v: number, cible: number, pas: number): number {
	return v < cible ? Math.min(cible, v + pas) : Math.max(cible, v - pas);
}

function borne(v: number, min: number, max: number): number {
	return v < min ? min : v > max ? max : v;
}

/** Générateur pseudo-aléatoire déterministe à partir d'une chaîne. */
function aleaDepuis(cle: string): () => number {
	let h = 2166136261;
	for (let i = 0; i < cle.length; i++) {
		h ^= cle.charCodeAt(i);
		h = Math.imul(h, 16777619);
	}
	let a = h >>> 0;
	return () => {
		a = (a + 0x6d2b79f5) | 0;
		let t = Math.imul(a ^ (a >>> 15), 1 | a);
		t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
		return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
	};
}

function enSaisie(cible: EventTarget | null): boolean {
	if (!(cible instanceof HTMLElement)) return false;
	const nom = cible.tagName;
	return nom === 'INPUT' || nom === 'TEXTAREA' || nom === 'SELECT' || cible.isContentEditable;
}

function estVisible(el: Element): boolean {
	if ((el as HTMLElement).offsetParent === null) return false;
	const style = getComputedStyle(el);
	if (style.visibility === 'hidden' || style.visibility === 'collapse') return false;
	if (parseFloat(style.opacity) < 0.02) return false;
	// Quand le navigateur sait le dire, on tient aussi compte des ancêtres transparents.
	if (typeof el.checkVisibility === 'function') {
		return el.checkVisibility({ opacityProperty: true, visibilityProperty: true });
	}
	return true;
}

function typeDe(el: Element): TypeSol {
	const t = el.getAttribute('data-sol');
	return t === 'rebond' || t === 'glace' ? t : 'sol';
}

export function creerMoteur(options: OptionsMoteur = {}): Moteur {
	const R = REGLAGES;
	const selecteur = options.selecteur ?? '[data-sol]';
	const largeur = options.largeur ?? 44;
	const hauteur = options.hauteur ?? 52;
	const demi = largeur / 2;
	/** Demi-largeur d'appui : un peu moins que le corps, pour ne pas tenir sur un pixel. */
	const pied = largeur * 0.36;

	const etat: EtatJoueur = {
		x: 0,
		y: 0,
		vx: 0,
		vy: 0,
		auSol: false,
		sens: 1,
		action: 'repos',
		sol: null
	};
	const poissons: Poisson[] = [];
	const ancres = new Map<Element, Ancre[]>();
	const pris = new Set<string>(options.poissonsPris ?? []);

	let actif = false;
	let raf = 0;
	let dernier = 0;
	let accumulateur = 0;

	// Simulation : position courante (jx, jy) et position du pas précédent (ax, ay).
	let jx = 0;
	let jy = 0;
	let ax = 0;
	let ay = 0;
	let vx = 0;
	let vy = 0;
	let auSol = false;
	let surFond = false;
	let solP: Plateforme | null = null;
	let sens: 1 | -1 = 1;

	let tCoyote = 1;
	let tTampon = 0;
	let appuiFrais = false;
	let sautEnCours = false;
	let rebondEnCours = false;
	let battementDispo = true;
	let tAtterri = 0;
	let elan = 0;
	let dirElan = 0;
	let priorite = 1;

	let glisse = false;
	let tGlisse = 0;
	let reposGlisse = 0;
	let tTamponGlisse = 0;
	let demandeBas = false;
	let tIgnore = 0;
	let ignoreY = 0;

	// Monde
	let plateformes: Plateforme[] = [];
	let docL = 0;
	let docH = 0;
	let largeurFigee = false;
	let vw = 0;
	let vh = 0;
	let prochainScan = 0;
	let dernierScan = 0;
	let recalerPoissons = false;

	// Caméra
	let camX = 0;
	let camY = 0;
	let poseX = 0;
	let poseY = 0;
	let pauseCam = 0;
	let mainVisiteur = false;
	let tDehors = 0;

	// Entrées
	const clavier = new Set<string>();
	const manuel: Record<ToucheJeu, boolean> = {
		gauche: false,
		droite: false,
		saut: false,
		bas: false,
		glisse: false
	};
	const entree: Record<ToucheJeu, boolean> = { ...manuel };

	// ───────────────────────── Monde ─────────────────────────

	function mesurer() {
		vw = window.innerWidth;
		vh = window.innerHeight;
		// Une page qui cache son débordement horizontal ne se parcourt pas de côté : le jeu non plus.
		const cache = (el: Element) => {
			const o = getComputedStyle(el).overflowX;
			return o === 'hidden' || o === 'clip';
		};
		largeurFigee = cache(document.documentElement) || cache(document.body);
	}

	function placerPoisson(a: Ancre, x1: number, x2: number, y: number) {
		const ecart = Math.min(R.ecartPoisson, (x2 - x1) / (a.total + 1));
		a.poisson.x = (x1 + x2) / 2 + (a.rang - (a.total - 1) / 2) * ecart;
		a.poisson.y = y - R.hauteurPoisson;
	}

	/** Relève les plateformes proches de `refY`. Une seule passe de lecture, aucune écriture. */
	function scanner(refY: number = jy) {
		const maintenant = performance.now();
		dernierScan = maintenant;
		prochainScan = maintenant + R.scan * 1000;

		const sx = window.scrollX;
		const sy = window.scrollY;
		const racine = document.documentElement;
		docL = largeurFigee ? racine.clientWidth : Math.max(racine.scrollWidth, racine.clientWidth);
		docH = Math.max(racine.scrollHeight, racine.clientHeight);

		const portee = R.porteeScan * vh;
		const liste: Plateforme[] = [];
		let nouveauSol: Plateforme | null = null;
		const tout = recalerPoissons;
		recalerPoissons = false;

		for (const el of document.querySelectorAll(selecteur)) {
			const r = el.getBoundingClientRect();
			if (r.width < R.largeurMin) continue;
			const y = r.top + sy;
			const proche = Math.abs(y - refY) <= portee;
			if (!proche && !tout) continue;
			const x1 = r.left + sx;
			const x2 = r.right + sx;

			const accroches = ancres.get(el);
			if (accroches) for (const a of accroches) placerPoisson(a, x1, x2, y);

			if (!proche || !estVisible(el)) continue;
			const p: Plateforme = { el, type: typeDe(el), x1, x2, y };
			liste.push(p);
			if (solP && solP.el === el) nouveauSol = p;
		}
		plateformes = liste;

		// Le sol a pu bouger (mise en page) ou disparaître : on suit ou on tombe.
		if (auSol) {
			if (solP) {
				if (nouveauSol) {
					jx += nouveauSol.x1 - solP.x1;
					ax = jx;
					solP = nouveauSol;
					jy = ay = nouveauSol.y;
				} else {
					solP = null;
					auSol = false;
					tCoyote = 1;
				}
			} else if (surFond) {
				jy = ay = docH;
			}
		}
	}

	/** Plateforme entièrement visible la plus proche du centre de l'écran. */
	function plateformeVisible(): { p: Plateforme; x: number } | null {
		const sx = window.scrollX;
		const sy = window.scrollY;
		const cx = sx + vw / 2;
		const cy = sy + vh / 2;
		scanner(cy);
		let meilleur: { p: Plateforme; x: number } | null = null;
		let distance = Infinity;
		for (const p of plateformes) {
			if (p.y < sy + hauteur + 8 || p.y > sy + vh - 8) continue;
			if (p.x2 < sx + largeur || p.x1 > sx + vw - largeur) continue;
			const x =
				p.x2 - p.x1 > largeur ? borne(cx, p.x1 + demi, p.x2 - demi) : (p.x1 + p.x2) / 2;
			// On évite de réapparaître sur un trampoline.
			const d = Math.hypot(x - cx, p.y - cy) + (p.type === 'rebond' ? 1e6 : 0);
			if (d < distance) {
				distance = d;
				meilleur = { p, x };
			}
		}
		return meilleur;
	}

	// ───────────────────────── Joueur ─────────────────────────

	function remettreAZero(x: number, y: number) {
		jx = ax = x;
		jy = ay = y;
		vx = vy = 0;
		auSol = false;
		surFond = false;
		solP = null;
		tCoyote = 1;
		tTampon = 0;
		appuiFrais = false;
		sautEnCours = false;
		rebondEnCours = false;
		battementDispo = true;
		tAtterri = 0;
		elan = 0;
		glisse = false;
		tGlisse = 0;
		reposGlisse = 0;
		tTamponGlisse = 0;
		demandeBas = false;
		tIgnore = 0;
		tDehors = 0;
		mainVisiteur = false;
		pauseCam = 0;
	}

	/** Place le joueur debout sur une plateforme visible, ou le lâche au centre de l'écran. */
	function apparaitre() {
		const choix = plateformeVisible();
		if (choix) {
			remettreAZero(choix.x, choix.p.y);
			auSol = true;
			solP = choix.p;
		} else {
			remettreAZero(
				borne(window.scrollX + vw / 2, demi, Math.max(demi, docL - demi)),
				window.scrollY + vh * 0.35
			);
		}
		publier(1);
	}

	function poser(x: number, y: number) {
		remettreAZero(x, y);
		if (actif) scanner();
		publier(1);
	}

	function contact(p: Plateforme | null, impact: number) {
		jy = p ? p.y : docH;
		if (p && p.type === 'rebond') {
			vy = -(entree.saut ? R.rebondTenu : R.rebond);
			auSol = false;
			surFond = false;
			solP = null;
			tCoyote = 1;
			sautEnCours = false;
			rebondEnCours = true;
			battementDispo = true;
			glisse = false;
			options.surRebond?.(p.el);
			return;
		}
		const enLAir = !auSol;
		auSol = true;
		solP = p;
		surFond = !p;
		vy = 0;
		battementDispo = true;
		rebondEnCours = false;
		sautEnCours = false;
		if (enLAir) {
			tAtterri = R.atterrit;
			options.surAtterrissage?.(p ? p.el : null, impact);
		}
	}

	function quitterLeSol(coyote: boolean) {
		auSol = false;
		surFond = false;
		solP = null;
		tCoyote = coyote ? 0 : 1;
		if (glisse) {
			glisse = false;
			reposGlisse = R.glisseRepos;
		}
	}

	function lancerGlisse(dir: number) {
		glisse = true;
		tGlisse = 0;
		tTamponGlisse = 0;
		if (Math.abs(vx) > 20) sens = vx > 0 ? 1 : -1;
		else if (dir !== 0) sens = dir > 0 ? 1 : -1;
		vx = sens * borne(Math.abs(vx) * R.glisseGain, R.glisseMin, R.glisseMax);
	}

	function ramasser() {
		if (poissons.length === 0) return;
		const haut = jy - hauteur + demi;
		const bas = jy - demi;
		const r = demi + R.rayonPoisson;
		for (const p of poissons) {
			if (p.pris) continue;
			const dx = p.x - jx;
			if (dx > r || dx < -r) continue;
			const dy = p.y - (p.y < haut ? haut : p.y > bas ? bas : p.y);
			if (dx * dx + dy * dy > r * r) continue;
			p.pris = true;
			pris.add(p.id);
			options.surPoisson?.(p);
		}
	}

	/** Un pas de simulation de durée fixe. */
	function pas(dt: number) {
		ax = jx;
		ay = jy;

		let dir = (entree.droite ? 1 : 0) - (entree.gauche ? 1 : 0);
		if (entree.droite && entree.gauche) dir = priorite;
		const glace = auSol && solP !== null && solP.type === 'glace';

		tTampon -= dt;
		tTamponGlisse -= dt;
		tAtterri -= dt;
		tIgnore -= dt;
		reposGlisse -= dt;
		if (!auSol) tCoyote += dt;

		// Bas : glissade si on court, sinon on passe à travers la plateforme.
		if (demandeBas) {
			demandeBas = false;
			if (auSol) {
				if (!glisse && Math.abs(vx) > R.seuilGlisseBas && reposGlisse <= 0) {
					lancerGlisse(dir);
				} else if (solP) {
					ignoreY = jy + 12;
					tIgnore = 0.25;
					jy += 1;
					ay = jy;
					quitterLeSol(false);
					vy = 120;
				}
			}
		}
		if (auSol && !glisse && tTamponGlisse > 0 && reposGlisse <= 0) lancerGlisse(dir);

		// Déplacement horizontal
		if (glisse) {
			tGlisse += dt;
			let f = glace ? R.frottementGlace : R.frottementGlisse;
			if (dir !== 0 && dir !== sens) f *= 2.5;
			vx = approche(vx, 0, f * dt);
			if (Math.abs(vx) < R.glisseFin || tGlisse > R.glisseDuree) {
				glisse = false;
				reposGlisse = R.glisseRepos;
			}
		} else {
			const frottement = auSol
				? glace
					? R.frottementGlace
					: R.frottementSol
				: R.frottementAir;
			if (dir !== 0) {
				if (dir !== dirElan) {
					elan = 0;
					dirElan = dir;
				}
				sens = dir > 0 ? 1 : -1;
				if (vx * dir > R.vitesseMarche * 0.8) elan = Math.min(1, elan + dt / R.tempsElan);
				const vmax = R.vitesseMarche + (R.vitesseCourse - R.vitesseMarche) * elan;
				if (vx * dir > vmax) {
					// Plus vite que la course (sortie de glissade) : on laisse l'élan s'user.
					vx = approche(vx, dir * vmax, frottement * dt);
				} else {
					let a = auSol ? (glace ? R.accelGlace : R.accelSol) : R.accelAir;
					if (vx * dir < 0) a += frottement * 0.6;
					vx = approche(vx, dir * vmax, a * dt);
				}
			} else {
				elan = 0;
				dirElan = 0;
				vx = approche(vx, 0, frottement * dt);
			}
		}

		// Saut : au sol, juste après un bord (coyote), ou un battement d'ailes en l'air.
		if (tTampon > 0) {
			if (auSol || tCoyote <= R.coyote) {
				tTampon = 0;
				quitterLeSol(false);
				reposGlisse = 0;
				vy = -R.saut;
				sautEnCours = true;
				rebondEnCours = false;
				options.surSaut?.();
			} else if (appuiFrais && battementDispo) {
				tTampon = 0;
				battementDispo = false;
				sautEnCours = false;
				rebondEnCours = false;
				vy = -R.battement;
				options.surSaut?.();
			}
		}
		appuiFrais = false;

		// Saut à hauteur variable : relâcher coupe la montée.
		if (sautEnCours) {
			if (vy >= 0) sautEnCours = false;
			else if (!entree.saut) {
				vy *= R.coupeSaut;
				sautEnCours = false;
			}
		}

		// Gravité
		if (!auSol) {
			let g: number = R.gravite;
			if (entree.saut && Math.abs(vy) < R.seuilSommet) g *= R.graviteSommet;
			else if (vy > 0) g *= R.graviteChute;
			vy = Math.min(R.chuteMax, vy + g * dt);
		}

		// Murs du document
		jx += vx * dt;
		const droite = Math.max(demi, docL - demi);
		if (jx < demi) {
			jx = demi;
			if (vx < 0) vx = 0;
		} else if (jx > droite) {
			jx = droite;
			if (vx > 0) vx = 0;
		}

		if (auSol) {
			if (solP) {
				jy = solP.y;
				if (jx + pied <= solP.x1 || jx - pied >= solP.x2) {
					// Bord atteint : une plateforme voisine à peu près au même niveau, sinon le vide.
					let voisin: Plateforme | null = null;
					for (const p of plateformes) {
						if (p === solP || Math.abs(p.y - jy) > R.marche) continue;
						if (jx + pied <= p.x1 || jx - pied >= p.x2) continue;
						if (!voisin || p.y < voisin.y) voisin = p;
					}
					if (voisin) contact(voisin, 0);
					else if (docH - jy <= R.marche && docH >= jy) contact(null, 0);
					else quitterLeSol(true);
				}
			} else {
				jy = docH;
			}
		} else {
			jy += vy * dt;
			if (vy >= 0) {
				// Sens unique : on ne se pose que si les pieds viennent de franchir le bord supérieur.
				let cible: Plateforme | null = null;
				for (const p of plateformes) {
					if (p.y < ay - 0.01 || p.y > jy) continue;
					if (jx + pied <= p.x1 || jx - pied >= p.x2) continue;
					if (tIgnore > 0 && p.y <= ignoreY) continue;
					if (!cible || p.y < cible.y) cible = p;
				}
				if (cible) contact(cible, vy);
				else if (jy >= docH) contact(null, vy);
			}
		}

		ramasser();
	}

	/** Recopie la simulation dans l'état public, interpolée entre deux pas. */
	function publier(alpha: number) {
		etat.x = ax + (jx - ax) * alpha;
		etat.y = ay + (jy - ay) * alpha;
		etat.vx = vx;
		etat.vy = vy;
		etat.auSol = auSol;
		etat.sens = sens;
		etat.sol = solP ? solP.el : null;

		let action: ActionPingu;
		if (glisse) action = 'glisse';
		else if (!auSol) action = vy < 0 ? (rebondEnCours ? 'rebond' : 'saut') : 'chute';
		else if (tAtterri > 0) action = 'atterrit';
		else {
			const v = Math.abs(vx);
			action =
				v > (R.vitesseMarche + R.vitesseCourse) / 2 ? 'court' : v > 12 ? 'marche' : 'repos';
		}
		etat.action = action;
	}

	// ───────────────────────── Caméra ─────────────────────────

	function reapparaitre() {
		apparaitre();
		camX = poseX = window.scrollX;
		camY = poseY = window.scrollY;
		options.surReapparition?.();
	}

	function camera(dt: number, t: number) {
		const sx = window.scrollX;
		const sy = window.scrollY;

		// Défilement venu d'ailleurs (molette, barre, clavier, ancre) : le visiteur a la main.
		if (Math.abs(sy - poseY) > 2 || Math.abs(sx - poseX) > 2) {
			pauseCam = t + R.pauseVisiteur * 1000;
			mainVisiteur = true;
		}

		const dehors =
			etat.y < sy ||
			etat.y - hauteur > sy + vh ||
			etat.x + demi < sx ||
			etat.x - demi > sx + vw;
		tDehors = dehors ? tDehors + dt : 0;

		if (tDehors > R.horsEcran || jy > docH + 40) {
			reapparaitre();
			return;
		}

		if (mainVisiteur) {
			camX = poseX = sx;
			camY = poseY = sy;
			// On ne ramène pas la page de force : si le joueur est hors champ, c'est lui qui viendra.
			if (t >= pauseCam && !dehors) mainVisiteur = false;
			return;
		}

		const milieu = etat.y - hauteur / 2;
		let cibleY = camY;
		if (milieu - camY < vh * R.bandeHaut) cibleY = milieu - vh * R.bandeHaut;
		else if (milieu - camY > vh * R.bandeBas) cibleY = milieu - vh * R.bandeBas;
		cibleY = borne(cibleY, 0, Math.max(0, docH - vh));

		let cibleX = camX;
		if (docL > vw + 1) {
			if (etat.x - camX < vw * R.bandeGauche) cibleX = etat.x - vw * R.bandeGauche;
			else if (etat.x - camX > vw * R.bandeDroite) cibleX = etat.x - vw * R.bandeDroite;
			cibleX = borne(cibleX, 0, docL - vw);
		}

		const k = 1 - Math.exp(-dt * R.suiviCamera);
		camY += (cibleY - camY) * k;
		camX += (cibleX - camX) * k;
		if (Math.abs(cibleY - camY) < 0.3) camY = cibleY;
		if (Math.abs(cibleX - camX) < 0.3) camX = cibleX;

		if (Math.abs(camY - sy) >= 0.5 || Math.abs(camX - sx) >= 0.5) {
			// « instant » : la page peut avoir un défilement doux en CSS, on fait le nôtre.
			window.scrollTo({ left: camX, top: camY, behavior: 'instant' });
			poseX = window.scrollX;
			poseY = window.scrollY;
		} else {
			poseX = sx;
			poseY = sy;
		}
	}

	// ───────────────────────── Boucle ─────────────────────────

	function image(t: number) {
		if (!actif) return;
		raf = requestAnimationFrame(image);

		const dt = borne((t - dernier) / 1000, 0, 0.1);
		dernier = t;
		if (t >= prochainScan) scanner();

		accumulateur += dt;
		let n = 0;
		while (accumulateur >= PAS && n < PAS_MAX && actif) {
			pas(PAS);
			accumulateur -= PAS;
			n++;
		}
		if (n === PAS_MAX) accumulateur = 0;
		if (!actif) return;

		publier(accumulateur / PAS);
		camera(dt, t);
		options.surImage?.(etat, dt);
	}

	// ───────────────────────── Entrées ─────────────────────────

	function majEntree(touche: ToucheJeu) {
		let valeur = manuel[touche];
		if (!valeur) {
			for (const cle of clavier) {
				if (TOUCHES[cle] === touche) {
					valeur = true;
					break;
				}
			}
		}
		if (valeur === entree[touche]) return;
		entree[touche] = valeur;
		if (!valeur) return;
		// Front montant
		if (touche === 'saut') {
			tTampon = R.tamponSaut;
			appuiFrais = true;
		} else if (touche === 'bas') demandeBas = true;
		else if (touche === 'glisse') tTamponGlisse = R.tamponGlisse;
		else priorite = touche === 'gauche' ? -1 : 1;
	}

	function surTouche(e: KeyboardEvent) {
		const enfonce = e.type === 'keydown';
		const cle = e.key.toLowerCase();
		const saisie = enSaisie(e.target);
		if (enfonce) {
			if (saisie) return;
			if (cle === 'escape') {
				options.surQuitter?.();
				return;
			}
			if (e.ctrlKey || e.metaKey || e.altKey) return;
		}
		const touche = TOUCHES[cle];
		if (!touche) return;
		// Espace et flèches ne doivent ni faire défiler la page ni activer un bouton.
		if (!saisie && (cle === ' ' || cle.startsWith('arrow'))) e.preventDefault();
		if (enfonce) {
			if (e.repeat) return;
			clavier.add(cle);
		} else {
			clavier.delete(cle);
		}
		majEntree(touche);
	}

	function relacherClavier() {
		clavier.clear();
		for (const t of LISTE_TOUCHES) majEntree(t);
	}

	function surVisibilite() {
		if (document.hidden) relacherClavier();
	}

	function surDefilement() {
		// Les rectangles sont en coordonnées de document : un scan un peu avancé suffit.
		prochainScan = Math.min(prochainScan, dernierScan + 100);
	}

	function surMolette() {
		pauseCam = performance.now() + R.pauseVisiteur * 1000;
		mainVisiteur = true;
	}

	function surRedimension() {
		mesurer();
		recalerPoissons = true;
		prochainScan = 0;
	}

	// ───────────────────────── API ─────────────────────────

	function demarrer(depuis?: { x: number; y: number }) {
		if (typeof window === 'undefined') return;
		if (actif) {
			if (depuis) poser(depuis.x, depuis.y);
			return;
		}
		actif = true;
		mesurer();
		camX = poseX = window.scrollX;
		camY = poseY = window.scrollY;

		window.addEventListener('keydown', surTouche);
		window.addEventListener('keyup', surTouche);
		window.addEventListener('blur', relacherClavier);
		window.addEventListener('scroll', surDefilement, { passive: true });
		window.addEventListener('wheel', surMolette, { passive: true });
		window.addEventListener('resize', surRedimension);
		document.addEventListener('visibilitychange', surVisibilite);

		if (depuis) poser(depuis.x, depuis.y);
		else apparaitre();

		accumulateur = 0;
		dernier = performance.now();
		raf = requestAnimationFrame(image);
	}

	function arreter() {
		if (!actif) return;
		actif = false;
		cancelAnimationFrame(raf);
		window.removeEventListener('keydown', surTouche);
		window.removeEventListener('keyup', surTouche);
		window.removeEventListener('blur', relacherClavier);
		window.removeEventListener('scroll', surDefilement);
		window.removeEventListener('wheel', surMolette);
		window.removeEventListener('resize', surRedimension);
		document.removeEventListener('visibilitychange', surVisibilite);

		clavier.clear();
		for (const t of LISTE_TOUCHES) {
			manuel[t] = false;
			entree[t] = false;
		}
		tTampon = 0;
		tTamponGlisse = 0;
		demandeBas = false;
		appuiFrais = false;
		plateformes = [];
		solP = null;
		etat.sol = null;
	}

	function appuyer(touche: ToucheJeu, enfonce: boolean) {
		if (!actif) return;
		manuel[touche] = enfonce;
		majEntree(touche);
	}

	function semerPoissons() {
		if (typeof document === 'undefined') return;
		const sx = window.scrollX;
		const sy = window.scrollY;
		poissons.length = 0;
		ancres.clear();
		let index = 0;
		for (const el of document.querySelectorAll(selecteur)) {
			// La graine vient de l'id, sinon du rang dans le document : mêmes poissons à chaque visite.
			const cle = el.id || `sol${index}`;
			index++;
			const alea = aleaDepuis(cle);
			if (alea() >= 1 / 3) continue;
			const total = 1 + Math.floor(alea() * 3);
			const r = el.getBoundingClientRect();
			if (r.width < R.largeurMin || !estVisible(el)) continue;
			const accroches: Ancre[] = [];
			for (let rang = 0; rang < total; rang++) {
				const id = `${cle}-${rang}`;
				const poisson: Poisson = { id, x: 0, y: 0, pris: pris.has(id) };
				const a: Ancre = { el, poisson, rang, total };
				placerPoisson(a, r.left + sx, r.right + sx, r.top + sy);
				accroches.push(a);
				poissons.push(poisson);
			}
			ancres.set(el, accroches);
		}
	}

	function detruire() {
		arreter();
		poissons.length = 0;
		ancres.clear();
	}

	return {
		etat,
		poissons,
		get actif() {
			return actif;
		},
		demarrer,
		arreter,
		poser,
		appuyer,
		semerPoissons,
		detruire
	};
}
