/**
 * Single source of truth for the portfolio's desktop shell.
 *
 * To add a desktop shortcut or Start menu item, edit this file only.
 * Components should not hardcode navigation labels or hrefs.
 */

export type ShellIconName =
	| 'start'
	| 'computer'
	| 'home'
	| 'person'
	| 'folder'
	| 'folder-user'
	| 'briefcase'
	| 'globe'
	| 'mail'
	| 'network'
	| 'code'
	| 'document'
	| 'notepad'
	| 'error'
	| 'volume'
	| 'power';

export interface ShellLink {
	readonly id: string;
	/** Visible desktop / Start menu label. */
	readonly label: string;
	readonly href: string;
	readonly icon: ShellIconName;
	/** Accessible name or tooltip, when the visible label needs context. */
	readonly description?: string;
	readonly external?: boolean;
}

export interface StartMenuConfig {
	readonly pinned: readonly ShellLink[];
	readonly places: readonly ShellLink[];
	readonly socials: readonly ShellLink[];
}

/** A blog post or work project available from Start > Work/Blog. */
export interface BrowseItem {
	readonly id: string;
	readonly title: string;
	readonly href: string;
	readonly meta?: string;
}

export interface BrowseGroups {
	readonly work: readonly BrowseItem[];
	readonly blog: readonly BrowseItem[];
}

export const site = {
	name: 'Oliver Kucharzewski',
	email: 'oliver@olidev.com.au',
	avatar: '/assets/oliver.jpg',
} as const;

/** Canonical link objects, reused by both the desktop and the Start menu. */
export const shellLinks = {
	home: {
		id: 'home',
		label: 'Home',
		href: '/',
		icon: 'home',
		description: 'Back to the homepage',
	},
	about: {
		id: 'about',
		label: 'About',
		href: '/about/',
		icon: 'person',
		description: 'About Oliver',
	},
	work: {
		id: 'work',
		label: 'Work',
		href: '/work/',
		icon: 'briefcase',
		description: 'See selected projects',
	},
	blog: {
		id: 'blog',
		label: 'Blog',
		href: '/blog/',
		icon: 'notepad',
		description: 'Read recent posts',
	},
	contact: {
		id: 'contact',
		label: 'Contact',
		href: `mailto:${site.email}`,
		icon: 'mail',
		description: 'Send an email',
	},
	github: {
		id: 'github',
		label: 'GitHub',
		href: 'https://github.com/oliverkuchies',
		icon: 'code',
		description: 'GitHub profile',
		external: true,
	},
	linkedin: {
		id: 'linkedin',
		label: 'LinkedIn',
		href: 'https://www.linkedin.com/in/oliverkucharzewski/',
		icon: 'network',
		description: 'LinkedIn profile',
		external: true,
	},
} satisfies Record<string, ShellLink>;

export const desktopShortcuts = [
	shellLinks.home,
	shellLinks.about,
	shellLinks.work,
	shellLinks.blog,
	shellLinks.contact,
	shellLinks.github,
] satisfies readonly ShellLink[];

export const startMenu = {
	pinned: [shellLinks.work, shellLinks.blog, shellLinks.about],
	places: [shellLinks.home, shellLinks.contact],
	socials: [shellLinks.linkedin, shellLinks.github],
} satisfies StartMenuConfig;
