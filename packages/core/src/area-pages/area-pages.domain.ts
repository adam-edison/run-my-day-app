import { z } from 'zod';

const areaNameSchema = z.enum(['Home', 'Plan', 'Progress', 'Music']);

export type AreaName = z.infer<typeof areaNameSchema>;

export interface OpenPage {
  key?: string;
  name: string;
  params?: object;
  state?: PageStack;
}

export interface PageStack {
  index?: number;
  routes: readonly OpenPage[];
}

const openPageSchema: z.ZodType<OpenPage> = z.object({
  name: z.string(),
  params: z.looseObject({}).optional(),
  state: z.lazy(() => pageStackSchema).optional(),
});

const openPagesSchema = z.array(openPageSchema).min(1);

const pageStackSchema: z.ZodType<PageStack> = z
  .object({ index: z.int().nonnegative().optional(), routes: openPagesSchema })
  .refine(({ index = 0, routes }) => index < routes.length);

const leftPagesSchema = z.object({
  list: openPageSchema.nullable(),
  pages: openPagesSchema,
});

const pageAreaSchema = z.enum([...areaNameSchema.options, 'none']);

const areaMemorySchema = z.object({
  shown: pageAreaSchema,
  areas: z.partialRecord(areaNameSchema, leftPagesSchema),
});

export const storedAreaMemorySchema = z.object({
  userId: z.string(),
  memory: areaMemorySchema,
});

export type PageArea = z.infer<typeof pageAreaSchema>;

export type AreaMemory = z.infer<typeof areaMemorySchema>;

export const emptyAreaMemory: AreaMemory = { shown: 'none', areas: {} };

export interface AreaMoveInput {
  stack: PageStack;
  memory: AreaMemory;
  area: AreaName;
  closedKeys: readonly string[];
}

export type AreaMove =
  | { type: 'stay' }
  | { type: 'goBack'; count: number }
  | { type: 'openList'; list: OpenPage }
  | { type: 'showPages'; pages: OpenPage[] };

export const landingPages: Record<AreaName, string> = {
  Home: 'index',
  Plan: 'tasks/index',
  Progress: 'history/index',
  Music: 'library/index',
};

export const listPages: ReadonlySet<string> = new Set([
  'index',
  'schedule',
  'routines/index',
  'blocks/index',
  'tasks/index',
  'history/index',
  'library/index',
  'playlists/index',
  'sounds',
]);

export const folderAreas: Partial<Record<string, AreaName>> = {
  index: 'Home',
  day: 'Home',
  schedule: 'Plan',
  routines: 'Plan',
  blocks: 'Plan',
  tasks: 'Plan',
  history: 'Progress',
  library: 'Music',
  playlists: 'Music',
  sounds: 'Music',
};

export const innerPagesBelow: Partial<Record<string, string[]>> = {
  index: [],
  'steps/[step]/music': ['index', 'steps/[step]'],
  'steps/[step]/sounds': ['index', 'steps/[step]'],
  'music-choice': ['index', 'music'],
};
