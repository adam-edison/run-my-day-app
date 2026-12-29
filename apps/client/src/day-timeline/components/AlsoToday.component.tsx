import { useState } from 'react';
import { View } from 'react-native';

import { PageListHeader } from '../../navigation/components/PageListHeader.component';
import { WaitingSheet } from '../../routine-run/components/WaitingSheet.component';
import { useBackgroundSteps } from '../../routine-run/hooks/use-routine-run.hook';
import type { AlsoTodayStepsProps } from '../day-timeline.domain';
import { AlsoTodayRow } from './AlsoTodayRow.component';

export function AlsoToday() {
  const background = useBackgroundSteps();
  return background.steps.length === 0 ? null : <AlsoTodaySteps {...background} />;
}

function AlsoTodaySteps({ steps, now, onExtend }: AlsoTodayStepsProps) {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <>
      <PageListHeader label="Also today" />
      <View role="list" aria-label="Also today">
        {steps.map((step, index) => (
          <AlsoTodayRow
            key={step.id}
            step={step}
            now={now}
            index={index}
            onPress={() => setIsOpen(true)}
          />
        ))}
      </View>
      <WaitingSheet
        steps={steps}
        now={now}
        isOpen={isOpen}
        onExtend={onExtend}
        onClose={() => setIsOpen(false)}
      />
    </>
  );
}
