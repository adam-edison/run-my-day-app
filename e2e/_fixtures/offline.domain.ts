export interface ServerTask {
  id: string;
  title: string;
  status: string;
  due: { date: string; time: string | null } | null;
  repeat: { ends: { type: string; count?: number; completedCount?: number } } | null;
  steps: { id: string; title: string; status: string }[];
}
