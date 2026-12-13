import { defineCollection, z } from "astro:content";

const posts = defineCollection({
  type: "content",
  schema: z.object({
    title: z.string(),
    deck: z.string(),
    category: z.enum(["World", "Politics", "Business", "Technology", "Culture"]),
    cover: z.string().optional(),
    coverCaption: z.string().optional(),
    shareImage: z.object({
      path: z.string().regex(/^\/share\/[a-z0-9-]+\.jpg$/),
      alt: z.string().min(1),
      width: z.number().int().positive(),
      height: z.number().int().positive(),
    }).optional(),
    publishDate: z.string(), // YYYY-MM-DD
    publishTime: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/).optional(), // HH:mm
    updatedDate: z.string().optional(),
    author: z.string().default("The National Angle Desk"),
    tags: z.array(z.string()).default([]),
    sources: z.array(z.object({
      title: z.string(),
      url: z.string().url(),
    })).default([]),
    featured: z.boolean().default(false),
  }),
});

export const collections = { posts };
