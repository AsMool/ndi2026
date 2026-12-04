<script lang="ts">
	import '@fontsource-variable/atkinson-hyperlegible-next';
	import '@fontsource/kalam/400.css';
	import '@fontsource/kalam/700.css';
	import '@fontsource/vt323';
	import '@fontsource-variable/unbounded';
	import '../app.css';
	import { onMount } from 'svelte';
	import { afterNavigate } from '$app/navigation';
	import { soigner } from '../lib/typo';
	import type { LayoutProps } from './$types';

	let { children }: LayoutProps = $props();

	onMount(() => soigner());
	afterNavigate(() => soigner());
</script>

<svelte:head>
	<link rel="icon" href="/favicon.svg" type="image/svg+xml" />
</svelte:head>

{@render children()}
