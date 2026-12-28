import { CategoryPicker } from '../../label/components/CategoryPicker.component';
import { LabelIcon } from '../../label/components/LabelIcon.component';
import { LabelsPicker } from '../../label/components/LabelsPicker.component';
import { TagNames } from '../../label/components/TagNames.component';
import { useTaskLabels } from '../../label/hooks/use-task-labels.hook';
import type { LabelChipsProps } from '../quick-add.domain';
import { QuickAddChip } from './QuickAddChip.component';

const iconSize = 17;

export function LabelChips({
  categoryId,
  tagIds,
  canChoose,
  onChangeCategory,
  onChangeTags,
}: LabelChipsProps) {
  const { list, openPicker, setOpenPicker, category, tags, tagNames } = useTaskLabels({
    categoryId,
    tagIds,
  });

  return (
    <>
      <QuickAddChip
        label="Category"
        leading={<LabelIcon kind="category" color={category?.color ?? null} size={iconSize} />}
        text={category?.name ?? 'Category'}
        isChosen={category !== undefined}
        canChoose={canChoose}
        onPress={() => setOpenPicker('category')}
      />
      <QuickAddChip
        label="Tags"
        leading={<LabelIcon kind="tag" color={null} size={iconSize} />}
        text="Tags"
        spokenText={tags.length === 0 ? undefined : tagNames}
        contents={tags.length === 0 ? undefined : <TagNames tags={tags} size={iconSize} isStrong />}
        canChoose={canChoose}
        onPress={() => setOpenPicker('tags')}
      />
      {openPicker === 'category' && (
        <CategoryPicker
          list={list}
          categoryId={categoryId}
          onChoose={id => {
            setOpenPicker(null);
            onChangeCategory(id);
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
          onChange={onChangeTags}
          onClose={() => setOpenPicker(null)}
        />
      )}
    </>
  );
}
