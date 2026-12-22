import {between, either, Point, svg, TableAnimation} from './stage';

/** It darts over the water, hangs still in the air for a moment, and darts on. */
export const dragonfly: TableAnimation = stage => {
  const {width, height, dark, scale} = stage;
  const [body, light, wing] = dark ? ['#1f7c86', '#54b5b8', '#a9d6da'] : ['#177e8c', '#5cc4c6', '#ffffff'];
  const left = either();
  const x = (part: number) => (left ? part : 1 - part) * width;
  const stops: Point[] = [
    {x: x(-0.08), y: between(0.3, 0.7) * height},
    ...[0.12, 0.3, 0.16, 0.72, 0.88].map(part => stage.free(48 * scale, [Math.min(x(part - 0.09), x(part + 0.09)) / width, Math.max(x(part - 0.09), x(part + 0.09)) / width])),
    {x: x(1.1), y: between(0.05, 0.3) * height},
  ];
  const DART = 420;
  const HANG = 950;
  const total = (stops.length - 1) * (DART + HANG) - HANG;
  const frames = (dx: number, dy: number, size: number) => stops.flatMap((to, i) => {
    if (!i) return [];
    const from = stops[i - 1]!;
    const before = (i - 1) * (DART + HANG);
    const turn = Math.atan2(to.y - from.y, to.x - from.x) * 180 / Math.PI;
    const at = (t: number, p: Point, a: number, easing = 'linear') => ({offset: Math.min(1, t / total), transform: `translate(${(p.x + dx).toFixed(1)}px,${(p.y + dy).toFixed(1)}px) rotate(${a.toFixed(1)}deg) scale(${size})`, easing});
    const hangs = i < stops.length - 1;
    const next = hangs ? Math.atan2(stops[i + 1]!.y - to.y, stops[i + 1]!.x - to.x) * 180 / Math.PI : turn;
    // The short way round to where it's going next
    const turned = turn + ((next - turn + 540) % 360 + 360) % 360 - 180;
    return [
      at(before, from, turn, 'cubic-bezier(.3,0,.2,1)'),
      at(before + DART, to, turn, 'ease-in-out'),
      ...(hangs ? [
        at(before + DART + 260, {x: to.x + 4, y: to.y - 5}, turn - 3, 'ease-in-out'),
        at(before + DART + 540, {x: to.x - 3, y: to.y + 3}, turn + 2, 'ease-in-out'),
        at(before + DART + HANG - 40, to, turned),
      ] : []),
    ];
  });
  const wings = `<path d="M8 -2C14 -14 22 -40 13 -45C5 -48 1 -22 3 -2zM1 -2C1 -14 -4 -40 -14 -40C-22 -38 -12 -14 -3 -2z"/><path d="M8 2C14 14 22 40 13 45C5 48 1 22 3 2zM1 2C1 14 -4 40 -14 40C-22 38 -12 14 -3 2z"/>`;
  const box = 'width:100px;height:100px;left:-66px;top:-50px';
  const trunk = (fill: string) => `<path d="M2 -2.600L-58 -1.300Q-61 0 -58 1.300L2 2.600z" fill="${fill}"/><ellipse cx="4" rx="9" ry="4.400" fill="${fill}"/><circle cx="14" r="4.600" fill="${fill}"/>`;
  const shadow = stage.joint(`opacity:${dark ? 0.35 : 0.13}`);
  stage.add(box, svg('-66 -50 100 100', trunk('#04302f') + `<g fill="#04302f" fill-opacity=".45">${wings}</g>`), shadow);
  stage.play(shadow, frames(26 * scale, 42 * scale, scale), {duration: total});
  const fly = stage.joint();
  stage.play(fly, frames(0, 0, scale * 1.15), {duration: total});
  const beat = stage.add(box, svg('-66 -50 100 100', `<g fill="${wing}" fill-opacity="${dark ? 0.3 : 0.62}" stroke="${body}" stroke-opacity=".5" stroke-width=".9">${wings}</g>`), fly);
  beat.style.transformOrigin = '66px 50px';
  stage.play(beat, [{transform: 'scaleY(1)'}, {transform: 'scaleY(.8)'}], {duration: 45, direction: 'alternate', iterations: Math.ceil(total / 45)});
  stage.add(box, svg('-66 -50 100 100', trunk(body) + `<path d="M-6 0H-56" stroke="${light}" stroke-width="1.500" stroke-dasharray="6 3"/><ellipse cx="4" cy="-1.300" rx="6" ry="1.500" fill="${light}"/><circle cx="15" cy="-2.600" r="2" fill="${light}"/><circle cx="15" cy="2.600" r="2" fill="${light}"/>`), fly);
};
