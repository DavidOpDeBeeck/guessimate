import {Component, computed, DestroyRef, inject, linkedSignal} from '@angular/core';
import {RouterLink} from '@angular/router';
import {ThemePreference, ThemeService} from '../../../core/services/theme.service';
import {CardBackPickerComponent} from '../../card-backs/components/card-back-picker.component';
import {DebugService} from '../../debug/services/debug.service';
import {SessionStore} from '../../session/services/session.store';
import {ChoiceComponent, Option} from '../components/choice.component';
import {ROW, ROW_NAME} from '../components/looks';
import {SwitchComponent} from '../components/switch.component';

/** Profile: what's only yours. */
@Component({
  selector: 'app-preferences-page',
  imports: [CardBackPickerComponent, ChoiceComponent, RouterLink, SwitchComponent],
  host: {class: 'flex flex-col gap-2 motion-safe:animate-page @xl:gap-2.5'},
  template: `
    <label [class]="row + ' flex-nowrap'">
      <span [class]="rowName">Name</span>
      <input #field type="text" maxlength="16" autocomplete="off" data-lpignore="true" data-1p-ignore
             [value]="name()" (input)="name.set(field.value)" (blur)="saveName(); field.value = name()" (keydown.enter)="field.blur()"
             class="h-10 w-48 min-w-0 rounded-xl bg-stone-100 px-3 font-semibold outline-none focus:ring-2 focus:ring-coral @xl:w-64 dark:bg-stone-800"/>
    </label>
    <app-card-back-picker class="my-3" [current]="store.cardBack()" (changed)="store.setCardBack($event)"/>
    <app-choice label="Look" [options]="looks" [value]="themeService.theme()" (changed)="themeService.setTheme($event)"/>
    <div>
      <app-switch label="Debug log" [on]="debugService.debugMode()" (changed)="debugService.setDebugMode($event)"/>
      <!-- Slides out from under its switch -->
      <div class="grid transition-[grid-template-rows,opacity] duration-300 ease-out motion-reduce:transition-none"
           [class]="debugService.debugMode() ? 'grid-rows-[1fr]' : 'grid-rows-[0fr] opacity-0'" [inert]="!debugService.debugMode()">
        <div class="min-h-0 overflow-hidden">
          <!-- In this screen's place, so there's one step back to the table -->
          <a routerLink="../debug" replaceUrl class="group mt-1 flex h-11 w-fit items-center gap-2 rounded-xl px-4 font-bricolage font-semibold text-coral-text dark:text-coral-text-dark">
            Open the debug log
            <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true" class="size-4 transition group-hover:translate-x-0.5"><path d="M4 10h12m-5-5 5 5-5 5" stroke-linecap="round" stroke-linejoin="round"/></svg>
          </a>
        </div>
      </div>
    </div>
  `
})
export class PreferencesPageComponent {

  protected readonly store = inject(SessionStore);
  protected readonly themeService = inject(ThemeService);
  protected readonly debugService = inject(DebugService);

  protected readonly row = ROW;
  protected readonly rowName = ROW_NAME;
  protected readonly looks: Option<ThemePreference>[] = [
    {value: 'light', label: 'Light'},
    {value: 'dark', label: 'Dark'},
    {value: 'system', label: 'System'},
  ];

  private readonly username = computed(() => this.store.lobby()?.users.find(user => user.self)?.username ?? '');
  /** What's in the field, until the server has it. */
  protected readonly name = linkedSignal(() => this.username());

  constructor() {
    // Escape and the browser's Back leave the field too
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
