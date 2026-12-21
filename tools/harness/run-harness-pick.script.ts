import { pickTicketForFreeStream } from './harness';
import { HARNESS, printResult } from './harness-settings';

await printResult(() => pickTicketForFreeStream(HARNESS));
