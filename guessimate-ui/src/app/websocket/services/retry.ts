import {signal} from '@angular/core';

/** Seconds between two tries: longer after a few that failed. */
const WAITS = [8, 8, 8, 15, 25];
/** After a restart of the server everyone drops at once, so every browser waits a bit shorter or longer. */
const SPREAD = 0.4;
/** The most seconds there can be left. */
export const LONGEST_WAIT = Math.ceil(WAITS.at(-1)! * (1 + SPREAD));
/** A try that fails right away still shows for this many milliseconds. */
const SHOWN = 700;

/** Counts down to the next try, and again when that fails, until it's stopped. */
export class Retry {

  /** Seconds until the next try. */
  readonly left = signal(0);
  readonly trying = signal(false);
  /** This try was asked for, and didn't come by itself. */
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

  /** Things have changed, so it may work now. Skips the countdown, but leaves a try that's underway alone. */
  soon(): void {
    this.failures = 0;
    if (!this.underway) this.now();
  }

  /** The connection dropped, or the try didn't work. */
  failed(): void {
    clearTimeout(this.timer);
    const wait = WAITS[Math.min(this.failures, WAITS.length - 1)] * (1 + SPREAD * (Math.random() * 2 - 1)) * 1000;
    if (!this.trying()) return this.countDown(Date.now() + wait);
    this.failures++;
    this.underway = false;
    this.timer = window.setTimeout(() => this.countDown(Date.now() + wait), SHOWN - (Date.now() - this.startedAt));
  }

  /** It worked, or it's no longer needed. */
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
