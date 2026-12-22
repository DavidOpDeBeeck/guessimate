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
  /** Null as long as nobody chose one. */
  tabletop: string | null;
  autoReveal: boolean;
  autoJoinRole: UserRole | null;
  timerDuration: TimerDuration;
  reactionsEnabled: boolean;
  trickThrows: boolean;
}

export type LobbyInfo = {
  sessionId: string;
  configuration: LobbyConfiguration;
  previousEstimationId: string;
  status: SessionStatus;
  users: UserInfo[];
  timerExpiresAt: string | null;
  /** Everyone's in, and then the cards turn over by themselves. */
  revealAt: string | null;
}

export type SessionStatus = "ESTIMATING" | "ESTIMATION_COMPLETED"

export type UserRole = "ESTIMATOR" | "OBSERVER"

export type UserInfo = {
  userId: string;
  username: string;
  role: UserRole | null;
  /** Null for who was here before there was a choice. */
  cardBack: string | null;
  self: boolean;
  estimate: string | null;
  /** Only if you were there when it was thrown: the server doesn't keep it. */
  trick?: Trick;
  reaction: Emoji | null;
}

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
export type SetAutoJoinCommand = WebsocketMessage<'SetAutoJoinCommand', { role: UserRole | null; }>;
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
export type EstimationStartedEvent = WebsocketMessage<'EstimationStartedEvent', { timerExpiresAt: string | null }>;
export type EstimationCompletedEvent = WebsocketMessage<'EstimationCompletedEvent', { estimationId: string }>;
export type DeckSetEvent = WebsocketMessage<'DeckSetEvent', { deck: Deck }>;
export type TabletopSetEvent = WebsocketMessage<'TabletopSetEvent', { tabletop: string }>;
export type AutoRevealEnabledEvent = WebsocketMessage<'AutoRevealEnabledEvent', { autoReveal: boolean }>;
export type AutoRevealDisabledEvent = WebsocketMessage<'AutoRevealDisabledEvent', { autoReveal: boolean }>;
export type AutoJoinUpdatedEvent = WebsocketMessage<'AutoJoinUpdatedEvent', { role: UserRole | null }>;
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
