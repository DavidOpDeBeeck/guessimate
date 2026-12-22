import {inject} from '@angular/core';
import {CanActivateFn, createUrlTreeFromSnapshot, Routes} from '@angular/router';
import {HomePageComponent} from './features/home/pages/home-page.component';
import {SwapStartComponent} from './features/table/prototype/swap-start.component';
import {SessionPageComponent} from './features/session/pages/session-page.component';
import {SettingsPageComponent} from './features/settings/pages/settings-page.component';
import {PreferencesPageComponent} from './features/settings/pages/preferences-page.component';
import {HistoryPageComponent} from './features/history/pages/history-page.component';
import {DebugLogPageComponent} from './features/debug/pages/debug-log-page.component';
import {DebugService} from './features/debug/services/debug.service';
import {MetricsPageComponent} from './features/metrics/pages/metrics-page.component';
import {ScreenComponent, ScreenData} from './layout/screen/screen.component';

const screen = (data: ScreenData) => data;

/** Without the switch in Profile there's no debug log, only the table. */
const debugModeOn: CanActivateFn = (route) =>
  inject(DebugService).debugMode() || createUrlTreeFromSnapshot(route.parent!.parent!, ['.']);

export const routes: Routes = [
  {
    path: '',
    component: HomePageComponent
  },
  {
    path: 'metrics',
    component: MetricsPageComponent
  },
  {
    path: 'swap',
    component: SwapStartComponent
  },
  {
    path: ':id',
    component: SessionPageComponent,
    children: [
      {
        path: '',
        component: ScreenComponent,
        // The table's own address has no screen over it
        canMatch: [(_, segments) => segments.length > 0],
        children: [
          {
            path: 'preferences',
            component: PreferencesPageComponent,
            data: screen({title: 'Profile'})
          },
          {
            path: 'settings',
            component: SettingsPageComponent,
            data: screen({title: 'Settings'})
          },
          {
            path: 'history',
            component: HistoryPageComponent,
            data: screen({title: 'History', titleHidden: true})
          },
          {
            path: 'debug',
            component: DebugLogPageComponent,
            data: screen({title: 'Debug log'}),
            canActivate: [debugModeOn]
          }
        ]
      }
    ]
  },
  {
    path: '**',
    redirectTo: ''
  }
];
