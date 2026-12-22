import {svg, TableAnimation, times} from './stage';

/** The placemat gives way under the card, and soft rings in its shape spread from its edge. */
export const ripple: TableAnimation = stage => {
  const {seat, outline} = stage;
  if (!seat || !outline) return;
  [seat, seat.parentElement!.querySelector('app-placemat')!].forEach(element =>
    element.animate([{scale: 1}, {scale: 0.955, offset: 0.22}, {scale: 1.012, offset: 0.6}, {scale: 1}], {duration: 1100, easing: 'ease-in-out'}));

  const {x, y} = stage.middleOf(seat);
  const card = seat.offsetWidth;
  const [light, shade] = stage.dark ? ['#7fb3b4', '#000'] : ['#fff', '#2f7f80'];
  // A few lines on top of each other, as a blur is slow
  const line = (width: number, colour: string, opacity: number, size: number) =>
    `<use href="#o" transform="translate(50 70) scale(${size}) translate(-50 -70)" fill="none" stroke="${colour}" stroke-opacity="${opacity}" stroke-width="${width}" stroke-linejoin="round"/>`;
  const water = svg('-24 -24 148 188', `<defs><path id="o" d="${outline}"/></defs>` + line(11, shade, 0.05, 1.05) + line(6, shade, 0.07, 1.05) + line(12, light, 0.2, 0.97) + line(7, light, 0.28, 0.97) + line(3, light, 0.4, 0.97));
  times(2, i => {
    const ring = stage.add(`width:${card * 1.48}px;height:${card * 1.88}px;left:${x - card * 0.74}px;top:${y - card * 0.94}px`, water);
    const at = (size: number) => `${seat.style.transform} scale(${size})`;
    stage.play(ring, [
      {transform: at(0.9), opacity: 0},
      {transform: at(1.04), opacity: (i ? 0.55 : 0.9) * (stage.dark ? 0.5 : 1), offset: 0.25},
      {transform: at(i ? 1.3 : 1.45), opacity: 0},
    ], {duration: 2800, delay: i * 620, easing: 'cubic-bezier(.25,.6,.5,1)'});
  });
};
