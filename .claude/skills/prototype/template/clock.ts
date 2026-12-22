// Everything that moves in a pane goes by this clock, so it can be slowed down, or stand still as with reduced motion.

const real = {
  now: performance.now.bind(performance),
  setTimeout: window.setTimeout.bind(window),
  setInterval: window.setInterval.bind(window),
  requestAnimationFrame: window.requestAnimationFrame.bind(window),
  animate: Element.prototype.animate,
  updatePlaybackRate: Animation.prototype.updatePlaybackRate,
  matchMedia: window.matchMedia.bind(window),
};

let chosen = 1;
let speed = 1;
let still = false;
/** From here on this speed counts, in real time and on this clock. */
let since = {real: 0, here: 0};
const here = (at: number) => since.here + (at - since.real) * speed;

const run = (at: number) => {
  const now = real.now();
  since = {real: now, here: here(now)};
  speed = at;
};

export function setClock(to: { speed: number; still: boolean }) {
  chosen = to.speed;
  run(chosen);
  still = to.still;
  followMotion();
}

/** In real time, whatever the speed. */
export const pause = (ms: number) => new Promise<void>(resolve => real.setTimeout(resolve, ms));
export const nextFrame = () => new Promise<void>(resolve => real.requestAnimationFrame(() => resolve()));

export function installClock() {
  const started = Date.now() - real.now();
  Date.now = () => Math.round(started + here(real.now()));
  performance.now = () => here(real.now());
  const timeStamp = Object.getOwnPropertyDescriptor(Event.prototype, 'timeStamp')!.get!;
  Object.defineProperty(Event.prototype, 'timeStamp', {get() { return here(timeStamp.call(this)); }});
  window.setTimeout = ((run: TimerHandler, ms = 0, ...rest: unknown[]) => real.setTimeout(run, ms / speed, ...rest)) as typeof window.setTimeout;
  window.setInterval = ((run: TimerHandler, ms = 0, ...rest: unknown[]) => real.setInterval(run, ms / speed, ...rest)) as typeof window.setInterval;
  window.requestAnimationFrame = callback => real.requestAnimationFrame(at => callback(here(at)));

  // While you hold a card it goes at full speed, or no flick would be the flick you made
  addEventListener('pointerdown', () => run(1), true);
  for (const end of ['pointerup', 'pointercancel']) addEventListener(end, () => run(chosen), true);

  const paced = new WeakSet<Animation>();
  const pace = (animation: Animation) => {
    if (paced.has(animation)) return;
    paced.add(animation);
    if (chosen !== 1) animation.playbackRate *= chosen;
  };
  Element.prototype.animate = function (...how) {
    const animation = real.animate.apply(this, how);
    pace(animation);
    return animation;
  };
  Animation.prototype.updatePlaybackRate = function (rate) {
    real.updatePlaybackRate.call(this, rate * chosen);
  };
  // Those from the stylesheets don't say when they start
  const follow = () => {
    if (chosen !== 1) document.getAnimations().forEach(pace);
    real.requestAnimationFrame(follow);
  };
  follow();

  window.matchMedia = query => {
    const list = real.matchMedia(query);
    const asks = /prefers-reduced-motion(: *(reduce|no-preference))?/.exec(query);
    if (asks) Object.defineProperty(list, 'matches', {get: () => still === (asks[2] !== 'no-preference')});
    return list;
  };
  new MutationObserver(followMotion).observe(document.head, {childList: true, subtree: true, characterData: true});
}

/** What the stylesheets say about reduced motion goes by the frame, not by this device. */
const media = new WeakMap<CSSMediaRule, string>();
function followMotion() {
  const follow = (rules: CSSRuleList) => {
    for (const rule of rules) {
      if (rule instanceof CSSMediaRule && (media.has(rule) || rule.media.mediaText.includes('prefers-reduced-motion'))) {
        const own = media.get(rule) ?? rule.media.mediaText;
        media.set(rule, own);
        const now = own.replace(/\(prefers-reduced-motion(: *(reduce|no-preference))?\)/g, (_, __, value) =>
          still === (value !== 'no-preference') ? '(min-width: 0px)' : '(max-width: 0px)');
        if (rule.media.mediaText !== now) rule.media.mediaText = now;
      }
      if ('cssRules' in rule) follow(rule.cssRules as CSSRuleList);
    }
  };
  for (const sheet of document.styleSheets) follow(sheet.cssRules);
}
