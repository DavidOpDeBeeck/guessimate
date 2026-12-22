// PROTOTYPE, goes away once a style is chosen: which way the old card leaves, and time that can run slower.
import {signal} from '@angular/core';
import {LeaveStyle} from '../motion/leave';

const read = (): LeaveStyle => {
  const saved = localStorage.getItem('swap-style');
  return saved === 'NOW' || saved === 'BUMP' || saved === 'SLIP' ? saved : 'PASS';
};

export const swapStyle = signal<LeaveStyle>(read());

export function chooseStyle(style: LeaveStyle) {
  localStorage.setItem('swap-style', style);
  swapStyle.set(style);
}

/** The session that was made for trying it out: you sit down at once, with others who play along. */
export const isTryOut = (sessionId: string) => sessionStorage.getItem('swap-session') === sessionId;
export const startTryOut = (sessionId: string) => sessionStorage.setItem('swap-session', sessionId);

const realNow = performance.now.bind(performance);
const realFrame = window.requestAnimationFrame.bind(window);
let slow = 1;
let since = 0;
let from = 0;
const virtual = (now: number) => slow === 1 ? now : from + (now - since) / slow;

/** Everything that moves runs this many times slower. */
export function setSlow(times: number) {
  slow = times;
  since = from = realNow();
  if (times === 1) {
    performance.now = realNow;
    window.requestAnimationFrame = realFrame;
    document.getAnimations().forEach(animation => animation.playbackRate = 1);
    return;
  }
  performance.now = () => virtual(realNow());
  window.requestAnimationFrame = run => realFrame(now => run(virtual(now)));
  const brake = () => {
    if (slow === 1) return;
    document.getAnimations().forEach(animation => {
      if (animation.playbackRate !== 1 / slow) animation.playbackRate = 1 / slow;
    });
    realFrame(brake);
  };
  brake();
}
