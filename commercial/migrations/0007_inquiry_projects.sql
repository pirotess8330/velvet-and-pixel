-- A private, one-to-one handoff from an inquiry to its preparation project.
-- No public submission, invitation, payment or notification is enabled.
CREATE TABLE studio_inquiry_projects (
 inquiry_id TEXT PRIMARY KEY REFERENCES studio_inquiries(id),
 project_id TEXT NOT NULL UNIQUE REFERENCES studio_projects(id),
 created_by TEXT NOT NULL,
 created_at TEXT NOT NULL
);
