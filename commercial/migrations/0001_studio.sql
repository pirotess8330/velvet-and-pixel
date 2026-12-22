PRAGMA foreign_keys = ON;
CREATE TABLE studio_customers (id TEXT PRIMARY KEY, email TEXT NOT NULL UNIQUE, name TEXT NOT NULL, business_name TEXT NOT NULL DEFAULT '', created_at TEXT NOT NULL);
CREATE TABLE studio_inquiries (id TEXT PRIMARY KEY, request_id TEXT NOT NULL UNIQUE, customer_id TEXT NOT NULL REFERENCES studio_customers(id), payload TEXT NOT NULL, estimate TEXT, status TEXT NOT NULL DEFAULT 'new' CHECK(status IN ('new','reviewing','awaiting-customer','quoted-preliminary','closed')), created_at TEXT NOT NULL, updated_at TEXT NOT NULL);
CREATE INDEX studio_inquiries_created ON studio_inquiries(created_at DESC);
CREATE TABLE studio_notes (id TEXT PRIMARY KEY, inquiry_id TEXT NOT NULL REFERENCES studio_inquiries(id), author TEXT NOT NULL, body TEXT NOT NULL, created_at TEXT NOT NULL);
CREATE TABLE studio_preliminary_quotes (id TEXT PRIMARY KEY, inquiry_id TEXT NOT NULL REFERENCES studio_inquiries(id), author TEXT NOT NULL, selections TEXT NOT NULL, estimate TEXT NOT NULL, created_at TEXT NOT NULL);
CREATE TABLE studio_catalog_drafts (id TEXT PRIMARY KEY, author TEXT NOT NULL, catalogue TEXT NOT NULL, created_at TEXT NOT NULL);
CREATE TABLE studio_rate_limits (key TEXT PRIMARY KEY, count INTEGER NOT NULL, expires_at INTEGER NOT NULL);
CREATE TABLE studio_outbox (id TEXT PRIMARY KEY, inquiry_id TEXT NOT NULL UNIQUE REFERENCES studio_inquiries(id), state TEXT NOT NULL DEFAULT 'pending' CHECK(state IN ('pending','sending','sent','failed')), attempts INTEGER NOT NULL DEFAULT 0, lease_until INTEGER NOT NULL DEFAULT 0, updated_at TEXT NOT NULL);
