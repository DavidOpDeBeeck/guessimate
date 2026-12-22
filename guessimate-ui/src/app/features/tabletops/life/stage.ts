import {TabletopLook} from '../services/tabletop.service';

/** What moves on a table. Each of these lays out the whole moment at once, and it's gone when its last movement ends. */
export type Life = {
  /** Now and then. */
  now(stage: Stage): void;
  /** A card has just landed on this seat, with its middle here. */
  land?(stage: Stage, at: Point, seat: HTMLElement): void;
  /** Everyone picked the same card. */
  same(stage: Stage): void;
  /** Drawings it needs from the server, besides the table's own. */
  parts?: string[];
};
export type Point = { x: number; y: number };
type Box = Point & { width: number; height: number };
/** Somewhere along a path, and the way it's heading in degrees. */
export type Step = Point & { turn: number };

/** The same width as in the drawings of the tables: under it everything is drawn smaller. */
const PHONE = 700;
const TEXT = 'h1, [class*="text-on-table"], [data-seat] > span';

/** The table for as long as something moves on it, between its drawing and the cards. */
export class Stage {
  readonly width: number;
  readonly height: number;
  readonly phone: boolean;
  /** How large things are drawn. */
  readonly scale: number;
  readonly dark: boolean;
  private readonly root = document.createElement('div');
  private readonly animations: Animation[] = [];
  /** Where there's something to read straight on the table. */
  private readonly texts: Box[];

  constructor(private readonly host: HTMLElement, private readonly look: TabletopLook) {
    this.width = host.clientWidth;
    this.height = host.clientHeight;
    this.phone = this.width <= PHONE;
    this.scale = this.phone ? 0.62 : 1;
    this.dark = look.dark;
    this.root.style.cssText = 'position:absolute;inset:0;isolation:isolate';
    host.append(this.root);
    this.texts = [...host.closest('app-table')!.querySelectorAll(TEXT)].map(text => this.boxOf(text)).filter(text => text.width);
  }

  middleOf(element: Element): Point {
    const {x, y, width, height} = this.boxOf(element);
    return {x: x + width / 2, y: y + height / 2};
  }

  boxOf(element: Element): Box {
    const table = this.host.getBoundingClientRect();
    const {left, top, width, height} = element.getBoundingClientRect();
    return {x: left - table.left, y: top - table.top, width, height};
  }

  add(css: string, drawing?: string, parent: HTMLElement = this.root): HTMLElement {
    const element = document.createElement('div');
    element.style.cssText = `position:absolute;left:0;top:0;${css}`;
    if (drawing) element.style.background = `${drawing} 0 0/100% 100% no-repeat`;
    parent.append(element);
    return element;
  }

  /** A point that can move and turn, with things hung on it. */
  joint(css = '', parent?: HTMLElement) {
    return this.add(`width:0;height:0;${css}`, undefined, parent);
  }

  play(element: HTMLElement, frames: Keyframe[], options: KeyframeAnimationOptions) {
    this.animations.push(element.animate(frames, {fill: 'both', ...options}));
  }

  /** A drawing of the table itself that comes from the server, as large as the table. */
  part(name: string, css = '', parent?: HTMLElement) {
    return this.add(`width:${this.width}px;height:${this.height}px;${css}`, `url("${this.look.part(name)}")`, parent);
  }

  /** Something that lies on the table. */
  find(selector: string) {
    return this.host.closest('app-table')!.querySelector(selector);
  }

  /** The one that gets in the way of what's to read the least. */
  clearest<T>(make: () => T, pointsOf: (made: T) => Point[], room: number): T {
    const hits = (points: Point[]) => points.filter(({x, y}) => this.texts.some(text =>
      x > text.x - room && x < text.x + text.width + room && y > text.y - room && y < text.y + text.height + room)).length;
    let best = make();
    let least = hits(pointsOf(best));
    for (let i = 0; i < 12 && least; i++) {
      const next = make();
      const count = hits(pointsOf(next));
      if (count < least) [best, least] = [next, count];
    }
    return best;
  }


  /** When everything on it has come to an end, or was taken away. */
  async over() {
    await Promise.allSettled(this.animations.map(animation => animation.finished));
    this.root.remove();
  }

  /** Takes everything away. */
  clear() {
    const cancel = () => this.animations.forEach(animation => animation.cancel());
    // Nothing fades while nobody sees it
    if (document.hidden) return cancel();
    const fade = this.root.animate([{opacity: 1}, {opacity: 0}], {duration: 300, fill: 'forwards'});
    fade.finished.then(cancel, cancel);
  }
}

export const between = (low: number, high: number) => low + Math.random() * (high - low);
export const oneOf = <T>(all: readonly T[]) => all[Math.floor(Math.random() * all.length)]!;
export const either = () => Math.random() < 0.5;
export const times = <T>(count: number, make: (i: number) => T) => Array.from({length: count}, (_, i) => make(i));

export const svg = (viewBox: string, body: string) => `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="${viewBox}" preserveAspectRatio="none">${body}</svg>`)}")`;
export const move = (x: number, y: number, turn = 0) => `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) rotate(${turn.toFixed(1)}deg)`;

const SAMPLES = 200;

/** Steps of the same length along a bend, so what follows it keeps its speed. */
export function follow([a, b, c, d]: [Point, Point, Point, Point], count = 36): { steps: Step[]; length: number } {
  const on = (t: number, axis: 'x' | 'y') => (1 - t) ** 3 * a[axis] + 3 * (1 - t) ** 2 * t * b[axis] + 3 * (1 - t) * t * t * c[axis] + t ** 3 * d[axis];
  const points = times(SAMPLES + 1, i => ({x: on(i / SAMPLES, 'x'), y: on(i / SAMPLES, 'y')}));
  const reached = [0];
  for (let i = 1; i <= SAMPLES; i++) reached.push(reached[i - 1]! + Math.hypot(points[i]!.x - points[i - 1]!.x, points[i]!.y - points[i - 1]!.y));
  const length = reached[SAMPLES]!;
  let at = 0;
  let turn: number | undefined;
  const steps = times(count + 1, i => {
    while (at < SAMPLES - 1 && reached[at + 1]! < length * i / count) at++;
    const [here, next] = [points[at]!, points[at + 1]!];
    const heading = Math.atan2(next.y - here.y, next.x - here.x) * 180 / Math.PI;
    // The short way round
    turn = turn === undefined ? heading : turn + ((heading - turn + 540) % 360 + 360) % 360 - 180;
    return {...here, turn};
  });
  return {steps, length};
}

/** Along a path, from outside the table on one side to outside it on the other. */
export function across(stage: Stage, outside: number): [Point, Point, Point, Point] {
  const {width, height} = stage;
  const [from, to] = either() ? [-outside, width + outside] : [width + outside, -outside];
  const at = (part: number) => ({x: from + (to - from) * part, y: between(0.14, 0.95) * height});
  return [at(0), at(1 / 3), at(2 / 3), at(1)];
}
