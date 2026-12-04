import type { EreId, Humeur, StadeFrugal } from './types';

const CLE = 'memoire-vive:v1';

type Phase = 'terminal' | 'voyage' | 'musee';

interface Sauvegarde {
	saisie: string;
	repares: string[];
	introVue: boolean;
	poissons: string[];
	son: boolean;
	/** Le visiteur a lui-même coupé ou activé le son : son choix l'emporte sur le son par défaut. */
	sonChoisi?: boolean;
	calme: boolean;
	revele?: boolean;
}

/** État global de la visite. Une seule instance, partagée par tous les composants. */
class Visite {
	phase = $state<Phase>('terminal');
	/** Ce que le visiteur a tapé dans le terminal. On le lui rend à la fin. */
	saisie = $state('');
	introVue = $state(false);
	/** Identifiants des souvenirs réparés. */
	repares = $state<string[]>([]);
	/** Salle visible à l'écran. */
	ere = $state<EreId>('e2006');
	/** Avancement dans le couloir, de 0 (2006) à 1 (2046). */
	avance = $state(0);
	/** Le visiteur pilote Pingu. */
	jeu = $state(false);
	/** La loupe d'enquête est sortie. */
	loupe = $state(false);
	/** Activé par défaut : le contexte audio démarre au premier geste du visiteur. */
	son = $state(true);
	sonChoisi = false;
	/** Version calme : demandée par le système ou par le visiteur. */
	calme = $state(false);
	horsLigne = $state(false);
	/** Poissons ramassés en jeu (identifiants). */
	poissons = $state<string[]>([]);
	/** Humeur que le récit impose à Pingu (null : il décide seul). */
	humeurForcee = $state<Humeur | null>(null);
	revele = $state(false);
	/** Le couloir en 3D est affiché (sinon : la page à lire). */
	galerie = $state(false);
	/** Demande de déplacement dans le couloir 3D : n change à chaque demande. */
	cible3d = $state<{ n: number; salle: number } | null>(null);
	/** La révélation se joue devant le portrait : le reste du musée se tait. */
	scene = $state(false);
	/** Le panneau de conversation de Frugal est ouvert. */
	panneau = $state(false);
	/** Le menu (salles, défis, réglages) est ouvert. */
	menu = $state(false);

	stade = $derived<StadeFrugal>(Math.min(4, Math.floor(this.repares.length / 2)) as StadeFrugal);

	charger() {
		if (typeof localStorage === 'undefined') return;
		try {
			const brut = localStorage.getItem(CLE);
			if (!brut) return;
			const s = JSON.parse(brut) as Partial<Sauvegarde>;
			this.saisie = s.saisie ?? '';
			this.repares = s.repares ?? [];
			this.introVue = s.introVue ?? false;
			this.poissons = s.poissons ?? [];
			this.sonChoisi = s.sonChoisi ?? false;
			this.son = this.sonChoisi ? (s.son ?? true) : true;
			this.calme = s.calme ?? false;
			this.revele = s.revele ?? false;
		} catch {
			/* sauvegarde illisible : on repart de zéro */
		}
	}

	sauver() {
		if (typeof localStorage === 'undefined') return;
		const s: Sauvegarde = {
			saisie: this.saisie,
			repares: this.repares,
			introVue: this.introVue,
			poissons: this.poissons,
			son: this.son,
			sonChoisi: this.sonChoisi,
			calme: this.calme,
			revele: this.revele
		};
		try {
			localStorage.setItem(CLE, JSON.stringify(s));
		} catch {
			/* stockage plein ou interdit : la visite continue sans sauvegarde */
		}
	}

	reparer(id: string) {
		if (this.repares.includes(id)) return false;
		this.repares = [...this.repares, id];
		this.sauver();
		return true;
	}

	estRepare(id: string) {
		return this.repares.includes(id);
	}

	recommencer() {
		this.saisie = '';
		this.repares = [];
		this.introVue = false;
		this.poissons = [];
		this.revele = false;
		this.scene = false;
		this.galerie = false;
		this.jeu = false;
		this.loupe = false;
		this.panneau = false;
		this.menu = false;
		this.phase = 'terminal';
		this.sauver();
	}
}

export const visite = new Visite();
