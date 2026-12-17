export interface ServerTask {
  id: string;
  title: string;
  status: string;
  due: { date: string; time: string | null } | null;
  steps: { id: string; title: string; status: string }[];
}
