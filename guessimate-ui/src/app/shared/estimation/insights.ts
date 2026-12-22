import {EstimationInsights} from '../../features/session/models/session.model';

export type InsightText = { label: string; hint: string };

/** What the server can find in a round. The hints follow its rules. */
const INSIGHTS: { [insight in EstimationInsights]: InsightText } = {
  SOLO_VOTE: {label: 'Solo vote', hint: 'Only one person voted'},
  BIG_ONE: {label: 'Big one', hint: 'Most people picked the highest card. Maybe split the work up.'},
  FREEBIE: {label: 'Freebie', hint: 'Everyone picked the lowest card'},
  CONSENSUS: {label: 'Consensus', hint: 'Everyone picked the same card'},
  OUTLIER_PRESENT: {label: 'Outlier', hint: 'One vote is far from the most picked card'},
  NEAR_CONSENSUS: {label: 'Near consensus', hint: 'At least three in four picked the same card'},
  NEIGHBOURS: {label: 'Neighbours', hint: 'All votes are on two cards next to each other'},
  HIGH_DISAGREEMENT: {label: 'High disagreement', hint: 'Several people went low and several went high'},
  SPLIT_DECISION: {label: 'Split decision', hint: 'Two cards share most of the votes, about evenly'},
  ALL_UNIQUE: {label: 'All unique', hint: 'Nobody picked the same card'},
  GOOD_START: {label: 'Good start', hint: 'Everyone agreed in the first round'},
  ON_FIRE: {label: 'On fire', hint: 'At least five rounds of consensus in a row'},
  CONSENSUS_HOT_STREAK: {label: 'Hot streak', hint: 'At least three rounds of consensus in a row'},
  TALKED_IT_OUT: {label: 'Talked it out', hint: 'Everyone agreed, right after a round that was far apart'},
  FREQUENT_REVOTE: {label: 'Déjà vu', hint: 'The same votes as the round before'},
  QUICK_DRAW: {label: 'Quick draw', hint: 'Everyone voted within three seconds of each other'},
};

/** About the votes themselves, the most telling first: the server sends insights without an order. */
const ABOUT_VOTES: EstimationInsights[] = [
  'SOLO_VOTE', 'BIG_ONE', 'FREEBIE', 'CONSENSUS', 'OUTLIER_PRESENT', 'NEAR_CONSENSUS', 'NEIGHBOURS', 'HIGH_DISAGREEMENT', 'SPLIT_DECISION', 'ALL_UNIQUE',
];

/** About the round among the others, the most telling first. A good start comes first, or a streak from days ago would hide it. */
const ABOUT_SESSION: EstimationInsights[] = [
  'GOOD_START', 'ON_FIRE', 'CONSENSUS_HOT_STREAK', 'TALKED_IT_OUT', 'FREQUENT_REVOTE', 'QUICK_DRAW',
];

/** One person can't agree with anyone, and without a most picked card nothing is far from it. The others already say that everyone agreed. */
const RULED_OUT: Partial<Record<EstimationInsights, EstimationInsights[]>> = {
  SOLO_VOTE: ['CONSENSUS', 'CONSENSUS_HOT_STREAK'],
  ALL_UNIQUE: ['OUTLIER_PRESENT'],
  GOOD_START: ['CONSENSUS'],
  ON_FIRE: ['CONSENSUS'],
  CONSENSUS_HOT_STREAK: ['CONSENSUS'],
  TALKED_IT_OUT: ['CONSENSUS'],
};

/** The insights worth showing: at most one about the votes, and one about the session. */
export function topInsights(insights: EstimationInsights[]): InsightText[] {
  const ruledOut = insights.flatMap(insight => RULED_OUT[insight] ?? []);
  return [ABOUT_VOTES, ABOUT_SESSION]
    .map(order => order.find(insight => insights.includes(insight) && !ruledOut.includes(insight)))
    .filter(insight => insight !== undefined)
    .map(insight => INSIGHTS[insight]);
}
