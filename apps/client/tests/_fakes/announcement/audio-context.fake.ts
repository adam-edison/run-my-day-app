export class AudioContextFake extends EventTarget {
  static opened: AudioContextFake[] = [];
  readonly destination = {};
  readonly played: string[] = [];
  readonly states: string[] = [];
  state = 'suspended';
  stalledSeconds = 0;

  constructor() {
    super();
    AudioContextFake.opened.push(this);
  }

  get currentTime(): number {
    return Date.now() / 1000 - this.stalledSeconds;
  }

  async resume(): Promise<void> {
    if (this.state !== 'running') {
      this.changeState('running');
    }
  }

  async suspend(): Promise<void> {
    this.changeState('suspended');
  }

  changeState(state: string): void {
    this.state = state;
    this.states.push(state);
    this.dispatchEvent(new Event('statechange'));
  }

  async decodeAudioData(bytes: ArrayBuffer): Promise<{ name: string; duration: number }> {
    const [name = '', duration = ''] = new TextDecoder().decode(bytes).split('|');
    return { name, duration: Number(duration) };
  }

  createBufferSource() {
    const { played, stalledSeconds } = this;
    const source = Object.assign(new EventTarget(), {
      buffer: { name: '', duration: 0 },
      connect: () => undefined,
      start(when: number): void {
        const clock = new Date((when + stalledSeconds) * 1000).toISOString().slice(11, 23);
        played.push(`${clock} ${source.buffer.name}`);
      },
      stop(): void {
        played.push(`stop ${source.buffer.name}`);
      },
    });
    return source;
  }
}
