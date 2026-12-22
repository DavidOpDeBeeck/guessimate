import {TabletopLook} from '../services/tabletop.service';

/** Something that moves on a table. It lays out the whole moment at once, and it's gone when its last movement ends. */
export type TableAnimation = (stage: Stage) => void;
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
  /** The edge of the placemats, around a card of 100 by 140. */
  readonly outline?: string;
  private readonly root = document.createElement('div');
  private readonly animations: Animation[] = [];
  private readonly onMats: Element[] = [];
  /** Where there's something to read straight on the table. */
  private readonly texts: Box[];

  /** `seat`: where it's about, such as the one a card has just landed on. */
  constructor(private readonly host: HTMLElement, look: TabletopLook, readonly seat?: HTMLElement) {
    this.outline = look.placemat?.outline;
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

  /** A point that can move and turn, with things hung on it. Not without a size: then Safari leaves out its opacity. */
  joint(css = '', parent?: HTMLElement) {
    return this.add(`width:1px;height:1px;transform-origin:0 0;${css}`, undefined, parent);
  }

  play(element: Element, frames: Keyframe[], options: KeyframeAnimationOptions) {
    this.animations.push(element.animate(frames, {fill: 'both', ...options}));
  }

  /** Drawn on the placemat of this seat and under its card, which is 100 by 140 there. */
  onMat(body: string): SVGSVGElement {
    const mat = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    mat.setAttribute('viewBox', '-14 -14 128 168');
    mat.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;overflow:visible';
    mat.innerHTML = body;
    this.placemat!.append(mat);
    this.onMats.push(mat);
    return mat;
  }

  private get placemat() {
    return this.seat?.parentElement?.querySelector('app-placemat');
  }

  /** Something that lies on the table. */
  find(selector: string) {
    return this.host.closest('app-table')!.querySelector(selector);
  }

  private get taken(): Box[] {
    return [...this.host.closest('app-table')!.querySelectorAll('app-placemat, [data-seat], [data-pile-card], h1, app-corner, app-watchers, app-dock')].map(element => this.boxOf(element)).filter(box => box.width);
  }

  /** An open spot to lie still on, this far from the cards and the text, or as far as there's room. `x`: only on this part of the width. */
  free(room: number, x: readonly [number, number] = [0.05, 0.95]): Point {
    const taken = this.taken;
    const far = (at: Point) => Math.min(at.y - 8, this.height - at.y - 8, ...taken.map(box => Math.hypot(Math.max(box.x - at.x, 0, at.x - box.x - box.width), Math.max(box.y - at.y, 0, at.y - box.y - box.height))));
    let best = {x: this.width / 2, y: this.height / 2};
    let most = -1;
    for (let i = 0; i < 260; i++) {
      const at = {x: between(...x) * this.width, y: between(0.04, 0.96) * this.height};
      const clear = Math.min(room, far(at));
      if (clear > most) [best, most] = [at, clear];
      if (most >= room) break;
    }
    return best;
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
    this.onMats.forEach(mat => mat.remove());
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
