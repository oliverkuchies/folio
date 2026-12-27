/**
 * Original, XP-inspired shell icons. Each entry is inner SVG markup for a
 * 32×32 viewBox. Keep them simple, flat, and legible at 16px and 32px.
 *
 * These are intentionally original homages, not Microsoft icon assets.
 */
export const shellIconPaths = {
	start: `
		<rect x="2.5" y="4.5" width="12" height="10" rx="1" fill="#2f7fd4" stroke="#174a80"/>
		<rect x="17.5" y="4.5" width="12" height="10" rx="1" fill="#5aa3f7" stroke="#174a80"/>
		<rect x="2.5" y="17.5" width="12" height="10" rx="1" fill="#3f9e3f" stroke="#245c24"/>
		<rect x="17.5" y="17.5" width="12" height="10" rx="1" fill="#8bc34a" stroke="#245c24"/>
	`,
	computer: `
		<rect x="2.5" y="4.5" width="27" height="19" rx="1.5" fill="#d8d4c8" stroke="#4a4a4a"/>
		<rect x="5" y="7" width="22" height="13" fill="#2f7fd4" stroke="#174a80"/>
		<path d="M5 7h22v4H5z" fill="#5aa3f7" opacity=".8"/>
		<path d="M11 24h10l1.5 4h-13z" fill="#b0aca0" stroke="#4a4a4a" stroke-linejoin="round"/>
		<rect x="9" y="28" width="14" height="1.5" fill="#8a867c"/>
		<circle cx="24.5" cy="21" r="1" fill="#3cff3c"/>
	`,
	home: `
		<path d="M2.5 15.5 16 3.5l13.5 12" fill="none" stroke="#6b4a1f" stroke-width="2.2" stroke-linejoin="round"/>
		<path d="M5.5 14v15h21V14" fill="#f2d38a" stroke="#8a6d3b" stroke-linejoin="round"/>
		<path d="M5.5 14h21v3h-21z" fill="#ffe9ad" opacity=".75"/>
		<rect x="13" y="19" width="6" height="10" fill="#a9743a" stroke="#6b4a1f"/>
		<rect x="8" y="17" width="4" height="4" fill="#8ec7f0" stroke="#4a6b80"/>
		<rect x="20" y="17" width="4" height="4" fill="#8ec7f0" stroke="#4a6b80"/>
	`,
	person: `
		<circle cx="16" cy="16" r="13" fill="#e8eef6" stroke="#4a4a4a"/>
		<path d="M6 27c0-5 4.5-8 10-8s10 3 10 8z" fill="#4a90e2" stroke="#1b3f70" stroke-linejoin="round"/>
		<circle cx="16" cy="12" r="5.5" fill="#f1c9a5" stroke="#8a5f2b"/>
		<path d="M10 11c0-3.5 2.5-5.5 6-5.5s6 2 6 5.5c-2-1.5-3.5-2-6-2s-4 .5-6 2z" fill="#5a3b17"/>
	`,
	folder: `
		<path d="M2.5 7.5h10L15 11h14.5v15.5H2.5z" fill="#e0a800" stroke="#8a6d00" stroke-linejoin="round"/>
		<path d="M2.5 11.5h27v15H2.5z" fill="#ffd95a" stroke="#8a6d00" stroke-linejoin="round"/>
		<path d="M4.5 13.5h23v2h-23z" fill="#fff0a8" opacity=".85"/>
	`,
	'folder-user': `
		<path d="M2.5 7.5h9L14 11h13.5v15.5h-25z" fill="#e0a800" stroke="#8a6d00" stroke-linejoin="round"/>
		<path d="M2.5 11.5h25v15h-25z" fill="#ffd95a" stroke="#8a6d00" stroke-linejoin="round"/>
		<circle cx="22" cy="20" r="4" fill="#4a90e2" stroke="#1b3f70"/>
		<path d="M16 29c0-3.5 3-5.5 6-5.5s6 2 6 5.5z" fill="#4a90e2" stroke="#1b3f70"/>
	`,
	briefcase: `
		<rect x="2.5" y="10" width="27" height="17" rx="1" fill="#b98a4a" stroke="#5a3b17"/>
		<path d="M11 10V7.5a1 1 0 0 1 1-1h8a1 1 0 0 1 1 1V10" fill="none" stroke="#5a3b17" stroke-width="2"/>
		<rect x="2.5" y="15" width="27" height="2" fill="#8a5f2b"/>
		<rect x="13.5" y="13.5" width="5" height="5.5" fill="#e7c06b" stroke="#5a3b17"/>
	`,
	globe: `
		<circle cx="16" cy="16" r="12.5" fill="#3b8ee8" stroke="#1b4f8a"/>
		<path d="M7.5 9.5c5 2.5 12 2.5 17 0M4 16h24M7.5 22.5c5-2.5 12-2.5 17 0" fill="none" stroke="#cfeaff" stroke-width="1.4"/>
		<path d="M16 3.5c-4.5 5-4.5 20 0 25M16 3.5c4.5 5 4.5 20 0 25" fill="none" stroke="#cfeaff" stroke-width="1.2"/>
		<path d="M9 11c2-1 4-1 6 0 1 .5 1 2 0 2.5-2 1-4 1-6 0zM18 19c2-1 4-1 6 0 1 .5 1 2 0 2.5-2 1-4 1-6 0z" fill="#6fcf6f"/>
	`,
	mail: `
		<rect x="2.5" y="6.5" width="27" height="19" rx="1.5" fill="#fff" stroke="#4a4a4a"/>
		<path d="m3 7 13 11L29 7" fill="none" stroke="#4a4a4a" stroke-width="1.5"/>
		<path d="m3 25 9-8m17 8-9-8" fill="none" stroke="#c0c0c0" stroke-width="1"/>
		<rect x="2.5" y="6.5" width="27" height="19" rx="1.5" fill="none" stroke="#4a4a4a"/>
	`,
	network: `
		<rect x="1.5" y="5.5" width="13" height="10" rx="1" fill="#d8d4c8" stroke="#4a4a4a"/>
		<rect x="3" y="7" width="10" height="7" fill="#2f7fd4"/>
		<rect x="17.5" y="16.5" width="13" height="10" rx="1" fill="#d8d4c8" stroke="#4a4a4a"/>
		<rect x="19" y="18" width="10" height="7" fill="#2f7fd4"/>
		<path d="M8 15.5v5h16v-4" fill="none" stroke="#4a4a4a" stroke-width="1.4"/>
		<circle cx="8" cy="21" r="1.5" fill="#3cff3c" stroke="#2a6b2a"/>
		<circle cx="24" cy="16" r="1.5" fill="#3cff3c" stroke="#2a6b2a"/>
	`,
	code: `
		<rect x="3" y="4.5" width="26" height="23" rx="2" fill="#2b2b2b" stroke="#111111"/>
		<path d="M3 9.5h26" stroke="#111111"/>
		<circle cx="6.5" cy="7" r="1" fill="#ff5f56"/>
		<circle cx="9.5" cy="7" r="1" fill="#ffbd2e"/>
		<circle cx="12.5" cy="7" r="1" fill="#27c93f"/>
		<path d="m11 15-4 4 4 4M21 15l4 4-4 4M18 13l-4 12" fill="none" stroke="#7fd1ff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
	`,
	document: `
		<path d="M6 2.5h14l6 6v21H6z" fill="#fff" stroke="#4a4a4a" stroke-linejoin="round"/>
		<path d="M20 2.5v6h6" fill="#d9d9d9" stroke="#4a4a4a" stroke-linejoin="round"/>
		<path d="M10 13h12M10 17h12M10 21h9M10 25h7" stroke="#7a9cc6" stroke-width="1.5"/>
	`,
	notepad: `
		<rect x="5" y="3" width="22" height="26" rx="1" fill="#fff" stroke="#4a4a4a"/>
		<path d="M5 8h22" stroke="#4a4a4a"/>
		<g stroke="#9cc3e8" stroke-width="1.3">
			<path d="M9 12h14M9 16h14M9 20h14M9 24h10"/>
		</g>
		<path d="M10 3v5M15 3v5M20 3v5M25 3v5" stroke="#4a4a4a"/>
	`,
	error: `
		<circle cx="16" cy="16" r="13" fill="#d33" stroke="#7a0000"/>
		<path d="m10.5 10.5 11 11M21.5 10.5l-11 11" stroke="#fff" stroke-width="3" stroke-linecap="round"/>
	`,
	volume: `
		<path d="M3.5 12H9l7-6v20l-7-6H3.5z" fill="#e0e0e0" stroke="#4a4a4a" stroke-linejoin="round"/>
		<path d="M20.5 11c2 2 2 8 0 10M24 8c4 4 4 12 0 16" fill="none" stroke="#4a4a4a" stroke-width="1.5"/>
	`,
	power: `
		<circle cx="16" cy="17" r="10" fill="#e0e0e0" stroke="#4a4a4a" stroke-width="1.5"/>
		<path d="M16 4v9" stroke="#4a4a4a" stroke-width="2"/>
		<path d="M16 10a7 7 0 1 1-4.5 2" fill="none" stroke="#3f9e3f" stroke-width="2" stroke-linecap="round"/>
	`,
} as const;
