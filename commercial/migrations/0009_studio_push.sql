-- Owner devices only. Endpoint and browser keys are encrypted in subscription.
CREATE TABLE studio_push_devices (
 id TEXT PRIMARY KEY,
 owner_email TEXT NOT NULL,
 subscription TEXT NOT NULL,
 created_at TEXT NOT NULL,
 accepted_at TEXT,
 last_test_at TEXT
);
CREATE TABLE studio_push_jobs (
 id TEXT PRIMARY KEY,
 device_id TEXT NOT NULL REFERENCES studio_push_devices(id) ON DELETE CASCADE,
 inquiry_id TEXT REFERENCES studio_inquiries(id) ON DELETE CASCADE,
 status TEXT NOT NULL DEFAULT 'pending' CHECK(status IN ('pending','sending','sent','failed')),
 attempts INTEGER NOT NULL DEFAULT 0,
 next_at INTEGER NOT NULL,
 lease_token TEXT,
 lease_until INTEGER NOT NULL DEFAULT 0,
 created_at INTEGER NOT NULL,
 failure_code TEXT,
 UNIQUE(device_id,inquiry_id)
);
CREATE INDEX studio_push_due ON studio_push_jobs(status,next_at,lease_until);
