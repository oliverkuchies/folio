/**
 * Shared profile copy used by the Home and About pages.
 */

export const pillars = [
	{
		icon: 'terminal-window',
		title: 'End to end',
		description:
			'I take products from planning and architecture through to deployment, with infrastructure, testing and observability built in from the start.',
	},
	{
		icon: 'trophy',
		title: 'Helping teams',
		description:
			'I mentor the engineers around me, share context generously, and try to leave every team a little stronger than I found it.',
	},
	{
		icon: 'strategy',
		title: 'Best practice',
		description:
			'Clean code, thoughtful tests and boring, maintainable systems. I care about the details that keep software healthy for years.',
	},
] as const;

export const toolbox = [
	'TypeScript',
	'JavaScript',
	'Node.js',
	'React',
	'AWS',
	'PHP',
	'Serverless',
	'Pipelines',
	'Terraform',
	'Jest',
	'Cypress',
	'Accessibility',
] as const;
