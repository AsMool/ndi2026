import { defineEnvVars } from '@sveltejs/kit/env';

// Variables d'environnement du serveur. Aucune n'est publique : elles ne partent jamais au navigateur.
// Toutes sont facultatives : sans elles, Frugal répond avec ses archives locales.
const facultative = (v: string | undefined) => v?.trim() || undefined;

export const variables = defineEnvVars({
	ANTHROPIC_API_KEY: {
		schema: facultative,
		description: 'Clé du fournisseur du modèle de Frugal (côté serveur seulement).'
	},
	FRUGAL_MODELE: {
		schema: facultative,
		description: 'Identifiant du modèle de Frugal, si on veut changer celui par défaut.'
	}
});
