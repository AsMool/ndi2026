// Le voyage de 2026 à 2046 : un tunnel de cernes, comme une carotte de glace vue de l'intérieur.
import type { DefinitionScene } from './scene';

export const defauts = {
	/** Progression du voyage, 0 à 1. De 0.84 à 1 le tunnel s'ouvre sur le vide de 2046. */
	avance: 0,
	/** Vitesse de défilement, 0 à 1. */
	vitesse: 0.5,
	/** Tremblement, déchirures et aberration chromatique, 0 à 1. */
	chaos: 0,
	/** Fondu au noir, 0 à 1. */
	fondu: 0
};

export const phases: DefinitionScene['phases'] = {
	// Distance parcourue : départ lent, accélération, puis ralentissement à l'arrivée.
	trajet: {
		depart: 2.4,
		vitesse: (p) => {
			const a = Math.min(Math.max(p.avance, 0), 1);
			const lance = Math.min(a / 0.35, 1);
			const frein = Math.min(Math.max((a - 0.8) / 0.2, 0), 1);
			const profil = (0.2 + 0.8 * lance * lance * (3 - 2 * lance)) * (1 - 0.93 * frein * frein * (3 - 2 * frein));
			return (0.05 + 1.5 * p.vitesse) * profil + 1.2 * p.chaos;
		}
	}
};

export const tempsFige = 12;

export const source = /* glsl */ `
uniform float u_avance;
uniform float u_vitesse;
uniform float u_chaos;
uniform float u_fondu;
uniform float u_trajet;

const vec3 BLEU = vec3(0.200, 0.322, 0.627);   // #3352a0
const vec3 VIOLET = vec3(0.486, 0.275, 0.459); // #7c4675
const vec3 ROUGE = vec3(0.906, 0.200, 0.200);  // #e73333
const vec3 AMBRE = vec3(0.949, 0.698, 0.361);  // #f2b25c
const float NF = 30.0;                          // cases angulaires des filaments

// Le dégradé de Pingu, axe du temps.
vec3 teinte(float a) {
	vec3 c = mix(BLEU, VIOLET, smoothstep(0.0, 0.45, a));
	c = mix(c, ROUGE, smoothstep(0.45, 0.78, a));
	return mix(c, AMBRE, smoothstep(0.78, 1.0, a));
}

vec3 tunnel(vec2 p, float px, float t) {
	float av = sat(u_avance);
	float r = length(p) + 1e-4;
	vec2 dir = p / r;
	float th = atan(p.y, p.x) / TAU + 0.5;

	// Section organique : chaque cerne a sa forme, voisine de la précédente.
	float z0 = 0.45 / pow(r, 0.8) + u_trajet;
	float ond = bruit(dir * 1.3 + vec2(z0 * 0.21, -z0 * 0.13)) - 0.5;
	float ond2 = bruit(dir * 3.1 + vec2(-z0 * 0.4, 9.0)) - 0.5;
	float rho = r * (1.0 + 0.32 * ond + 0.08 * ond2);
	float prof = 0.45 / pow(rho, 0.8);
	float z = prof + u_trajet;
	float pente = rho / (0.8 * prof); // unités d'écran par unité de profondeur

	// Grands cernes : épaisseur et éclat inégaux, espacement irrégulier.
	float zc = z * 3.0 + 0.8 * bruit(vec2(z * 0.8, 3.0));
	float fc = fract(zc);
	float hc = h11(floor(zc + 0.5) * 1.7 + 2.0);
	float pc = pente / 3.0;
	float dc = min(fc, 1.0 - fc) * pc;
	float ep = px * mix(0.5, 1.9, hc * hc * hc);
	// l'éclat d'un cerne varie le long de son tour
	float tour = 0.45 + 1.1 * bruitP(vec2(th * 18.0, floor(zc + 0.5) * 7.0 + 0.5), 18.0);
	float net = smoothstep(2.5 * px, 9.0 * px, pc) * tour;
	float cerne = (1.0 - smoothstep(ep, ep + 1.3 * px, dc)) * mix(0.28, 1.0, hc) * net;
	float halo = exp(-dc / (9.0 * px)) * hc * hc * 0.30 * net;
	// Bois de printemps : un dégradé suit chaque cerne.
	float hb = h11(floor(zc) * 3.1 + 5.0);
	float bande = hb * hb * (1.0 - fc) * (1.0 - fc);

	// Cernes fins.
	float zf = z * 15.0 + 1.5 * bruit(vec2(z * 2.3, 11.0));
	float ff = fract(zf);
	float hf = h11(floor(zf + 0.5) * 2.3 + 1.0);
	float pf = pente / 15.0;
	float fin = (1.0 - smoothstep(0.4 * px, 1.5 * px, min(ff, 1.0 - ff) * pf)) * (0.13 + 0.40 * hf * hf);
	fin *= smoothstep(2.5 * px, 7.0 * px, pf);

	// Filaments : fils de lumière en hélice, qui naissent et s'éteignent, parcourus d'impulsions.
	float tf = th * NF + z * 4.2 + 0.8 * sin(z * 0.31);
	float idf = mod(floor(tf), NF);
	float lf = fract(tf) - 0.5;
	float h1 = h11(idf + 0.5);
	float h2 = h11(idf * 1.9 + 7.0);
	float centre = (h1 - 0.5) * 0.3 + 0.17 * sin(z * (0.9 + 1.3 * h2) + h1 * TAU);
	float ecart = abs(lf - centre);
	float df = ecart * (TAU / NF) * r;
	float pouls = bruit(vec2(z * 0.7 - t * (0.5 + h1), idf * 3.0));
	pouls = pouls * pouls * pouls;
	float vie = smoothstep(0.38, 0.72, bruit(vec2(z * 0.33 + h1 * 20.0, idf * 1.7))) * step(0.5, h2);
	float fil = (1.0 - smoothstep(0.3 * px, 1.4 * px, df)) * (0.07 + 1.3 * pouls);
	fil += exp(-df / (5.0 * px)) * 0.5 * pouls * (1.0 - smoothstep(0.05, 0.13, ecart));
	fil *= vie;

	// Cristaux en suspension, étirés par la vitesse.
	vec2 gp = vec2(th * 72.0, z * 4.0);
	vec2 ip = vec2(mod(floor(gp.x), 72.0), floor(gp.y));
	vec2 dv = (fract(gp) - 0.5 - (h22(ip + 31.0) - 0.5) * 0.6) * vec2(TAU / 72.0 * r, pente / 4.0 / (1.0 + 7.0 * u_vitesse));
	float hp = h21(ip + 3.0);
	float cristal = (1.0 - smoothstep(0.5 * px, 1.7 * px, length(dv))) * step(0.86, hp) * (hp - 0.7) * 3.3;

	// Brume de profondeur ; au centre, on voit déjà la couleur de ce qui vient.
	float brume = exp(-prof * 0.27);
	vec3 c = teinte(sat(av + 0.26 * exp(-rho * 3.5)));
	vec3 col = c * (0.035 + 0.02 * brume + 0.55 * bande * brume * tour) + vec3(0.010, 0.011, 0.020);
	// Les cernes défilent vite : moins d'éclat, pour qu'ils ne battent pas comme un stroboscope.
	col += mix(c, vec3(1.0), 0.12 * hc) * (cerne * 0.55 + halo * 0.7) * brume;
	col += c * fin * brume;
	col += mix(c, vec3(1.0), 0.28 + 0.4 * pouls) * fil * brume;
	col += mix(c, vec3(1.0), 0.4) * cristal * brume * brume * 0.7;
	col += teinte(sat(av + 0.3)) * exp(-r * 7.0) * 0.30;

	// Arrivée : la paroi s'efface sur le vide, une seule ligne d'horizon ambre.
	float ouv = smoothstep(0.84, 1.0, av);
	if (ouv > 0.0) {
		float R = ouv * ouv * 1.75 + ouv * 0.03;
		float mur = smoothstep(R * 0.72, R * 1.05 + 0.01, rho);
		col *= mur;
		float yh = p.y + 0.035;
		float bords = exp(-p.x * p.x / 0.20);
		float ligne = (1.0 - smoothstep(0.45 * px, 1.5 * px, abs(yh))) * bords;
		float halo = exp(-abs(yh) / 0.010) * 0.11 + exp(-max(yh, 0.0) / 0.10) * step(0.0, yh) * 0.022;
		vec3 vide = vec3(0.027, 0.031, 0.051) * mix(1.0, 0.75, step(yh, 0.0));
		vide += AMBRE * (ligne * 0.95 + halo * bords) * smoothstep(0.0, 0.6, ouv);
		col += vide * (1.0 - mur);
	}
	return col;
}

void main() {
	vec2 res = u_resolution;
	float ech = min(res.y, res.x * 1.25);
	vec2 p = (gl_FragCoord.xy - 0.5 * res) / ech;
	float px = u_px / ech;
	float t = u_temps;
	float ch = sat(u_chaos);

	// Le point de fuite respire et suit un peu le pointeur.
	p -= u_pointeur * 0.035 + 0.012 * vec2(sin(t * 0.31), cos(t * 0.23));

	vec3 col;
	if (ch > 0.002) {
		// Retour brutal : secousses, déchirures horizontales, canaux décalés.
		p += (vec2(bruit(vec2(t * 5.0, 1.0)), bruit(vec2(t * 4.0, 7.0))) - 0.5) * ch * 0.05;
		float tranche = floor(p.y * 16.0 + t * 7.0);
		// Les déchirures sautent lentement et la lumière ne vacille plus : rien qui clignote.
		float saut = floor(t * 3.0);
		p.x += (h11(tranche + saut * 3.3) - 0.5) * ch * ch * 0.16 * step(0.72, h11(tranche * 3.1 + saut));
		vec2 d = p * ch * 0.04 + vec2(ch * 0.004, 0.0);
		col = vec3(tunnel(p + d, px, t).r, tunnel(p, px, t).g, tunnel(p - d, px, t).b);
	} else {
		col = tunnel(p, px, t);
	}

	col *= 1.0 - 0.30 * smoothstep(0.4, 1.1, length(p));
	col = finir(col, 0.024, 1.0);
	gl_FragColor = vec4(col * (1.0 - sat(u_fondu)), 1.0);
}
`;
