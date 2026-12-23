import { isRecord, patchEndpoint, readEndpointList, type ApiRecord } from './github-api';
import { IN_PROGRESS, type Harness, type ProjectTicket } from './harness.domain';
import { describeHarnessError, HarnessError } from './harness.error';

const CANNOT_READ = 'Cannot read the build order';
const OPEN_ISSUES_QUERY = 'is:issue is:open';
const PAGE_SIZE = '100';

export async function readBuildOrder(harness: Harness): Promise<ProjectTicket[]> {
  const { statusFieldId } = harness.settings.buildOrderProject;
  const query = new URLSearchParams({
    q: OPEN_ISSUES_QUERY,
    fields: String(statusFieldId),
    per_page: PAGE_SIZE,
  });
  const items = await readProjectItems(harness, `${toItemsEndpoint(harness)}?${query}`);
  const issues = items.filter(item => item.content_type === 'Issue');
  return issues.map(item => toTicket(item, statusFieldId));
}

export async function setTicketsInProgress(
  harness: Harness,
  tickets: ProjectTicket[]
): Promise<string[]> {
  const waitingTickets = tickets.filter(ticket => ticket.status !== IN_PROGRESS);
  const lines: string[] = [];

  for (const ticket of waitingTickets) {
    const ticketLines = await setTicketInProgress(harness, ticket);
    lines.push(...ticketLines);
  }

  return lines;
}

async function setTicketInProgress(harness: Harness, ticket: ProjectTicket): Promise<string[]> {
  const { statusFieldId, inProgressOptionId } = harness.settings.buildOrderProject;
  const field = ['-F', `fields[][id]=${statusFieldId}`];
  const option = ['-f', `fields[][value]=${inProgressOptionId}`];

  try {
    const endpoint = `${toItemsEndpoint(harness)}/${ticket.itemId}`;
    await patchEndpoint(harness, endpoint, [...field, ...option]);
    return [];
  } catch (error) {
    const reason = describeHarnessError(error);
    return [`#${ticket.number} was not set to ${IN_PROGRESS}. ${reason}`];
  }
}

function toItemsEndpoint(harness: Harness): string {
  const { owner, number } = harness.settings.buildOrderProject;
  return `users/${owner}/projectsV2/${number}/items`;
}

async function readProjectItems(harness: Harness, endpoint: string): Promise<ApiRecord[]> {
  try {
    return await readEndpointList(harness, endpoint);
  } catch (error) {
    throw new HarnessError(`${CANNOT_READ}: ${describeHarnessError(error)}`);
  }
}

function toTicket(item: ApiRecord, statusFieldId: number): ProjectTicket {
  const content = toRecord(item.content);
  const milestoneTitle = toRecord(content.milestone).title;
  const labelNames = toRecords(content.labels).map(label => label.name);
  return {
    itemId: Number(item.id),
    number: Number(content.number),
    title: String(content.title ?? ''),
    status: readStatus(item, statusFieldId),
    milestone: typeof milestoneTitle === 'string' && milestoneTitle !== '' ? milestoneTitle : null,
    labels: labelNames.filter(name => typeof name === 'string'),
  };
}

function readStatus(item: ApiRecord, statusFieldId: number): string {
  const statusField = toRecords(item.fields).find(field => field.id === statusFieldId);
  const option = toRecord(statusField?.value);
  const name = toRecord(option.name).raw;
  return typeof name === 'string' ? name : '';
}

function toRecord(value: unknown): ApiRecord {
  return isRecord(value) ? value : {};
}

function toRecords(value: unknown): ApiRecord[] {
  return Array.isArray(value) ? (value as unknown[]).filter(isRecord) : [];
}
