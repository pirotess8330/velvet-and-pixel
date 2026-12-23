-- Owner-only operational checks. No customer/inquiry records or credentials.
CREATE TABLE studio_readiness_checks (
 id TEXT PRIMARY KEY,
 kind TEXT NOT NULL CHECK(kind IN ('database','email','turnstile')),
 state TEXT NOT NULL CHECK(state IN ('running','passed','failed','unknown')),
 actor TEXT NOT NULL,
 created_at TEXT NOT NULL,
 updated_at TEXT NOT NULL,
 send_slot INTEGER,
 provider_message_id TEXT,
 failure_code TEXT,
 receipt_confirmed_at TEXT,
 receipt_confirmed_by TEXT,
 UNIQUE(kind,send_slot)
);
