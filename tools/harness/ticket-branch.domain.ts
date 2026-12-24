const TICKET_BRANCH = /^(?:reference\/)?(\d+)-/;

export function readTicketNumber(branch: string): number | undefined {
  const number = TICKET_BRANCH.exec(branch)?.[1];
  return number === undefined ? undefined : Number(number);
}

export function nameTicketBranch(ticketNumber: number, title: string): string {
  const plainLetters = title.normalize('NFKD').replaceAll(/[\u0300-\u036F'\u2019]/g, '');
  const words = plainLetters.toLowerCase().match(/[a-z0-9]+/g) ?? ['ticket'];
  return [ticketNumber, ...words].join('-');
}
