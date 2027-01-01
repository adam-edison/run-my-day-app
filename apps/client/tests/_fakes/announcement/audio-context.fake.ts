export class AudioContextFake extends EventTarget {
  static opened: AudioContextFake[] = [];
  readonly destination = {};
  readonly played: string[] = [];
  readonly states: string[] = [];
  readonly connected: unknown[] = [];
  readonly outputs: { gain: { value: number } }[] = [];
  readonly sampleRate = 44_100;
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

  createBuffer(_channels: number, length: number, sampleRate: number) {
    return { name: 'still', duration: length / sampleRate };
  }

  createMediaElementSource(element: unknown) {
    return {
      connect: (output: unknown) => {
        if (output === this.destination) {
          this.connected.push(element);
        }
      },
    };
  }

  createGain() {
    const gain = {
      value: 1,
      setTargetAtTime(value: number): void {
        gain.value = value;
      },
    };
    const output = { gain, context: this, connect: () => undefined };
    this.outputs.push(output);
    return output;
  }

  createBufferSource() {
    const { played, stalledSeconds, destination } = this;
    let volumeText = '';
    const source = Object.assign(new EventTarget(), {
      buffer: { name: '', duration: 0 },
      connect(output: { gain?: { value: number } }): void {
        const volume = output === destination ? 1 : (output.gain?.value ?? 0);
        volumeText = volume === 1 ? '' : ` at ${volume * 100}%`;
      },
      start(when: number): void {
        const clock = new Date((when + stalledSeconds) * 1000).toISOString().slice(11, 23);
        played.push(`${clock} ${source.buffer.name}${volumeText}`);
      },
      stop(): void {
        played.push(`stop ${source.buffer.name}`);
      },
    });
    return source;
  }
}
