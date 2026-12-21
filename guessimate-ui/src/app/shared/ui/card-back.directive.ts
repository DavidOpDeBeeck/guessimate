import {Directive} from '@angular/core';

// Coral with fine dots, drawn to scale with the card.
const DRAWING =
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 140" preserveAspectRatio="none">' +
  '<defs><pattern id="p" width="7.2" height="7.2" patternUnits="userSpaceOnUse"><circle cx="3.6" cy="3.6" r="1.05" fill="#fff" fill-opacity=".32"/></pattern></defs>' +
  '<path fill="#ff5a3c" d="M0 0h100v140H0z"/><path fill="url(#p)" d="M5 5h90v130H5z"/>' +
  '<rect x="4.5" y="4.5" width="91" height="131" rx="10" fill="none" stroke="#fff" stroke-opacity=".6" stroke-width="1.6"/></svg>';

const IMAGE = `url("data:image/svg+xml,${encodeURIComponent(DRAWING)}")`;

/** Everything here is also the look of cards made outside a template, such as flying ones. */
export const CARD_BACK_STYLE: Partial<CSSStyleDeclaration> = {
  backgroundImage: IMAGE,
  backgroundSize: '100% 100%',
  borderRadius: '14% / 10%',
  overflow: 'hidden',
  boxShadow: '0 3px 8px -2px rgba(40,20,10,.38)',
};

/** Makes any element the back of a card. */
@Directive({
  selector: '[appCardBack]',
  host: {
    '[style.background-image]': 'look.backgroundImage',
    '[style.background-size]': 'look.backgroundSize',
    '[style.border-radius]': 'look.borderRadius',
    '[style.overflow]': 'look.overflow',
    '[style.box-shadow]': 'look.boxShadow',
  },
})
export class CardBackDirective {
  protected readonly look = CARD_BACK_STYLE;
}
