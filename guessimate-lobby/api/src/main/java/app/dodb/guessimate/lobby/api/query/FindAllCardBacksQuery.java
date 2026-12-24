package app.dodb.guessimate.lobby.api.query;

import app.dodb.guessimate.lobby.api.cardback.CardBackTO;
import app.dodb.smd.api.query.Query;

import java.util.List;

public record FindAllCardBacksQuery() implements Query<List<CardBackTO>> {
}
