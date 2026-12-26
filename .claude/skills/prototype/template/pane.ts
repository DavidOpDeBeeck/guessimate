// One pane: the real app at an invented table. The frame says what it shows and when it starts.
import {Location} from '@angular/common';
import {provideLocationMocks} from '@angular/common/testing';
import {provideHttpClient, withInterceptors} from '@angular/common/http';
import {ApplicationRef, inject, mergeApplicationConfig, provideEnvironmentInitializer} from '@angular/core';
import {bootstrapApplication} from '@angular/platform-browser';
import {App} from '../app/app';
import {appConfig} from '../app/app.config';
import {SessionStore} from '../app/features/session/services/session.store';
import {installClock, nextFrame, pause, setClock} from './clock';
import {prototype} from './options';
import {InventedServer, InventedSocket, invented, loadOffered, setServer} from './server';
import {shown, Shown} from './shown';

export type Pane = { prepare: (to: Shown) => Promise<void>; play: () => void };

export function startPane() {
  installClock();
  window.WebSocket = new Proxy(WebSocket, {
    construct: (real, [url, protocols]) => String(url).includes('/ws/lobby/') ? new InventedSocket(url) : new real(url, protocols)
  });
  const initialize = SessionStore.prototype.initialize;
  SessionStore.prototype.initialize = function (sessionId) {
    initialize.call(this, sessionId);
    if (server?.scene.joined !== false) this.join(server?.scene.you?.name ?? 'Robin', server?.scene.you?.watches ? 'OBSERVER' : 'ESTIMATOR');
  };

  let app: ApplicationRef | undefined;
  let server: InventedServer | undefined;

  const start = async (to: Shown) => {
    await (offered ??= loadOffered());
    server?.stop();
    // The page first: an open screen still needs the app to put things back
    app?.components.slice().forEach(component => component.destroy());
    app?.destroy();
    Object.assign(shown, to);
    setClock(to);
    localStorage.clear();
    localStorage.setItem('theme', to.dark ? 'dark' : 'light');
    localStorage.setItem('username', 'Robin');
    history.replaceState(null, '');
    const scene = prototype.scenes[to.scene]!;
    setServer(server = new InventedServer(scene));
    document.body.replaceChildren(document.createElement('guess-root'));
    app = await bootstrapApplication(App, mergeApplicationConfig(appConfig, {
      providers: [
        provideHttpClient(withInterceptors([invented])),
        // An address of its own, or going back in one pane would go back in the other
        provideLocationMocks(),
        provideEnvironmentInitializer(() => inject(Location).go(scene.path ?? '/table')),
      ]
    }));
    // On the page and still, unless the scene is about waiting
    await Promise.race([app.whenStable(), pause(300)]);
    await nextFrame();
  };
  let offered: Promise<void> | undefined;
  let last: Promise<void> = Promise.resolve();
  let asked = 0;

  const pane: Pane = {
    prepare: to => {
      const turn = ++asked;
      // One at a time, and none that's already out of date
      return last = last.catch(error => console.error(error)).then(() => turn === asked ? start(to) : undefined);
    },
    play: () => void server?.scene.play?.(server)
  };
  Object.assign(window, pane);
}
