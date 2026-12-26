import {NgTemplateOutlet} from '@angular/common';
import {Component, computed, inject, input, output} from '@angular/core';
import {ChosenComponent} from '../../../shared/ui/chosen.component';
import {TILE, TILE_CORNER, TILE_INSIDE} from '../../../shared/ui/looks';
import {TabletopChoice} from '../../session/models/session.model';
import {TabletopLook, TabletopService} from '../services/tabletop.service';

const LEAN = 9;
const OVERLAP = .4;

@Component({
  selector: 'app-tabletop-picker',
  imports: [ChosenComponent, NgTemplateOutlet],
  host: {role: 'group', 'aria-label': 'Table', class: 'grid grid-cols-3 gap-x-2.5 gap-y-3 @xl:gap-x-3'},
  template: `
    <ng-template #surface let-drawing let-strip="strip">
      <svg viewBox="0 0 400 250" preserveAspectRatio="xMidYMid slice" aria-hidden="true" class="absolute inset-0 size-full" [style.clip-path]="strip">
        <image [attr.href]="drawing" y="-370" width="1000" height="700" preserveAspectRatio="none"/>
      </svg>
    </ng-template>
    @for (tabletop of tabletops(); track tabletop.id) {
      @let chosen = current().type === 'ONE' && tabletop.id === laid();
      @let look = service.lookOf(tabletop);
      <button type="button" (click)="changed.emit(tabletop.id)" [attr.aria-pressed]="chosen"
              [class]="tile">
        @if (chosen) {
          <app-chosen [class]="corner"/>
        }
        <span [class]="inside">
          <ng-container [ngTemplateOutlet]="surface" [ngTemplateOutletContext]="{$implicit: look.surface}"/>
          <span [class]="nameOn(look)">{{ tabletop.name }}</span>
        </span>
      </button>
    }
    @if (tabletops()[0]; as first) {
      @let chosen = current().type === 'RANDOM';
      <button type="button" (click)="random.emit()" [attr.aria-pressed]="chosen" aria-label="Random: another table every round" title="Another table every round" [class]="tile">
        @if (chosen) {
          <app-chosen [class]="corner"/>
        }
        <span [class]="inside">
          @for (tabletop of tabletops(); track tabletop.id) {
            <ng-container [ngTemplateOutlet]="surface" [ngTemplateOutletContext]="{$implicit: service.lookOf(tabletop).surface, strip: strip($index)}"/>
          }
          <span [class]="nameOn(service.lookOf(first))">Random</span>
        </span>
      </button>
    }
  `
})
export class TabletopPickerComponent {
  readonly current = input.required<TabletopChoice>();
  readonly changed = output<string>();
  readonly random = output();

  protected readonly service = inject(TabletopService);
  protected readonly tabletops = this.service.tabletops;
  protected readonly laid = computed(() => this.service.find(this.current().id)?.id);

  protected readonly tile = TILE + ' h-16 border-stone-900/12 @xl:h-18 dark:border-white/12 dark:hover:border-stone-500';
  protected readonly corner = TILE_CORNER;
  protected readonly inside = TILE_INSIDE;

  protected nameOn({dark}: TabletopLook) {
    return 'absolute bottom-1.5 left-2.5 font-bricolage text-sm leading-5 font-semibold @xl:bottom-2 @xl:left-3.5 @xl:text-base ' + (dark ? 'text-white' : 'text-stone-900');
  }

  protected strip(i: number) {
    const count = this.tabletops().length;
    const at = (edge: number, lean: number) => edge * 100 / count + (edge % count && lean);
    return `polygon(${at(i, -LEAN)}% 0, ${at(i + 1, -LEAN) + OVERLAP}% 0, ${at(i + 1, LEAN) + OVERLAP}% 100%, ${at(i, LEAN)}% 100%)`;
  }
}
