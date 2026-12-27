/**
 * Shared routing helpers for the desktop shell.
 *
 * Keep path comparison in one place so the taskbar, Start menu, and desktop
 * shortcuts always agree on what counts as the "current" page.
 */

/** True for absolute URLs, mailto:, tel:, and protocol-relative links. */
export function isExternal(href: string): boolean {
	return /^(?:[a-z][a-z0-9+.-]*:|\/\/)/i.test(href);
}

/** Normalize a pathname so `/work`, `/work/`, and `/work?x=1` all compare equally. */
export function normalizePath(pathname: string): string {
	const [path = '/'] = pathname.split(/[?#]/);
	let normalized = path || '/';

	if (!normalized.startsWith('/')) normalized = `/${normalized}`;
	if (!normalized.endsWith('/')) normalized += '/';

	return normalized;
}

/**
 * Test whether `href` points at the current page (or a child of it).
 *
 * `base` mirrors Astro's `import.meta.env.BASE_URL` for sites deployed under
 * a sub-path.
 */
export function isCurrentPath(pathname: string, href: string, base = '/'): boolean {
	if (!href || href.startsWith('#') || isExternal(href)) return false;

	const normalizedBase = base.endsWith('/') ? base : `${base}/`;
	const current = normalizePath(
		normalizedBase === '/' ? pathname : pathname.replace(normalizedBase, '/'),
	);
	const target = normalizePath(href);

	if (target === '/') return current === '/';

	return current === target || current.startsWith(target);
}
