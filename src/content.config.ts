import { glob } from 'astro/loaders';
import { defineCollection } from 'astro:content';
import { z } from 'astro/zod';

export const collections = {
	work: defineCollection({
		// Load Markdown files in the src/content/work directory.
		loader: glob({ base: './src/content/work', pattern: '**/*.{md,mdx}', }),
		schema: z.object({
			title: z.string(),
			organisation: z.string(),
			description: z.string(),
			publishDate: z.coerce.date(),
			image: z.string().optional(),
			img_alt: z.string().optional(),
		}),
	}),
	blog: defineCollection({
		loader: glob({ base: './src/content/blog', pattern: '**/*.{md,mdx}', }),
		schema: z.object({
			title: z.string(),
			organisation: z.string().optional(),
			description: z.string(),
			publishDate: z.coerce.date(),
			image: z.string().optional(),
			img_alt: z.string().optional(),
		}),
	}),
};
