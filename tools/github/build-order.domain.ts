import { IN_PROGRESS, TODO } from './github.domain';

const STATUS_ORDER = [IN_PROGRESS, TODO];

interface OrderedTicket {
  milestone: string | null;
  status: string;
}

export function sortInBuildOrder<Ticket extends OrderedTicket>(tickets: Ticket[]): Ticket[] {
  return [...tickets].sort(
    (first, second) =>
      compareMilestones(first.milestone, second.milestone) ||
      findStatusPlace(first) - findStatusPlace(second)
  );
}

export function compareMilestones(first: string | null, second: string | null): number {
  if (first === second) {
    return 0;
  }

  if (first === null) {
    return 1;
  }

  if (second === null) {
    return -1;
  }

  return first.localeCompare(second);
}

function findStatusPlace({ status }: OrderedTicket): number {
  const place = STATUS_ORDER.indexOf(status);
  return place === -1 ? STATUS_ORDER.length : place;
}
