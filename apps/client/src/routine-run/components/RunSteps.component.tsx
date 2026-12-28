import { toRunPositionText } from '@run-my-day/core/routine-run';
import { ScrollView, StyleSheet } from 'react-native';

import { useScreenTitle } from '../../layout/hooks/use-screen-title.hook';
import { useScreenTitleNote } from '../../layout/hooks/use-screen-title-note.hook';
import { useFirstScroll } from '../hooks/use-first-scroll.hook';
import type { RunStepsProps } from '../routine-run.domain';
import { RunStepRows } from './RunStepRows.component';

export function RunSteps({ state, now }: RunStepsProps) {
  const { scrollRef, measure } = useFirstScroll();
  const positionText = toRunPositionText(state);
  useScreenTitle(positionText);
  useScreenTitleNote({ text: state.routineName, place: 'above' });

  return (
    <ScrollView
      ref={scrollRef}
      style={styles.scroll}
      onLayout={event => measure({ viewHeight: event.nativeEvent.layout.height })}
      onContentSizeChange={(_width, contentHeight) => measure({ contentHeight })}
    >
      <RunStepRows state={state} now={now} onCurrentRowLayout={rowTop => measure({ rowTop })} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({ scroll: { flex: 1 } });
