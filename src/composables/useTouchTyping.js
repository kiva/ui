import { onBeforeUnmount, onMounted, ref } from 'vue';

// Card fields live in payment iframes, so a focused iframe counts as typing
const TYPING_FIELDS = 'iframe, textarea, select, [contenteditable], '
	+ 'input:not([type=checkbox], [type=radio], [type=button], [type=submit], [type=hidden])';

/**
 * Whether a touch visitor is typing into a field, which is when the on-screen keyboard is up
 *
 * @returns {{ typing: import('vue').Ref<boolean> }}
 */
export default function useTouchTyping() {
	const typing = ref(false);

	const update = () => {
		const field = document.activeElement;
		typing.value = window.matchMedia('(pointer: coarse)').matches && !!field?.matches?.(TYPING_FIELDS);
	};
	// Focus has not landed anywhere yet while focusout and blur run
	const updateAfterFocusMoves = () => setTimeout(update);

	onMounted(() => {
		document.addEventListener('focusin', update);
		document.addEventListener('focusout', updateAfterFocusMoves);
		window.addEventListener('blur', updateAfterFocusMoves);
		// Leaving a card field for the page brings focus back without a focusin
		window.addEventListener('focus', updateAfterFocusMoves);
		update();
	});

	onBeforeUnmount(() => {
		document.removeEventListener('focusin', update);
		document.removeEventListener('focusout', updateAfterFocusMoves);
		window.removeEventListener('blur', updateAfterFocusMoves);
		window.removeEventListener('focus', updateAfterFocusMoves);
	});

	return { typing };
}
