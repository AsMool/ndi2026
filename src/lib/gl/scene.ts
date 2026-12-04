// Petit moteur WebGL : un triangle plein écran et un fragment shader par scène.
// Aucune dépendance, aucune texture. Le canvas doit être dimensionné en CSS.

import * as aurore from './aurore';
import * as tunnel from './tunnel';
import * as fond from './fond';

export type NomScene = 'aurore' | 'tunnel' | 'fond';

export interface Scene {
	/** Change des paramètres (interpolation à la charge de l'appelant). */
	regler(params: Record<string, number>): void;
	/** Position du pointeur normalisée, de -1 à 1, pour une parallaxe légère. */
	pointeur(x: number, y: number): void;
	pause(): void;
	reprendre(): void;
	detruire(): void;
}

type Params = Record<string, number>;

/** Ce qu'exporte chaque fichier de shader. */
export interface DefinitionScene {
	/** Corps du fragment shader ; l'en-tête commun est ajouté par le moteur. */
	source: string;
	/** Paramètres et valeurs par défaut : chacun devient l'uniform `u_<nom>`. */
	defauts: Params;
	/** Bornes des paramètres (0 à 1 si absent). Sert au labo. */
	bornes?: Record<string, [number, number]>;
	/** Phases intégrées image par image (uniform `u_<nom>`) : évite les sauts quand une vitesse change. */
	phases?: Record<string, { depart: number; vitesse: (p: Params, t: number) => number }>;
	/** Instant de l'image fixe du mode calme, en secondes. */
	tempsFige?: number;
	/** Vrai quand rien ne bouge avec ces paramètres : le moteur ne redessine alors que sur changement. */
	fige?: (p: Params) => boolean;
	/** Cadence maximale, en images par seconde (60 par défaut). */
	cadence?: number;
}

export const SCENES: Record<NomScene, DefinitionScene> = { aurore, tunnel, fond };

type GL = WebGLRenderingContext | WebGL2RenderingContext;

const DPR_MAX = 1.5;
const COTE_MAX = 4096;

const ATTRIBUTS: WebGLContextAttributes = {
	alpha: false,
	antialias: false,
	depth: false,
	stencil: false,
	premultipliedAlpha: false,
	preserveDrawingBuffer: false,
	powerPreference: 'low-power'
};

const SOMMETS = `attribute vec2 a_pos;
void main() { gl_Position = vec4(a_pos, 0.0, 1.0); }`;

// En-tête commun : uniforms du moteur, hachages sans sinus, bruit de valeur, grain.
const ENTETE = /* glsl */ `
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
uniform float u_temps;
uniform vec2 u_resolution;
uniform vec2 u_pointeur;
uniform float u_px; // pixels du canvas par pixel CSS

const float PI = 3.14159265;
const float TAU = 6.2831853;

float sat(float x) { return clamp(x, 0.0, 1.0); }
mat2 rot(float a) { float c = cos(a), s = sin(a); return mat2(c, -s, s, c); }

float h11(float p) { p = fract(p * 0.1031); p *= p + 33.33; p *= p + p; return fract(p); }
float h21(vec2 p) {
	vec3 q = fract(vec3(p.xyx) * 0.1031);
	q += dot(q, q.yzx + 33.33);
	return fract((q.x + q.y) * q.z);
}
vec2 h22(vec2 p) {
	vec3 q = fract(vec3(p.xyx) * vec3(0.1031, 0.1030, 0.0973));
	q += dot(q, q.yzx + 33.33);
	return fract((q.xx + q.yz) * q.zy);
}
float bruit(vec2 p) {
	vec2 i = floor(p), f = fract(p);
	vec2 u = f * f * (3.0 - 2.0 * f);
	return mix(mix(h21(i), h21(i + vec2(1.0, 0.0)), u.x),
		mix(h21(i + vec2(0.0, 1.0)), h21(i + vec2(1.0, 1.0)), u.x), u.y);
}
// Bruit périodique en x, pour les angles.
float bruitP(vec2 p, float per) {
	vec2 i = floor(p), f = fract(p);
	vec2 u = f * f * (3.0 - 2.0 * f);
	float x0 = mod(i.x, per), x1 = mod(i.x + 1.0, per);
	return mix(mix(h21(vec2(x0, i.y)), h21(vec2(x1, i.y)), u.x),
		mix(h21(vec2(x0, i.y + 1.0)), h21(vec2(x1, i.y + 1.0)), u.x), u.y);
}
// Grain fin et tramage contre les bandes ; anime = 0 pour un grain immobile.
vec3 finir(vec3 c, float grain, float anime) {
	vec2 f = gl_FragCoord.xy;
	float d = fract(u_temps * 7.31) * 113.0 * anime;
	float n = h21(f + d) + h21(f * 1.37 + 19.0 + d) - 1.0;
	return c + n * (grain + 1.0 / 255.0);
}
`;

/** Extensions des canvas dont le contexte a été rendu par `detruire()`, pour pouvoir le rouvrir. */
const rendus = new WeakMap<HTMLCanvasElement, WEBGL_lose_context>();
/** Sans ce refus, le navigateur n'autorise pas la restauration d'un contexte perdu. */
const retenir = (e: Event) => e.preventDefault();

function compiler(gl: GL, type: number, source: string): WebGLShader | null {
	const s = gl.createShader(type);
	if (!s) return null;
	gl.shaderSource(s, source);
	gl.compileShader(s);
	if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) {
		if (import.meta.env.DEV) console.warn('[gl] compilation :', gl.getShaderInfoLog(s));
		gl.deleteShader(s);
		return null;
	}
	return s;
}

const borner = (v: number) => (v < -1 ? -1 : v > 1 ? 1 : v);

export function creerScene(
	canvas: HTMLCanvasElement,
	nom: NomScene,
	options: { calme?: boolean; echelle?: number } = {}
): Scene | null {
	if (typeof window === 'undefined' || !canvas) return null;
	const def = SCENES[nom];
	if (!def) return null;

	let contexte: GL | null = null;
	try {
		contexte =
			(canvas.getContext('webgl2', ATTRIBUTS) as WebGL2RenderingContext | null) ??
			(canvas.getContext('webgl', ATTRIBUTS) as WebGLRenderingContext | null);
	} catch {
		contexte = null;
	}
	if (!contexte) return null;
	const gl: GL = contexte;

	const calme =
		options.calme ?? window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
	const echelle = Math.min(Math.max(options.echelle ?? 1, 0.1), 1);

	const params: Params = { ...def.defauts };
	const phases: Params = {};
	for (const k in def.phases) phases[k] = def.phases[k].depart;
	const noms = ['temps', 'resolution', 'pointeur', 'px', ...Object.keys(params), ...Object.keys(phases)];
	const uniformes = new Map<string, WebGLUniformLocation | null>();

	let programme: WebGLProgram | null = null;
	let tampon: WebGLBuffer | null = null;
	let pret = false;
	let detruit = false;

	let temps = calme ? (def.tempsFige ?? 0) : 0;
	let dernier = 0;
	let raf = 0;
	let sale = true;
	let enPause = false;
	let visible = true;
	let onglet = !document.hidden;

	let densite = 1;
	let qualite = 1; // baisse si la machine ne suit pas
	let lenteurs = 0;
	const cadence = def.cadence ?? 60;

	let pointeurX = 0;
	let pointeurY = 0;
	let cibleX = 0;
	let cibleY = 0;

	function monter(): boolean {
		const vs = compiler(gl, gl.VERTEX_SHADER, SOMMETS);
		const fs = vs && compiler(gl, gl.FRAGMENT_SHADER, ENTETE + def.source);
		const p = fs && gl.createProgram();
		if (!vs || !fs || !p) {
			if (vs) gl.deleteShader(vs);
			if (fs) gl.deleteShader(fs);
			return false;
		}
		gl.attachShader(p, vs);
		gl.attachShader(p, fs);
		gl.bindAttribLocation(p, 0, 'a_pos');
		gl.linkProgram(p);
		// Marqués pour suppression : libérés avec le programme.
		gl.deleteShader(vs);
		gl.deleteShader(fs);
		if (!gl.getProgramParameter(p, gl.LINK_STATUS)) {
			if (import.meta.env.DEV) console.warn('[gl] édition de liens :', gl.getProgramInfoLog(p));
			gl.deleteProgram(p);
			return false;
		}
		programme = p;
		tampon = gl.createBuffer();
		gl.bindBuffer(gl.ARRAY_BUFFER, tampon);
		// Un seul triangle qui déborde : couvre l'écran sans couture.
		gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
		gl.enableVertexAttribArray(0);
		gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
		gl.useProgram(p);
		gl.disable(gl.DEPTH_TEST);
		gl.disable(gl.BLEND);
		uniformes.clear();
		for (const n of noms) uniformes.set(n, gl.getUniformLocation(p, 'u_' + n));
		return true;
	}

	const u = (n: string) => uniformes.get(n) ?? null;

	function mesurer(): boolean {
		const dpr = Math.min(window.devicePixelRatio || 1, DPR_MAX);
		densite = dpr * echelle * qualite;
		const l = Math.min(COTE_MAX, Math.max(1, Math.round(canvas.clientWidth * densite)));
		const h = Math.min(COTE_MAX, Math.max(1, Math.round(canvas.clientHeight * densite)));
		if (l === canvas.width && h === canvas.height) return false;
		canvas.width = l;
		canvas.height = h;
		return true;
	}

	function dessiner() {
		if (!pret) return;
		const l = canvas.width;
		const h = canvas.height;
		if (l < 2 || h < 2) return;
		gl.viewport(0, 0, l, h);
		gl.uniform1f(u('temps'), temps);
		gl.uniform2f(u('resolution'), l, h);
		gl.uniform2f(u('pointeur'), pointeurX, -pointeurY); // y vers le haut dans les shaders
		gl.uniform1f(u('px'), densite);
		for (const k in params) gl.uniform1f(u(k), params[k]);
		for (const k in phases) gl.uniform1f(u(k), phases[k]);
		gl.drawArrays(gl.TRIANGLES, 0, 3);
		sale = false;
	}

	const actif = () => pret && !detruit && !enPause && visible && onglet;
	const immobile = () => calme || (def.fige?.(params) ?? false);

	function planifier() {
		if (raf || !actif()) return;
		if (immobile() && !sale) return;
		raf = requestAnimationFrame(image);
	}

	function arreter() {
		if (raf) cancelAnimationFrame(raf);
		raf = 0;
		dernier = 0;
	}

	function image(maintenant: number) {
		raf = 0;
		if (!actif()) return;
		if (immobile()) {
			dernier = 0;
			if (sale) dessiner();
			return;
		}
		const ecart = dernier ? maintenant - dernier : 0;
		// Plafond de cadence : on saute l'image si la précédente est trop proche.
		if (dernier && ecart < 1000 / cadence - 4) {
			planifier();
			return;
		}
		dernier = maintenant;
		const dt = Math.min(ecart / 1000, 0.1);
		temps += dt;
		for (const k in def.phases) phases[k] += dt * def.phases[k].vitesse(params, temps);
		const lissage = 1 - Math.exp(-dt * 5);
		pointeurX += (cibleX - pointeurX) * lissage;
		pointeurY += (cibleY - pointeurY) * lissage;

		// Si la machine ne suit pas, on rend plus petit (jamais sous 60 %).
		if (ecart > (1000 / cadence) * 1.6) lenteurs++;
		else lenteurs = Math.max(0, lenteurs - 2);
		if (lenteurs > 45 && qualite > 0.6) {
			qualite = Math.max(0.6, qualite * 0.8);
			lenteurs = 0;
			mesurer();
		}

		dessiner();
		planifier();
	}

	function basculer() {
		if (actif()) planifier();
		else arreter();
	}

	const surVisibilite = () => {
		onglet = !document.hidden;
		basculer();
	};
	const surPerte = () => {
		pret = false;
		arreter();
	};
	const surRetour = () => {
		if (detruit) return;
		pret = monter();
		sale = true;
		mesurer();
		planifier();
	};

	if (gl.isContextLost()) {
		// Le canvas sort d'un `detruire()` : on rouvre son contexte, la scène démarre à son retour.
		const ext = rendus.get(canvas);
		if (!ext) return null;
		const rouvrir = () => {
			if (detruit || !gl.isContextLost()) return;
			try {
				ext.restoreContext();
			} catch {
				// le navigateur refuse encore : nouvel essai ci-dessous
			}
		};
		setTimeout(rouvrir, 0);
		setTimeout(rouvrir, 80);
	} else {
		pret = monter();
		if (!pret) return null;
	}

	canvas.addEventListener('webglcontextlost', retenir);
	canvas.addEventListener('webglcontextlost', surPerte);
	canvas.addEventListener('webglcontextrestored', surRetour);
	document.addEventListener('visibilitychange', surVisibilite);

	const redim =
		typeof ResizeObserver === 'undefined'
			? null
			: new ResizeObserver(() => {
					// Changer la taille efface le canvas : on redessine tout de suite, même en pause.
					if (mesurer()) {
						sale = true;
						dessiner();
						planifier();
					}
				});
	redim?.observe(canvas);

	const vue =
		typeof IntersectionObserver === 'undefined'
			? null
			: new IntersectionObserver((entrees) => {
					visible = entrees[entrees.length - 1]?.isIntersecting ?? true;
					basculer();
				});
	vue?.observe(canvas);

	mesurer();
	planifier();

	return {
		regler(nouveaux) {
			let change = false;
			for (const k in nouveaux) {
				const v = nouveaux[k];
				if (k in params && Number.isFinite(v) && params[k] !== v) {
					params[k] = v;
					change = true;
				}
			}
			if (change) {
				sale = true;
				planifier();
			}
		},
		pointeur(x, y) {
			if (calme) return;
			cibleX = borner(x);
			cibleY = borner(y);
		},
		pause() {
			enPause = true;
			arreter();
		},
		reprendre() {
			enPause = false;
			planifier();
		},
		detruire() {
			if (detruit) return;
			detruit = true;
			arreter();
			redim?.disconnect();
			vue?.disconnect();
			document.removeEventListener('visibilitychange', surVisibilite);
			canvas.removeEventListener('webglcontextlost', surPerte);
			canvas.removeEventListener('webglcontextrestored', surRetour);
			if (!gl.isContextLost()) {
				gl.bindBuffer(gl.ARRAY_BUFFER, null);
				gl.useProgram(null);
				if (tampon) gl.deleteBuffer(tampon);
				if (programme) gl.deleteProgram(programme);
				const ext = gl.getExtension('WEBGL_lose_context');
				if (ext) {
					rendus.set(canvas, ext);
					ext.loseContext();
				}
			}
			programme = null;
			tampon = null;
			pret = false;
		}
	};
}
