import {Component, inject, signal} from '@angular/core';
import {takeUntilDestroyed} from '@angular/core/rxjs-interop';
import {ActivatedRoute, RouterOutlet} from '@angular/router';
import {distinctUntilChanged, map} from 'rxjs';
import {TableComponent} from '../../table/table.component';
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
      <app-table [inert]="screenOpen() || !store.joined() || store.disconnected()"/>
      <div class="contents" [inert]="!store.joined() || store.disconnected()">
        <router-outlet (activate)="screenOpen.set(true)" (deactivate)="screenOpen.set(false)"/>
      </div>
    }
    @if (store.ready() && !store.joined()) {
      <app-join/>
    }
    @if (store.disconnected() || store.unreachable()) {
      <app-offline/>
    }
  `
})
export class SessionPageComponent {

  readonly store = inject(SessionStore);
  private readonly route = inject(ActivatedRoute);

  protected readonly screenOpen = signal(false);

  constructor() {
    this.route.paramMap.pipe(
      map(params => params.get('id')!),
      distinctUntilChanged(),
      takeUntilDestroyed()
    ).subscribe(sessionId => this.store.initialize(sessionId));
  }
}
