export interface TasksAtTheSameTime {
  userId: string;
  createdAt: Date;
  tasks: { id: string; title: string }[];
}

export interface ReadDuringDelete {
  userId: string;
  deletedId: string;
}
