import {Trick, LobbyConfiguration} from '../app/features/session/models/session.model';
import type {InventedServer} from './server';

/** Someone at the table, with the card they've already thrown. */
export type Person = { name: string; watches?: boolean; card?: string; trick?: Trick; cardBack?: string };

/** The invented table as it is at the start, and what happens then. */
export type Scene = {
  /** What there is to see or do. */
  note?: string;
  /** Where the app opens: the table. `/` is the start page, and `/table/settings` a screen over the table. */
  path?: string;
  /** Everyone else, and you if you're not just someone without a card. */
  people?: Person[];
  you?: Partial<Person>;
  /** False: the join screen is still in front of the table. */
  joined?: boolean;
  /** The cards already lie face up. */
  revealed?: boolean;
  /** Earlier rounds, the newest first, each with its votes. */
  history?: string[][];
  configuration?: Partial<LobbyConfiguration>;
  /** How long the server takes to answer when the session opens. Only when you haven't joined. */
  slowness?: number;
  /** Runs again with every replay. */
  play?: (table: InventedServer) => Promise<void>;
};

export type Option = { id: string; note: string };
/** `scenes`: only these, when the others don't matter for this question. */
export type Round = { title: string; recommended: string; options: Option[]; scenes?: string[] };
export type Prototype = { title: string; scenes: Record<string, Scene>; rounds: Round[] };
