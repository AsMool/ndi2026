<script lang="ts">
	// Le musée entier : le mur, le couloir, et les trois repères qui ne changent jamais d'époque
	// (le rail du temps, Frugal en bas à droite, Pingu sur la page).
	import { basculerJeu, basculerLoupe } from '../commandes';
	import { enquete } from '../enquete.svelte';
	import { visite } from '../etat.svelte';
	import Barre from '../hud/Barre.svelte';
	import Menu from '../hud/Menu.svelte';
	import Rail from '../hud/Rail.svelte';
	import Compagnon from './Compagnon.svelte';
	import Couloir from './Couloir.svelte';
	import Fond from './Fond.svelte';
	import Guide from './Guide.svelte';

	let ere = $state(0);

	function clavier(e: KeyboardEvent) {
		if (visite.phase !== 'musee' || e.ctrlKey || e.metaKey || e.altKey) return;
		const cible = e.target as HTMLElement | null;
		if (cible?.closest('input, textarea, select, [contenteditable]')) return;
		const touche = e.key.toLowerCase();
		if (touche === 'l') basculerLoupe();
		else if (touche === 'j') basculerJeu();
		else if (touche === 'escape' && visite.loupe && !visite.jeu && !visite.menu && !visite.panneau) basculerLoupe(false);
	}
</script>

<svelte:window onkeydown={clavier} />

<Fond {ere} />
<Barre />
<Rail />
<main id="contenu">
	<Couloir onposition={(e) => (ere = e)} ondemande={(q) => enquete.demander(q)} onjouer={() => basculerJeu(true)} />
</main>
<Compagnon />
<Guide />
<Menu />
