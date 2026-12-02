<template>
	<nav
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
			<li v-for="section in JUMP_SECTIONS" :key="section.id" class="tw-shrink-0">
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
import { KvTextLink } from '@kiva/kv-components';

defineOptions({ name: 'ImpactJumpMenu' });

const JUMP_SECTIONS = [
	{ id: 'account-overview', label: 'Account overview' },
	{ id: 'impact-diversity', label: 'Your impact diversity' },
	{ id: 'achievements', label: 'Achievements' },
	{ id: 'remember-them', label: 'Remember them?' },
];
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
