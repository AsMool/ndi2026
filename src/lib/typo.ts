// Typographie française : espaces insécables avant : ; ? ! » et après «, pour qu'un signe
// ne se retrouve jamais seul en début de ligne. Appliqué une fois sur le texte déjà rendu.
const SAUTE = new Set(['SCRIPT', 'STYLE', 'PRE', 'CODE', 'TEXTAREA', 'INPUT']);

/** La même passe sur une chaîne : pour les textes posés après coup (bulles, réponses de Frugal). */
export function soignerTexte(t: string): string {
	return t
		.replace(/ ([:;?!»])/g, '\u00a0$1')
		.replace(/« /g, '«\u00a0')
		.replace(/(\d) (\d{3})(?!\d)/g, '$1\u202f$2')
		.replace(/(\d) (%|°C|ans|km|TWh|Ko|ms|Mo|kilo-octets|watts)/g, '$1\u00a0$2');
}

export function soigner(racine: Node = document.body) {
	const marcheur = document.createTreeWalker(racine, NodeFilter.SHOW_TEXT);
	const noeuds: Text[] = [];
	for (let n = marcheur.nextNode(); n; n = marcheur.nextNode()) {
		const parent = (n as Text).parentElement;
		if (!parent || SAUTE.has(parent.tagName) || parent.closest('pre, code, [data-brut]')) continue;
		noeuds.push(n as Text);
	}
	for (const n of noeuds) {
		const avant = n.data;
		const apres = soignerTexte(avant);
		if (apres !== avant) n.data = apres;
	}
}
