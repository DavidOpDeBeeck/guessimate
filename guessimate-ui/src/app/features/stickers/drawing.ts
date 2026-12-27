import {Signal, signal} from '@angular/core';
import type {SvgUrl} from '../../shared/svg-url';
import type {Emoji} from '../session/models/session.model';
import {stickerFor} from './stickers';

const drawings = new Map<SvgUrl, Signal<SVGSVGElement | undefined>>();

function drawingFor(url: SvgUrl) {
  const cached = drawings.get(url);
  if (cached) return cached;
  const drawing = signal<SVGSVGElement | undefined>(undefined);
  drawings.set(url, drawing);
  load(url).then(drawing.set, () => drawings.delete(url));
  return drawing;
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
  const source = drawingFor(stickerFor(id).drawing)();
  if (!source) return undefined;
  const svg = document.importNode(source, true);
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
