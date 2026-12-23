import {signal} from '@angular/core';

const WAITS = [8, 8, 8, 15, 25];
const SPREAD = 0.4;
const LONGEST_WAIT = Math.ceil(WAITS.at(-1)! * (1 + SPREAD));
const SHOWN = 700;
const JUST_AFTER = 30;

export class Retry {

  readonly left = signal(0);
  readonly trying = signal(false);
  readonly asked = signal(false);

  private timer: number | undefined;
  private startedAt = 0;
  private underway = false;
  private failures = 0;

  constructor(private readonly attempt: () => void) {
  }

  now(asked = false): void {
    clearTimeout(this.timer);
    this.underway = true;
    this.trying.set(true);
    this.asked.set(asked);
    this.startedAt = Date.now();
    this.attempt();
  }

  soon(): void {
    this.failures = 0;
    if (!this.underway) this.now();
  }

  failed(): void {
    clearTimeout(this.timer);
    const wait = WAITS[Math.min(this.failures, WAITS.length - 1)] * (1 + SPREAD * (Math.random() * 2 - 1)) * 1000;
    if (!this.trying()) return this.countDown(Date.now() + wait);
    this.failures++;
    this.underway = false;
    const until = Date.now() + wait;
    const seconds = Math.floor((until - Math.max(Date.now(), this.startedAt + SHOWN)) / 1000);
    this.timer = window.setTimeout(() => this.countDown(until), wait - seconds * 1000 + JUST_AFTER);
  }

  stop(): void {
    clearTimeout(this.timer);
    this.failures = 0;
    this.underway = false;
    this.trying.set(false);
    this.asked.set(false);
  }

  private countDown(until: number): void {
    const left = until - Date.now();
    if (left <= 0) return this.now();
    this.trying.set(false);
    this.asked.set(false);
    this.left.set(Math.min(LONGEST_WAIT, Math.ceil(left / 1000)));
    this.timer = window.setTimeout(() => this.countDown(until), 200);
  }
}
