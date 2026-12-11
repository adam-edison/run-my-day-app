export function createStoreSnapshot<Phase, Context>(
  readSnapshot: () => { value: Phase; context: Context }
) {
  let previous = readSnapshot();
  let state = { phase: previous.value, ...previous.context };

  return () => {
    const current = readSnapshot();
    if (current !== previous) {
      previous = current;
      state = { phase: current.value, ...current.context };
    }

    return state;
  };
}
