import type { RequestHandler } from './$types';

// Le reste du site est rendu d'avance ; ce point d'entrée répond à la demande.
export const prerender = false;

/**
 * Moteur distant de Frugal. Provisoire : rien n'est branché, la réponse est toujours 204 (vide, sans erreur dans la console).
 * Le navigateur retombe alors en silence sur ses archives locales (src/lib/frugal/moteur.ts, parReseau).
 *
 * Contrat attendu par le navigateur :
 *   requête   POST, JSON : { question: string, contexte: { ere?: string, oeuvre?: string, horsLigne: boolean, repares: number } }
 *             question : 400 caractères au plus. ere : 'e2006' à 'e2042'. repares : 0 à 8.
 *   réponse   200, JSON : { texte: string, sources?: { titre, editeur, url }[], oeuvres?: string[],
 *                           expression?: ExpressionFrugal, confiance?: number }
 *             texte est obligatoire et non vide. oeuvres : ids de fiches, affichés en liens vers #id.
 *             Les sources sans url en http(s) sont ignorées. confiance : 0 à 1, 0,8 par défaut.
 *   refus     tout autre statut, un JSON sans texte, ou plus de 2,5 s d'attente : les archives répondent.
 *             Après 204, 501, 404 ou 405 le navigateur ne redemande pas avant cinq minutes ; sinon, trente secondes.
 *
 * Pour brancher le moteur de l'équipe : remplacer le corps de POST par l'appel au modèle.
 * La clé d'API se lit ici, côté serveur, dans les variables d'environnement
 * (import { env } from '$env/dynamic/private'), jamais dans le code envoyé au navigateur.
 * Garder les réponses courtes et dans la voix de Frugal : elle tutoie et cite ses sources.
 */
export const POST: RequestHandler = () => new Response(null, { status: 204 });
