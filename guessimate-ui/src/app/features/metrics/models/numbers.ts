/** 8,347 */
export const count = (number: number) => number.toLocaleString('en');

/** What fits on a small card: 847, 8.3k or 12k. */
export const compact = (number: number) => number.toLocaleString('en', {notation: 'compact'}).toLowerCase();

export const plural = (number: number, one: string, more: string) => number === 1 ? one : more;
