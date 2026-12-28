import {signal, untracked} from '@angular/core';
import type {SvgUrl} from '../../shared/svg-url';
import type {Emoji} from '../session/models/session.model';
import {stickerFor, stickers} from './stickers';

type Drawing = {type: 'IDLE'} | {type: 'LOADING'} | {type: 'READY'; svg: SVGSVGElement} | {type: 'FAILED'};

const drawings = new Map(stickers.map(({id}) => [id, signal<Drawing>({type: 'IDLE'})]));

export function prepareStickers() {
  for (const {id, drawing} of stickers) {
    const state = drawings.get(id)!;
    const {type} = untracked(state);
    if (type !== 'IDLE' && type !== 'FAILED') continue;
    state.set({type: 'LOADING'});
    load(drawing).then(
      svg => state.set({type: 'READY', svg}),
      () => state.set({type: 'FAILED'})
    );
  }
}

async function load(url: SvgUrl) {
  const response = await fetch(url);
  if (!response.ok) throw new Error(url);
  const document = new DOMParser().parseFromString(await response.text(), 'image/svg+xml');
  const svg = document.documentElement;
  if (!(svg instanceof SVGSVGElement) || !svg.querySelector('[data-outline]')) throw new Error(url);
  svg.style.cssText = 'display:block;width:100%;height:100%;overflow:visible;filter:drop-shadow(0 1.5px 1.5px rgba(30,20,10,.32))';
  return svg;
}

export function stickerDrawing(id: Emoji, gap = false) {
  const source = drawings.get(id)!();
  if (source.type !== 'READY') {
    const label = document.createElement('span');
    label.className = gap
      ? 'block size-full rounded-full border-2 border-dashed border-stone-500'
      : 'grid size-full place-items-center rounded-xl bg-white px-0.5 text-center text-[clamp(9px,calc(var(--st,3rem)*.18),14px)]/tight font-semibold text-stone-900 shadow-sm';
    if (!gap) label.textContent = stickerFor(id).name;
    return label;
  }
  const svg = document.importNode(source.svg, true);
  if (gap) {
    const outlines = [...svg.querySelectorAll('path[data-outline]')];
    for (const outline of outlines) {
      outline.setAttribute('fill', 'currentColor');
      outline.setAttribute('stroke', 'currentColor');
    }
    svg.replaceChildren(...outlines);
    svg.style.filter = 'none';
  }
  return svg;
}
