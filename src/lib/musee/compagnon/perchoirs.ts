// Où Pingu peut se tenir quand il vit seul : le bord supérieur des éléments [data-sol] visibles.
// Tout est en coordonnées de document, comme le moteur du jeu.

export interface Perchoir {
	el: HTMLElement;
	/** Bord utile. Pour un titre, c'est le haut des lettres de sa première ligne, pas sa boîte. */
	x1: number;
	x2: number;
	y: number;
	/** Écarts entre ce bord et la boîte de l'élément, pour le suivre quand la page bouge. */
	retraitG: number;
	retraitD: number;
	retraitY: number;
	/** Point d'arrivée. */
	x: number;
	/** Portion du bord où il se promène : près d'une extrémité, pour ne pas passer devant le texte. */
	zone: [number, number];
	/** Œuvre et salle qui contiennent l'élément. */
	oeuvre: string | null;
	ere: string | null;
}

export interface Recherche {
	/** Largeur et hauteur du corps de Pingu. */
	largeur: number;
	hauteur: number;
	/** Hauteur occupée en haut de l'écran par la barre (et le rail sur petit écran). */
	reserveHaut: number;
	eviter?: Element | null;
	/** Œuvre abîmée de la salle : elle l'attire. */
	abimee?: string | null;
}

/** Bord utile d'un élément, en coordonnées d'écran. `fixe` : pas de promenade (lettres géantes). */
interface Bord {
	g: number;
	d: number;
	yG: number;
	yD: number;
	fixe: boolean;
}

const INTERACTIF = 'a, button, input, textarea, select, label, summary, [role="button"], [role="switch"]';

let plage: Range | undefined;
let toile: CanvasRenderingContext2D | null | undefined;
const hauteurs = new Map<string, number>();

function estVisible(el: HTMLElement): boolean {
	if (!el.isConnected || el.offsetParent === null) return false;
	if (typeof el.checkVisibility === 'function') {
		return el.checkVisibility({ opacityProperty: true, visibilityProperty: true });
	}
	return true;
}

function situer(el: HTMLElement) {
	return {
		oeuvre: el.closest<HTMLElement>('[data-oeuvre]')?.dataset.oeuvre ?? null,
		ere: el.closest<HTMLElement>('[data-ere]')?.dataset.ere ?? null
	};
}

/** Distance entre le haut de la ligne et le haut réel d'une lettre, mesurée dans sa police. */
function videAuDessus(lettre: string, parent: Element): number {
	const s = getComputedStyle(parent);
	const police = `${s.fontStyle} ${s.fontWeight} ${s.fontSize} ${s.fontFamily}`;
	const cle = police + lettre;
	let v = hauteurs.get(cle);
	if (v === undefined) {
		toile ??= document.createElement('canvas').getContext('2d');
		if (!toile) return 0;
		toile.font = police;
		const m = toile.measureText(lettre);
		v = Math.max(0, m.fontBoundingBoxAscent - m.actualBoundingBoxAscent);
		hauteurs.set(cle, v);
	}
	return v;
}

/** Première ligne d'un titre : il se pose sur les lettres, là où il y a de l'encre. */
function bordDeTitre(el: HTMLElement): Bord | null {
	plage ??= document.createRange();
	const marcheur = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
	type Lettre = { r: DOMRect; lettre: string; parent: Element };
	let premier = null as Lettre | null;
	let dernier = null as Lettre | null;
	lignes: for (let n = marcheur.nextNode(); n; n = marcheur.nextNode()) {
		const parent = n.parentElement;
		const texte = n.nodeValue ?? '';
		if (!parent || parent.closest('.hors-ecran')) continue;
		for (let i = 0; i < texte.length && i < 90; i++) {
			// Lettres et chiffres seulement : posé sur un point final, il aurait les pattes dans la ligne.
			if (!/[\p{L}\p{N}]/u.test(texte[i])) continue;
			plage.setStart(n, i);
			plage.setEnd(n, i + 1);
			const r = plage.getBoundingClientRect();
			if (r.width < 1) continue;
			if (premier && r.top > premier.r.top + premier.r.height * 0.5) break lignes;
			dernier = { r, lettre: texte[i], parent };
			premier ??= dernier;
		}
	}
	if (!premier || !dernier) return null;
	return {
		g: premier.r.left,
		d: dernier.r.right,
		yG: premier.r.top + videAuDessus(premier.lettre, premier.parent),
		yD: dernier.r.top + videAuDessus(dernier.lettre, dernier.parent),
		fixe: dernier.r.height > 56
	};
}

/** Un cadre, une note : le bord de la boîte, s'il se voit. Sinon Pingu aurait l'air de flotter. */
function bordDeBoite(el: HTMLElement, b: DOMRect): Bord | null {
	const s = getComputedStyle(el);
	const trait = parseFloat(s.borderTopWidth) > 0 && s.borderTopStyle !== 'none';
	const fond = s.backgroundImage !== 'none' || !/rgba?\(.*,\s*0\)$|transparent/.test(s.backgroundColor);
	if (!trait && !fond && !el.classList.contains('cadre')) return null;
	const coin = Math.min((parseFloat(s.borderTopLeftRadius) || 0) * 0.7, b.width * 0.2);
	return { g: b.left + coin, d: b.right - coin, yG: b.top, yD: b.top, fixe: false };
}

/**
 * Vrai si Pingu, posé là, passerait devant du texte ou devant quelque chose de cliquable.
 * `souple` : on tolère que sa tête frôle le bas d'une ligne, quand l'écran n'offre rien de mieux.
 */
function gene(x: number, y: number, r: Recherche, soi: HTMLElement, souple = false): boolean {
	plage ??= document.createRange();
	const g = x - r.largeur / 2;
	const d = x + r.largeur / 2;
	const haut = y - r.hauteur + (souple ? 8 : 1);
	const bas = y - 3;
	const vus = new Set<Element>();
	// Sondes serrées : une ligne de texte est plus basse que lui, elle ne doit pas passer entre deux.
	for (let fy = 0.1; fy < 1; fy += 0.18) {
		for (const fx of [-0.4, 0, 0.4]) {
			const pile = document.elementsFromPoint(x + fx * r.largeur, y - fy * r.hauteur);
			const el = pile.find((e) => !e.closest('[data-pingu]'));
			// Sa propre ligne ne compte pas : la boîte d'une lettre est plus haute que la lettre.
			if (!el || vus.has(el) || soi.contains(el)) continue;
			vus.add(el);
			if (el.closest(INTERACTIF)) return true;
			for (const n of el.childNodes) {
				if (n.nodeType !== Node.TEXT_NODE || !n.nodeValue?.trim()) continue;
				plage.selectNodeContents(n);
				for (const t of plage.getClientRects()) {
					// La boîte d'une ligne dépasse ses lettres : on ne compte que le cœur.
					const marge = t.height * (souple ? 0.2 : 0.12);
					if (t.right > g && t.left < d && t.bottom - marge > haut && t.top + marge < bas) return true;
				}
			}
		}
	}
	return false;
}

/** Suit un perchoir que la mise en page a pu déplacer. Renvoie son décalage horizontal, ou null s'il a disparu. */
export function suivre(p: Perchoir): number | null {
	if (!estVisible(p.el)) return null;
	const b = p.el.getBoundingClientRect();
	if (b.width < 24) return null;
	const dx = b.left + scrollX + p.retraitG - p.x1;
	p.x1 += dx;
	p.x2 = b.right + scrollX - p.retraitD;
	p.y = b.top + scrollY + p.retraitY;
	p.x += dx;
	p.zone[0] += dx;
	p.zone[1] += dx;
	return dx;
}

/** Perchoir fait de la boîte d'un élément, Pingu posé en `x` : là où le jeu l'a laissé. */
export function adopter(el: HTMLElement, x: number, largeur: number): Perchoir | null {
	if (!estVisible(el)) return null;
	const b = el.getBoundingClientRect();
	if (b.width < 24) return null;
	const x1 = b.left + scrollX;
	const x2 = b.right + scrollX;
	const g = x1 + largeur / 2;
	const d = Math.max(g, x2 - largeur / 2);
	const ici = Math.min(d, Math.max(g, x));
	return {
		el,
		x1,
		x2,
		y: b.top + scrollY,
		retraitG: 0,
		retraitD: 0,
		retraitY: 0,
		x: ici,
		zone: [Math.max(g, ici - 60), Math.min(d, ici + 60)],
		...situer(el)
	};
}

/** Le meilleur perchoir visible, ou null si l'écran n'en offre aucun. */
export function chercher(r: Recherche): Perchoir | null {
	const vw = innerWidth;
	const vh = innerHeight;
	const demi = r.largeur / 2;
	// Bande confortable, où il reste visible un moment. Hors d'elle, un perchoir reste possible, en dernier choix.
	const haut = r.reserveHaut + r.hauteur + 10;
	const bas = vh - Math.max(110, vh * 0.18);
	const limiteHaut = r.reserveHaut + r.hauteur + 2;
	const limiteBas = vh - 16;
	// Frugal et sa bulle tiennent le coin en bas à droite.
	const coinL = Math.min(400, vw * 0.5);
	const coinH = 250;

	const candidats: { el: HTMLElement; b: DOMRect; bord: Bord; g: number; d: number; note: number }[] = [];

	for (const el of document.querySelectorAll<HTMLElement>('[data-sol]')) {
		if (el.dataset.sol === 'rebond') continue;
		const b = el.getBoundingClientRect();
		if (b.bottom < limiteHaut || b.top > limiteBas || b.width < r.largeur + 20) continue;
		if (!estVisible(el)) continue;

		const titre = /^H[1-3]$/.test(el.tagName);
		// Sans bord visible (une note, une ligne de liste), il se pose sur les lettres, comme sur un titre.
		const bord = titre ? bordDeTitre(el) : (bordDeBoite(el, b) ?? bordDeTitre(el));
		if (!bord) continue;

		// Les deux extrémités où il tient debout, dans l'écran.
		const g = Math.max(bord.g + demi * 0.7, demi + 8);
		const d = Math.min(bord.d - demi * 0.7, vw - demi - 8);
		if (d < g) continue;

		const y = (bord.yG + bord.yD) / 2;
		let note = Math.abs(y - vh * 0.42) / vh;
		if (y < haut || y > bas) note += 0.6;
		if (el.tagName === 'H2') note -= 0.2;
		else if (titre) note -= 0.12;
		else if (el.classList.contains('cadre')) note -= 0.1;
		// Le cartel d'entrée porte déjà son portrait : deux Pingu côte à côte, c'est un de trop.
		if (el.classList.contains('mot-entree')) note += 0.5;
		if (r.abimee && el.closest<HTMLElement>('[data-oeuvre]')?.dataset.oeuvre === r.abimee) note -= 0.22;
		if (el === r.eviter) note += 2;
		note += Math.random() * 0.24;
		candidats.push({ el, b, bord, g, d, note });
	}

	// Du plus tentant au moins tentant : le premier où il ne gêne personne. Second tour plus tolérant si rien ne va.
	candidats.sort((a, c) => a.note - c.note);
	const tours = [false, true].flatMap((souple) => candidats.map((c) => ({ ...c, souple })));
	for (const { el, b, bord, g, d, souple } of tours) {
		const libre = (x: number, y: number) =>
			y >= limiteHaut && y <= limiteBas && !(x > vw - coinL && y > vh - coinH) && !gene(x, y, r, el, souple);

		// Côté marge d'abord : l'extrémité la plus proche du bord de l'écran.
		let aDroite = (bord.g + bord.d) / 2 >= vw * 0.42;
		if (!libre(aDroite ? d : g, aDroite ? bord.yD : bord.yG)) {
			aDroite = !aDroite;
			if (!libre(aDroite ? d : g, aDroite ? bord.yD : bord.yG)) continue;
		}
		const x = aDroite ? d : g;
		const y = aDroite ? bord.yD : bord.yG;

		// Jusqu'où il peut marcher vers l'intérieur sans passer devant ce qu'on lit.
		const versDedans = aDroite ? -1 : 1;
		let portee = bord.fixe ? 0 : Math.min(130, (d - g) * 0.28);
		while (
			portee >= 24 &&
			(gene(x + versDedans * portee, y, r, el, souple) || gene(x + versDedans * portee * 0.5, y, r, el, souple))
		) {
			portee *= 0.5;
		}
		if (portee < 24) portee = 0;

		return {
			el,
			x1: bord.g + scrollX,
			x2: bord.d + scrollX,
			y: y + scrollY,
			retraitG: bord.g - b.left,
			retraitD: b.right - bord.d,
			retraitY: y - b.top,
			x: x + scrollX,
			zone: aDroite ? [x - portee + scrollX, x + scrollX] : [x + scrollX, x + portee + scrollX],
			...situer(el)
		};
	}
	return null;
}
