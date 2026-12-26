import {ApplicationRef, Component, inject} from '@angular/core';
import {takeUntilDestroyed} from '@angular/core/rxjs-interop';
import {NavigationEnd, Router, RouterOutlet} from '@angular/router';
import {ThemeService} from './core/services/theme.service';
import {SoundsService} from './features/sounds/services/sounds.service';

@Component({
  selector: 'guess-root',
  imports: [
    RouterOutlet
  ],
  template: `
    <router-outlet></router-outlet>
  `
})
export class App {
  private readonly themeService = inject(ThemeService);
  private readonly soundsService = inject(SoundsService);

  constructor() {
    const app = inject(ApplicationRef);
    inject(Router).events.pipe(takeUntilDestroyed()).subscribe(event => {
      if (event instanceof NavigationEnd) app.tick();
    });
  }
}

