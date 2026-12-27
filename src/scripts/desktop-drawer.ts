/**
 * Mobile "Desktop" shortcut drawer: outside click, Escape, and mutual exclusion
 * with the Start menu. Native <details> remains the no-JS baseline.
 */

function initDrawer(drawer: HTMLDetailsElement): void {
	if (drawer.dataset.enhanced === 'true') return;
	drawer.dataset.enhanced = 'true';

	const summary = drawer.querySelector<HTMLElement>('summary');
	if (!summary) return;

	const links = (): HTMLAnchorElement[] =>
		Array.from(drawer.querySelectorAll<HTMLAnchorElement>('.xp-desktop-icon'));

	const close = (focusSummary = false): void => {
		drawer.open = false;
		if (focusSummary) summary.focus();
	};

	drawer.addEventListener('toggle', () => {
		if (!drawer.open) return;

		document.querySelectorAll<HTMLDetailsElement>('.xp-start-menu[open]').forEach((menu) => {
			menu.open = false;
		});

		requestAnimationFrame(() => links()[0]?.focus());
	});

	document.addEventListener('click', (event) => {
		if (!drawer.open) return;
		if (!drawer.contains(event.target as Node)) close();
	});

	drawer.addEventListener('keydown', (event) => {
		if (event.key === 'Escape' && drawer.open) {
			event.preventDefault();
			close(true);
		}
	});

	drawer.querySelectorAll<HTMLAnchorElement>('a').forEach((link) => {
		link.addEventListener('click', () => {
			drawer.open = false;
		});
	});
}

export function initDesktopDrawer(): void {
	const run = (): void => {
		document.querySelectorAll<HTMLDetailsElement>('.xp-mobile-desktop').forEach(initDrawer);
	};

	if (document.readyState === 'loading') {
		document.addEventListener('DOMContentLoaded', run, { once: true });
	} else {
		run();
	}
}
