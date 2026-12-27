import type {SvgUrl} from '../../shared/svg-url';
import type {Emoji} from '../session/models/session.model';

export type StickerDefinition = {
  id: Emoji;
  name: string;
  drawing: SvgUrl;
  animations: {
    idle: (svg: SVGSVGElement, delay: number) => void;
    landed: (landing: Landing) => void;
  };
};

export type Landing = {
  layer: HTMLElement;
  parts: HTMLElement[];
  x: number;
  y: number;
  size: number;
  drawing: SVGSVGElement;
};
