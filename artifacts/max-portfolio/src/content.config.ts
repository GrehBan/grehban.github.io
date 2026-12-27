import { defineCollection } from "astro:content";
import { glob } from "astro/loaders";
import { z } from "astro/zod";

const blog = defineCollection({
  loader: glob({ base: "./src/content/blog", pattern: "**/*.{md,mdx}" }),
  schema: z.object({
    title: z.string(),
    description: z.string(),
    pubDate: z.coerce.date(),
    updatedDate: z.coerce.date().optional(),
    tags: z.array(z.string()).default([]),
    draft: z.boolean().default(false),
    locale: z.enum(["en", "ru"]).default("en"),
  }),
});

const projects = defineCollection({
  loader: glob({ base: "./src/content/projects", pattern: "**/*.{md,mdx}" }),
  schema: z.object({
    title: z.string(),
    tagline: z.string(),
    description: z.string(),
    status: z.string().optional(),
    order: z.number().int().min(1),
    pythonVersion: z.string().optional(),
    repoUrl: z.url(),
    docsUrl: z.url().optional(),
    cover: z.string(),
    tags: z.array(z.string()).default([]),
    locale: z.enum(["en", "ru"]).default("en"),
  }),
});

export const collections = { blog, projects };
