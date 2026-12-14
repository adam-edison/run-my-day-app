export interface TasksAtTheSameTime {
  userId: string;
  createdAt: Date;
  tasks: { id: string; title: string }[];
}
