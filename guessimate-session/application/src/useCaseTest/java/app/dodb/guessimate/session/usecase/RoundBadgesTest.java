package app.dodb.guessimate.session.usecase;

import app.dodb.guessimate.session.api.EstimationInsight;
import app.dodb.guessimate.session.api.Turnout;
import app.dodb.guessimate.session.api.command.AddEstimationCommand;
import app.dodb.guessimate.session.api.event.SessionEvent;
import jakarta.inject.Inject;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.Arguments;
import org.junit.jupiter.params.provider.MethodSource;

import java.time.Instant;
import java.util.List;
import java.util.Set;
import java.util.stream.Stream;

import static app.dodb.guessimate.session.api.EstimationInsight.ALL_UNIQUE;
import static app.dodb.guessimate.session.api.EstimationInsight.BIG_ONE;
import static app.dodb.guessimate.session.api.EstimationInsight.CONSENSUS;
import static app.dodb.guessimate.session.api.EstimationInsight.CONSENSUS_HOT_STREAK;
import static app.dodb.guessimate.session.api.EstimationInsight.FREEBIE;
import static app.dodb.guessimate.session.api.EstimationInsight.FREQUENT_REVOTE;
import static app.dodb.guessimate.session.api.EstimationInsight.GOOD_START;
import static app.dodb.guessimate.session.api.EstimationInsight.HIGH_DISAGREEMENT;
import static app.dodb.guessimate.session.api.EstimationInsight.NEAR_CONSENSUS;
import static app.dodb.guessimate.session.api.EstimationInsight.NEIGHBOURS;
import static app.dodb.guessimate.session.api.EstimationInsight.ON_FIRE;
import static app.dodb.guessimate.session.api.EstimationInsight.OUTLIER_PRESENT;
import static app.dodb.guessimate.session.api.EstimationInsight.QUICK_DRAW;
import static app.dodb.guessimate.session.api.EstimationInsight.SOLO_VOTE;
import static app.dodb.guessimate.session.api.EstimationInsight.SPLIT_DECISION;
import static app.dodb.guessimate.session.api.EstimationInsight.TALKED_IT_OUT;
import static app.dodb.guessimate.session.api.SessionApiTestConstants.EVERYONE_AT_ONCE;
import static app.dodb.guessimate.session.api.SessionApiTestConstants.FIBONACCI;
import static app.dodb.guessimate.session.api.SessionApiTestConstants.NOON;
import static app.dodb.guessimate.session.api.SessionApiTestConstants.NOT_EVERYONE;
import static app.dodb.guessimate.session.api.SessionApiTestConstants.ROUND_1;
import static app.dodb.guessimate.session.api.SessionApiTestConstants.ROUND_2;
import static app.dodb.guessimate.session.api.SessionApiTestConstants.SESSION;
import static app.dodb.guessimate.session.api.SessionApiTestConstants.SESSION_CREATED;
import static app.dodb.guessimate.session.api.SessionApiTestConstants.roundAdded;
import static java.time.Duration.ofHours;
import static java.time.Duration.ofMillis;
import static java.time.Duration.ofMinutes;
import static java.time.Duration.ofSeconds;
import static java.util.stream.IntStream.rangeClosed;
import static org.junit.jupiter.params.provider.Arguments.argumentSet;

@UseCaseTest
class RoundBadgesTest {

    private static final Instant FIVE_MINUTES_AGO = NOON.minus(ofMinutes(5));

    @Inject
    private SessionFixture fixture;

    @ParameterizedTest
    @MethodSource
    void addEstimationCommand_firstRound_getsTheBadgesOfItsVotes(List<String> votes, Set<EstimationInsight> badges) {
        fixture.given(SESSION_CREATED)
            .when(NOON, revealed(votes, NOT_EVERYONE))
            .expectBadges(badges);
    }

    static Stream<Arguments> addEstimationCommand_firstRound_getsTheBadgesOfItsVotes() {
        return Stream.of(
            argumentSet("one vote", List.of("5"), Set.of(SOLO_VOTE, CONSENSUS)),
            argumentSet("one vote on the lowest card", List.of("0"), Set.of(SOLO_VOTE, CONSENSUS)),
            argumentSet("one vote on the highest card", List.of("13"), Set.of(SOLO_VOTE, CONSENSUS)),

            argumentSet("everyone agrees", List.of("5", "5"), Set.of(CONSENSUS, GOOD_START)),
            argumentSet("everyone agrees on the lowest card", List.of("0", "0"), Set.of(CONSENSUS, GOOD_START, FREEBIE)),
            argumentSet("everyone agrees on the highest card", List.of("13", "13"), Set.of(CONSENSUS, GOOD_START, BIG_ONE)),

            argumentSet("half on the highest card", List.of("8", "13"), Set.of()),
            argumentSet("most on the highest card", List.of("8", "13", "13"), Set.of(BIG_ONE, NEIGHBOURS)),
            argumentSet("most on the lowest card", List.of("0", "0", "0.5"), Set.of(NEIGHBOURS)),

            argumentSet("two people, one card apart", List.of("3", "5"), Set.of()),
            argumentSet("three people, one card apart", List.of("3", "3", "5"), Set.of(NEIGHBOURS)),
            argumentSet("three people, two cards apart", List.of("3", "3", "8"), Set.of()),

            argumentSet("two people, all different cards", List.of("1", "5"), Set.of()),
            argumentSet("three people, all different cards", List.of("2", "3", "5"), Set.of(ALL_UNIQUE)),
            argumentSet("four people, all different cards", List.of("1", "3", "5", "8"), Set.of(ALL_UNIQUE)),

            argumentSet("three of four agree", List.of("3", "3", "3", "5"), Set.of(NEAR_CONSENSUS, NEIGHBOURS)),
            argumentSet("three against two", List.of("3", "3", "3", "5", "5"), Set.of(SPLIT_DECISION, NEIGHBOURS)),
            argumentSet("one of four is two cards away", List.of("3", "3", "3", "8"), Set.of(NEAR_CONSENSUS, OUTLIER_PRESENT)),
            argumentSet("three of four on the highest card", List.of("1", "13", "13", "13"), Set.of(NEAR_CONSENSUS, OUTLIER_PRESENT, BIG_ONE)),

            argumentSet("two against two, one card apart", List.of("5", "5", "8", "8"), Set.of(SPLIT_DECISION, NEIGHBOURS)),
            argumentSet("two agree, one card on each side", List.of("3", "5", "5", "8"), Set.of(SPLIT_DECISION)),
            argumentSet("exactly 70% on two cards", List.of("3", "3", "3", "3", "5", "5", "5", "8", "8", "13"), Set.of(SPLIT_DECISION, OUTLIER_PRESENT)),
            argumentSet("two against two, two cards apart", List.of("3", "3", "8", "8"), Set.of(SPLIT_DECISION, HIGH_DISAGREEMENT)),
            argumentSet("three groups of two", List.of("3", "3", "5", "5", "8", "8"), Set.of(HIGH_DISAGREEMENT)),
            argumentSet("four against two, two cards apart", List.of("2", "2", "2", "2", "5", "5"), Set.of(HIGH_DISAGREEMENT)),
            argumentSet("two against two, one in between", List.of("1", "1", "3", "8", "8"), Set.of(SPLIT_DECISION, HIGH_DISAGREEMENT, OUTLIER_PRESENT))
        );
    }

    @ParameterizedTest
    @MethodSource
    void addEstimationCommand_votingTime_decidesOnQuickDraw(List<String> votes, Turnout turnout, Set<EstimationInsight> badges) {
        fixture.given(SESSION_CREATED)
            .when(NOON, revealed(votes, turnout))
            .expectBadges(badges);
    }

    static Stream<Arguments> addEstimationCommand_votingTime_decidesOnQuickDraw() {
        return Stream.of(
            argumentSet("after exactly three seconds", List.of("2", "3", "5"), new Turnout.Everyone(ofSeconds(3)), Set.of(ALL_UNIQUE, QUICK_DRAW)),
            argumentSet("after just over three seconds", List.of("2", "3", "5"), new Turnout.Everyone(ofMillis(3001)), Set.of(ALL_UNIQUE)),
            argumentSet("not everyone voted", List.of("2", "3", "5"), NOT_EVERYONE, Set.of(ALL_UNIQUE)),
            argumentSet("only two people", List.of("3", "5"), EVERYONE_AT_ONCE, Set.of())
        );
    }

    @Test
    void addEstimationCommand_sameVotesAsLastRound_isAFrequentRevote() {
        fixture.given(roundAdded(ROUND_1, FIVE_MINUTES_AGO, "3", "5"))
            .when(NOON, revealed("5", "3"))
            .expectBadges(FREQUENT_REVOTE);
    }

    @Test
    void addEstimationCommand_sameVotesAsTheRoundBeforeLast_isNoFrequentRevote() {
        fixture.given(
                roundAdded(ROUND_1, FIVE_MINUTES_AGO.minusSeconds(1), "3", "5"),
                roundAdded(ROUND_2, FIVE_MINUTES_AGO, "2", "5"))
            .when(NOON, revealed("3", "5"))
            .expectBadges();
    }

    @Test
    void addEstimationCommand_thirdAgreementInARow_isAHotStreak() {
        fixture.given(agreements(2))
            .when(NOON, revealed("5", "5"))
            .expectBadges(CONSENSUS, CONSENSUS_HOT_STREAK);
    }

    @Test
    void addEstimationCommand_secondAgreementInARow_isNoHotStreakYet() {
        fixture.given(agreements(1))
            .when(NOON, revealed("5", "5"))
            .expectBadges(CONSENSUS);
    }

    @Test
    void addEstimationCommand_soloVoteInBetween_breaksTheHotStreak() {
        fixture.given(
                roundAdded(ROUND_1, FIVE_MINUTES_AGO.minusSeconds(1), "8", "8"),
                roundAdded(ROUND_2, FIVE_MINUTES_AGO, "8"))
            .when(NOON, revealed("5", "5"))
            .expectBadges(CONSENSUS);
    }

    @Test
    void addEstimationCommand_fourthAgreementInARow_isNotOnFireYet() {
        fixture.given(agreements(3))
            .when(NOON, revealed("5", "5"))
            .expectBadges(CONSENSUS, CONSENSUS_HOT_STREAK);
    }

    @Test
    void addEstimationCommand_fifthAgreementInARow_isOnFire() {
        fixture.given(agreements(4))
            .when(NOON, revealed("5", "5"))
            .expectBadges(CONSENSUS, CONSENSUS_HOT_STREAK, ON_FIRE);
    }

    @Test
    void addEstimationCommand_agreementAfterFourHours_isAGoodStart() {
        fixture.given(roundAdded(ROUND_1, NOON.minus(ofHours(4)), "3", "5"))
            .when(NOON, revealed("5", "5"))
            .expectBadges(CONSENSUS, GOOD_START);
    }

    @Test
    void addEstimationCommand_agreementWithinFourHours_isNoGoodStart() {
        fixture.given(roundAdded(ROUND_1, NOON.minus(ofHours(4)).plusSeconds(1), "3", "5"))
            .when(NOON, revealed("5", "5"))
            .expectBadges(CONSENSUS);
    }

    @Test
    void addEstimationCommand_agreementAfterRoundFarApart_isTalkedItOut() {
        fixture.given(roundAdded(ROUND_1, NOON.minus(ofMinutes(30)), "2", "8"))
            .when(NOON, revealed("5", "5"))
            .expectBadges(CONSENSUS, TALKED_IT_OUT);
    }

    @Test
    void addEstimationCommand_agreementLongAfterRoundFarApart_isNotTalkedItOut() {
        fixture.given(roundAdded(ROUND_1, NOON.minus(ofMinutes(30)).minusSeconds(1), "2", "8"))
            .when(NOON, revealed("5", "5"))
            .expectBadges(CONSENSUS);
    }

    @Test
    void addEstimationCommand_agreementAfterRoundCloseTogether_isNotTalkedItOut() {
        fixture.given(roundAdded(ROUND_1, FIVE_MINUTES_AGO, "3", "8"))
            .when(NOON, revealed("5", "5"))
            .expectBadges(CONSENSUS);
    }

    @Test
    void addEstimationCommand_noAgreementAfterRoundFarApart_isNotTalkedItOut() {
        fixture.given(roundAdded(ROUND_1, FIVE_MINUTES_AGO, "2", "8"))
            .when(NOON, revealed("3", "5"))
            .expectBadges();
    }

    private static SessionEvent[] agreements(int count) {
        return rangeClosed(1, count)
            .mapToObj(minutes -> roundAdded(minutes + "-minutes-ago", NOON.minus(ofMinutes(minutes)), "8", "8"))
            .toArray(SessionEvent[]::new);
    }

    private static AddEstimationCommand revealed(String... votes) {
        return revealed(List.of(votes), NOT_EVERYONE);
    }

    private static AddEstimationCommand revealed(List<String> votes, Turnout turnout) {
        return new AddEstimationCommand(SESSION, FIBONACCI, votes, turnout);
    }
}
