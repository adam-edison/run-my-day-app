import { View } from 'react-native';
import { GestureDetector } from 'react-native-gesture-handler';
import Animated from 'react-native-reanimated';

import { themedStyles } from '../../theme/themed-styles.hook';
import { useEndReached } from '../hooks/use-end-reached.hook';
import { usePageListDrag } from '../hooks/use-page-list-drag.hook';
import { useRevealedRow } from '../hooks/use-revealed-row.hook';
import type { DraggablePageListProps } from '../page-list-drag.domain';
import { pageListWindow } from '../page-list.helpers';
import { DraggableRow } from './DraggableRow.component';

export function DraggablePageList<Item>({
  label,
  itemHeight,
  data,
  header = null,
  headerHeight = 0,
  revealedKey = null,
  drag,
  onEndReached,
  keyExtractor,
  renderItem,
}: DraggablePageListProps<Item>) {
  const { list, gesture, dragged, shownItems, dragState, liftedStyle, measureViewport } =
    usePageListDrag({ data, headerHeight, itemHeight, drag, keyExtractor });
  const endReached = useEndReached(onEndReached);
  const styles = useStyles();
  const revealedIndex = data.findIndex(item => keyExtractor(item) === revealedKey);
  const revealMeasured = useRevealedRow(list, revealedIndex);

  return (
    <GestureDetector gesture={gesture} touchAction="pan-y" userSelect="auto">
      <View style={styles.container} onLayout={measureViewport}>
        <Animated.FlatList
          {...pageListWindow}
          ref={list}
          onLayout={revealMeasured}
          role="list"
          aria-label={label}
          style={styles.list}
          keyboardShouldPersistTaps="handled"
          data={shownItems}
          {...endReached}
          getItemLayout={(_, index) => ({
            length: itemHeight,
            offset: headerHeight + index * itemHeight,
            index,
          })}
          keyExtractor={keyExtractor}
          ListHeaderComponent={<>{header}</>}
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
