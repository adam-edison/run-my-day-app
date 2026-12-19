import { z } from 'zod';

export const changeIdShape = { changeId: z.uuid().optional() };
