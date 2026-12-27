/**
 * Start menu enhancements on top of native <details>:
 * outside click, Escape, focus first item, arrow navigation, cascading Browse
 * flyouts, prefetch signal, and close on link.
 */

function initMenu(menu: HTMLDetailsElement): void {
	if (menu.dataset.enhanced === 'true') return;
	menu.dataset.enhanced = 'true';

	const summary = menu.querySelector<HTMLElement>('summary');
	if (!summary) return;

	const browse = menu.querySelector<HTMLDetailsElement>('.xp-start-browse');
	const browseSummary = browse?.querySelector<HTMLElement>('summary') ?? null;
	const groups = browse
		? Array.from(browse.querySelectorAll<HTMLDetailsElement>('.xp-start-browse-group'))
		: [];
	const canHover = window.matchMedia('(hover: hover) and (pointer: fine)').matches;

	/** Details elements opened by hover, so a follow-up click does not close them. */
	const hoverOpened = new WeakSet<HTMLDetailsElement>();

	const closeGroups = (except?: HTMLDetailsElement): void => {
		groups.forEach((group) => {
			if (group !== except) group.open = false;
		});
	};

	const closeBrowse = (focusSummary = false): void => {
		if (!browse) return;
		browse.open = false;
		closeGroups();
		if (focusSummary) browseSummary?.focus();
	};

	const close = (focusSummary = false): void => {
		closeBrowse();
		menu.open = false;
		if (focusSummary) summary.focus();
	};

	const focusables = (): HTMLElement[] => {
		const list = Array.from(menu.querySelectorAll<HTMLElement>('a.xp-start-link'));
		if (!browse?.open) return list;

		if (browseSummary) list.push(browseSummary);

		browse
			.querySelectorAll<HTMLElement>(
				'summary.xp-start-browse-group-summary, .xp-start-browse-group[open] a.xp-start-browse-link',
			)
			.forEach((item) => list.push(item));

		const back = browse.querySelector<HTMLElement>('button.xp-start-browse-back');
		if (back) list.push(back);

		return list;
	};

	const hoverToggle = (details: HTMLDetailsElement, summaryEl: HTMLElement | null): void => {
		if (!summaryEl || !canHover) return;

		summaryEl.addEventListener('pointerenter', () => {
			if (!details.open) hoverOpened.add(details);
			details.open = true;
		});

		summaryEl.addEventListener('click', (event) => {
			if (event.detail > 0 && hoverOpened.has(details)) {
				event.preventDefault();
				hoverOpened.delete(details);
			}
		});
	};

	menu.addEventListener('toggle', () => {
		if (!menu.open) {
			closeBrowse();
			return;
		}

		document.querySelectorAll<HTMLDetailsElement>('.xp-mobile-desktop[open]').forEach((drawer) => {
			drawer.open = false;
		});

		requestAnimationFrame(() => focusables()[0]?.focus());
	});

	if (browse) {
		browse.addEventListener('toggle', () => {
			if (!browse.open) closeGroups();
		});
	}

	groups.forEach((group) => {
		group.addEventListener('toggle', () => {
			if (!group.open) return;
			if (browse) browse.open = true;
			closeGroups(group);
		});
	});

	// Windows XP opens submenus on hover and closes a folder when another item
	// is pointed at. Touch and keyboard users keep native <details> toggling.
	if (browse && browseSummary) {
		hoverToggle(browse, browseSummary);

		groups.forEach((group) => {
			hoverToggle(group, group.querySelector<HTMLElement>('summary'));
			group
				.querySelector<HTMLElement>('summary')
				?.addEventListener('pointerenter', () => {
					if (!canHover) return;
					browse.open = true;
					closeGroups(group);
					group.open = true;
				});
		});

		if (canHover) {
			browse
				.querySelector<HTMLElement>('.xp-start-browse-heading')
				?.addEventListener('pointerenter', () => closeGroups());
		}

		menu.querySelectorAll<HTMLElement>('a.xp-start-link').forEach((item) => {
			item.addEventListener('pointerenter', () => closeBrowse());
		});
	}

	browse
		?.querySelector<HTMLButtonElement>('.xp-start-browse-back')
		?.addEventListener('click', () => closeBrowse(true));

	document.addEventListener('click', (event) => {
		if (!menu.open) return;
		if (!menu.contains(event.target as Node)) close();
	});

	menu.addEventListener('keydown', (event) => {
		if (!menu.open) return;

		const active = document.activeElement as HTMLElement | null;

		if (event.key === 'Escape') {
			event.preventDefault();

			const openGroup = active?.closest<HTMLDetailsElement>('.xp-start-browse-group');
			if (openGroup?.open) {
				openGroup.open = false;
				openGroup.querySelector<HTMLElement>('summary')?.focus();
				return;
			}

			if (browse?.open && active && browse.contains(active)) {
				closeBrowse(true);
				return;
			}

			close(true);
			return;
		}

		const list = focusables();
		const index = active ? list.indexOf(active) : -1;

		if (event.key === 'ArrowDown') {
			event.preventDefault();
			list[(index + 1) % list.length]?.focus();
			return;
		}

		if (event.key === 'ArrowUp') {
			event.preventDefault();
			list[(index - 1 + list.length) % list.length]?.focus();
			return;
		}

		if (event.key === 'Home') {
			event.preventDefault();
			list[0]?.focus();
			return;
		}

		if (event.key === 'End') {
			event.preventDefault();
			list[list.length - 1]?.focus();
			return;
		}

		if (event.key === 'ArrowRight' && active?.matches('summary.xp-start-browse-summary')) {
			event.preventDefault();
			if (browse) {
				browse.open = true;
				requestAnimationFrame(() =>
					browse.querySelector<HTMLElement>('summary.xp-start-browse-group-summary')?.focus(),
				);
			}
			return;
		}

		if (event.key === 'ArrowRight' && active?.matches('summary.xp-start-browse-group-summary')) {
			event.preventDefault();
			const group = active.closest<HTMLDetailsElement>('.xp-start-browse-group');
			if (group) {
				group.open = true;
				requestAnimationFrame(() =>
					group.querySelector<HTMLElement>('a.xp-start-browse-link')?.focus(),
				);
			}
			return;
		}

		if (event.key === 'ArrowLeft') {
			const openGroup = active?.closest<HTMLDetailsElement>('.xp-start-browse-group');
			if (openGroup?.open) {
				event.preventDefault();
				openGroup.open = false;
				openGroup.querySelector<HTMLElement>('summary')?.focus();
				return;
			}

			if (browse?.open && active && browse.contains(active)) {
				event.preventDefault();
				closeBrowse(true);
			}
		}
	});

	menu.querySelectorAll<HTMLAnchorElement>('a').forEach((link) => {
		link.addEventListener('click', () => {
			closeBrowse();
			menu.open = false;
		});
	});
}

export function initStartMenu(): void {
	const run = (): void => {
		document.querySelectorAll<HTMLDetailsElement>('.xp-start-menu').forEach(initMenu);
	};

	if (document.readyState === 'loading') {
		document.addEventListener('DOMContentLoaded', run, { once: true });
	} else {
		run();
	}
}
