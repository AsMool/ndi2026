// Les gestes du visiteur, au même endroit : la barre, le menu, le clavier et la page appellent ces fonctions.
import { enquete } from './enquete.svelte';
import { visite } from './etat.svelte';
import { son } from './son/moteur';

let loupeExpliquee = false;

export async function basculerSon() {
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
		visite.jeu = false;
		if (!loupeExpliquee) {
			loupeExpliquee = true;
			enquete.dire(
				'Loupe sortie. Les détails que je peux vérifier sont soulignés. Clique sur celui qui cloche.',
				'ecoute'
			);
		}
	}
}

export function basculerJeu(valeur = !visite.jeu) {
	if (valeur === visite.jeu) return;
	visite.jeu = valeur;
	if (valeur) {
		visite.loupe = false;
		visite.panneau = false;
		visite.menu = false;
	}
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
export function allerA(cible: string) {
	const el = document.getElementById(cible.replace(/^#/, ''));
	if (!el) return;
	visite.menu = false;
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
