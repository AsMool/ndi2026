import type { RequestHandler } from './$types';
import { json } from '@sveltejs/kit';
import { demanderObscure, moteurBranche, tropDeQuestions } from '../../../lib/server/moteur';

export const prerender = false;

/**
 * Voix de l'IA obscure (même moteur que Frugal, voir src/lib/server/moteur.ts).
 * Aucun composant ne l'appelle pour l'instant : l'ouverture et la fin gardent leurs répliques
 * écrites d'avance, et le site reste complet si cette adresse ne répond pas.
 *
 *   requête   POST, JSON : { question: string, contexte: { saisie?: string, repares: number } }
 *   réponse   200, JSON : { texte: string }
 *   refus     204 sans clé ou en cas d'erreur, 429 si trop de questions.
 */
export const POST: RequestHandler = async ({ request, getClientAddress }) => {
	if (!moteurBranche()) return new Response(null, { status: 204 });
	let adresse = 'inconnue';
	try {
		adresse = getClientAddress();
	} catch {
		/* adaptateur sans adresse */
	}
	if (tropDeQuestions(adresse)) return new Response(null, { status: 429 });

	let corps: { question?: unknown; contexte?: Record<string, unknown> } | null = null;
	try {
		corps = await request.json();
	} catch {
		return new Response(null, { status: 400 });
	}
	const question = typeof corps?.question === 'string' ? corps.question : '';
	if (!question.trim()) return new Response(null, { status: 400 });
	const saisie = typeof corps?.contexte?.saisie === 'string' ? corps.contexte.saisie : undefined;

	const texte = await demanderObscure(question, saisie);
	if (!texte) return new Response(null, { status: 204 });
	return json({ texte }, { headers: { 'cache-control': 'no-store' } });
};
