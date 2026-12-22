import {afterNextRender, Component, computed, DestroyRef, ElementRef, EnvironmentInjector, inject, signal, viewChild} from '@angular/core';
import {Location} from '@angular/common';
import {ActivatedRoute, Router, RouterOutlet} from '@angular/router';
import {PRIMARY} from '../../shared/ui/looks';

export type ScreenData = {
  title: string;
  /** Only for screen readers. */
  titleHidden?: boolean;
};

/** History, settings, profile and the debug log open on this one screen over the table, with one way back. The round goes on underneath. */
@Component({
  selector: 'app-screen',
  imports: [RouterOutlet],
  host: {
    role: 'dialog',
    'aria-modal': 'true',
    '[attr.aria-label]': 'screen()?.title',
    class: 'absolute inset-0 z-50 flex flex-col bg-table/90 backdrop-blur-md dark:bg-table-dark/90',
    '(document:keydown.escape)': 'escape()',
  },
  styles: [`
    :host { animation: screen .2s ease-out; }
    @keyframes screen { from { opacity: 0; backdrop-filter: blur(0); } }
    @media (prefers-reduced-motion: reduce) { :host { animation: none; } }
  `],
  template: `
    <div class="mx-auto flex min-h-0 w-full max-w-2xl flex-1 flex-col px-5 @xl:px-8 @xl:pt-4">
      <!-- Tracked, so a new title moves in along with its page -->
      @for (screen of titled(); track screen.title) {
        <h2 class="shrink-0 pt-4 font-bricolage text-3xl font-semibold tracking-tight motion-safe:animate-page @xl:pt-2 @xl:text-4xl">{{ screen.title }}</h2>
      }
      <!-- Fading out where it scrolls -->
      <div #page tabindex="-1" class="-mx-5 flex min-h-0 flex-1 flex-col overflow-y-auto px-5 pt-4 pb-5 outline-none [mask-image:linear-gradient(to_bottom,transparent,#000_16px,#000_calc(100%-20px),transparent)] @xl:-mx-8 @xl:px-8">
        <router-outlet #outlet="outlet" (activate)="opened($any(outlet.activatedRouteData))"/>
      </div>

      <div class="shrink-0 pt-2 pb-5 @xl:pb-8">
        <button type="button" (click)="close()" [class]="primary + ' relative h-12 w-full text-base'">
          Back to the table
          <kbd class="absolute right-4 hidden rounded-md bg-white/20 px-1.5 py-0.5 font-sans text-xs font-medium @4xl:block">Esc</kbd>
        </button>
      </div>
    </div>
  `,
})
export class ScreenComponent {

  private readonly router = inject(Router);
  private readonly location = inject(Location);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly injector = inject(EnvironmentInjector);
  private readonly page = viewChild.required<ElementRef<HTMLElement>>('page');
  private readonly table = this.router.createUrlTree(['.'], {relativeTo: inject(ActivatedRoute).parent});

  protected readonly primary = PRIMARY;
  protected readonly screen = signal<ScreenData | null>(null);
  protected readonly titled = computed(() => [this.screen()].filter(screen => screen !== null && !screen.titleHidden) as ScreenData[]);

  /** The browser's previous step is the table, so going back to it doesn't have to add one. */
  private readonly tableIsPreviousStep = this.openedFromTable() || !!history.state?.tableIsPreviousStep;
  private closing = false;

  constructor() {
    this.markStep();
    const opener = document.activeElement as HTMLElement | null;
    // The table is out of reach until this is gone, so focus goes back just after.
    inject(DestroyRef).onDestroy(() =>
      afterNextRender(() => opener?.focus({preventScroll: true}), {injector: this.injector})
    );
  }

  protected opened(screen: ScreenData): void {
    if (this.screen()) {
      // Another page took the step's place
      this.markStep();
    }
    this.screen.set(screen);
    afterNextRender(() => this.page().nativeElement.focus({preventScroll: true}), {injector: this.injector});
  }

  protected escape(): void {
    // Something else covers the table and this screen, such as a lost connection
    if (!this.host.closest('[inert]')) {
      this.close();
    }
  }

  protected close(): void {
    if (this.closing) {
      return;
    }
    this.closing = true;
    if (this.tableIsPreviousStep) {
      this.location.back();
    } else {
      this.router.navigateByUrl(this.table, {replaceUrl: true});
    }
  }

  /** Kept with the browser's step itself, so it's still known after a refresh. */
  private markStep(): void {
    if (this.tableIsPreviousStep) {
      history.replaceState({...history.state, tableIsPreviousStep: true}, '');
    }
  }

  private openedFromTable(): boolean {
    const navigation = this.router.getCurrentNavigation();
    const previousUrl = navigation?.previousNavigation?.finalUrl;
    return navigation?.trigger === 'imperative'
      && !navigation.extras.replaceUrl
      && !!previousUrl
      && this.router.serializeUrl(previousUrl) === this.router.serializeUrl(this.table);
  }
}
