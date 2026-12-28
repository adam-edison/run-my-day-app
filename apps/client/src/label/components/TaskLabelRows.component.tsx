import { toChosenLabels } from '@run-my-day/core/label';
import { useRouter } from 'expo-router';
import { useState } from 'react';

import { DetailRow } from '../../layout/components/DetailRow.component';
import { useLabels } from '../hooks/use-labels.hook';
import type { TaskLabelRowsProps } from '../label.domain';
import { CategoryPicker } from './CategoryPicker.component';
import { LabelIcon } from './LabelIcon.component';
import { LabelsPicker } from './LabelsPicker.component';
import { TagNames } from './TagNames.component';

export function TaskLabelRows({ categoryId, tagIds, canEdit, onChange }: TaskLabelRowsProps) {
  const router = useRouter();
  const list = useLabels();
  const [openPicker, setOpenPicker] = useState<'category' | 'tags' | null>(null);
  const [category] = toChosenLabels(list.labels, categoryId === null ? [] : [categoryId]);
  const tags = toChosenLabels(list.labels, tagIds);
  const tagNames = tags.map(tag => tag.name).join(', ');

  return (
    <>
      <DetailRow
        label="Category"
        icon={<LabelIcon kind="category" color={category?.color ?? null} />}
        value={category?.name ?? 'None'}
        isEmpty={category === undefined}
        arrow="dialog"
        canPress={canEdit}
        onPress={() => setOpenPicker('category')}
      />
      <DetailRow
        label="Tags"
        icon={<LabelIcon kind="tag" color={null} />}
        value={tags.length === 0 ? 'None' : tagNames}
        badge={tags.length === 0 ? undefined : <TagNames tags={tags} size={15} />}
        isEmpty={tags.length === 0}
        arrow="dialog"
        canPress={canEdit}
        onPress={() => setOpenPicker('tags')}
      />
      {openPicker === 'category' && (
        <CategoryPicker
          list={list}
          categoryId={categoryId}
          onChoose={id => {
            setOpenPicker(null);
            onChange({ categoryId: id });
          }}
          onEditList={() => {
            setOpenPicker(null);
            router.push('/settings/categories');
          }}
          onClose={() => setOpenPicker(null)}
        />
      )}
      {openPicker === 'tags' && (
        <LabelsPicker
          kind="tag"
          list={list}
          chosenTitle="On this task"
          chosenIds={tagIds}
          onChange={ids => onChange({ tagIds: ids })}
          onEditList={() => {
            setOpenPicker(null);
            router.push('/settings/tags');
          }}
          onClose={() => setOpenPicker(null)}
        />
      )}
    </>
  );
}
