import {computed, Directive, input} from '@angular/core';

const DRAWING =
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 140" preserveAspectRatio="none">' +
  '<defs><pattern id="p" width="7.2" height="7.2" patternUnits="userSpaceOnUse"><circle cx="3.6" cy="3.6" r="1.05" fill="#fff" fill-opacity=".32"/></pattern></defs>' +
  '<path fill="#ff5a3c" d="M0 0h100v140H0z"/><path fill="url(#p)" d="M5 5h90v130H5z"/>' +
  '<rect x="4.5" y="4.5" width="91" height="131" rx="10" fill="none" stroke="#fff" stroke-opacity=".6" stroke-width="1.6"/></svg>';

const CORAL = `url("data:image/svg+xml,${encodeURIComponent(DRAWING)}")`;

export const cardBackDrawing = (id: string) => `/api/card-backs/${encodeURIComponent(id)}.svg`;

export const cardBackLook = (id: string | null) => ({
  backgroundImage: id ? `url("${cardBackDrawing(id)}"), ${CORAL}` : CORAL,
  backgroundSize: '100% 100%',
  borderRadius: '14% / 10%',
  overflow: 'hidden',
  boxShadow: '0 3px 8px -2px rgba(40,20,10,.38)',
});

@Directive({
  selector: '[guessCardBack]',
  host: {
    '[style.background-image]': 'look().backgroundImage',
    '[style.background-size]': 'look().backgroundSize',
    '[style.border-radius]': 'look().borderRadius',
    '[style.overflow]': 'look().overflow',
    '[style.box-shadow]': 'look().boxShadow',
  },
})
export class CardBackDirective {
  readonly guessCardBack = input<string | null>('');

  protected readonly look = computed(() => cardBackLook(this.guessCardBack()));
}
