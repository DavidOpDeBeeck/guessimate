UPDATE lobby_view
SET data = jsonb_set(data::jsonb, '{configuration,tabletop}', jsonb_build_object('type', 'ONE', 'id', data::jsonb #> '{configuration,tabletop}'))::text;
