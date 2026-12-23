<template>
	<nav
		ref="nav"
		class="jump-menu tw-sticky tw-z-1 tw-bg-secondary tw-flex tw-flex-col tw-gap-0.5 -tw-mt-1 -tw-mb-2
			md:tw-static md:tw-flex-row md:tw-items-center md:tw-gap-3 md:tw-mb-0"
		aria-labelledby="impact-jump-label"
		data-testid="impact-jump-menu"
	>
		<p
			id="impact-jump-label"
			class="tw-text-caption tw-text-secondary tw-whitespace-nowrap"
			data-testid="impact-jump-label"
		>
			On this page:
		</p>
		<ul
			class="jump-menu__links tw-flex tw-items-center tw-gap-4 tw-h-4 tw-overflow-x-auto
				md:tw-gap-3 md:tw-h-auto md:tw-overflow-visible"
		>
			<li
				v-for="section in sections"
				:key="section.id"
				class="tw-flex tw-shrink-0"
				@click="jump(section.id)"
			>
				<KvTextLink
					v-kv-track-event="['portfolio', 'click', section.id]"
					:to="{ hash: `#${section.id}` }"
					class="tw-underline tw-whitespace-nowrap"
					data-testid="impact-jump-link"
				>
					{{ section.label }}
				</KvTextLink>
			</li>
		</ul>
	</nav>
</template>

<script setup>
import {
	computed, onBeforeUnmount, onMounted, useTemplateRef
} from 'vue';
import { useRoute } from 'vue-router';
import { KvTextLink } from '@kiva/kv-components';

defineOptions({ name: 'ImpactJumpMenu' });

const props = defineProps({
	hideRememberThem: {
		type: Boolean,
		default: false,
	},
});

const REMEMBER_THEM_ID = 'remember-them';
const JUMP_SECTIONS = [
	{ id: 'account-overview', label: 'Account overview' },
	{ id: 'impact-diversity', label: 'Your impact diversity' },
	{ id: 'achievements', label: 'Achievements' },
	{ id: REMEMBER_THEM_ID, label: 'Remember them?' },
];
const HOLD_QUIET_MS = 3000;
const RELEASE_EVENTS = ['touchstart', 'wheel', 'keydown', 'pointerdown', 'popstate'];

const sections = computed(() => {
	return JUMP_SECTIONS.filter(({ id }) => id !== REMEMBER_THEM_ID || !props.hideRememberThem);
});

const route = useRoute();
const nav = useTemplateRef('nav');
let release = () => {};

// Cards above a heading can grow after the jump is aimed; re-aim until the layout settles or the user scrolls
const hold = id => {
	release();
	const heading = document.getElementById(id);
	const layout = nav.value?.parentElement;
	if (!heading || !layout || typeof ResizeObserver === 'undefined') return;

	let timer;
	const observer = new ResizeObserver(() => {
		heading.scrollIntoView({ behavior: 'smooth', block: 'start' });
		clearTimeout(timer);
		timer = setTimeout(() => release(), HOLD_QUIET_MS);
	});
	const stop = () => {
		observer.disconnect();
		clearTimeout(timer);
		RELEASE_EVENTS.forEach(type => window.removeEventListener(type, stop, { capture: true }));
		release = () => {};
	};

	RELEASE_EVENTS.forEach(type => window.addEventListener(type, stop, { capture: true, passive: true }));
	observer.observe(layout);
	release = stop;
};

const jump = id => {
	document.getElementById(id)?.focus({ preventScroll: true });
	hold(id);
};

onMounted(() => {
	const section = JUMP_SECTIONS.find(({ id }) => route.hash === `#${id}`);
	if (section) hold(section.id);
});

onBeforeUnmount(() => release());
</script>

<style lang="postcss" scoped>
/* The label's 18px line and 4px gap scroll away, so only the links row pins */
.jump-menu {
	top: -1.375rem;
}

.jump-menu__links {
	-ms-overflow-style: none;
	scrollbar-width: none;
}

.jump-menu__links::-webkit-scrollbar {
	@apply tw-hidden;
}
</style>
