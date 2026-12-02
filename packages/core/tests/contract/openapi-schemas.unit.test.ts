import { oc } from '@orpc/contract';
import { describe, expect, it } from 'vitest';
import { z } from 'zod';

import { contract } from '../../src/contract/contract';
import { listSchemaProblems } from '../_fixtures/openapi-operations';

const taskSchema = z.strictObject({ id: z.uuid(), title: z.string() });

const taskListSchema = z.array(taskSchema);

const contractWithoutSchemas = {
  tasks: {
    list: oc.route({ method: 'GET', path: '/tasks' }).output(taskListSchema),
    archive: oc.route({ method: 'POST', path: '/tasks/archive' }).input(taskSchema),
  },
};

describe('with the API contract', () => {
  it('has request and response schemas', async () => {
    const problems = await listSchemaProblems(contract);
    expect(problems).toEqual([]);
  });
});

describe('with procedures without schemas', () => {
  it('reports each missing schema', async () => {
    const problems = await listSchemaProblems(contractWithoutSchemas);

    expect(problems).toEqual([
      'GET /tasks has no request schema',
      'POST /tasks/archive has no response schema',
    ]);
  });
});
