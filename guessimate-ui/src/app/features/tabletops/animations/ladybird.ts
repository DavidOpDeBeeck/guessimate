import {between, either, move, oneOf, Point, Stage, svg, TableAnimation, times} from './stage';

/** A ladybird from above, heading right: walking, or with its wings out. */
const drawing = (flying: boolean, shell: string, body: string, wing: string) => svg('0 0 40 40',
  `<path d="M14 9L10 3M21 8L21 2M27 10L31 4M14 31L10 37M21 32L21 38M27 30L31 36" stroke="${body}" stroke-width="2" stroke-linecap="round"/><circle cx="31" cy="20" r="7" fill="${body}"/>` + (flying
    ? `<path fill="${body}" d="M28 20C28 14 23 13 18 13C10 13 6 16 6 20C6 24 10 27 18 27C23 27 28 26 28 20z"/><path fill="${wing}" fill-opacity=".6" d="M24 16C10 15 -1 8 2 3C10 -1 22 6 24 16zM24 24C10 25 -1 32 2 37C10 41 22 34 24 24z"/><path fill="${shell}" d="M28 16C22 14 14 8 14 1C22 0 30 7 28 16zM28 24C22 26 14 32 14 39C22 40 30 33 28 24z"/>`
    : `<path fill="${shell}" d="M31 20C31 11 25 7 18 7C9 7 4 13 4 20C4 27 9 33 18 33C25 33 31 29 31 20z"/><path d="M4 20H31" stroke="${body}" stroke-width="1.6"/><g fill="${body}"><circle cx="23" cy="13.5" r="2.6"/><circle cx="23" cy="26.5" r="2.6"/><circle cx="13" cy="13" r="2.6"/><circle cx="13" cy="27" r="2.6"/></g>`));

type Stop = Point & { turn: number; at: number };
/** Pixels in a second. */
const PACE = 48;
const FLIGHT = 1500;
const RAD = Math.PI / 180;

/** In from the side in three stretches, with a look around after each. */
function walk({width, height, scale}: Stage): Stop[] {
  const left = either();
  let [x, y, turn, at] = [left ? -20 : width + 20, between(0.18, 0.82) * height, (left ? 0 : 180) + between(-25, 25), 0];
  const stops = [{x, y, turn, at}];
  for (let stretch = 0; stretch < 3; stretch++) {
    const step = between(90, 170) * scale / 4;
    for (let i = 0; i < 4; i++) {
      turn += between(-14, 14);
      x += Math.cos(turn * RAD) * step;
      y += Math.sin(turn * RAD) * step;
      at += step / PACE * 1000;
      stops.push({x, y, turn, at});
    }
    at += between(700, 1300);
    stops.push({x, y, turn, at});
    if (stretch < 2) {
      turn += between(-35, 35);
      at += 260;
      stops.push({x, y, turn, at});
    }
  }
  return stops;
}

/** Walks along these stops, opens its wings and flies off. */
function release(stage: Stage, stops: Stop[]) {
  const size = stage.phone ? 23 : 30;
  const colours: [string, string, string] = stage.dark ? ['#b8452f', '#0c0b0a', '#8b8378'] : ['#e5533a', '#2b2623', '#fff'];
  const bug = stage.joint();
  const shadow = stage.add(`width:${size * 0.8}px;height:${size * 0.62}px;left:${-size * 0.4}px;top:${-size * 0.2}px;border-radius:50%;background:${stage.dark ? '#000' : '#6b5d45'}`, undefined, bug);
  const body = stage.add(`width:${size}px;height:${size}px;left:${-size / 2}px;top:${-size / 2}px`, undefined, bug);
  const walking = stage.add('width:100%;height:100%', drawing(false, ...colours), body);
  const flying = stage.add('width:100%;height:100%', drawing(true, ...colours), body);

  const last = stops.at(-1)!;
  const off = last.at + 260;
  const away = last.turn + between(-30, 30);
  const reach = Math.max(stage.width, stage.height) * 0.8;
  const end = off + FLIGHT;
  stage.play(bug, [
    ...stops.map(({x, y, turn, at}) => ({offset: at / end, transform: move(x, y, turn)})),
    {offset: off / end, transform: move(last.x, last.y, last.turn), easing: 'cubic-bezier(.5,0,.8,.7)'},
    {offset: 1, transform: move(last.x + Math.cos(away * RAD) * reach, last.y + Math.sin(away * RAD) * reach - 160, away)},
  ], {duration: end});
  stage.play(walking, [{opacity: 1}, {opacity: 0}], {duration: 60, delay: off - 240});
  stage.play(flying, [{opacity: 0}, {opacity: 1}], {duration: 60, delay: off - 240});
  stage.play(body, [{transform: 'scale(1)'}, {transform: 'scale(1.9)'}], {duration: FLIGHT, delay: off, easing: 'ease-out'});
  stage.play(shadow, [{transform: 'none', opacity: 0.22}, {transform: 'translate(30px, 60px)', opacity: 0}], {duration: FLIGHT * 0.6, delay: off});
}

/** It walks across the table, stops now and then, and flies off. */
export const ladybird: TableAnimation = stage => release(stage, stage.clearest(() => walk(stage), stops => stops, 18));

/** A few of them fly up from under the cards. */
export const ladybirds: TableAnimation = stage => times(stage.phone ? 5 : 7, i => release(stage, [{
  x: stage.width * between(0.45, 0.55),
  y: stage.height * between(0.4, 0.54),
  turn: oneOf([0, 180]) + between(-90, 90),
  at: i * 170,
}]));
