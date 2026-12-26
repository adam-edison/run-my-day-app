import { useEffect, useRef } from 'react';
import { View } from 'react-native';
import { GestureDetector } from 'react-native-gesture-handler';
import Animated from 'react-native-reanimated';

import { themedStyles } from '../../theme/themed-styles.hook';
import { usePageListDrag } from '../hooks/use-page-list-drag.hook';
import type { DraggablePageListProps } from '../page-list-drag.domain';
import { pageListWindow } from '../page-list.helpers';
import { DraggableRow } from './DraggableRow.component';

export function DraggablePageList<Item>({
  label,
  itemHeight,
  data,
  drag,
  scrollResetKey,
  keyExtractor,
  renderItem,
}: DraggablePageListProps<Item>) {
  const { list, gesture, dragged, shownItems, dragState, liftedStyle, measureViewport } =
    usePageListDrag({ data, itemHeight, drag });
  const styles = useStyles();
  const shownKey = useRef(scrollResetKey);

  useEffect(() => {
    if (shownKey.current !== scrollResetKey) {
      shownKey.current = scrollResetKey;
      list.current?.scrollToOffset({ offset: 0, animated: false });
    }
  }, [list, scrollResetKey]);

  return (
    <GestureDetector gesture={gesture} touchAction="pan-y" userSelect="auto">
      <View style={styles.container} onLayout={measureViewport}>
        <Animated.FlatList
          {...pageListWindow}
          ref={list}
          role="list"
          aria-label={label}
          style={styles.list}
          keyboardShouldPersistTaps="handled"
          data={shownItems}
          getItemLayout={(_, index) => ({ length: itemHeight, offset: index * itemHeight, index })}
          keyExtractor={keyExtractor}
          renderItem={({ item, index }) => (
            <DraggableRow index={index} itemHeight={itemHeight} dragState={dragState}>
              {renderItem(item, index)}
            </DraggableRow>
          )}
        />
        {dragged !== null && (
          <Animated.View
            aria-hidden
            pointerEvents="none"
            style={[styles.lifted, { height: itemHeight }, liftedStyle]}
          >
            {renderItem(dragged.item, dragged.index)}
          </Animated.View>
        )}
      </View>
    </GestureDetector>
  );
}

const useStyles = themedStyles(colors => ({
  container: { flex: 1, minHeight: 0, overflow: 'hidden' },
  list: { flex: 1, minHeight: 0 },
  lifted: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    boxShadow: colors.raisedShadow,
  },
}));
