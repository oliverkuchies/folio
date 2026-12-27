/**
 * In-page Internet Explorer windows.
 *
 * Every `data-xp-browse` selection opens an independent browser window with
 * its own history, address, title, and taskbar button. Same-origin links inside
 * a browser navigate that window only.
 */

import { createWindowController, type WindowController } from './window';

interface BrowserPage {
	html: string;
	title: string;
}

interface HistoryEntry {
	url: string;
	title?: string;
}

interface BrowserInstance {
	element: HTMLElement;
	controller: WindowController;
	open(url: string, title?: string): void;
	close(): void;
}

const pageCache = new Map<string, Promise<BrowserPage>>();
const BROWSER_CSS = '/vendor/bootstrap-1.0.0.browser.css';
const DEFAULT_TITLE = 'Internet Explorer';
const BROWSER_SIZE_KEY = 'xp:browser:size';
const CASCADE_STEP = 28;
const COMPACT_BROWSER_QUERY = '(max-width: 47.99em)';

interface BrowserSize {
	width: number;
	height: number;
}

let browserTemplate: HTMLTemplateElement | null = null;
let topbarTemplate: HTMLTemplateElement | null = null;
let footerTemplate: HTMLTemplateElement | null = null;
let windowCounter = 0;
const browserWindows: BrowserInstance[] = [];

interface WindowWithBrowseGuard extends Window {
	__xpBrowseClickBound?: boolean;
}

if (!(window as WindowWithBrowseGuard).__xpBrowseClickBound) {
	(window as WindowWithBrowseGuard).__xpBrowseClickBound = true;

	// Capture phase so ClientRouter never sees a click meant for the in-page browser.
	document.addEventListener(
		'click',
		(event) => {
			const target = event.target instanceof Element ? event.target : null;
			const link = target?.closest<HTMLAnchorElement>('a[data-xp-browse]');
			if (!link) return;
			if (link.closest('[data-xp-browser]')) return;
			if (link.target === '_blank' || link.hasAttribute('download')) return;
			if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) {
				return;
			}

			event.preventDefault();
			openBrowserWindow(link.href, link.dataset.xpBrowseTitle);
		},
		true,
	);
}

function activateMainTask(): void {
	document.querySelector<HTMLElement>('[data-xp-task]')?.classList.add('is-active');
}

function openBrowserWindow(url: string, title?: string): void {
	const instance = createBrowserWindow();
	if (!instance) return;

	browserWindows.push(instance);
	instance.open(url, title);
}

function waitForStyle(link: HTMLLinkElement): Promise<void> {
	return new Promise((resolve) => {
		link.addEventListener('load', () => resolve(), { once: true });
		link.addEventListener('error', () => resolve(), { once: true });
	});
}

async function ensureBrowserCss(): Promise<void> {
	const loaded = document.querySelector<HTMLLinkElement>('link[data-xp-browser-css="loaded"]');
	if (loaded) return;

	const pending = document.querySelector<HTMLLinkElement>('link[data-xp-browser-css="pending"]');
	if (pending) {
		await waitForStyle(pending);
		pending.dataset.xpBrowserCss = 'loaded';
		return;
	}

	const link = document.createElement('link');
	link.rel = 'stylesheet';
	link.href = BROWSER_CSS;
	link.dataset.xpBrowserCss = 'pending';

	document.head.append(link);
	await waitForStyle(link);
	link.dataset.xpBrowserCss = 'loaded';
}

function prefersReducedMotion(): boolean {
	return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

function saveDataEnabled(): boolean {
	const connection = (
		navigator as Navigator & {
			connection?: { saveData?: boolean };
		}
	).connection;
	return connection?.saveData === true;
}

function isWindowedViewport(): boolean {
	return !window.matchMedia(COMPACT_BROWSER_QUERY).matches;
}

function readBrowserSize(): BrowserSize | undefined {
	try {
		const raw = sessionStorage.getItem(BROWSER_SIZE_KEY);
		if (!raw) return undefined;

		const parsed = JSON.parse(raw) as Partial<BrowserSize> | null;
		if (typeof parsed?.width === 'number' && typeof parsed.height === 'number') {
			return { width: parsed.width, height: parsed.height };
		}
	} catch {
		/* Storage can be unavailable in private contexts. */
	}

	return undefined;
}

function saveBrowserSize(size: BrowserSize): void {
	try {
		sessionStorage.setItem(BROWSER_SIZE_KEY, JSON.stringify(size));
	} catch {
		/* Storage can be unavailable in private contexts. */
	}
}

function cleanTitle(title: string): string {
	return title.replace(/\s*\|\s*Oliver Kucharzewski\s*$/, '').trim() || DEFAULT_TITLE;
}

function parsePage(text: string): BrowserPage {
	const doc = new DOMParser().parseFromString(text, 'text/html');
	const source = doc.querySelector('#main-content') ?? doc.body;
	const clone = source.cloneNode(true) as HTMLElement;
	clone.querySelectorAll('script, style, link[rel="stylesheet"]').forEach((node) => node.remove());

	const title = doc.querySelector('title')?.textContent?.trim() || DEFAULT_TITLE;
	return { html: clone.innerHTML, title };
}

function getPage(url: string, force = false): Promise<BrowserPage> {
	const absolute = new URL(url, location.href).href;
	if (force) pageCache.delete(absolute);

	const cached = pageCache.get(absolute);
	if (cached) return cached;

	const request = fetch(absolute, {
		credentials: 'same-origin',
		cache: force ? 'reload' : 'force-cache',
	})
		.then((response) => {
			if (!response.ok) throw new Error(`${response.status} ${response.statusText}`);
			return response.text();
		})
		.then((text) => parsePage(text))
		.catch((error) => {
			pageCache.delete(absolute);
			throw error;
		});

	pageCache.set(absolute, request);
	return request;
}

function chromeHtml(): { topbar: string; footer: string } {
	return {
		topbar: topbarTemplate?.innerHTML ?? '',
		footer: footerTemplate?.innerHTML ?? '',
	};
}

function isActiveHref(path: string, href: string): boolean {
	if (href === '/') return path === '/';
	return path === href || path.startsWith(href);
}

function markActiveNav(content: HTMLElement, url: string): void {
	const path = new URL(url, location.href).pathname;
	content.querySelectorAll<HTMLAnchorElement>('.topbar a[href]').forEach((link) => {
		const href = link.getAttribute('href') ?? '';
		link.closest('li')?.classList.toggle('active', isActiveHref(path, href));
	});
}

function decorateContent(content: HTMLElement): void {
	content
		.querySelectorAll<HTMLElement>('.astro-code, .astro-code *')
		.forEach((element) => element.removeAttribute('style'));
	content.querySelectorAll('table').forEach((table) => table.classList.add('zebra-striped'));

	// Buttons: XP push buttons become Bootstrap buttons, with the prominent
	// calls-to-action getting the blue "primary" treatment.
	content
		.querySelectorAll<HTMLElement>('.xp-button')
		.forEach((element) => element.classList.add('btn'));
	content
		.querySelectorAll<HTMLElement>('.cta-button')
		.forEach((element) => element.classList.add('primary', 'large'));
	content
		.querySelectorAll<HTMLElement>('button.xp-button')
		.forEach((element) => element.classList.add('primary'));
	content
		.querySelectorAll<HTMLElement>('.back-link')
		.forEach((element) => element.classList.add('small'));

	content
		.querySelectorAll<HTMLElement>('.pill')
		.forEach((element) => element.classList.add('btn', 'small'));
	content.querySelectorAll<HTMLElement>('.hero').forEach((element) => element.classList.add('well'));
}

function createBrowserWindow(): BrowserInstance | null {
	const template = browserTemplate;
	if (!template) return null;

	const fragment = template.content.cloneNode(true) as DocumentFragment;
	const element = fragment.querySelector<HTMLElement>('[data-xp-browser]');
	const content = element?.querySelector<HTMLElement>('[data-xp-browser-content]');
	if (!element || !content) return null;

	const number = ++windowCounter;
	element.id = `xp-browser-${number}`;

	const titleId = `xp-browser-title-${number}`;
	const titleEl = element.querySelector<HTMLElement>('[data-xp-browser-title]');
	if (titleEl) titleEl.id = titleId;
	element.setAttribute('aria-labelledby', titleId);

	const addressEl = element.querySelector<HTMLElement>('[data-xp-browser-address]');
	const statusEl = element.querySelector<HTMLElement>('[data-xp-browser-status]');
	const announcer = document.querySelector<HTMLElement>('[data-xp-announcer]');
	const backBtn = element.querySelector<HTMLButtonElement>('[data-xp-browser-action="back"]');
	const forwardBtn = element.querySelector<HTMLButtonElement>('[data-xp-browser-action="forward"]');
	const refreshBtn = element.querySelector<HTMLButtonElement>('[data-xp-browser-action="refresh"]');

	const taskEl = document.createElement('a');
	taskEl.className = 'xp-task-button';
	taskEl.href = '#';
	taskEl.setAttribute('aria-controls', element.id);
	taskEl.setAttribute('aria-expanded', 'true');
	taskEl.setAttribute('aria-label', `Switch to ${DEFAULT_TITLE}`);
	taskEl.title = DEFAULT_TITLE;

	const titleIcon = element.querySelector('.xp-window-titlebar .xp-window-icon');
	if (titleIcon) {
		const taskIcon = titleIcon.cloneNode(true) as Element;
		taskIcon.classList.remove('xp-window-icon');
		taskEl.append(taskIcon);
	}

	const taskLabel = document.createElement('span');
	taskLabel.textContent = DEFAULT_TITLE;
	taskEl.append(taskLabel);

	document.querySelector<HTMLElement>('.xp-task-area')?.append(taskEl);
	(document.querySelector<HTMLElement>('.xp-desktop-area') ?? document.body).append(element);

	let controller: WindowController;
	let destroyed = false;
	let history: HistoryEntry[] = [];
	let index = -1;
	let currentUrl = '';
	let loadToken = 0;
	let compactQuery: MediaQueryList | undefined;
	let handleCompactChange: (() => void) | undefined;

	const announce = (message: string): void => {
		if (announcer) announcer.textContent = message;
	};

	const setTitle = (title: string): void => {
		const next = cleanTitle(title);
		if (titleEl) titleEl.textContent = next;
		taskLabel.textContent = next;
		taskEl.title = next;
		taskEl.setAttribute('aria-label', `Switch to ${next}`);
	};

	const updateNav = (): void => {
		if (backBtn) backBtn.disabled = index <= 0;
		if (forwardBtn) forwardBtn.disabled = index < 0 || index >= history.length - 1;
	};

	const show = (): void => {
		element.hidden = false;
		element.setAttribute('aria-hidden', 'false');
		taskEl.setAttribute('aria-expanded', String(!controller.isMinimized));

		if (controller.isMinimized) {
			controller.setMinimized(false, { announceChange: false, focus: false });
		}

		controller.bringToFront();
	};

	const render = async (
		url: string,
		options: { push?: boolean; force?: boolean; title?: string } = {},
	): Promise<void> => {
		const { push = true, force = false, title } = options;
		const absolute = new URL(url, location.href).href;
		const { topbar, footer } = chromeHtml();

		show();
		const token = ++loadToken;
		content.setAttribute('aria-busy', 'true');
		content.innerHTML = `${topbar}<div class="xp-browser-loading">Opening page…</div>${footer}`;
		if (statusEl) statusEl.textContent = 'Opening page…';

		try {
			const [page] = await Promise.all([getPage(absolute, force), ensureBrowserCss()]);
			if (destroyed || !element.isConnected || token !== loadToken) return;

			content.innerHTML = `${topbar}${page.html}${footer}`;
			decorateContent(content);
			markActiveNav(content, absolute);
			currentUrl = absolute;

			if (push) {
				history = history.slice(0, index + 1);
				history.push({ url: absolute, title });
				index = history.length - 1;
			}

			const nextTitle = title ?? page.title;
			updateNav();
			setTitle(nextTitle);
			if (addressEl) addressEl.textContent = absolute;
			if (statusEl) statusEl.textContent = 'Done';
			content.setAttribute('aria-busy', 'false');
			announce(`Opened ${cleanTitle(nextTitle)} in Internet Explorer.`);
			content.focus();
		} catch (error) {
			if (destroyed || !element.isConnected || token !== loadToken) return;

			content.setAttribute('aria-busy', 'false');
			content.innerHTML = `${topbar}<div class="xp-browser-error"><p>This page could not be loaded.</p><p class="xp-browser-error-detail">${String(error instanceof Error ? error.message : error)}</p></div>${footer}`;
			if (statusEl) statusEl.textContent = 'Error';
			announce('The page could not be loaded in Internet Explorer.');
		}
	};

	const open = (url: string, title?: string): void => {
		void render(url, { push: true, title });
	};

	const close = (): void => {
		if (destroyed) return;

		destroyed = true;
		loadToken += 1;
		compactQuery?.removeEventListener('change', handleCompactChange!);
		element.remove();
		taskEl.remove();

		const indexInList = browserWindows.findIndex((item) => item.element === element);
		if (indexInList >= 0) browserWindows.splice(indexInList, 1);

		const next = [...browserWindows]
			.reverse()
			.find((item) => !item.controller.isMinimized);
		if (next) {
			next.controller.bringToFront();
		} else {
			activateMainTask();
		}

		announce('Internet Explorer closed.');
	};

	controller = createWindowController(element, {
		storagePath: null,
		taskElement: taskEl,
		restoreTarget: () => content,
		draggable: true,
		initialPosition: {
			x: (browserWindows.length % 6) * CASCADE_STEP,
			y: (browserWindows.length % 6) * CASCADE_STEP,
		},
		initialSize: isWindowedViewport() ? readBrowserSize() : undefined,
		onResize: (size) => saveBrowserSize(size),
		announce,
		onClose: () => close(),
	});

	compactQuery = window.matchMedia(COMPACT_BROWSER_QUERY);
	handleCompactChange = () => {
		if (compactQuery?.matches) controller.resetSize();
	};
	compactQuery.addEventListener('change', handleCompactChange);

	taskEl.addEventListener('click', (event) => {
		event.preventDefault();

		if (controller.isMinimized) {
			controller.restore();
			controller.bringToFront();
		} else if (taskEl.classList.contains('is-active')) {
			controller.minimize();
		} else {
			controller.bringToFront();
			content.focus({ preventScroll: true });
		}
	});

	// Keep same-origin links inside this browser window; modifier-click opens a
	// fresh window so several pages can be read side by side.
	content.addEventListener('click', (event) => {
		const target = event.target instanceof Element ? event.target : null;
		const link = target?.closest<HTMLAnchorElement>('a[href]');
		if (!link) return;
		if (link.target === '_blank' || link.hasAttribute('download')) return;

		const url = new URL(link.href, location.href);
		if (url.origin !== location.origin) return;

		if (event.metaKey || event.ctrlKey || event.shiftKey) {
			event.preventDefault();
			openBrowserWindow(url.href, link.dataset.xpBrowseTitle);
			return;
		}

		if (event.altKey || event.button !== 0) return;
		event.preventDefault();

		if (url.hash) {
			const current = new URL(currentUrl, location.href);
			if (url.pathname === current.pathname) {
				const id = decodeURIComponent(url.hash.slice(1));
				const targetEl = Array.from(content.querySelectorAll<HTMLElement>('[id]')).find(
					(element) => element.id === id,
				);
				targetEl?.scrollIntoView({
					behavior: prefersReducedMotion() ? 'auto' : 'smooth',
					block: 'start',
				});
				return;
			}
		}

		open(url.href, link.dataset.xpBrowseTitle);
	});

	backBtn?.addEventListener('click', () => {
		if (index <= 0) return;
		index -= 1;
		updateNav();
		void render(history[index].url, { push: false });
	});

	forwardBtn?.addEventListener('click', () => {
		if (index >= history.length - 1) return;
		index += 1;
		updateNav();
		void render(history[index].url, { push: false });
	});

	refreshBtn?.addEventListener('click', () => {
		if (currentUrl) void render(currentUrl, { push: false, force: true });
	});

	updateNav();

	return { element, controller, open, close };
}

function bindPrefetch(): void {
	document.querySelectorAll<HTMLAnchorElement>('a[data-xp-browse]').forEach((link) => {
		if (link.dataset.prefetchBound === 'true') return;
		link.dataset.prefetchBound = 'true';

		const run = (): void => {
			if (saveDataEnabled()) return;
			void getPage(link.href).catch(() => {});
		};

		link.addEventListener('pointerenter', run, { passive: true });
		link.addEventListener('focus', run);
	});
}

function init(): void {
	browserTemplate = document.querySelector<HTMLTemplateElement>('[data-xp-browser-template]');
	topbarTemplate = document.querySelector<HTMLTemplateElement>('[data-xp-browser-topbar]');
	footerTemplate = document.querySelector<HTMLTemplateElement>('[data-xp-browser-footer]');

	// ClientRouter replaces the shell, so drop references to any windows whose
	// elements no longer exist in the document.
	for (let index = browserWindows.length - 1; index >= 0; index -= 1) {
		if (!browserWindows[index].element.isConnected) browserWindows.splice(index, 1);
	}

	bindPrefetch();
}

export function initBrowser(): void {
	if (document.readyState === 'loading') {
		document.addEventListener('DOMContentLoaded', init, { once: true });
	} else {
		init();
	}
}
