import {computed, Directive, input} from '@angular/core';

// Coral with fine dots, drawn to scale with the card. The logo has it, and it stands in for a drawing that isn't there.
const DRAWING =
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 140" preserveAspectRatio="none">' +
  '<defs><pattern id="p" width="7.2" height="7.2" patternUnits="userSpaceOnUse"><circle cx="3.6" cy="3.6" r="1.05" fill="#fff" fill-opacity=".32"/></pattern></defs>' +
  '<path fill="#ff5a3c" d="M0 0h100v140H0z"/><path fill="url(#p)" d="M5 5h90v130H5z"/>' +
  '<rect x="4.5" y="4.5" width="91" height="131" rx="10" fill="none" stroke="#fff" stroke-opacity=".6" stroke-width="1.6"/></svg>';

const CORAL = `url("data:image/svg+xml,${encodeURIComponent(DRAWING)}")`;

export const cardBackDrawing = (id: string) => `/api/card-backs/${encodeURIComponent(id)}.svg`;

/** Makes any element the back of a card: the one with this id, or coral without one. */
@Directive({
  selector: '[appCardBack]',
  host: {
    '[style.background-image]': 'image()',
    '[style.background-size]': '"100% 100%"',
    '[style.border-radius]': '"14% / 10%"',
    '[style.overflow]': '"hidden"',
    '[style.box-shadow]': '"0 3px 8px -2px rgba(40,20,10,.38)"',
  },
})
export class CardBackDirective {
  readonly appCardBack = input<string | null>('');

  protected readonly image = computed(() => {
    const id = this.appCardBack();
    return id ? `url("${cardBackDrawing(id)}"), ${CORAL}` : CORAL;
  });
}
