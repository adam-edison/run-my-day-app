import { saveTestResult } from './failed-test-store';
import { showProgram } from './shown-program';

const VITEST_ARGS = ['vitest', 'related', '--run', '--project', 'unit', '--passWithNoTests'];
const [, , ...changedFiles] = process.argv;

const result = await showProgram('npx', [...VITEST_ARGS, ...changedFiles]);
await saveTestResult(process.cwd(), { ran: [], ...result });
process.exitCode = result.exitCode;
