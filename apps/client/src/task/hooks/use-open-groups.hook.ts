import { toDefaultOpenGroupKeys } from '@run-my-day/core/task-editor';
import { useNavigation } from 'expo-router';
import { useEffect, useRef, useState } from 'react';

import { useHighlightedStep } from '../context/highlighted-step.context';
import type { StepListProps } from '../step.domain';

export function useOpenGroups({ groups, steps }: Pick<StepListProps, 'groups' | 'steps'>) {
  const shownStepKey = useHighlightedStep();
  const groupKeys = groups.map(group => group.key);
  const latestGroupKeys = useRef(groupKeys);
  const [knownGroupKeys, setKnownGroupKeys] = useState(groupKeys);
  const [switchedKeys, setSwitchedKeys] = useState<string[]>([]);
  latestGroupKeys.current = groupKeys;
  const taskNavigation = useNavigation().getParent();

  useEffect(
    () =>
      taskNavigation?.addListener('blur', () => {
        setKnownGroupKeys(latestGroupKeys.current);
        setSwitchedKeys([]);
      }),
    [taskNavigation]
  );

  const openByDefault = toDefaultOpenGroupKeys({ groups, steps }, { knownGroupKeys, shownStepKey });

  return {
    openGroupKeys: groupKeys.filter(
      key => openByDefault.includes(key) !== switchedKeys.includes(key)
    ),
    toggleGroupOpen(key: string): void {
      setSwitchedKeys(keys =>
        keys.includes(key) ? keys.filter(switched => switched !== key) : [...keys, key]
      );
    },
  };
}
