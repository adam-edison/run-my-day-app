import ChevronDown from 'lucide-react-native/icons/chevron-down';
import { useEffect, useRef, useState } from 'react';
import { Pressable, View } from 'react-native';

import { useChoiceAfterClose } from '../../form/hooks/use-choice-after-close.hook';
import { useLabelChoiceAfterClose } from '../../label/hooks/use-label-choice-after-close.hook';
import { Drawer } from '../../layout/components/Drawer.component';
import { PageLineTitle } from '../../layout/components/PageLineTitle.component';
import type { ViewElement } from '../../layout/layout.domain';
import { useThemeColors } from '../../theme/hooks/use-theme-colors.hook';
import { themedStyles } from '../../theme/themed-styles.hook';
import { iconStrokeWidth } from '../../theme/theme.domain';
import type { TaskViewTitleProps } from '../task-view.domain';
import { toViewLabel } from '../task-view.messages';
import { TaskViewList } from './TaskViewList.component';

export function TaskViewTitle({
  chosenName,
  count,
  onChoose,
  onRename,
  onDelete,
  focusReturnViewId,
  onFocusReturned,
  labelViews,
  ...listProps
}: TaskViewTitleProps) {
  const styles = useStyles();
  const colors = useThemeColors();
  const titleRef = useRef<ViewElement>(null);
  const wasOpen = useRef(false);
  const [isOpen, setIsOpen] = useState(false);
  const rename = useChoiceAfterClose(onRename, true);
  const deletion = useChoiceAfterClose(onDelete, true);
  const labelChoice = useLabelChoiceAfterClose({
    labels: labelViews.list.labels,
    manage: labelViews.manage,
  });

  useEffect(() => {
    if (wasOpen.current && !isOpen) {
      titleRef.current?.focus();
    }
    wasOpen.current = isOpen;
  }, [isOpen]);

  useEffect(() => {
    if (focusReturnViewId !== null && !isOpen) {
      titleRef.current?.focus();
      onFocusReturned();
    }
  }, [focusReturnViewId, isOpen, onFocusReturned]);

  return (
    <>
      <View role="heading" aria-level={2} style={styles.heading}>
        <Pressable
          ref={titleRef}
          role="button"
          aria-label={toViewLabel(chosenName, count)}
          aria-haspopup="dialog"
          style={styles.title}
          onPress={() => setIsOpen(true)}
        >
          <PageLineTitle name={chosenName} count={count} />
          <ChevronDown
            size={16}
            color={colors.mutedForeground}
            strokeWidth={iconStrokeWidth}
            style={styles.chevron}
            aria-hidden
          />
        </Pressable>
      </View>
      <Drawer
        title="Choose a view"
        isOpen={isOpen}
        onDismiss={() => {
          rename.applyChoice();
          deletion.applyChoice();
          labelChoice.applyChoice();
        }}
        onClose={() => setIsOpen(false)}
      >
        <TaskViewList
          {...listProps}
          labelViews={{
            ...labelViews,
            manage: {
              move: labelViews.manage.move,
              openEdit: label => {
                setIsOpen(false);
                labelChoice.edit(label);
              },
              openDelete: label => {
                setIsOpen(false);
                labelChoice.delete(label);
              },
            },
          }}
          focusReturnViewId={null}
          onFocusReturned={onFocusReturned}
          onChoose={id => {
            setIsOpen(false);
            onChoose(id);
          }}
          onRename={id => {
            setIsOpen(false);
            rename.choose(id);
          }}
          onDelete={id => {
            setIsOpen(false);
            deletion.choose(id);
          }}
        />
      </Drawer>
    </>
  );
}

const useStyles = themedStyles(() => ({
  heading: { flex: 1, minWidth: 0, alignItems: 'flex-start' },
  title: { flexDirection: 'row', alignItems: 'center', gap: 6, maxWidth: '100%', height: 43 },
  chevron: { flexShrink: 0 },
}));
