import {firstName} from '../../shared/ui/looks';
import {hasVoted, Player, VotePile} from './table.store';

export function votingHeadline(players: Player[]): string {
  if (!players.length) return 'Nobody is estimating yet';
  const waiting = players.filter(player => !hasVoted(player));
  if (!waiting.length) return 'Everyone’s in!';
  if (waiting.length > 3) return `Waiting on ${waiting.length} people`;
  const names = waiting.filter(player => !player.self).map(player => firstName(player.username));
  if (waiting.some(player => player.self)) names.push('you');
  return `Waiting on ${names.length > 1 ? `${names.slice(0, -1).join(', ')} & ${names.at(-1)}` : names[0]}`;
}

export function resultHeadline(piles: VotePile[]): string {
  const [first, second, third] = piles;
  if (!first) return '';
  const most = first.cards.length;
  if (!second && most === 1) {
    const player = first.cards[0]!;
    return `Just ${player.self ? 'you' : firstName(player.username)}: ${first.card}`;
  }
  if (!second) return `Everyone picked ${first.card}!`;
  if (most === third?.cards.length) return 'All over the place';
  if (most === second.cards.length) return `Split between ${first.card} and ${second.card}`;
  return `Mostly ${first.card}`;
}

export function namesOf(players: Player[]): string {
  const names = players.map(player => player.self ? 'You' : firstName(player.username));
  const shown = names.length > 4 ? names.slice(0, 3) : names;
  const more = names.length - shown.length;
  return shown.join(', ') + (more ? ` +${more}` : '');
}
