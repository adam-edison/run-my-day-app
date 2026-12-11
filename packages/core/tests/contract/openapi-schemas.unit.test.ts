import { oc } from '@orpc/contract';
import { describe, expect, it } from 'vitest';
import { z } from 'zod';

import { contract } from '../../src/contract/contract';
import { listSchemaProblems } from '../_fixtures/openapi-operations';

describe('OpenAPI schemas', () => {
  describe('with the API contract', () => {
    it('has request and response schemas', async () => {
      const problems = await listSchemaProblems(contract);

      expect(problems).toEqual([]);
    });
  });

  describe('with procedures without schemas', () => {
    it('reports each missing schema', async () => {
      const taskSchema = z.strictObject({ id: z.uuid(), title: z.string() });
      const contractWithoutSchemas = {
        tasks: {
          list: oc.route({ method: 'GET', path: '/tasks' }).output(z.array(taskSchema)),
          archive: oc.route({ method: 'POST', path: '/tasks/archive' }).input(taskSchema),
        },
      };

      const problems = await listSchemaProblems(contractWithoutSchemas);

      expect(problems).toEqual([
        'GET /tasks has no request schema',
        'POST /tasks/archive has no response schema',
      ]);
    });
  });
});
