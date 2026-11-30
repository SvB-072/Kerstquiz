// Geluidseffecten met WebAudio (geen bestanden nodig)
let ctx = null;
export const gate = { unlocked: false };
export function unlock() {
  if (!ctx) ctx = new (window.AudioContext || window.webkitAudioContext)();
  if (ctx.state === "suspended") ctx.resume();
  return ctx;
}
function tone(freq, t0, dur, type = "sine", gain = 0.3) {
  const o = ctx.createOscillator(), g = ctx.createGain();
  o.type = type; o.frequency.value = freq;
  g.gain.setValueAtTime(0.0001, ctx.currentTime + t0);
  g.gain.exponentialRampToValueAtTime(gain, ctx.currentTime + t0 + 0.02);
  g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + t0 + dur);
  o.connect(g); g.connect(ctx.destination);
  o.start(ctx.currentTime + t0); o.stop(ctx.currentTime + t0 + dur + 0.05);
}
function noise(t0, dur, gain = 0.2) {
  const len = ctx.sampleRate * dur, buf = ctx.createBuffer(1, len, ctx.sampleRate), d = buf.getChannelData(0);
  for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const s = ctx.createBufferSource(), g = ctx.createGain();
  s.buffer = buf; g.gain.value = gain; s.connect(g); g.connect(ctx.destination);
  s.start(ctx.currentTime + t0);
}
export const FX = {
  gong() { tone(110, 0, 3.2, "sine", 0.5); tone(165, 0, 2.5, "sine", 0.25); tone(220.5, 0, 2, "triangle", 0.15); },
  ding() { tone(880, 0, 0.6, "sine", 0.3); tone(1320, 0.12, 0.8, "sine", 0.25); },
  wrong() { tone(200, 0, 0.35, "sawtooth", 0.2); tone(150, 0.2, 0.5, "sawtooth", 0.2); },
  drumroll() { for (let i = 0; i < 28; i++) noise(i * 0.07, 0.08, 0.08 + i * 0.004); },
  fanfare() { [523, 659, 784, 1046].forEach((f, i) => tone(f, i * 0.14, 0.5, "triangle", 0.25)); tone(1046, 0.6, 1.2, "triangle", 0.3); },
  bells() { [1318, 1568, 1318, 1046, 1175, 1318].forEach((f, i) => tone(f, i * 0.18, 0.7, "sine", 0.2)); },
};
export function play(name) {
  if (!ctx || ctx.state !== "running") return;
  (FX[name] || FX.ding)();
}
