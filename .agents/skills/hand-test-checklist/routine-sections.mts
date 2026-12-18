import {
  escapeHtml,
  listTickets,
  passedTickets,
  readHandTest,
  readJson,
  readMergeQueue,
  ticketOf,
  ticketPullRequests,
  type Places,
} from './hand-tests.mts';
import { pruneLeftovers } from './merge-cleanup.mts';
import type { Leftover, Routine, RoutinePullRequest } from './routine.mts';

export interface RoutineSections {
  notes: string;
  notSetUp: string;
  leftovers: string;
}

export async function routineSections(
  routine: Routine,
  open: RoutinePullRequest[]
): Promise<RoutineSections> {
  return {
    notes: notesSection(routine.places, open),
    notSetUp: notSetUpSection(routine.places, open),
    leftovers: await leftoversSection(routine),
  };
}

function notesSection(places: Places, open: RoutinePullRequest[]): string {
  const queued = new Set(readMergeQueue(places).map(entry => entry.number));
  const rows = passedTickets(places)
    .filter(({ ticket, notes }) => {
      const pullRequests = ticketPullRequests(ticket, open);
      return notes.length > 0 && pullRequests.some(pullRequest => !queued.has(pullRequest.number));
    })
    .map(({ ticket, notes }) => {
      const title = escapeHtml(readHandTest(places, ticket).title);
      const items = notes.map(note => `<div>${escapeHtml(note)}</div>`).join('');
      return `<li><a href="/${ticket}"><b>#${ticket}</b> ${title}</a>${items}</li>`;
    });
  return rows.length ? `<h1>Notes to handle</h1><ol class="index">${rows.join('\n')}</ol>` : '';
}

function notSetUpSection(places: Places, open: RoutinePullRequest[]): string {
  const tickets = new Set(listTickets(places));
  const queued = new Set(readMergeQueue(places).map(entry => entry.number));
  const rows = open
    .filter(pullRequest => !queued.has(pullRequest.number))
    .filter(pullRequest => !tickets.has(ticketOf(pullRequest.headRefName) ?? ''))
    .sort((first, second) => first.number - second.number)
    .map(pullRequest => {
      const title = escapeHtml(pullRequest.title);
      return `<li><a href="${pullRequest.url}" target="_blank"><b>#${pullRequest.number}</b> ${title}</a></li>`;
    });
  return rows.length ? `<h1>Not set up yet</h1><ol class="index">${rows.join('\n')}</ol>` : '';
}

async function leftoversSection(routine: Routine): Promise<string> {
  await pruneLeftovers(routine);
  const rows = readJson<Leftover[]>(routine.places.leftoversFile, []).map(leftover => {
    const name = `${leftover.kind === 'branch' ? 'Branch' : 'Worktree'} ${leftover.name}`;
    return `<li><b>${escapeHtml(name)}</b><div>${escapeHtml(leftover.reason)}</div></li>`;
  });
  const heading = '<h1>Left after merges</h1>';
  return rows.length ? `${heading}<ol class="index">${rows.join('\n')}</ol>` : '';
}
