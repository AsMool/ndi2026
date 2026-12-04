// Le monde en trois dimensions : la mémoire de Pingu, traversée d'un seul travelling.
// Chaque époque est un lieu différent, pas une salle de plus : des bulles en 2006, des objets
// en cuir en 2010, un paysage à facettes en 2014, une ville confinée la nuit en 2018, des cases
// qui s'assemblent en 2022, du papier électronique qui tombe en 2027, une ville sobre tracée
// en ambre en 2034, et la banquise à l'aube en 2046, où l'IA obscure attend.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';

/** Où commence la première époque, et combien chacune occupe du trajet (de 0 à 1). */
export const DEBUT = 0.06;
export const PART = 0.105;
const LONG = 700;

export interface Monde {
	/** u : avancement de 0 à 1 ; regard : position de la souris, de -1 à 1. */
	poser(u: number, regardX: number, regardY: number): void;
	/** Avance les animations et dessine. */
	dessiner(t: number): void;
	taille(l: number, h: number): void;
	/** De 0 à 1 : l'IA obscure prend la forme de Frugal. */
	reveler(k: number): void;
	/** Pour chaque époque, un souvenir y est-il encore abîmé ? */
	abimer(eres: boolean[]): void;
	detruire(): void;
}

interface Teinte {
	ciel: number;
	brume: [number, number];
	ambiance: number;
	force: number;
	lumiere: number;
	hauteur: number;
}

// Une teinte par époque. Le ciel change lentement entre deux époques, jamais d'un coup.
const TEINTES: Teinte[] = [
	{ ciel: 0x9fdcff, brume: [10, 70], ambiance: 0xdff4ff, force: 1.3, lumiere: 0xffffff, hauteur: 4 },
	{ ciel: 0x6b4a32, brume: [8, 42], ambiance: 0xffe2c0, force: 0.9, lumiere: 0xffc98a, hauteur: 2.4 },
	{ ciel: 0xf3e9d8, brume: [12, 75], ambiance: 0xfff4e4, force: 0.8, lumiere: 0xffe0b0, hauteur: 5 },
	{ ciel: 0x10131c, brume: [6, 60], ambiance: 0x5560a0, force: 0.5, lumiere: 0x8c96ff, hauteur: 2.2 },
	{ ciel: 0xece6d6, brume: [10, 65], ambiance: 0xffffff, force: 1.0, lumiere: 0xfff6dc, hauteur: 3 },
	{ ciel: 0x0b1a2e, brume: [8, 70], ambiance: 0x8fd8ff, force: 1.1, lumiere: 0x9fe8ff, hauteur: 2.6 },
	{ ciel: 0x15110e, brume: [8, 70], ambiance: 0x6b4a2a, force: 0.45, lumiere: 0xf2b25c, hauteur: 6 },
	{ ciel: 0x1a1c2c, brume: [14, 120], ambiance: 0xffb59a, force: 0.7, lumiere: 0xffc6a0, hauteur: 2 }
];

const lisse = (a: number, b: number, x: number) => {
	const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
	return t * t * (3 - 2 * t);
};

/** Position continue d'époque : 0 au centre de 2006, 7 au centre de 2046. */
export function ereEn(u: number) {
	return Math.min(7, Math.max(0, (u - DEBUT) / PART - 0.5));
}

function hauteurEn(u: number) {
	const e = ereEn(u);
	const i = Math.floor(e);
	const j = Math.min(7, i + 1);
	return THREE.MathUtils.lerp(TEINTES[i].hauteur, TEINTES[j].hauteur, lisse(0.25, 0.75, e - i));
}

/** Le trajet de la caméra : il serpente, monte et descend selon l'époque. */
function chemin(u: number, v = new THREE.Vector3()) {
	const x = Math.sin(u * Math.PI * 4.6) * 5 + Math.sin(u * Math.PI * 11) * 1.2;
	return v.set(x, hauteurEn(u), -u * LONG);
}
const uDeZ = (z: number) => -z / LONG;
const centre = (i: number) => DEBUT + (i + 0.5) * PART;
const zDe = (u: number) => -u * LONG;

/** Un point à côté du trajet, à la hauteur du sol (y = 0). */
function aCote(u: number, dx: number, y: number) {
	const p = chemin(u);
	return new THREE.Vector3(p.x + dx, y, p.z);
}

/** Écrit un texte sur une toile, pour le poser dans l'espace. */
async function ecriteau(
	texte: string,
	police: string,
	couleur: string,
	{ largeur = 1024, hauteur = 256, taille = 180, graisse = '400' } = {}
) {
	try {
		await document.fonts.load(`${graisse} ${taille}px ${police}`);
	} catch {
		/* police absente : la police de secours suffit */
	}
	const toile = document.createElement('canvas');
	toile.width = largeur;
	toile.height = hauteur;
	const c = toile.getContext('2d')!;
	c.fillStyle = couleur;
	c.textAlign = 'center';
	c.textBaseline = 'middle';
	c.font = `${graisse} ${taille}px ${police}`;
	c.fillText(texte, largeur / 2, hauteur / 2, largeur - 20);
	const tex = new THREE.CanvasTexture(toile);
	tex.colorSpace = THREE.SRGBColorSpace;
	tex.anisotropy = 4;
	return tex;
}

/** Point rond et doux : sans lui, les particules proches de la caméra sont des carrés. */
let pointRond: THREE.CanvasTexture | null = null;
function rond() {
	if (!pointRond) {
		pointRond = texture((c, l) => {
			const g = c.createRadialGradient(l / 2, l / 2, 0, l / 2, l / 2, l / 2);
			g.addColorStop(0, 'rgba(255,255,255,1)');
			g.addColorStop(0.45, 'rgba(255,255,255,0.85)');
			g.addColorStop(1, 'rgba(255,255,255,0)');
			c.fillStyle = g;
			c.fillRect(0, 0, l, l);
		}, 64);
	}
	return pointRond;
}

function panneau(tex: THREE.Texture, l: number, h: number, opts: Partial<THREE.MeshBasicMaterialParameters> = {}) {
	return new THREE.Mesh(
		new THREE.PlaneGeometry(l, h),
		new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, ...opts })
	);
}

/** Petites toiles peintes en code : cuir, papier, écran. */
function texture(dessin: (c: CanvasRenderingContext2D, l: number) => void, l = 256) {
	const toile = document.createElement('canvas');
	toile.width = toile.height = l;
	dessin(toile.getContext('2d')!, l);
	const tex = new THREE.CanvasTexture(toile);
	tex.colorSpace = THREE.SRGBColorSpace;
	return tex;
}

function bruit(c: CanvasRenderingContext2D, l: number, base: string, grain: number) {
	c.fillStyle = base;
	c.fillRect(0, 0, l, l);
	const img = c.getImageData(0, 0, l, l);
	for (let i = 0; i < img.data.length; i += 4) {
		const n = (Math.random() - 0.5) * grain;
		img.data[i] += n;
		img.data[i + 1] += n;
		img.data[i + 2] += n;
	}
	c.putImageData(img, 0, 0);
}

export async function creerMonde(toile: HTMLCanvasElement, opts: { etroit: boolean; saisie?: string }): Promise<Monde> {
	const rendu = new THREE.WebGLRenderer({ canvas: toile, antialias: true, powerPreference: 'low-power' });
	rendu.setPixelRatio(Math.min(devicePixelRatio, opts.etroit ? 1.5 : 1.25));
	rendu.toneMapping = THREE.ACESFilmicToneMapping;
	rendu.toneMappingExposure = 1.05;

	const scene = new THREE.Scene();
	const brume = new THREE.Fog(TEINTES[0].ciel, 10, 70);
	scene.fog = brume;
	scene.background = new THREE.Color(TEINTES[0].ciel);
	const pmrem = new THREE.PMREMGenerator(rendu);
	const salleReflets = new RoomEnvironment();
	const reflets = pmrem.fromScene(salleReflets, 0.04).texture;
	salleReflets.traverse((o) => (o as THREE.Mesh).geometry?.dispose?.());
	pmrem.dispose();
	scene.environment = reflets;
	scene.environmentIntensity = 0.6;

	const camera = new THREE.PerspectiveCamera(opts.etroit ? 70 : 58, 1, 0.1, 400);
	const ambiance = new THREE.HemisphereLight(0xffffff, 0x334455, 1);
	scene.add(ambiance);
	const soleil = new THREE.DirectionalLight(0xffffff, 1.6);
	soleil.position.set(-20, 30, 10);
	scene.add(soleil, soleil.target);

	const anims: ((t: number, u: number) => void)[] = [];
	const aJeter: { dispose(): void }[] = [reflets];
	const garder = <T extends { dispose(): void }>(x: T) => (aJeter.push(x), x);
	const dense = opts.etroit ? 0.6 : 1;

	// --- Les grandes années, debout dans l'espace, dans la police de leur époque ---
	const POLICES = [
		['Tahoma, Verdana, sans-serif', '#ffffff', '700'],
		['Lobster', '#f6e7c8', '400'],
		['Lato', '#14393a', '300'],
		['Poppins', '#c7ccff', '600'],
		['"Instrument Serif"', '#1b1b1f', '400'],
		['Poppins', '#bff4ff', '300'],
		['VT323', '#f2b25c', '400'],
		['"Unbounded Variable"', '#ffe6d8', '200']
	] as const;
	const ANNEES = ['2006', '2010', '2014', '2018', '2022', '2027', '2034', '2046'];
	const anneau = garder(new THREE.TorusGeometry(5.2, 0.07, 8, 96));
	const PORTES = [0x5cb615, 0xc9412e, 0x0d7c71, 0x8c96ff, 0xd9f26a, 0x7cf7ff, 0xf2b25c, 0xff8f7a];
	const portes: { o: THREE.Mesh; z: number }[] = [];
	anims.push((t, u) => {
		const cz = zDe(u);
		portes.forEach((p, i) => {
			const d = cz - p.z;
			p.o.visible = d > -2 && d < 60;
			if (!p.o.visible) return;
			p.o.rotation.z = t * 0.15 + i;
			// En approchant, l'anneau s'ouvre un peu, puis se referme derrière nous.
			const k = Math.max(0, 1 - Math.abs(d - 3) / 10);
			p.o.scale.setScalar(1 + k * 0.25);
			(p.o.material as THREE.MeshBasicMaterial).opacity = 0.35 + k * 0.6;
		});
	});
	const enseignes: { m: THREE.Mesh; base: THREE.Vector3; fantomes: THREE.Mesh[] }[] = [];
	let abimees: boolean[] = [];
	await Promise.all(
		ANNEES.map(async (a, i) => {
			const [police, couleur, graisse] = POLICES[i];
			const tex = garder(await ecriteau(a, police, couleur, { graisse, taille: 210 }));
			const m = panneau(tex, 16, 4, { fog: true });
			const u = DEBUT + i * PART + 0.012;
			const p = chemin(u);
			m.position.set(p.x, p.y + 3.2, p.z - 14);
			scene.add(m);
			// Deux fantômes décalés, rouge et bleu, pour les années dont un souvenir est abîmé.
			const fantomes = [0xff3b5c, 0x3bd8ff].map((couleur) => {
				const f = panneau(tex, 16, 4, { fog: true, color: couleur, blending: THREE.AdditiveBlending, opacity: 0 });
				f.position.copy(m.position);
				scene.add(f);
				return f;
			});
			enseignes[i] = { m, base: m.position.clone(), fantomes };
			// La porte de l'époque : un anneau de lumière que l'on traverse.
			const pp = chemin(DEBUT + i * PART);
			const porte = new THREE.Mesh(
				anneau,
				garder(new THREE.MeshBasicMaterial({ color: PORTES[i], transparent: true, opacity: 0.9, toneMapped: false, fog: true }))
			);
			porte.position.set(pp.x, pp.y + 0.6, pp.z);
			scene.add(porte);
			portes.push({ o: porte, z: pp.z });
		})
	);

	// Chaque époque vit dans son groupe : on ne dessine que celles qui sont autour de la caméra.
	const groupes: { g: THREE.Group; i: number }[] = [];
	function regrouper(i: number, depuis: number) {
		const g = new THREE.Group();
		const nouveaux = scene.children.slice(depuis);
		nouveaux.forEach((o) => g.add(o));
		scene.add(g);
		groupes.push({ g, i });
	}

	// --- Petits objets typiques de chaque époque, posés au bord du chemin ---
	const geoDetails = {
		boite: garder(new RoundedBoxGeometry(1, 1, 1, 3, 0.12)),
		cyl: garder(new THREE.CylinderGeometry(0.5, 0.5, 1, 24)),
		boule: garder(new THREE.SphereGeometry(0.5, 20, 14)),
		tore: garder(new THREE.TorusGeometry(0.5, 0.06, 8, 32)),
		plan: garder(new THREE.PlaneGeometry(1, 1))
	};
	const matsDetails = new Map<string, THREE.Material>();
	const matD = (couleur: number, o: { rugo?: number; metal?: number; lum?: number } = {}) => {
		const cle = `${couleur}-${o.rugo ?? 0.5}-${o.metal ?? 0}-${o.lum ?? 0}`;
		let m = matsDetails.get(cle);
		if (!m) {
			m = garder(
				new THREE.MeshStandardMaterial({
					color: couleur,
					roughness: o.rugo ?? 0.5,
					metalness: o.metal ?? 0,
					emissive: o.lum ? couleur : 0x000000,
					emissiveIntensity: o.lum ?? 0
				})
			);
			matsDetails.set(cle, m);
		}
		return m;
	};
	const piece = (g: THREE.Object3D, geo: keyof typeof geoDetails, m: THREE.Material, s: [number, number, number], p: [number, number, number] = [0, 0, 0], r: [number, number, number] = [0, 0, 0]) => {
		const o = new THREE.Mesh(geoDetails[geo], m);
		o.scale.set(...s);
		o.position.set(...p);
		o.rotation.set(...r);
		g.add(o);
		return o;
	};
	/** Pose un objet dans l'époque i, à la fraction f de sa traversée, décalé de dx et à dy du sol. */
	const poserD = (o: THREE.Object3D, i: number, f: number, dx: number, dy: number) => {
		const c = chemin(DEBUT + (i + f) * PART);
		o.position.set(c.x + dx, c.y + dy, c.z);
		scene.add(o);
		return o;
	};
	function details(i: number) {
		const flotte: { o: THREE.Object3D; y: number; v: number }[] = [];
		const ajoute = (o: THREE.Object3D, f: number, dx: number, dy: number, v = 1) => {
			poserD(o, i, f, dx, dy);
			flotte.push({ o, y: o.position.y, v });
			o.rotation.y = dx > 0 ? -0.5 : 0.5;
		};
		if (i === 1) {
			// 2010 : le premier téléphone à écran tactile, un appareil photo rétro, une tablette.
			const tel = new THREE.Group();
			piece(tel, 'boite', matD(0x111111, { rugo: 0.2 }), [1.3, 2.5, 0.22]);
			piece(tel, 'boite', matD(0x5aa0e8, { lum: 0.5 }), [1.1, 1.8, 0.05], [0, 0.05, 0.12]);
			piece(tel, 'cyl', matD(0x333333, { rugo: 0.3 }), [0.22, 0.04, 0.22], [0, -1.05, 0.12], [Math.PI / 2, 0, 0]);
			ajoute(tel, 0.3, -4.5, 2.6);
			const photo = new THREE.Group();
			piece(photo, 'boite', matD(0xe9dcc2, { rugo: 0.7 }), [2, 1.4, 1]);
			piece(photo, 'boite', matD(0x6b3f22, { rugo: 0.8 }), [2.02, 0.5, 1.02], [0, -0.35, 0]);
			piece(photo, 'cyl', matD(0x222222, { rugo: 0.3, metal: 0.4 }), [0.9, 0.5, 0.9], [0, 0, 0.6], [Math.PI / 2, 0, 0]);
			piece(photo, 'cyl', matD(0x6fa8ff, { rugo: 0.05, metal: 0.6 }), [0.6, 0.52, 0.6], [0, 0, 0.62], [Math.PI / 2, 0, 0]);
			ajoute(photo, 0.62, 5, 2.2);
			const tab = new THREE.Group();
			piece(tab, 'boite', matD(0x1a1a1a, { rugo: 0.2 }), [3.2, 2.4, 0.15]);
			piece(tab, 'boite', matD(0xf2c879, { lum: 0.35 }), [2.8, 2, 0.04], [0, 0, 0.08]);
			ajoute(tab, 0.85, -5.5, 3.4);
		} else if (i === 2) {
			// 2014 : un drone, une montre connectée, une perche à selfie.
			const drone = new THREE.Group();
			piece(drone, 'boite', matD(0xffffff, { rugo: 0.4 }), [0.9, 0.3, 0.9]);
			piece(drone, 'boite', matD(0xd84a2e), [3, 0.12, 0.18], [0, 0, 0], [0, Math.PI / 4, 0]);
			piece(drone, 'boite', matD(0xd84a2e), [3, 0.12, 0.18], [0, 0, 0], [0, -Math.PI / 4, 0]);
			const helices: THREE.Mesh[] = [];
			for (const [x, z] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) {
				helices.push(piece(drone, 'boite', matD(0x14393a), [1.1, 0.03, 0.12], [x * 1.05, 0.15, z * 1.05]));
			}
			ajoute(drone, 0.35, 4.5, 4, 2);
			anims.push((t) => {
				if (!drone.parent?.visible) return;
				helices.forEach((h, n) => (h.rotation.y = t * 30 + n));
			});
			const montre = new THREE.Group();
			piece(montre, 'boite', matD(0x14393a, { rugo: 0.3 }), [1.2, 1.4, 0.35]);
			piece(montre, 'boite', matD(0x0d7c71, { lum: 0.6 }), [0.95, 1.1, 0.05], [0, 0, 0.18]);
			piece(montre, 'boite', matD(0xf4b393, { rugo: 0.8 }), [0.8, 3.2, 0.12], [0, 0, -0.12]);
			ajoute(montre, 0.7, -4.5, 2.4);
		} else if (i === 3) {
			// 2018 : un casque de réalité virtuelle, une enceinte qui écoute, des écouteurs sans fil.
			const casque = new THREE.Group();
			piece(casque, 'boite', matD(0x1c1c22, { rugo: 0.4 }), [2.4, 1.3, 1.1]);
			piece(casque, 'boite', matD(0x8c96ff, { lum: 0.4 }), [2.2, 1.1, 0.05], [0, 0, 0.56]);
			piece(casque, 'tore', matD(0x2a2a33), [2.6, 2.2, 2.2], [0, 0, -0.6], [0, 0, 0]).rotation.x = Math.PI / 2;
			ajoute(casque, 0.4, -4.5, 2.6);
			const enceinte = new THREE.Group();
			piece(enceinte, 'cyl', matD(0x2b2b30, { rugo: 0.9 }), [1.2, 2.2, 1.2]);
			const anneauLum = piece(enceinte, 'cyl', matD(0x4fc3ff, { lum: 1.2 }), [1.22, 0.08, 1.22], [0, 1.1, 0]);
			ajoute(enceinte, 0.7, 4.5, 1.1, 0);
			anims.push((t) => {
				if (!enceinte.parent?.visible) return;
				(anneauLum.material as THREE.MeshStandardMaterial).emissiveIntensity = 0.7 + Math.sin(t * 2) * 0.5;
			});
			for (const dx of [-0.5, 0.5]) {
				const e = new THREE.Group();
				piece(e, 'boule', matD(0xffffff, { rugo: 0.2 }), [0.55, 0.55, 0.55]);
				piece(e, 'cyl', matD(0xffffff, { rugo: 0.2 }), [0.18, 1, 0.18], [0, -0.6, 0]);
				ajoute(e, 0.9, -4 + dx, 3);
			}
		} else if (i === 4) {
			// 2022 : une bulle de discussion qui écrit, une carte graphique qui chauffe.
			const bulle = new THREE.Group();
			piece(bulle, 'boite', matD(0xffffff, { rugo: 0.3 }), [3.6, 1.6, 0.4]);
			piece(bulle, 'boite', matD(0xffffff, { rugo: 0.3 }), [0.6, 0.6, 0.4], [-1.4, -0.9, 0], [0, 0, Math.PI / 4]);
			const points = [-0.8, 0, 0.8].map((x) => piece(bulle, 'boule', matD(0x5d6b0c), [0.4, 0.4, 0.4], [x, 0, 0.25]));
			ajoute(bulle, 0.35, 4.8, 4);
			anims.push((t) => {
				if (!bulle.parent?.visible) return;
				points.forEach((pt, n) => (pt.position.y = Math.max(0, Math.sin(t * 5 - n * 0.9)) * 0.25));
			});
			const carte = new THREE.Group();
			piece(carte, 'boite', matD(0x222222, { rugo: 0.4, metal: 0.5 }), [4, 1.6, 0.4]);
			for (const x of [-1, 1]) {
				const v = piece(carte, 'cyl', matD(0x444444, { rugo: 0.5 }), [1.2, 0.1, 1.2], [x, 0, 0.25], [Math.PI / 2, 0, 0]);
				anims.push((t) => {
					if (carte.parent?.visible) v.rotation.y = t * 8;
				});
			}
			piece(carte, 'boite', matD(0xd9f26a, { lum: 0.8 }), [4, 0.08, 0.42], [0, 0.82, 0]);
			ajoute(carte, 0.75, -4.8, 2.4);
		} else if (i === 5) {
			// 2027 : une nuée de drones de livraison qui tournent sans fin.
			const nuee = new THREE.Group();
			const drones: THREE.Group[] = [];
			for (let n = 0; n < Math.round(10 * dense); n++) {
				const d = new THREE.Group();
				piece(d, 'boite', matD(0xdfe8f0, { rugo: 0.3, metal: 0.3 }), [0.6, 0.2, 0.6]);
				piece(d, 'boule', matD(0x7cf7ff, { lum: 2 }), [0.15, 0.15, 0.15], [0, -0.15, 0]);
				nuee.add(d);
				drones.push(d);
			}
			poserD(nuee, i, 0.3, 0, 6);
			anims.push((t) => {
				if (!nuee.parent?.visible) return;
				drones.forEach((d, n) => {
					const a = t * 0.6 + (n / drones.length) * Math.PI * 2;
					d.position.set(Math.cos(a) * (7 + (n % 3)), Math.sin(t * 1.3 + n) * 0.6 + (n % 2), Math.sin(a) * 4);
				});
			});
		} else if (i === 6) {
			// 2034 : des vélos, des panneaux solaires, des caisses de légumes.
			const fil = matD(0xf2b25c, { lum: 0.6, rugo: 0.6 });
			for (const [f, dx] of [[0.25, -4.2], [0.6, 4.4]] as const) {
				const velo = new THREE.Group();
				piece(velo, 'tore', fil, [1.6, 1.6, 1.6], [-0.9, 0.8, 0]);
				piece(velo, 'tore', fil, [1.6, 1.6, 1.6], [0.9, 0.8, 0]);
				piece(velo, 'boite', fil, [1.8, 0.07, 0.07], [0, 1.2, 0], [0, 0, -0.2]);
				piece(velo, 'boite', fil, [0.07, 0.9, 0.07], [0.3, 1.4, 0], [0, 0, 0.3]);
				piece(velo, 'boite', fil, [0.5, 0.07, 0.07], [0.9, 1.9, 0]);
				poserD(velo, i, f, dx, 0).rotation.y = Math.PI / 2 + (dx > 0 ? 0.4 : -0.4);
			}
			for (let n = 0; n < 4; n++) {
				const pan = new THREE.Group();
				piece(pan, 'boite', matD(0x1b2a4a, { rugo: 0.2, metal: 0.4 }), [2.4, 0.08, 1.5], [0, 1.4, 0], [-0.6, 0, 0]);
				piece(pan, 'boite', matD(0x6a5a40), [0.08, 1.4, 0.08], [0, 0.7, 0]);
				poserD(pan, i, 0.4 + n * 0.08, -6.5 - (n % 2), 0);
			}
			for (let n = 0; n < 3; n++) {
				const caisse = new THREE.Group();
				piece(caisse, 'boite', matD(0x8a5a32, { rugo: 0.9 }), [1.2, 0.6, 0.8], [0, 0.3, 0]);
				for (let b = 0; b < 3; b++) piece(caisse, 'boule', matD([0xd84a2e, 0x7cb342, 0xf2b25c][b], { rugo: 0.6 }), [0.35, 0.35, 0.35], [-0.35 + b * 0.35, 0.7, 0]);
				poserD(caisse, i, 0.75 + n * 0.04, 5.5, 0);
			}
		} else if (i === 7) {
			// 2046 : des lanternes qui montent doucement vers l'aube.
			const lanternes = new THREE.Group();
			const ls: THREE.Mesh[] = [];
			for (let n = 0; n < Math.round(18 * dense); n++) {
				const l = piece(lanternes, 'boule', matD(0xffc48a, { lum: 1.6 }), [0.35, 0.45, 0.35]);
				l.userData = { x: (Math.random() - 0.5) * 30, z: -Math.random() * 30, v: 0.3 + Math.random() * 0.4, d: Math.random() * 10 };
				ls.push(l);
			}
			poserD(lanternes, i, 0.2, 0, 0);
			anims.push((t) => {
				if (!lanternes.parent?.visible) return;
				ls.forEach((l) => {
					const d = l.userData as { x: number; z: number; v: number; d: number };
					l.position.set(d.x + Math.sin(t * 0.3 + d.d) * 0.8, ((t * d.v + d.d) % 14) + 1, d.z);
				});
			});
		}
		if (flotte.length) {
			anims.push((t) => {
				flotte.forEach((f, n) => {
					if (f.v && f.o.parent?.visible) f.o.position.y = f.y + Math.sin(t * 0.8 + n) * 0.25 * f.v;
				});
			});
		}
	}

	// --- Avant 2006 : la nuit polaire, des étoiles et une aurore ---
	const avant0 = scene.children.length;
	{
		const n = Math.round(1500 * dense);
		const pts = new Float32Array(n * 3);
		for (let i = 0; i < n; i++) {
			const p = chemin(Math.random() * DEBUT * 1.4);
			pts[i * 3] = p.x + (Math.random() - 0.5) * 120;
			pts[i * 3 + 1] = Math.random() * 50 - 4;
			pts[i * 3 + 2] = p.z - 20 - Math.random() * 40;
		}
		const geo = garder(new THREE.BufferGeometry());
		geo.setAttribute('position', new THREE.BufferAttribute(pts, 3));
		const etoiles = new THREE.Points(geo, garder(new THREE.PointsMaterial({ map: rond(), color: 0xdfe8ff, size: 0.16, fog: false, transparent: true, opacity: 0.9 })));
		scene.add(etoiles);
		const voile = garder(new THREE.PlaneGeometry(90, 18, 60, 1));
		const aurore = new THREE.Mesh(
			voile,
			garder(new THREE.MeshBasicMaterial({ color: 0x5cf2b4, alphaMap: garder(texture((c, l) => {
				const v = c.createLinearGradient(0, 0, 0, l);
				v.addColorStop(0, '#000'); v.addColorStop(0.55, '#fff'); v.addColorStop(1, '#000');
				c.fillStyle = v; c.fillRect(0, 0, l, l);
				const h = c.createLinearGradient(0, 0, l, 0);
				h.addColorStop(0, 'rgba(0,0,0,1)'); h.addColorStop(0.25, 'rgba(0,0,0,0)'); h.addColorStop(0.75, 'rgba(0,0,0,0)'); h.addColorStop(1, 'rgba(0,0,0,1)');
				c.fillStyle = h; c.fillRect(0, 0, l, l);
			})), transparent: true, opacity: 0.5, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }))
		);
		aurore.position.set(0, 18, -55);
		scene.add(aurore);
		const base = Float32Array.from(voile.attributes.position.array as Float32Array);
		anims.push((t, u) => {
			if (u > DEBUT + PART * 0.6) return;
			const a = voile.attributes.position as THREE.BufferAttribute;
			for (let i = 0; i < a.count; i++) {
				const x = base[i * 3];
				a.setZ(i, Math.sin(x * 0.12 + t * 0.4) * 4);
				a.setY(i, base[i * 3 + 1] + Math.sin(x * 0.07 + t * 0.25) * 2);
			}
			a.needsUpdate = true;
		});
	}
	regrouper(-1, avant0);

	// --- 2006 : des bulles brillantes et un gros bouton bombé ---
	const avant1 = scene.children.length;
	{
		const u0 = centre(0);
		const verre = garder(
			new THREE.MeshPhysicalMaterial({ color: 0xbfe9ff, roughness: 0.04, metalness: 0, clearcoat: 1, transparent: true, opacity: 0.55, envMapIntensity: 1.6 })
		);
		const boule = garder(new THREE.SphereGeometry(1, 32, 20));
		const bulles = new THREE.InstancedMesh(boule, verre, Math.round(34 * dense));
		const depart: { p: THREE.Vector3; r: number; v: number }[] = [];
		const m = new THREE.Matrix4();
		for (let k = 0; k < bulles.count; k++) {
			const u = u0 + (Math.random() - 0.5) * PART * 1.1;
			const cote = Math.random() < 0.5 ? -1 : 1;
			const p = aCote(u, cote * (2.5 + Math.random() * 9), Math.random() * 12 - 1);
			const r = 0.25 + Math.random() ** 2 * 1.6;
			depart.push({ p, r, v: Math.random() * 6 });
		}
		bulles.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
		scene.add(bulles);
		anims.push((t, u) => {
			if (Math.abs(u - u0) > PART * 1.2) return;
			for (let k = 0; k < depart.length; k++) {
				const d = depart[k];
				m.makeScale(d.r, d.r, d.r).setPosition(d.p.x, d.p.y + Math.sin(t * 0.6 + d.v) * 0.6, d.p.z);
				bulles.setMatrixAt(k, m);
			}
			bulles.instanceMatrix.needsUpdate = true;
		});
		const gel = garder(new THREE.MeshPhysicalMaterial({ color: 0x5cb615, roughness: 0.15, clearcoat: 1, clearcoatRoughness: 0.05 }));
		const bouton = new THREE.Mesh(garder(new THREE.CapsuleGeometry(1.1, 4.2, 8, 24)), gel);
		bouton.rotation.z = Math.PI / 2;
		const pb = aCote(u0 + 0.02, -6.5, 5.5);
		bouton.position.copy(pb);
		scene.add(bouton);
		const reflet = new THREE.Mesh(
			garder(new THREE.CapsuleGeometry(0.55, 3.6, 6, 16)),
			garder(new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.35 }))
		);
		reflet.rotation.z = Math.PI / 2;
		reflet.position.set(pb.x, pb.y + 0.5, pb.z + 0.65);
		reflet.scale.set(1, 1, 0.3);
		scene.add(reflet);
		anims.push((t) => {
			bouton.position.y = pb.y + Math.sin(t * 0.8) * 0.3;
			reflet.position.y = bouton.position.y + 0.5;
		});
		// Le bureau de 2006 : une colline verte, un ciel bleu, des nuages, et des fenêtres bombées.
		const colline = new THREE.Mesh(
			garder(new THREE.SphereGeometry(70, 48, 24)),
			garder(new THREE.MeshStandardMaterial({ color: 0x4fae2c, roughness: 0.75 }))
		);
		const pc0 = chemin(u0 + 0.03);
		colline.position.set(pc0.x - 10, -66, pc0.z - 45);
		colline.scale.set(1.6, 1, 1);
		scene.add(colline);
		const nuageTex = garder(texture((cx, l) => {
			const g = cx.createRadialGradient(l / 2, l / 2, 0, l / 2, l / 2, l / 2);
			g.addColorStop(0, 'rgba(255,255,255,0.95)');
			g.addColorStop(0.55, 'rgba(255,255,255,0.55)');
			g.addColorStop(1, 'rgba(255,255,255,0)');
			cx.fillStyle = g;
			cx.fillRect(0, 0, l, l);
		}));
		for (let k = 0; k < 14; k++) {
			const nuage = new THREE.Sprite(garder(new THREE.SpriteMaterial({ map: nuageTex, transparent: true, depthWrite: false, fog: false })));
			const p = chemin(u0 + (k / 14 - 0.4) * PART * 1.2);
			nuage.position.set(p.x + (Math.random() - 0.5) * 70, 14 + Math.random() * 10, p.z - 30 - Math.random() * 30);
			nuage.scale.set(14 + Math.random() * 10, 6 + Math.random() * 3, 1);
			scene.add(nuage);
		}
		// Les fenêtres : barre de titre bleue bombée, bouton rouge pour fermer, contenu blanc.
		const NOMS = ['Mes souvenirs', 'Lecteur de musique', 'Messagerie', 'Mes photos'];
		const fenetres: { g: THREE.Group; y: number; v: number }[] = [];
		for (let k = 0; k < NOMS.length; k++) {
			const tex = garder(texture((cx, l) => {
				const h = l * 0.62;
				cx.fillStyle = '#ece9d8';
				cx.fillRect(0, 0, l, h);
				const g = cx.createLinearGradient(0, 0, 0, 34);
				g.addColorStop(0, '#3a8cf0');
				g.addColorStop(0.5, '#0058e6');
				g.addColorStop(1, '#2a6fe0');
				cx.fillStyle = g;
				cx.fillRect(0, 0, l, 34);
				cx.fillStyle = 'rgba(255,255,255,0.35)';
				cx.fillRect(0, 2, l, 10);
				cx.fillStyle = '#e04a2a';
				cx.fillRect(l - 34, 6, 24, 22);
				cx.strokeStyle = '#fff';
				cx.lineWidth = 3;
				cx.beginPath(); cx.moveTo(l - 28, 11); cx.lineTo(l - 16, 23); cx.moveTo(l - 16, 11); cx.lineTo(l - 28, 23); cx.stroke();
				cx.fillStyle = '#fff';
				cx.font = 'bold 17px Tahoma, Verdana, sans-serif';
				cx.fillText(NOMS[k], 10, 23);
				cx.fillStyle = '#ffffff';
				cx.fillRect(8, 42, l - 16, h - 50);
				cx.fillStyle = k % 2 ? '#5cb615' : '#3a8cf0';
				for (let i = 0; i < 4; i++) cx.fillRect(18 + i * 58, 54, 44, 44);
				cx.fillStyle = '#9a9a9a';
				for (let y = 112; y < h - 14; y += 14) cx.fillRect(18, y, (l - 52) * (0.4 + Math.random() * 0.6), 5);
			}, 256));
			tex.repeat.set(1, 0.62);
			tex.offset.set(0, 0.38);
			const g = new THREE.Group();
			const verre = new THREE.Mesh(garder(new THREE.PlaneGeometry(6, 3.72)), garder(new THREE.MeshBasicMaterial({ map: tex, fog: true, side: THREE.DoubleSide })));
			const ombre = new THREE.Mesh(garder(new THREE.PlaneGeometry(6.3, 4)), garder(new THREE.MeshBasicMaterial({ color: 0x0b2a5a, transparent: true, opacity: 0.25 })));
			ombre.position.set(0.25, -0.25, -0.05);
			g.add(ombre, verre);
			const cote = k % 2 ? 1 : -1;
			const y = 3 + (k % 3) * 2.4;
			g.position.copy(aCote(u0 - PART * 0.3 + k * PART * 0.2, cote * (4.2 + (k % 2)), y));
			g.rotation.y = cote * -0.45;
			scene.add(g);
			fenetres.push({ g, y, v: k });
		}
		anims.push((t) => fenetres.forEach((f) => (f.g.position.y = f.y + Math.sin(t * 0.6 + f.v) * 0.25)));
		// Un sol miroir bleu ciel, comme les reflets sous les logos de l'époque.
		const sol = new THREE.Mesh(
			garder(new THREE.PlaneGeometry(80, PART * LONG * 1.2)),
			garder(new THREE.MeshStandardMaterial({ color: 0xe8f7ff, roughness: 0.08, metalness: 0.2 }))
		);
		sol.rotation.x = -Math.PI / 2;
		sol.position.set(0, -1.5, zDe(u0));
		scene.add(sol);
	}
	regrouper(0, avant1);

	// --- 2010 : des objets en cuir et en bois, des icônes qui imitent les choses ---
	const avant2 = scene.children.length;
	{
		const u0 = centre(1);
		const cuir = garder(texture((c, l) => {
			bruit(c, l, '#6b3f22', 40);
			c.strokeStyle = 'rgba(255,230,190,0.75)';
			c.setLineDash([10, 8]);
			c.lineWidth = 4;
			c.strokeRect(18, 18, l - 36, l - 36);
		}));
		const lin = garder(texture((c, l) => {
			bruit(c, l, '#d9cdb5', 26);
			c.strokeStyle = 'rgba(120,95,60,0.18)';
			for (let i = 0; i < l; i += 3) {
				c.beginPath(); c.moveTo(i, 0); c.lineTo(i, l); c.stroke();
				c.beginPath(); c.moveTo(0, i); c.lineTo(l, i); c.stroke();
			}
		}));
		const bois = garder(texture((c, l) => {
			bruit(c, l, '#8a5a32', 30);
			c.strokeStyle = 'rgba(60,30,10,0.35)';
			for (let i = 0; i < 40; i++) {
				c.beginPath();
				const y = Math.random() * l;
				c.moveTo(0, y);
				c.bezierCurveTo(l / 3, y + 8, (2 * l) / 3, y - 8, l, y + 3);
				c.stroke();
			}
		}));
		const matCuir = garder(new THREE.MeshStandardMaterial({ map: cuir, roughness: 0.75 }));
		const matLin = garder(new THREE.MeshStandardMaterial({ map: lin, roughness: 0.95 }));
		const matBois = garder(new THREE.MeshStandardMaterial({ map: bois, roughness: 0.6 }));
		const brillant = garder(new THREE.MeshPhysicalMaterial({ color: 0xa8281e, roughness: 0.3, clearcoat: 0.8 }));
		const icone = garder(new RoundedBoxGeometry(2.4, 2.4, 0.6, 4, 0.45));
		const mats = [matCuir, matLin, matBois, brillant];
		const icones: THREE.Mesh[] = [];
		for (let k = 0; k < Math.round(16 * dense); k++) {
			const u = u0 + (k / 16 - 0.5) * PART;
			const ic = new THREE.Mesh(icone, mats[k % 4]);
			ic.position.copy(aCote(u, (k % 2 ? 1 : -1) * (4 + Math.random() * 5), 1 + Math.random() * 6));
			ic.rotation.set(Math.random() - 0.5, Math.random() - 0.5, Math.random() * 0.4);
			scene.add(ic);
			icones.push(ic);
		}
		// Un carnet d'adresses géant, ouvert, posé sur une étagère.
		const carnet = new THREE.Group();
		const page = garder(new RoundedBoxGeometry(5, 7, 0.4, 3, 0.15));
		const g = new THREE.Mesh(page, matCuir);
		const d = new THREE.Mesh(page, matLin);
		g.position.x = -2.6; g.rotation.y = 0.25;
		d.position.x = 2.6; d.rotation.y = -0.25;
		carnet.add(g, d);
		const etagere = new THREE.Mesh(garder(new THREE.BoxGeometry(16, 0.5, 4)), matBois);
		etagere.position.y = -3.9;
		carnet.add(etagere);
		carnet.position.copy(aCote(u0 + 0.03, 7, 4));
		carnet.rotation.y = -0.6;
		scene.add(carnet);
		const lampe = new THREE.PointLight(0xffc98a, 40, 30, 1.6);
		lampe.position.copy(aCote(u0, 0, 6));
		scene.add(lampe);
		anims.push((t) => icones.forEach((ic, k) => (ic.rotation.y = Math.sin(t * 0.3 + k) * 0.5)));
	}
	details(1);
	regrouper(1, avant2);

	// --- 2014 : un paysage à facettes, des aplats, des ombres longues ---
	const avant3 = scene.children.length;
	{
		const u0 = centre(2);
		const terrain = garder(new THREE.PlaneGeometry(90, PART * LONG * 1.3, 28, 30));
		const pos = terrain.attributes.position as THREE.BufferAttribute;
		const couleurs: number[] = [];
		const teintes = [new THREE.Color(0x0d7c71), new THREE.Color(0x19a08f), new THREE.Color(0xf3f0e8), new THREE.Color(0xc9412e)];
		for (let i = 0; i < pos.count; i++) {
			const x = pos.getX(i);
			const loin = Math.min(1, Math.abs(x) / 30);
			pos.setZ(i, (Math.random() * 3 + loin * loin * 14) * (Math.abs(x) < 6 ? 0.2 : 1));
		}
		const plat = terrain.toNonIndexed();
		garder(plat);
		const p2 = plat.attributes.position as THREE.BufferAttribute;
		for (let i = 0; i < p2.count; i += 3) {
			const h = (p2.getZ(i) + p2.getZ(i + 1) + p2.getZ(i + 2)) / 3;
			const c = h > 9 ? teintes[2] : h > 4 ? teintes[Math.random() < 0.5 ? 0 : 1] : Math.random() < 0.05 ? teintes[3] : teintes[1];
			for (let k = 0; k < 3; k++) couleurs.push(c.r, c.g, c.b);
		}
		plat.setAttribute('color', new THREE.Float32BufferAttribute(couleurs, 3));
		plat.computeVertexNormals();
		const sol = new THREE.Mesh(plat, garder(new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true })));
		sol.rotation.x = -Math.PI / 2;
		sol.position.set(chemin(u0).x, -1, zDe(u0));
		scene.add(sol);
		// Des icônes plates qui flottent : un cercle, un triangle, un carré, en aplat pur.
		const formes = [new THREE.CircleGeometry(1.2, 40), new THREE.CircleGeometry(1.3, 3), new THREE.PlaneGeometry(2, 2)].map(garder);
		const aplats = [0xc9412e, 0xf2b25c, 0xffffff, 0x14393a].map((c) => garder(new THREE.MeshBasicMaterial({ color: c, side: THREE.DoubleSide })));
		const flottants: THREE.Mesh[] = [];
		for (let k = 0; k < Math.round(14 * dense); k++) {
			const f = new THREE.Mesh(formes[k % 3], aplats[k % 4]);
			const u = u0 + (k / 14 - 0.5) * PART;
			f.position.copy(aCote(u, (k % 2 ? 1 : -1) * (3.5 + Math.random() * 6), 3 + Math.random() * 6));
			scene.add(f);
			flottants.push(f);
		}
		anims.push((t) => flottants.forEach((f, k) => (f.rotation.y = t * 0.4 + k)));
	}
	details(2);
	regrouper(2, avant3);

	// --- 2018 : la ville la nuit, tout le monde chez soi, des fenêtres allumées ---
	const avant4 = scene.children.length;
	{
		const u0 = centre(3);
		const fenetre = garder(new THREE.PlaneGeometry(0.9, 1.2));
		const allume = garder(new THREE.MeshBasicMaterial({ color: 0xffffff, fog: true }));
		const n = Math.round(1400 * dense);
		const fenetres = new THREE.InstancedMesh(fenetre, allume, n);
		const m = new THREE.Matrix4();
		const c = new THREE.Color();
		const etats: { k: number; v: number; base: THREE.Color }[] = [];
		for (let k = 0; k < n; k++) {
			const cote = k % 2 ? 1 : -1;
			const u = u0 + (Math.random() - 0.5) * PART * 1.1;
			const p = chemin(u);
			const etage = Math.floor(Math.random() * 14);
			const x = p.x + cote * (6 + Math.floor(Math.random() * 3) * 1.6);
			m.makeRotationY(cote * -Math.PI / 2).setPosition(x, etage * 1.7 - 0.5, Math.round(p.z / 1.4) * 1.4);
			fenetres.setMatrixAt(k, m);
			const r = Math.random();
			const base = new THREE.Color(r < 0.45 ? 0xffc477 : r < 0.6 ? 0x8c96ff : r < 0.7 ? 0x9fe7ff : 0x1a1d27);
			fenetres.setColorAt(k, base);
			etats.push({ k, v: Math.random() * 100, base });
		}
		scene.add(fenetres);
		// Les façades, sombres, derrière les fenêtres.
		const facade = garder(new THREE.MeshStandardMaterial({ color: 0x0c0e15, roughness: 0.9 }));
		for (const cote of [-1, 1]) {
			const p = chemin(u0);
			const mur = new THREE.Mesh(garder(new THREE.BoxGeometry(6, 26, PART * LONG * 0.9)), facade);
			mur.position.set(p.x + cote * 10.4, 12, p.z);
			scene.add(mur);
		}
		// De temps en temps, quelqu'un éteint ou rallume. Lentement : rien ne clignote.
		anims.push((t, u) => {
			if (Math.abs(u - u0) > PART * 1.2) return;
			for (let i = 0; i < 6; i++) {
				const e = etats[Math.floor(Math.random() * etats.length)];
				const allumee = Math.sin(t * 0.15 + e.v) > -0.3;
				c.copy(allumee ? e.base : new THREE.Color(0x1a1d27));
				fenetres.setColorAt(e.k, c);
			}
			if (fenetres.instanceColor) fenetres.instanceColor.needsUpdate = true;
		});
		const lune = new THREE.Mesh(garder(new THREE.CircleGeometry(4, 48)), garder(new THREE.MeshBasicMaterial({ color: 0xdfe4ff, fog: false })));
		const pl = chemin(u0 + 0.05);
		lune.position.set(pl.x + 6, 30, pl.z - 40);
		scene.add(lune);
	}
	details(3);
	regrouper(3, avant4);

	// --- 2022 : des cases qui s'assemblent, et au milieu un champ où l'on tape ---
	const avant5 = scene.children.length;
	{
		const u0 = centre(4);
		const bloc = garder(new RoundedBoxGeometry(1, 1, 1, 2, 0.12));
		const mat = garder(new THREE.MeshStandardMaterial({ roughness: 0.55 }));
		const cols = 9, rangs = 7;
		const n = cols * rangs * 2;
		const blocs = new THREE.InstancedMesh(bloc, mat, n);
		const teintes = [0xd9f26a, 0x1b1b1f, 0xf1ede2, 0xffffff, 0xff8f7a].map((c) => new THREE.Color(c));
		const places: { p: THREE.Vector3; s: THREE.Vector3; v: number; cote: number }[] = [];
		let k = 0;
		for (const cote of [-1, 1]) {
			for (let i = 0; i < cols; i++)
				for (let j = 0; j < rangs; j++) {
					const u = u0 - PART * 0.35 + (i / cols) * PART * 0.7;
					const p = chemin(u);
					const l = 1 + (((i * 7 + j * 3) % 3) === 0 ? 1 : 0);
					places.push({ p: new THREE.Vector3(p.x + cote * 6.5, j * 1.9, p.z), s: new THREE.Vector3(0.6, 1.75, 2.2 * l * 0.85), v: Math.random(), cote });
					blocs.setColorAt(k++, teintes[(i + j * 2 + (cote > 0 ? 1 : 0)) % teintes.length]);
				}
		}
		blocs.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
		scene.add(blocs);
		const m = new THREE.Matrix4();
		const q = new THREE.Quaternion();
		const v = new THREE.Vector3();
		anims.push((_t, u) => {
			if (Math.abs(u - u0) > PART * 1.3) return;
			// Les cases arrivent de loin et se rangent quand on approche.
			const cam = zDe(u);
			places.forEach((pl, i) => {
				const d = 1 - Math.max(0, Math.min(1, (cam - pl.p.z - 10) / 30 - pl.v * 0.3));
				const k2 = 1 - (1 - d) ** 3;
				v.set(pl.p.x + pl.cote * (1 - k2) * 18, pl.p.y + (1 - k2) * 14 * (pl.v - 0.3), pl.p.z);
				q.setFromAxisAngle(new THREE.Vector3(1, 0.3, 0).normalize(), (1 - k2) * 3);
				m.compose(v, q, pl.s);
				blocs.setMatrixAt(i, m);
			});
			blocs.instanceMatrix.needsUpdate = true;
		});
		// Le champ de saisie, au milieu du chemin, avec son curseur.
		const champ = new THREE.Group();
		const cadre = new THREE.Mesh(garder(new RoundedBoxGeometry(12, 1.6, 0.3, 4, 0.7)), garder(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.4 })));
		champ.add(cadre);
		// Le champ tape ce que le visiteur a écrit dans l'ouverture : c'est comme ça que Pingu est parti.
		try {
			await document.fonts.load('110px "Instrument Serif"');
		} catch {
			/* police de secours */
		}
		const toileChamp = document.createElement('canvas');
		toileChamp.width = 1400;
		toileChamp.height = 200;
		const cc = toileChamp.getContext('2d')!;
		const tex = garder(new THREE.CanvasTexture(toileChamp));
		tex.colorSpace = THREE.SRGBColorSpace;
		const INVITE = 'Demandez ce que vous voulez…';
		const phrase = (opts.saisie || 'emmène-moi loin').slice(0, 34);
		let affiche = '';
		function ecrireChamp(texte: string, gris: boolean) {
			if (texte === affiche) return;
			affiche = texte;
			cc.clearRect(0, 0, 1400, 200);
			cc.font = '110px "Instrument Serif", Georgia, serif';
			cc.textBaseline = 'middle';
			cc.fillStyle = gris ? '#8a8a90' : '#1b1b1f';
			cc.fillText(texte, 20, 104, 1360);
			tex.needsUpdate = true;
		}
		ecrireChamp(INVITE, true);
		const ecrit = panneau(tex, 10.5, 1.5);
		ecrit.position.set(-0.4, 0, 0.17);
		champ.add(ecrit);
		const curseur = new THREE.Mesh(garder(new THREE.PlaneGeometry(0.06, 0.9)), garder(new THREE.MeshBasicMaterial({ color: 0x1b1b1f })));
		curseur.position.set(-5, 0, 0.17);
		champ.add(curseur);
		const pc = chemin(u0 + 0.03);
		champ.position.set(pc.x, pc.y + 2.2, pc.z);
		scene.add(champ);
		// Le message part : une colonne de lumière monte du champ, comme le voyage de Pingu.
		const colonne = new THREE.Mesh(
			garder(new THREE.CylinderGeometry(0.5, 1.4, 40, 32, 1, true)),
			garder(new THREE.MeshBasicMaterial({ color: 0xf2b25c, transparent: true, opacity: 0, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }))
		);
		colonne.position.set(pc.x, pc.y + 22, pc.z);
		scene.add(colonne);
		const matCol = colonne.material as THREE.MeshBasicMaterial;
		let debut = -1;
		anims.push((t, u) => {
			if (Math.abs(u - u0) > PART * 1.1) {
				debut = -1;
				return;
			}
			if (debut < 0) debut = t;
			const cycle = (t - debut) % 11;
			if (cycle < 1.6) ecrireChamp(INVITE, true);
			else if (cycle < 1.6 + phrase.length * 0.09) ecrireChamp(phrase.slice(0, Math.ceil((cycle - 1.6) / 0.09)), false);
			else ecrireChamp(phrase, false);
			const tape = cycle >= 1.6;
			const larg = tape ? Math.min(1, cc.measureText(affiche).width / 1400) : 0;
			curseur.position.x = -5.2 + larg * 10.5 + 0.1;
			curseur.visible = Math.sin(t * 6) > 0;
			const envoi = 1.6 + phrase.length * 0.09 + 1.2;
			const k = cycle > envoi ? Math.max(0, 1 - (cycle - envoi) / 3.5) : 0;
			matCol.opacity = k * 0.55;
			colonne.scale.set(1 + (1 - k) * 0.6, 1, 1 + (1 - k) * 0.6);
		});
	}
	details(4);
	regrouper(4, avant5);

	// --- 2027 : l'éblouissement. Des centres de calcul géants, des écrans partout, trop de lumière ---
	const avant6 = scene.children.length;
	{
		const u0 = centre(5);
		// Des allées de baies de serveurs, avec leurs diodes qui courent.
		const baie = garder(new THREE.BoxGeometry(1.6, 7, 1.2));
		const metal = garder(new THREE.MeshStandardMaterial({ color: 0x1c2733, roughness: 0.35, metalness: 0.7 }));
		const nb = Math.round(56 * dense);
		const baies = new THREE.InstancedMesh(baie, metal, nb);
		const diode = garder(new THREE.PlaneGeometry(1.2, 0.05));
		const lueurs = garder(new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false }));
		const parBaie = 18;
		const diodes = new THREE.InstancedMesh(diode, lueurs, nb * parBaie);
		const m = new THREE.Matrix4();
		const c = new THREE.Color();
		const vies: number[] = [];
		for (let k = 0; k < nb; k++) {
			const cote = k % 2 ? 1 : -1;
			const u = u0 - PART * 0.45 + (Math.floor(k / 2) / (nb / 2)) * PART * 0.9;
			const p = chemin(u);
			const x = p.x + cote * 5.2;
			m.makeTranslation(x, 2.5, p.z);
			baies.setMatrixAt(k, m);
			for (let d = 0; d < parBaie; d++) {
				m.makeRotationY(cote * -Math.PI / 2).setPosition(x - cote * 0.61, -0.6 + d * 0.36, p.z);
				diodes.setMatrixAt(k * parBaie + d, m);
				diodes.setColorAt(k * parBaie + d, c.setHex(d % 5 === 0 ? 0x7cf7ff : 0x2b9fff));
				vies.push(Math.random() * 10);
			}
		}
		scene.add(baies, diodes);
		// Des écrans flottants partout, qui répondent tous en même temps.
		const ecranTex = garder(texture((cx, l) => {
			const g = cx.createLinearGradient(0, 0, 0, l);
			g.addColorStop(0, 'rgba(140,240,255,0.95)');
			g.addColorStop(1, 'rgba(40,120,255,0.55)');
			cx.fillStyle = g;
			cx.fillRect(0, 0, l, l);
			cx.fillStyle = 'rgba(255,255,255,0.9)';
			for (let y = 30; y < l - 20; y += 22) cx.fillRect(22, y, (l - 44) * (0.35 + Math.random() * 0.65), 8);
			cx.strokeStyle = 'rgba(255,255,255,0.9)';
			cx.lineWidth = 6;
			cx.strokeRect(3, 3, l - 6, l - 6);
		}));
		const ecranMat = garder(new THREE.MeshBasicMaterial({ map: ecranTex, transparent: true, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }));
		const plan = garder(new THREE.PlaneGeometry(2.4, 1.6));
		const ecrans: { o: THREE.Mesh; y: number; v: number }[] = [];
		for (let k = 0; k < Math.round(30 * dense); k++) {
			const e = new THREE.Mesh(plan, ecranMat);
			const u = u0 + (Math.random() - 0.5) * PART;
			const y = 2 + Math.random() * 9;
			e.position.copy(aCote(u, (Math.random() < 0.5 ? -1 : 1) * (1.6 + Math.random() * 3), y));
			e.rotation.y = (Math.random() - 0.5) * 1.2;
			e.scale.setScalar(0.6 + Math.random() * 1.2);
			scene.add(e);
			ecrans.push({ o: e, y, v: Math.random() * 6 });
		}
		// Au plafond, des câbles de lumière qui filent vers l'avant.
		const fil = garder(new THREE.BoxGeometry(0.06, 0.06, PART * LONG));
		for (let k = 0; k < 7; k++) {
			const f = new THREE.Mesh(fil, lueurs);
			const p = chemin(u0);
			f.position.set(p.x + (k - 3) * 1.4, 9.5 + (k % 2) * 0.4, p.z);
			scene.add(f);
		}
		anims.push((t, u) => {
			if (Math.abs(u - u0) > PART * 1.1) return;
			for (let i = 0; i < vies.length; i += 3) {
				const allume = Math.sin(t * 2 + vies[i]) > 0;
				diodes.setColorAt(i, c.setHex(allume ? 0x7cf7ff : 0x0d3a66));
			}
			if (diodes.instanceColor) diodes.instanceColor.needsUpdate = true;
			ecrans.forEach((e, k) => {
				e.o.position.y = e.y + Math.sin(t * 0.7 + e.v) * 0.25;
				e.o.rotation.y += Math.sin(t * 0.3 + k) * 0.002;
			});
			// À la sortie de l'époque, la panne : les lumières s'éteignent.
			const panne = lisse(u0 + PART * 0.25, u0 + PART * 0.5, u);
			lueurs.color.setScalar(1 - panne * 0.92);
			ecranMat.opacity = 1 - panne;
		});
	}
	details(5);
	regrouper(5, avant6);


	// --- 2034 : la sobriété, une ville tracée en ambre, des éoliennes, un robot jardinier ---
	const avant7 = scene.children.length;
	{
		const u0 = centre(6);
		const ambre = garder(new THREE.LineBasicMaterial({ color: 0xf2b25c, transparent: true, opacity: 0.85 }));
		const doux = garder(new THREE.LineBasicMaterial({ color: 0xf2b25c, transparent: true, opacity: 0.25 }));
		const boite = garder(new THREE.EdgesGeometry(new THREE.BoxGeometry(1, 1, 1)));
		for (let k = 0; k < Math.round(60 * dense); k++) {
			const cote = k % 2 ? 1 : -1;
			const u = u0 + (Math.random() - 0.5) * PART * 1.1;
			const h = 2 + Math.random() ** 2 * 14;
			const imm = new THREE.LineSegments(boite, Math.random() < 0.4 ? ambre : doux);
			imm.scale.set(2 + Math.random() * 3, h, 2 + Math.random() * 3);
			imm.position.copy(aCote(u, cote * (7 + Math.random() * 18), h / 2 - 1));
			scene.add(imm);
		}
		// Le sol : une grille d'ambre très faible, comme un plan d'architecte.
		const grille = new THREE.GridHelper(120, 60, 0xf2b25c, 0x3a2a18);
		(grille.material as THREE.Material).transparent = true;
		(grille.material as THREE.Material).opacity = 0.35;
		grille.position.set(chemin(u0).x, -1, zDe(u0));
		scene.add(grille);
		aJeter.push(grille.geometry, grille.material as THREE.Material);
		// Des éoliennes lentes.
		const pales: THREE.Group[] = [];
		const mat = garder(new THREE.MeshStandardMaterial({ color: 0x2a221c, roughness: 0.8, emissive: 0x3a2610 }));
		const mat2 = garder(new THREE.MeshBasicMaterial({ color: 0xf2b25c }));
		for (let k = 0; k < 5; k++) {
			const p = aCote(u0 + (k - 2) * 0.02, (k % 2 ? 1 : -1) * (14 + k * 3), 0);
			const mat3 = new THREE.Mesh(garder(new THREE.CylinderGeometry(0.15, 0.3, 16, 8)), mat);
			mat3.position.set(p.x, 7, p.z);
			const rotor = new THREE.Group();
			for (let b = 0; b < 3; b++) {
				const pale = new THREE.Mesh(garder(new THREE.BoxGeometry(0.25, 6.5, 0.05)), mat2);
				pale.position.y = 3.2;
				const bras = new THREE.Group();
				bras.rotation.z = (b * Math.PI * 2) / 3;
				bras.add(pale);
				rotor.add(bras);
			}
			rotor.position.set(p.x, 15, p.z + 0.4);
			scene.add(mat3, rotor);
			pales.push(rotor);
		}
		// Un petit robot qui arrose un jardin lumineux, au bord du chemin.
		const robot = new THREE.Group();
		const corps = new THREE.Mesh(garder(new THREE.CapsuleGeometry(0.5, 0.7, 6, 16)), garder(new THREE.MeshStandardMaterial({ color: 0x3a302a, roughness: 0.5, metalness: 0.4 })));
		const tete = new THREE.Mesh(garder(new THREE.SphereGeometry(0.42, 24, 16)), corps.material);
		tete.position.y = 1.05;
		const oeil = garder(new THREE.SphereGeometry(0.07, 10, 8));
		for (const x of [-0.15, 0.15]) {
			const o = new THREE.Mesh(oeil, mat2);
			o.position.set(x, 1.1, 0.38);
			robot.add(o);
		}
		robot.add(corps, tete);
		const pr = aCote(u0 + 0.015, 3.2, 0);
		robot.position.copy(pr);
		scene.add(robot);
		const pousse = garder(new THREE.ConeGeometry(0.12, 0.6, 6));
		const vert = garder(new THREE.MeshBasicMaterial({ color: 0x9fe08a }));
		for (let k = 0; k < 24; k++) {
			const p = new THREE.Mesh(pousse, vert);
			p.position.set(pr.x - 1.5 + (k % 6) * 0.6, -0.7, pr.z - 1 + Math.floor(k / 6) * 0.6);
			scene.add(p);
		}
		const lueur = new THREE.PointLight(0x9fe08a, 6, 8, 2);
		lueur.position.set(pr.x, 0.5, pr.z);
		scene.add(lueur);
		anims.push((t) => {
			pales.forEach((r, k) => (r.rotation.z = t * (0.5 + k * 0.07)));
			robot.position.x = pr.x + Math.sin(t * 0.4) * 1.2;
			robot.rotation.y = Math.cos(t * 0.4) > 0 ? -0.6 : 0.6;
			tete.rotation.x = Math.sin(t * 1.3) * 0.15;
		});
	}
	details(6);
	regrouper(6, avant7);

	// --- 2046 : la banquise à l'aube, et l'IA obscure, une nuée immense et calme ---
	let reveler = (_k: number) => {};
	const centreNuee = new THREE.Vector3();
	const avant8 = scene.children.length;
	{
		const u0 = centre(7);
		const glace = new THREE.Mesh(garder(new THREE.CircleGeometry(90, 64)), garder(new THREE.MeshStandardMaterial({ color: 0x3a4258, roughness: 0.3, metalness: 0.2, envMapIntensity: 0.15 })));
		glace.rotation.x = -Math.PI / 2;
		const pg = chemin(1);
		glace.position.set(pg.x, -1, zDe(u0) - 50);
		scene.add(glace);
		// L'aube : une lueur posée sur l'horizon, derrière la nuée, et le soleil qui n'est pas encore levé.
		const lueur = panneau(
			garder(texture((c, l) => {
				const g = c.createLinearGradient(0, 0, 0, l);
				g.addColorStop(0, 'rgba(255,170,130,0)');
				g.addColorStop(0.62, 'rgba(255,170,130,0.55)');
				g.addColorStop(0.8, 'rgba(255,214,170,0.95)');
				g.addColorStop(1, 'rgba(255,214,170,0)');
				c.fillStyle = g;
				c.fillRect(0, 0, l, l);
			})),
			520,
			120,
			{ fog: false, blending: THREE.AdditiveBlending }
		);
		lueur.position.set(pg.x, 10, pg.z - 240);
		scene.add(lueur);
		const astre = new THREE.Mesh(garder(new THREE.CircleGeometry(16, 64)), garder(new THREE.MeshBasicMaterial({ color: 0xffc7a0, fog: false })));
		astre.position.set(pg.x + 75, -9, pg.z - 235);
		scene.add(astre);
		// La nuée : des milliers de points. Au moment de la révélation, ils dessinent Frugal.
		const n = Math.round(14000 * dense);
		const depart = new Float32Array(n * 3);
		const arrivee = new Float32Array(n * 3);
		const ici = new Float32Array(n * 3);
		for (let i = 0; i < n; i++) {
			// Une sphère qui respire.
			const a = Math.random() * Math.PI * 2;
			const b = Math.acos(2 * Math.random() - 1);
			const r = Math.random() < 0.82 ? 13 + Math.random() * 1.2 : 15 + Math.random() * 9;
			depart[i * 3] = r * Math.sin(b) * Math.cos(a);
			depart[i * 3 + 1] = r * Math.cos(b);
			depart[i * 3 + 2] = r * Math.sin(b) * Math.sin(a);
			// Frugal : une graine en forme de goutte, pointe en haut, avec deux yeux.
			const s = Math.random();
			let x: number, y: number;
			if (s < 0.22) {
				const cx = i % 2 ? 2.4 : -2.4;
				const t = Math.random() * Math.PI * 2;
				const rr = Math.sqrt(Math.random()) * 1.1;
				x = cx + rr * Math.cos(t) * 0.75;
				y = -2.6 + rr * Math.sin(t);
			} else {
				const t = Math.random() * Math.PI * 2;
				const k = Math.pow(Math.sin(t / 2), 0.8);
				x = 7 * Math.sin(t) * k;
				y = 7 * Math.cos(t) - 1;
				const dedans = Math.random() < 0.3 ? Math.random() * 0.9 : 1;
				x *= dedans;
				y = y * dedans + (1 - dedans) * -3;
			}
			arrivee[i * 3] = x;
			arrivee[i * 3 + 1] = y;
			arrivee[i * 3 + 2] = (Math.random() - 0.5) * 1.2;
		}
		ici.set(depart);
		const geo = garder(new THREE.BufferGeometry());
		geo.setAttribute('position', new THREE.BufferAttribute(ici, 3));
		const mat = garder(new THREE.PointsMaterial({ map: rond(), color: 0xffd2b8, size: 0.26, transparent: true, opacity: 0.95, depthWrite: false, blending: THREE.AdditiveBlending }));
		const nuee = new THREE.Points(geo, mat);
		const pn = chemin(1);
		nuee.position.set(pn.x, 13, pn.z - 40);
		nuee.scale.setScalar(1.15);
		centreNuee.copy(nuee.position);
		scene.add(nuee);
		// Les yeux de Frugal, qui s'allument au milieu de la nuée quand elle a pris sa forme.
		const texYeux = garder(texture((c, l) => {
			const g = c.createRadialGradient(l / 2, l / 2, 0, l / 2, l / 2, l / 2);
			g.addColorStop(0, 'rgba(255,250,235,1)');
			g.addColorStop(0.28, 'rgba(255,214,150,0.95)');
			g.addColorStop(0.6, 'rgba(242,178,92,0.35)');
			g.addColorStop(1, 'rgba(242,178,92,0)');
			c.fillStyle = g;
			c.fillRect(0, 0, l, l);
		}, 128));
		const matYeux = garder(new THREE.MeshBasicMaterial({ map: texYeux, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, toneMapped: false }));
		const geoOeil = garder(new THREE.PlaneGeometry(1, 1));
		const yeuxNuee = [-2.4, 2.4].map((x) => {
			const o = new THREE.Mesh(geoOeil, matYeux);
			o.position.set(x, -2.6, 1);
			o.scale.set(3.2, 4, 1);
			nuee.add(o);
			return o;
		});
		let rev = 0;
		reveler = (k) => (rev = k);
		anims.push((t, u) => {
			if (u < u0) return;
			const k = lisse(0.72, 1, rev);
			// Un clignement toutes les cinq secondes environ, comme Frugal.
			const c = (t % 5.2) / 5.2;
			const clin = c > 0.94 ? Math.abs(Math.cos(((c - 0.94) / 0.06) * Math.PI)) : 1;
			matYeux.opacity = k * (0.85 + Math.sin(t * 1.4) * 0.15);
			yeuxNuee.forEach((o) => o.scale.set(3.2, 4 * Math.max(0.08, clin), 1));
		});
		anims.push((t, u) => {
			if (u < u0 - PART) return;
			const k = lisse(0, 1, rev);
			const souffle = 1 + Math.sin(t * 0.6) * 0.04;
			for (let i = 0; i < n * 3; i += 3) {
				const tour = t * 0.05 * (1 - k);
				const x = depart[i], z = depart[i + 2];
				const xr = x * Math.cos(tour) - z * Math.sin(tour);
				const zr = x * Math.sin(tour) + z * Math.cos(tour);
				ici[i] = THREE.MathUtils.lerp(xr * souffle, arrivee[i], k);
				ici[i + 1] = THREE.MathUtils.lerp(depart[i + 1] * souffle, arrivee[i + 1], k);
				ici[i + 2] = THREE.MathUtils.lerp(zr * souffle, arrivee[i + 2], k);
			}
			geo.attributes.position.needsUpdate = true;
			mat.color.setHex(k > 0.5 ? 0xf2b25c : 0xffd2b8);
			mat.size = 0.14 + k * 0.05;
		});
	}
	details(7);
	regrouper(7, avant8);

	// --- Pingu, qui marche devant, et Frugal, la petite lumière qui le suit ---
	const pingu = new THREE.Group();
	{
		const bleu = garder(new THREE.MeshStandardMaterial({ color: 0x1f2a6b, roughness: 0.5 }));
		const blanc = garder(new THREE.MeshStandardMaterial({ color: 0xf5f3ee, roughness: 0.6 }));
		const bec = garder(new THREE.MeshStandardMaterial({ color: 0x8a4fd0, roughness: 0.4 }));
		const corps = new THREE.Mesh(garder(new THREE.SphereGeometry(0.5, 24, 18)), bleu);
		corps.scale.set(1, 1.35, 0.9);
		const ventre = new THREE.Mesh(garder(new THREE.SphereGeometry(0.42, 24, 18)), blanc);
		ventre.scale.set(0.9, 1.2, 0.6);
		ventre.position.set(0, -0.08, 0.2);
		const tete = new THREE.Mesh(garder(new THREE.SphereGeometry(0.36, 24, 18)), bleu);
		tete.position.y = 0.78;
		const nez = new THREE.Mesh(garder(new THREE.ConeGeometry(0.09, 0.28, 12)), bec);
		nez.rotation.x = Math.PI / 2;
		nez.position.set(0, 0.74, 0.38);
		const aile = garder(new THREE.SphereGeometry(0.2, 12, 10));
		const ailes = [-1, 1].map((c) => {
			const a = new THREE.Mesh(aile, bleu);
			a.scale.set(0.35, 1.3, 0.7);
			a.position.set(c * 0.5, 0, 0);
			return a;
		});
		const yeux = [-0.13, 0.13].map((x) => {
			const o = new THREE.Mesh(garder(new THREE.TorusGeometry(0.06, 0.018, 6, 12, Math.PI)), blanc);
			o.position.set(x, 0.86, 0.31);
			return o;
		});
		pingu.add(corps, ventre, tete, nez, ...ailes, ...yeux);
		pingu.scale.setScalar(0.8);
		scene.add(pingu);
		anims.push((t) => {
			// En marche, il bat des ailes ; à l'arrêt, il fait signe de la main.
			const bat = 0.05 + Math.min(1, allure * 40) * 0.15;
			ailes[0].rotation.z = 0.2 + Math.sin(t * 6) * bat;
			const salut = lisse(1.2, 2, repos);
			ailes[1].rotation.z = THREE.MathUtils.lerp(-0.2 - Math.sin(t * 6) * bat, -2.3 + Math.sin(t * 7) * 0.35, salut);
		});
	}
	const frugal = new THREE.Group();
	{
		const graine = new THREE.Mesh(garder(new THREE.SphereGeometry(0.16, 20, 14)), garder(new THREE.MeshBasicMaterial({ color: 0xf2b25c })));
		graine.scale.set(1, 1.25, 1);
		const halo = new THREE.Mesh(
			garder(new THREE.SphereGeometry(0.4, 20, 14)),
			garder(new THREE.MeshBasicMaterial({ color: 0xf2b25c, transparent: true, opacity: 0.18, depthWrite: false }))
		);
		const lumiere = new THREE.PointLight(0xf2b25c, 3, 6, 2);
		frugal.add(graine, halo, lumiere);
		scene.add(frugal);
	}

	// --- L'air de chaque époque : de la neige la nuit polaire, des reflets en 2006, de la poussière en 2010,
	// des étincelles de calcul en 2027, des cendres d'ambre en 2034, de la neige encore à l'aube ---
	const AIRS: [number, number, number][] = [
		// couleur, vitesse verticale, taille
		[0xffffff, 0.5, 0.09],
		[0x9a7a5a, 0.08, 0.05],
		[0xffffff, 0.15, 0.05],
		[0x8c96ff, 0.1, 0.05],
		[0xffffff, 0.12, 0.04],
		[0x7cf7ff, -0.6, 0.06],
		[0xf2b25c, -0.15, 0.05],
		[0xffffff, 0.35, 0.08]
	];
	const nAir = Math.round(900 * dense);
	const air = new Float32Array(nAir * 3);
	for (let i = 0; i < nAir * 3; i += 3) {
		air[i] = (Math.random() - 0.5) * 40;
		air[i + 1] = Math.random() * 20 - 4;
		air[i + 2] = -Math.random() * 40;
	}
	const geoAir = garder(new THREE.BufferGeometry());
	geoAir.setAttribute('position', new THREE.BufferAttribute(air, 3));
	const matAir = garder(new THREE.PointsMaterial({ map: rond(), color: 0xffffff, size: 0.1, transparent: true, opacity: 0.7, depthWrite: false }));
	const nuage = new THREE.Points(geoAir, matAir);
	nuage.frustumCulled = false;
	scene.add(nuage);
	let tAir = 0;
	anims.push((t, u) => {
		const e = ereEn(u);
		const i = Math.floor(e);
		const j = Math.min(7, i + 1);
		const f = lisse(0.2, 0.8, e - i);
		const nuit = 1 - lisse(DEBUT - 0.04, DEBUT + 0.02, u);
		const [ca, va, ta] = AIRS[i];
		const [cb, vb, tb] = AIRS[j];
		matAir.color.setHex(ca).lerp(c2.setHex(cb), f).lerp(c2.setHex(0xffffff), nuit);
		matAir.size = THREE.MathUtils.lerp(ta, tb, f);
		const v = THREE.MathUtils.lerp(va, vb, f) * (1 - nuit) + 0.5 * nuit;
		const dt = Math.min(0.1, t - (tAir || t));
		tAir = t;
		const cam = chemin(u);
		for (let k = 0; k < nAir * 3; k += 3) {
			air[k + 1] -= v * dt * (0.6 + (k % 7) * 0.1);
			air[k] += Math.sin(t * 0.5 + k) * dt * 0.2;
			if (air[k + 1] < -4) air[k + 1] += 24;
			if (air[k + 1] > 20) air[k + 1] -= 24;
		}
		geoAir.attributes.position.needsUpdate = true;
		nuage.position.set(cam.x, 0, cam.z);
	});

	// --- Le ciel et la lumière suivent l'époque ---
	const c1 = new THREE.Color();
	const c2 = new THREE.Color();
	// Le ciel rejoint la couleur voulue en douceur, quelle que soit la vitesse du voyage : jamais de flash.
	const ciel = new THREE.Color(0x070b18);
	const amb = new THREE.Color(0xffffff);
	const sol = new THREE.Color(0xffffff);
	let lisseCiel = 1;
	function teinter(u: number) {
		const e = ereEn(u);
		const i = Math.floor(e);
		const j = Math.min(7, i + 1);
		const f = lisse(0.2, 0.8, e - i);
		const a = TEINTES[i], b = TEINTES[j];
		c1.setHex(a.ciel).lerp(c2.setHex(b.ciel), f);
		// Avant la première époque, la nuit polaire.
		const nuit = 1 - lisse(DEBUT - 0.04, DEBUT + 0.02, u);
		c1.lerp(c2.setHex(0x070b18), nuit);
		ciel.lerp(c1, lisseCiel);
		(scene.background as THREE.Color).copy(ciel);
		brume.color.copy(ciel);
		brume.near = THREE.MathUtils.lerp(a.brume[0], b.brume[0], f);
		brume.far = THREE.MathUtils.lerp(a.brume[1], b.brume[1], f) * (1 - nuit * 0.4);
		amb.lerp(c1.setHex(a.ambiance).lerp(c2.setHex(b.ambiance), f), lisseCiel);
		ambiance.color.copy(amb);
		ambiance.intensity = THREE.MathUtils.lerp(a.force, b.force, f) * (1 - nuit * 0.6);
		sol.lerp(c1.setHex(a.lumiere).lerp(c2.setHex(b.lumiere), f), lisseCiel);
		soleil.color.copy(sol);
	}

	const ici = new THREE.Vector3();
	const devant = new THREE.Vector3();
	const vise = new THREE.Vector3();
	const c2v = new THREE.Vector3();
	let uCourant = 0;
	let uAvant = 0;
	let allure = 0;
	let repos = 0;
	const ouFrugal = new THREE.Vector3();
	const vers = new THREE.Vector3();
	let derniere = 0;
	let derniereP = 0;
	let rx = 0, ry = 0;

	return {
		poser(u, regardX, regardY) {
			uCourant = u;
			rx = regardX;
			ry = regardY;
		},
		dessiner(t) {
			// Environ 0,8 seconde pour qu'un changement de ciel soit fait aux deux tiers.
			lisseCiel = derniere ? 1 - Math.exp(-Math.min(0.1, t - derniere) / 0.8) : 1;
			derniere = t;
			const u = uCourant * 0.975;
			chemin(u, ici);
			chemin(Math.min(1.02, u + 0.02), devant);
			camera.position.copy(ici);
			camera.position.y += Math.sin(t * 0.8) * 0.06;
			vise.copy(devant);
			vise.x += rx * 3;
			vise.y += -ry * 2 - 0.3;
			// Au bout, on lève les yeux vers l'IA obscure.
			const fin = lisse(0.86, 0.97, u);
			vise.lerp(c2v.copy(centreNuee).setY(centreNuee.y - 4.5), fin);
			camera.lookAt(vise);
			// Pingu glisse devant, un peu sur le côté ; Frugal tourne autour de lui.
			const up = u + 0.019;
			const pp = chemin(up);
			const pa = chemin(Math.min(1.02, up + 0.004));
			const dt = Math.min(0.1, Math.max(0.001, t - (derniereP || t)));
			derniereP = t;
			allure += (Math.abs(u - uAvant) / dt - allure) * 0.1;
			uAvant = u;
			repos = allure < 0.004 ? repos + dt : 0;
			const marche = Math.min(1, allure * 40);
			pingu.position.set(pp.x + 1.6, pp.y - 1.9 + Math.abs(Math.sin(t * 7)) * 0.1 * marche, pp.z);
			pingu.lookAt(pa.x + 1.6, pp.y - 1.9, pa.z);
			pingu.rotateY(Math.PI);
			pingu.rotation.z = Math.sin(t * 7) * 0.1 * marche;
			// Frugal tourne autour de Pingu. Si un souvenir de l'époque est abîmé, il file vers l'année qui grésille.
			// L'année qu'on a devant soi : celle dont le panneau est entre 4 et 40 mètres.
			let ie = -1;
			for (let i = 0; i < 8; i++) {
				const d = DEBUT + i * PART + 0.012 + 14 / LONG - u;
				if (d > 0.006 && d < 0.06) ie = i;
			}
			const alerte = ie >= 0 && abimees[ie] && !!enseignes[ie];
			if (alerte) {
				const b = enseignes[ie].base;
				vers.set(b.x + Math.cos(t * 2.2) * 3.5, b.y + Math.sin(t * 3) * 0.8, b.z + 0.8);
			} else {
				vers.set(pingu.position.x + Math.cos(t * 1.2) * 0.9, pingu.position.y + 1.4 + Math.sin(t * 2) * 0.15, pingu.position.z + Math.sin(t * 1.2) * 0.9);
			}
			// Au bout du voyage, Frugal monte rejoindre la nuée : il retourne d'où il vient.
			if (fin > 0.6) vers.lerp(c2v.copy(centreNuee), lisse(0.6, 1, fin));
			ouFrugal.lerp(vers, alerte || fin > 0.6 ? 0.03 : 0.12);
			frugal.position.copy(ouFrugal);
			// Les années abîmées grésillent par à-coups, sans jamais changer la lumière de l'écran.
			enseignes.forEach((en, i) => {
				if (!en) return;
				const abime = abimees[i];
				const coup = abime && Math.sin(t * 1.3 + i * 2) > 0.8;
				const dx = coup ? (Math.sin(t * 37 + i) * 0.35) : 0;
				en.m.position.set(en.base.x + dx, en.base.y, en.base.z);
				en.fantomes[0].position.set(en.base.x + dx - (coup ? 0.28 : 0), en.base.y + (coup ? 0.06 : 0), en.base.z + 0.01);
				en.fantomes[1].position.set(en.base.x + dx + (coup ? 0.28 : 0), en.base.y, en.base.z + 0.02);
				for (const f of en.fantomes) (f.material as THREE.MeshBasicMaterial).opacity = coup ? 0.45 : abime ? 0.08 : 0;
			});
			soleil.position.set(ici.x - 20, ici.y + 30, ici.z + 10);
			soleil.target.position.copy(devant);
			teinter(u);
			const e = (u - DEBUT) / PART - 0.5;
			for (const { g, i } of groupes) g.visible = i < 0 ? u < DEBUT + PART * 0.7 : Math.abs(e - i) < (i === 7 ? 1.6 : i === 3 ? 0.72 : 0.82);
			for (const a of anims) a(t, u);
			rendu.render(scene, camera);
		},
		taille(l, h) {
			rendu.setSize(l, h, false);
			camera.aspect = l / h;
			camera.updateProjectionMatrix();
		},
		reveler: (k) => reveler(k),
		abimer: (eres) => (abimees = eres),
		detruire() {
			scene.traverse((o) => {
				const m = o as THREE.Mesh;
				m.geometry?.dispose?.();
				const mat = m.material as THREE.Material | THREE.Material[] | undefined;
				if (Array.isArray(mat)) mat.forEach((x) => x.dispose());
				else mat?.dispose?.();
			});
			aJeter.forEach((x) => x.dispose());
			rendu.dispose();
		}
	};
}

export { uDeZ };
