import { freeStreamByNumber } from './harness';
import { HARNESS, printResult } from './harness-settings';

const [, , streamText] = process.argv;

await printResult(() => freeStreamByNumber(HARNESS, streamText));
