import {Trick} from '../../session/models/session.model';
import {between, Instruments} from './instruments';
import {Recording, Recordings} from './recordings';

export type Landing = { mine: boolean; pan: number; trick: Trick; left: number };

const C4 = 261.625;
const DOWN = [0, -3, -5, -8, -10, -12, -15, -17, -20];
const CHORD = [0, 4, 7, 12];
const WEIGHTS: Partial<Record<Trick, number>> = {SLAM: 1.35, DROP: 1.5, SLINGSHOT: 1.15, FLOAT: 0.65};

export class Voices {
  private readonly instruments: Instruments;
  private readonly landing: () => Recording;
  private readonly flipping: () => Recording;

  constructor(context: BaseAudioContext, private readonly recordings: Recordings) {
    this.instruments = new Instruments(context);
    this.landing = neverTwice(recordings.landings);
    this.flipping = neverTwice(recordings.flips);
  }

  land({mine, pan, trick, left}: Landing) {
    const weight = WEIGHTS[trick] ?? 1;
    const volume = (mine ? 1.25 : 0.39) * weight;
    const note = higher(C4, DOWN[Math.min(left, DOWN.length - 1)]!);
    this.instruments.recording(this.landing(), {pan, volume: 0.15 * volume}, {rate: 1 / weight ** 0.4, brightest: 3200, echo: 0.1});
    this.instruments.woodenBlock(note, {pan, volume: 0.36 * volume});
    this.instruments.tone({from: note * 2, decay: 0.2, attack: 0.003, echo: 0.5}, {pan, volume: 0.07 * volume});
    if (!left) this.instruments.woodenBlock(note * 1.5, {at: 0.07, pan, volume: 0.12 * volume}, 1.4);
  }

  fly(ms: number, from: number, to: number): () => void {
    const hard = Math.min(1.3, Math.max(0.75, (480 / ms) ** 0.6));
    const bright = hard * between(0.92, 1.08);
    return this.instruments.air({
      ms, from, to,
      volume: 0.15 * hard,
      loud: t => swell(t, 0.4),
      high: t => bright * (420 + 620 * swell(t, 0.45)),
    });
  }

  takeBack() {
    this.instruments.woodenBlock(147, {volume: 0.2});
  }

  turnOver(along: number, pan: number) {
    this.instruments.recording(this.flipping(), {pan, volume: 0.14}, {brightest: 3000});
    this.instruments.woodenBlock(higher(294, along * 10), {pan, volume: 0.17}, 0.6);
  }

  deal() {
    this.instruments.recording(this.recordings.deal, {volume: 0.2}, {rate: 1.05, brightest: 6000});
    this.instruments.woodenBlock(175, {at: 0.42, volume: 0.12});
  }

  agree() {
    CHORD.forEach((step, i) => {
      const note = higher(C4, step);
      const at = i * 0.085;
      this.instruments.woodenBlock(note, {at, pan: (i - 1.5) * 0.15, volume: 0.1}, 1.3);
      this.instruments.tone({from: note * 2, decay: 0.4, attack: 0.004, echo: 0.6}, {at, volume: 0.03});
    });
  }

  stick(mine: boolean) {
    this.instruments.tone({from: 360, to: 780, bend: 0.045, attack: 0.004, decay: 0.07, echo: 0.3}, {volume: mine ? 0.3 : 0.16});
  }

  silence() {
    this.instruments.silence();
  }
}

const higher = (note: number, steps: number) => note * 2 ** (steps / 12);

const swell = (t: number, top: number) => Math.sin(Math.PI * (t < top ? t / top / 2 : 0.5 + (t - top) / (1 - top) / 2)) ** 2;

function neverTwice(recordings: Recording[]) {
  let last: Recording | undefined;
  return () => {
    const others = recordings.filter(recording => recording !== last);
    return last = others[Math.floor(Math.random() * others.length)]!;
  };
}
