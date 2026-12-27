/**
 * Shared date formatting for content that appears in both the XP desktop
 * window and the in-page Internet Explorer "websites".
 *
 * Dates are formatted in UTC so the output is deterministic across build
 * environments and never shifts a day depending on the server timezone.
 */
export function formatDate(date: Date): string {
	return new Intl.DateTimeFormat('en-GB', {
		day: 'numeric',
		month: 'short',
		year: 'numeric',
		timeZone: 'UTC',
	}).format(date);
}
