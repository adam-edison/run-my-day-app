export interface TaskViewAnswer {
  name: string;
  sorts: { property: string; direction: string }[];
  manualOrder: string[];
}
