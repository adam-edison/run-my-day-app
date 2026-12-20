import assert from 'node:assert';

import type { AnyContractRouter } from '@orpc/contract';
import {
  expandUnionSchema,
  isAnySchema,
  isNeverSchema,
  type JSONSchema,
  type OpenAPI,
  OpenAPIGenerator,
} from '@orpc/openapi';
import { ZodToJsonSchemaConverter } from '@orpc/zod/zod4';

import type {
  DocumentOperation,
  DocumentResponse,
  LabeledOperation,
} from './openapi-operations.domain';

const httpMethods = ['get', 'put', 'post', 'delete', 'patch'] as const;

export async function listSchemaProblems(router: AnyContractRouter): Promise<string[]> {
  const generator = new OpenAPIGenerator({ schemaConverters: [new ZodToJsonSchemaConverter()] });
  const document = await generator.generate(router);
  const operations = listOperations(document);
  const requestProblems = operations
    .filter(({ operation }) => !hasRequestSchema(operation))
    .map(({ label }) => `${label} has no request schema`);
  const responseProblems = operations
    .filter(({ operation }) => !hasResponseSchema(operation))
    .map(({ label }) => `${label} has no response schema`);
  return [...requestProblems, ...responseProblems];
}

function listOperations(document: OpenAPI.Document): LabeledOperation[] {
  const paths = Object.entries({ ...document.paths });
  const operations = paths.flatMap(([path, pathItem]) => listPathOperations(path, pathItem));
  return operations.filter(isLabeledOperation);
}

function listPathOperations(
  path: string,
  pathItem: OpenAPI.PathItemObject | undefined
): DocumentOperation[] {
  return httpMethods.map(method => ({
    label: `${method.toUpperCase()} ${path}`,
    operation: pathItem?.[method],
  }));
}

function isLabeledOperation(operation: DocumentOperation): operation is LabeledOperation {
  return operation.operation !== undefined;
}

function hasRequestSchema(operation: OpenAPI.OperationObject): boolean {
  const requestParts = [operation.requestBody, operation.parameters];
  return requestParts.some(requestPart => requestPart !== undefined);
}

function hasResponseSchema(operation: OpenAPI.OperationObject): boolean {
  const responses = Object.entries({ ...operation.responses });
  const successResponses = responses.filter(([status]) => status.startsWith('2'));
  const schemas = successResponses.flatMap(([, response]) => readContentSchemas(response));
  return schemas.some(isConstrainedSchema);
}

function readContentSchemas(response: DocumentResponse): JSONSchema[] {
  assert(!('$ref' in response), 'Expected an inline response');
  const mediaTypes = Object.values({ ...response.content });
  const schemas = mediaTypes.map(mediaType => mediaType.schema as JSONSchema | undefined);
  return schemas.filter(schema => schema !== undefined);
}

function isConstrainedSchema(schema: JSONSchema): boolean {
  const branches = expandUnionSchema(schema);
  const valueBranches = branches.filter(branch => !isNeverSchema(branch));
  return valueBranches.some(branch => !isAnySchema(branch));
}
