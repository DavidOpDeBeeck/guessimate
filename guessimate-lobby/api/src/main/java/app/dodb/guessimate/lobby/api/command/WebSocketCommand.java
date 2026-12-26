package app.dodb.guessimate.lobby.api.command;

public sealed interface WebSocketCommand
    permits SetUsernameCommand,
    SetCardBackCommand,
    SetEstimateCommand,
    ClearEstimateCommand,
    StartEstimationCommand,
    CompleteEstimationCommand,
    SetUserRoleCommand,
    SetDeckCommand,
    SetTabletopCommand,
    SetRandomTabletopCommand,
    SetAutoRevealCommand,
    SetTimerDurationCommand,
    SetReactionsEnabledCommand,
    SetTrickThrowsCommand,
    SetReactionCommand,
    SetAutoJoinCommand {
}
