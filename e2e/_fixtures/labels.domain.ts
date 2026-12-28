export interface LabelSetup {
  kind: 'category' | 'tag';
  name: string;
  color?: string;
  parentId?: string | null;
}

export interface LongLabels {
  categoryId: string;
  tagIds: string[];
}
