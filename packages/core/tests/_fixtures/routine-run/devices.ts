import { onTestFinished } from 'vitest';

import type {
  BackgroundTask,
  RunListActor,
  RunStoreInterface,
} from '../../../src/routine-run/routine-run';
import { toRunListState } from '../../../src/routine-run/routine-run';
import type { RunElsewhere } from '../../../src/routine-run/run-list.domain';
import type { SavedRun } from '../../../src/routine-run/saved-run.domain';
import {
  type DeviceRuns,
  joinRunningDevices,
  type RunningDevice,
  toDeviceRuns,
  toTakenAt,
} from '../../../src/running-device/running-device';
import type { Task } from '../../../src/task/task';
import { openRunList, readRunList } from './run-list';

class RunServerFake {
  stored: RunningDevice | null = null;
  readonly endedRunIds: string[] = [];
  private readonly devices: DeviceFake[] = [];

  add(device: DeviceFake): void {
    this.devices.push(device);
  }

  save(sent: RunningDevice): void {
    const { stored, endedRunIds } = this;
    this.stored = joinRunningDevices({ stored, sent, endedRunIds });
    setTimeout(() => this.devices.forEach(device => device.follow()));
  }
}

class DeviceFake implements RunStoreInterface {
  readonly actor: RunListActor;
  private runs: SavedRun[] = [];
  private background: BackgroundTask[] = [];
  private elsewhere: RunningDevice | null = null;
  private takenAt = 0;
  private savedAt = 0;
  private isOnline = true;
  private hasUnsentSave = false;
  private unsentEndedIds: string[] = [];

  constructor(
    readonly deviceId: string,
    private readonly server: RunServerFake,
    routines: Record<string, Task[]>
  ) {
    const { actor, runLogApi } = openRunList(routines, this);
    this.actor = actor;
    runLogApi.recordRunEnd.mockImplementation(async ({ runId }) => {
      this.unsentEndedIds.push(runId);
    });
    server.add(this);
    onTestFinished(() => {
      actor.stop();
    });
  }

  goOffline(): void {
    this.isOnline = false;
  }

  turnOff(): void {
    this.goOffline();
    this.actor.stop();
  }

  goOnline(): void {
    this.isOnline = true;
    this.send();
    this.follow();
  }

  start(routineId: string): void {
    const source = { type: 'routine', id: routineId } as const;
    this.actor.send({ type: 'runRequested', source, runId: `${routineId} on ${this.deviceId}` });
  }

  read() {
    const [first] = this.readRunsElsewhere();
    return { ...readRunList(this.actor), elsewhere: first?.name ?? null };
  }

  readRunsElsewhere(): RunElsewhere[] {
    return toRunListState(this.actor.getSnapshot()).runsElsewhere;
  }

  runHere(routineName: string): void {
    const pressed = this.readRunsElsewhere().find(run => run.name === routineName);

    if (pressed === undefined) {
      throw new Error(`No bar shows ${routineName}`);
    }

    this.actor.send({ type: 'runHere', runId: pressed.runId });
  }

  follow(): void {
    if (!this.isOnline || this.hasUnsentSave) {
      return;
    }

    const { deviceId, takenAt, savedAt, runs, background, elsewhere, server } = this;
    const followed = toDeviceRuns({
      device: { deviceId, takenAt, savedAt, runs, background, elsewhere },
      server: server.stored,
    });
    this.runs = followed.runs;
    this.background = followed.background;
    this.elsewhere = followed.elsewhere;
    this.actor.send({ type: 'runsRead', ...this.toRuns() });
  }

  async readRuns(): Promise<DeviceRuns> {
    return this.toRuns();
  }

  async readNewestRuns(): Promise<DeviceRuns> {
    await this.whenOpen();
    this.follow();
    return this.toRuns();
  }

  async takeRuns(takenAt: number): Promise<void> {
    await this.whenOpen();
    this.takenAt = toTakenAt(takenAt, this.elsewhere?.takenAt ?? 0);
    this.runs = [...this.runs, ...(this.elsewhere?.runs ?? [])];
    this.background = [...this.background, ...(this.elsewhere?.background ?? [])];
    this.elsewhere = null;
    this.send();
  }

  async saveRun(run: SavedRun): Promise<void> {
    await this.whenOpen();
    this.runs = [...this.runs.filter(({ runId }) => runId !== run.runId), run];
    this.send();
  }

  async removeRun(removedId: string): Promise<void> {
    await this.whenOpen();
    this.runs = this.runs.filter(({ runId }) => runId !== removedId);
    this.send();
  }

  async saveBackgroundTasks(tasks: BackgroundTask[]): Promise<void> {
    await this.whenOpen();

    if (this.elsewhere === null) {
      this.background = tasks;
      this.send();
    }
  }

  private whenOpen(): Promise<void> {
    return Promise.resolve();
  }

  private toRuns(): DeviceRuns {
    return { runs: this.runs, background: this.background, elsewhere: this.elsewhere };
  }

  private send(): void {
    this.hasUnsentSave = !this.isOnline;
    this.savedAt = Date.now();

    if (this.isOnline) {
      const { deviceId, takenAt, savedAt, runs, background, server } = this;
      server.endedRunIds.push(...this.unsentEndedIds.splice(0));
      server.save({ deviceId, takenAt, savedAt, runs, background });
    }
  }
}

export function openPhoneAndLaptop(routines: Record<string, Task[]>) {
  const server = new RunServerFake();
  const phone = new DeviceFake('phone', server, routines);
  const laptop = new DeviceFake('laptop', server, routines);
  return { phone, laptop, server };
}
