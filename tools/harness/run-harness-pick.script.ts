import { pickTicketForFreeStream, printResult } from './harness';
import { HARNESS } from './harness-settings';

await printResult(() => pickTicketForFreeStream(HARNESS));
