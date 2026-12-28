const STATUS_FIELD_ID = 7;
const FIRST_ITEM_ID = 9000;

interface ItemTicket {
  number: number;
  title: string;
  status: string;
  milestone: string;
  labels: string[];
  author?: string;
  openBlockers?: number;
  milestoneState?: string;
}

export function makeBuildOrder(titles: Record<number, string>): object[] {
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

export function makeProjectItem(ticket: ItemTicket): object {
  const { number, title, status, milestone, labels, author = 'developer' } = ticket;
  const { openBlockers = 0, milestoneState = 'open' } = ticket;
  return {
    id: FIRST_ITEM_ID + number,
    node_id: `item-node-${number}`,
    content_type: 'Issue',
    content: {
      number,
      user: { login: author },
      title,
      state: 'open',
      milestone: { title: milestone, state: milestoneState },
      labels: labels.map(name => ({ name })),
      issue_dependencies_summary: { blocked_by: openBlockers },
    },
    fields: [{ id: STATUS_FIELD_ID, name: 'Status', value: { name: { raw: status } } }],
  };
}
