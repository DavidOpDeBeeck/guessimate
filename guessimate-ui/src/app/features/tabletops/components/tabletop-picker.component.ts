import {Component, computed, inject, input, output} from '@angular/core';
import {CardBackDirective} from '../../../shared/ui/card-back.directive';
import {ChosenComponent} from '../../../shared/ui/chosen.component';
import {TabletopService} from '../services/tabletop.service';

/** Up this close, the vines take over the picture. */
const WITHOUT_SCENERY = ['oak'];

/** Every table there is, with two cards on it. */
@Component({
  selector: 'app-tabletop-picker',
  imports: [CardBackDirective, ChosenComponent],
  host: {role: 'group', 'aria-label': 'Table', class: 'grid grid-cols-5 gap-x-2.5 gap-y-3 @xl:gap-x-3'},
  template: `
    @for (tabletop of tabletops(); track tabletop.id) {
      @let chosen = tabletop.id === shown();
      @let look = service.lookOf(tabletop);
      <button type="button" (click)="changed.emit(tabletop.id)" [attr.aria-pressed]="chosen"
              class="group relative flex cursor-pointer flex-col items-center gap-2 transition duration-200 active:scale-[.98]">
        @if (chosen) {
          <app-chosen/>
        }
        <span class="relative block aspect-square w-full overflow-hidden rounded-xl shadow-[0_0_0_1px_rgba(120,113,108,.25)] outline-offset-[3px] group-hover:outline-2 group-hover:outline-stone-300 group-aria-pressed:outline-[3px] group-aria-pressed:outline-coral @xl:aspect-8/5 @xl:rounded-2xl dark:group-hover:outline-stone-600 dark:group-aria-pressed:outline-coral">
          <!-- A corner of it, half as large as on the table: the drawing itself fills any size -->
          <svg viewBox="0 0 400 250" preserveAspectRatio="xMinYMid slice" aria-hidden="true" class="absolute inset-0 size-full">
            <image [attr.href]="look.surface" y="-370" width="1000" height="700" preserveAspectRatio="none"/>
            @if (look.overlay && !WITHOUT_SCENERY.includes(tabletop.id)) {
              <image [attr.href]="look.overlay" class="max-[56rem]:hidden" y="-370" width="1000" height="700" preserveAspectRatio="none"/>
            }
          </svg>
          <span appCardBack class="absolute top-1/2 left-1/2 aspect-[1/1.4] w-[17%] -translate-x-[95%] -translate-y-1/2 -rotate-6"></span>
          <span [class]="'absolute top-1/2 left-1/2 aspect-[1/1.4] w-[17%] translate-x-[10%] -translate-y-1/2 rotate-5 rounded-[14%/10%] shadow-[0_3px_8px_-3px_rgba(0,0,0,.45)] ' + (look.dark ? 'bg-paper-dark' : 'bg-white')"></span>
        </span>
        <span class="text-xs font-semibold @xl:text-sm">{{ tabletop.name }}</span>
      </button>
    }
  `
})
export class TabletopPickerComponent {
  /** Null as long as nobody chose one. */
  readonly current = input.required<string | null>();
  readonly changed = output<string>();

  protected readonly WITHOUT_SCENERY = WITHOUT_SCENERY;
  protected readonly service = inject(TabletopService);
  protected readonly tabletops = this.service.tabletops;
  protected readonly shown = computed(() => this.service.find(this.current())?.id);
}
