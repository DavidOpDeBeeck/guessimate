import {Recording} from './recordings';

export type Place = { at?: number; pan?: number; volume: number };
type Colour = { rate?: number; lowest?: number; highest?: number };
type Swish = { at?: number; seconds: number; from: number; to: number; volume: number; highest: number };
type Room = { front: GainNode; echo: ConvolverNode };

const LEVEL = 0.79;
const LOWEST = 60;
const SOFT = -3;
const STEPS = 65;
const FADE = 0.012;
const FADED = 100;
const CAUGHT = 0.004;
const SLOWEST = 0.55;
const INAUDIBLE = 0.00001;
const WARM = 0.12;
const CELESTA = [
  {times: 1, volume: 1, seconds: 0.55},
  {times: 2, volume: 0.22, seconds: 0.34},
  {times: 4.02, volume: 0.14, seconds: 0.14},
  {times: 6.8, volume: 0.05, seconds: 0.05},
];

export class Instruments {
  private readonly reverb: AudioBuffer;
  private readonly limiter: DynamicsCompressorNode;
  private room: Room;

  constructor(private readonly context: BaseAudioContext) {
    this.reverb = reverbIn(context);
    this.limiter = new DynamicsCompressorNode(context, {threshold: -10, knee: 8, ratio: 6, attack: 0.002, release: 0.12});
    this.limiter.connect(context.destination);
    this.warmUp();
    this.room = this.newRoom();
  }

  silence() {
    const {front} = this.room;
    front.gain.setTargetAtTime(0, this.context.currentTime, FADE);
    setTimeout(() => front.disconnect(), FADED);
    this.room = this.newRoom();
  }

  recording({buffer, volume}: Recording, place: Place, {rate = 1, lowest = LOWEST, highest = 12000}: Colour) {
    const source = new AudioBufferSourceNode(this.context, {buffer, playbackRate: rate * between(0.975, 1.025)});
    source.connect(this.output({...place, volume: place.volume * volume}, {lowest, highest, echo: 0.25}));
    source.start(this.after(place.at));
  }

  slip({buffer, volume}: Recording, place: Place, {rate, lowest, highest, from, seconds}: Required<Colour> & { from: number; seconds: number }) {
    const start = this.after(place.at);
    const source = new AudioBufferSourceNode(this.context, {buffer, playbackRate: rate});
    const shape = new GainNode(this.context, {gain: 0});
    shape.gain.setValueAtTime(0, start);
    shape.gain.linearRampToValueAtTime(1, start + 0.02);
    shape.gain.setValueAtTime(1, start + seconds * 0.55);
    shape.gain.linearRampToValueAtTime(0, start + seconds);
    source.connect(shape).connect(this.output({...place, volume: place.volume * volume}, {lowest, highest, echo: 0.25}));
    source.start(start, from, seconds * rate);
  }

  swish({buffer, volume}: Recording, {at, seconds, from, to, volume: loud, highest}: Swish): () => void {
    const start = this.after(at);
    const source = new AudioBufferSourceNode(this.context, {buffer, playbackRate: Math.max(SLOWEST, buffer.duration / seconds)});
    const shape = new GainNode(this.context, {gain: 0});
    const caught = new GainNode(this.context);
    const side = new StereoPannerNode(this.context, {pan: from});
    shape.gain.setValueCurveAtTime(Float32Array.from({length: STEPS}, (_, i) => loud * volume * swell(i / (STEPS - 1))), start, seconds);
    side.pan.setValueAtTime(from, start);
    side.pan.linearRampToValueAtTime(to, start + seconds);
    source.connect(this.above(500)).connect(this.below(highest)).connect(shape).connect(caught).connect(side).connect(this.room.front);
    source.start(start);
    source.stop(start + seconds);
    return () => caught.gain.setTargetAtTime(0, this.context.currentTime, CAUGHT);
  }

  celesta(note: number, place: Place, ring: number) {
    const start = this.after(place.at);
    const to = this.output(place, {lowest: LOWEST, highest: 9000, echo: 0.4});
    for (const {times, volume, seconds} of CELESTA) {
      const fall = seconds * ring * (440 / note) ** 0.4;
      const wave = new OscillatorNode(this.context, {frequency: note * times});
      const shape = new GainNode(this.context, {gain: 0});
      shape.gain.setValueAtTime(0, start);
      shape.gain.linearRampToValueAtTime(volume, start + 0.003);
      shape.gain.setTargetAtTime(0, start + 0.003, fall / 3);
      wave.connect(shape).connect(to);
      wave.start(start);
      wave.stop(start + fall * 2.6);
    }
  }

  private output({pan = 0, volume}: Place, {lowest, highest, echo}: { lowest: number; highest: number; echo: number }) {
    const to = this.below(highest);
    const level = new GainNode(this.context, {gain: volume});
    to.connect(this.above(lowest)).connect(level);
    level.connect(new StereoPannerNode(this.context, {pan})).connect(this.room.front);
    level.connect(new GainNode(this.context, {gain: echo})).connect(this.room.echo);
    return to;
  }

  private newRoom(): Room {
    const front = new GainNode(this.context, {gain: LEVEL});
    const echo = new ConvolverNode(this.context, {buffer: this.reverb});
    echo.connect(front).connect(this.limiter);
    return {front, echo};
  }

  private warmUp() {
    const hum = new ConstantSourceNode(this.context, {offset: INAUDIBLE});
    hum.connect(this.limiter);
    hum.start();
    hum.stop(this.context.currentTime + WARM);
  }

  private readonly after = (seconds = 0) => this.context.currentTime + seconds;
  private readonly below = (frequency: number) => new BiquadFilterNode(this.context, {type: 'lowpass', frequency, Q: SOFT});
  private readonly above = (frequency: number) => new BiquadFilterNode(this.context, {type: 'highpass', frequency, Q: SOFT});
}

const between = (low: number, high: number) => low + Math.random() * (high - low);

const swell = (t: number) => Math.sin(Math.PI * t ** 1.35) ** 1.5;

function reverbIn(context: BaseAudioContext) {
  const {sampleRate} = context;
  const buffer = context.createBuffer(2, Math.round(sampleRate * 0.32), sampleRate);
  for (let side = 0; side < 2; side++) {
    const data = buffer.getChannelData(side);
    let last = 0;
    for (let i = Math.round(sampleRate * 0.006); i < data.length; i++) {
      const t = i / data.length;
      last += (between(-1, 1) - last) * (0.45 - 0.3 * t);
      data[i] = last * Math.exp(-6 * t) * (1 - t);
    }
  }
  return buffer;
}
