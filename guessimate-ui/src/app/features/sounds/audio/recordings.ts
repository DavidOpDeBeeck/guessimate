import type {SoundUrl} from '../../../shared/sound-url';
import card1 from './recordings/card-1.wav';
import card2 from './recordings/card-2.wav';
import card3 from './recordings/card-3.wav';
import card4 from './recordings/card-4.wav';
import card5 from './recordings/card-5.wav';
import card6 from './recordings/card-6.wav';
import thud1 from './recordings/thud-1.wav';
import thud2 from './recordings/thud-2.wav';
import thud3 from './recordings/thud-3.wav';
import tick1 from './recordings/tick-1.wav';
import tick2 from './recordings/tick-2.wav';
import tick3 from './recordings/tick-3.wav';
import tick4 from './recordings/tick-4.wav';
import swish1 from './recordings/swish-1.wav';
import swish2 from './recordings/swish-2.wav';

const CARDS = [card1, card2, card3, card4, card5, card6] as const;
const THUDS = [thud1, thud2, thud3] as const;
const TICKS = [tick1, tick2, tick3, tick4] as const;
const SWISHES = [swish1, swish2] as const;

export type Recording = { buffer: AudioBuffer; volume: number };
export type Recordings = { cards: Recording[]; thuds: Recording[]; ticks: Recording[]; swishes: Recording[] };

const EVEN = 0.17;

export async function loadRecordings(context: BaseAudioContext): Promise<Recordings> {
  const load = async (url: SoundUrl) => {
    const response = await fetch(url);
    if (!response.ok) throw new Error(`No recording ${url}: ${response.status}`);
    const buffer = await context.decodeAudioData(await response.arrayBuffer());
    return {buffer, volume: EVEN / loudestMoment(buffer)};
  };
  const all = (urls: readonly SoundUrl[]) => Promise.all(urls.map(load));
  const [cards, thuds, ticks, swishes] = await Promise.all([all(CARDS), all(THUDS), all(TICKS), all(SWISHES)]);
  return {cards, thuds, ticks, swishes};
}

function loudestMoment(buffer: AudioBuffer) {
  const data = buffer.getChannelData(0);
  const length = Math.min(data.length, Math.round(buffer.sampleRate * 0.03));
  const step = Math.floor(length / 3);
  let most = 0;
  for (let from = 0; from + length <= data.length; from += step) {
    const power = data.subarray(from, from + length).reduce((sum, value) => sum + value ** 2, 0);
    most = Math.max(most, power / length);
  }
  return Math.sqrt(most);
}
