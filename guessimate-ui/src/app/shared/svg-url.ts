declare const svgUrl: unique symbol;

export type SvgUrl = string & {readonly [svgUrl]: true};
