import { isRecord, readEndpointList, type ApiRecord } from './github-api';
import type { BuildOrderTicket, Harness } from './harness.domain';
import { describeHarnessError, HarnessError } from './harness.error';

const CANNOT_READ = 'Cannot read the build order';
const OPEN_ISSUES_QUERY = 'is:issue is:open';
const PAGE_SIZE = '100';

export async function readBuildOrder(harness: Harness): Promise<BuildOrderTicket[]> {
  const { owner, number, statusFieldId } = harness.settings.buildOrderProject;
  const query = new URLSearchParams({
    q: OPEN_ISSUES_QUERY,
    fields: String(statusFieldId),
    per_page: PAGE_SIZE,
  });
  const endpoint = `users/${owner}/projectsV2/${number}/items?${query}`;
  const items = await readProjectItems(harness, endpoint);
  const issues = items.filter(item => item.content_type === 'Issue');
  return issues.map(item => toTicket(item, statusFieldId));
}

async function readProjectItems(harness: Harness, endpoint: string): Promise<ApiRecord[]> {
  try {
    return await readEndpointList(harness, endpoint);
  } catch (error) {
    throw new HarnessError(`${CANNOT_READ}: ${describeHarnessError(error)}`);
  }
}

function toTicket(item: ApiRecord, statusFieldId: number): BuildOrderTicket {
  const content = toRecord(item.content);
  const milestoneTitle = toRecord(content.milestone).title;
  const labelNames = toRecords(content.labels).map(label => label.name);
  return {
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
