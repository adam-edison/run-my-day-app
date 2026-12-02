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

interface DocumentOperation {
  label: string;
  operation: OpenAPI.OperationObject | undefined;
}

interface LabeledOperation {
  label: string;
  operation: OpenAPI.OperationObject;
}

type DocumentResponse = OpenAPI.ResponseObject | OpenAPI.ReferenceObject;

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
  const schemas = successResponses.map(([, response]) => readJsonSchema(response));
  const presentSchemas = schemas.filter(schema => schema !== undefined);
  return presentSchemas.some(isConstrainedSchema);
}

function readJsonSchema(response: DocumentResponse): JSONSchema | undefined {
  assert(!('$ref' in response), 'Expected an inline response');
  return response.content?.['application/json']?.schema as JSONSchema | undefined;
}

function isConstrainedSchema(schema: JSONSchema): boolean {
  const branches = expandUnionSchema(schema);
  const valueBranches = branches.filter(branch => !isNeverSchema(branch));
  return valueBranches.some(branch => !isAnySchema(branch));
}
