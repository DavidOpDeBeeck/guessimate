import {Component, computed, DestroyRef, inject, linkedSignal} from '@angular/core';
import {RouterLink} from '@angular/router';
import {ThemePreference, ThemeService} from '../../../core/services/theme.service';
import {TextActionDirective} from '../../../shared/ui/text-action.directive';
import {UnfoldComponent} from '../../../shared/ui/unfold.component';
import {CardBackPickerComponent} from '../../card-backs/components/card-back-picker.component';
import {DebugService} from '../../debug/services/debug.service';
import {SessionStore} from '../../session/services/session.store';
import {SoundsService} from '../../sounds/services/sounds.service';
import {ChoiceComponent, Option} from '../components/choice.component';
import {RowComponent} from '../components/row.component';
import {SwitchComponent} from '../components/switch.component';

@Component({
  selector: 'guess-preferences-page',
  imports: [CardBackPickerComponent, ChoiceComponent, RouterLink, RowComponent, SwitchComponent, TextActionDirective, UnfoldComponent],
  host: {class: 'flex flex-col gap-2 @xl:gap-2.5'},
  template: `
    <label guessRow="Name" class="flex-nowrap">
      <input #field type="text" maxlength="16" autocomplete="off" data-lpignore="true" data-1p-ignore
             [value]="name()" (input)="name.set(field.value)" (blur)="saveName(); field.value = name()" (keydown.enter)="field.blur()"
             class="mr-1.5 h-8 w-48 min-w-0 rounded-[10px] bg-stone-100 px-3 font-semibold outline-none focus:ring-2 focus:ring-coral @xl:w-64 dark:bg-stone-800"/>
    </label>
    <guess-card-back-picker class="my-3" [current]="store.cardBack()" (changed)="store.setCardBack($event)"/>
    <guess-choice label="Look" [options]="looks" [value]="themeService.theme()" (changed)="themeService.setTheme($event)"/>
    <guess-switch label="Sounds" [on]="soundsService.on()" (changed)="soundsService.turn($event)"/>
    <div>
      <guess-switch label="Debug log" [on]="debugService.debugMode()" (changed)="debugService.setDebugMode($event)"/>
      <guess-unfold [open]="debugService.debugMode()">
        <a routerLink="../debug" replaceUrl guessTextAction class="mx-4 mt-3 mb-2">Open the debug log</a>
      </guess-unfold>
    </div>
  `
})
export class PreferencesPageComponent {

  protected readonly store = inject(SessionStore);
  protected readonly themeService = inject(ThemeService);
  protected readonly soundsService = inject(SoundsService);
  protected readonly debugService = inject(DebugService);

  protected readonly looks: Option<ThemePreference>[] = [
    {value: 'light', label: 'Light'},
    {value: 'dark', label: 'Dark'},
    {value: 'system', label: 'System'},
  ];

  private readonly username = computed(() => this.store.lobby()?.users.find(user => user.self)?.username ?? '');
  protected readonly name = linkedSignal(() => this.username());

  constructor() {
    inject(DestroyRef).onDestroy(() => this.saveName());
  }

  protected saveName(): void {
    const name = this.name().trim() || this.username();
    this.name.set(name);
    if (name !== this.username()) {
      localStorage.setItem('username', name);
      this.store.setUsername(name);
    }
  }
}
