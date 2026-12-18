import { useEffect, useRef, useState } from 'react';

import { type AddOption, pickShownMilliseconds, type ShownPickInput } from '../routine.domain';

export function useShownPick({ error, onPick, onClose }: ShownPickInput) {
  const [pickedOption, setPickedOption] = useState<AddOption | null>(null);
  const [isPickDone, setPickDone] = useState(false);
  const timeout = useRef<ReturnType<typeof setTimeout>>(undefined);
  const errorBeforePick = useRef<string | null>(null);

  useEffect(() => () => clearTimeout(timeout.current), []);

  useEffect(() => {
    if (!isPickDone) {
      return;
    }

    setPickDone(false);
    setPickedOption(null);
    if (error === null || error === errorBeforePick.current) {
      onClose();
    }
  }, [isPickDone, error, onClose]);

  return {
    pickedOption,
    pick(option: AddOption): void {
      if (pickedOption !== null) {
        return;
      }

      errorBeforePick.current = error;
      setPickedOption(option);
      timeout.current = setTimeout(() => {
        onPick(option);
        setPickDone(true);
      }, pickShownMilliseconds);
    },
  };
}
