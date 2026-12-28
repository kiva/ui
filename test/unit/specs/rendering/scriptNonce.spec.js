import { addScriptNonce } from '#src/rendering/scriptNonce';

describe('scriptNonce.js', () => {
	describe('addScriptNonce', () => {
		it('adds the nonce to every script tag', () => {
			expect(addScriptNonce('<script>a()</script><link><script src="/b.js" async></script>', 'abc'))
				.toBe('<script nonce="abc">a()</script><link><script nonce="abc" src="/b.js" async></script>');
		});

		it("leaves a script's own data alone", () => {
			expect(addScriptNonce('<script>x = "<script >"</script>', 'abc'))
				.toBe('<script nonce="abc">x = "<script >"</script>');
		});

		it('returns the html unchanged without a nonce', () => {
			expect(addScriptNonce('<script>a()</script>', undefined)).toBe('<script>a()</script>');
		});
	});
});
