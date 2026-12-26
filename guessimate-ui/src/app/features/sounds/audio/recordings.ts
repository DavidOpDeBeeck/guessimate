const LANDINGS = ['land-1', 'land-2', 'land-3', 'land-4', 'land-5', 'land-6'] as const;
const FLIPS = ['flip-1', 'flip-2', 'flip-3', 'flip-4'] as const;

export type Recording = { buffer: AudioBuffer; volume: number };
export type Recordings = { landings: Recording[]; flips: Recording[]; deal: Recording };

const EVEN = 0.17;
const MOST = 1.8;

export async function loadRecordings(context: BaseAudioContext): Promise<Recordings> {
  const load = async (name: string) => {
    const response = await fetch(`/sounds/${name}.wav`);
    if (!response.ok) throw new Error(`No recording ${name}: ${response.status}`);
    return context.decodeAudioData(await response.arrayBuffer());
  };
  const even = async (name: string) => {
    const buffer = await load(name);
    return {buffer, volume: Math.min(MOST, EVEN / loudestMoment(buffer))};
  };
  const [landings, flips, deal] = await Promise.all([Promise.all(LANDINGS.map(even)), Promise.all(FLIPS.map(even)), load('deal')]);
  return {landings, flips, deal: {buffer: deal, volume: 1}};
}

function loudestMoment(buffer: AudioBuffer) {
  const data = buffer.getChannelData(0);
  const length = Math.round(buffer.sampleRate * 0.03);
  const step = Math.floor(length / 3);
  let most = 0;
  for (let from = 0; from < data.length; from += step) {
    const power = data.subarray(from, from + length).reduce((sum, value) => sum + value ** 2, 0);
    most = Math.max(most, power / length);
  }
  return Math.sqrt(most);
}
