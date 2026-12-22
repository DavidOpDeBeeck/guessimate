import {Component, inject} from '@angular/core';
import {HttpClient} from '@angular/common/http';
import {Router} from '@angular/router';
import {Session} from '../../session/models/session.model';
import {startTryOut} from './swap';

/** PROTOTYPE: `/swap` makes a table of your own to try it at. */
@Component({selector: 'app-swap-start', template: ''})
export class SwapStartComponent {
  constructor() {
    const router = inject(Router);
    inject(HttpClient).post<Session>('/api/sessions', {}).subscribe(({sessionId}) => {
      startTryOut(sessionId);
      router.navigate(['/', sessionId], {replaceUrl: true});
    });
  }
}
