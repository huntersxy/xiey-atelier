import { z } from 'zod';

export const siteSectionIdSchema = z.enum(['writing', 'projects', 'notes', 'lab']);
export type SiteSectionId = z.infer<typeof siteSectionIdSchema>;

export const siteSectionStatusSchema = z.enum(['active', 'planned']);
export type SiteSectionStatus = z.infer<typeof siteSectionStatusSchema>;

export const siteSectionPathSchema = z.enum(['/writing', '/projects', '/notes', '/lab']);
export type SiteSectionPath = z.infer<typeof siteSectionPathSchema>;

export const siteSectionSchema = z.object({
  id: siteSectionIdSchema,
  title: z.string().min(1).max(64),
  summary: z.string().min(1).max(240),
  path: siteSectionPathSchema,
  status: siteSectionStatusSchema,
});
export type SiteSection = z.infer<typeof siteSectionSchema>;

export const siteSectionQuerySchema = z.object({
  status: siteSectionStatusSchema.optional(),
});
export type SiteSectionQuery = z.infer<typeof siteSectionQuerySchema>;

export const siteOverviewSchema = z.object({
  siteName: z.string().min(1).max(64),
  tagline: z.string().min(1).max(200),
  sections: z.array(siteSectionSchema),
  updatedAt: z.iso.datetime(),
});
export type SiteOverview = z.infer<typeof siteOverviewSchema>;

export const healthResponseSchema = z.object({
  status: z.literal('ok'),
  service: z.string().min(1),
  timestamp: z.iso.datetime(),
  uptimeSeconds: z.number().nonnegative(),
});
export type HealthResponse = z.infer<typeof healthResponseSchema>;

export const apiErrorSchema = z.object({
  code: z.string().min(1),
  message: z.string().min(1),
  requestId: z.string().min(1),
});
export type ApiError = z.infer<typeof apiErrorSchema>;
