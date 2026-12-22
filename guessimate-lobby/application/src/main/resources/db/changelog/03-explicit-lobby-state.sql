-- The browsers that were connected are gone once the server starts again. Who is still listed only waits to be signed off,
-- so their seat, vote and reaction don't matter any more.
UPDATE lobby_view
SET data = jsonb_build_object(
    'configuration', jsonb_build_object(
        'deck', old.lobby -> 'deck',
        'tabletop', COALESCE(old.lobby ->> 'tabletop', 'plain'),
        'autoReveal', old.lobby -> 'autoReveal',
        'autoJoin', COALESCE(old.lobby ->> 'autoJoinRole', 'DISABLED'),
        'timerDuration', old.lobby -> 'timerDuration',
        'reactionsEnabled', old.lobby -> 'reactionsEnabled',
        'trickThrows', COALESCE((old.lobby ->> 'trickThrows')::boolean, TRUE)
    ),
    'round', CASE
        WHEN old.lobby ->> 'status' = 'ESTIMATION_COMPLETED' THEN jsonb_build_object(
            'type', 'REVEALED',
            'estimationId', old.lobby -> 'previousEstimationId'
        )
        ELSE jsonb_build_object(
            'type', 'VOTING',
            'timer', CASE
                WHEN old.lobby ->> 'timerExpiresAt' IS NULL THEN jsonb_build_object('type', 'OFF')
                ELSE jsonb_build_object('type', 'RUNNING', 'expiresAt', old.lobby -> 'timerExpiresAt')
            END,
            'countdown', jsonb_build_object('type', 'NOT_STARTED')
        )
    END,
    'users', (
        SELECT COALESCE(jsonb_agg(jsonb_build_object(
            'userId', users.value -> 'userId',
            'username', users.value -> 'username',
            'cardBack', COALESCE(users.value ->> 'cardBack', 'classic'),
            'seat', jsonb_build_object('type', 'UNDECIDED'),
            'reaction', jsonb_build_object('type', 'NONE')
        ) ORDER BY users.position), '[]')
        FROM jsonb_array_elements(old.lobby -> 'users') WITH ORDINALITY AS users(value, position)
    )
)::text
FROM (SELECT session_id, data::jsonb AS lobby FROM lobby_view) AS old
WHERE old.session_id = lobby_view.session_id;
