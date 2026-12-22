-- Additive notification evidence; no inquiry or customer records are rewritten.
ALTER TABLE studio_outbox ADD COLUMN provider_message_id TEXT;
ALTER TABLE studio_outbox ADD COLUMN failure_code TEXT;
