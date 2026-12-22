/** Shows whose sticker this is for a moment. */
export function showTag(sticker: HTMLElement) {
  const tag = keepInside(sticker);
  if (!tag) return;
  tag.getAnimations().forEach(animation => animation.cancel());
  tag.animate([{opacity: 0}, {opacity: 1, offset: 0.08}, {opacity: 1, offset: 0.88}, {opacity: 0}], {duration: 1900, delay: 250});
  // Above the stickers on the other cards
  sticker.closest('app-card-stickers')?.animate([{zIndex: 20}, {zIndex: 20}], 2150);
}

/** A name beside the edge of the table moves in until it can be read. */
export function keepInside(sticker: HTMLElement) {
  const tag = sticker.querySelector<HTMLElement>('[data-tag]');
  const table = sticker.closest('app-table');
  if (!tag || !table) return null;
  tag.style.marginLeft = '0';
  const pane = table.getBoundingClientRect();
  const box = tag.getBoundingClientRect();
  tag.style.marginLeft = `${Math.max(0, pane.left + 4 - box.left) - Math.max(0, box.right - pane.right + 4)}px`;
  return tag;
}
