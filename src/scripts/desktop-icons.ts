/**
 * Desktop shortcut positioning.
 *
 * Icons start in the normal grid column (the no-JS layout). Once this script
 * runs, the list becomes an overlay and each shortcut can be dragged anywhere
 * inside the desktop area. Positions are stored in localStorage so a layout
 * survives navigation and return visits.
 */

const STORAGE_KEY = 'xp:desktop:icon-positions:v1';
const DRAG_THRESHOLD = 4;
const FALLBACK_ICON_GAP = 4;
const WINDOW_GAP = 4;

interface IconPosition {
	x: number;
	y: number;
}

type StoredPositions = Record<string, IconPosition>;

interface DesktopIconController {
	refresh(): void;
}

const controllers = new WeakMap<HTMLElement, DesktopIconController>();

function readPositions(): StoredPositions {
	try {
		const raw = localStorage.getItem(STORAGE_KEY);
		if (raw === null) return {};

		const parsed: unknown = JSON.parse(raw);
		if (!parsed || typeof parsed !== 'object') return {};

		const positions: StoredPositions = {};
		for (const [id, value] of Object.entries(parsed as Record<string, unknown>)) {
			if (!value || typeof value !== 'object') continue;
			const { x, y } = value as Partial<IconPosition>;
			if (typeof x === 'number' && Number.isFinite(x) && typeof y === 'number' && Number.isFinite(y)) {
				positions[id] = { x, y };
			}
		}
		return positions;
	} catch {
		return {};
	}
}

function writePositions(positions: StoredPositions): void {
	try {
		localStorage.setItem(STORAGE_KEY, JSON.stringify(positions));
	} catch {
		/* Storage can be unavailable in private contexts. */
	}
}

function clamp(value: number, min: number, max: number): number {
	return Math.min(Math.max(value, min), Math.max(min, max));
}

function getIconGap(container: HTMLElement): number {
	const value = Number.parseFloat(
		getComputedStyle(container).getPropertyValue('--xp-desktop-icon-gap'),
	);
	return Number.isFinite(value) ? value : FALLBACK_ICON_GAP;
}

function clampPosition(
	container: HTMLElement,
	item: HTMLElement,
	position: IconPosition,
): IconPosition {
	return {
		x: clamp(position.x, 0, container.clientWidth - item.offsetWidth),
		y: clamp(position.y, 0, container.clientHeight - item.offsetHeight),
	};
}

function applyPosition(item: HTMLElement, position: IconPosition): void {
	item.style.transform = `translate3d(${Math.round(position.x)}px, ${Math.round(position.y)}px, 0)`;
}

/** Keep a dropped icon out from under an open window when a side has room. */
function keepOutsideWindows(
	container: HTMLElement,
	item: HTMLElement,
	position: IconPosition,
): IconPosition {
	let { x, y } = clampPosition(container, item, position);
	const width = item.offsetWidth;
	const height = item.offsetHeight;
	const area = container.getBoundingClientRect();
	const windows = Array.from(
		container.parentElement?.querySelectorAll<HTMLElement>(
			'.xp-window:not(.is-minimized):not(.is-closed):not([hidden])',
		) ?? [],
	);

	for (const windowEl of windows) {
		const rect = windowEl.getBoundingClientRect();
		if (rect.width === 0 || rect.height === 0) continue;

		const left = rect.left - area.left;
		const top = rect.top - area.top;
		const right = left + rect.width;
		const bottom = top + rect.height;

		const overlaps = x < right && x + width > left && y < bottom && y + height > top;
		if (!overlaps) continue;

		const leftX = left - width - WINDOW_GAP;
		const rightX = right + WINDOW_GAP;
		const canGoLeft = leftX >= 0;
		const canGoRight = rightX + width <= container.clientWidth;
		const iconCenter = x + width / 2;
		const windowCenter = (left + right) / 2;

		if (iconCenter < windowCenter) {
			if (canGoLeft) x = leftX;
			else if (canGoRight) x = rightX;
		} else if (canGoRight) {
			x = rightX;
		} else if (canGoLeft) {
			x = leftX;
		}
	}

	return clampPosition(container, item, { x, y });
}

function enhance(container: HTMLElement): void {
	const items = Array.from(
		container.querySelectorAll<HTMLElement>('.xp-desktop-icon-item'),
	).filter((item) => item.dataset.iconId);

	if (items.length === 0) return;

	const stored = readPositions();
	const positions = new Map<string, IconPosition>();

	container.dataset.movable = 'true';
	container.classList.add('is-movable');

	const refresh = (): void => {
		const heights = items.map((item) => item.offsetHeight);
		const totalHeight = heights.reduce((sum, height) => sum + height, 0);
		const gap =
			items.length > 1
				? Math.min(
						getIconGap(container),
						Math.max(0, (container.clientHeight - totalHeight) / (items.length - 1)),
					)
				: 0;

		let cursor = 0;
		items.forEach((item, index) => {
			const id = item.dataset.iconId;
			if (!id) return;

			const base = stored[id] ?? { x: 0, y: cursor };
			const position = clampPosition(container, item, base);
			positions.set(id, position);
			applyPosition(item, position);
			cursor += heights[index] + gap;
		});
	};

	const persist = (id: string, position: IconPosition): void => {
		stored[id] = { x: Math.round(position.x), y: Math.round(position.y) };
		writePositions(stored);
	};

	container.addEventListener(
		'click',
		(event) => {
			const target = event.target as Element | null;
			const item = target?.closest<HTMLElement>('.xp-desktop-icon-item');
			if (item?.dataset.suppressClick !== 'true') return;

			event.preventDefault();
			event.stopPropagation();
			delete item.dataset.suppressClick;
		},
		true,
	);

	items.forEach((item) => {
		const id = item.dataset.iconId;
		const link = item.querySelector<HTMLAnchorElement>('a.xp-desktop-icon');
		if (!id || !link) return;

		link.draggable = false;
		link.addEventListener('dragstart', (event) => event.preventDefault());

		let gesture:
			| {
					pointerId: number;
					startX: number;
					startY: number;
					origin: IconPosition;
					moved: boolean;
			  }
			| undefined;

		const finish = (event: PointerEvent, cancelled: boolean): void => {
			if (!gesture || event.pointerId !== gesture.pointerId) return;

			const { origin, moved } = gesture;
			gesture = undefined;

			if (link.hasPointerCapture(event.pointerId)) {
				link.releasePointerCapture(event.pointerId);
			}
			if (!moved) return;

			container.classList.remove('is-dragging');
			item.classList.remove('is-dragging');

			if (cancelled) {
				positions.set(id, origin);
				applyPosition(item, origin);
				return;
			}

			const finalPosition = keepOutsideWindows(container, item, positions.get(id) ?? origin);
			positions.set(id, finalPosition);
			applyPosition(item, finalPosition);
			persist(id, finalPosition);

			// A drop can still produce a click; swallow that one so it does not navigate.
			item.dataset.suppressClick = 'true';
			window.setTimeout(() => {
				delete item.dataset.suppressClick;
			}, 0);
		};

		link.addEventListener('pointerdown', (event) => {
			if (event.button !== 0 || !event.isPrimary) return;

			const origin = positions.get(id);
			if (!origin) return;

			gesture = {
				pointerId: event.pointerId,
				startX: event.clientX,
				startY: event.clientY,
				origin: { ...origin },
				moved: false,
			};
			link.setPointerCapture(event.pointerId);
		});

		link.addEventListener('pointermove', (event) => {
			if (!gesture || event.pointerId !== gesture.pointerId) return;

			const dx = event.clientX - gesture.startX;
			const dy = event.clientY - gesture.startY;

			if (!gesture.moved) {
				if (Math.hypot(dx, dy) < DRAG_THRESHOLD) return;
				gesture.moved = true;
				container.classList.add('is-dragging');
				item.classList.add('is-dragging');
			}

			const next = clampPosition(container, item, {
				x: gesture.origin.x + dx,
				y: gesture.origin.y + dy,
			});
			positions.set(id, next);
			applyPosition(item, next);
			event.preventDefault();
		});

		link.addEventListener('pointerup', (event) => finish(event, false));
		link.addEventListener('pointercancel', (event) => finish(event, true));
		link.addEventListener('lostpointercapture', (event) => finish(event, true));
	});

	refresh();
	controllers.set(container, { refresh });
}

function refreshAll(): void {
	document
		.querySelectorAll<HTMLElement>('.xp-desktop-area > [data-desktop-icons]:not(.is-compact)')
		.forEach((container) => {
			if (container.clientWidth === 0 || container.clientHeight === 0) return;

			const controller = controllers.get(container);
			if (controller) {
				controller.refresh();
			} else {
				enhance(container);
			}
		});
}

let resizeTimer: number | undefined;
let resizeBound = false;

function bindResize(): void {
	if (resizeBound) return;
	resizeBound = true;

	window.addEventListener('resize', () => {
		if (resizeTimer !== undefined) window.clearTimeout(resizeTimer);
		resizeTimer = window.setTimeout(() => {
			resizeTimer = undefined;
			refreshAll();
		}, 120);
	});
}

export function initDesktopIcons(): void {
	bindResize();

	const run = (): void => refreshAll();

	if (document.readyState === 'loading') {
		document.addEventListener('DOMContentLoaded', run, { once: true });
	} else {
		run();
	}
}
