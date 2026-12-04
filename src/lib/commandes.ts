// Les gestes du visiteur, au même endroit : la barre, le menu, le clavier et la page appellent ces fonctions.
import { enquete } from './enquete.svelte';
import { visite } from './etat.svelte';
import { son } from './son/moteur';

let loupeExpliquee = false;

export async function basculerSon() {
	visite.sonChoisi = true;
	if (visite.son) {
		visite.son = false;
		son.couper();
	} else {
		await son.activer();
		visite.son = true;
		son.ambiance(visite.revele ? 'aube' : visite.ere);
	}
	visite.sauver();
}

export function basculerLoupe(valeur = !visite.loupe) {
	if (valeur === visite.loupe) return;
	visite.loupe = valeur;
	son.jouer(valeur ? 'ouvre' : 'ferme');
	if (valeur) {
		// La loupe s'utilise sur les fiches, dans la page comme dans le monde 3D.
		visite.jeu = false;
		if (!loupeExpliquee) {
			loupeExpliquee = true;
			enquete.dire(
				visite.galerie
					? 'Loupe sortie. Ouvre un souvenir : les détails que je peux vérifier y sont soulignés. Clique sur celui qui cloche.'
					: 'Loupe sortie. Les détails que je peux vérifier sont soulignés. Clique sur celui qui cloche.',
				'ecoute'
			);
		}
	}
}

export function basculerJeu(valeur = !visite.jeu) {
	if (valeur === visite.jeu) return;
	visite.jeu = valeur;
	if (valeur) {
		visite.galerie = false;
		visite.loupe = false;
		visite.panneau = false;
		visite.menu = false;
	}
}

/** Passe du couloir 3D à la page à lire, et retour. */
export function basculerGalerie(valeur = !visite.galerie) {
	if (valeur) {
		visite.jeu = false;
		visite.loupe = false;
		visite.menu = false;
	}
	visite.galerie = valeur;
}

export function basculerCalme() {
	visite.calme = !visite.calme;
	visite.sauver();
}

export function ouvrirFrugal() {
	visite.jeu = false;
	visite.menu = false;
	visite.panneau = true;
}

/** Amène une salle (1 à 8) ou un élément à l'écran, sans animation en version calme. */
let demandes3d = 0;

export function allerA(cible: string) {
	const el = document.getElementById(cible.replace(/^#/, ''));
	if (!el) return;
	visite.menu = false;
	// Dans le couloir 3D, demander une salle déplace la caméra. Toute autre cible ramène à la page à lire.
	const salle = /^#?salle-(\d)$/.exec(cible);
	if (visite.galerie && salle) {
		visite.cible3d = { n: ++demandes3d, salle: Number(salle[1]) };
		return;
	}
	visite.galerie = false;
	el.scrollIntoView({ behavior: visite.calme ? 'auto' : 'smooth', block: 'start' });
	// Le focus suit, pour que le clavier et les lecteurs d'écran arrivent au même endroit.
	const titre = el.querySelector<HTMLElement>('h1, h2, h3') ?? el;
	if (!titre.hasAttribute('tabindex')) titre.setAttribute('tabindex', '-1');
	titre.focus({ preventScroll: true });
}

export function revoirIntro() {
	visite.jeu = false;
	visite.loupe = false;
	visite.panneau = false;
	visite.menu = false;
	visite.phase = 'terminal';
	scrollTo(0, 0);
}

export function recommencer() {
	son.ambiance('silence');
	visite.recommencer();
	enquete.niveaux = {};
	scrollTo(0, 0);
}
