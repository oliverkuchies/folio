/**
 * Window shell behavior: minimize, maximize, close, session persistence, and
 * optional desktop dragging.
 *
 * Every XP window (the content frame and each in-page Internet Explorer window)
 * uses `createWindowController`, so the three titlebar controls behave the
 * same everywhere. `initWindow` wires the primary content window; `browser.ts`
 * creates a controller for every browser window it opens.
 */

const MINIMIZED = 'is-minimized';
const MAXIMIZED = 'is-maximized';

interface WindowWithXpGuard extends Window {
	__xpWindowEventsBound?: boolean;
}

let minimizeCurrentWindow: (() => void) | undefined;
let restoreCurrentWindow: (() => void) | undefined;

if (!(window as WindowWithXpGuard).__xpWindowEventsBound) {
	(window as WindowWithXpGuard).__xpWindowEventsBound = true;
	document.addEventListener('xp:window-minimize', () => minimizeCurrentWindow?.());
	document.addEventListener('xp:window-restore', () => restoreCurrentWindow?.());
}

interface Position {
	x: number;
	y: number;
}

interface Size {
	width: number;
	height: number;
}

const MIN_WINDOW_WIDTH = 280;
const MIN_WINDOW_HEIGHT = 180;

/**
 * Geometry is shared across routes so a size the visitor explicitly chose is
 * reused everywhere. The default size comes from CSS, which keeps every route
 * at the same dimensions instead of shrinking to fit its content.
 */
const WINDOW_SIZE_KEY = 'xp:window:size:v2';
const WINDOW_POSITION_KEY = 'xp:window:position';
const WINDOW_MAXIMIZED_KEY = 'xp:window:maximized';

export interface WindowStateOptions {
	/** Persist the new state when the controller has a storage path. */
	persist?: boolean;
	/** Announce the state change to the shared live region. */
	announceChange?: boolean;
	/** Move focus to the taskbar/restored content. */
	focus?: boolean;
	/** Fire the matching lifecycle callback. */
	notify?: boolean;
}

export interface WindowController {
	readonly element: HTMLElement;
	readonly isMinimized: boolean;
	readonly isMaximized: boolean;
	setMinimized(next: boolean, options?: WindowStateOptions): void;
	setMaximized(next: boolean, options?: WindowStateOptions): void;
	minimize(): void;
	restore(): void;
	toggleMinimize(): void;
	maximize(): void;
	restoreDown(): void;
	toggleMaximize(): void;
	close(): void;
	/** Raise this window above the desktop and other windows. */
	bringToFront(): void;
	/** Forget any custom size and return to the layout's default dimensions. */
	resetSize(): void;
}

export interface WindowControllerOptions {
	/**
	 * Enables persisted window geometry. Set to `null` for windows whose state
	 * should not survive an interaction (for example an in-page browser
	 * window). Geometry is shared across routes so navigating pages does not
	 * resize or reposition the window.
	 */
	storagePath?: string | null;
	/** Taskbar button whose minimized state mirrors this window. */
	taskElement?: HTMLAnchorElement | null;
	/** Element focused after the window is restored. */
	restoreTarget?: () => HTMLElement | null;
	/** Enable titlebar dragging. Double-click-to-maximize stays available. */
	draggable?: boolean;
	/** Enable resizing from the window edges and corners. */
	resizable?: boolean;
	/** Position used when the window has no stored position. */
	initialPosition?: Position;
	/** Size used when the window has no stored size. */
	initialSize?: Size;
	/** Called after the visitor finishes resizing the window. */
	onResize?: (size: Size, position: Position) => void;
	/** Called when the close control is activated. */
	onClose: (controller: WindowController) => void;
	onMinimizeChange?: (minimized: boolean, controller: WindowController) => void;
	onMaximizeChange?: (maximized: boolean, controller: WindowController) => void;
	/** Shared live region writer. */
	announce?: (message: string) => void;
}

function read<T>(key: string): T | undefined {
	try {
		const raw = sessionStorage.getItem(key);
		return raw === null ? undefined : (JSON.parse(raw) as T);
	} catch {
		return undefined;
	}
}

function write(key: string, value: unknown): void {
	try {
		sessionStorage.setItem(key, JSON.stringify(value));
	} catch {
		/* Storage can be unavailable in private contexts. */
	}
}

function clamp(value: number, min: number, max: number): number {
	return Math.min(Math.max(value, min), Math.max(min, max));
}

function getTaskbarHeight(): number {
	return (
		parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--xp-taskbar-height')) ||
		40
	);
}

/**
 * Windows sit above the desktop icons but below the taskbar (z-index 20) and
 * Start menu (z-index 50). Cycling through a small range keeps interacting
 * windows above the desktop without ever covering shell chrome.
 */
const WINDOW_Z_MIN = 2;
const WINDOW_Z_MAX = 18;
let windowZ = WINDOW_Z_MIN;

/** Mirror the foreground window onto its taskbar button. */
function setActiveTask(taskElement: HTMLElement | null): void {
	document.querySelectorAll<HTMLElement>('.xp-task-button.is-active').forEach((element) => {
		element.classList.remove('is-active');
	});
	taskElement?.classList.add('is-active');
}

function raiseWindow(el: HTMLElement): void {
	if (windowZ >= WINDOW_Z_MAX) {
		windowZ = WINDOW_Z_MIN;
		document.querySelectorAll<HTMLElement>('.xp-window').forEach((item) => {
			if (item !== el) item.style.zIndex = String(++windowZ);
		});
	}

	el.style.zIndex = String(++windowZ);
}

/**
 * Create a controller for a single `.xp-window`. The controller owns the
 * standard titlebar controls, minimized/maximized classes, ARIA state, and
 * optional dragging. Callers supply only the parts that differ per window.
 */
export function createWindowController(
	windowEl: HTMLElement,
	options: WindowControllerOptions,
): WindowController {
	const {
		storagePath = null,
		taskElement = null,
		restoreTarget,
		draggable = true,
		resizable = true,
		initialPosition,
		initialSize,
		onResize,
		onClose,
		onMinimizeChange,
		onMaximizeChange,
		announce = () => {},
	} = options;

	const body = windowEl.querySelector<HTMLElement>('.xp-window-body');
	const titlebar = windowEl.querySelector<HTMLElement>('.xp-window-titlebar');
	const minimizeBtn = windowEl.querySelector<HTMLButtonElement>('[data-xp-action="minimize"]');
	const maximizeBtn = windowEl.querySelector<HTMLButtonElement>('[data-xp-action="maximize"]');
	const closeBtn = windowEl.querySelector<HTMLButtonElement>('[data-xp-action="close"]');

	const fallbackPosition = initialPosition
		? { x: initialPosition.x, y: initialPosition.y }
		: { x: 0, y: 0 };
	let position = storagePath
		? read<Position>(WINDOW_POSITION_KEY) ?? fallbackPosition
		: fallbackPosition;
	let maximized = storagePath ? read<boolean>(WINDOW_MAXIMIZED_KEY) === true : false;
	let minimized = false;

	const storedSize = storagePath ? read<Size>(WINDOW_SIZE_KEY) : initialSize;
	let size: Size | undefined =
		storedSize &&
		Number.isFinite(storedSize.width) &&
		Number.isFinite(storedSize.height)
			? storedSize
			: undefined;

	const applyPosition = (): void => {
		if (maximized) {
			windowEl.style.removeProperty('transform');
			return;
		}

		windowEl.style.transform = `translate(${position.x}px, ${position.y}px)`;
	};

	const applySize = (): void => {
		if (maximized || !size) {
			windowEl.style.removeProperty('width');
			windowEl.style.removeProperty('height');
			return;
		}

		windowEl.style.width = `${Math.round(size.width)}px`;
		windowEl.style.height = `${Math.round(size.height)}px`;
	};

	const clampSize = (value: Size): Size => ({
		width: clamp(value.width, MIN_WINDOW_WIDTH, window.innerWidth),
		height: clamp(value.height, MIN_WINDOW_HEIGHT, window.innerHeight - getTaskbarHeight()),
	});

	const resetSize = (): void => {
		size = undefined;
		if (storagePath) {
			try {
				sessionStorage.removeItem(WINDOW_SIZE_KEY);
			} catch {
				/* Storage can be unavailable in private contexts. */
			}
		}
		applySize();
	};

	const setMaximized = (
		next: boolean,
		{ persist = true, announceChange = true, focus = true, notify = true }: WindowStateOptions = {},
	): void => {
		const changed = maximized !== next;
		maximized = next;
		windowEl.classList.toggle(MAXIMIZED, maximized);
		applySize();

		if (maximizeBtn) {
			const maximizeLabel = maximizeBtn.dataset.xpLabelMaximize ?? 'Maximize window';
			const restoreLabel = maximizeBtn.dataset.xpLabelRestore ?? 'Restore window';
			maximizeBtn.setAttribute('aria-pressed', String(maximized));
			maximizeBtn.setAttribute('aria-label', maximized ? restoreLabel : maximizeLabel);
			maximizeBtn.title = maximized ? 'Restore' : 'Maximize';
			maximizeBtn.textContent = maximized ? '❐' : '□';
		}

		if (maximized) {
			windowEl.style.removeProperty('transform');
		} else {
			applyPosition();
			requestAnimationFrame(() => {
				if (maximized) return;
				position = clampPosition(windowEl, position, position);
				applyPosition();
			});
		}

		if (persist && storagePath) write(WINDOW_MAXIMIZED_KEY, maximized);
		if (notify && changed) onMaximizeChange?.(maximized, controller);
		if (announceChange && changed) announce(maximized ? 'Window maximized.' : 'Window restored.');
		if (focus && changed && !maximized) focusRestoreTarget();
	};

	const setMinimized = (
		next: boolean,
		{ announceChange = true, focus = true, notify = true }: WindowStateOptions = {},
	): void => {
		const changed = minimized !== next;
		minimized = next;
		windowEl.classList.toggle(MINIMIZED, minimized);
		taskElement?.classList.toggle(MINIMIZED, minimized);
		taskElement?.setAttribute('aria-expanded', String(!minimized));

		if (minimized) {
			taskElement?.classList.remove('is-active');
		} else {
			setActiveTask(taskElement);
		}

		if (notify && changed) onMinimizeChange?.(minimized, controller);
		if (announceChange && changed) announce(minimized ? 'Window minimized.' : 'Window restored.');

		if (focus && changed) {
			if (minimized) {
				taskElement?.focus();
			} else {
				focusRestoreTarget();
			}
		}
	};

	const focusRestoreTarget = (): void => {
		(restoreTarget?.() ?? body)?.focus();
	};

	const bringToFront = (): void => {
		raiseWindow(windowEl);
		setActiveTask(taskElement);
	};

	const controller: WindowController = {
		element: windowEl,
		get isMinimized() {
			return minimized;
		},
		get isMaximized() {
			return maximized;
		},
		setMinimized,
		setMaximized,
		minimize: () => setMinimized(true),
		restore: () => setMinimized(false),
		toggleMinimize: () => setMinimized(!minimized),
		maximize: () => setMaximized(true),
		restoreDown: () => setMaximized(false),
		toggleMaximize: () => setMaximized(!maximized),
		close: () => onClose(controller),
		bringToFront,
		resetSize,
	};

	windowEl.addEventListener('pointerdown', bringToFront, { passive: true });
	windowEl.addEventListener('focusin', bringToFront);

	minimizeBtn?.addEventListener('click', () => controller.minimize());
	maximizeBtn?.addEventListener('click', () => controller.toggleMaximize());
	closeBtn?.addEventListener('click', () => controller.close());

	titlebar?.addEventListener('dblclick', (event) => {
		if ((event.target as HTMLElement).closest('button, a, summary, input')) return;
		controller.toggleMaximize();
	});

	if (draggable && titlebar) initDrag(titlebar);

	if (resizable) {
		createResizeHandles();
		initResize();
	}

	window.addEventListener('resize', () => {
		if (maximized || minimized) return;

		if (size) {
			size = clampSize(size);
			applySize();
		}
		position = clampPosition(windowEl, position, position);
		applyPosition();
	});

	// Apply any persisted maximized state without announcing or moving focus.
	setMaximized(maximized, { persist: false, announceChange: false, focus: false, notify: false });

	if (draggable || resizable) {
		requestAnimationFrame(() => {
			if (maximized || minimized) return;
			if (size) {
				size = clampSize(size);
				applySize();
			}
			position = clampPosition(windowEl, position, position);
			applyPosition();
		});
	}

	type ResizeDirection = 'n' | 's' | 'e' | 'w' | 'ne' | 'nw' | 'se' | 'sw';

	function createResizeHandles(): void {
		const directions: readonly ResizeDirection[] = ['n', 'ne', 'e', 'se', 's', 'sw', 'w', 'nw'];

		for (const direction of directions) {
			const handle = document.createElement('div');
			handle.className = `xp-resize-handle xp-resize-${direction}`;
			handle.dataset.xpResize = direction;
			handle.setAttribute('aria-hidden', 'true');
			windowEl.append(handle);
		}
	}

	function initResize(): void {
		windowEl.querySelectorAll<HTMLElement>('[data-xp-resize]').forEach((handle) => {
			handle.addEventListener('pointerdown', (event) => {
				const direction = handle.dataset.xpResize as ResizeDirection | undefined;
				if (!direction) return;
				if (event.pointerType !== 'mouse' || event.button !== 0 || maximized || minimized) return;

				const startPointer: Position = { x: event.clientX, y: event.clientY };
				const startRect = windowEl.getBoundingClientRect();
				let changed = false;

				handle.setPointerCapture(event.pointerId);
				windowEl.classList.add('is-resizing');
				event.preventDefault();

				const onMove = (moveEvent: PointerEvent): void => {
					const dx = moveEvent.clientX - startPointer.x;
					const dy = moveEvent.clientY - startPointer.y;
					let left = startRect.left;
					let top = startRect.top;
					let width = startRect.width;
					let height = startRect.height;

					if (direction.includes('e')) {
						width = clamp(
							startRect.width + dx,
							MIN_WINDOW_WIDTH,
							window.innerWidth - startRect.left,
						);
					}

					if (direction.includes('w')) {
						left = clamp(startRect.left + dx, 0, startRect.right - MIN_WINDOW_WIDTH);
						width = startRect.right - left;
					}

					if (direction.includes('s')) {
						height = clamp(
							startRect.height + dy,
							MIN_WINDOW_HEIGHT,
							window.innerHeight - getTaskbarHeight() - startRect.top,
						);
					}

					if (direction.includes('n')) {
						top = clamp(startRect.top + dy, 0, startRect.bottom - MIN_WINDOW_HEIGHT);
						height = startRect.bottom - top;
					}

					size = { width, height };
					applySize();

					// Setting a width can shift the grid-centering baseline, so
					// re-anchor the window to the edge being dragged.
					const currentRect = windowEl.getBoundingClientRect();
					const baseLeft = currentRect.left - position.x;
					const baseTop = currentRect.top - position.y;
					position = {
						x: left - baseLeft,
						y: top - baseTop,
					};

					applyPosition();
					changed = true;
				};

				const stop = (stopEvent: PointerEvent): void => {
					handle.removeEventListener('pointermove', onMove);
					handle.removeEventListener('pointerup', stop);
					handle.removeEventListener('pointercancel', stop);
					windowEl.classList.remove('is-resizing');

					if (handle.hasPointerCapture(stopEvent.pointerId)) {
						handle.releasePointerCapture(stopEvent.pointerId);
					}

					if (!changed || !size) return;

					size = clampSize(size);
					applySize();
					applyPosition();

					if (storagePath) {
						write(WINDOW_SIZE_KEY, size);
						write(WINDOW_POSITION_KEY, position);
					}

					onResize?.(size, position);
				};

				handle.addEventListener('pointermove', onMove);
				handle.addEventListener('pointerup', stop);
				handle.addEventListener('pointercancel', stop);
			});
		});
	}

	function initDrag(handle: HTMLElement): void {
		let dragging = false;
		let startPointer: Position = { x: 0, y: 0 };
		let startPosition: Position = { x: 0, y: 0 };

		handle.addEventListener('pointerdown', (event) => {
			if (event.pointerType !== 'mouse' || event.button !== 0 || maximized) return;
			if ((event.target as HTMLElement).closest('button, a, summary, input')) return;

			dragging = true;
			startPointer = { x: event.clientX, y: event.clientY };
			startPosition = { ...position };
			handle.setPointerCapture(event.pointerId);
			windowEl.classList.add('is-dragging');
			event.preventDefault();
		});

		handle.addEventListener('pointermove', (event) => {
			if (!dragging) return;

			position = clampPosition(
				windowEl,
				{
					x: startPosition.x + (event.clientX - startPointer.x),
					y: startPosition.y + (event.clientY - startPointer.y),
				},
				position,
			);
			applyPosition();
		});

		const stop = (event: PointerEvent): void => {
			if (!dragging) return;

			dragging = false;
			windowEl.classList.remove('is-dragging');
			if (handle.hasPointerCapture(event.pointerId)) {
				handle.releasePointerCapture(event.pointerId);
			}
			if (storagePath) write(WINDOW_POSITION_KEY, position);
		};

		handle.addEventListener('pointerup', stop);
		handle.addEventListener('pointercancel', stop);
	}

	return controller;
}

function clampPosition(el: HTMLElement, next: Position, current: Position): Position {
	const rect = el.getBoundingClientRect();
	const baseLeft = rect.left - current.x;
	const baseTop = rect.top - current.y;
	const taskbarHeight = getTaskbarHeight();

	const minX = -baseLeft;
	const maxX = window.innerWidth - rect.width - baseLeft;
	const minY = -baseTop;
	const maxY = window.innerHeight - taskbarHeight - rect.height - baseTop;

	return {
		x: clamp(next.x, minX, maxX),
		y: clamp(next.y, minY, maxY),
	};
}

function init(): void {
	const windowEl = document.querySelector<HTMLElement>('[data-xp-window]');
	if (!windowEl) {
		minimizeCurrentWindow = undefined;
		restoreCurrentWindow = undefined;
		return;
	}
	if (windowEl.dataset.enhanced === 'true') return;
	windowEl.dataset.enhanced = 'true';

	const taskEl = document.querySelector<HTMLAnchorElement>('[data-xp-task]');
	const announcer = document.querySelector<HTMLElement>('[data-xp-announcer]');
	const body = windowEl.querySelector<HTMLElement>('.xp-window-body');
	const path = windowEl.dataset.windowPath || location.pathname;

	const announce = (message: string): void => {
		if (announcer) announcer.textContent = message;
	};

	const controller = createWindowController(windowEl, {
		storagePath: path,
		taskElement: taskEl,
		restoreTarget: () => body,
		draggable: true,
		announce,
		onClose: (windowController) => {
			// Closing a browser window does not navigate. Hide the page window
			// and leave its URL untouched so the visitor lands on the desktop.
			windowController.element.classList.add('is-closed');
			windowController.element.hidden = true;
			taskEl?.remove();
			announce('Window closed.');

			requestAnimationFrame(() => {
				const desktopIcon = [...document.querySelectorAll<HTMLElement>('.xp-desktop-icon')].find(
					(element) => element.offsetParent !== null,
				);
				(desktopIcon ?? document.querySelector<HTMLElement>('.xp-start-button'))?.focus({
					preventScroll: true,
				});
			});
		},
	});

	minimizeCurrentWindow = () => controller.minimize();
	restoreCurrentWindow = () => controller.restore();

	if (taskEl) {
		taskEl.setAttribute('aria-controls', windowEl.id || 'xp-window');
		taskEl.setAttribute('aria-expanded', String(!controller.isMinimized));
		taskEl.addEventListener('click', (event) => {
			event.preventDefault();

			if (controller.isMinimized) {
				controller.restore();
				controller.bringToFront();
			} else if (taskEl.classList.contains('is-active')) {
				controller.minimize();
			} else {
				controller.bringToFront();
			}
		});
	}
}

export function initWindow(): void {
	if (document.readyState === 'loading') {
		document.addEventListener('DOMContentLoaded', init, { once: true });
	} else {
		init();
	}
}
