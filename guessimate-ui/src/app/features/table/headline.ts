import {firstName} from '../../shared/ui/looks';
import {hasVoted, Pile, Player} from './table.store';

export function votingHeadline(players: Player[]): string {
  if (!players.length) return 'Nobody is estimating yet';
  const waiting = players.filter(player => !hasVoted(player));
  if (!waiting.length) return 'Everyone’s in!';
  if (waiting.length > 3) return `Waiting on ${waiting.length} people`;
  const names = waiting.filter(player => !player.self).map(player => firstName(player.username));
  if (waiting.some(player => player.self)) names.push('you');
  return `Waiting on ${names.length > 1 ? `${names.slice(0, -1).join(', ')} & ${names.at(-1)}` : names[0]}`;
}

export function resultHeadline(piles: Pile[]): string {
  const [first, second, third] = piles;
  if (!first) return '';
  const most = first.cards.length;
  if (!second && most === 1) {
    const player = first.cards[0]!.player;
    return `Just ${!player ? 'one vote' : player.self ? 'you' : firstName(player.username)}: ${first.card}`;
  }
  if (!second) return `Everyone picked ${first.card}!`;
  if (most === third?.cards.length) return 'All over the place';
  if (most === second.cards.length) return `Split between ${first.card} and ${second.card}`;
  return `Mostly ${first.card}`;
}

export function namesOf(cards: (Player | null)[]): string {
  const names = cards.filter(player => player !== null).map(player => player.self ? 'You' : firstName(player.username));
  if (!names.length) return '';
  const shown = cards.length > 4 ? names.slice(0, 3) : names;
  const more = cards.length - shown.length;
  return shown.join(', ') + (more ? ` +${more}` : '');
}
