import { ANOMALIES, ANOMALIE_PAR_ERE } from './donnees/anomalies';
import { visite } from './etat.svelte';
import type { Anomalie, EreId, ExpressionFrugal, Humeur, Source } from './types';

/** Ce que Frugal vient de dire de sa propre initiative. Le guide l'affiche en bulle. */
export interface Parole {
	n: number;
	texte: string;
	expression: ExpressionFrugal;
	sources?: Source[];
}

class Enquete {
	parole = $state<Parole | null>(null);
	/** Niveau d'indice déjà donné pour chaque souvenir. */
	niveaux = $state<Record<string, number>>({});
	/** La comète change de nom à chaque retour dans la salle. */
	bascule = $state(true);
	/** Dernier souvenir réparé, pour déclencher les effets (onde, son, Pingu). */
	dernierRepare = $state<{ n: number; anomalie: Anomalie } | null>(null);
	/** Élément à faire clignoter après le troisième indice. */
	montre = $state<string | null>(null);
	/** Œuvre qui grésille parce que Pingu vient de s'y poser. */
	gresille = $state<string | null>(null);
	private dejaGresille = new Set<string>();
	/** Question posée à Frugal depuis la page (champ de la salle 5, liens). Le guide l'envoie au panneau. */
	demande = $state<{ n: number; texte: string } | null>(null);
	private n = 0;
	private minuterie: ReturnType<typeof setTimeout> | undefined;
	private minuterieHumeur: ReturnType<typeof setTimeout> | undefined;

	dire(texte: string, expression: ExpressionFrugal = 'parle', sources?: Source[]) {
		this.parole = { n: ++this.n, texte, expression, sources };
	}

	/** Pose une question à Frugal comme si le visiteur l'avait tapée dans le panneau. */
	demander(texte: string) {
		this.demande = { n: ++this.n, texte };
	}

	/** Donne à Pingu une humeur pour un moment, puis le laisse reprendre la sienne. */
	emouvoir(h: Humeur, ms = 2600) {
		visite.humeurForcee = h;
		clearTimeout(this.minuterieHumeur);
		this.minuterieHumeur = setTimeout(() => (visite.humeurForcee = null), ms);
	}

	active(ere: EreId): Anomalie | null {
		const a = ANOMALIE_PAR_ERE[ere];
		return a && !visite.estRepare(a.id) ? a : null;
	}

	/** Texte abîmé à afficher pour ce détail, ou null s'il est intact. */
	abime(oeuvre: string, cle: string): string | null {
		for (const a of ANOMALIES) {
			if (a.oeuvre !== oeuvre || a.detail !== cle || visite.estRepare(a.id)) continue;
			if (a.type === 'changeante') return this.bascule ? (a.faux ?? null) : null;
			return a.faux ?? null;
		}
		return null;
	}

	estActive(id: string) {
		return !visite.estRepare(id);
	}

	/** Le visiteur a désigné le bon endroit. */
	reparer(a: Anomalie) {
		if (!visite.reparer(a.id)) return;
		this.dernierRepare = { n: ++this.n, anomalie: a };
		this.montre = null;
		this.dire(a.verdict, 'content');
		this.emouvoir(visite.repares.length >= ANOMALIES.length ? 'emu' : 'fier', 3600);
	}

	indice(ere: EreId) {
		const a = this.active(ere);
		if (!a) {
			const reste = ANOMALIES.find((x) => !visite.estRepare(x.id));
			this.dire(
				reste
					? 'Cette salle est réparée. Il reste des souvenirs abîmés ailleurs : regarde le rail du temps, les points creux.'
					: 'Tout est réparé. Va jusqu’au bout du couloir.',
				'content'
			);
			return;
		}
		const niveau = Math.min(2, this.niveaux[a.id] ?? 0);
		this.niveaux = { ...this.niveaux, [a.id]: niveau + 1 };
		this.dire(a.indices[niveau], 'reflechit');
		if (niveau === 2) {
			this.montre = a.id;
			clearTimeout(this.minuterie);
			this.minuterie = setTimeout(() => (this.montre = null), 6000);
		}
	}

	/** Pingu s'est posé sur une œuvre : si elle est abîmée, elle grésille. */
	poser(oeuvre: string, ere: EreId) {
		const a = this.active(ere);
		if (!a) return false;
		const touche = a.oeuvre ? a.oeuvre === oeuvre : true;
		if (!touche) return false;
		// Une seule fois par souvenir : le grésillement en boucle fatiguait les yeux.
		const cible = a.oeuvre || `salle-${ere}`;
		if (this.dejaGresille.has(cible)) return false;
		this.dejaGresille.add(cible);
		this.gresille = cible;
		setTimeout(() => (this.gresille = null), 900);
		return true;
	}
}

export const enquete = new Enquete();
