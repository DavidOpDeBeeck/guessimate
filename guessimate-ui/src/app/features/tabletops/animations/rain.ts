import {between, svg, TableAnimation, times} from './stage';

/** A short shower: every drop makes its rings in the water. */
export const rain: TableAnimation = stage => {
  const {width, height, dark, phone} = stage;
  const [light, shade] = dark ? ['#a6d2d3', '#000'] : ['#fff', '#2f7f80'];
  const ring = svg('0 0 100 100', `<circle cx="50" cy="50" r="46" fill="none" stroke="${shade}" stroke-opacity="${dark ? 0.4 : 0.42}" stroke-width="6"/><circle cx="50" cy="50" r="43" fill="none" stroke="${light}" stroke-opacity="${dark ? 0.6 : 1}" stroke-width="4.500"/>`);
  const count = phone ? 46 : 95;
  const LASTS = 6600;
  times(count, i => {
    // It begins and ends with a few drops
    const part = (i + 0.5) / count;
    const delay = LASTS * (0.5 + Math.asin(2 * part - 1) / Math.PI * 0.94) + between(0, 160);
    const [x, y] = [between(0.01, 0.99) * width, between(0.02, 0.98) * height];
    const size = between(44, 92) * (phone ? 0.75 : 1);
    times(2, j => {
      const wave = stage.add(`width:${size}px;height:${size}px;left:${x - size / 2}px;top:${y - size / 2}px`, ring);
      stage.play(wave, [{transform: 'scale(.04)', opacity: 0}, {transform: 'scale(.2)', opacity: j ? 0.5 : 0.95, offset: 0.1}, {transform: `scale(${j ? 0.62 : 1})`, opacity: 0}], {duration: 1500, delay: delay + j * 190, easing: 'cubic-bezier(.2,.6,.5,1)'});
    });
    const drop = stage.add(`width:5px;height:5px;left:${x - 2.5}px;top:${y - 2.5}px;border-radius:50%;background:${light}`);
    stage.play(drop, [{transform: 'scale(2.2)', opacity: 0}, {transform: 'scale(1)', opacity: dark ? 0.7 : 1, offset: 0.6}, {transform: 'scale(.2)', opacity: 0}], {duration: 240, delay: delay - 130});
  });
};
