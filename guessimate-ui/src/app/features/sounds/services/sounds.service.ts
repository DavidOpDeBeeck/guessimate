import {Injectable, signal} from '@angular/core';
import type {Voices} from '../audio/voices';

type Speaker =
  | { type: 'NONE' }
  | { type: 'LOADING'; context: AudioContext; loaded: Promise<void> }
  | { type: 'READY'; context: AudioContext; voices: Voices }
  | { type: 'FAILED'; again: number };

const NONE: Speaker = {type: 'NONE'};
const TAPS = ['pointerdown', 'pointerup', 'click', 'keydown'];
const FADED = 100;
const SETTLED = 150;
const PATIENCE = 10_000;

@Injectable({
  providedIn: 'root'
})
export class SoundsService {

  private readonly STORAGE_KEY = 'sounds';
  private readonly chosen = signal(localStorage.getItem(this.STORAGE_KEY) === 'true');
  readonly on = this.chosen.asReadonly();

  private speaker: Speaker = NONE;
  private example = 0;
  private turns = 0;

  constructor() {
    TAPS.forEach(tap => window.addEventListener(tap, () => void this.wake(), true));
    document.addEventListener('visibilitychange', () => document.hidden ? this.rest() : this.resume());
  }

  async turn(on: boolean) {
    this.chosen.set(on);
    localStorage.setItem(this.STORAGE_KEY, String(on));
    if (!on) return this.rest();
    const turn = ++this.turns;
    await this.wake();
    if (turn !== this.turns) return;
    clearTimeout(this.example);
    this.example = window.setTimeout(() => this.play(voices => voices.land({mine: true, pan: 0, trick: 'GLIDE', last: false})), SETTLED);
  }

  play<T>(sound: (voices: Voices) => T): T | undefined {
    if (!this.on() || document.hidden || this.speaker.type !== 'READY' || this.speaker.context.state !== 'running') return undefined;
    return sound(this.speaker.voices);
  }

  silence() {
    this.turns++;
    clearTimeout(this.example);
    if (this.speaker.type === 'READY') this.speaker.voices.silence();
  }

  private async wake() {
    if (!this.on() || document.hidden || !hasJustTapped()) return;
    if (this.speaker.type === 'NONE' || (this.speaker.type === 'FAILED' && performance.now() > this.speaker.again)) this.load(new AudioContext());
    const resumed = this.resume();
    if (this.speaker.type === 'LOADING') await this.speaker.loaded;
    await resumed;
  }

  private load(context: AudioContext) {
    const loaded = Promise.all([import('../audio/voices'), import('../audio/recordings').then(({loadRecordings}) => loadRecordings(context))]).then(
      ([{Voices}, recordings]) => {
        this.speaker = {type: 'READY', context, voices: new Voices(context, recordings)};
      },
      () => {
        this.speaker = {type: 'FAILED', again: performance.now() + PATIENCE};
        void context.close();
      }
    );
    this.speaker = {type: 'LOADING', context, loaded};
  }

  private async resume() {
    if (!this.on() || !('context' in this.speaker) || this.speaker.context.state === 'running') return;
    await this.speaker.context.resume().catch(() => {
    });
  }

  private rest() {
    this.silence();
    window.setTimeout(() => {
      if ('context' in this.speaker && (!this.on() || document.hidden)) void this.speaker.context.suspend();
    }, FADED);
  }
}

const hasJustTapped = () => navigator.userActivation?.isActive ?? true;
