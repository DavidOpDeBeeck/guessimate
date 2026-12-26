import {Trick} from '../../session/models/session.model';
import {Instruments} from './instruments';
import {Recording, Recordings} from './recordings';

export type Landing = { mine: boolean; pan: number; trick: Trick; last: boolean };
export type Hand = { cards: number; moves: boolean };

const G5 = 783.99;
const C6 = 1046.5;
const FAN = {starts: 0.325, every: 0.025};
const FAN_AT_ONCE = {starts: 0, every: 0.014};

export class Voices {
  private readonly instruments: Instruments;
  private readonly card: () => Recording;
  private readonly thud: () => Recording;
  private readonly tick: () => Recording;
  private readonly swish: () => Recording;
  private readonly slip: Recording;

  constructor(context: BaseAudioContext, {cards, thuds, ticks, swishes}: Recordings) {
    this.instruments = new Instruments(context);
    this.card = neverTwice(cards);
    this.thud = neverTwice(thuds);
    this.tick = neverTwice(ticks);
    this.swish = oneOf(swishes);
    this.slip = swishes.at(-1)!;
  }

  land({mine, pan, trick, last}: Landing) {
    const volume = mine ? 1 : 0.34;
    const slammed = trick === 'SLAM';
    const weight = 0.3 + (slammed ? 0.4 : 0) + (last ? 0.3 : 0);
    this.instruments.recording(this.card(), {pan, volume}, {rate: slammed ? 0.92 : 1.06, lowest: 110, highest: mine ? 11000 : 4200});
    this.instruments.recording(this.thud(), {at: 0.002, pan, volume: volume * weight}, {rate: 0.92, highest: 900});
  }

  fly(ms: number, from: number, to: number): () => void {
    return this.instruments.swish(this.swish(), {seconds: Math.max(0.05, ms / 1000), from, to, volume: 0.5, highest: 6500});
  }

  takeBack() {
    this.instruments.recording(this.tick(), {volume: 0.22}, {highest: 5000});
    this.instruments.slip(this.slip, {at: 0.012, volume: 0.22}, {rate: 1.5, lowest: 500, highest: 5000, from: 0.02, seconds: 0.13});
  }

  turnOver(along: number, pan: number) {
    this.instruments.recording(this.card(), {pan, volume: 0.26}, {rate: 1.2 + along * 0.18, lowest: 260, highest: 5500});
    this.instruments.recording(this.tick(), {pan, volume: 0.1}, {highest: 7000});
  }

  newRound({cards, moves}: Hand) {
    this.instruments.recording(this.card(), {volume: 0.17}, {rate: 1.2, lowest: 300, highest: 4200});
    if (moves) this.instruments.swish(this.swish(), {at: 0.008, seconds: 0.23, from: 0.05, to: -0.3, volume: 0.6, highest: 7000});
    const {starts, every} = moves ? FAN : FAN_AT_ONCE;
    for (let i = 0; i < cards; i++) {
      const along = cards > 1 ? i / (cards - 1) : 0.5;
      const place = {at: starts + i * every + Math.random() * 0.004, pan: (along - 0.5) * 0.6};
      this.instruments.recording(this.card(), {...place, volume: 0.14 + 0.07 * along}, {rate: 1.22 + 0.24 * along, lowest: 320, highest: 5500});
      this.instruments.recording(this.tick(), {...place, volume: 0.07}, {rate: 1 + 0.15 * along, lowest: 500, highest: 7000});
    }
  }

  agree() {
    this.instruments.recording(this.card(), {volume: 0.5}, {lowest: 130, highest: 9000});
    this.instruments.recording(this.thud(), {at: 0.002, volume: 0.3}, {rate: 0.95, highest: 1000});
    this.instruments.celesta(G5, {at: 0.004, volume: 0.112}, 0.5);
    this.instruments.celesta(C6, {at: 0.095, volume: 0.158}, 0.95);
  }

  stick(mine: boolean) {
    this.instruments.recording(this.thud(), {volume: mine ? 0.42 : 0.22}, {rate: 1.5, highest: 2200});
    this.instruments.recording(this.tick(), {at: 0.008, volume: mine ? 0.12 : 0.05}, {highest: 5000});
  }

  silence() {
    this.instruments.silence();
  }
}

const oneOf = (recordings: Recording[]) => () => recordings[Math.floor(Math.random() * recordings.length)]!;

function neverTwice(recordings: Recording[]) {
  let last: Recording | undefined;
  return () => last = oneOf(recordings.filter(recording => recording !== last))();
}
