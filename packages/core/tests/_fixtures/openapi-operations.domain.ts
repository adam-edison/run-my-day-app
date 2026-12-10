import type { OpenAPI } from '@orpc/openapi';

export interface DocumentOperation {
  label: string;
  operation: OpenAPI.OperationObject | undefined;
}

export interface LabeledOperation {
  label: string;
  operation: OpenAPI.OperationObject;
}

export type DocumentResponse = OpenAPI.ResponseObject | OpenAPI.ReferenceObject;
