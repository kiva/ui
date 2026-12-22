// Only pass HTML with its data escaped, as a nonce on user or CMS markup would let an injected script run
export function addScriptNonce(html, nonce) {
	if (!nonce) return html;
	// Match whole elements, so that "<script" inside a script's own data is left alone
	return html.replace(/<script(?=[\s>])([\s\S]*?<\/script>)/g, `<script nonce="${nonce}"$1`);
}
