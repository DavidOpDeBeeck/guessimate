import {AnimationCallbackEvent, Component, DestroyRef, effect, ElementRef, inject, signal} from '@angular/core';
import {takeUntilDestroyed} from '@angular/core/rxjs-interop';
import {ActivatedRoute, NavigationStart, Router, RouterOutlet} from '@angular/router';
import {distinctUntilChanged, map} from 'rxjs';
import {leaveSession} from '../../../layout/motion/leave';
import {stopWaiting, waitForSession} from '../../../layout/motion/start';
import {TableComponent} from '../../table/table.component';
import {flyToTable} from '../components/join-flight';
import {JoinComponent} from '../components/join.component';
import {OfflineComponent} from '../components/offline.component';
import {SessionStore} from '../services/session.store';

/** The table is always there. History, settings, preferences and the debug log are child routes that open a screen over it. */
@Component({
  selector: 'app-session-page',
  imports: [RouterOutlet, TableComponent, JoinComponent, OfflineComponent],
  providers: [SessionStore],
  host: {class: '@container relative flex h-dvh flex-col overflow-clip'},
  template: `
    @if (store.lobby()) {
      <app-table [aside]="screenOpen()" [inert]="screenOpen() || !store.joined() || store.disconnected()"/>
      <div class="contents" [inert]="!store.joined() || store.disconnected()">
        <router-outlet (activate)="screenOpen.set(true)" (deactivate)="screenOpen.set(false)"/>
      </div>
    }
    @if (store.ready() && !store.joined()) {
      <app-join (animate.leave)="uncover($event)"/>
    }
    @if (store.disconnected() || store.unreachable()) {
      <app-offline (animate.leave)="uncover($event)"/>
    }
  `
})
export class SessionPageComponent {

  readonly store = inject(SessionStore);
  private readonly route = inject(ActivatedRoute);
  private readonly page = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;

  protected readonly screenOpen = signal(false);

  constructor() {
    this.route.paramMap.pipe(
      map(params => params.get('id')!),
      distinctUntilChanged(),
      takeUntilDestroyed()
    ).subscribe(sessionId => this.store.initialize(sessionId));

    inject(Router).events.pipe(takeUntilDestroyed()).subscribe(event => {
      if (event instanceof NavigationStart && event.url === '/') leaveSession(this.page);
    });
    waitForSession();
    effect(() => {
      if (this.store.unreachable()) stopWaiting();
    });
    inject(DestroyRef).onDestroy(stopWaiting);
  }

  /** What covered the table lets it through again. */
  protected uncover({target, animationComplete}: AnimationCallbackEvent): void {
    const cover = target as HTMLElement;
    cover.inert = true;
    cover.animate({opacity: 0}, {duration: 350, easing: 'ease-in', fill: 'forwards'}).finished.finally(() => animationComplete());

    const card = cover.querySelector<HTMLElement>('[data-card]');
    const role = this.store.lobby()?.users.find(user => user.self)?.role;
    // With a screen open the table is out of sight
    if (card && role && !this.route.snapshot.firstChild) flyToTable(card, this.page, role);
  }
}
