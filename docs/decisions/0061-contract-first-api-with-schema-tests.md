# DR-0061: Contract-First API with Schema Tests

**Status:** Accepted  
**Date:** 2026-11-30

## Context

The zero-trust validation principle states that data is validated at every boundary. Data enters Run My Day at these boundaries:

- Requests to the server, from the app, the REST API (DR-0057), and the MCP program (DR-0058).
- Responses from Google Calendar (DR-0021) and Google's push notifications (DR-0087).
- Environment variables, which Varlock checks (DR-0081).
- The activity log's JSON column, which a Zod schema checks before each write (DR-0052).

oRPC facts:

- A procedure can validate its input with an input schema and its output with an output schema.
- Only the handler is required, so a procedure without an input schema is allowed.
- In contract-first development, a contract lists each procedure with its input and output schemas. The server implements the contract, and oRPC enforces the contract at runtime.
- oRPC can generate an OpenAPI document from a contract.

OWASP advises validating on the server even when the client checks the same fields, and accepting only values that the rules allow.

Example: a new procedure `tasks.archive` is added with a handler and no input schema. A request with an extra field reaches the handler unchecked.

## Decision

- Every server procedure is defined in an oRPC contract with an input schema and an output schema.
- The server implements the contract.
- A test generates the OpenAPI document from the contract. The test fails when any operation has no request schema or no response schema.
- Google Calendar responses and push notification headers are parsed with Zod schemas in the one module that calls Google.
- A test gives that module malformed Google responses and checks that each one is rejected.

Example: the pull request that adds `tasks.archive` without an input schema fails the OpenAPI schema test. The failure shows the operation. A Google response with a missing event ID is rejected by the Google module, and its test shows the rejection.

## Alternatives Considered

A custom ESLint rule that requires an input schema, rejected:

- The rule would be custom code to maintain.
- The rule cannot see a schema built in another file.

Code review only, rejected:

- A reviewer can miss a procedure without a schema.

## Rationale

- The contract defines each procedure's schemas in one place, and oRPC enforces them at runtime.
- The OpenAPI document already exists for the REST API, so the test reuses it.
- One module for Google keeps one place where outside data from Google is parsed.

## Consequences

- Every procedure needs an output schema, including procedures that return nothing.
- The contract and the implementation are separate files.

## Assumptions

- A test over the generated OpenAPI document finds every procedure without an input or output schema. Not found in official sources as of 2026-11-30.

## Sources

### [Procedure | oRPC](https://orpc.dev/docs/procedure)

Retrieved 2026-11-30.

- Only the handler is required.

  > The `.handler` method is the only required step.

- When a procedure has input schemas, fields that no schema defines are dropped before the handler runs.

  > Fields no schema defines are dropped before the handler runs.

### [Contract Implementation | oRPC](https://orpc.dev/docs/contract-first/implement-contract)

Retrieved 2026-11-30.

- oRPC enforces the contract at runtime.

  > This enables full type-checking and runtime contract enforcement.

### [OpenAPI Specification | oRPC](https://orpc.dev/docs/openapi/openapi-specification)

Retrieved 2026-11-30.

- oRPC can generate an OpenAPI document from a contract.

  > OpenAPIGenerator turns a contract or a router into an OpenAPI document.

### [Input Validation Cheat Sheet | OWASP](https://cheatsheetseries.owasp.org/cheatsheets/Input_Validation_Cheat_Sheet.html)

Retrieved 2026-11-30.

- Validation runs on the server even when the client checks the same fields.

  > Validate on the server even when the browser checks the same fields.

- Only values that the rules allow are accepted.

  > Define what the application accepts and reject values outside those rules.
