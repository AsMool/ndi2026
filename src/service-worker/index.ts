// Hors ligne : après la première visite, le musée entier tient dans le cache du navigateur.
// Frugal répond alors sans réseau, ce qui est tout son propos.
import { version } from '$app/env';
import { assets, immutable, prerendered } from '$app/manifest';
import { self } from '$app/service-worker';

const CACHE = `memoire-vive-${version}`;

// Les polices existent en dizaines de sous-ensembles : on ne garde d'avance que le latin de base.
const utile = (chemin: string) => !/\.(woff2?|ttf)$/.test(chemin) || /-latin-(?!ext)[^/]*\.woff2$/.test(chemin);

// Les chemins du manifeste sont relatifs à la racine du site ('' pour l'accueil) : on les rend absolus,
// sinon l'accueil ne serait pas gardé et le musée ne s'ouvrirait pas hors ligne dès la première visite.
const absolu = (chemin: string) => new URL(chemin || './', self.location.href).pathname;

const FIXES = [...immutable, ...assets, ...prerendered].map((f) => absolu(f.path as string)).filter(utile);
const CONNUS = new Set(FIXES);

self.addEventListener('install', (e) => {
	e.waitUntil(
		caches
			.open(CACHE)
			.then((cache) => cache.addAll(FIXES))
			.then(() => self.skipWaiting())
	);
});

self.addEventListener('activate', (e) => {
	e.waitUntil(
		caches
			.keys()
			.then((cles) => Promise.all(cles.filter((c) => c !== CACHE).map((c) => caches.delete(c))))
			.then(() => self.clients.claim())
	);
});

async function repondre(requete: Request, url: URL): Promise<Response> {
	const cache = await caches.open(CACHE);

	// Fichiers versionnés : le cache d'abord, ils ne changent jamais.
	if (CONNUS.has(url.pathname) && url.pathname.includes('/immutable/')) {
		const garde = await cache.match(url.pathname);
		if (garde) return garde;
	}

	// Le reste : le réseau d'abord, pour voir la dernière version ; le cache si le réseau manque.
	try {
		const reponse = await fetch(requete);
		if (reponse.ok && reponse.type === 'basic') cache.put(requete, reponse.clone());
		return reponse;
	} catch {
		const garde =
			(await cache.match(requete, { ignoreSearch: true })) ??
			(await cache.match(url.pathname)) ??
			(requete.mode === 'navigate' ? await cache.match('/') : undefined);
		return garde ?? new Response('Hors ligne', { status: 503, statusText: 'Hors ligne' });
	}
}

self.addEventListener('fetch', (e) => {
	const requete = e.request;
	if (requete.method !== 'GET') return;
	const url = new URL(requete.url);
	// Les points d'entrée d'API ne sont jamais mis en cache : Frugal a ses archives pour ça.
	if (url.origin !== self.location.origin || url.pathname.startsWith('/api/')) return;
	e.respondWith(repondre(requete, url));
});
