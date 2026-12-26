const CARDS = ['card-1', 'card-2', 'card-3', 'card-4', 'card-5', 'card-6'] as const;
const THUDS = ['thud-1', 'thud-2', 'thud-3'] as const;
const TICKS = ['tick-1', 'tick-2', 'tick-3', 'tick-4'] as const;
const SWISHES = ['swish-1', 'swish-2'] as const;

export type Recording = { buffer: AudioBuffer; volume: number };
export type Recordings = { cards: Recording[]; thuds: Recording[]; ticks: Recording[]; swishes: Recording[] };

const EVEN = 0.17;

export async function loadRecordings(context: BaseAudioContext): Promise<Recordings> {
  const load = async (name: string) => {
    const response = await fetch(`/sounds/${name}.wav`);
    if (!response.ok) throw new Error(`No recording ${name}: ${response.status}`);
    const buffer = await context.decodeAudioData(await response.arrayBuffer());
    return {buffer, volume: EVEN / loudestMoment(buffer)};
  };
  const all = (names: readonly string[]) => Promise.all(names.map(load));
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
