import {Component, computed, inject, input, output} from '@angular/core';
import {ChosenComponent} from '../../../shared/ui/chosen.component';
import {TILE, TILE_CORNER, TILE_INSIDE} from '../../../shared/ui/looks';
import {TabletopService} from '../services/tabletop.service';

@Component({
  selector: 'app-tabletop-picker',
  imports: [ChosenComponent],
  host: {role: 'group', 'aria-label': 'Table', class: 'grid grid-cols-3 gap-x-2.5 gap-y-3 @xl:gap-x-3'},
  template: `
    @for (tabletop of tabletops(); track tabletop.id) {
      @let chosen = tabletop.id === shown();
      @let look = service.lookOf(tabletop);
      <button type="button" (click)="changed.emit(tabletop.id)" [attr.aria-pressed]="chosen"
              [class]="tile + ' h-16 border-stone-900/12 @xl:h-18 dark:border-white/12 dark:hover:border-stone-500'">
        @if (chosen) {
          <app-chosen [class]="corner"/>
        }
        <span [class]="inside">
          <svg viewBox="0 0 400 250" preserveAspectRatio="xMidYMid slice" aria-hidden="true" class="absolute inset-0 size-full">
            <image [attr.href]="look.surface" y="-370" width="1000" height="700" preserveAspectRatio="none"/>
          </svg>
          <span [class]="'absolute bottom-1.5 left-2.5 font-bricolage text-sm leading-5 font-semibold @xl:bottom-2 @xl:left-3.5 @xl:text-base ' + (look.dark ? 'text-white' : 'text-stone-900')">{{ tabletop.name }}</span>
        </span>
      </button>
    }
  `
})
export class TabletopPickerComponent {
  readonly current = input.required<string>();
  readonly changed = output<string>();

  protected readonly service = inject(TabletopService);
  protected readonly tabletops = this.service.tabletops;
  protected readonly shown = computed(() => this.service.find(this.current())?.id);

  protected readonly tile = TILE;
  protected readonly corner = TILE_CORNER;
  protected readonly inside = TILE_INSIDE;
}
