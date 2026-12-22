package app.dodb.guessimate.session.domain;

import app.dodb.guessimate.session.domain.deck.Deck;

import java.time.Duration;
import java.time.Instant;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;

import static java.util.Objects.requireNonNull;
import static java.util.Optional.ofNullable;
import static java.util.function.Function.identity;
import static java.util.stream.Collectors.counting;
import static java.util.stream.Collectors.groupingBy;

public class Estimation {

    private final EstimationId estimationId;
    private final Instant timestamp;
    private final List<Estimate> estimates;
    private final Deck deck;
    private final Duration votingTime;

    public Estimation(EstimationId estimationId, Instant timestamp, List<Estimate> estimates, Deck deck) {
        this(estimationId, timestamp, estimates, deck, null);
    }

    public Estimation(EstimationId estimationId, Instant timestamp, List<Estimate> estimates, Deck deck, Duration votingTime) {
        this.estimationId = requireNonNull(estimationId);
        this.timestamp = requireNonNull(timestamp);
        this.estimates = requireNonNull(estimates);
        this.deck = requireNonNull(deck);
        this.votingTime = votingTime;
    }

    public boolean isConsensus() {
        long uniqueEstimates = estimates.stream()
            .distinct()
            .count();
        return uniqueEstimates == 1;
    }

    /**
     * Everyone picked the same card, and there was someone to agree with.
     */
    public boolean isAgreement() {
        return estimates.size() > 1 && isConsensus();
    }

    /**
     * How many steps in the deck between the lowest and the highest vote.
     */
    public int spread() {
        var deckIndexes = deckIndexByEstimate().values().stream()
            .mapToInt(Integer::intValue)
            .summaryStatistics();
        return deckIndexes.getMax() - deckIndexes.getMin();
    }

    public EstimationId getEstimationId() {
        return estimationId;
    }

    public Instant getTimestamp() {
        return timestamp;
    }

    public List<Estimate> getEstimates() {
        return estimates;
    }

    public Deck getDeck() {
        return deck;
    }

    /**
     * The time between the first and the last vote. Only known while the round is being added, and if everyone voted.
     */
    public Optional<Duration> getVotingTime() {
        return ofNullable(votingTime);
    }

    public Map<Estimate, Integer> deckIndexByEstimate() {
        var deckIndexByEstimate = new LinkedHashMap<Estimate, Integer>();
        for (Estimate estimate : estimates) {
            deckIndexByEstimate.putIfAbsent(estimate, deck.indexOf(estimate));
        }
        return deckIndexByEstimate;
    }

    public Map<Estimate, Long> votesByEstimate() {
        return estimates.stream()
            .collect(groupingBy(identity(), LinkedHashMap::new, counting()));
    }
}
