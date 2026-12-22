package app.dodb.guessimate.lobby.drivenadapter.lobbyview;

import app.dodb.guessimate.lobby.api.event.Emoji;
import app.dodb.guessimate.lobby.api.event.UserRole;

import java.time.Instant;
import java.util.Optional;

public record UserData(
    String userId,
    String username,
    String estimate,
    Instant votedAt,
    Emoji reaction,
    UserRole role,
    String cardBack
) {

    public UserData(String userId, String username, String cardBack) {
        this(userId, username, null, null, null, null, cardBack);
    }

    public Optional<String> getEstimate() {
        return Optional.ofNullable(estimate);
    }

    /**
     * Empty without an estimate, or for one from before the time was saved.
     */
    public Optional<Instant> getVotedAt() {
        return Optional.ofNullable(votedAt);
    }

    public Optional<Emoji> getReaction() {
        return Optional.ofNullable(reaction);
    }

    public Optional<UserRole> getRole() {
        return Optional.ofNullable(role);
    }

    /**
     * Empty for someone who connected before there were card backs to choose.
     */
    public Optional<String> getCardBack() {
        return Optional.ofNullable(cardBack);
    }

    public String getUserId() {
        return userId;
    }

    public String getUsername() {
        return username;
    }

    public UserData withUsername(String username) {
        return new UserData(userId, username, estimate, votedAt, reaction, role, cardBack);
    }

    public UserData withEstimate(String estimate, Instant votedAt) {
        return new UserData(userId, username, estimate, votedAt, reaction, role, cardBack);
    }

    public UserData withReaction(Emoji reaction) {
        return new UserData(userId, username, estimate, votedAt, reaction, role, cardBack);
    }

    public UserData withRole(UserRole role) {
        return new UserData(userId, username, estimate, votedAt, reaction, role, cardBack);
    }

    public UserData withCardBack(String cardBack) {
        return new UserData(userId, username, estimate, votedAt, reaction, role, cardBack);
    }
}
