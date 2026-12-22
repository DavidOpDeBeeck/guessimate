export type WebsocketMessage<T extends string, P> = { type: T } & P;

/** The server sends a KeepAliveEvent every 15 seconds. After this long without anything the connection is probably gone. */
const SILENCE = 37_000;
/** When the server hangs it goes quiet for everyone at once, so every browser gives it a bit more or less time. */
const SPREAD = 8_000;
/** Once in doubt, one missed KeepAliveEvent is enough. */
const SILENCE_IN_DOUBT = 20_000;
/** What was held up while the laptop or the tab slept gets this long to come in. */
const LAST_CHANCE = 3_000;
/** From opening to the first message. */
const OPENING = 10_000;

/** One connection at a time. A new one replaces the old one, which has no say from then on. */
export class WebSocketConnection<Command extends WebsocketMessage<string, unknown>, Event extends WebsocketMessage<string, unknown>> {

  private socket: WebSocket | undefined;
  private watch: number | undefined;
  private heardAt = 0;
  private deadline = 0;
  private inDoubt = false;

  constructor(private readonly on: {
    event: (event: Event) => void;
    /** Called once per connection; not after `close()`. Silent when nothing said so, but it went quiet. */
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
    // An error is always followed by this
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

  /** Whether it went out. */
  send(command: Command): boolean {
    if (this.socket?.readyState !== WebSocket.OPEN) return false;
    this.socket.send(JSON.stringify(command));
    return true;
  }

  /** Something happened that may have cut it without the browser saying so. */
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
