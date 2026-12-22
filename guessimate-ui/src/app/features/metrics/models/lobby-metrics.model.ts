export interface LobbyMetrics {
  activeLobbies: number;
  connectedUsers: number;
  completedEstimations: number;
  /** The active ones where cards are still being picked. */
  choosingLobbies: number;
  /** The ones that played a round, by when they began. The last seven days are at the end. */
  newLobbiesPerWeek: number[];
}
