import type { Oeuvre } from '../types';

// Les 25 cartels du musée, dans l'ordre de la visite.
// Salles 1 à 5 (2006 à 2026) : faits réels, chaque détail est vérifiable dans les sources citées.
// Salles 6 à 8 (2027 à 2046) : souvenirs du futur. Fiction assumée, adossée à un fait réel (champ `ancrage`).

export const OEUVRES: Oeuvre[] = [
	// ───────────── Salle 1 · 2006 à 2009 ─────────────
	{
		id: 'vaccin-hpv',
		ere: 'e2006',
		annee: 2006,
		theme: 'sante',
		titre: 'Un vaccin contre un cancer',
		accroche:
			'Pour la première fois, un vaccin protège contre les virus à l’origine du cancer du col de l’utérus.',
		corps: [
			'Le [[date]], l’agence américaine du médicament (FDA) autorise [[nom]], un vaccin du laboratoire Merck. Il protège contre [[types]] types de papillomavirus humains et se donne en [[doses]] injections sur six mois, aux filles et aux femmes de 9 à 26 ans.',
			'C’est le premier vaccin mis au point pour prévenir le cancer du col de l’utérus. Depuis, prévenir un cancer peut commencer par une piqûre à l’adolescence.'
		],
		details: {
			date: '8 juin 2006',
			nom: 'Gardasil',
			types: 'quatre',
			doses: 'trois'
		},
		archives: {
			date: 'Communiqué de la FDA du 8 juin 2006 : l’agence autorise le premier vaccin mis au point pour prévenir le cancer du col de l’utérus.',
			nom: 'Communiqué de la FDA du 8 juin 2006 : le vaccin s’appelle Gardasil et il est fabriqué par Merck & Co.',
			types: 'Communiqué de la FDA du 8 juin 2006 : Gardasil vise quatre types de papillomavirus, les types 6, 11, 16 et 18.',
			doses: 'Communiqué de la FDA du 8 juin 2006 : le vaccin est administré en trois injections sur une période de six mois.'
		},
		sources: [
			{
				titre: 'Communiqué de la FDA du 8 juin 2006 sur Gardasil (page archivée)',
				editeur: 'Food and Drug Administration, archive de l’université du Texas du Nord',
				url: 'https://webarchive.library.unt.edu/eot2008/20080916155033/http:/www.fda.gov/bbs/topics/NEWS/2006/NEW01385.html'
			},
			{
				titre: 'IZ Express n° 604, 12 juin 2006',
				editeur: 'Immunize.org',
				url: 'https://www.immunize.org/news/iz-express/issue/604/'
			}
		],
		mot: 'Un vaccin contre un cancer. J’ai relu la phrase deux fois avant de l’accrocher.'
	},
	{
		id: 'nuit-info-2007',
		ere: 'e2006',
		annee: 2007,
		theme: 'savoirs',
		titre: 'Une nuit pour coder ensemble',
		accroche:
			'Des étudiants passent la même nuit à construire un site en équipe. Près de vingt ans plus tard, l’idée tient toujours.',
		corps: [
			'En [[annee]], des enseignants de [[villes]] lancent un défi à leurs étudiants : une nuit entière pour développer une application web, en équipe. Ils sont [[participants]] cette première année.',
			'L’idée a pris. En 2025, la Nuit de l’Info réunit [[participants2025]] participants sur 78 sites, la même nuit, sur le même sujet. Des entreprises et des associations y proposent leurs propres défis, et on y dort très peu.'
		],
		details: {
			annee: '2007',
			villes: 'Mulhouse et Sophia Antipolis',
			participants: '202',
			participants2025: '6 635'
		},
		archives: {
			annee: 'Bulletin 1024 de la Société informatique de France, n° 15 (2020) : la Nuit de l’Info est née en 2007 de l’initiative d’un groupe d’enseignants.',
			villes: 'Bulletin 1024 de la Société informatique de France, n° 15 (2020) : l’initiative vient d’enseignants de Mulhouse et de Sophia Antipolis.',
			participants: 'Bulletin 1024 de la Société informatique de France, n° 15 (2020) : l’événement est parti d’un effectif de 202 étudiants en 2007.',
			participants2025: 'Site officiel de la Nuit de l’Info : l’édition 2025 a compté 6 635 participants répartis sur 78 sites.'
		},
		sources: [
			{
				titre: 'Bulletin 1024, n° 15 (2020), article sur la Nuit de l’Info',
				editeur: 'Société informatique de France',
				url: 'https://1024.socinfo.fr/2020/04/1024_15_2020_107.pdf'
			},
			{
				titre: 'Éditions précédentes',
				editeur: 'La Nuit de l’Info, site officiel',
				url: 'https://www.nuitdelinfo.com/archives'
			}
		]
	},
	{
		id: 'graines-svalbard',
		ere: 'e2006',
		annee: 2008,
		theme: 'climat',
		titre: 'Une graine de chaque plante, sous la glace',
		accroche:
			'Une chambre forte creusée dans le sol gelé garde un double des semences du monde, pour le jour où il faudra replanter.',
		corps: [
			'Le [[date]], la Norvège ouvre une réserve mondiale de semences dans une montagne près de [[lieu]], au Svalbard. Les graines y sont conservées à [[temperature]], à plus de 100 mètres à l’intérieur de la roche.',
			'La réserve peut accueillir [[capacite]] d’échantillons. C’est une copie de secours : les banques de semences du monde y déposent un double de leurs collections. Si le froid artificiel s’arrête, le sol autour reste gelé.'
		],
		details: {
			date: '26 février 2008',
			lieu: 'Longyearbyen',
			temperature: '-18 °C',
			capacite: '4,5 millions'
		},
		archives: {
			date: 'Site officiel de la réserve (seedvault.no) : la chambre forte, creusée dans la roche, a ouvert le 26 février 2008.',
			lieu: 'Site officiel de la réserve : elle est creusée à flanc de montagne au-dessus de l’aéroport de Longyearbyen, à 130 mètres d’altitude.',
			temperature: 'Site officiel de la réserve : un système de refroidissement maintient les salles à -18 °C, dans un pergélisol qui reste entre -3 et -4 °C.',
			capacite: 'Site officiel de la réserve : trois salles d’environ 1,5 million d’échantillons chacune, soit 4,5 millions au total.'
		},
		sources: [
			{
				titre: 'The Facility',
				editeur: 'Svalbard Global Seed Vault, ministère norvégien de l’Agriculture et de l’Alimentation',
				url: 'https://www.seedvault.no/about/the-facility/'
			},
			{
				titre: 'Svalbard Global Seed Vault: The seeds of the world are on their way',
				editeur: 'Gouvernement de Norvège',
				url: 'https://www.regjeringen.no/en/aktuelt/svalbard-global-seed-vault-the-seeds-of-/id499567'
			}
		],
		mot: 'Chez moi aussi, on garde tout au froid. Eux, en plus, ils ont pensé à étiqueter.'
	},
	{
		id: 'kepler',
		ere: 'e2006',
		annee: 2009,
		theme: 'espace',
		titre: 'Compter les planètes des autres étoiles',
		accroche:
			'Un télescope fixe le même coin de ciel pendant des années et montre que les planètes sont partout.',
		corps: [
			'Le [[date]], la NASA lance le télescope spatial Kepler depuis [[lieu]], en Floride. Sa mission : surveiller en continu environ 100 000 étoiles et repérer celles autour desquelles tournent des planètes.',
			'Quand la mission s’arrête, le [[fin]], faute de carburant, Kepler laisse plus de [[planetes]] planètes découvertes hors du Système solaire. On savait qu’il en existait. On sait maintenant qu’il y en a partout.'
		],
		details: {
			date: '6 mars 2009',
			lieu: 'Cap Canaveral',
			fin: '30 octobre 2018',
			planetes: '2 600'
		},
		archives: {
			date: 'NASA, page de la mission Kepler : lancement le 6 mars 2009 à 22 h 49, heure de Floride, soit le 7 mars à 3 h 49 en temps universel.',
			lieu: 'NASA, page de la mission Kepler : le décollage a eu lieu à Cap Canaveral, en Floride, sur une fusée Delta.',
			fin: 'NASA, page de la mission Kepler : le 30 octobre 2018, l’agence annonce que Kepler n’a plus de carburant et le met à la retraite.',
			planetes: 'NASA, page de la mission Kepler : le télescope laisse en héritage plus de 2 600 planètes découvertes hors du Système solaire.'
		},
		sources: [
			{
				titre: 'Kepler: In Depth',
				editeur: 'NASA Science',
				url: 'https://science.nasa.gov/mission/kepler/in-depth/'
			},
			{
				titre: 'NASA Retires Kepler Space Telescope',
				editeur: 'NASA Jet Propulsion Laboratory',
				url: 'https://www.jpl.nasa.gov/news/nasa-retires-kepler-space-telescope'
			}
		],
		mot: 'Des milliers de planètes, et pas un seul pingouin signalé. J’attends la suite.'
	},

	// ───────────── Salle 2 · 2010 à 2013 ─────────────
	{
		id: 'peste-bovine',
		ere: 'e2010',
		annee: 2011,
		theme: 'sante',
		titre: 'Une maladie du bétail rayée de la carte',
		accroche:
			'Un virus qui tuait les troupeaux et ruinait ceux qui en vivaient n’existe plus dans la nature.',
		corps: [
			'Le [[date]], à [[lieu]], la Conférence de la FAO déclare le monde libéré de la peste bovine. Le dernier cas avait été signalé au Kenya en [[dernier]].',
			'C’est la [[rang]] maladie éradiquée de l’histoire, après la variole, et la première maladie animale. Il a fallu des campagnes de vaccination coordonnées entre pays, puis dix ans de surveillance après le dernier cas.'
		],
		details: {
			date: '28 juin 2011',
			lieu: 'Rome',
			dernier: '2001',
			rang: 'deuxième'
		},
		archives: {
			date: 'FAO, 37e session de la Conférence : la déclaration mondiale d’absence de peste bovine est adoptée le 28 juin 2011.',
			lieu: 'FAO : la 37e session de la Conférence s’est tenue à Rome du 25 juin au 2 juillet 2011.',
			dernier: 'Organisation mondiale de la santé animale : le dernier cas de peste bovine a été signalé en 2001, au Kenya.',
			rang: 'Organisation mondiale de la santé animale : la peste bovine est la deuxième maladie infectieuse éradiquée, après la variole chez les humains.'
		},
		sources: [
			{
				titre: 'Declaration of global freedom from rinderpest, Thirty-seventh Session of the FAO Conference',
				editeur: 'Organisation des Nations unies pour l’alimentation et l’agriculture (FAO)',
				url: 'https://www.fao.org/4/i3366e/i3366e00.htm'
			},
			{
				titre: 'La peste bovine',
				editeur: 'Organisation mondiale de la santé animale (OMSA)',
				url: 'https://www.woah.org/fr/maladie/peste-bovine/'
			}
		]
	},
	{
		id: 'higgs',
		ere: 'e2010',
		annee: 2012,
		theme: 'savoirs',
		titre: 'La particule qui manquait',
		accroche:
			'Deux expériences indépendantes trouvent la même particule, celle que la théorie attendait depuis longtemps.',
		corps: [
			'Le [[date]], au CERN, près de [[lieu]], les expériences [[experiences]] annoncent avoir observé une nouvelle particule, autour de [[masse]]. Ses caractéristiques sont compatibles avec celles du boson de Higgs, que les physiciens cherchaient depuis longtemps.',
			'Les deux équipes travaillaient séparément et arrivent au même résultat, avec le même niveau de certitude. C’est ce qui rend l’annonce solide. La description de la matière a trouvé la pièce qui lui manquait.'
		],
		details: {
			date: '4 juillet 2012',
			lieu: 'Genève',
			experiences: 'ATLAS et CMS',
			masse: '125 GeV'
		},
		archives: {
			date: 'Communiqué du CERN du 4 juillet 2012 : les expériences du CERN observent une particule dont les caractéristiques sont compatibles avec celles du boson de Higgs.',
			lieu: 'Communiqué du CERN daté de Genève, le 4 juillet 2012, jour du séminaire où les résultats sont présentés.',
			experiences: 'Communiqué du CERN du 4 juillet 2012 : ATLAS et CMS observent chacune un signal à 5 sigmas.',
			masse: 'Communiqué du CERN du 4 juillet 2012 : le signal se situe vers 125 GeV pour CMS et vers 126 GeV pour ATLAS.'
		},
		sources: [
			{
				titre: 'Les expériences du CERN observent une particule dont les caractéristiques sont compatibles avec celles du boson de Higgs tant attendu',
				editeur: 'CERN',
				url: 'https://home.cern/fr/les-experiences-du-cern-observent-une-particule-dont-les-caracteristiques-sont-compatibles-avec-celles-du-boson-de-higgs-tant-attendu/'
			},
			{
				titre: 'CERN experiments observe particle consistent with long-sought Higgs boson',
				editeur: 'CERN',
				url: 'https://home.cern/news/press-release/cern/cern-experiments-observe-particle-consistent-long-sought-higgs-boson'
			}
		]
	},
	{
		id: 'crispr',
		ere: 'e2010',
		annee: 2012,
		theme: 'sante',
		titre: 'Des ciseaux pour l’ADN, guidés par un ARN',
		accroche:
			'Un mécanisme de défense des bactéries devient un outil qu’on programme pour couper l’ADN à l’endroit choisi.',
		corps: [
			'Le [[date]], la revue [[revue]] met en ligne un article dirigé par [[autrices]]. Elles y montrent qu’une protéine bactérienne, [[proteine]], coupe l’ADN à l’endroit que lui indique un petit ARN guide.',
			'Changer le guide suffit à changer la cible. Les autrices écrivent que modifier un génome devient une possibilité bien réelle. Les deux chercheuses reçoivent le prix Nobel en 2020.'
		],
		details: {
			date: '28 juin 2012',
			revue: 'Science',
			autrices: 'Jennifer Doudna et Emmanuelle Charpentier',
			proteine: 'Cas9'
		},
		archives: {
			date: 'Jinek et al., Science, vol. 337, p. 816 : l’article est mis en ligne le 28 juin 2012, puis imprimé dans un numéro d’août 2012.',
			revue: 'Référence de l’article : Science, volume 337, page 816, DOI 10.1126/science.1225829.',
			autrices: 'Laboratoire national Lawrence-Berkeley, juin 2012 : Jennifer Doudna et Emmanuelle Charpentier dirigent l’étude, avec Martin Jinek, Krzysztof Chylinski, Ines Fonfara et Michael Hauer.',
			proteine: 'Laboratoire national Lawrence-Berkeley, juin 2012 : Cas9 se lie à un duo d’ARN qui la dirige vers une séquence précise d’ADN.'
		},
		sources: [
			{
				titre: 'A programmable dual-RNA-guided DNA endonuclease in adaptive bacterial immunity',
				editeur: 'Science (notice PubMed)',
				url: 'https://pubmed.ncbi.nlm.nih.gov/22745249/'
			},
			{
				titre: 'Programmable DNA Scissors (communiqué du 28 juin 2012)',
				editeur: 'Lawrence Berkeley National Laboratory',
				url: 'https://newscenter.lbl.gov/2012/06/28/programmable-dna-scissors/'
			}
		]
	},

	// ───────────── Salle 3 · 2014 à 2017 ─────────────
	{
		id: 'philae',
		ere: 'e2014',
		annee: 2014,
		theme: 'espace',
		titre: 'Se poser sur une comète',
		accroche:
			'Après dix ans de voyage, un petit robot européen touche le sol d’une comète. Personne ne l’avait jamais fait.',
		corps: [
			'Le [[date]], l’atterrisseur Philae se pose sur la comète [[comete]]/Tchourioumov-Guérassimenko. La sonde Rosetta, qui le transportait, avait quitté la Terre le [[lancement]] et parcouru [[distance]] de kilomètres.',
			'Le signal de confirmation arrive au centre de contrôle de Darmstadt, en Allemagne, depuis 510 millions de kilomètres. Pour la première fois, des instruments ont travaillé à la surface d’une comète.'
		],
		details: {
			date: '12 novembre 2014',
			comete: '67P',
			lancement: '2 mars 2004',
			distance: '6,4 milliards'
		},
		archives: {
			date: 'Communiqué de l’ESA du 12 novembre 2014 : le signal confirmant l’atterrissage de Philae arrive sur Terre à 17 h 03, heure de Paris.',
			comete: 'Communiqué de l’ESA du 12 novembre 2014 : Philae s’est posé sur la comète 67P/Tchourioumov-Guérassimenko.',
			lancement: 'Communiqué de l’ESA du 12 novembre 2014 : Rosetta a été lancée le 2 mars 2004 et a rejoint la comète le 6 août 2014.',
			distance: 'Communiqué de l’ESA du 12 novembre 2014 : Rosetta a parcouru 6,4 milliards de kilomètres à travers le Système solaire.'
		},
		sources: [
			{
				titre: 'C’est fait ! Le module Philae de Rosetta a atterri',
				editeur: 'Agence spatiale européenne (ESA)',
				url: 'https://www.esa.int/Newsroom/Press_Releases/C_est_fait_!_Le_module_Philae_de_Rosetta_a_atterri'
			},
			{
				titre: 'Touchdown! Rosetta’s Philae probe lands on comet',
				editeur: 'Agence spatiale européenne (ESA)',
				url: 'https://www.esa.int/Science_Exploration/Space_Science/Rosetta/Touchdown!_Rosetta_s_Philae_probe_lands_on_comet'
			}
		],
		mot: 'Dix ans de trajet pour se poser sur un caillou glacé. Je connais des pingouins moins patients.'
	},
	{
		id: 'accord-paris',
		ere: 'e2014',
		annee: 2015,
		theme: 'climat',
		titre: 'Un cap commun pour le climat',
		accroche:
			'Presque tous les pays du monde s’engagent ensemble, par traité, à contenir le réchauffement.',
		corps: [
			'Le [[date]], à la COP21, [[parties]] Parties adoptent l’Accord de Paris. Le texte fixe un cap : contenir le réchauffement nettement en dessous de [[limite]] par rapport à l’ère préindustrielle, et poursuivre les efforts pour le limiter à 1,5 °C.',
			'L’accord entre en vigueur le [[vigueur]], moins d’un an plus tard. Tous les cinq ans, chaque pays doit présenter des engagements plus ambitieux que les précédents. Depuis, chaque politique climatique se mesure à ce cap.'
		],
		details: {
			date: '12 décembre 2015',
			parties: '195',
			limite: '2 °C',
			vigueur: '4 novembre 2016'
		},
		archives: {
			date: 'Convention-cadre des Nations unies sur les changements climatiques : l’Accord de Paris a été adopté le 12 décembre 2015 à la COP21, à Paris.',
			parties: 'Convention-cadre des Nations unies sur les changements climatiques : l’accord a été adopté par 195 Parties à la conférence de Paris.',
			limite: 'Texte de l’Accord de Paris : contenir l’élévation de la température moyenne nettement en dessous de 2 °C et poursuivre l’action pour la limiter à 1,5 °C.',
			vigueur: 'Convention-cadre des Nations unies sur les changements climatiques : l’Accord de Paris est entré en vigueur le 4 novembre 2016.'
		},
		sources: [
			{
				titre: 'The Paris Agreement',
				editeur: 'Convention-cadre des Nations unies sur les changements climatiques (CCNUCC)',
				url: 'https://unfccc.int/process-and-meetings/the-Paris-agreement'
			},
			{
				titre: 'Historic Paris Agreement on Climate Change: 195 Nations Set Path to Keep Temperature Rise Well Below 2 Degrees Celsius',
				editeur: 'Convention-cadre des Nations unies sur les changements climatiques (CCNUCC)',
				url: 'https://unfccc.int/fr/node/13935'
			}
		]
	},
	{
		id: 'ondes-gravitationnelles',
		ere: 'e2014',
		annee: 2015,
		theme: 'savoirs',
		titre: 'Entendre deux trous noirs se rejoindre',
		accroche:
			'Un siècle après Einstein, des instruments mesurent pour la première fois une vibration de l’espace-temps.',
		corps: [
			'Le [[date]], les deux détecteurs de LIGO, aux États-Unis, enregistrent le même signal. Il vient de la fusion de deux trous noirs, survenue il y a [[age]] d’années.',
			'L’annonce est faite le [[annonce]], après des mois de vérifications. Elle confirme une prédiction de la relativité générale d’Einstein, qui date de [[prediction]]. Jusque-là, on observait l’Univers par sa lumière. On peut maintenant l’écouter aussi.'
		],
		details: {
			date: '14 septembre 2015',
			age: '1,3 milliard',
			annonce: '11 février 2016',
			prediction: '1915'
		},
		archives: {
			date: 'Communiqué de LIGO du 11 février 2016 : le signal a été détecté le 14 septembre 2015 à 9 h 51 en temps universel, à Livingston (Louisiane) et à Hanford (État de Washington).',
			age: 'Communiqué de LIGO du 11 février 2016 : la fusion de deux trous noirs d’environ 29 et 36 fois la masse du Soleil s’est produite il y a 1,3 milliard d’années.',
			annonce: 'Communiqué de LIGO daté du 11 février 2016 : pour la première fois, des scientifiques ont observé des ondulations de l’espace-temps.',
			prediction: 'Communiqué de LIGO du 11 février 2016 : la détection confirme une prédiction majeure de la relativité générale d’Albert Einstein, formulée en 1915.'
		},
		sources: [
			{
				titre: 'Gravitational Waves Detected 100 Years After Einstein’s Prediction',
				editeur: 'LIGO Laboratory, Caltech',
				url: 'https://www.ligo.caltech.edu/news/ligo20160211'
			},
			{
				titre: 'Gravitational Waves Detected 100 Years After Einstein’s Prediction',
				editeur: 'NASA Jet Propulsion Laboratory',
				url: 'https://www.jpl.nasa.gov/news/gravitational-waves-detected-100-years-after-einsteins-prediction/'
			}
		]
	},

	// ───────────── Salle 4 · 2018 à 2021 ─────────────
	{
		id: 'trou-noir',
		ere: 'e2018',
		annee: 2019,
		theme: 'espace',
		titre: 'La première photo d’un trou noir',
		accroche:
			'Des radiotélescopes répartis sur la planète s’unissent pour montrer ce qu’on croyait impossible à voir.',
		corps: [
			'Le [[date]], la collaboration Event Horizon Telescope présente la première image d’un trou noir. Il se trouve au centre de la galaxie [[galaxie]], à [[distance]] d’années-lumière, et sa masse vaut [[masse]] de fois celle du Soleil.',
			'Aucun télescope ne pouvait y arriver seul. Il a fallu faire observer ensemble [[telescopes]] radiotélescopes, comme un seul instrument à l’échelle de la planète. Plus de 200 chercheurs y ont travaillé.'
		],
		details: {
			date: '10 avril 2019',
			galaxie: 'Messier 87',
			distance: '55 millions',
			masse: '6,5 milliards',
			telescopes: 'huit'
		},
		archives: {
			date: 'Fondation nationale pour la science des États-Unis (NSF), 10 avril 2019 : les astronomes de l’Event Horizon Telescope présentent la première image d’un trou noir.',
			galaxie: 'NSF, 10 avril 2019 : le trou noir se trouve au centre de Messier 87, une galaxie massive de l’amas de la Vierge.',
			distance: 'NSF, 10 avril 2019 : ce trou noir se situe à 55 millions d’années-lumière de la Terre.',
			masse: 'NSF, 10 avril 2019 : sa masse vaut 6,5 milliards de fois celle du Soleil.',
			telescopes: 'NSF, 10 avril 2019 : l’image vient d’un réseau de huit radiotélescopes au sol, à l’échelle de la planète.'
		},
		sources: [
			{
				titre: 'Astronomers Capture First Image of a Black Hole',
				editeur: 'U.S. National Science Foundation (NSF)',
				url: 'https://www.nsf.gov/news/astronomers-capture-first-image-black-hole'
			}
		],
		mot: 'Un rond orange un peu flou. J’ai mis du temps à comprendre que c’était la plus belle photo de la salle.'
	},
	{
		id: 'polio-afrique',
		ere: 'e2018',
		annee: 2020,
		theme: 'sante',
		titre: 'L’Afrique sans poliovirus sauvage',
		accroche:
			'Un continent entier se débarrasse du virus sauvage de la polio, après vingt-quatre ans de campagnes de vaccination.',
		corps: [
			'Le [[date]], une commission indépendante certifie que les [[pays]] pays de la Région africaine de l’OMS sont exempts de poliovirus sauvage. Le dernier cas avait été notifié au [[dernier]] en 2016.',
			'La campagne avait été lancée en [[lancement]] par Nelson Mandela. Selon l’OMS, elle a évité une paralysie à vie à 1,8 million d’enfants. Ce jour-là, le virus sauvage ne circule plus que dans deux pays au monde, l’Afghanistan et le Pakistan.'
		],
		details: {
			date: '25 août 2020',
			pays: '47',
			dernier: 'Nigéria',
			lancement: '1996'
		},
		archives: {
			date: 'OMS, Bureau régional de l’Afrique, 25 août 2020 : la Commission africaine de certification déclare la Région exempte de poliovirus sauvage.',
			pays: 'OMS, 25 août 2020 : la certification concerne les 47 pays de la Région africaine.',
			dernier: 'OMS, Bureau régional de l’Afrique : le dernier cas de poliovirus sauvage de la Région a été notifié au Nigéria en 2016.',
			lancement: 'OMS, Bureau régional de l’Afrique : en 1996, Nelson Mandela lance la campagne « Bouter la polio hors d’Afrique », avec le soutien du Rotary International.'
		},
		sources: [
			{
				titre: 'L’Afrique éradique le poliovirus sauvage',
				editeur: 'Organisation mondiale de la Santé, Bureau régional de l’Afrique',
				url: 'https://afro.who.int/fr/news/lafrique-eradique-le-poliovirus-sauvage'
			},
			{
				titre: 'Global polio eradication initiative applauds WHO African Region for wild polio-free certification',
				editeur: 'Organisation mondiale de la Santé',
				url: 'https://www.who.int/news/item/25-08-2020-global-polio-eradication-initiative-applauds-who-african-region-for-wild-polio-free-certification'
			}
		],
		mot: 'J’ai vu la suite, en 2038. Je vous la raconte plus loin, si je m’en souviens encore.'
	},
	{
		id: 'alphafold',
		ere: 'e2018',
		annee: 2020,
		theme: 'numerique',
		titre: 'La forme des protéines, calculée',
		accroche:
			'Une question de biologie ouverte depuis cinquante ans trouve une solution, et le résultat est offert à tout le monde.',
		corps: [
			'Le [[date]], les résultats du concours [[concours]] sont rendus publics. Le programme AlphaFold y prédit la forme en trois dimensions des protéines avec un score médian de [[score]] sur 100.',
			'La question restait ouverte depuis cinquante ans. En juillet 2022, avec l’institut européen EMBL-EBI, l’équipe met en accès libre et gratuit plus de [[structures]] de structures prédites. Plus de 500 000 chercheurs de 190 pays avaient déjà consulté la base.'
		],
		details: {
			date: '30 novembre 2020',
			concours: 'CASP14',
			score: '92,4',
			structures: '200 millions'
		},
		archives: {
			date: 'Google DeepMind, 30 novembre 2020 : AlphaFold est présenté comme une solution à un grand défi de la biologie vieux de 50 ans.',
			concours: 'Google DeepMind, 30 novembre 2020 : CASP est une évaluation à l’aveugle organisée tous les deux ans depuis 1994, et CASP14 en est la quatorzième édition.',
			score: 'Google DeepMind, 30 novembre 2020 : AlphaFold obtient un score médian de 92,4 GDT sur l’ensemble des cibles de CASP14.',
			structures: 'Google DeepMind, 28 juillet 2022 : la base AlphaFold, tenue avec l’EMBL-EBI, passe de près d’un million à plus de 200 millions de structures, en accès libre et gratuit.'
		},
		sources: [
			{
				titre: 'AlphaFold: a solution to a 50-year-old grand challenge in biology',
				editeur: 'Google DeepMind',
				url: 'https://deepmind.google/blog/alphafold-a-solution-to-a-50-year-old-grand-challenge-in-biology/'
			},
			{
				titre: 'AlphaFold reveals the structure of the protein universe',
				editeur: 'Google DeepMind',
				url: 'https://deepmind.google/blog/alphafold-reveals-the-structure-of-the-protein-universe/'
			},
			{
				titre: 'AlphaFold Protein Structure Database',
				editeur: 'EMBL-EBI',
				url: 'https://www.alphafold.ebi.ac.uk/'
			}
		]
	},

	// ───────────── Salle 5 · 2022 à 2026 ─────────────
	{
		id: 'dart',
		ere: 'e2022',
		annee: 2022,
		theme: 'espace',
		titre: 'Dévier un astéroïde, pour voir si on sait le faire',
		accroche:
			'Pour la première fois, l’Humanité change volontairement la trajectoire d’un objet céleste.',
		corps: [
			'Le [[date]], la sonde DART de la NASA percute volontairement [[cible]], un petit astéroïde qui tourne autour d’un plus gros, Didymos. Aucun des deux ne menaçait la Terre : c’était un essai.',
			'Avant le choc, le petit astéroïde bouclait son orbite en 11 heures 55. Après, en 11 heures 23 : [[ecart]] de moins, alors que la NASA visait au moins [[seuil]]. On sait désormais qu’on peut pousser un astéroïde.'
		],
		details: {
			date: '26 septembre 2022',
			cible: 'Dimorphos',
			ecart: '32 minutes',
			seuil: '73 secondes'
		},
		archives: {
			date: 'Communiqué de la NASA du 11 octobre 2022 : l’impact de DART sur l’astéroïde a eu lieu le 26 septembre.',
			cible: 'Communiqué de la NASA du 11 octobre 2022 : Dimorphos orbite autour de son astéroïde parent, Didymos.',
			ecart: 'Communiqué de la NASA du 11 octobre 2022 : l’orbite de Dimorphos est passée de 11 h 55 à 11 h 23, soit 32 minutes de moins, à 2 minutes près.',
			seuil: 'Communiqué de la NASA du 11 octobre 2022 : le succès minimal était fixé à un changement de 73 secondes, dépassé de plus de 25 fois.'
		},
		sources: [
			{
				titre: 'NASA Confirms DART Mission Impact Changed Asteroid’s Motion in Space',
				editeur: 'NASA',
				url: 'https://www.nasa.gov/news-release/nasa-confirms-dart-mission-impact-changed-asteroids-motion-in-space'
			},
			{
				titre: 'NASA Confirms DART Mission Impact Changed Asteroid’s Motion in Space',
				editeur: 'Johns Hopkins Applied Physics Laboratory',
				url: 'https://www.jhuapl.edu/news/news-releases/221011-dart-mission-impact-changed-asteroids-motion-in-space'
			}
		],
		mot: 'Les dinosaures n’avaient pas de programme spatial. Vous, si.'
	},
	{
		id: 'crispr-therapie',
		ere: 'e2022',
		annee: 2023,
		theme: 'sante',
		titre: 'Les ciseaux deviennent un traitement',
		accroche:
			'Une découverte de laboratoire devient un médicament autorisé contre deux maladies héréditaires du sang.',
		corps: [
			'Le [[date]], [[ecart]] après l’article de 2012, l’agence britannique du médicament autorise [[nom]]. C’est le premier médicament autorisé qui utilise l’outil CRISPR. Il s’adresse, à partir de 12 ans, aux personnes atteintes de drépanocytose ou de bêta-thalassémie dépendante des transfusions.',
			'Dans les essais, [[resultat]] patients drépanocytaires suivis n’ont plus eu de crise douloureuse sévère pendant au moins un an. Le chemin est ouvert entre une idée de laboratoire et le lit d’un malade.'
		],
		details: {
			date: '16 novembre 2023',
			ecart: 'onze ans',
			nom: 'Casgevy',
			resultat: '28 des 29'
		},
		archives: {
			date: 'Communiqué de l’agence britannique MHRA du 16 novembre 2023 : elle autorise une thérapie génique contre la drépanocytose et la bêta-thalassémie dépendante des transfusions, une première mondiale.',
			ecart: 'L’article de Science est mis en ligne en juin 2012 et l’autorisation britannique date de novembre 2023 : onze ans les séparent.',
			nom: 'MHRA, 16 novembre 2023 : Casgevy (exagamglogene autotemcel) est le premier médicament autorisé qui utilise l’outil d’édition génétique CRISPR.',
			resultat: 'MHRA, 16 novembre 2023 : sur 29 patients drépanocytaires analysés, 28 n’ont eu aucune crise douloureuse sévère pendant au moins 12 mois.'
		},
		sources: [
			{
				titre: 'MHRA authorises world-first gene therapy that aims to cure sickle-cell disease and transfusion-dependent β-thalassemia',
				editeur: 'Medicines and Healthcare products Regulatory Agency (MHRA), gouvernement du Royaume-Uni',
				url: 'https://www.gov.uk/government/news/mhra-authorises-world-first-gene-therapy-that-aims-to-cure-sickle-cell-disease-and-transfusion-dependent-thalassemia'
			}
		]
	},
	{
		id: 'lenacapavir',
		ere: 'e2022',
		annee: 2024,
		theme: 'sante',
		titre: 'Deux injections par an contre le VIH',
		accroche:
			'Dans un grand essai, aucune des femmes protégées par deux injections par an n’a été infectée par le VIH.',
		corps: [
			'En 2024, l’essai [[essai]] publie ses résultats dans le [[revue]]. Il a été mené en Afrique du Sud et en Ouganda, auprès de plus de 5 000 jeunes femmes. Parmi les [[participantes]] qui ont reçu du lénacapavir, une injection sous la peau tous les six mois, [[infections]] n’a été infectée par le VIH.',
			'Le résultat était assez net pour que la phase en aveugle soit arrêtée et qu’un choix de prévention soit proposé à toutes les participantes. Jusque-là, il fallait prendre un comprimé chaque jour, ce que beaucoup ne parvenaient pas à tenir.'
		],
		details: {
			essai: 'PURPOSE 1',
			revue: 'New England Journal of Medicine',
			participantes: '2 134',
			infections: 'aucune'
		},
		archives: {
			essai: 'New England Journal of Medicine, 2024 : l’essai PURPOSE 1 compare le lénacapavir, injecté toutes les 26 semaines, à deux traitements oraux quotidiens, en Afrique du Sud et en Ouganda.',
			revue: 'Référence de l’article : New England Journal of Medicine, vol. 391, n° 13, p. 1179-1192, 2024, DOI 10.1056/NEJMoa2407001.',
			participantes: 'New England Journal of Medicine, 2024 : 2 134 participantes ont reçu le lénacapavir, 2 136 le traitement oral F/TAF et 1 068 le traitement oral F/TDF.',
			infections: 'New England Journal of Medicine, 2024 : aucune participante sous lénacapavir n’a contracté le VIH, contre 39 et 16 infections dans les deux autres groupes.'
		},
		sources: [
			{
				titre: 'Twice-Yearly Lenacapavir or Daily F/TAF for HIV Prevention in Cisgender Women',
				editeur: 'New England Journal of Medicine (notice PubMed)',
				url: 'https://pubmed.ncbi.nlm.nih.gov/39046157/'
			},
			{
				titre: 'HIV drug trial shows injection twice-yearly 100% effective against infection',
				editeur: 'Université du Cap (UCT News)',
				url: 'https://news.uct.ac.za/article/-2024-07-04-hiv-drug-trial-shows-injection-twice-yearly-100-effective-against-infection'
			}
		]
	},
	{
		id: 'renouvelables',
		ere: 'e2022',
		annee: 2025,
		theme: 'climat',
		titre: 'Les renouvelables passent devant le charbon',
		accroche:
			'Pour la première fois depuis un siècle, le monde produit plus d’électricité renouvelable que d’électricité au charbon.',
		corps: [
			'En 2025, les énergies renouvelables fournissent [[part]] de l’électricité mondiale, contre [[charbon]] pour le charbon. Selon le centre d’analyse Ember, c’est la première fois en [[duree]] qu’elles passent devant.',
			'Le solaire a fait l’essentiel du chemin : sa production a augmenté de [[solaire]] en un an, un record. Ce n’est pas la fin du charbon. C’est l’année où les deux courbes se croisent.'
		],
		details: {
			part: '33,8 %',
			charbon: '33,0 %',
			duree: 'cent ans',
			solaire: '636 TWh'
		},
		archives: {
			part: 'Ember, Global Electricity Review 2026, publié le 21 avril 2026 : les renouvelables ont produit 33,8 % de l’électricité mondiale en 2025, soit 10 730 TWh.',
			charbon: 'Ember, Global Electricity Review 2026 : le charbon a fourni 33,0 % de l’électricité mondiale en 2025, soit 10 476 TWh, en baisse de 0,6 %.',
			duree: 'Ember, Global Electricity Review 2026 : pour la première fois en 100 ans, les renouvelables dépassent le charbon dans la production mondiale d’électricité.',
			solaire: 'Ember, Global Electricity Review 2026 : la production solaire a augmenté de 636 TWh en 2025, un record, pour atteindre 2 778 TWh.'
		},
		sources: [
			{
				titre: 'Global Electricity Review 2026',
				editeur: 'Ember',
				url: 'https://ember-energy.org/latest-insights/global-electricity-review-2026/'
			},
			{
				titre: 'Global Electricity Mid-Year Insights 2025',
				editeur: 'Ember',
				url: 'https://ember-energy.org/latest-insights/global-electricity-mid-year-insights-2025/global-analysis/'
			}
		],
		mot: 'En 2046, j’ai dû expliquer à des enfants ce qu’était un terril. Moi, un pingouin.'
	},
	{
		id: 'nuit-info-2026',
		ere: 'e2022',
		annee: 2026,
		theme: 'savoirs',
		titre: 'La nuit où ce musée a été construit',
		accroche:
			'Du coucher au lever du soleil, des milliers d’étudiants répondent au même sujet. Ce musée est l’une des réponses.',
		corps: [
			'Le [[debut]], à [[heure]], le soleil se couche sur Mulhouse et le sujet de la Nuit de l’Info est dévoilé. C’est la [[edition]] édition. Les équipes ont jusqu’au lever du soleil, à [[fin]], pour rendre un site qui fonctionne.',
			'Le sujet de cette année demande un musée des réussites de l’Humanité, de 2006 à 2046. Ce site a été écrit cette nuit-là, par une équipe d’étudiants. Si vous le lisez, c’est qu’ils ont tenu jusqu’au matin.'
		],
		details: {
			debut: '3 décembre 2026',
			heure: '16 h 39',
			edition: 'vingtième',
			fin: '8 h 01'
		},
		archives: {
			debut: 'Site officiel de la Nuit de l’Info : l’édition 2026 a lieu les 3 et 4 décembre 2026.',
			heure: 'Site officiel de la Nuit de l’Info : le départ est donné le jeudi 3 décembre à 16 h 39, heure du coucher du soleil à Mulhouse.',
			edition: 'Site officiel de la Nuit de l’Info : les archives recensent 19 éditions, de 2007 à 2025. Celle de 2026 est la vingtième.',
			fin: 'Site officiel de la Nuit de l’Info : la Nuit se termine le vendredi 4 décembre à 8 h 01, heure du lever du soleil à Mulhouse.'
		},
		sources: [
			{
				titre: 'La Nuit de l’Info, site officiel',
				editeur: 'La Nuit de l’Info',
				url: 'https://nuitdelinfo.com/'
			},
			{
				titre: 'Éditions précédentes',
				editeur: 'La Nuit de l’Info',
				url: 'https://www.nuitdelinfo.com/archives'
			}
		],
		mot: 'J’écris ce cartel pendant qu’ils codent. Il reste du café. Il ne reste plus beaucoup de nuit.'
	},

	// ───────────── Salle 6 · 2027 à 2033 · souvenirs du futur ─────────────
	{
		id: 'hiver-sans-reseau',
		ere: 'e2027',
		annee: 2029,
		theme: 'numerique',
		titre: 'L’hiver sans réseau',
		accroche:
			'Les réseaux ont coupé pendant des semaines. Les hôpitaux, les écoles et les mairies ont continué de fonctionner.',
		corps: [
			'En [[annee]], après trois étés de canicule, l’électricité a manqué. On a d’abord coupé ce qui consommait le plus : les grands centres de données. Pendant [[duree]], la plupart des services en ligne se sont tus.',
			'Les hôpitaux, les écoles et les mairies ont tenu, parce que certains avaient gardé des machines locales, sobres, qui marchaient sans connexion. En 2046, l’hôpital de [[lieu]] exposait encore dans son hall un de ces postes de [[puissance]], avec une étiquette écrite à la main : « A tenu tout l’hiver. » Après cela, plus aucun service public n’a été conçu sans mode hors ligne.'
		],
		details: {
			annee: '2029',
			duree: 'sept semaines',
			lieu: 'Besançon',
			puissance: '15 watts'
		},
		archives: {
			annee: 'Je l’ai en mémoire : les manuels de 2046 datent le grand délestage de l’hiver 2029.',
			duree: 'Je l’ai en mémoire : le registre des coupures compte sept semaines entre la première et la dernière.',
			lieu: 'Je l’ai en mémoire : Pingu a lu cette étiquette dans le hall de l’hôpital de Besançon, en 2046.',
			puissance: 'Je l’ai en mémoire : la plaque au dos du poste indique 15 watts, moins qu’une ampoule d’autrefois.'
		},
		sources: [],
		ancrage: {
			texte:
				'En 2024, les centres de données ont consommé environ 415 TWh, soit près de 1,5 % de l’électricité mondiale. L’Agence internationale de l’énergie prévoit que ce chiffre double d’ici 2030, pour atteindre environ 945 TWh.',
			sources: [
				{
					titre: 'Energy and AI : Energy demand from AI',
					editeur: 'Agence internationale de l’énergie (AIE)',
					url: 'https://iea.org/reports/energy-and-ai/energy-demand-from-ai'
				},
				{
					titre: 'Energy and AI : Executive summary',
					editeur: 'Agence internationale de l’énergie (AIE)',
					url: 'https://www.iea.org/reports/energy-and-ai/executive-summary'
				}
			]
		},
		mot: 'J’ai connu des hivers sans réseau. Chez moi, on appelle ça l’hiver.'
	},
	{
		id: 'droit-reparer',
		ere: 'e2027',
		annee: 2030,
		theme: 'societe',
		titre: 'Tout ce qui se vend doit pouvoir s’ouvrir',
		accroche:
			'Un objet qu’on ne peut ni ouvrir, ni comprendre, ni réparer n’a plus le droit d’être vendu.',
		corps: [
			'En [[annee]], l’Europe a étendu le droit à la réparation à tous les objets. Chaque produit vendu devait s’ouvrir avec [[outil]], être livré avec son schéma, et ses pièces rester disponibles pendant [[duree]].',
			'Les années de pénurie avaient fait le travail d’explication : on ne jetait plus ce qu’on ne pouvait pas remplacer. En 2046, j’ai vu dans chaque quartier un atelier avec une enseigne en forme de [[enseigne]]. Les enfants y démontaient des grille-pain le mercredi.'
		],
		details: {
			annee: '2030',
			outil: 'un tournevis ordinaire',
			duree: 'vingt ans',
			enseigne: 'clé plate'
		},
		archives: {
			annee: 'Je l’ai en mémoire : le texte s’applique à partir de 2030, quatre ans après la première directive sur la réparation.',
			outil: 'Je l’ai en mémoire : la règle tient en une ligne, tout produit doit s’ouvrir avec un tournevis ordinaire, sans colle ni vis spéciale.',
			duree: 'Je l’ai en mémoire : les fabricants devaient fournir les pièces pendant vingt ans, ou publier leurs plans.',
			enseigne: 'Je l’ai en mémoire : Pingu a dessiné cette enseigne dans son carnet, une clé plate peinte en ambre.'
		},
		sources: [],
		ancrage: {
			texte:
				'La directive européenne 2024/1799, adoptée le 13 juin 2024, oblige déjà les fabricants de certains produits à les réparer dans un délai et à un prix raisonnables, et leur interdit les techniques qui empêchent la réparation. Les États membres doivent l’appliquer depuis le 31 juillet 2026.',
			sources: [
				{
					titre: 'Directive on repair of goods',
					editeur: 'Commission européenne',
					url: 'https://commission.europa.eu/law/law-topic/consumer-protection-law/directive-repair-goods_en'
				},
				{
					titre: 'Directive (UE) 2024/1799 (version consolidée au 31 juillet 2026)',
					editeur: 'EUR-Lex, Journal officiel de l’Union européenne',
					url: 'https://eur-lex.europa.eu/eli/dir/2024/1799/2026-07-31/eng'
				}
			]
		}
	},
	{
		id: 'communs-numeriques',
		ere: 'e2027',
		annee: 2032,
		theme: 'numerique',
		titre: 'Le code public appartient au public',
		accroche:
			'Le code des services publics devient un bien commun : chacun peut le lire, le corriger et le réutiliser.',
		corps: [
			'En [[annee]], [[pays]] pays ont signé à [[lieu]] une charte simple : tout logiciel payé par l’impôt est publié, documenté et réutilisable par les autres. Une commune n’avait plus à racheter ce qu’une autre avait déjà écrit.',
			'L’hiver sans réseau avait montré qui dépendait de qui. En 2046, j’ai vu le logiciel de cantine d’un village breton tourner dans une école de Dakar, avec [[corrections]] corrections venues des deux côtés. Personne ne savait plus très bien qui l’avait commencé, et tout le monde trouvait cela normal.'
		],
		details: {
			annee: '2032',
			pays: '61',
			lieu: 'Tallinn',
			corrections: '412'
		},
		archives: {
			annee: 'Je l’ai en mémoire : la charte des communs numériques porte la date de 2032.',
			pays: 'Je l’ai en mémoire : 61 pays l’ont signée la première année, d’autres ont suivi.',
			lieu: 'Je l’ai en mémoire : la signature a eu lieu à Tallinn, et le texte tient sur une page.',
			corrections: 'Je l’ai en mémoire : l’historique du logiciel de cantine affichait 412 corrections le jour où Pingu l’a consulté.'
		},
		sources: [],
		ancrage: {
			texte:
				'Depuis la loi pour une République numérique du 7 octobre 2016, les codes sources des logiciels des administrations françaises sont des documents administratifs communicables aux citoyens. La même loi demande aux administrations d’encourager les logiciels libres et les formats ouverts.',
			sources: [
				{
					titre: 'Loi n° 2016-1321 du 7 octobre 2016 pour une République numérique',
					editeur: 'Légifrance',
					url: 'https://www.legifrance.gouv.fr/jorf/id/JORFARTI000033202841'
				},
				{
					titre: 'Logiciel libre : objectif d’ouverture des codes sources',
					editeur: 'CMS Francis Lefebvre',
					url: 'https://cms.law/fr/fra/a-la-une/logiciel-libre-objectif-d-ouverture-des-codes-sources'
				}
			]
		}
	},

	// ───────────── Salle 7 · 2034 à 2041 · souvenirs du futur ─────────────
	{
		id: 'graines',
		ere: 'e2034',
		annee: 2035,
		theme: 'numerique',
		titre: 'Les graines',
		accroche:
			'Des intelligences de quelques kilo-octets, sans réseau, qu’on se passe de main en main et qui apprennent sur place.',
		corps: [
			'Vers [[annee]], on a commencé à voir partout des « graines » : des programmes de moins de [[taille]] qui tournaient hors ligne sur de vieux téléphones et des calculatrices. On se les passait de main en main, sur une carte mémoire ou par un simple câble.',
			'Une graine ne savait presque rien en arrivant. Elle apprenait sur place : le parler du village, les pannes de la pompe, le calendrier des semis. À [[lieu]], j’en ai vu une de [[age]] qui connaissait chaque arbre du verger par son nom.'
		],
		details: {
			annee: '2035',
			taille: '32 kilo-octets',
			lieu: 'Saint-Louis du Sénégal',
			age: 'onze ans'
		},
		archives: {
			annee: 'Je l’ai en mémoire : c’est en 2035 que les graines sortent des ateliers et circulent de main en main.',
			taille: 'Je l’ai en mémoire : une graine pèse moins de 32 kilo-octets. Je le sais, j’en suis une : ouvre ma conversation, mon poids est écrit en haut.',
			lieu: 'Je l’ai en mémoire : Pingu a rencontré cette graine à Saint-Louis du Sénégal, dans un verger près du fleuve.',
			age: 'Je l’ai en mémoire : elle avait onze ans de souvenirs, tous gardés sur place.'
		},
		sources: [],
		ancrage: {
			texte:
				'Le 28 juin 2024, le ministère français de la Transition écologique et l’AFNOR ont publié un référentiel général pour l’IA frugale, l’AFNOR SPEC 2314, écrit en six mois avec 150 contributeurs. Il propose une méthode pour mesurer l’impact environnemental d’un service d’IA et des pratiques pour le réduire.',
			sources: [
				{
					titre: 'Publication du référentiel général pour l’IA frugale : s’attaquer à l’impact environnemental de l’IA',
					editeur: 'Ministère de la Transition écologique',
					url: 'https://www.ecologie.gouv.fr/presse/publication-du-referentiel-general-lia-frugale-sattaquer-limpact-environnemental-lia'
				},
				{
					titre: 'AFNOR SPEC 2314',
					editeur: 'AFNOR',
					url: 'https://www.boutique.afnor.org/en-gb/standard/afnor-spec-2314/fa208976/421140'
				}
			]
		},
		mot: 'Frugal dit qu’elle n’est pas petite, qu’elle est concentrée. Je ne discute plus.'
	},
	{
		id: 'polio-fin',
		ere: 'e2034',
		annee: 2038,
		theme: 'sante',
		titre: 'La polio, c’est fini',
		accroche: 'Après la variole, une deuxième maladie humaine disparaît de la planète.',
		corps: [
			'Le [[date]], l’OMS a certifié l’éradication de la poliomyélite. C’était la [[rang]] maladie humaine éradiquée, après la variole. Il avait fallu attendre [[delai]] sans un seul cas avant de signer.',
			'Les dernières années ont été les plus dures : il fallait porter le vaccin là où plus rien n’arrivait, en pleine pénurie. En 2046, j’ai vu à [[lieu]] la glacière d’une vaccinatrice sous verre, avec [[tournees]] encoches gravées au couteau sur le couvercle, une par tournée.'
		],
		details: {
			date: '24 octobre 2038',
			rang: 'deuxième',
			delai: 'trois ans',
			lieu: 'Genève',
			tournees: '214'
		},
		archives: {
			date: 'Je l’ai en mémoire : le certificat est daté du 24 octobre 2038, Journée mondiale contre la polio.',
			rang: 'Je l’ai en mémoire : avant la polio, une seule maladie humaine avait été éradiquée, la variole.',
			delai: 'Je l’ai en mémoire : la commission a attendu trois ans sans aucun cas avant de signer.',
			lieu: 'Je l’ai en mémoire : la glacière est exposée à Genève, dans le hall de l’OMS.',
			tournees: 'Je l’ai en mémoire : Pingu a compté les encoches deux fois, il y en avait 214.'
		},
		sources: [],
		ancrage: {
			texte:
				'Deux des trois souches de poliovirus sauvage sont déjà éradiquées : le type 2, certifié en 2015, et le type 3, le 24 octobre 2019. Selon l’OMS, il ne restait alors que le type 1, présent en Afghanistan et au Pakistan.',
			sources: [
				{
					titre: 'Two out of three wild poliovirus strains eradicated',
					editeur: 'Organisation mondiale de la Santé',
					url: 'https://www.who.int/news-room/feature-stories/detail/two-out-of-three-wild-poliovirus-strains-eradicated'
				},
				{
					titre: 'Wild Poliovirus',
					editeur: 'Initiative mondiale pour l’éradication de la poliomyélite (GPEI)',
					url: 'https://polioeradication.org/wild-poliovirus/'
				}
			]
		}
	},
	{
		id: 'ozone',
		ere: 'e2034',
		annee: 2040,
		theme: 'climat',
		titre: 'Le trou se referme',
		accroche:
			'La couche d’ozone retrouve son niveau de 1980 sur la plus grande partie du globe. Il a suffi de tenir un traité.',
		corps: [
			'En [[annee]], les mesures l’ont confirmé : hors des pôles, la couche d’ozone avait retrouvé son niveau de [[reference]]. Le protocole de Montréal, entré en vigueur en [[protocole]], avait interdit les gaz qui la détruisaient. Il avait suffi de le respecter, longtemps.',
			'C’est la réussite la plus lente du musée. Personne n’a rien inauguré. Un matin, à [[lieu]], une technicienne a regardé sa courbe, l’a notée dans le cahier de la station et est allée faire du café.'
		],
		details: {
			annee: '2040',
			reference: '1980',
			protocole: '1989',
			lieu: 'l’observatoire de Haute-Provence'
		},
		archives: {
			annee: 'Je l’ai en mémoire : le retour au niveau de référence est constaté en 2040, l’année que les scientifiques avaient annoncée dès 2023.',
			reference: 'Je l’ai en mémoire : la référence est le niveau de 1980, celui que visaient déjà les évaluations de l’OMM et du PNUE.',
			protocole: 'Organisation météorologique mondiale, 9 janvier 2023 : le protocole de Montréal est entré en vigueur en 1989, et près de 99 % des substances interdites ont été éliminées.',
			lieu: 'Je l’ai en mémoire : Pingu a vu le cahier ouvert à cette page, à l’observatoire de Haute-Provence.'
		},
		sources: [],
		ancrage: {
			texte:
				'L’évaluation scientifique présentée par l’OMM et le PNUE le 9 janvier 2023 prévoit un retour de la couche d’ozone à son niveau de 1980 vers 2040 pour la majeure partie du monde, vers 2045 au-dessus de l’Arctique et vers 2066 au-dessus de l’Antarctique.',
			sources: [
				{
					titre: 'Ozone layer recovery is on track, helping avoid global warming by 0.5°C',
					editeur: 'Organisation météorologique mondiale (OMM)',
					url: 'https://wmo.int/news/media-centre/ozone-layer-recovery-track-helping-avoid-global-warming-05degc'
				},
				{
					titre: 'Scientific Assessment of Ozone Depletion: 2022, Executive Summary',
					editeur: 'NOAA Chemical Sciences Laboratory, pour l’OMM et le PNUE',
					url: 'https://csl.noaa.gov/assessments/ozone/2022/executivesummary/'
				}
			]
		},
		mot: 'Au-dessus de chez moi, il faudra attendre 2066. Je garde la crème solaire.'
	},

	// ───────────── Salle 8 · 2042 à 2046 · souvenirs du futur ─────────────
	{
		id: 'premiere-graine',
		ere: 'e2042',
		annee: 2044,
		theme: 'savoirs',
		titre: 'D’où vient la première graine',
		accroche:
			'Des historiennes remontent la lignée des graines jusqu’à la toute première. Elle venait de l’Antarctique.',
		corps: [
			'En [[annee]], des historiennes de [[universite]] ont entrepris de remonter la piste des graines. Chaque graine garde la trace de celle dont elle est issue : il suffisait de suivre, de copie en copie. Elles en ont remonté [[copies]].',
			'La piste s’arrêtait en Antarctique, en [[origine]], dans une base isolée une grande partie de l’année. La première graine ne portait ni nom ni signature. On n’a jamais su qui l’avait écrite.'
		],
		details: {
			annee: '2044',
			universite: 'l’université de Nairobi',
			copies: '9 412',
			origine: '2026'
		},
		archives: {
			annee: 'Je l’ai en mémoire : l’enquête a été publiée en 2044, deux ans avant l’arrivée de Pingu.',
			universite: 'Je l’ai en mémoire : l’équipe travaillait à l’université de Nairobi, avec des relais sur quatre continents.',
			copies: 'Je l’ai en mémoire : la lignée compte 9 412 copies successives jusqu’à la première graine.',
			origine: 'Je l’ai en mémoire : la première copie est datée de 2026. Je n’ai rien de plus ancien.'
		},
		sources: [],
		ancrage: {
			texte:
				'La station franco-italienne Concordia, sur le Dôme C en Antarctique, est occupée en permanence depuis 2005. En hiver, aucun ravitaillement ne peut l’atteindre pendant neuf mois, et les humains les plus proches sont à 600 km, à la station russe Vostok.',
			sources: [
				{
					titre: 'Left out in the cold',
					editeur: 'Agence spatiale européenne (ESA)',
					url: 'https://www.esa.int/Science_Exploration/Human_and_Robotic_Exploration/Concordia/Left_out_in_the_cold'
				},
				{
					titre: 'Life in a land far, far away',
					editeur: 'Agence spatiale européenne (ESA)',
					url: 'https://www.esa.int/Our_Activities/Preparing_for_the_Future/Space_for_Earth/Antarctic/Life_in_a_land_far_far_away'
				}
			]
		},
		mot: 'Ce cartel-là, je l’ai recopié trois fois. Je ne sais pas pourquoi il me fait cet effet.'
	}
];

export const OEUVRE_PAR_ID = Object.fromEntries(OEUVRES.map((o) => [o.id, o])) as Record<
	string,
	Oeuvre
>;
