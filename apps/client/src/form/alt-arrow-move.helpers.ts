const LEVELS: Partial<Record<string, number>> = { ArrowLeft: -1, ArrowRight: 1 };

const OFFSETS: Partial<Record<string, number>> = { ArrowUp: -1, ArrowDown: 1 };

export function toAltArrowMove(move: (offset: number) => void, indent?: (levels: number) => void) {
  return (event: KeyboardEvent) => {
    const offset = OFFSETS[event.key];
    const levels = LEVELS[event.key];

    if (event.altKey && offset !== undefined) {
      event.preventDefault();
      move(offset);
    }

    if (event.altKey && levels !== undefined && indent !== undefined) {
      event.preventDefault();
      indent(levels);
    }
  };
}
