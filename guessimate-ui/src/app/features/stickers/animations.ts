export const CORAL = 'var(--color-coral)';
export const GOLD = '#ffbe1a';

export const between = (low: number, high: number) => low + Math.random() * (high - low);

export const move = (parts: HTMLElement[], frames: string[], duration: number) =>
  parts.forEach(part => part.animate(frames.map(transform => ({transform})), {duration, easing: 'ease-out', composite: 'add'}));

export function animatePart(svg: SVGSVGElement, selector: string, duration: number, delay: number, frames: Keyframe[]) {
  svg.querySelectorAll(selector).forEach(part => {
    part.animate(frames.map(frame => ({...frame, easing: 'ease-in-out'})), {duration, delay});
  });
}

export function spawn(layer: HTMLElement, css: string, frames: Keyframe[], options: KeyframeAnimationOptions, drawing?: Node): HTMLElement {
  const element = document.createElement('span');
  element.style.cssText = `position:absolute;pointer-events:none;${css}`;
  if (drawing) element.append(drawing);
  layer.appendChild(element);
  const waits = Number(options.delay ?? 0) > 0;
  const shown = waits ? [{...frames[0], opacity: 0, offset: 0}, {opacity: 1, ...frames[0], offset: 0.001}, ...frames.slice(1)] : frames;
  const remove = () => element.remove();
  element.animate(shown, options).finished.then(remove, remove);
  return element;
}
