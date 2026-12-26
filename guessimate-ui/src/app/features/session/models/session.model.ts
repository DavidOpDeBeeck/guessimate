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

export type Drawing = { type: 'DAY_AND_NIGHT'; light: string; dark: string } | { type: 'ALWAYS_DARK'; dark: string };

export type Placemat = { type: 'NONE' } | { type: 'LAID'; drawing: Drawing; outline: string; text: 'LIGHT' | 'LIKE_THE_TABLE' };

export type Overlay = { type: 'NONE' } | { type: 'SHOWN'; drawing: Drawing };

export type TabletopAnimation = { type: 'NONE' } | { type: 'PLAYING'; name: string };

export type Tabletop = {
  id: string;
  name: string;
  surface: Drawing;
  placemat: Placemat;
  overlay: Overlay;
  animations: { ambient: string[]; cardLanded: TabletopAnimation; consensus: TabletopAnimation };
}

export type TimerDuration = 'DISABLED' | 'FIVE_SECONDS' | 'TEN_SECONDS' | 'THIRTY_SECONDS';

export type Emoji = 'THUMBS_UP' | 'CONFETTI' | 'HEART' | 'FIRE' | 'LIGHTNING';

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

export type TabletopChoice = { type: 'ONE'; id: string } | { type: 'RANDOM'; id: string };

export type LobbyConfiguration = {
  deck: Deck;
  tabletop: TabletopChoice;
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

export type Round = { type: 'VOTING'; timer: RoundTimer; countdown: Countdown } | { type: 'REVEALED'; estimationId: string; deck: Deck; players: RoundPlayer[] };

export type RoundPlayer = { userId: string; username: string; cardBack: string; vote: Vote };

export type RoundTimer = { type: 'OFF' } | { type: 'RUNNING'; expiresAt: string };

export type Countdown = { type: 'NOT_STARTED' } | { type: 'RUNNING'; revealAt: string };

export type UserRole = "ESTIMATOR" | "OBSERVER"

export type AutoJoin = 'DISABLED' | UserRole;

export type UserInfo = {
  userId: string;
  username: string;
  cardBack: string;
  seat: Seat;
  reaction: Reaction;
  self: boolean;
}

export type Seat = { type: 'UNDECIDED' } | { type: 'WATCHING' } | { type: 'PLAYING'; vote: Vote };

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
export type SetRandomTabletopCommand = WebsocketMessage<'SetRandomTabletopCommand', {}>;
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
  | SetRandomTabletopCommand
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
export type RoundTimerSetEvent = WebsocketMessage<'RoundTimerSetEvent', { timer: RoundTimer }>;
export type EstimationCompletedEvent = WebsocketMessage<'EstimationCompletedEvent', { estimationId: string; players: RoundPlayer[] }>;
export type DeckSetEvent = WebsocketMessage<'DeckSetEvent', { deck: Deck }>;
export type TabletopSetEvent = WebsocketMessage<'TabletopSetEvent', { tabletop: string }>;
export type RandomTabletopSetEvent = WebsocketMessage<'RandomTabletopSetEvent', { tabletop: string }>;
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

export type Actor = { type: 'PERSON'; userId: string } | { type: 'SERVER' };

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
  | RoundTimerSetEvent
  | EstimationCompletedEvent
  | DeckSetEvent
  | TabletopSetEvent
  | RandomTabletopSetEvent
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
