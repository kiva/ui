import { onBeforeUnmount, onMounted, ref } from 'vue';

/**
 * Whether a bottom-sticky element is currently pinned to the bottom of the screen
 *
 * @param {import('vue').Ref<HTMLElement>} element The sticky element
 * @returns {{ pinned: import('vue').Ref<boolean> }}
 */
export default function usePinnedToBottom(element) {
	const pinned = ref(false);
	let observer;

	onMounted(() => {
		if (typeof IntersectionObserver === 'undefined' || !element.value) return;
		// Shrinking the screen edge by a pixel clips a pinned element, while one resting in the page stays whole
		observer = new IntersectionObserver(entries => {
			pinned.value = entries.at(-1).intersectionRatio < 1;
		}, { rootMargin: '0px 0px -1px 0px', threshold: 1 });
		observer.observe(element.value);
	});

	onBeforeUnmount(() => observer?.disconnect());

	return { pinned };
}
