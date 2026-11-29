let audioContext: AudioContext | null = null;

// Beeps for 0.2 s every second for 10 minutes. The beeps are scheduled on the audio clock, so timer throttling in a hidden tab does not affect them.
export function startLoopingTone() {
  if (audioContext) return;
  audioContext = new AudioContext();
  const oscillator = audioContext.createOscillator();
  const gain = audioContext.createGain();
  oscillator.frequency.value = 440;
  gain.gain.value = 0;
  oscillator.connect(gain).connect(audioContext.destination);
  const start = audioContext.currentTime;
  for (let second = 0; second < 600; second++) {
    gain.gain.setValueAtTime(0.2, start + second);
    gain.gain.setValueAtTime(0, start + second + 0.2);
  }
  oscillator.start();
  oscillator.stop(start + 600);
}

export function stopLoopingTone() {
  audioContext?.close();
  audioContext = null;
}
