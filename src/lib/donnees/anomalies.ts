import type { Anomalie, EreId } from '../types';

/**
 * Les huit souvenirs abîmés : un par salle. Les fiches elles-mêmes sont justes ;
 * chaque anomalie remplace un détail tant qu'elle n'est pas réparée.
 * L'inventaire commenté est dans docs/anomalies.md.
 */
export const ANOMALIES: Anomalie[] = [
	{
		id: 'date-des-graines',
		ere: 'e2006',
		oeuvre: 'graines-svalbard',
		type: 'detail',
		detail: 'date',
		faux: '26 février 2018',
		indices: [
			'Dans cette salle, une date ne tient pas dans ses propres années.',
			'Regarde la fiche des graines : l’année du cartel et celle du texte ne racontent pas la même chose.',
			'La réserve du Svalbard, « 26 février 2018 », dans une salle qui s’arrête en 2009.'
		],
		verdict:
			'Bien vu. Mes archives disent le 26 février 2008. Pingu a ajouté dix ans : sa mémoire flanche. C’est noté.'
	},
	{
		id: 'rang-de-la-peste',
		ere: 'e2010',
		oeuvre: 'peste-bovine',
		type: 'detail',
		detail: 'rang',
		faux: 'troisième',
		indices: [
			'Ici, quelqu’un compte mal.',
			'Une fiche donne à une maladie une place impossible. Compte celles qui viennent avant elle.',
			'La peste bovine, « troisième » maladie éradiquée après la variole : il en manque une.'
		],
		verdict:
			'Oui. Avant elle, il n’y a que la variole : la peste bovine est la deuxième. C’est noté.'
	},
	{
		id: 'comete-qui-change',
		ere: 'e2014',
		oeuvre: 'philae',
		type: 'changeante',
		detail: 'comete',
		faux: '76P',
		indices: [
			'Une œuvre de cette salle n’est pas la même à chaque passage.',
			'Quitte la salle, puis reviens. Un nom a changé.',
			'La comète de Philae s’appelle tantôt 67P, tantôt 76P.'
		],
		verdict:
			'Elle s’appelle 67P, et elle ne change pas de nom entre deux visites. Les chiffres de Pingu se croisent. C’est noté.'
	},
	{
		id: 'bouton-d-un-autre-age',
		ere: 'e2018',
		oeuvre: 'alphafold',
		type: 'interface',
		indices: [
			'Quelque chose ici vient d’une autre époque.',
			'Ce n’est pas un texte. Regarde les boutons.',
			'Sur la fiche des protéines, un bouton brille comme en 2006.'
		],
		verdict:
			'Ce bouton bombé vient de la première salle. En 2020, plus rien ne brillait. Je le remets dans son époque. C’est noté.'
	},
	{
		id: 'onze-ans',
		ere: 'e2022',
		oeuvre: 'crispr-therapie',
		type: 'detail',
		detail: 'ecart',
		faux: 'sept ans',
		indices: [
			'Deux fiches du musée ne sont pas d’accord sur une durée.',
			'Une fiche de cette salle renvoie à une fiche de la salle 2. Fais la soustraction.',
			'De l’article de 2012 à la thérapie de 2023, il n’y a pas « sept ans ».'
		],
		verdict:
			'De 2012 à 2023, cela fait onze ans. Les deux fiches sont de nouveau d’accord. C’est noté.'
	},
	{
		id: 'trente-et-un-juin',
		ere: 'e2027',
		oeuvre: 'droit-reparer',
		type: 'source',
		faux: '31 juin 2026',
		indices: [
			'Un jour qui n’existe pas s’est glissé ici.',
			'Lis les petites lignes, sous les fiches.',
			'Une source « consultée le 31 juin 2026 ». Juin s’arrête au 30.'
		],
		verdict: 'Juin n’a que trente jours. Je remets la vraie date de consultation. C’est noté.'
	},
	{
		id: 'salle-neuf',
		ere: 'e2034',
		oeuvre: '',
		type: 'salle',
		faux: 'Salle 9',
		indices: [
			'Cette salle ne sait plus où elle est.',
			'Compare le rail du temps et le cartel d’entrée.',
			'Le cartel dit « Salle 9 ». Le musée en compte huit, et celle-ci est la septième.'
		],
		verdict:
			'Septième salle, pas neuvième. Pingu a compté des salles qu’il n’a jamais construites. C’est noté.'
	},
	{
		id: 'signature',
		ere: 'e2042',
		oeuvre: '',
		type: 'mot',
		faux: '2062',
		indices: [
			'Pingu a signé cette salle. Relis sa signature.',
			'Dans sa signature, une année a ses chiffres à l’envers.',
			'« Nuit du 3 au 4 décembre 2062 ». C’était 2026.'
		],
		verdict:
			'Il a écrit 2062 pour 2026 : deux chiffres croisés, comme pour la comète. C’était le dernier. C’est noté.'
	}
];

export const ANOMALIE_PAR_ERE = Object.fromEntries(ANOMALIES.map((a) => [a.ere, a])) as Record<
	EreId,
	Anomalie
>;
export const TOTAL_SOUVENIRS = ANOMALIES.length;
