// Arrière-plan du couloir du musée : huit styles, un par époque, fondus entre voisins.
import type { DefinitionScene } from './scene';

export const defauts = {
	/** Époque, nombre réel de 0 à 7 : entre deux entiers, fondu entre les deux styles. */
	ere: 0,
	/** Salle 8 : la ligne d'horizon monte et s'élargit en lueur d'aube, 0 à 1. */
	aube: 0,
	/** Position de défilement normalisée, pour une parallaxe verticale lente. */
	defilement: 0,
	/** Onde de lumière d'un souvenir réparé : l'appelant l'anime de 0 à 1. */
	repare: 0
};

export const bornes: DefinitionScene['bornes'] = { ere: [0, 7] };

export const tempsFige = 20;

// Derrière du texte : 30 images/s suffisent.
export const cadence = 30;

// Seuls le web brillant (0), le mode sombre (3) et le papier électronique (5) bougent.
const IMMOBILES = [false, true, true, false, true, false, true, true];
export const fige: DefinitionScene['fige'] = (p) => {
	const e = Math.min(Math.max(p.ere, 0), 7);
	return IMMOBILES[Math.floor(e)] && IMMOBILES[Math.ceil(e)];
};

export const source = /* glsl */ `
uniform float u_ere;
uniform float u_aube;
uniform float u_defilement;
uniform float u_repare;

const vec3 AMBRE = vec3(0.949, 0.698, 0.361); // #f2b25c

// Matrice de Bayer 8x8 sans tableau.
float bayer2(vec2 a) { a = floor(a); return fract(a.x / 2.0 + a.y * a.y * 0.75); }
float bayer4(vec2 a) { return bayer2(0.5 * a) * 0.25 + bayer2(a); }
float bayer8(vec2 a) { return bayer4(0.5 * a) * 0.25 + bayer2(a); }

// Bulles douces : bord clair et petit reflet, une par case.
float bulles(vec2 p, float ech, float graine, float t) {
	vec2 g = p * ech + vec2(graine * 3.7, -t * 0.014 * ech - u_defilement * 0.6 * ech);
	vec2 id = floor(g);
	vec2 v = fract(g) - 0.5 - (h22(id + graine + 3.0) - 0.5) * 0.4;
	float h = h21(id + graine);
	float R = 0.10 + 0.20 * h;
	float d = length(v);
	float dedans = 1.0 - smoothstep(R - 0.008, R, d);
	float bord = smoothstep(R * 0.5, R, d);
	float reflet = 1.0 - smoothstep(0.0, R * 0.42, length((v - vec2(-0.32, 0.38) * R) * vec2(1.0, 1.7)));
	return dedans * (0.03 + 0.12 * bord * bord + 0.20 * reflet) * step(0.62, h21(id * 2.3 + graine + 1.0));
}

// 0 · 2006–2009, le web brillant.
vec3 brillant(vec2 uv, vec2 p, float t) {
	vec3 c = mix(vec3(0.71, 0.93, 0.81), vec3(0.58, 0.86, 0.92), smoothstep(0.0, 0.5, uv.y));
	c = mix(c, vec3(0.30, 0.64, 0.90), smoothstep(0.4, 1.05, uv.y));
	vec2 q = p - vec2(-0.3, 0.02);
	c += vec3(0.12, 0.11, 0.08) * exp(-dot(q, q) * 3.0);
	// Rubans de lumière translucides.
	for (int i = 0; i < 3; i++) {
		float fi = float(i);
		float x = p.x * (0.8 + 0.3 * fi) + fi * 1.9 + u_pointeur.x * 0.01 * (fi + 1.0);
		float y0 = -0.24 + 0.2 * fi + 0.2 * sin(x * 1.25 + t * 0.06 + fi * 2.1)
			+ 0.06 * sin(x * 3.3 - t * 0.045 + fi) + u_defilement * 0.12 * (fi + 1.0);
		float sens = (i == 1) ? -1.0 : 1.0;
		float w = sens * (p.y - y0) / (0.2 + 0.06 * fi);
		float ruban = smoothstep(0.0, 0.02, w) * exp(-w * 2.4) * (0.6 + 0.4 * sin(x * 2.0 + fi * 3.0 + t * 0.05));
		float lisere = 1.0 - smoothstep(0.0, 0.012, abs(w));
		c = mix(c, vec3(1.0), sat(ruban * 0.34 + lisere * 0.16));
	}
	c += vec3(1.0) * (bulles(p + u_pointeur * 0.008, 2.1, 1.0, t) + bulles(p + u_pointeur * 0.004, 4.6, 5.0, t * 1.6) * 0.7);
	// Reflet de verre sur le haut de l'écran.
	float courbe = 0.60 + 0.10 * cos((uv.x - 0.42) * 2.4);
	c += vec3(1.0) * smoothstep(0.0, 0.003, uv.y - courbe) * (0.045 + 0.10 * (uv.y - courbe));
	return c;
}

// 1 · 2010–2013, le faux cuir : toile de lin.
vec3 lin(vec2 uv, vec2 c) {
	c.y += u_defilement * 240.0;
	float fv = bruit(vec2(c.x * 0.85, c.y * 0.035));
	float fh = bruit(vec2(c.x * 0.035 + 40.0, c.y * 0.85));
	float trame = sin(c.x * 2.094) * sin(c.y * 2.094);
	float gros = bruit(c * 0.006 + 3.0);
	vec3 col = vec3(0.780, 0.752, 0.694) * (1.0 + (fv + fh - 1.0) * 0.17 + trame * 0.035 + (gros - 0.5) * 0.06);
	float vig = smoothstep(0.3, 0.95, length((uv - 0.5) * vec2(1.15, 1.0)));
	return col * (1.0 - 0.3 * vig * vig);
}

// Ombre longue d'un disque de rayon R : négatif à l'intérieur.
float ombre(vec2 q, float R, vec2 d) {
	return length(q - d * max(dot(q, d), 0.0)) - R;
}

// 2 · 2014–2017, tout à plat.
vec3 plat(vec2 p, float asp, float px) {
	vec3 blanc = vec3(0.953, 0.941, 0.910);
	vec3 canard = vec3(0.059, 0.431, 0.478);
	vec3 corail = vec3(0.965, 0.455, 0.392);
	vec2 dO = vec2(0.7071, -0.7071);
	float k = min(1.0, asp / 1.3);
	float demi = asp * 0.5;
	float d = u_defilement;
	float aa = 1.2 * px;
	vec3 col = blanc;

	// Petit disque canard et son ombre longue.
	vec2 q1 = p - vec2(-demi + 0.21 * k, 0.24 + d * 0.16);
	col = mix(col, blanc * 0.928, 1.0 - smoothstep(-aa, aa, ombre(q1, 0.052 * k, dO)));
	col = mix(col, canard, 1.0 - smoothstep(-aa, aa, length(q1) - 0.052 * k));

	// Anneau corail, bouton fantôme sans texte.
	vec2 q4 = p - vec2(-demi + 0.47 * k, -0.33 + d * 0.26);
	col = mix(col, blanc * 0.928, 1.0 - smoothstep(-aa, aa, ombre(q4, 0.034 * k, dO)));
	col = mix(col, corail, 1.0 - smoothstep(-aa, aa, abs(length(q4) - 0.030 * k) - 0.004 * k));

	// Grand disque corail en bas à gauche.
	vec2 q2 = p - vec2(-demi + 0.02 * k, -0.52 + d * 0.3);
	col = mix(col, blanc * 0.928, 1.0 - smoothstep(-aa, aa, ombre(q2, 0.2 * k, dO)));
	col = mix(col, corail, 1.0 - smoothstep(-aa, aa, length(q2) - 0.2 * k));

	// Diagonales en haut à droite : liseré corail puis aplat canard.
	vec2 n = vec2(0.6247, 0.7809);
	float s = dot(p - vec2(demi, 0.5), n) + 0.36 * k - d * 0.07;
	col = mix(col, corail, smoothstep(-aa, aa, s + 0.085 * k));
	col = mix(col, blanc, smoothstep(-aa, aa, s + 0.050 * k));
	col = mix(col, canard, smoothstep(-aa, aa, s));

	// Quart de disque canard en bas à droite, carré blanc posé dessus, ombre longue.
	vec2 q3 = p - vec2(demi - 0.02 * k, -0.54 + d * 0.22);
	float dans = 1.0 - smoothstep(-aa, aa, length(q3) - 0.36 * k);
	vec3 c3 = canard;
	vec2 qc = q3 - vec2(-0.13, 0.17) * k;
	float cote = 0.036 * k;
	float so = dot(qc, dO);
	float oc = max(abs(dot(qc, vec2(0.7071, 0.7071))) - cote * 1.4142, -so);
	c3 = mix(c3, canard * 0.80, 1.0 - smoothstep(-aa, aa, oc));
	c3 = mix(c3, blanc, 1.0 - smoothstep(-aa, aa, max(abs(qc.x), abs(qc.y)) - cote));
	return mix(col, c3, dans);
}

// 3 · 2018–2021, le mode sombre.
vec3 sombre(vec2 p, float t) {
	vec3 col = vec3(0.086, 0.094, 0.114); // #16181d
	vec2 q = p + u_pointeur * 0.012 + vec2(0.0, u_defilement * 0.15);
	vec2 a = q - vec2(-0.45 + 0.12 * sin(t * 0.05), 0.22 + 0.08 * cos(t * 0.04));
	vec2 b = q - vec2(0.5 + 0.1 * cos(t * 0.045), -0.25 + 0.1 * sin(t * 0.035));
	col += vec3(0.022, 0.030, 0.056) * exp(-dot(a, a) * 2.2);
	col += vec3(0.040, 0.026, 0.054) * exp(-dot(b, b) * 2.8);
	col += vec3(0.012, 0.014, 0.020) * (bruit(q * 1.1 + vec2(t * 0.02, 0.0)) - 0.5) * 2.0;
	return col * (1.0 - 0.22 * smoothstep(0.4, 1.1, length(p)));
}

// 4 · 2022–2026, cette nuit : papier chaud et grille de points.
vec3 papier(vec2 uv, vec2 c) {
	c.y += floor(u_defilement * 180.0);
	float fibres = bruit(vec2(c.x * 0.35, c.y * 0.06)) - 0.5;
	float grain = h21(floor(c) + 0.5) - 0.5;
	vec3 col = vec3(0.961, 0.949, 0.922) * (1.0 + fibres * 0.018 + grain * 0.020 + (bruit(c * 0.01) - 0.5) * 0.022);
	float point = 1.0 - smoothstep(0.7, 1.5, length(mod(c, 28.0) - 14.0));
	col *= 1.0 - 0.10 * point;
	return col + vec3(0.012, 0.007, 0.0) * (uv.y - uv.x * 0.5);
}

// 5 · 2027–2033, le virage : papier électronique, trame 1 bit rafraîchie par zones.
vec3 liseuse(vec2 uv, vec2 c, float asp, float t) {
	vec3 col = vec3(0.914, 0.906, 0.882); // #e9e7e1
	vec2 gz = uv * vec2(4.0, 3.0);
	vec2 dz = fract(gz);
	float hz = h21(floor(gz) + 2.0);
	float periode = 9.0 + 9.0 * hz;
	float ph = t / periode + hz * 5.0;
	// Balayage du haut vers le bas au début de chaque période.
	float front = fract(ph) / 0.06;
	float haut = 1.0 - dz.y;
	float gen = floor(ph) - 1.0 + step(haut, front);
	float tq = (gen - hz * 5.0) * periode;
	vec2 w = vec2(uv.x * asp, uv.y + u_defilement * 0.4) * 2.0;
	float champ = bruit(w + tq * 0.006) * 0.62 + bruit(w * 2.3 + 5.0 - tq * 0.004) * 0.38;
	float dens = smoothstep(0.40, 0.86, champ) * 0.5;
	float pt = step(bayer8(c / 2.0) + 0.004, dens);
	col = mix(col, vec3(0.775, 0.765, 0.740), pt);
	float ligne = (1.0 - smoothstep(0.0, 0.010, abs(haut - front))) * step(front, 1.0);
	return col * (1.0 - 0.05 * ligne);
}

// 6 · 2034–2041, la sobriété : charbon chaud, une seule lueur ambre, basse.
vec3 sobre(vec2 p, float asp) {
	vec3 col = vec3(0.106, 0.090, 0.078); // #1b1714
	vec2 q = (p - vec2(-0.12 * asp, -0.60 + u_defilement * 0.05)) * vec2(0.8, 1.7);
	float g = dot(q, q);
	col += AMBRE * exp(-g * 3.2) * 0.17 + vec3(0.022, 0.012, 0.005) * exp(-g * 0.8);
	return col;
}

// 7 · 2042–2046, l'aube : une ligne d'horizon qui monte et devient lueur.
vec3 aube(vec2 uv, float px) {
	float e = sat(u_aube);
	e = e * e * (3.0 - 2.0 * e);
	vec3 col = vec3(0.027, 0.031, 0.051); // #07080d
	float dy = uv.y - mix(0.13, 0.32, e);
	float x = (uv.x - 0.5) / mix(0.30, 0.95, e);
	float bords = exp(-x * x * 1.6);
	float hautCiel = step(0.0, dy);
	float h = max(dy, 0.0);
	float hl = mix(0.010, 0.17, e);
	vec3 ciel = mix(AMBRE, vec3(0.906, 0.2, 0.2), smoothstep(0.0, hl * 1.3, h));
	ciel = mix(ciel, vec3(0.486, 0.275, 0.459), smoothstep(hl * 0.9, hl * 3.2, h));
	col += ciel * exp(-h / hl) * hautCiel * bords * mix(0.10, 0.55, e);
	col += AMBRE * exp(-h / (hl * 0.3)) * hautCiel * bords * 0.38 * e;
	col += vec3(0.040, 0.060, 0.150) * e * exp(-h / 0.55) * hautCiel;
	// Sous l'horizon : le sol reste sombre, à peine un reflet.
	col += AMBRE * exp(-max(-dy, 0.0) / mix(0.004, 0.045, e)) * (1.0 - hautCiel) * bords * mix(0.06, 0.17, e);
	float ep = px * mix(0.5, 1.0, e);
	float ligne = 1.0 - smoothstep(ep, ep + 1.2 * px, abs(dy));
	// Avant l'aube, la ligne reste un fil discret : elle passe derrière du texte et ne doit pas le barrer.
	col += mix(AMBRE, vec3(1.0, 0.93, 0.80), 0.6 * e) * ligne * bords * mix(0.3, 1.0, e);
	return col;
}

vec3 style(float i, vec2 uv, vec2 p, vec2 c, float asp, float px, float t) {
	if (i < 0.5) return brillant(uv, p, t);
	if (i < 1.5) return lin(uv, c);
	if (i < 2.5) return plat(p, asp, px);
	if (i < 3.5) return sombre(p, t);
	if (i < 4.5) return papier(uv, c);
	if (i < 5.5) return liseuse(uv, c, asp, t);
	if (i < 6.5) return sobre(p, asp);
	return aube(uv, px);
}

void main() {
	vec2 res = u_resolution;
	vec2 uv = gl_FragCoord.xy / res;
	float asp = res.x / res.y;
	vec2 p = vec2((uv.x - 0.5) * asp, uv.y - 0.5);
	float px = u_px / res.y;
	// Pixels CSS, origine en haut à gauche : les trames ne glissent pas au redimensionnement.
	vec2 c = vec2(gl_FragCoord.x, res.y - gl_FragCoord.y) / u_px;
	float t = u_temps;

	float e = clamp(u_ere, 0.0, 7.0);
	float i0 = floor(e);
	float f = e - i0;
	vec3 col = style(i0, uv, p, c, asp, px, t);
	if (f > 0.002) col = mix(col, style(i0 + 1.0, uv, p, c, asp, px, t), smoothstep(0.0, 1.0, f));

	// Souvenir réparé : une onde de lumière chaude traverse l'écran en diagonale.
	float rp = sat(u_repare);
	if (rp > 0.001 && rp < 0.999) {
		float pos = uv.x * 0.82 + (1.0 - uv.y) * 0.18;
		float dd = pos - mix(-0.25, 1.25, rp);
		float onde = exp(-dd * dd / 0.012) * 0.75 + exp(-dd * dd / 0.0002) * step(dd, 0.0) * 0.6
			+ (1.0 - smoothstep(0.0, 0.004, abs(dd))) * 0.5;
		onde *= smoothstep(0.0, 0.12, rp) * (1.0 - smoothstep(0.88, 1.0, rp));
		float clair = dot(col, vec3(0.3, 0.55, 0.15));
		col = mix(col, mix(vec3(1.0, 0.80, 0.52), vec3(1.0, 0.93, 0.78), clair), onde * mix(0.30, 0.55, clair));
	}

	gl_FragColor = vec4(finir(col, 0.010, 0.0), 1.0);
}
`;
