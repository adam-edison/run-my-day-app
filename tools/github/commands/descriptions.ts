import type { Comment, ProjectTicket, Ticket } from '../github.domain';
import { removeOwnPostMarker } from '../own-post.domain';

export function describeTicket(ticket: ProjectTicket | Ticket): string {
  const { number, isOpen, milestone, title, labels } = ticket;
  const state = isOpen ? 'Open' : 'Closed';
  const status = 'status' in ticket && ticket.status !== '' ? ticket.status : state;
  return joinParts([
    `#${number}`,
    status,
    milestone ?? 'No milestone',
    title,
    ...(labels.length === 0 ? [] : [labels.join(', ')]),
  ]);
}

export function describeComment({ id, author, postedAt, url, body }: Comment): string[] {
  return [joinParts([`Comment ${id}`, author, postedAt, url]), removeOwnPostMarker(body), ''];
}

export function joinParts(parts: string[]): string {
  return parts.join(' | ');
}
