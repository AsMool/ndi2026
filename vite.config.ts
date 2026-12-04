import adapterAuto from '@sveltejs/adapter-auto';
import adapterStatic from '@sveltejs/adapter-static';
import { sveltekit } from '@sveltejs/kit/vite';
import { defineConfig } from 'vite';

// Évite de dépendre des types de Node pour deux variables d'environnement.
declare const process: { env: Record<string, string | undefined> };

// ADAPTER=static produit un site 100 % statique dans build/ (hébergement de fichiers simple).
// Sans variable, adapter-auto détecte Vercel ou Cloudflare et garde les routes /api.
const statique = process.env.ADAPTER === 'static';

export default defineConfig({
	cacheDir: process.env.VITE_CACHE_DIR ?? 'node_modules/.vite',
	plugins: [
		sveltekit({
			compilerOptions: {
				runes: ({ filename }) =>
					filename.split(/[/\\]/).includes('node_modules') ? undefined : true
			},
			adapter: statique ? adapterStatic({ fallback: '404.html', strict: false }) : adapterAuto()
		})
	]
});
