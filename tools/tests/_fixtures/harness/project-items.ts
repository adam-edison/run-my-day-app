export const STATUS_FIELD_ID = 7;
export const IN_PROGRESS_OPTION_ID = 'in-progress-option';
const FIRST_ITEM_ID = 9000;

interface ProjectTicket {
  number: number;
  title: string;
  status: string;
  milestone: string;
  labels: string[];
}

export function toBuildOrderItems(titles: Record<number, string>): object[] {
  return Object.entries(titles).map(([number, title]) =>
    makeProjectItem({
      number: Number(number),
      title,
      status: 'Todo',
      milestone: '3. Alpha 0',
      labels: [`area: ${number}`],
    })
  );
}

export function makeProjectItem(ticket: ProjectTicket): object {
  const { number, title, status, milestone, labels } = ticket;
  return {
    id: FIRST_ITEM_ID + number,
    content_type: 'Issue',
    content: {
      number,
      title,
      milestone: { title: milestone },
      labels: labels.map(name => ({ name })),
    },
    fields: [{ id: STATUS_FIELD_ID, name: 'Status', value: { name: { raw: status } } }],
  };
}
