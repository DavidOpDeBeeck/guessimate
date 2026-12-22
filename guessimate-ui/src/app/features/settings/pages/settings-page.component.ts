import {Component, computed, inject} from '@angular/core';
import {TimerDuration, UserRole} from '../../session/models/session.model';
import {SessionStore} from '../../session/services/session.store';
import {TabletopPickerComponent} from '../../tabletops/components/tabletop-picker.component';
import {ChoiceComponent, Option} from '../components/choice.component';
import {DeckPickerComponent} from '../components/deck-picker.component';
import {ROW_NAME} from '../components/looks';
import {SwitchComponent} from '../components/switch.component';
import {DeckService} from '../services/deck.service';

/** For the whole table: every option in view, and they change along when someone else changes them. */
@Component({
  selector: 'app-settings-page',
  imports: [ChoiceComponent, DeckPickerComponent, SwitchComponent, TabletopPickerComponent],
  host: {class: 'flex flex-col gap-2 motion-safe:animate-page @xl:gap-2.5'},
  template: `
    @if (configuration(); as configuration) {
      <h3 [class]="heading">Deck</h3>
      <app-deck-picker [decks]="decks()" [current]="configuration.deck" (changed)="store.setDeck($event)"/>
      <h3 [class]="heading + ' mt-3 @xl:mt-4'">Table</h3>
      <app-tabletop-picker class="mb-4 @xl:mb-5" [current]="configuration.tabletop" (changed)="store.setTabletop($event)"/>
      <app-choice label="Timer" [options]="timers" [value]="configuration.timerDuration" (changed)="store.setTimerDuration($event)"/>
      <app-switch label="Auto reveal" [on]="configuration.autoReveal" (changed)="store.setAutoReveal($event)"/>
      <app-switch label="Reactions" [on]="configuration.reactionsEnabled" (changed)="store.setReactionsEnabled($event)"/>
      <app-switch label="Trick throws" [on]="configuration.trickThrows" (changed)="store.setTrickThrows($event)"/>
      <app-choice label="Auto join" [options]="autoJoinRoles" [value]="configuration.autoJoinRole" (changed)="store.setAutoJoin($event)"/>
    }
  `
})
export class SettingsPageComponent {

  protected readonly store = inject(SessionStore);

  protected readonly heading = ROW_NAME;
  protected readonly timers: Option<TimerDuration>[] = [
    {value: 'DISABLED', label: 'Off'},
    {value: 'FIVE_SECONDS', label: '5s'},
    {value: 'TEN_SECONDS', label: '10s'},
    {value: 'THIRTY_SECONDS', label: '30s'},
  ];
  protected readonly autoJoinRoles: Option<UserRole | null>[] = [
    {value: null, label: 'Off'},
    {value: 'ESTIMATOR', label: 'Estimator'},
    {value: 'OBSERVER', label: 'Observer'},
  ];

  protected readonly configuration = computed(() => this.store.lobby()?.configuration);
  protected readonly decks = inject(DeckService).decks;
}
