PRAGMA foreign_keys=ON;
CREATE TABLE studio_catalog_snapshots (
 hash TEXT PRIMARY KEY, revision TEXT NOT NULL, content TEXT NOT NULL, captured_at INTEGER NOT NULL
);
CREATE TABLE studio_proposal_drafts (
 project_id TEXT PRIMARY KEY REFERENCES studio_projects(id), revision INTEGER NOT NULL,
 content TEXT NOT NULL, pricing TEXT NOT NULL, catalog_hash TEXT NOT NULL REFERENCES studio_catalog_snapshots(hash),
 share_claim TEXT UNIQUE, updated_by TEXT NOT NULL, updated_at INTEGER NOT NULL
);
CREATE TABLE studio_proposal_versions (
 id TEXT PRIMARY KEY, project_id TEXT NOT NULL REFERENCES studio_projects(id), draft_revision INTEGER NOT NULL,
 snapshot TEXT NOT NULL, internal_context TEXT NOT NULL, catalog_hash TEXT NOT NULL REFERENCES studio_catalog_snapshots(hash),
 created_by TEXT NOT NULL, created_at INTEGER NOT NULL, UNIQUE(project_id,draft_revision)
);
CREATE TABLE studio_proposal_publications (
 version_id TEXT PRIMARY KEY REFERENCES studio_proposal_versions(id), state TEXT NOT NULL CHECK(state IN ('shared','withdrawn')),
 published_at INTEGER NOT NULL, published_by TEXT NOT NULL, withdrawn_at INTEGER, withdrawal_reason TEXT
);
CREATE TABLE studio_proposal_responses (
 id TEXT PRIMARY KEY, version_id TEXT NOT NULL REFERENCES studio_proposal_versions(id), customer_id TEXT NOT NULL REFERENCES studio_customers(id),
 request_id TEXT NOT NULL, action TEXT NOT NULL CHECK(action IN ('questions','request-changes','ready-to-discuss')),
 message TEXT NOT NULL, created_at INTEGER NOT NULL, UNIQUE(version_id,customer_id,request_id)
);
CREATE TABLE studio_document_template_versions (
 id TEXT PRIMARY KEY, template_id TEXT NOT NULL, version TEXT NOT NULL, master_revision TEXT NOT NULL,
 content TEXT NOT NULL, content_hash TEXT NOT NULL, imported_by TEXT NOT NULL, imported_at INTEGER NOT NULL,
 UNIQUE(template_id,version)
);
CREATE TABLE studio_document_artifact_requests (
 id TEXT PRIMARY KEY, project_id TEXT NOT NULL REFERENCES studio_projects(id), proposal_version_id TEXT REFERENCES studio_proposal_versions(id),
 kind TEXT NOT NULL, template_version_id TEXT REFERENCES studio_document_template_versions(id), record_fingerprint TEXT NOT NULL UNIQUE,
 state TEXT NOT NULL CHECK(state IN ('blocked','ready','rendered')), blockers TEXT NOT NULL,
 object_key TEXT UNIQUE, content_hash TEXT, created_by TEXT NOT NULL, created_at INTEGER NOT NULL
);
CREATE TRIGGER studio_catalog_snapshot_no_update BEFORE UPDATE ON studio_catalog_snapshots BEGIN SELECT RAISE(ABORT,'Catalog snapshots are immutable.'); END;
CREATE TRIGGER studio_catalog_snapshot_no_delete BEFORE DELETE ON studio_catalog_snapshots BEGIN SELECT RAISE(ABORT,'Use approved retention procedures for historical catalog snapshots.'); END;
CREATE TRIGGER studio_proposal_version_no_update BEFORE UPDATE ON studio_proposal_versions BEGIN SELECT RAISE(ABORT,'Proposal versions and historical pricing are immutable.'); END;
CREATE TRIGGER studio_proposal_version_no_delete BEFORE DELETE ON studio_proposal_versions BEGIN SELECT RAISE(ABORT,'Use approved retention procedures for shared records.'); END;
CREATE TRIGGER studio_proposal_response_no_update BEFORE UPDATE ON studio_proposal_responses BEGIN SELECT RAISE(ABORT,'Customer responses are append-only.'); END;
CREATE TRIGGER studio_template_version_no_update BEFORE UPDATE ON studio_document_template_versions BEGIN SELECT RAISE(ABORT,'Template versions are immutable.'); END;
