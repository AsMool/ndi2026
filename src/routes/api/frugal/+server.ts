import type { RequestHandler } from './$types';
import { json } from '@sveltejs/kit';
import { demanderFrugal, moteurBranche, tropDeQuestions } from '../../../lib/server/moteur';

// Le reste du site est rendu d'avance ; ce point d'entrée répond à la demande.
export const prerender = false;

/**
 * Moteur distant de Frugal (le modèle et la clé sont lus côté serveur, voir src/lib/server/moteur.ts).
 *
 * Contrat avec le navigateur (src/lib/frugal/moteur.ts, parReseau) :
 *   requête   POST, JSON : { question: string, contexte: { ere?: string, oeuvre?: string, horsLigne: boolean, repares: number } }
 *   réponse   200, JSON : { texte, sources, oeuvres, expression, confiance }
 *   refus     204 sans clé, en cas d'erreur, de refus ou de lenteur ; 429 si trop de questions.
 *             Le navigateur retombe alors en silence sur ses archives locales.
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

	const c = corps?.contexte ?? {};
	const r = await demanderFrugal(question, {
		ere: typeof c.ere === 'string' ? c.ere : undefined,
		oeuvre: typeof c.oeuvre === 'string' ? c.oeuvre : undefined,
		repares: typeof c.repares === 'number' ? c.repares : undefined
	});
	if (!r) return new Response(null, { status: 204 });

	return json(
		{ ...r, expression: 'parle', confiance: r.oeuvres.length ? 0.9 : 0.7 },
		{ headers: { 'cache-control': 'no-store' } }
	);
};
