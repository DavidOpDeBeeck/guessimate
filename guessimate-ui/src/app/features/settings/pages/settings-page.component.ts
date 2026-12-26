import {Component, computed, inject} from '@angular/core';
import {AutoJoin, TimerDuration} from '../../session/models/session.model';
import {SessionStore} from '../../session/services/session.store';
import {TabletopPickerComponent} from '../../tabletops/components/tabletop-picker.component';
import {ChoiceComponent, Option} from '../components/choice.component';
import {DeckPickerComponent} from '../components/deck-picker.component';
import {SwitchComponent} from '../components/switch.component';
import {DeckService} from '../services/deck.service';

@Component({
  selector: 'guess-settings-page',
  imports: [ChoiceComponent, DeckPickerComponent, SwitchComponent, TabletopPickerComponent],
  host: {class: 'flex flex-col gap-2 @xl:gap-2.5'},
  template: `
    @if (configuration(); as configuration) {
      <h3 class="font-bricolage text-lg font-semibold">Deck</h3>
      <guess-deck-picker [decks]="decks()" [current]="configuration.deck" (changed)="store.setDeck($event)"/>
      <h3 class="mt-3 font-bricolage text-lg font-semibold @xl:mt-4">Table</h3>
      <guess-tabletop-picker class="mb-4 @xl:mb-5" [current]="configuration.tabletop" (changed)="store.setTabletop($event)"/>
      <guess-choice label="Timer" [options]="timers" [value]="configuration.timerDuration" (changed)="store.setTimerDuration($event)"/>
      <guess-switch label="Auto reveal" [on]="configuration.autoReveal" (changed)="store.setAutoReveal($event)"/>
      <guess-switch label="Reactions" [on]="configuration.reactionsEnabled" (changed)="store.setReactionsEnabled($event)"/>
      <guess-switch label="Trick throws" [on]="configuration.trickThrows" (changed)="store.setTrickThrows($event)"/>
      <guess-choice label="Auto join" [options]="autoJoins" [value]="configuration.autoJoin" (changed)="store.setAutoJoin($event)"/>
    }
  `
})
export class SettingsPageComponent {

  protected readonly store = inject(SessionStore);

  protected readonly timers: Option<TimerDuration>[] = [
    {value: 'DISABLED', label: 'Off'},
    {value: 'FIVE_SECONDS', label: '5s'},
    {value: 'TEN_SECONDS', label: '10s'},
    {value: 'THIRTY_SECONDS', label: '30s'},
  ];
  protected readonly autoJoins: Option<AutoJoin>[] = [
    {value: 'DISABLED', label: 'Off'},
    {value: 'ESTIMATOR', label: 'Estimator'},
    {value: 'OBSERVER', label: 'Observer'},
  ];

  protected readonly configuration = computed(() => this.store.lobby()?.configuration);
  private readonly deckService = inject(DeckService);
  protected readonly decks = this.deckService.decks;

  constructor() {
    this.deckService.load();
  }
}
