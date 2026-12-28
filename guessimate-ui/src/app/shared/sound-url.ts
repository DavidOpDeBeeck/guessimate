declare const soundUrl: unique symbol;

export type SoundUrl = string & {readonly [soundUrl]: true};
