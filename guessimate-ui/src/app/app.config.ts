import {ApplicationConfig, provideBrowserGlobalErrorListeners, provideZonelessChangeDetection} from '@angular/core';
import {REMOVE_STYLES_ON_COMPONENT_DESTROY} from '@angular/platform-browser';
import {provideRouter} from '@angular/router';

import {provideHttpClient, withInterceptorsFromDi} from '@angular/common/http';
import {routes} from './app.routes';

export const appConfig: ApplicationConfig = {
  providers: [
    {provide: REMOVE_STYLES_ON_COMPONENT_DESTROY, useValue: false},
    provideHttpClient(withInterceptorsFromDi()),
    provideBrowserGlobalErrorListeners(),
    provideZonelessChangeDetection(),
    provideRouter(routes)
  ]
};
