import type { RequestHandler } from './$types';

export const prerender = false;

/**
 * Voix de l'IA obscure. Provisoire : rien n'est branché, la réponse est toujours 204 (vide, sans erreur dans la console).
 * Aucun composant n'appelle encore cette adresse : dans l'ouverture et à la fin, l'IA obscure
 * dit des répliques écrites d'avance, et le site doit rester complet si cette adresse ne répond pas.
 *
 * Contrat proposé, calqué sur celui de /api/frugal pour que le navigateur traite les deux pareil :
 *   requête   POST, JSON : { question: string, contexte: { saisie?: string, repares: number } }
 *             saisie : ce que le visiteur a tapé dans le terminal de l'ouverture.
 *   réponse   200, JSON : { texte: string }
 *   refus     tout autre statut : la réplique écrite d'avance est gardée, sans message d'erreur.
 *
 * Pour brancher le moteur de l'équipe : remplacer le corps de POST. La clé d'API se lit ici,
 * côté serveur, dans les variables d'environnement (import { env } from '$env/dynamic/private'),
 * jamais dans le navigateur. La voix à tenir : elle tutoie, parle peu, dit « C'est noté. ».
 */
export const POST: RequestHandler = () =>
	new Response(null, { status: 204 });
