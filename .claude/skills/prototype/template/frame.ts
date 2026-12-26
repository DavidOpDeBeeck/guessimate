// The frame around the panes: which option, which scene, how fast and how big. Everything it shows is in the address.
import {NgTemplateOutlet} from '@angular/common';
import {afterNextRender, Component, computed, effect, ElementRef, inject, Injector, provideZonelessChangeDetection, signal, untracked, viewChild, viewChildren} from '@angular/core';
import {bootstrapApplication} from '@angular/platform-browser';
import {prototype} from './options';
import type {Pane} from './pane';
import {Shown} from './shown';

const {rounds, scenes} = prototype;
const SPEEDS = {'': 1, half: 1 / 2, quarter: 1 / 4, tenth: 1 / 10, still: 1};
const SIZES = {'': null, phone: {width: 390, height: 780}, desktop: {width: 1280, height: 800}};
const SPEED_NAMES = {'': '1×', half: '½×', quarter: '¼×', tenth: '⅒×', still: 'Reduced'};
const SIZE_NAMES = {'': 'Fill', phone: 'Phone', desktop: 'Desktop'};
type Speed = keyof typeof SPEEDS;
type Size = keyof typeof SIZES;
type Shows = { round: number; ids: string[]; scene: string; speed: Speed; size: Size; dark: boolean };

const media = (query: string) => {
  const list = matchMedia(query);
  const matches = signal(list.matches);
  list.addEventListener('change', () => matches.set(list.matches));
  return matches.asReadonly();
};
const nightHere = matchMedia('(prefers-color-scheme: dark)').matches;
const stillHere = matchMedia('(prefers-reduced-motion: reduce)').matches;

const optionsOf = (round: number) => rounds[round]!.options;
const scenesOf = (round: number) => rounds[round]!.scenes ?? Object.keys(scenes);
const firstOf = (round: number, count: number) => optionsOf(round).slice(0, count).map(option => option.id);

/** `#r2/A2+A1/Many people/quarter/phone/dark`: only the round and the options have to be there. An empty pane is `-`. */
const read = (): Shows => {
  const [first = '', ids = '', ...rest] = decodeURIComponent(location.hash.slice(1)).split('/');
  const round = Math.min(Math.max(1, Number(first.slice(1)) || rounds.length), rounds.length) - 1;
  const asked = ids.split('+').slice(0, 2).map(id => optionsOf(round).some(option => option.id === id) ? id : '');
  const among = <T extends string>(words: T[], otherwise: T) => words.find(word => word && rest.includes(word)) ?? otherwise;
  return {
    round,
    ids: asked.some(Boolean) ? asked : firstOf(round, 2),
    scene: among(scenesOf(round), scenesOf(round)[0]!),
    speed: among(Object.keys(SPEEDS) as Speed[], stillHere && !rest.includes('moving') ? 'still' : ''),
    size: among(Object.keys(SIZES) as Size[], ''),
    dark: among(['light', 'dark'], nightHere ? 'dark' : 'light') === 'dark',
  };
};
const write = ({round, ids, scene, speed, size, dark}: Shows) =>
  '#' + [`r${round + 1}`, ids.map(id => id || '-').join('+'), encodeURIComponent(scene), speed || (stillHere ? 'moving' : ''), size, dark ? 'dark' : 'light'].filter(Boolean).join('/');

@Component({
  selector: 'guess-root',
  imports: [NgTemplateOutlet],
  host: {
    class: 'flex h-dvh flex-col overflow-hidden bg-(--subtle) text-[14px] leading-normal text-(--ink) sm:flex-row',
    '(document:keydown.escape)': 'escape($event)',
  },
  styles: `
    :host { --left: #2f5be0; --right: #b45a09; --on-side: #fff; --scheme: light; --bg: #fff; --subtle: #f7f7f8; --raised: #fff; --ink: #1b1b1f; --muted: #5f5f66; --line: #e6e6ea; --on-ink: #fff; --soft: rgb(27 27 31 / .09); --strong: rgb(27 27 31 / .13); --ready: #1c7b51; --ready-bg: #e8f6ee; }
    :host-context(.dark) { --left: #8aa8ff; --right: #f2b04c; --on-side: #111114; --scheme: dark; --bg: #111114; --subtle: #18181c; --raised: #1c1c21; --ink: #ececf1; --muted: #9c9ca6; --line: #2a2a31; --on-ink: #111114; --soft: rgb(236 236 241 / .1); --strong: rgb(236 236 241 / .15); --ready: #4cc38a; --ready-bg: #13281e; }
    /* What's on the left is blue and what's on the right amber, in the sidebar and above the pane */
    .on-left { --side: var(--left); }
    .on-right { --side: var(--right); }
    .tinted:is(.on-left, .on-right), :is(.on-left, .on-right) > .tinted { background: color-mix(in srgb, var(--side) 16%, transparent); }
    button.tinted:is(.on-left, .on-right):hover { background: color-mix(in srgb, var(--side) 24%, transparent); }
    button { cursor: pointer; border-radius: .5rem; }
    .icon { display: grid; place-items: center; flex-shrink: 0; width: 28px; height: 28px; color: var(--muted); }
    .icon:hover { background: var(--soft); color: var(--ink); }
    @media (pointer: coarse) { .icon { width: 36px; height: 36px; } }
    .icon svg { width: 16px; height: 16px; fill: none; stroke: currentColor; stroke-width: 1.5; stroke-linecap: round; }
    select { color-scheme: var(--scheme); }
    option { background: var(--raised); color: var(--ink); }
    /* The browser's own list, drawn like the rest of the sidebar where the browser lets us */
    @supports (appearance: base-select) {
      select, select::picker(select) { appearance: base-select; }
      select::picker(select) { position-try-order: most-height; margin-block: 4px; min-width: anchor-size(width); max-width: min(400px, 100vw - 24px); max-height: min(380px, 100% - 8px); border: 1px solid var(--line); border-radius: 10px; background: var(--raised); padding: 5px; color: var(--ink); font-size: 13px; font-weight: 400; box-shadow: 0 10px 30px rgb(0 0 0 / .18); }
      option { min-height: 32px; gap: 8px; border-radius: 6px; background: none; padding: 5px 8px; line-height: 20px; white-space: normal; }
      option:is(:hover, :focus) { outline: 0; background: var(--soft); }
      option::checkmark { content: ''; width: 14px; height: 14px; background: currentColor; mask: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 16 16' fill='none' stroke='%23000' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M3 8.5l3.3 3.3L13 4.7'/%3E%3C/svg%3E") center / contain; }
      @media (pointer: coarse) { option { min-height: 42px; font-size: 15px; } }
    }
    .switch { display: flex; flex-shrink: 0; gap: 3px; border-radius: .5rem; background: var(--soft); padding: 3px; }
    .switch button { display: grid; place-items: center; min-width: 28px; height: 28px; border-radius: 6px; padding: 0 5px; font-size: 13px; font-weight: 500; color: var(--muted); }
    .switch button[aria-pressed=true] { background: var(--raised); color: var(--ink); box-shadow: 0 1px 2px rgba(0,0,0,.08), 0 0 0 1px var(--line); }
    .switch button:is(.on-left, .on-right)[aria-pressed=true] { background: var(--side); color: var(--on-side); }
  `,
  template: `
    <ng-template #bars><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M2.5 4.5h11M2.5 8h11M2.5 11.5h11"/></svg></ng-template>
    <ng-template #again><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M13 8a5 5 0 1 1-1.6-3.7M13 2.3V5h-2.7"/></svg></ng-template>
    <ng-template #sun><svg viewBox="0 0 16 16" aria-hidden="true" class="size-4" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"><circle cx="8" cy="8" r="2.6" fill="currentColor" stroke="none"/><path d="M8 1.8v1.6M8 12.6v1.6M1.8 8h1.6M12.6 8h1.6M3.6 3.6l1.1 1.1M11.3 11.3l1.1 1.1M3.6 12.4l1.1-1.1M11.3 4.7l1.1-1.1"/></svg></ng-template>
    <ng-template #moon><svg viewBox="0 0 16 16" aria-hidden="true" class="size-4"><path fill="currentColor" d="M12.8 9.6A5 5 0 0 1 6.4 3.2a5 5 0 1 0 6.4 6.4z"/></svg></ng-template>
    <ng-template #side let-side>
      <span class="grid size-[18px] shrink-0 place-items-center rounded-full bg-(--side) text-[10px] font-bold text-(--on-side)">{{ side ? 'R' : 'L' }}</span>
    </ng-template>
    <ng-template #recommended>
      <span class="flex shrink-0 items-center gap-1.5 rounded-full bg-(--ready-bg) px-2 text-[12.5px] font-medium text-(--ready)"><span class="size-1.5 rounded-full bg-current"></span>recommended</span>
    </ng-template>
    <ng-template #pick let-label="label" let-chosen="chosen" let-choices="choices" let-choose="choose">
      <!-- The browser's list, under a button that says what it picks -->
      <span class="relative flex h-[34px] min-w-0 flex-1 items-center gap-2 rounded-lg bg-(--soft) pr-7 pl-3 text-[13.5px] font-medium hover:bg-(--strong) has-focus-visible:outline-2">
        @if (label !== 'Round') { <span class="font-normal text-(--muted)">{{ label }}</span> }
        <span class="truncate">{{ nameOf(choices, chosen) }}</span>
        <svg viewBox="0 0 16 16" class="absolute right-2 size-4 text-(--muted)" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M4 6l4 4 4-4"/></svg>
        <select #list [attr.aria-label]="label" class="absolute inset-0 w-full cursor-pointer text-base opacity-0" (change)="choose(list.value)">
          @for (choice of choices; track choice.value) {
            <option [value]="choice.value" [selected]="choice.value === chosen">{{ choice.name }}</option>
          }
        </select>
      </span>
    </ng-template>

    <div class="flex h-11 shrink-0 items-center gap-2 border-b border-(--line) px-2 sm:hidden">
      <button type="button" class="icon" aria-label="Options" (click)="showPanel()"><ng-container [ngTemplateOutlet]="bars"/></button>
      <span class="min-w-0 flex-1 truncate font-semibold">{{ prototype.title }}</span>
      @if (two()) {
        <span class="switch" role="group" aria-label="Shown">
          @for (id of shows().ids; track $index; let side = $index) {
            <button type="button" [class]="colourOf(side)" [attr.aria-pressed]="side === seen()" (click)="look(side)">{{ id || '–' }}</button>
          }
        </span>
      } @else {
        <span class="text-[13px] text-(--muted)">{{ shows().ids[0] }}</span>
      }
      <button type="button" class="icon" aria-label="Replay" (click)="replay()"><ng-container [ngTemplateOutlet]="again"/></button>
    </div>

    <nav #rail aria-label="Options" [class]="'hidden w-14 shrink-0 flex-col items-center gap-1 overflow-auto border-r border-(--line) py-2 sm:flex ' + (panel() === 'folded' ? '' : 'lg:hidden')">
      <button type="button" class="icon" aria-label="Show the panel" title="Show the panel" (click)="showPanel()"><ng-container [ngTemplateOutlet]="bars"/></button>
      <span class="py-1 text-[11px] text-(--muted) tabular-nums">R{{ shows().round + 1 }}</span>
      @for (option of round().options; track option.id) {
        <button type="button" [title]="option.note" [attr.aria-pressed]="sideOf(option.id) >= 0" (click)="tap(option.id)"
                [class]="colourOf(sideOf(option.id))"
                class="tinted relative h-8 w-11 shrink-0 text-[12px] font-semibold text-(--muted) hover:bg-(--soft) aria-pressed:bg-(--strong) aria-pressed:text-(--ink)">
          {{ option.id }}
          @if (two() && sideOf(option.id) >= 0) {
            <span class="absolute -top-1 -right-1"><ng-container [ngTemplateOutlet]="side" [ngTemplateOutletContext]="{$implicit: sideOf(option.id)}"/></span>
          }
        </button>
      }
      <button type="button" class="icon mt-auto" aria-label="Replay" title="Replay" (click)="replay()"><ng-container [ngTemplateOutlet]="again"/></button>
      <button type="button" class="icon" [attr.aria-label]="shows().dark ? 'Light' : 'Dark'" (click)="change({dark: !shows().dark})"><ng-container [ngTemplateOutlet]="shows().dark ? sun : moon"/></button>
    </nav>

    @if (panel() === 'over') {
      <div class="fixed inset-0 z-10 bg-black/35 lg:hidden" (click)="hidePanel()"></div>
    }
    <aside #aside aria-label="Prototype"
           [class]="'z-20 flex-col gap-3 border-r border-(--line) bg-(--subtle) pt-3 ' + (panel() === 'over' ? 'fixed inset-y-0 left-0 flex w-full shadow-2xl sm:w-[300px] ' : 'hidden ') + (panel() === 'folded' ? '' : 'lg:static lg:flex lg:w-[296px] lg:shrink-0 lg:shadow-none')">
      <div class="flex items-center gap-2 pr-3 pl-4">
        <span class="min-w-0 flex-1 truncate text-[12.5px] text-(--muted)" [title]="prototype.title">{{ prototype.title }}</span>
        <button type="button" class="icon" aria-label="Hide the panel" (click)="hidePanel()"><ng-container [ngTemplateOutlet]="bars"/></button>
      </div>
      <div class="flex flex-col gap-1.5 px-3">
        @if (rounds.length > 1) {
          <span class="flex"><ng-container [ngTemplateOutlet]="pick" [ngTemplateOutletContext]="{label: 'Round', chosen: '' + shows().round, choices: roundChoices, choose: toRound}"/></span>
        }
        @if (!onlyOne()) {
          <span class="flex"><ng-container [ngTemplateOutlet]="pick" [ngTemplateOutletContext]="{label: 'Scene', chosen: shows().scene, choices: sceneChoices(), choose: toScene}"/></span>
        }
        <span class="hidden sm:flex"><ng-container [ngTemplateOutlet]="pick" [ngTemplateOutletContext]="{label: 'Size', chosen: shows().size, choices: sizeChoices, choose: toSize}"/></span>
        <span class="flex gap-1.5">
          <ng-container [ngTemplateOutlet]="pick" [ngTemplateOutletContext]="{label: 'Speed', chosen: shows().speed, choices: speedChoices, choose: toSpeed}"/>
          <button type="button" class="flex h-[34px] shrink-0 items-center gap-1.5 bg-(--ink) pr-3 pl-2.5 text-[13.5px] font-medium text-(--on-ink) [&_svg]:size-4 [&_svg]:fill-none [&_svg]:stroke-current [&_svg]:stroke-[1.6]" (click)="replay(); closeOver()">
            <ng-container [ngTemplateOutlet]="again"/>Replay
          </button>
        </span>
      </div>
      <!-- With nothing to choose from, the scenes are the steps of a flow -->
      <nav class="flex min-h-0 flex-1 flex-col gap-1 overflow-auto border-t border-(--line) p-3" [attr.aria-label]="onlyOne() ? 'Steps' : 'Options'">
        @if (onlyOne()) {
          @for (scene of sceneChoices(); track scene.value; let at = $index) {
            <button type="button" [attr.aria-pressed]="scene.value === shows().scene" (click)="toScene(scene.value); closeOver()"
                    class="flex w-full gap-2 px-3 py-2 text-left text-[13px] leading-5 hover:bg-(--soft) aria-pressed:bg-(--strong)">
              <span class="text-(--muted) tabular-nums">{{ at + 1 }}.</span>
              <span class="min-w-0 flex-1"><span class="block font-semibold">{{ scene.name }}</span><span class="block text-(--muted)">{{ prototype.scenes[scene.value]?.note }}</span></span>
            </button>
          }
        } @else {
          @for (option of round().options; track option.id) {
            <button type="button" [attr.aria-pressed]="sideOf(option.id) >= 0" (click)="tap(option.id); closeOver()"
                    [class]="colourOf(sideOf(option.id))"
                    class="tinted group w-full px-3 py-2 text-left text-[13px] leading-5 hover:bg-(--soft) aria-pressed:bg-(--strong)">
              <span class="flex items-center gap-2">
                <span class="font-semibold">{{ option.id }}</span>
                @if (option.id === round().recommended) {
                  <ng-container [ngTemplateOutlet]="recommended"/>
                }
                @if (two() && sideOf(option.id) >= 0) {
                  <span class="ml-auto"><ng-container [ngTemplateOutlet]="side" [ngTemplateOutletContext]="{$implicit: sideOf(option.id)}"/></span>
                }
              </span>
              <span class="block text-(--muted) group-aria-pressed:text-(--ink)">{{ option.note }}</span>
            </button>
          }
        }
      </nav>
      <div class="flex shrink-0 items-center gap-2 border-t border-(--line) px-3 py-2.5">
        @if (!onlyOne()) {
          <span class="switch" role="group" aria-label="Panes">
            <button type="button" class="px-3!" [attr.aria-pressed]="!two()" (click)="showOne()">One</button>
            <button type="button" class="px-3!" [attr.aria-pressed]="two()" (click)="showTwo()">Two</button>
          </span>
        }
        <span class="switch ml-auto" role="group" aria-label="Light or dark">
          <button type="button" aria-label="Light" [attr.aria-pressed]="!shows().dark" (click)="change({dark: false})"><ng-container [ngTemplateOutlet]="sun"/></button>
          <button type="button" aria-label="Dark" [attr.aria-pressed]="shows().dark" (click)="change({dark: true})"><ng-container [ngTemplateOutlet]="moon"/></button>
        </span>
      </div>
    </aside>

    <main class="relative flex min-h-0 min-w-0 flex-1 bg-(--bg) sm:divide-x sm:divide-(--line)">
      @for (id of shows().ids; track $index; let side = $index) {
        <!-- On a phone the other one stays there, out of sight, so it plays along -->
        <section [attr.aria-label]="id" [class]="'flex min-h-0 min-w-0 flex-1 flex-col max-sm:absolute max-sm:inset-0 ' + colourOf(side) + ' ' + (side === seen() ? '' : 'max-sm:invisible')">
          @if (two()) { <span class="h-[3px] shrink-0 bg-(--side)"></span> }
          <div class="tinted hidden min-h-11 shrink-0 items-center gap-2.5 border-b border-(--line) px-5 py-1.5 text-[13px] sm:flex">
            <span class="font-semibold">{{ id || '–' }}</span>
            <span class="min-w-0 flex-1 text-(--muted)">{{ noteOf(id) }}</span>
            @if (id === round().recommended && !onlyOne()) { <ng-container [ngTemplateOutlet]="recommended"/> }
            @if (round().options.length > shows().ids.length) {
              <span class="flex shrink-0 text-lg leading-none">
                <button type="button" class="icon" [attr.aria-label]="'Earlier option' + (two() ? side ? ' on the right' : ' on the left' : '')" (click)="step(side, -1)">‹</button>
                <button type="button" class="icon" [attr.aria-label]="'Later option' + (two() ? side ? ' on the right' : ' on the left' : '')" (click)="step(side, 1)">›</button>
              </span>
            }
          </div>
          <div #room [class]="'relative min-h-0 flex-1 overflow-hidden ' + (shows().size ? 'bg-(--subtle) max-sm:bg-transparent' : '')">
            @if (id) {
              <!-- The size it says it is, drawn smaller when there's no room -->
              <iframe #view name="pane" src="/pane" [title]="'Option ' + id" (load)="loaded.set(loaded() + 1)" class="absolute top-0 left-1/2 max-w-none origin-top-left" [style]="fit()"></iframe>
            } @else {
              <p class="grid h-full place-items-center text-[13px] text-(--muted)">Pick an option</p>
            }
          </div>
        </section>
      }
    </main>
  `
})
class Frame {
  protected readonly prototype = prototype;
  protected readonly rounds = rounds;
  protected readonly roundChoices = rounds.map((round, i) => ({value: '' + i, name: `R${i + 1} ${round.title}`}));
  protected readonly speedChoices = Object.entries(SPEED_NAMES).map(([value, name]) => ({value, name}));
  protected readonly sizeChoices = Object.entries(SIZE_NAMES).map(([value, name]) => ({value, name}));

  protected readonly shows = signal(read());
  protected readonly round = computed(() => rounds[this.shows().round]!);
  protected readonly sceneChoices = computed(() => scenesOf(this.shows().round).map(name => ({value: name, name})));
  protected readonly onlyOne = computed(() => this.round().options.length === 1);
  protected readonly two = computed(() => this.shows().ids.length > 1);
  /** On a phone: the pane in sight. */
  protected readonly seen = signal(0);
  /** Beside the panes on a wide screen and a rail below it, a rail everywhere, or over the panes. */
  protected readonly panel = signal<'beside' | 'folded' | 'over'>('beside');
  private readonly wide = matchMedia('(min-width: 1024px)');
  private readonly aside = viewChild.required<ElementRef<HTMLElement>>('aside');
  private readonly rail = viewChild.required<ElementRef<HTMLElement>>('rail');
  private readonly injector = inject(Injector);

  protected readonly loaded = signal(0);
  private readonly views = viewChildren<ElementRef<HTMLIFrameElement>>('view');
  private readonly rooms = viewChildren<ElementRef<HTMLElement>>('room');
  private readonly room = signal({width: 0, height: 0});
  private readonly onPhone = media('(max-width: 639px)');
  protected readonly fit = computed(() => {
    const {width, height} = this.room();
    const size = this.onPhone() ? null : SIZES[this.shows().size];
    if (!size) return 'width:100%;height:100%;transform:translateX(-50%)';
    const scale = Math.min(1, width / size.width, height / size.height);
    return `width:${size.width}px;height:${size.height}px;transform:scale(${scale}) translateX(-50%)`;
  });
  private turn = 0;

  constructor() {
    addEventListener('hashchange', () => this.shows.set(read()));
    const observer = new ResizeObserver(([entry]) => this.room.set({width: entry!.contentRect.width, height: entry!.contentRect.height}));
    effect(onCleanup => {
      const room = this.rooms()[0];
      if (room) observer.observe(room.nativeElement);
      onCleanup(() => observer.disconnect());
    });
    effect(() => {
      const shows = this.shows();
      history.replaceState(null, '', write(shows));
      document.documentElement.classList.toggle('dark', shows.dark);
      document.title = prototype.title;
      this.loaded();
      this.views();
      untracked(() => this.replay());
    });
  }

  /** All panes start at the same moment. */
  protected async replay() {
    const turn = ++this.turn;
    const {ids, scene, speed, dark} = this.shows();
    const filled = ids.filter(Boolean);
    const panes = this.views().map(view => view.nativeElement.contentWindow as unknown as Partial<Pane>);
    if (this.loaded() < filled.length || panes.length !== filled.length || panes.some(pane => !pane?.prepare)) return;
    await Promise.all(panes.map((pane, i) => pane.prepare!({option: filled[i]!, scene, speed: SPEEDS[speed], still: speed === 'still', dark} satisfies Shown)));
    if (turn === this.turn) panes.forEach(pane => pane.play!());
  }

  protected change(to: Partial<Shows>) {
    this.shows.update(shows => ({...shows, ...to}));
  }

  protected readonly toRound = (value: string) => {
    const round = Number(value);
    const scene = this.shows().scene;
    this.change({round, ids: firstOf(round, 2), scene: scenesOf(round).includes(scene) ? scene : scenesOf(round)[0]!});
    this.seen.set(0);
  };
  protected readonly toScene = (scene: string) => this.change({scene});
  protected readonly toSpeed = (speed: string) => this.change({speed: speed as Speed});
  protected readonly toSize = (size: string) => this.change({size: size as Size});

  protected sideOf(id: string) {
    return this.shows().ids.indexOf(id);
  }

  /** With two panes, each side has a colour. */
  protected colourOf(side: number) {
    return this.two() ? ['on-left', 'on-right'][side] ?? '' : '';
  }

  /** What's shown goes away, and anything else comes where there's room, or else on the right. */
  protected tap(id: string) {
    const {ids} = this.shows();
    const side = ids.indexOf(id);
    if (!this.two()) this.change({ids: [id]});
    else if (side >= 0) this.place(side, '');
    else this.place(ids[0] ? 1 : 0, id);
  }

  protected step(side: number, by: number) {
    const {ids} = this.shows();
    const others = this.round().options.map(option => option.id).filter(id => id !== ids[1 - side]);
    const at = others.indexOf(ids[side]!);
    this.place(side, others[at < 0 ? (by > 0 ? 0 : others.length - 1) : (at + by + others.length) % others.length]!);
  }

  private place(side: number, id: string) {
    this.change({ids: this.shows().ids.map((each, i) => i === side ? id : each)});
    this.seen.set(side);
  }

  protected showOne() {
    const {ids} = this.shows();
    this.change({ids: [ids[this.seen()] || ids.find(Boolean) || firstOf(this.shows().round, 1)[0]!]});
    this.seen.set(0);
  }

  protected showTwo() {
    if (!this.two()) this.change({ids: [this.shows().ids[0]!, this.round().options.find(option => option.id !== this.shows().ids[0])!.id]});
  }

  protected look(side: number) {
    this.seen.set(side);
    void this.replay();
  }

  protected showPanel() {
    this.panel.set(this.wide.matches ? 'beside' : 'over');
    this.focusIn(this.aside());
  }

  protected hidePanel() {
    this.panel.set(this.wide.matches ? 'folded' : 'beside');
    this.focusIn(this.rail());
  }

  /** With a list open, Escape is the list's. */
  protected escape({target}: Event) {
    if (this.panel() === 'over' && !(target instanceof HTMLOptionElement)) this.hidePanel();
  }

  protected closeOver() {
    if (this.panel() === 'over') this.panel.set('beside');
  }

  private focusIn(place: ElementRef<HTMLElement>) {
    afterNextRender(() => place.nativeElement.querySelector('button')?.focus(), {injector: this.injector});
  }

  protected nameOf(choices: { value: string; name: string }[], value: string) {
    return choices.find(choice => choice.value === value)?.name;
  }

  protected noteOf(id: string) {
    return this.round().options.find(option => option.id === id)?.note;
  }
}

export const startFrame = () => bootstrapApplication(Frame, {providers: [provideZonelessChangeDetection()]});
