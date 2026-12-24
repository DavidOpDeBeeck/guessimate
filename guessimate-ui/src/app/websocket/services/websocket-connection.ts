export type WebsocketMessage<T extends string, P> = { type: T } & P;

const SILENCE = 37_000;
const SPREAD = 8_000;
const SILENCE_IN_DOUBT = 20_000;
const LAST_CHANCE = 3_000;
const OPENING = 10_000;

export class WebSocketConnection<Command extends WebsocketMessage<string, unknown>, Event extends WebsocketMessage<string, unknown>> {

  private socket: WebSocket | undefined;
  private watch: number | undefined;
  private heardAt = 0;
  private deadline = 0;
  private inDoubt = false;

  constructor(private readonly on: {
    event: (event: Event) => void;
    lost: (silent: boolean) => void;
  }) {
  }

  open(url: string): void {
    this.close();
    const socket = new WebSocket(url);
    this.socket = socket;
    const silence = SILENCE + Math.random() * SPREAD;
    this.inDoubt = true;
    this.deadline = Date.now() + OPENING;
    this.watch = window.setInterval(() => this.check(), 1000);
    socket.onmessage = ({data}) => {
      this.heardAt = Date.now();
      this.deadline = this.heardAt + silence;
      this.inDoubt = false;
      this.on.event(JSON.parse(data));
    };
    socket.onclose = () => this.lose(false);
  }

  close(): void {
    clearInterval(this.watch);
    if (!this.socket) return;
    this.socket.onmessage = null;
    this.socket.onclose = null;
    this.socket.close();
    this.socket = undefined;
  }

  send(command: Command): boolean {
    if (this.socket?.readyState !== WebSocket.OPEN) return false;
    this.socket.send(JSON.stringify(command));
    return true;
  }

  doubt(): void {
    if (this.inDoubt) return;
    this.inDoubt = true;
    this.deadline = Math.max(Date.now() + LAST_CHANCE, this.heardAt + SILENCE_IN_DOUBT);
  }

  private check(): void {
    if (Date.now() < this.deadline) return;
    if (this.inDoubt) {
      this.lose(true);
    } else {
      this.doubt();
    }
  }

  private lose(silent: boolean): void {
    this.close();
    this.on.lost(silent);
  }
}
