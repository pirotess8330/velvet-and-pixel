PRAGMA foreign_keys = ON;
CREATE TABLE studio_businesses (
 id TEXT PRIMARY KEY, customer_id TEXT REFERENCES studio_customers(id), legal_name TEXT NOT NULL DEFAULT '',
 profile TEXT NOT NULL, version INTEGER NOT NULL DEFAULT 1, updated_by TEXT NOT NULL, created_at TEXT NOT NULL, updated_at TEXT NOT NULL
);
CREATE TABLE studio_projects (
 id TEXT PRIMARY KEY, business_id TEXT NOT NULL REFERENCES studio_businesses(id), profile TEXT NOT NULL,
 version INTEGER NOT NULL DEFAULT 1, updated_by TEXT NOT NULL, created_at TEXT NOT NULL, updated_at TEXT NOT NULL
);
CREATE TABLE studio_record_history (
 id INTEGER PRIMARY KEY AUTOINCREMENT, record_kind TEXT NOT NULL, record_id TEXT NOT NULL,
 version INTEGER NOT NULL, profile TEXT NOT NULL, author TEXT NOT NULL, recorded_at TEXT NOT NULL
);
CREATE TRIGGER studio_business_created AFTER INSERT ON studio_businesses BEGIN
 INSERT INTO studio_record_history(record_kind,record_id,version,profile,author,recorded_at) VALUES('business',NEW.id,NEW.version,NEW.profile,NEW.updated_by,NEW.updated_at);
END;
CREATE TRIGGER studio_business_changed AFTER UPDATE ON studio_businesses BEGIN
 INSERT INTO studio_record_history(record_kind,record_id,version,profile,author,recorded_at) VALUES('business',NEW.id,NEW.version,NEW.profile,NEW.updated_by,NEW.updated_at);
END;
CREATE TRIGGER studio_project_created AFTER INSERT ON studio_projects BEGIN
 INSERT INTO studio_record_history(record_kind,record_id,version,profile,author,recorded_at) VALUES('project',NEW.id,NEW.version,NEW.profile,NEW.updated_by,NEW.updated_at);
END;
CREATE TRIGGER studio_project_changed AFTER UPDATE ON studio_projects BEGIN
 INSERT INTO studio_record_history(record_kind,record_id,version,profile,author,recorded_at) VALUES('project',NEW.id,NEW.version,NEW.profile,NEW.updated_by,NEW.updated_at);
END;
CREATE TABLE studio_eligibility_reviews (
 id TEXT PRIMARY KEY, business_id TEXT NOT NULL REFERENCES studio_businesses(id), customer_id TEXT REFERENCES studio_customers(id),
 profession_id TEXT NOT NULL, location TEXT NOT NULL, state TEXT NOT NULL CHECK(state IN ('pending-review','approved','not-eligible','requires-updated-verification')),
 verification_method TEXT NOT NULL, verified_at TEXT, approved_by TEXT, quote_id TEXT REFERENCES studio_preliminary_quotes(id),
 notes TEXT NOT NULL DEFAULT '', reviewed_by TEXT NOT NULL, created_at TEXT NOT NULL
);
CREATE TRIGGER studio_eligibility_immutable_update BEFORE UPDATE ON studio_eligibility_reviews BEGIN SELECT RAISE(ABORT,'Append a new eligibility review; history is immutable.'); END;
CREATE TRIGGER studio_eligibility_immutable_delete BEFORE DELETE ON studio_eligibility_reviews BEGIN SELECT RAISE(ABORT,'Eligibility review history is retained.'); END;
