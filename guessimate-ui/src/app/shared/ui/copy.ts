export type Place = { x: number; y: number; width: number; height: number };

export const placeOf = (element: Element): Place => {
  const {left, top, width, height} = element.getBoundingClientRect();
  return {x: left + width / 2, y: top + height / 2, width, height};
};

export const from = (there: Place, here: Place) => `${there.x - here.x}px ${there.y - here.y}px`;

const STILL = ['animate-none!', 'transition-none!', '**:animate-none!', '**:transition-none!'];

export function copyOf(element: HTMLElement, into: HTMLElement): HTMLElement {
  const {left, top, width, height} = element.getBoundingClientRect();
  const around = into === document.body ? {left: 0, top: 0} : into.getBoundingClientRect();
  const copy = element.cloneNode(true) as HTMLElement;
  copy.classList.add(...STILL);
  copy.inert = true;
  copy.style.cssText += `;position:absolute;inset:auto;z-index:55;pointer-events:none;left:${left - around.left}px;top:${top - around.top}px;width:${width}px;height:${height}px`;
  into.append(copy);
  const [before, after] = [element, copy].map(root => root.querySelectorAll<HTMLElement>('*'));
  before!.forEach((original, i) => {
    if (original.scrollTop) after![i]!.scrollTop = original.scrollTop;
    if (original instanceof HTMLInputElement) (after![i] as HTMLInputElement).value = original.value;
  });
  return copy;
}
