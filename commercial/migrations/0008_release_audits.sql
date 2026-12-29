-- Private deployment/recovery metadata only; no customer answers or secrets.
CREATE TABLE studio_release_audits (
 id TEXT PRIMARY KEY,
 source_commit TEXT NOT NULL,
 checked_at TEXT NOT NULL,
 current_recovery_point INTEGER NOT NULL CHECK(current_recovery_point IN (0,1)),
 previous_day_recovery_point INTEGER NOT NULL CHECK(previous_day_recovery_point IN (0,1))
);
