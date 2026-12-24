import { beginTicket } from './begin-ticket';
import { printResult } from './harness';
import { readHarness } from './harness-settings';

const [, , ticketNumber] = process.argv;

await printResult(() => {
  const harness = readHarness();
  return beginTicket(harness, process.cwd(), ticketNumber);
});
