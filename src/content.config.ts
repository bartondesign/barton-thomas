import { defineCollection, z } from 'astro:content';
import { glob } from 'astro/loaders';

const projects = defineCollection({
  loader: glob({ pattern: '**/*.{md,mdx}', base: './src/content/projects' }),
  schema: z.object({
    title: z.string(),
    company: z.string(),
    summary: z.string(),
    year: z.string(),
    role: z.string(),
    disciplines: z.array(z.string()),
    featured: z.boolean(),
    featuredOrder: z.number().optional(),
    theme: z.enum(['light', 'dark']),
    accent: z.string().optional(),
  }),
});

export const collections = { projects };
