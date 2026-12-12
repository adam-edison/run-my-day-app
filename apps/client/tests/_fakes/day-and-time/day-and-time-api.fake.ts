import {
  type DayAndTimeVersion,
  type SaveDayAndTimeRequest,
  saveDayAndTimeRequestSchema,
} from '@run-my-day/core/day-and-time';
import type {
  DayAndTimeApiInterface,
  SaveDayAndTimeResult,
} from '@run-my-day/core/day-and-time-screen';

export class DayAndTimeApiFake implements DayAndTimeApiInterface {
  readonly savedRequests: SaveDayAndTimeRequest[] = [];
  private readonly history: DayAndTimeVersion[];
  private readonly effectiveFrom: string;

  constructor(
    history: readonly DayAndTimeVersion[] = [],
    effectiveFrom = '2026-12-15T19:00:00.000Z'
  ) {
    this.history = [...history];
    this.effectiveFrom = effectiveFrom;
  }

  async listDayAndTimeHistory(): Promise<DayAndTimeVersion[]> {
    return [...this.history];
  }

  async saveDayAndTime(request: SaveDayAndTimeRequest): Promise<SaveDayAndTimeResult> {
    this.savedRequests.push(request);
    const settings = saveDayAndTimeRequestSchema.parse(request);
    const version = { ...settings, effectiveFrom: this.effectiveFrom };
    this.history.push(version);
    return { type: 'saved', version };
  }
}
