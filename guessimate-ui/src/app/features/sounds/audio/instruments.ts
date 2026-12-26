import {Recording} from './recordings';

export type Place = { at?: number; pan?: number; volume: number };
type Tone = { from: number; to?: number; bend?: number; attack?: number; decay: number; echo?: number };
type Flight = { ms: number; from: number; to: number; volume: number; loud: Course; high: Course };
type Course = (t: number) => number;
type Room = { front: GainNode; echo: GainNode; out: GainNode };

const LEVEL = 0.336;
const BRIGHTEST = 2200;
const STEPS = 300;
const FADE = 0.012;
const FADED = 100;

export class Instruments {
  private readonly reverb: AudioBuffer;
  private readonly noise: AudioBuffer;
  private room: Room;

  constructor(private readonly context: BaseAudioContext) {
    this.reverb = reverbIn(context);
    this.noise = noiseIn(context);
    this.room = this.newRoom();
  }

  silence() {
    const {out} = this.room;
    out.gain.setTargetAtTime(0, this.context.currentTime, FADE);
    setTimeout(() => out.disconnect(), FADED);
    this.room = this.newRoom();
  }

  recording({buffer, volume}: Recording, place: Place, {rate = 1, brightest, echo = 0.25}: { rate?: number; brightest: number; echo?: number }) {
    const {to, start} = this.output({...place, volume: place.volume * volume}, echo);
    const source = new AudioBufferSourceNode(this.context, {buffer, playbackRate: rate * between(0.96, 1.04)});
    source.connect(new BiquadFilterNode(this.context, {type: 'lowpass', frequency: brightest, Q: 0.4})).connect(to);
    source.start(start);
  }

  tone({from, to: until = from, bend = 0.05, attack = 0.002, decay, echo = 0.4}: Tone, place: Place) {
    const {to, start} = this.output(place, echo);
    const wave = new OscillatorNode(this.context, {frequency: from});
    wave.frequency.setValueAtTime(from, start);
    wave.frequency.exponentialRampToValueAtTime(until, start + bend);
    wave.connect(this.struck(start, attack, decay)).connect(to);
    wave.start(start);
    wave.stop(start + attack + decay * 2);
  }

  woodenBlock(note: number, {volume, ...place}: Place, long = 1) {
    this.thump(note, 0.1 * long, {...place, volume});
    this.tone({from: note * 2.32, decay: 0.045 * long, attack: 0.003, echo: 0.35}, {...place, volume: volume * 0.42});
    this.tone({from: note * 4.1, decay: 0.018, attack: 0.003, echo: 0.2}, {...place, volume: volume * 0.2 / 3});
  }

  air({ms, from, to: until, volume, loud, high}: Flight): () => void {
    const {to, start} = this.output({volume}, 0.18);
    const seconds = ms / 1000;
    const source = new AudioBufferSourceNode(this.context, {buffer: this.noise, loop: true});
    const band = new BiquadFilterNode(this.context, {type: 'bandpass', Q: 0.8});
    const soft = new BiquadFilterNode(this.context, {type: 'lowpass', Q: 0.3});
    const shape = new GainNode(this.context, {gain: 0});
    const caught = new GainNode(this.context);
    const side = new StereoPannerNode(this.context, {pan: from});
    band.frequency.setValueCurveAtTime(curveOf(high), start, seconds);
    soft.frequency.setValueCurveAtTime(curveOf(t => high(t) * 1.5), start, seconds);
    shape.gain.setValueCurveAtTime(curveOf(loud), start, seconds);
    side.pan.setValueCurveAtTime(curveOf(t => from + (until - from) * t), start, seconds);
    source.connect(band).connect(soft).connect(shape).connect(caught).connect(side).connect(to);
    source.start(start, Math.random() * 0.5);
    source.stop(start + seconds + 0.02);
    return () => caught.gain.setTargetAtTime(0, this.context.currentTime, FADE);
  }

  private thump(note: number, decay: number, place: Place) {
    const {to, start} = this.output(place, 0.12);
    const wave = new OscillatorNode(this.context, {frequency: note * 1.25});
    wave.frequency.setValueAtTime(note * 1.25, start);
    wave.frequency.exponentialRampToValueAtTime(note, start + decay * 0.45);
    wave.connect(this.struck(start, 0.009, decay))
      .connect(new WaveShaperNode(this.context, {curve: DRIVEN}))
      .connect(new BiquadFilterNode(this.context, {type: 'lowpass', frequency: 900, Q: 0.3}))
      .connect(to);
    wave.start(start);
    wave.stop(start + decay * 2);
  }

  private struck(start: number, attack: number, decay: number) {
    const shape = new GainNode(this.context, {gain: 0});
    shape.gain.setValueAtTime(0, start);
    shape.gain.linearRampToValueAtTime(1, start + attack);
    shape.gain.setTargetAtTime(0, start + attack, decay / 4);
    return shape;
  }

  private output({at = 0, pan = 0, volume}: Place, echo: number) {
    const to = new GainNode(this.context, {gain: volume});
    const side = new StereoPannerNode(this.context, {pan});
    to.connect(side).connect(this.room.front);
    side.connect(new GainNode(this.context, {gain: echo})).connect(this.room.echo);
    return {to, start: this.context.currentTime + at};
  }

  private newRoom(): Room {
    const front = new GainNode(this.context, {gain: LEVEL});
    const echo = new GainNode(this.context, {gain: 0.5});
    const out = new GainNode(this.context);
    echo.connect(new ConvolverNode(this.context, {buffer: this.reverb})).connect(front);
    front
      .connect(new BiquadFilterNode(this.context, {type: 'lowpass', frequency: BRIGHTEST, Q: 0.1}))
      .connect(new DynamicsCompressorNode(this.context, {threshold: -14, knee: 10, ratio: 5, attack: 0.002, release: 0.12}))
      .connect(out)
      .connect(this.context.destination);
    return {front, echo, out};
  }
}

const DRIVEN = Float32Array.from({length: 257}, (_, i) => Math.tanh((i / 128 - 1) * 1.4) / Math.tanh(1.4));

export const between = (low: number, high: number) => low + Math.random() * (high - low);

const curveOf = (course: Course) => Float32Array.from({length: STEPS}, (_, i) => course(i / (STEPS - 1)));

function reverbIn(context: BaseAudioContext) {
  const length = context.sampleRate * 0.35;
  const buffer = context.createBuffer(2, length, context.sampleRate);
  for (let side = 0; side < 2; side++) {
    const data = buffer.getChannelData(side);
    let last = 0;
    for (let i = 0; i < length; i++) data[i] = last += (between(-1, 1) * (1 - i / length) ** 4 - last) * 0.35;
  }
  return buffer;
}

function noiseIn(context: BaseAudioContext) {
  const buffer = context.createBuffer(1, context.sampleRate, context.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = between(-1, 1);
  return buffer;
}
