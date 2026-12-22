import {ApplicationRef, Component, inject} from '@angular/core';
import {takeUntilDestroyed} from '@angular/core/rxjs-interop';
import {NavigationEnd, Router, RouterOutlet} from '@angular/router';
import {ThemeService} from './core/services/theme.service';

@Component({
  selector: 'app-root',
  imports: [
    RouterOutlet
  ],
  template: `
    <router-outlet></router-outlet>
  `
})
export class App {
  private readonly themeService = inject(ThemeService);

  constructor() {
    const app = inject(ApplicationRef);
    // A new page is there before it's filled in. Without this that's what you see first, and its buttons then turn into what they are.
    inject(Router).events.pipe(takeUntilDestroyed()).subscribe(event => {
      if (event instanceof NavigationEnd) app.tick();
    });
  }
}

