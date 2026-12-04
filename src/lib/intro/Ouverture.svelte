<script lang="ts">
	import { onMount, tick } from 'svelte';
	import { abonner, attendre } from '../horloge';
	import { visite } from '../etat.svelte';
	import { son } from '../son/moteur';
	import { creerScene, type Scene } from '../gl/scene';
	import Pingu from '../pingu/Pingu.svelte';
	import Frugal from '../frugal/Frugal.svelte';
	import Obscure from '../frugal/Obscure.svelte';
	import type { Humeur, ActionPingu } from '../types';

	interface Props {
		onfini: () => void;
	}
	let { onfini }: Props = $props();

	type Etape = 'base' | 'envoi' | 'tunnel' | 'rencontre' | 'retour';
	let etape = $state<Etape>('base');
	let saisie = $state('');
	let lignesTerminal = $state<string[]>([]);
	let panique = $state(false);
	let aspire = $state(false);
	let eclair = $state<'' | 'ambre' | 'blanc'>('');
	let annee = $state(2026);
	let presence = $state(0);
	let graine = $state<'cachee' | 'haut' | 'bas'>('cachee');
	let replique = $state<{ qui: 'obscure' | 'recit'; texte: string; fort?: boolean } | null>(null);
	let affiche = $state(0);
	let peutSuivre = $state(false);
	let humeur = $state<Humeur>('ennui');
	let action = $state<ActionPingu>('repos');
	let regard = $state({ x: -0.8, y: 0.1 });
	let pinguTombe = $state(false);
	let frugalSort = $state(false);
	let pret = $state(false);
	let autoTape = $state(false);

	let champ: HTMLInputElement;
	let toileAurore: HTMLCanvasElement;
	let toileTunnel: HTMLCanvasElement;
	let aurore: Scene | null = null;
	let tunnel: Scene | null = null;
	let annule = false;
	let suivant: (() => void) | null = null;
	let dernierAppui = 0;

	const calme = $derived(visite.calme);
	const TOUCHES = 'azertyuiopqsdfghjklmwxcvbn';

	/** Anime une valeur de 0 à 1 sur la durée donnée. En version calme, saute à la fin. */
	function animer(ms: number, f: (t: number) => void, courbe = (t: number) => t) {
		return new Promise<void>((fin) => {
			if (calme || annule) {
				f(1);
				fin();
				return;
			}
			let ecoule = 0;
			const arret = abonner((dt) => {
				ecoule += dt * 1000;
				const t = Math.min(1, ecoule / ms);
				f(courbe(t));
				if (t >= 1 || annule) {
					arret();
					fin();
				}
			});
		});
	}
	const douce = (t: number) => t * t * (3 - 2 * t);
	const entre = (t: number) => t * t * t;

	/** Attend, ou repart tout de suite si le visiteur demande la suite. */
	function pause(ms: number) {
		return new Promise<void>((fin) => {
			const id = setTimeout(fini, ms);
			function fini() {
				clearTimeout(id);
				suivant = null;
				fin();
			}
			suivant = fini;
		});
	}

	async function dire(qui: 'obscure' | 'recit', texte: string, tenue = 1600, fort = false) {
		if (annule) return;
		replique = { qui, texte, fort };
		affiche = 0;
		peutSuivre = true;
		if (calme) {
			affiche = texte.length;
		} else {
			const pas = qui === 'obscure' ? 62 : 22;
			let coupe = false;
			suivant = () => (coupe = true);
			for (let i = 1; i <= texte.length && !annule && !coupe; i++) {
				affiche = i;
				const c = texte[i - 1];
				if (qui === 'obscure' && c !== ' ') son.voixObscure(c);
				await attendre(/[.,;:?!]/.test(c) ? pas * 5 : pas);
			}
			affiche = texte.length;
		}
		await pause(calme ? 60000 : tenue + texte.length * 18);
	}

	function suite() {
		suivant?.();
	}

	function frappe(e: KeyboardEvent) {
		if (etape !== 'base') return;
		autoTape = false;
		dernierAppui = performance.now();
		if (e.key === 'Enter') {
			e.preventDefault();
			envoyer();
			return;
		}
		if (e.key.length === 1 || e.key === 'Backspace') {
			son.jouer('touche');
			if (humeur === 'ennui') humeur = 'curieux';
			action = 'tape';
			regard = { x: -0.9, y: 0.3 };
		}
	}

	async function pinguTapeSeul() {
		// Personne ne tape : Pingu s'en charge. L'histoire avance même sans toucher au clavier.
		await attendre(9000);
		while (!annule && etape === 'base' && performance.now() - dernierAppui > 8500) {
			autoTape = true;
			humeur = 'curieux';
			action = 'tape';
			if (saisie.length >= 13) {
				await attendre(1200);
				if (autoTape && etape === 'base') envoyer();
				return;
			}
			saisie += TOUCHES[Math.floor(Math.random() * TOUCHES.length)];
			son.jouer('touche');
			await attendre(140 + Math.random() * 260);
		}
		if (!annule && etape === 'base') pinguTapeSeul();
	}

	async function envoyer() {
		if (etape !== 'base') return;
		if (!saisie.trim()) {
			for (let i = 0; i < 11; i++) saisie += TOUCHES[Math.floor(Math.random() * TOUCHES.length)];
		}
		etape = 'envoi';
		action = 'repos';
		visite.saisie = saisie.trim().slice(0, 60);
		visite.sauver();
		son.jouer('valider');
		lignesTerminal = [`> ${visite.saisie}`];
		await attendre(calme ? 200 : 900);
		lignesTerminal = [...lignesTerminal, `reçu : « ${visite.saisie} »`];
		await attendre(calme ? 200 : 900);
		lignesTerminal = [...lignesTerminal, 'C’est noté.'];
		son.jouer('obscure-note');
		humeur = 'doute';
		await attendre(calme ? 600 : 1700);
		lignesTerminal = [...lignesTerminal, '', 'KERNEL PANIC · horloge système : 2046'];
		humeur = 'surpris';
		son.jouer('glitch');
		await attendre(calme ? 600 : 900);
		if (annule) return;

		// Tout est aspiré dans l'écran.
		aspire = true;
		panique = true;
		humeur = 'panique';
		son.jouer('aspire');
		await animer(2300, (t) => aurore?.regler({ aspiration: t, intensite: 0.7 + t * 0.3 }), entre);
		eclair = 'ambre';
		await attendre(calme ? 100 : 260);
		if (annule) return;
		voyage();
	}

	async function voyage() {
		etape = 'tunnel';
		aurore?.pause();
		await tick();
		tunnel = toileTunnel ? creerScene(toileTunnel, 'tunnel', { calme }) : null;
		tunnel?.regler({ avance: 0, vitesse: 0.3, chaos: 0, fondu: 0 });
		son.ambiance('tunnel', 0.4);
		eclair = '';
		humeur = 'panique';
		action = 'chute';

		await animer(
			6800,
			(t) => {
				const a = t * 0.86;
				tunnel?.regler({ avance: a, vitesse: 0.3 + Math.sin(t * Math.PI) * 0.7 });
				son.regler('avance', a);
				annee = Math.round(2026 + t * 20);
			},
			douce
		);
		annee = 2046;
		humeur = 'etourdi';
		await animer(
			2600,
			(t) => {
				tunnel?.regler({ avance: 0.86 + t * 0.14, vitesse: 0.3 * (1 - t) });
				son.regler('avance', 0.86 + t * 0.14);
			},
			douce
		);
		if (annule) return;
		rencontre();
	}

	async function rencontre() {
		etape = 'rencontre';
		action = 'repos';
		humeur = 'inquiet';
		regard = { x: 0, y: -1 };
		son.ambiance('obscure', 2);
		await animer(2200, (t) => (presence = t * 0.3), douce);
		humeur = 'surpris';
		await dire('obscure', 'Tu as tapé n’importe quoi.', 900);
		son.jouer('obscure-note');
		await dire('obscure', 'C’est noté.', 1400);
		humeur = 'emerveille';
		animer(3600, (t) => (presence = 0.3 + t * 0.7), douce);
		await dire(
			'recit',
			'Autour de lui, 2046. Des années dures sont passées par là. On y vit pourtant bien : avec peu, et intelligemment.',
			2600
		);
		humeur = 'curieux';
		await dire('obscure', 'Tu ne peux pas rester. Le passage ne tient pas.', 1200);
		graine = 'haut';
		await attendre(calme ? 0 : 400);
		graine = 'bas';
		await dire('obscure', 'Emporte ceci.', 1000);
		await dire(
			'recit',
			'Dans sa balise, elle glisse une graine : Frugal, une IA de quelques kilo-octets qui marche sans réseau. Elle grandira.',
			2600
		);
		humeur = 'emu';
		await dire('obscure', 'Montre-leur. S’ils ne rêvent pas de ce futur, il n’arrivera pas.', 3400, true);
		if (annule) return;
		retour();
	}

	async function retour() {
		replique = null;
		peutSuivre = false;
		humeur = 'panique';
		action = 'chute';
		son.jouer('retour');
		son.ambiance('silence', 0.3);
		presence = 0;
		graine = 'cachee';
		await animer(1100, (t) => tunnel?.regler({ avance: 1 - t, chaos: 1, vitesse: 1 }), entre);
		eclair = 'blanc';
		await attendre(calme ? 100 : 320);
		if (annule) return;
		etape = 'retour';
		tunnel?.detruire();
		tunnel = null;
		son.ambiance('banquise', 1.5);
		await tick();
		eclair = '';
		pinguTombe = true;
		action = 'chute';
		await attendre(calme ? 0 : 780);
		action = 'atterrit';
		son.jouer('atterrit');
		humeur = 'etourdi';
		await attendre(calme ? 0 : 320);
		action = 'repos';
		await dire(
			'recit',
			'3 décembre 2026. Pour lui, le voyage a duré quelques minutes. Ici, six mois ont passé, et la Nuit de l’Info commence dans un instant.',
			2000
		);
		action = 'secoue';
		humeur = 'oubli';
		await attendre(calme ? 0 : 900);
		action = 'repos';
		frugalSort = true;
		son.jouer('frugal-note');
		await dire(
			'recit',
			'Ce qu’il a vu s’efface déjà de sa mémoire. Alors il construit un musée, tout de suite, avec Frugal. Vingt ans derrière nous, vingt ans devant.',
			800
		);
		humeur = 'concentre';
		pret = true;
		peutSuivre = false;
	}

	function terminer() {
		annule = true;
		suivant?.();
		son.ambiance('silence', 0.6);
		if (!visite.saisie) visite.saisie = saisie.trim().slice(0, 60);
		visite.introVue = true;
		visite.sauver();
		onfini();
	}

	function basculerSon() {
		if (son.actif) {
			son.couper();
			visite.son = false;
		} else {
			son.activer().then(() => {
				visite.son = true;
				son.ambiance(etape === 'base' ? 'banquise' : etape === 'rencontre' ? 'obscure' : 'silence');
			});
		}
	}

	function pointeur(e: PointerEvent) {
		const x = (e.clientX / innerWidth) * 2 - 1;
		const y = (e.clientY / innerHeight) * 2 - 1;
		aurore?.pointeur(x, y);
		tunnel?.pointeur(x, y);
		if (etape === 'base' && action !== 'tape') regard = { x: x * 0.6 - 0.4, y };
	}

	onMount(() => {
		aurore = creerScene(toileAurore, 'aurore', { calme });
		aurore?.regler({ intensite: 0.7, vent: 0.4, aspiration: 0 });
		dernierAppui = performance.now();
		pinguTapeSeul();
		champ?.focus({ preventScroll: true });
		const relache = setInterval(() => {
			if (etape === 'base' && action === 'tape' && performance.now() - dernierAppui > 500 && !autoTape)
				action = 'repos';
		}, 250);
		return () => {
			annule = true;
			clearInterval(relache);
			aurore?.detruire();
			tunnel?.detruire();
		};
	});

	const texteVisible = $derived(replique ? replique.texte.slice(0, affiche) : '');
</script>

<svelte:window onpointermove={pointeur} />

<section
	class="ouverture etape-{etape}"
	class:aspire
	class:calme
	aria-label="Ouverture : comment Pingu est allé en 2046"
>
	<canvas bind:this={toileAurore} class="toile aurore" aria-hidden="true"></canvas>
	{#if etape === 'tunnel' || etape === 'rencontre'}
		<canvas bind:this={toileTunnel} class="toile tunnel" aria-hidden="true"></canvas>
	{/if}

	<div class="commandes">
		<button class="discret" onclick={basculerSon} aria-pressed={visite.son}>
			Son {visite.son ? 'activé' : 'coupé'}
		</button>
		<button class="discret" onclick={() => (visite.calme = !visite.calme)} aria-pressed={visite.calme}>
			Version calme
		</button>
		<button class="passer" onclick={terminer}>Passer l’intro</button>
	</div>

	{#if etape === 'base' || etape === 'envoi'}
		<div class="base">
			<div class="fenetre" aria-hidden="true"><i></i><i></i><i></i></div>

			<header class="recit-haut">
				<p class="lieu">Antarctique, 21 juin 2026</p>
				<h1>
					Pingu s’ennuie. C’est la nuit polaire, il n’y a pas de réseau, et sur le vieux terminal
					de la base une IA que personne ne connaît attend un message.
				</h1>
			</header>

			<div class="poste">
				<div class="terminal" class:envoi={etape === 'envoi'}>
					<div class="ecran" onclick={() => champ?.focus()} role="presentation">
						<p class="ligne dim">KPS-OS · base antarctique · hivernage, jour 48</p>
						<p class="ligne dim">21 juin 2026, 03 h 12. Dehors : −63 °C.</p>
						<p class="ligne dim">Réseau : aucun. Comme d’habitude.</p>
						<p class="ligne">&nbsp;</p>
						<p class="ligne">Un service inconnu écoute sur le port 2046.</p>
						<p class="ligne">Il attend un message.</p>
						<p class="ligne">&nbsp;</p>
						{#if etape === 'base'}
							<label class="invite">
								<span aria-hidden="true">&gt;&nbsp;</span>
								<span class="hors-ecran">Tapez n’importe quoi, puis Entrée</span>
								<span class="tape" aria-hidden="true">{saisie}<b class="curseur"></b></span>
								<input
									bind:this={champ}
									bind:value={saisie}
									onkeydown={frappe}
									maxlength="60"
									autocomplete="off"
									autocapitalize="off"
									spellcheck="false"
									enterkeyhint="send"
								/>
							</label>
						{:else}
							<div aria-live="polite">
								{#each lignesTerminal as l, i (i)}
									<p class="ligne" class:panne={l.startsWith('KERNEL')}>{l || ' '}</p>
								{/each}
							</div>
						{/if}
					</div>
					<div class="socle" aria-hidden="true"></div>
				</div>

				<div class="pingu-base" class:aspire={panique}>
					<Pingu {humeur} {action} {regard} {calme} sens={-1} taille={230} fond="#0d1326" />
				</div>
			</div>

			{#if etape === 'base'}
				<div class="consigne">
					<p><strong>Tapez n’importe quoi</strong>, puis Entrée.</p>
					<button class="envoyer" onclick={envoyer}>Envoyer</button>
				</div>
			{/if}
		</div>
	{/if}

	{#if etape === 'tunnel'}
		<div class="voyage" aria-live="polite">
			<p class="annee" aria-label="Année {annee}">{annee}</p>
			<div class="pingu-vol">
				<Pingu {humeur} action="chute" {calme} taille={150} fond="#0b1020" />
			</div>
		</div>
	{/if}

	{#if etape === 'rencontre'}
		<div class="rencontre">
			<div class="obscure">
				<Obscure {presence} {calme} expression="neutre" regard={{ x: 0, y: 0.5 }} titre="L’IA obscure" />
			</div>
			<div class="graine graine-{graine}" aria-hidden="true">
				<Frugal stade={0} expression="neutre" taille={64} {calme} titre="Frugal" />
			</div>
			<div class="pingu-2046">
				<Pingu {humeur} {action} {regard} {calme} taille={170} fond="#07080d" />
			</div>
		</div>
	{/if}

	{#if etape === 'retour'}
		<div class="retour">
			<div class="banquise" aria-hidden="true"></div>
			<div class="pingu-retour" class:tombe={pinguTombe}>
				<Pingu {humeur} {action} {calme} regard={{ x: 0.5, y: 0 }} taille={250} fond="#eef2f7" ombre />
			</div>
			<div class="frugal-retour" class:sort={frugalSort}>
				<Frugal stade={0} expression="content" taille={92} {calme} titre="Frugal" />
			</div>
		</div>
	{/if}

	{#if replique}
		<div class="replique {replique.qui}" class:fort={replique.fort} class:clair={etape === 'retour'}>
			<p aria-hidden="true">{texteVisible}<span class="reste">{replique.texte.slice(affiche)}</span></p>
			<p class="hors-ecran" aria-live="polite">
				{replique.qui === 'obscure' ? 'L’IA obscure : ' : ''}{replique.texte}
			</p>
		</div>
	{/if}

	{#if peutSuivre && !pret}
		<button class="suite" class:clair={etape === 'retour'} onclick={suite}>Suite</button>
	{/if}
	{#if pret}
		<button class="entrer" onclick={terminer}>Entrer dans le musée</button>
	{/if}

	{#if eclair}
		<div class="eclair {eclair}" aria-hidden="true"></div>
	{/if}
</section>

<style>
	.ouverture {
		position: fixed;
		inset: 0;
		z-index: 50;
		overflow: hidden;
		background: linear-gradient(#0b1020, #121a30 70%, #1b2440);
		color: var(--banquise);
	}
	.toile {
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
	}
	.etape-retour .aurore,
	.etape-tunnel .aurore,
	.etape-rencontre .aurore {
		visibility: hidden;
	}
	.etape-rencontre,
	.etape-tunnel {
		background: #07080d;
	}

	.commandes {
		position: absolute;
		top: clamp(0.75rem, 2vw, 1.5rem);
		right: clamp(0.75rem, 2vw, 1.5rem);
		z-index: 20;
		display: flex;
		gap: 0.5rem;
		align-items: center;
	}
	.commandes button {
		min-height: 2.75rem;
		padding: 0 1rem;
		border-radius: 999px;
		border: 1px solid rgba(241, 238, 232, 0.28);
		background: rgba(11, 16, 32, 0.72);
		color: var(--banquise);
		font-size: 0.92rem;
	}
	.commandes .passer {
		background: var(--banquise);
		color: var(--encre);
		border-color: transparent;
		font-weight: 700;
	}
	.commandes button[aria-pressed='true'] {
		border-color: var(--ambre);
		color: var(--ambre);
	}
	.etape-retour .commandes .discret {
		background: rgba(255, 255, 255, 0.8);
		color: var(--encre);
		border-color: rgba(20, 24, 33, 0.25);
	}

	/* La base */
	.base {
		position: absolute;
		inset: 0;
		display: grid;
		grid-template-rows: auto 1fr auto;
		padding: clamp(1rem, 3vw, 2.75rem);
		padding-top: clamp(4.5rem, 9vh, 6rem);
		gap: 1rem;
	}
	.base::after {
		/* Le plancher de la base : tout ce qui est devant la fenêtre. */
		content: '';
		position: absolute;
		inset: auto 0 0 0;
		height: 17%;
		background: linear-gradient(#0a0e1c, #05070f);
		border-top: 1px solid rgba(241, 238, 232, 0.08);
		z-index: 0;
	}
	.fenetre {
		position: absolute;
		inset: 0 0 17% 0;
		pointer-events: none;
	}
	.fenetre i {
		position: absolute;
		background: #070a14;
	}
	.fenetre i:nth-child(1) {
		left: 27%;
		top: 0;
		bottom: 0;
		width: 10px;
	}
	.fenetre i:nth-child(2) {
		left: 73%;
		top: 0;
		bottom: 0;
		width: 10px;
	}
	.fenetre i:nth-child(3) {
		left: 0;
		right: 0;
		top: 0;
		height: 14px;
	}
	.recit-haut {
		position: relative;
		z-index: 2;
		max-width: 44rem;
	}
	.lieu {
		font-family: var(--f-terminal);
		font-size: 1.35rem;
		color: var(--ambre);
		letter-spacing: 0.02em;
	}
	h1 {
		font-size: clamp(1.25rem, 2.3vw, 1.9rem);
		line-height: 1.32;
		font-weight: 500;
		text-wrap: pretty;
		margin-top: 0.35rem;
		text-shadow: 0 1px 12px rgba(11, 16, 32, 0.9);
	}
	.poste {
		position: relative;
		z-index: 2;
		align-self: end;
		display: flex;
		align-items: flex-end;
		justify-content: center;
		gap: clamp(0.5rem, 3vw, 3rem);
		padding-bottom: 5vh;
	}
	.terminal {
		width: min(600px, 92vw);
		flex: none;
		filter: drop-shadow(0 30px 40px rgba(0, 0, 0, 0.55));
		transition: transform 2.2s cubic-bezier(0.7, 0, 0.84, 0);
	}
	.ecran {
		position: relative;
		aspect-ratio: 4 / 3;
		padding: clamp(1rem, 3vw, 2rem);
		border-radius: 26px / 30px;
		border: clamp(10px, 2vw, 18px) solid #cfc9bb;
		border-bottom-width: clamp(16px, 3vw, 30px);
		background:
			radial-gradient(120% 90% at 50% 45%, #241707 0%, #120b04 70%, #070402 100%);
		box-shadow:
			inset 0 0 0 2px #8f8a7c,
			inset 0 0 60px rgba(0, 0, 0, 0.8),
			0 0 0 2px #a8a294;
		font-family: var(--f-terminal);
		font-size: clamp(1.05rem, 2.6vw, 1.55rem);
		line-height: 1.12;
		color: var(--ambre);
		text-shadow: 0 0 9px rgba(242, 178, 92, 0.65);
		overflow: hidden;
		cursor: text;
	}
	.ecran::before {
		/* Lignes de balayage du tube. */
		content: '';
		position: absolute;
		inset: 0;
		background: repeating-linear-gradient(rgba(0, 0, 0, 0.26) 0 1px, transparent 1px 3px);
		pointer-events: none;
	}
	.ecran::after {
		content: '';
		position: absolute;
		inset: 0;
		background: radial-gradient(60% 40% at 30% 12%, rgba(255, 255, 255, 0.07), transparent);
		pointer-events: none;
	}
	.socle {
		width: 46%;
		height: 16px;
		margin: 0 auto;
		background: linear-gradient(#bdb7a8, #8f8a7c);
		border-radius: 0 0 10px 10px;
	}
	.ligne {
		white-space: pre-wrap;
		overflow-wrap: anywhere;
	}
	.dim {
		opacity: 0.62;
	}
	.panne {
		animation: clignote 0.5s steps(2) infinite;
	}
	.invite {
		display: flex;
		position: relative;
	}
	.invite input {
		position: absolute;
		inset: 0;
		width: 100%;
		opacity: 0;
		border: 0;
		background: none;
		font-size: 1rem;
	}
	.tape {
		overflow-wrap: anywhere;
		min-width: 0;
	}
	.curseur {
		display: inline-block;
		width: 0.55em;
		height: 0.9em;
		margin-left: 2px;
		vertical-align: -0.08em;
		background: var(--ambre);
		box-shadow: 0 0 10px rgba(242, 178, 92, 0.8);
		animation: clignote 1s steps(2) infinite;
	}
	.invite:focus-within .curseur {
		outline: 2px solid rgba(242, 178, 92, 0.5);
		outline-offset: 2px;
	}
	.pingu-base {
		flex: none;
		margin-bottom: -6px;
		transition:
			transform 1.9s cubic-bezier(0.7, 0, 0.84, 0),
			opacity 0.5s 1.5s;
	}
	.pingu-base.aspire {
		transform: translate(-28vw, -16vh) rotate(-540deg) scale(0.05);
		opacity: 0;
	}
	.aspire .terminal {
		transform: scale(1.5);
	}
	.aspire .ecran {
		animation: surchauffe 2.2s ease-in forwards;
	}
	.consigne {
		position: relative;
		z-index: 2;
		display: flex;
		align-items: center;
		justify-content: center;
		gap: 1rem;
		font-size: 1.1rem;
	}
	.consigne strong {
		color: var(--ambre);
	}
	.envoyer,
	.entrer,
	.suite {
		min-height: 3rem;
		padding: 0 1.4rem;
		border-radius: 999px;
		border: 1.5px solid var(--ambre);
		background: transparent;
		color: var(--ambre);
		font-weight: 700;
		transition:
			background 0.2s,
			color 0.2s,
			transform 0.3s var(--ressort);
	}
	.envoyer:hover,
	.entrer:hover,
	.suite:hover {
		background: var(--ambre);
		color: var(--encre);
	}
	.envoyer:active,
	.entrer:active {
		transform: scale(0.96);
	}

	/* Le voyage */
	.voyage {
		position: absolute;
		inset: 0;
		display: grid;
		place-items: center;
	}
	.annee {
		font-family: var(--f-aube);
		font-weight: 200;
		font-size: clamp(5rem, 24vw, 22rem);
		letter-spacing: -0.04em;
		line-height: 1;
		font-variant-numeric: tabular-nums;
		color: var(--banquise);
		mix-blend-mode: difference;
		grid-area: 1 / 1;
	}
	.pingu-vol {
		grid-area: 1 / 1;
		animation: culbute 2.4s linear infinite;
	}

	/* 2046 */
	.rencontre {
		position: absolute;
		inset: 0;
	}
	.obscure {
		position: absolute;
		inset: 0 0 12% 0;
		display: grid;
		place-items: center;
	}
	.obscure :global(svg) {
		width: min(92vw, 92vh);
		height: min(92vw, 92vh);
	}
	.pingu-2046 {
		position: absolute;
		left: 50%;
		bottom: 21vh;
		translate: -50% 0;
		animation: descend 2.4s var(--doux) both;
	}
	.graine {
		position: absolute;
		left: 50%;
		top: 34%;
		translate: -50% 0;
		opacity: 0;
		transition:
			top 2.4s var(--doux),
			opacity 0.8s,
			scale 2.4s var(--doux);
		filter: drop-shadow(0 0 18px rgba(242, 178, 92, 0.5));
	}
	.graine-haut {
		opacity: 1;
	}
	.graine-bas {
		opacity: 1;
		top: calc(100% - 21vh - 150px);
		scale: 0.6;
	}

	/* Le retour */
	.etape-retour {
		background: linear-gradient(#b9d3ee 0%, #e6eef7 52%, #ffffff 70%);
		color: var(--encre);
	}
	.retour {
		position: absolute;
		inset: 0;
	}
	.banquise {
		position: absolute;
		inset: auto 0 0 0;
		height: 30%;
		background: linear-gradient(#ffffff, #dde7f2);
		border-top: 2px solid rgba(51, 82, 160, 0.14);
	}
	.pingu-retour {
		position: absolute;
		left: 50%;
		bottom: 24%;
		translate: -60% -120vh;
	}
	.pingu-retour.tombe {
		translate: -60% 0;
		transition: translate 0.78s cubic-bezier(0.5, 0, 1, 0.6);
	}
	.frugal-retour {
		position: absolute;
		left: 50%;
		bottom: 30%;
		translate: 90px 40px;
		scale: 0;
		transition:
			scale 0.7s var(--ressort),
			translate 0.9s var(--doux);
	}
	.frugal-retour.sort {
		scale: 1;
		translate: 120px -30px;
	}

	/* Les répliques */
	.replique {
		position: absolute;
		left: 50%;
		bottom: clamp(4.5rem, 9vh, 7rem);
		translate: -50% 0;
		width: min(46rem, 90vw);
		text-align: center;
		z-index: 10;
		text-wrap: balance;
	}
	.replique.obscure {
		font-family: var(--f-aube);
		font-weight: 300;
		font-size: clamp(1.25rem, 3vw, 2.1rem);
		line-height: 1.3;
		color: var(--ambre);
		letter-spacing: -0.01em;
	}
	.replique.obscure.fort {
		font-size: clamp(1.5rem, 4.2vw, 3.1rem);
		line-height: 1.18;
	}
	.replique.recit {
		font-size: clamp(1.05rem, 1.9vw, 1.35rem);
		line-height: 1.5;
		color: var(--banquise);
	}
	.replique.clair {
		color: var(--encre);
		bottom: clamp(5.5rem, 12vh, 8rem);
	}
	.reste {
		opacity: 0;
	}
	.suite,
	.entrer {
		position: absolute;
		left: 50%;
		bottom: clamp(1rem, 3vh, 2.2rem);
		translate: -50% 0;
		z-index: 12;
	}
	.suite {
		min-height: 2.75rem;
		border-color: rgba(241, 238, 232, 0.35);
		color: var(--banquise);
		font-weight: 500;
	}
	.suite.clair {
		border-color: rgba(20, 24, 33, 0.4);
		color: var(--encre);
	}
	.entrer {
		background: var(--encre);
		border-color: var(--encre);
		color: var(--banquise);
		font-size: 1.1rem;
		min-height: 3.4rem;
		padding: 0 2rem;
		animation: apparait 0.6s var(--doux) both;
	}
	.entrer:hover {
		background: var(--pingu-bleu);
		border-color: var(--pingu-bleu);
		color: #fff;
	}

	.eclair {
		position: absolute;
		inset: 0;
		z-index: 30;
		animation: eclair 0.5s ease-out both;
	}
	.eclair.ambre {
		background: #ffe7bd;
	}
	.eclair.blanc {
		background: #fff;
	}

	@keyframes clignote {
		50% {
			opacity: 0;
		}
	}
	@keyframes surchauffe {
		to {
			background: radial-gradient(120% 90% at 50% 45%, #fff3da 0%, #f2b25c 55%, #7a4a12 100%);
			color: #fff;
			text-shadow: 0 0 30px #fff;
			box-shadow:
				inset 0 0 0 2px #8f8a7c,
				0 0 160px 60px rgba(242, 178, 92, 0.7);
		}
	}
	@keyframes culbute {
		to {
			rotate: 360deg;
		}
	}
	@keyframes descend {
		from {
			translate: -50% -60vh;
			opacity: 0;
		}
	}
	@keyframes apparait {
		from {
			opacity: 0;
			translate: -50% 12px;
		}
	}
	@keyframes eclair {
		from {
			opacity: 0;
		}
		to {
			opacity: 1;
		}
	}

	@media (max-width: 760px) {
		.commandes .discret:nth-child(2) {
			display: none;
		}
		.poste {
			padding-bottom: 3vh;
		}
		.pingu-base {
			position: absolute;
			right: -18px;
			bottom: 0;
			scale: 0.58;
			transform-origin: 100% 100%;
		}
		.terminal {
			margin-bottom: 9vh;
		}
		.pingu-retour {
			scale: 0.8;
		}
	}

	.calme .pingu-vol,
	.calme .panne,
	.calme .curseur {
		animation: none;
	}
	.calme .pingu-base,
	.calme .terminal,
	.calme .graine,
	.calme .pingu-retour.tombe {
		transition: none;
	}
	@media (prefers-reduced-motion: reduce) {
		.pingu-vol,
		.panne,
		.curseur,
		.pingu-2046,
		.entrer,
		.eclair {
			animation: none;
		}
	}
</style>
