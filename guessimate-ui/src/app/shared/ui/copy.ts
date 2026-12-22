/** Where the middle of it is on the page, and how big it looks. */
export type Place = { x: number; y: number; width: number; height: number };

export const placeOf = (element: Element): Place => {
  const {left, top, width, height} = element.getBoundingClientRect();
  return {x: left + width / 2, y: top + height / 2, width, height};
};

/** From one place to another, for an element that is at the second. */
export const from = (there: Place, here: Place) => `${there.x - here.x}px ${there.y - here.y}px`;

/** A copy of it, exactly where it is and as it looks now, that can still go away when the page it's on is gone. Nothing on it starts again or can be used. */
export function copyOf(element: HTMLElement, into: HTMLElement): HTMLElement {
  const {left, top, width, height} = element.getBoundingClientRect();
  const around = into === document.body ? {left: 0, top: 0} : into.getBoundingClientRect();
  const copy = element.cloneNode(true) as HTMLElement;
  copy.dataset['copy'] = '';
  copy.inert = true;
  copy.style.cssText += `;position:absolute;inset:auto;z-index:55;pointer-events:none;left:${left - around.left}px;top:${top - around.top}px;width:${width}px;height:${height}px`;
  into.append(copy);
  // These aren't part of what's copied
  const [before, after] = [element, copy].map(root => root.querySelectorAll<HTMLElement>('*'));
  before!.forEach((original, i) => {
    if (original.scrollTop) after![i]!.scrollTop = original.scrollTop;
    if (original instanceof HTMLInputElement) (after![i] as HTMLInputElement).value = original.value;
  });
  return copy;
}
