import {WebsocketMessage} from '../../../websocket/services/websocket-connection';

export type Session = {
  sessionId: string;
}

export type Deck = {
  name: string;
  cards: string[];
}

export type CardBack = {
  id: string;
  name: string;
}

/** The addresses of a drawing. Without a light one everyone sees the dark one. */
export type Drawing = { light: string | null; dark: string };

export type Tabletop = {
  id: string;
  name: string;
  surface: Drawing;
  /** What a card goes on. `outline`: its edge, around a card of 100 by 140. `text`: what's on it is light, whatever the rest of the table has. */
  placemat: (Drawing & { outline: string; text: 'light' | null }) | null;
  /** Lies at the edge, over anything that moves, when the cards leave room for it. */
  overlay: Drawing | null;
  animations: TabletopAnimationNames;
}

/** `ambient`: now and then one of these. */
export type TabletopAnimationNames = { ambient: string[]; cardLanded: string | null; consensus: string | null };

export type TimerDuration = 'DISABLED' | 'FIVE_SECONDS' | 'TEN_SECONDS' | 'THIRTY_SECONDS';

export type Emoji = 'THUMBS_UP' | 'CONFETTI' | 'HEART' | 'FIRE' | 'LIGHTNING';

/** How a card was thrown. A tap is a glide. */
export type Trick = 'GLIDE' | 'SPIN' | 'FLOAT' | 'CURVE' | 'FLIP' | 'SLAM' | 'LOOP' | 'ZIGZAG' | 'BOOMERANG' | 'BANK' | 'SLINGSHOT' | 'COIN' | 'DROP' | 'WARP';

export type Estimation = {
  estimationId: string;
  timestamp: string;
  estimates: string[];
  insights: EstimationInsights[];
  amountOfParticipants: number;
  votesByEstimate: { [key: string]: number };
}

export type EstimationInsights = "CONSENSUS" | "CONSENSUS_HOT_STREAK" | "SOLO_VOTE" | "HIGH_DISAGREEMENT" | "SPLIT_DECISION" | "OUTLIER_PRESENT" | "NEAR_CONSENSUS" | "FREQUENT_REVOTE" | "ALL_UNIQUE"
  | "BIG_ONE" | "FREEBIE" | "NEIGHBOURS" | "GOOD_START" | "ON_FIRE" | "TALKED_IT_OUT" | "QUICK_DRAW";

export type LobbyConfiguration = {
  deck: Deck;
  tabletop: string;
  autoReveal: boolean;
  autoJoin: AutoJoin;
  timerDuration: TimerDuration;
  reactionsEnabled: boolean;
  trickThrows: boolean;
}

export type LobbyInfo = {
  sessionId: string;
  configuration: LobbyConfiguration;
  round: Round;
  users: UserInfo[];
}

/** Where the round stands. */
export type Round = { type: 'VOTING'; timer: RoundTimer; countdown: Countdown } | { type: 'REVEALED'; estimationId: string };

/** How long there is to vote. When it runs out, the cards are revealed. */
export type RoundTimer = { type: 'OFF' } | { type: 'RUNNING'; expiresAt: string };

/** Runs while everyone has voted. When it ends, the cards are revealed. */
export type Countdown = { type: 'NOT_STARTED' } | { type: 'RUNNING'; revealAt: string };

export type UserRole = "ESTIMATOR" | "OBSERVER"

/** What you do when you come in. When it's off, you choose for yourself. */
export type AutoJoin = 'DISABLED' | UserRole;

export type UserInfo = {
  userId: string;
  username: string;
  cardBack: string;
  seat: Seat;
  reaction: Reaction;
  self: boolean;
}

/** What someone does at the table. Undecided: just connected, and hasn't said yet. */
export type Seat = { type: 'UNDECIDED' } | { type: 'WATCHING' } | { type: 'PLAYING'; vote: Vote };

/** `trick`: only if you were there when it was thrown, as the server doesn't keep it. */
export type Vote = { type: 'NOT_VOTED' } | { type: 'VOTED'; estimate: string; trick?: Trick };

export type Reaction = { type: 'NONE' } | { type: 'GIVEN'; emoji: Emoji };

export type SetUserRoleCommand = WebsocketMessage<'SetUserRoleCommand', { role: UserRole; }>;
export type SetEstimateCommand = WebsocketMessage<'SetEstimateCommand', { estimate: string; trick: Trick; }>;
export type ClearEstimateCommand = WebsocketMessage<'ClearEstimateCommand', {}>;
export type StartEstimationCommand = WebsocketMessage<'StartEstimationCommand', {}>;
export type CompleteEstimationCommand = WebsocketMessage<'CompleteEstimationCommand', {}>;
export type SetUsernameCommand = WebsocketMessage<'SetUsernameCommand', { username: string; }>;
export type SetCardBackCommand = WebsocketMessage<'SetCardBackCommand', { cardBack: string; }>;
export type SetDeckCommand = WebsocketMessage<'SetDeckCommand', { name: string; }>;
export type SetTabletopCommand = WebsocketMessage<'SetTabletopCommand', { tabletop: string; }>;
export type SetAutoRevealCommand = WebsocketMessage<'SetAutoRevealCommand', { enabled: boolean; }>;
export type SetAutoJoinCommand = WebsocketMessage<'SetAutoJoinCommand', { autoJoin: AutoJoin; }>;
export type SetTimerDurationCommand = WebsocketMessage<'SetTimerDurationCommand', { timerDuration: TimerDuration; }>;
export type SetReactionsEnabledCommand = WebsocketMessage<'SetReactionsEnabledCommand', { enabled: boolean; }>;
export type SetTrickThrowsCommand = WebsocketMessage<'SetTrickThrowsCommand', { enabled: boolean; }>;
export type SetReactionCommand = WebsocketMessage<'SetReactionCommand', { emoji: Emoji; }>;

export type SessionWebSocketCommands = SetUserRoleCommand
  | SetEstimateCommand
  | ClearEstimateCommand
  | StartEstimationCommand
  | CompleteEstimationCommand
  | SetUsernameCommand
  | SetCardBackCommand
  | SetDeckCommand
  | SetTabletopCommand
  | SetAutoRevealCommand
  | SetAutoJoinCommand
  | SetTimerDurationCommand
  | SetReactionsEnabledCommand
  | SetTrickThrowsCommand
  | SetReactionCommand;

export type KeepAliveEvent = WebsocketMessage<'KeepAliveEvent', {}>;
export type UserConnectedEvent = WebsocketMessage<'UserConnectedEvent', { userId: string; username: string; cardBack: string; }>;
export type UserDisconnectedEvent = WebsocketMessage<'UserDisconnectedEvent', { userId: string; }>;
export type UserRoleSetEvent = WebsocketMessage<'UserRoleSetEvent', { userId: string; role: UserRole; }>;
export type UsernameSetEvent = WebsocketMessage<'UsernameSetEvent', { userId: string; username: string; }>;
export type CardBackSetEvent = WebsocketMessage<'CardBackSetEvent', { userId: string; cardBack: string; }>;
export type EstimateSetEvent = WebsocketMessage<'EstimateSetEvent', { userId: string; estimate: string; trick: Trick; }>;
export type EstimateClearedEvent = WebsocketMessage<'EstimateClearedEvent', { userId: string; }>;
export type EstimationStartedEvent = WebsocketMessage<'EstimationStartedEvent', { timer: RoundTimer }>;
export type EstimationCompletedEvent = WebsocketMessage<'EstimationCompletedEvent', { estimationId: string }>;
export type DeckSetEvent = WebsocketMessage<'DeckSetEvent', { deck: Deck }>;
export type TabletopSetEvent = WebsocketMessage<'TabletopSetEvent', { tabletop: string }>;
export type AutoRevealEnabledEvent = WebsocketMessage<'AutoRevealEnabledEvent', { autoReveal: boolean }>;
export type AutoRevealDisabledEvent = WebsocketMessage<'AutoRevealDisabledEvent', { autoReveal: boolean }>;
export type AutoJoinUpdatedEvent = WebsocketMessage<'AutoJoinUpdatedEvent', { autoJoin: AutoJoin }>;
export type TimerDurationSetEvent = WebsocketMessage<'TimerDurationSetEvent', { timerDuration: TimerDuration }>;
export type ReactionsEnabledEvent = WebsocketMessage<'ReactionsEnabledEvent', {}>;
export type ReactionsDisabledEvent = WebsocketMessage<'ReactionsDisabledEvent', {}>;
export type TrickThrowsEnabledEvent = WebsocketMessage<'TrickThrowsEnabledEvent', {}>;
export type TrickThrowsDisabledEvent = WebsocketMessage<'TrickThrowsDisabledEvent', {}>;
export type RevealScheduledEvent = WebsocketMessage<'RevealScheduledEvent', { revealAt: string }>;
export type RevealCancelledEvent = WebsocketMessage<'RevealCancelledEvent', {}>;
export type ReactionSetEvent = WebsocketMessage<'ReactionSetEvent', { userId: string; emoji: Emoji }>;
export type ReactionClearedEvent = WebsocketMessage<'ReactionClearedEvent', { userId: string }>;
export type LobbyInfoSetEvent = WebsocketMessage<'LobbyInfoSetEvent', LobbyInfo>;

/** `SERVER`: nobody in particular, such as when a timer ends. */
export type Actor = { type: 'PERSON'; userId: string } | { type: 'SERVER' };

/** How the server sends every event. */
export type SentEvent = { by: Actor; event: SessionWebSocketEvents };

export type SessionWebSocketEvents = KeepAliveEvent
  | UserConnectedEvent
  | UserDisconnectedEvent
  | UserRoleSetEvent
  | UsernameSetEvent
  | CardBackSetEvent
  | EstimateSetEvent
  | EstimateClearedEvent
  | EstimationStartedEvent
  | EstimationCompletedEvent
  | DeckSetEvent
  | TabletopSetEvent
  | AutoRevealEnabledEvent
  | AutoRevealDisabledEvent
  | AutoJoinUpdatedEvent
  | TimerDurationSetEvent
  | ReactionsEnabledEvent
  | ReactionsDisabledEvent
  | TrickThrowsEnabledEvent
  | TrickThrowsDisabledEvent
  | RevealScheduledEvent
  | RevealCancelledEvent
  | ReactionSetEvent
  | ReactionClearedEvent
  | LobbyInfoSetEvent;
