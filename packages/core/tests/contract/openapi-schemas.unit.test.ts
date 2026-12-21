import { oc } from '@orpc/contract';
import { OpenAPIGenerator } from '@orpc/openapi';
import { ZodToJsonSchemaConverter } from '@orpc/zod/zod4';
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

    it('documents reading and saving a task by ID, with no way to delete it', async () => {
      const generator = new OpenAPIGenerator({
        schemaConverters: [new ZodToJsonSchemaConverter()],
      });
      const document = await generator.generate(contract);

      expect(document.paths?.['/tasks/{id}']).toMatchObject({
        get: { summary: 'Get a task' },
        patch: { summary: "Save a task's title, status, notes, steps, and due date" },
      });
      expect(document.paths?.['/tasks/{id}']).not.toHaveProperty('delete');
    });

    it('documents archiving and restoring a routine by ID, with no way to delete it', async () => {
      const generator = new OpenAPIGenerator({
        schemaConverters: [new ZodToJsonSchemaConverter()],
      });
      const document = await generator.generate(contract);

      expect(document.paths?.['/routines/{id}/archive']).toMatchObject({
        post: { summary: 'Archive a routine' },
      });
      expect(document.paths?.['/routines/{id}/restore']).toMatchObject({
        post: { summary: 'Restore an archived routine' },
      });
      expect(document.paths?.['/routines/{id}']).not.toHaveProperty('delete');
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
