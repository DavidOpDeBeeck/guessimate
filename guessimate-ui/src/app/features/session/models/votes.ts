import {Reaction, Seat, UserInfo, UserRole, Vote} from './session.model';

export const NOT_VOTED: Vote = {type: 'NOT_VOTED'};
export const NO_REACTION: Reaction = {type: 'NONE'};

/** Where someone with this role starts. */
export const seatOf = (role: UserRole): Seat => role === 'ESTIMATOR' ? {type: 'PLAYING', vote: NOT_VOTED} : {type: 'WATCHING'};

/** Who doesn't play has no vote either. */
export const voteOf = ({seat}: UserInfo): Vote => seat.type === 'PLAYING' ? seat.vote : NOT_VOTED;

export const isVoteFor = (vote: Vote, card: string): boolean => vote.type === 'VOTED' && vote.estimate === card;

/** The same card, or both none. */
export const isSameVote = (one: Vote, other: Vote): boolean => one.type === 'VOTED' ? isVoteFor(other, one.estimate) : other.type === 'NOT_VOTED';

export const isSameReaction = (one: Reaction, other: Reaction): boolean =>
  one.type === 'GIVEN' ? other.type === 'GIVEN' && other.emoji === one.emoji : other.type === 'NONE';
