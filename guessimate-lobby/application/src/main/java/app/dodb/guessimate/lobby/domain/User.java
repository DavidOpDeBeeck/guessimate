package app.dodb.guessimate.lobby.domain;

import app.dodb.guessimate.lobby.api.event.Emoji;
import app.dodb.guessimate.lobby.api.event.UserRole;

import java.time.Instant;
import java.util.Objects;
import java.util.Optional;

import static app.dodb.guessimate.lobby.api.event.UserRole.ESTIMATOR;
import static app.dodb.guessimate.lobby.api.event.UserRole.OBSERVER;
import static java.util.Objects.requireNonNull;
import static java.util.Optional.ofNullable;

public class User {

    private final UserId userId;
    private String username;
    private String estimate;
    private Instant votedAt;
    private Emoji reaction;
    private UserRole role;
    private String cardBack;

    public User(UserId userId, String username, String cardBack) {
        this.userId = requireNonNull(userId);
        this.username = requireNonNull(username);
        this.cardBack = cardBack;
    }

    public User(UserId userId, String username, String estimate, Instant votedAt, Emoji reaction, UserRole role, String cardBack) {
        this(userId, username, cardBack);
        this.estimate = estimate;
        this.votedAt = votedAt;
        this.reaction = reaction;
        this.role = role;
    }

    public UserId userId() {
        return userId;
    }

    public String username() {
        return username;
    }

    public Optional<String> estimate() {
        return ofNullable(estimate);
    }

    /**
     * When they picked the card they have now. Empty without a card, or if they picked it before the time was saved.
     */
    public Optional<Instant> votedAt() {
        return ofNullable(votedAt);
    }

    public Optional<Emoji> reaction() {
        return ofNullable(reaction);
    }

    public Optional<UserRole> role() {
        return ofNullable(role);
    }

    /**
     * Empty for someone who connected before there were card backs to choose.
     */
    public Optional<String> cardBack() {
        return ofNullable(cardBack);
    }

    public void setCardBack(String cardBack) {
        this.cardBack = requireNonNull(cardBack);
    }

    public void setUsername(String username) {
        this.username = requireNonNull(username);
    }

    public void setEstimate(String estimate, Instant votedAt) {
        this.estimate = requireNonNull(estimate);
        this.votedAt = requireNonNull(votedAt);
    }

    public void setReaction(Emoji reaction) {
        this.reaction = requireNonNull(reaction);
    }

    public void setRole(UserRole role) {
        this.role = requireNonNull(role);
    }

    public void clearEstimate() {
        this.estimate = null;
        this.votedAt = null;
    }

    public void clearReaction() {
        this.reaction = null;
    }

    public boolean hasUserId(UserId userId) {
        return this.userId.equals(userId);
    }

    public boolean hasUsername(String username) {
        return this.username.equals(username);
    }

    public boolean hasCardBack(String cardBack) {
        return Objects.equals(this.cardBack, cardBack);
    }

    public boolean hasEstimate(String estimate) {
        return Objects.equals(this.estimate, estimate);
    }

    public boolean isEstimator() {
        return ESTIMATOR.equals(role);
    }

    public boolean isObserver() {
        return OBSERVER.equals(role);
    }

    public boolean hasReaction(Emoji reaction) {
        return Objects.equals(this.reaction, reaction);
    }
}
