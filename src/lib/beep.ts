/** ピッと短く鳴らす。ctx は押した時に作っておく（iPhone は押した時でないと音を出せるようにならない） */
export function beep(ctx: AudioContext | null, times: number) {
  if (!ctx || ctx.state !== "running") return;
  for (let i = 0; i < times; i++) {
    const t = ctx.currentTime + i * 0.25;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.frequency.value = 880;
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.exponentialRampToValueAtTime(0.25, t + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.18);
    osc.connect(gain).connect(ctx.destination);
    osc.start(t);
    osc.stop(t + 0.2);
  }
}
