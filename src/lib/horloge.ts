/**
 * Une seule boucle d'animation pour tout le site. Elle s'arrête quand plus personne
 * n'écoute ou quand l'onglet est caché : rien ne tourne pour rien.
 */
type Abonne = (dt: number, t: number) => void;

const abonnes = new Set<Abonne>();
let rafId = 0;
let dernier = 0;

function image(maintenant: number) {
	const dt = Math.min(0.05, (maintenant - dernier) / 1000 || 0.016);
	dernier = maintenant;
	const t = maintenant / 1000;
	for (const f of abonnes) f(dt, t);
	rafId = abonnes.size ? requestAnimationFrame(image) : 0;
}

function lancer() {
	if (rafId || !abonnes.size || typeof requestAnimationFrame === 'undefined') return;
	if (typeof document !== 'undefined' && document.hidden) return;
	dernier = performance.now();
	rafId = requestAnimationFrame(image);
}

if (typeof document !== 'undefined') {
	document.addEventListener('visibilitychange', () => {
		if (document.hidden) {
			if (rafId) cancelAnimationFrame(rafId);
			rafId = 0;
		} else lancer();
	});
}

export function abonner(f: Abonne): () => void {
	abonnes.add(f);
	lancer();
	return () => {
		abonnes.delete(f);
	};
}

export const attendre = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));
