import { format } from 'node:util';

const unexpectedOutput: string[] = [];

beforeEach(() => {
  for (const method of ['warn', 'error'] as const) {
    jest.spyOn(console, method).mockImplementation((...values: unknown[]) => {
      unexpectedOutput.push(`console.${method}: ${format(...values)}`);
    });
  }
});

afterEach(() => {
  const output = unexpectedOutput.splice(0);

  if (output.length > 0) {
    throw new Error(`The test wrote unexpected console output:\n\n${output.join('\n\n')}`);
  }
});
