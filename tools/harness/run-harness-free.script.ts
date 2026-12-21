import { freeStreamByNumber, printResult } from './harness';
import { HARNESS } from './harness-settings';

const [, , streamText] = process.argv;

await printResult(() => freeStreamByNumber(HARNESS, streamText));
