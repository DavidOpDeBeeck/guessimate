import {between, Point, TableAnimation, times} from './stage';

/** On the edge of the placemat. `turn`: which way is out there. `ahead`: from 0 behind your card to 1 in front of it, as it comes from your hand and so is heading up. */
type Edge = Point & { turn: number; ahead: number };
function edge(outline: string, count: number): Edge[] {
  const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
  path.setAttribute('d', outline);
  const length = path.getTotalLength();
  return times(count, i => {
    const at = i / count * length;
    const [a, b] = [path.getPointAtLength(at), path.getPointAtLength((at + 1) % length)];
    const turn = Math.atan2(b.y - a.y, b.x - a.x) - Math.PI / 2;
    return {x: a.x, y: a.y, turn, ahead: 0.5 - 0.5 * Math.sin(turn)};
  });
}

/** Soft, without a blur. */
const gradient = (id: string, colour: string, most: number) =>
  `<radialGradient id="${id}">${[1, 0.8, 0.46, 0.18, 0].map((part, i) => `<stop offset="${i / 4}" stop-color="${colour}" stop-opacity="${(most * part).toFixed(3)}"/>`).join('')}</radialGradient>`;
const out = (turn: number, by: number) => `translate(${(Math.cos(turn) * by).toFixed(1)}px,${(Math.sin(turn) * by).toFixed(1)}px)`;

/** Fine dust comes out from under your card and stays low, most of it ahead of the card. */
export const dust: TableAnimation = stage => {
  const {dark, outline} = stage;
  if (!stage.seat || !outline) return;
  const [clouds, grains] = [edge(outline, 38), edge(outline, 20)];
  const mat = stage.onMat(`<defs>${dark ? gradient('dust-far', '#b39c7c', 0.116) + gradient('dust-near', '#e2d2b6', 0.058) : gradient('dust-far', '#a07c50', 0.128) + gradient('dust-near', '#fffaf0', 0.29)}</defs>`
    + clouds.map(({x, y}, i) => `<circle class="cloud" r="${i % 2 ? 15 : 11}" fill="url(#dust-${i % 3 === 1 ? 'near' : 'far'})" cx="${x}" cy="${y}"/>`).join('')
    + grains.map(({x, y}) => `<circle class="grain" r="${between(0.55, 1.15).toFixed(2)}" fill="${dark ? '#d8c5a4' : '#8f6a3e'}" cx="${x}" cy="${y}"/>`).join(''));

  mat.querySelectorAll<SVGElement>('.cloud').forEach((cloud, i) => {
    const {turn, ahead, x, y} = clouds[i]!;
    const far = (3.8 + 23 * ahead ** 1.4) * between(0.55, 1.15);
    const way = turn + between(-0.35, 0.35);
    const size = (0.75 + 0.75 * ahead) * between(0.75, 1.35);
    cloud.style.transformOrigin = `${x}px ${y}px`;
    stage.play(cloud, [
      {transform: `${out(turn, -8)} scale(.3)`, opacity: 0.4},
      {transform: `${out(way, far * 0.72)} scale(${size.toFixed(2)})`, opacity: 0.55 + 0.45 * ahead, offset: 0.3},
      {transform: `${out(way, far)} scale(${(size * 1.45).toFixed(2)})`, opacity: 0},
    ], {duration: between(950, 1500), easing: 'cubic-bezier(.1,.75,.35,1)'});
  });
  mat.querySelectorAll<SVGElement>('.grain').forEach((grain, i) => {
    const {turn, ahead} = grains[i]!;
    const far = (7 + 34 * ahead) * between(0.35, 1.2);
    const way = turn + between(-0.5, 0.5);
    stage.play(grain, [
      {transform: out(turn, -6), opacity: 0},
      {transform: out(way, far * 0.7), opacity: 0.65, offset: 0.25},
      {transform: out(way, far), opacity: 0.5, offset: 0.6},
      {transform: out(way, far + 1), opacity: 0},
    ], {duration: between(800, 1300), easing: 'cubic-bezier(.1,.8,.35,1)'});
  });
};
