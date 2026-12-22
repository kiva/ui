import { onBeforeUnmount, onMounted, ref } from 'vue';

// Card fields live in payment iframes; other iframes, like wallet buttons, open no keyboard
const TYPING_FIELDS = 'iframe[name^="braintree-hosted-field-"], textarea, select, [contenteditable], '
	+ 'input:not([type=checkbox], [type=radio], [type=button], [type=submit], [type=hidden])';

// Smaller changes are the suggestion bar or browser toolbars, not the keyboard
const KEYBOARD_MIN_HEIGHT = 150;

/**
 * Whether a touch visitor is typing into a field, which is when the on-screen keyboard is up
 *
 * @returns {{ typing: import('vue').Ref<boolean> }}
 */
export default function useTouchTyping() {
	const typing = ref(false);
	let viewportHeight = 0;

	const update = () => {
		const field = document.activeElement;
		typing.value = window.matchMedia('(pointer: coarse)').matches && !!field?.matches?.(TYPING_FIELDS);
	};
	// Focus has not landed anywhere yet while focusout and blur run
	const updateAfterFocusMoves = () => setTimeout(update);
	// Android can close the keyboard with the back button and leave the field focused
	const onViewportResize = () => {
		const { height } = window.visualViewport;
		if (height - viewportHeight > KEYBOARD_MIN_HEIGHT) typing.value = false;
		viewportHeight = height;
	};

	onMounted(() => {
		document.addEventListener('focusin', update);
		document.addEventListener('focusout', updateAfterFocusMoves);
		window.addEventListener('blur', updateAfterFocusMoves);
		// Leaving a card field for the page brings focus back without a focusin
		window.addEventListener('focus', updateAfterFocusMoves);
		viewportHeight = window.visualViewport?.height ?? 0;
		window.visualViewport?.addEventListener('resize', onViewportResize);
		update();
	});

	onBeforeUnmount(() => {
		document.removeEventListener('focusin', update);
		document.removeEventListener('focusout', updateAfterFocusMoves);
		window.removeEventListener('blur', updateAfterFocusMoves);
		window.removeEventListener('focus', updateAfterFocusMoves);
		window.visualViewport?.removeEventListener('resize', onViewportResize);
	});

	return { typing };
}
