// Typographie française : espaces insécables avant : ; ? ! » et après «, pour qu'un signe
// ne se retrouve jamais seul en début de ligne. Appliqué une fois sur le texte déjà rendu.
const SAUTE = new Set(['SCRIPT', 'STYLE', 'PRE', 'CODE', 'TEXTAREA', 'INPUT']);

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
		const apres = avant
			.replace(/ ([:;?!»])/g, ' $1')
			.replace(/« /g, '« ')
			.replace(/(\d) (\d{3})(?!\d)/g, '$1 $2')
			.replace(/(\d) (%|°C|ans|km|TWh|Ko|ms|Mo|kilo-octets|watts)/g, '$1 $2');
		if (apres !== avant) n.data = apres;
	}
}
