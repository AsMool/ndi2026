/** Vrai tant que la porte de 2006 n'a pas atteint le milieu de l'écran : on est encore sur le seuil. */
export function surLeSeuil(): boolean {
	const porte = document.getElementById('salle-1');
	return !porte || porte.getBoundingClientRect().top > innerHeight / 2;
}

/** Un clic simple, sans touche de modification : sinon on laisse le lien s'ouvrir comme un lien. */
export function clicSimple(e: MouseEvent): boolean {
	return e.button === 0 && !(e.metaKey || e.ctrlKey || e.shiftKey || e.altKey);
}
