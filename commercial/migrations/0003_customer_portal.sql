PRAGMA foreign_keys=ON;
CREATE TABLE studio_portal_memberships (
 project_id TEXT NOT NULL REFERENCES studio_projects(id), customer_id TEXT NOT NULL REFERENCES studio_customers(id),
 state TEXT NOT NULL CHECK(state IN ('active','revoked')), created_by TEXT NOT NULL, created_at INTEGER NOT NULL,
 PRIMARY KEY(project_id,customer_id)
);
CREATE TABLE studio_portal_tokens (
 digest TEXT PRIMARY KEY, customer_id TEXT NOT NULL REFERENCES studio_customers(id), project_id TEXT REFERENCES studio_projects(id),
 purpose TEXT NOT NULL CHECK(purpose IN ('invitation','signin')), created_by TEXT NOT NULL, created_at INTEGER NOT NULL,
 expires_at INTEGER NOT NULL, consumed_at INTEGER, revoked_at INTEGER, claim TEXT UNIQUE
);
CREATE TABLE studio_portal_sessions (
 digest TEXT PRIMARY KEY, customer_id TEXT NOT NULL REFERENCES studio_customers(id), created_at INTEGER NOT NULL,
 expires_at INTEGER NOT NULL, last_seen INTEGER NOT NULL, revoked_at INTEGER
);
CREATE INDEX studio_portal_sessions_customer ON studio_portal_sessions(customer_id);
CREATE TABLE studio_portal_questionnaires (
 project_id TEXT PRIMARY KEY REFERENCES studio_projects(id), schema_version INTEGER NOT NULL, revision INTEGER NOT NULL DEFAULT 0,
 answers TEXT NOT NULL DEFAULT '{}', state TEXT NOT NULL CHECK(state IN ('draft','submitted','revision-requested')),
 updated_at INTEGER NOT NULL, updated_by TEXT NOT NULL
);
CREATE TABLE studio_portal_submissions (
 id TEXT PRIMARY KEY, project_id TEXT NOT NULL REFERENCES studio_projects(id), schema_version INTEGER NOT NULL,
 revision INTEGER NOT NULL, answers TEXT NOT NULL, customer_id TEXT NOT NULL REFERENCES studio_customers(id), created_at INTEGER NOT NULL,
 UNIQUE(project_id,revision)
);
CREATE TABLE studio_portal_reviews (
 id TEXT PRIMARY KEY, submission_id TEXT NOT NULL REFERENCES studio_portal_submissions(id),
 decision TEXT NOT NULL CHECK(decision IN ('reviewed','revision-requested')), customer_message TEXT NOT NULL,
 internal_note TEXT NOT NULL, author TEXT NOT NULL, created_at INTEGER NOT NULL
);
CREATE TABLE studio_portal_assets (
 id TEXT PRIMARY KEY, project_id TEXT NOT NULL REFERENCES studio_projects(id), customer_id TEXT NOT NULL REFERENCES studio_customers(id),
 object_key TEXT NOT NULL UNIQUE, digest TEXT NOT NULL, filename TEXT NOT NULL, category TEXT NOT NULL,
 media_type TEXT NOT NULL, size INTEGER NOT NULL, state TEXT NOT NULL CHECK(state IN ('uploading','quarantined','approved','rejected')),
 created_at INTEGER NOT NULL, reviewed_by TEXT, reviewed_at INTEGER, review_note TEXT,
 UNIQUE(project_id,digest)
);
CREATE TABLE studio_portal_checklist (
 project_id TEXT NOT NULL REFERENCES studio_projects(id), item TEXT NOT NULL,
 state TEXT NOT NULL CHECK(state IN ('pending','complete','waived')), evidence TEXT NOT NULL DEFAULT '',
 author TEXT NOT NULL, updated_at INTEGER NOT NULL, PRIMARY KEY(project_id,item)
);
CREATE TABLE studio_portal_events (
 id TEXT PRIMARY KEY, project_id TEXT REFERENCES studio_projects(id), customer_id TEXT REFERENCES studio_customers(id),
 kind TEXT NOT NULL, actor TEXT NOT NULL, detail TEXT NOT NULL, created_at INTEGER NOT NULL
);
CREATE TABLE studio_portal_activity (
 project_id TEXT PRIMARY KEY REFERENCES studio_projects(id), last_customer_activity INTEGER NOT NULL
);
CREATE TRIGGER studio_portal_submission_no_update BEFORE UPDATE ON studio_portal_submissions BEGIN
 SELECT RAISE(ABORT,'Submitted questionnaire snapshots are immutable.');
END;
CREATE TRIGGER studio_portal_submission_no_delete BEFORE DELETE ON studio_portal_submissions BEGIN
 SELECT RAISE(ABORT,'Use the approved privacy retention/redaction procedure for submitted records.');
END;
CREATE TRIGGER studio_portal_asset_project_quota BEFORE INSERT ON studio_portal_assets
WHEN (SELECT count(*) FROM studio_portal_assets WHERE project_id=NEW.project_id)>=100
 OR (SELECT coalesce(sum(size),0) FROM studio_portal_assets WHERE project_id=NEW.project_id)+NEW.size>209715200
BEGIN SELECT RAISE(ABORT,'Project upload allowance reached.'); END;
