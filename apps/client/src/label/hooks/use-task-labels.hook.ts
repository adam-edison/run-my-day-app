import { toChosenLabels } from '@run-my-day/core/label';
import { useState } from 'react';

import type { TaskLabelValues } from '../label.domain';
import { useLabels } from './use-labels.hook';

export function useTaskLabels({ categoryId, tagIds }: TaskLabelValues) {
  const list = useLabels();
  const [openPicker, setOpenPicker] = useState<'category' | 'tags' | null>(null);
  const [category] = toChosenLabels(list.labels, categoryId === null ? [] : [categoryId]);
  const tags = toChosenLabels(list.labels, tagIds);
  const tagNames = tags.map(tag => tag.name).join(', ');
  return { list, openPicker, setOpenPicker, category, tags, tagNames };
}
