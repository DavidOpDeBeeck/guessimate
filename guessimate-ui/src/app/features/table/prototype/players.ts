// PROTOTYPE: others at the table, from this same page, over the real server.
import {environment} from '../../../../environments/environment';
import {Trick} from '../../session/models/session.model';

export class PretendPlayer {
  private readonly socket: WebSocket;
  private readonly waiting: object[] = [];

  constructor(sessionId: string, username: string) {
    this.socket = new WebSocket(`${environment.webSocketBaseUrl}/ws/lobby/${encodeURIComponent(sessionId)}?${new URLSearchParams({username})}`);
    this.socket.onopen = () => this.waiting.splice(0).forEach(command => this.send(command));
    this.send({type: 'SetUserRoleCommand', role: 'ESTIMATOR'});
  }

  vote(estimate: string, trick: Trick) {
    this.send({type: 'SetEstimateCommand', estimate, trick});
  }

  leave() {
    this.socket.close();
  }

  private send(command: object) {
    if (this.socket.readyState === WebSocket.OPEN) this.socket.send(JSON.stringify(command));
    else this.waiting.push(command);
  }
}
