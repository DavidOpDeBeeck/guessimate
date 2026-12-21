import {EstimationInsights} from '../../features/session/models/session.model';

export type InsightText = { label: string; hint: string };

/** What the server found in a round, the most telling first: it sends them without an order. The hints follow its rules. */
const INSIGHTS: { [insight in EstimationInsights]: InsightText } = {
  SOLO_VOTE: {label: 'Solo vote', hint: 'Only one person voted'},
  CONSENSUS: {label: 'Consensus', hint: 'Everyone picked the same card'},
  CONSENSUS_HOT_STREAK: {label: 'Hot streak', hint: 'At least three rounds of consensus in a row'},
  NEAR_CONSENSUS: {label: 'Near consensus', hint: 'At least three in four picked the same card'},
  ALL_UNIQUE: {label: 'All unique', hint: 'Nobody picked the same card'},
  SPLIT_DECISION: {label: 'Split decision', hint: 'Two cards share most of the votes, about evenly'},
  HIGH_DISAGREEMENT: {label: 'High disagreement', hint: 'Several people went low and several went high'},
  OUTLIER_PRESENT: {label: 'Outlier', hint: 'One vote is far from the most picked card'},
  FREQUENT_REVOTE: {label: 'Frequent revote', hint: 'The same votes as the two rounds before'},
};

const ORDER = Object.keys(INSIGHTS) as EstimationInsights[];

/** One person can't agree with anyone, and without a most picked card nothing is far from it. */
const RULED_OUT: Partial<Record<EstimationInsights, EstimationInsights[]>> = {
  SOLO_VOTE: ['CONSENSUS', 'CONSENSUS_HOT_STREAK'],
  ALL_UNIQUE: ['OUTLIER_PRESENT'],
};

/** The insights worth showing, the most important first. */
export function topInsights(insights: EstimationInsights[], count = 2): InsightText[] {
  const ruledOut = insights.flatMap(insight => RULED_OUT[insight] ?? []);
  return ORDER
    .filter(insight => insights.includes(insight) && !ruledOut.includes(insight))
    .slice(0, count)
    .map(insight => INSIGHTS[insight]);
}
