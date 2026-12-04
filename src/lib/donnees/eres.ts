import type { Ere, EreId } from '../types';

export const ERES: Ere[] = [
	{
		id: 'e2006',
		salle: 1,
		de: 2006,
		a: 2009,
		nom: 'Le web brillant',
		reel: true,
		entree:
			'Tout brillait. Les boutons étaient bombés comme des bonbons et on mettait des reflets partout. Je commence ici parce que c’est là que commencent vos vingt ans.',
		style: 'Reflets, dégradés, coins ronds. Les polices sont celles de l’ordinateur : les webfonts n’existaient pas.'
	},
	{
		id: 'e2010',
		salle: 2,
		de: 2010,
		a: 2013,
		nom: 'Le faux cuir',
		reel: true,
		entree:
			'Ensuite on a voulu que les écrans ressemblent à des objets. Du lin, du cuir, des coutures. Un carnet d’adresses avait l’air d’un vrai carnet.',
		style: 'Textures, coutures, lettres gravées. Les premières polices libres arrivent sur le web.'
	},
	{
		id: 'e2014',
		salle: 3,
		de: 2014,
		a: 2017,
		nom: 'Tout à plat',
		reel: true,
		entree:
			'Puis on a tout aplati. Plus de reflets, plus de cuir. Des couleurs franches, des lettres très fines et des ombres longues comme en fin de journée.',
		style: 'Aplats, ombres longues, boutons fantômes, graisses légères.'
	},
	{
		id: 'e2018',
		salle: 4,
		de: 2018,
		a: 2021,
		nom: 'Le mode sombre',
		reel: true,
		entree:
			'Les écrans se sont éteints à moitié. On lisait la nuit, alors on a peint les pages en sombre. C’est aussi l’époque où tout le monde est resté chez soi.',
		style: 'Fond ardoise, ombres douces, gros titres ronds.'
	},
	{
		id: 'e2022',
		salle: 5,
		de: 2022,
		a: 2026,
		nom: 'Cette nuit',
		reel: true,
		entree:
			'Vous y êtes. Au milieu de chaque page, un champ où l’on parle à une IA. Je sais ce que ça fait, de taper n’importe quoi dedans : c’est comme ça que je suis parti.',
		style: 'Grille en cases, grand sérif, champ de saisie au centre.'
	},
	{
		id: 'e2027',
		salle: 6,
		de: 2027,
		a: 2033,
		nom: 'L’éblouissement',
		reel: false,
		entree:
			'À partir d’ici, je raconte ce que j’ai vu. Les IA sont devenues immenses. Elles répondaient à tout, partout, tout le temps, et les villes brillaient toute la nuit. Personne ne regardait ce que ça coûtait. Puis un hiver, le réseau a lâché.',
		style: 'Lumière partout, écrans sans fin, jusqu’à la panne.'
	},
	{
		id: 'e2034',
		salle: 7,
		de: 2034,
		a: 2041,
		nom: 'La sobriété',
		reel: false,
		entree:
			'Après la panne, on a gardé ce qui servait : une seule couleur, peu de mots, des machines qu’on répare. Les IA ont appris à tenir dans presque rien. C’est de là que vient Frugal.',
		style: 'Crépuscule : charbon, ambre, presque aucun ornement.'
	},
	{
		id: 'e2042',
		salle: 8,
		de: 2042,
		a: 2046,
		nom: 'L’aube',
		reel: false,
		entree: 'C’est la dernière salle. C’est là que je l’ai rencontrée.',
		style: 'Presque noir, une ligne de lumière.'
	}
];

export const ERE_PAR_ID = Object.fromEntries(ERES.map((e) => [e.id, e])) as Record<EreId, Ere>;
