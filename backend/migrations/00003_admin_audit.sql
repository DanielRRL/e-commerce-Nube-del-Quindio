-- +goose Up
CREATE TABLE admin_audit_events (
    id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    admin_user_id UUID REFERENCES admin_users(id) ON DELETE SET NULL,
    action        TEXT NOT NULL,
    entity_type   TEXT NOT NULL,
    entity_id     UUID,
    metadata      JSONB NOT NULL DEFAULT '{}'::jsonb,
    created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX admin_audit_events_entity_idx
    ON admin_audit_events(entity_type, entity_id, created_at DESC);
CREATE INDEX admin_audit_events_admin_idx
    ON admin_audit_events(admin_user_id, created_at DESC);

-- +goose Down
DROP TABLE IF EXISTS admin_audit_events;
