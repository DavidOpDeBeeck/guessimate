import {Estimation} from '../../features/session/models/session.model';

export type RankedCard = { card: string; votes: number };

export function rank(estimation: Estimation): RankedCard[] {
  return Object.entries(estimation.votesByEstimate)
    .map(([card, votes]) => ({card, votes}))
    .sort((a, b) => b.votes - a.votes || estimation.estimates.indexOf(a.card) - estimation.estimates.indexOf(b.card));
}

export function outcome(estimation: Estimation) {
  const ranked = rank(estimation);
  const most = ranked[0]?.votes ?? 0;
  const winners = ranked.filter(({votes}) => votes === most).map(({card}) => card);
  if (winners.length > 2) {
    return {ranked, top: null, label: '≠', title: 'All over the place'};
  }
  if (winners.length === 2) {
    return {ranked, top: most, label: winners.join('·'), title: `Split ${winners.join(' / ')}`};
  }
  const winner = winners[0] ?? '–';
  return {ranked, top: most, label: winner, title: `${ranked.length === 1 ? 'All' : 'Mostly'} ${winner}`};
}
