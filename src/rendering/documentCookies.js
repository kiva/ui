// Render set cookies as document.cookie assignments in a <script> tag
// The nonce goes on this tag only, not through addScriptNonce, since cookie values are not HTML-escaped
export default function renderDocumentCookies(cookieStore, nonce) {
	const documentCookieLines = cookieStore.getSetCookies()
		.map(cookieString => `document.cookie='${cookieString}';`)
		.join('');
	if (!documentCookieLines) return '';
	return `<script${nonce ? ` nonce="${nonce}"` : ''}>${documentCookieLines}</script>`;
}
