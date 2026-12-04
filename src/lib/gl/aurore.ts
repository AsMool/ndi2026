// Scène d'ouverture : nuit polaire en Antarctique, vue par la fenêtre de la base.
import type { DefinitionScene } from './scene';

export const defauts = {
	/** Force de l'aurore, 0 à 1. */
	intensite: 0.7,
	/** Vent : dérive de la neige et de la brume, 0 à 1. */
	vent: 0.3,
	/** 0 : ciel calme. 1 : tout le ciel est aspiré vers le centre, prêt pour le tunnel. */
	aspiration: 0
};

export const phases: DefinitionScene['phases'] = {
	// Distance parcourue par la neige : rafales lentes autour de la vitesse du vent.
	derive: {
		depart: 3,
		vitesse: (p, t) =>
			(0.03 + 0.42 * p.vent) * (1 + 0.3 * Math.sin(t * 0.31) + 0.2 * Math.sin(t * 0.83 + 1))
	},
	// Écoulement des traînées vers le centre pendant l'aspiration.
	flux: { depart: 0, vitesse: (p) => 0.05 + 0.9 * p.aspiration * p.aspiration }
};

export const tempsFige = 37;

export const source = /* glsl */ `
uniform float u_intensite;
uniform float u_vent;
uniform float u_aspiration;
uniform float u_derive;
uniform float u_flux;

const vec3 NUIT = vec3(0.043, 0.063, 0.125);   // #0b1020
const vec3 NUIT2 = vec3(0.071, 0.102, 0.188);  // #121a30
const vec3 BLEU = vec3(0.200, 0.322, 0.627);   // #3352a0
const vec3 VIOLET = vec3(0.486, 0.275, 0.459); // #7c4675
const vec3 GIVRE = vec3(0.30, 0.74, 0.74);     // bleu-vert froid

// Une étoile par case, très peu de brillantes.
vec3 etoiles(vec2 q, float densite, float graine, float rayon, float t) {
	vec2 g = q * densite;
	vec2 id = floor(g);
	vec2 f = fract(g) - 0.5;
	vec2 o = (h22(id + graine) - 0.5) * 0.7;
	float h = h21(id * 1.31 + graine + 5.0);
	float eclat = h * h * h;
	eclat *= eclat * h * h;
	float d = length(f - o) / densite;
	float scint = 0.9 + 0.1 * sin(t * (0.8 + 2.5 * h) + h * 40.0);
	float coeur = 1.0 - smoothstep(rayon * 0.3, rayon, d);
	float halo = eclat * exp(-d / (rayon * 2.0)) * 0.4;
	vec3 teinte = mix(vec3(0.70, 0.81, 1.0), vec3(1.0, 0.91, 0.80), h21(id + graine * 3.0 + 9.0));
	return teinte * (coeur + halo) * eclat * scint;
}

// Draperies : trois rideaux faits de rayons verticaux, bord bas vif et irrégulier, traîne violette.
vec3 draperies(vec2 s, float t) {
	vec3 somme = vec3(0.0);
	for (int i = 0; i < 3; i++) {
		float fi = float(i);
		// léger éventail vers le zénith
		float x = s.x / (1.0 + 0.3 * s.y) * (1.0 + 0.4 * fi) + fi * 5.3;
		float pli = x + 0.26 * sin(x * 2.1 + t * 0.09 + fi * 1.7)
			+ 0.6 * (bruit(vec2(x * 0.7 + fi * 9.0, t * 0.035)) - 0.5);
		float rayons = bruit(vec2(pli * 21.0, t * 0.12 + fi * 2.0));
		float fins = bruit(vec2(pli * 80.0 + 4.0, t * 0.2));
		float ray = rayons * 0.72 + fins * 0.28;
		// chaque rayon a son pied et sa hauteur
		float base = 0.17 + 0.10 * fi
			+ 0.22 * (bruit(vec2(pli * 0.85, t * 0.03 + fi * 4.0)) - 0.5)
			+ 0.035 * sin(pli * 3.0 - t * 0.06) - 0.05 * ray;
		float h = (s.y - base) / ((0.40 - 0.07 * fi) * (0.4 + 1.2 * rayons));
		float hp = max(h, 0.0);
		// la lueur déborde un peu sous le pied : seul le cœur des rayons a un bord net
		float profil = exp(-3.3 * hp) * exp(-7.0 * max(-h, 0.0));
		float coeur = smoothstep(0.0, 0.045, h) * exp(-12.0 * hp);
		float voile = bruit(vec2(pli * 2.4 - t * 0.04, fi * 3.0));
		float lum = (0.03 + 2.6 * ray * ray * ray) * (0.10 + 1.3 * voile * voile);
		vec3 c = mix(GIVRE, BLEU * 1.3, smoothstep(0.03, 0.36, h));
		c = mix(c, VIOLET * 1.2, smoothstep(0.28, 1.0, h));
		somme += (c * profil + mix(GIVRE, vec3(0.8, 1.0, 0.98), 0.35) * coeur * 0.9) * lum * (1.0 - 0.22 * fi);
	}
	return somme;
}

// Un plan de neige : flocons étirés dans le sens du vent.
float neige(vec2 p, float prof, float px) {
	float dens = mix(20.0, 5.5, prof);
	float vit = mix(0.3, 1.0, prof);
	vec2 g = p * dens + vec2(u_derive, u_temps * 0.045) * vit * dens;
	g.x += 0.35 * sin(g.y * 0.6 + u_temps * 0.4 + prof * 5.0);
	vec2 id = floor(g);
	vec2 f = fract(g) - 0.5;
	float h = h21(id + prof * 17.0);
	vec2 o = (h22(id + 3.0 + prof * 7.0) - 0.5) * 0.5;
	vec2 dir = normalize(vec2(0.03 + 0.42 * u_vent, 0.045));
	vec2 v = f - o;
	float le = dot(v, dir);
	float tr = dot(v, vec2(-dir.y, dir.x));
	le /= 1.0 + 2.2 * u_vent;
	float d = length(vec2(le, tr)) / dens;
	float taille = px * mix(0.9, 3.4, prof) * (0.6 + 0.8 * h);
	float flou = mix(0.45, 0.0, prof);
	float flocon = 1.0 - smoothstep(taille * flou, taille, d);
	return flocon * step(0.5, h) * mix(0.55, 0.2, prof);
}

void main() {
	vec2 res = u_resolution;
	float ech = min(res.y, res.x * 1.3);
	vec2 p = (gl_FragCoord.xy - 0.5 * res) / ech;
	float px = u_px / ech;
	float demiH = 0.5 * res.y / ech;
	float t = u_temps;
	float a = sat(u_aspiration);
	float a2 = a * a;
	vec2 par = u_pointeur;

	// Horizon au quart bas ; il s'enfonce quand le voyage commence.
	float hor0 = -0.48 * demiH;
	float hor = hor0 - smoothstep(0.0, 1.0, a) * 0.78 * demiH;

	// Ciel déformé : étirement radial et torsion autour du centre.
	float r = length(p) + 1e-5;
	vec2 q = p + par * 0.006;
	float rayon = 1.15 * px;
	float ang = 0.0;
	if (a > 0.001) {
		float R = 1.3;
		float rq = R * pow(r / R, 1.0 - 0.93 * a);
		ang = a2 * 2.6 * exp(-r * 2.2) + a * 0.35;
		q = rot(ang) * (p / r) * rq;
		rayon *= min(rq / r, 4.0);
	}
	vec2 s = vec2(q.x, q.y - hor0);

	// Fond du ciel.
	float y = p.y - hor;
	vec3 col = mix(NUIT2, NUIT, smoothstep(0.0, 0.75, y));
	col += vec3(0.022, 0.046, 0.085) * exp(-max(y, 0.0) * 7.0) * (1.0 - a);
	col = mix(col, mix(NUIT * 0.45, NUIT2, smoothstep(0.0, 0.9, r)), a2);

	float sol = 0.0;
	float loin = hor;
	float xl = p.x + par.x * 0.003;
	float xp = p.x + par.x * 0.010;
	// Banquise lointaine : icebergs tabulaires, sommets plats et bords raides.
	float n1 = bruit(vec2(xl * 2.6 + 4.0, 1.0)) * 3.0;
	float plateau = floor(n1) + smoothstep(0.44, 0.56, fract(n1));
	loin = hor + 0.012 * plateau + 0.004 * bruit(vec2(xl * 14.0, 5.0)) - 0.006;
	// Premier plan : crêtes de pression.
	float cr = bruit(vec2(xp * 1.3 + 20.0, 3.0));
	float pres = hor - 0.05 + 0.055 * cr * cr + 0.010 * abs(bruit(vec2(xp * 8.0, 9.0)) - 0.5)
		+ 0.004 * bruit(vec2(xp * 31.0, 2.0));
	sol = 1.0 - smoothstep(-px, px, p.y - max(loin, pres));

	vec3 lueurAurore = vec3(0.0);
	if (sol < 0.999) {
		// Étoiles nettes, deux densités.
		vec3 et = etoiles(q + 3.0, 24.0, 1.0, rayon, t) * 2.0
			+ etoiles(q + 11.0, 55.0, 7.0, rayon * 0.75, t) * 1.0;
		et *= mix(smoothstep(0.0, 0.28, s.y), 1.0, a);
		et *= mix(1.0, smoothstep(0.04, 0.4, r), a2);

		// Aurore.
		vec3 au = draperies(s, t) * u_intensite * (1.0 + 1.2 * a);
		float nappe = bruit(s * vec2(1.1, 2.0) + vec2(t * 0.015, 0.0));
		au += mix(BLEU, VIOLET, nappe) * 0.06 * u_intensite * nappe * smoothstep(0.0, 0.3, s.y) * exp(-s.y * 1.6);
		au = 1.0 - exp(-au * 1.5);
		lueurAurore = au;
		col += au;
		col += et * (1.0 - sat(dot(au, vec3(0.7))));

		// Traînées radiales : le ciel file vers le centre.
		if (a > 0.001) {
			float th = atan(p.y, p.x) / TAU + ang / TAU * 0.6;
			float lr = log(r);
			float tr = bruitP(vec2(th * 140.0, lr * 1.4 + u_flux * 1.6), 140.0);
			tr = tr * tr * tr;
			tr *= tr;
			float tr2 = bruitP(vec2(th * 46.0 + 7.0, lr * 0.8 + u_flux * 0.9), 46.0);
			col += mix(BLEU, vec3(0.72, 0.82, 1.0), tr) * (tr * 1.1 + tr2 * tr2 * tr2 * 0.14)
				* a2 * smoothstep(0.03, 0.4, r);
		}
	}

	// Sol : deux plans en silhouette, un liseré de lumière sur les arêtes.
	float mLoin = 1.0 - smoothstep(-px, px, p.y - loin);
	float mPres = 1.0 - smoothstep(-px, px, p.y - pres);
	vec3 cLoin = vec3(0.050, 0.076, 0.142) + vec3(0.02, 0.05, 0.07) * u_intensite * exp(-max(loin - p.y, 0.0) * 60.0);
	col = mix(col, cLoin, mLoin);
	// Chasse-neige : brume basse qui file au ras de la glace.
	float bas = p.y - hor;
	float brume = bruit(vec2(p.x * 2.2 + u_derive * 0.8, bas * 16.0 + 3.0)) * 0.6
		+ bruit(vec2(p.x * 5.5 + u_derive * 1.3, bas * 34.0)) * 0.4;
	col += vec3(0.07, 0.11, 0.19) * brume * brume * exp(-abs(bas + 0.01) * 22.0) * (0.35 + 0.9 * u_vent) * (1.0 - a2);
	float dp = max(pres - p.y, 0.0);
	float strie = bruit(vec2(xp * 5.0 + 7.0, (p.y - hor) * 70.0));
	vec3 cPres = mix(vec3(0.030, 0.045, 0.088), vec3(0.016, 0.022, 0.046), smoothstep(0.0, 0.3, dp));
	cPres += vec3(0.020, 0.085, 0.100) * u_intensite * (0.2 + strie * strie * 1.6) * exp(-dp * 6.0) * (1.0 - a);
	cPres += vec3(0.05, 0.09, 0.13) * exp(-dp / (1.5 * px)) * 0.5;
	col = mix(col, cPres, mPres);

	// Neige en trois plans de profondeur.
	float fl = neige(p + par * 0.004, 0.0, px) + neige(p + par * 0.010, 0.5, px) + neige(p + par * 0.022, 1.0, px);
	col += vec3(0.80, 0.87, 1.0) * fl * (1.0 - a2) * (0.75 + 0.25 * sat(lueurAurore.g * 3.0));

	// L'œil sombre au centre de l'aspiration, puis la teinte du tunnel.
	col *= mix(1.0, 0.12 + 0.88 * smoothstep(0.0, 0.42, r), a2);
	float lum = dot(col, vec3(0.3, 0.5, 0.2));
	col = mix(col, BLEU * lum * 2.6, a2 * 0.45);

	// Vignette douce et grain.
	col *= 1.0 - 0.32 * smoothstep(0.35, 1.05, length(p * vec2(0.8, 1.0)));
	gl_FragColor = vec4(finir(col, 0.028, 1.0), 1.0);
}
`;
