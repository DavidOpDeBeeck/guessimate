import {count} from './numbers';

/** 100, 250, 500, 1,000 and so on. */
const MILESTONES = Array.from({length: 24}, (_, i) => [1, 2.5, 5][i % 3]! * 10 ** (2 + Math.floor(i / 3)));

/** How far around a milestone it's still worth a sticker. */
const near = (milestone: number) => Math.max(5, milestone / 200);

export type Milestone = { label: string; reached: boolean };

/** What the sticker says close to a big round number, or just past it. */
export function milestoneOf(total: number): Milestone | null {
  const last = MILESTONES.filter(milestone => milestone <= total).at(-1);
  if (last && total - last <= near(last)) return {label: `Past ${count(last)}!`, reached: true};
  const next = MILESTONES.find(milestone => milestone > total);
  if (next && next - total <= near(next)) return {label: `${count(next - total)} to ${count(next)}`, reached: false};
  return null;
}
