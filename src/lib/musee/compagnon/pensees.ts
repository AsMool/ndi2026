import type { EreId } from '../../types';

/**
 * Ce que Pingu pense tout haut pendant la visite. Il écrit comme il parle : court, à la première personne.
 * `{saisie}` est remplacé par ce que le visiteur a tapé dans le terminal.
 */
export const PENSEES_SALLE: Record<EreId, string[]> = {
	e2006: [
		'Tout brille. Je me vois dans le bouton.',
		'En 2006, un téléphone avait des touches. J’aimais bien les touches.',
		'Qui a mis du reflet sur ce titre ? Ça glisse.',
		'Des coins ronds partout. Pratique pour s’asseoir.',
		'On disait « web 2.0 ». Personne n’a retrouvé le 1.5.',
		'Les polices ? On prenait celles de l’ordinateur, et merci.'
	],
	e2010: [
		'Du faux cuir sur un écran. Aucune vache n’a été dérangée.',
		'J’ai voulu tourner la page. C’est un dessin de page.',
		'Belles coutures. Elles ne tiennent rien, mais elles le font bien.',
		'On rangeait des livres sur des étagères en bois qui n’existaient pas.',
		'Ça sent le neuf. Enfin, ça imite bien l’odeur.'
	],
	e2014: [
		'Tout est plat. Même moi, de profil.',
		'Cette ombre fait trois fois ma taille. Flatteur.',
		'Ils ont enlevé les reflets. Je ne peux plus me recoiffer.',
		'Un bouton fantôme. J’ai vérifié, il ne hante rien.',
		'Des lettres si fines que je marche doucement, au cas où.'
	],
	e2018: [
		'Le mode sombre. Chez moi, on appelle ça l’hiver.',
		'Quelqu’un a éteint la page. Je trouve ça reposant.',
		'En 2020, tout le monde est resté chez soi. Moi aussi, mais j’ai l’habitude.',
		'Dans le noir, on ne voit que mon ventre.',
		'Vous m’entendez ? Je crois que mon micro est coupé.'
	],
	e2022: [
		'Des cases bien rangées. Je tiens dans une, je déborde de l’autre.',
		'Un champ de saisie. La dernière fois que j’ai tapé dedans, j’ai fini en 2046.',
		'J’ai tapé « {saisie} ». Je ne regrette rien.',
		'C’est cette nuit. Ne regardez pas l’heure.',
		'Tout le monde parle à des machines. La mienne tient dans ma balise.'
	],
	e2027: [
		'Je me souviens de ces écrans. Ils ne bougeaient que pour dire quelque chose.',
		'De l’encre et du blanc. On s’y fait vite, vous verrez.',
		'J’y étais. Enfin, j’y serai. C’est compliqué, les temps.',
		'Ici, rien ne brille. On lisait mieux.',
		'Il y a eu des années dures. On s’est serré les coudes. Moi, les ailes.'
	],
	e2034: [
		'Une seule couleur. On avait gardé la bonne, je crois.',
		'Qu’est-ce que je voulais vous montrer, déjà ?',
		'On réparait tout. Les grille-pain fêtaient leurs trente ans.',
		'Je connaissais le nom de cette salle. Je l’ai sur le bout du bec.',
		'Peu de mots. Ça tombe bien, il m’en reste peu.'
	],
	e2042: [
		'C’était quelle année, déjà ?',
		'Il y avait une lumière, par là. Ou par là.',
		'Je ne sais plus pourquoi je suis venu. Mais c’était important.',
		'Quelqu’un m’a dit « Montre-leur ». Qui, déjà ?',
		'Beaucoup de place, ici. C’est reposant, la place.'
	]
};

export const PENSEES = {
	general: [
		'Ce titre fait un bon perchoir.',
		'Vous lisez vite. Moi, je regarde les images.',
		'Appuyez sur J. Je sais faire des sauts.',
		'Frugal dit que je marche sur les fiches. C’est vrai.',
		'Pas de poisson ici. J’ai vérifié deux fois.',
		'« C’est noté. » Non, ça, c’est sa phrase à elle.',
		'J’ai tout construit cette nuit. Ne regardez pas les finitions.'
	],
	abimee: [
		'Ça picote sous mes pattes.',
		'Cette fiche, je ne l’ai pas écrite comme ça.',
		'Quelque chose cloche, ici. Sortez la loupe.'
	],
	loupe: [
		'Une loupe ! Cherchez bien, moi je ne vois plus très net.',
		'Regardez les dates. Je me trompe souvent dans les dates.',
		'Si un détail vous gratte, cliquez dessus.'
	],
	repare: ['Ça me revient !', 'Voilà. C’était ça. Merci.', 'Un souvenir de sauvé. Je le range tout de suite.'],
	reveil: ['Je ne dormais pas.', 'Hein ? Quoi ? On est en quelle année ?', 'Je réfléchissais, les yeux fermés.'],
	ennui: ['Vous êtes toujours là ?', 'Je compte les pixels. J’en suis à quarante.'],
	vertige: ['Doucement ! Quarante ans, ça se traverse à pied.', 'Vous avez sauté des années, là.'],
	revele: ['C’était elle. Depuis le début.', 'Vingt ans. Elle a bien poussé.', 'Je n’ai rien oublié d’important, finalement.'],
	jeu: ['À vous de jouer. Je me laisse faire.', 'Les titres tiennent bien. Les boutons rebondissent.']
} as const;

export type SujetPensee = keyof typeof PENSEES;

const dernieres: string[] = [];

/** Tire une pensée sans répéter les dernières. Renvoie null s'il n'y a rien de neuf à dire. */
export function tirer(liste: readonly string[], saisie = ''): string | null {
	const propre = saisie.trim().replace(/\s+/g, ' ');
	const possibles = liste.filter(
		(p) => !dernieres.includes(p) && (!p.includes('{saisie}') || (propre.length > 0 && propre.length <= 28))
	);
	if (!possibles.length) return null;
	const choix = possibles[Math.floor(Math.random() * possibles.length)];
	dernieres.push(choix);
	if (dernieres.length > 12) dernieres.shift();
	return choix.replace('{saisie}', propre);
}

/** Une pensée de salle le plus souvent, une générale de temps en temps. */
export function pensee(ere: EreId, saisie = ''): string | null {
	const generale = Math.random() < 0.25;
	return (
		tirer(generale ? PENSEES.general : PENSEES_SALLE[ere], saisie) ??
		tirer(generale ? PENSEES_SALLE[ere] : PENSEES.general, saisie)
	);
}
