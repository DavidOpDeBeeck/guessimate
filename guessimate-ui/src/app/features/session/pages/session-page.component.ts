import {Component, inject, OnDestroy, OnInit, signal} from '@angular/core';
import {ActivatedRoute, Router, RouterOutlet} from '@angular/router';
import {filter, map} from 'rxjs';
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
    @if (store.ready()) {
      @if (!store.joined()) {
        <app-join/>
      } @else if (store.disconnected()) {
        <app-offline/>
      }
    }
  `
})
export class SessionPageComponent implements OnInit, OnDestroy {

  readonly store = inject(SessionStore);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);

  protected readonly screenOpen = signal(false);

  ngOnInit(): void {
    this.route.paramMap.pipe(
      map(params => params.get('id')),
      filter(sessionId => sessionId !== null)
    ).subscribe({
      next: (sessionId) => {
        this.store.initialize(sessionId);
      },
      error: () => this.router.navigate(["/"])
    });
  }

  ngOnDestroy(): void {
    this.store.destroy();
  }
}
