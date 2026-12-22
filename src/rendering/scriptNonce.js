// Adds the page's CSP nonce to the <script> tags in the given HTML.
// Only pass HTML from our own renderers with its data escaped: a nonce on markup that came from user or CMS content
// would let an injected script run, which is what the policy is there to stop.
export function addScriptNonce(html, nonce) {
	if (!nonce) return html;
	// Match whole elements, so that "<script" inside a script's own data is left alone
	return html.replace(/<script(?=[\s>])([\s\S]*?<\/script>)/g, `<script nonce="${nonce}"$1`);
}
