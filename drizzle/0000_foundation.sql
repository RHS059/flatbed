CREATE TABLE users(id TEXT PRIMARY KEY, email TEXT NOT NULL UNIQUE, name TEXT NOT NULL, suspended INTEGER NOT NULL DEFAULT 0);
--> statement-breakpoint
CREATE TABLE signup_allowlist(email TEXT PRIMARY KEY);
--> statement-breakpoint
CREATE TABLE projects(id TEXT PRIMARY KEY, owner_id TEXT NOT NULL REFERENCES users(id), name TEXT NOT NULL, revision INTEGER NOT NULL DEFAULT 1, updated_at INTEGER NOT NULL, deleted_at INTEGER);
--> statement-breakpoint
CREATE TABLE members(project_id TEXT NOT NULL REFERENCES projects(id), email TEXT NOT NULL, role TEXT NOT NULL CHECK(role IN ('collaborator','viewer')), PRIMARY KEY(project_id,email));
--> statement-breakpoint
CREATE INDEX members_email ON members(email,project_id);
--> statement-breakpoint
CREATE TABLE pages(id TEXT PRIMARY KEY, project_id TEXT NOT NULL REFERENCES projects(id), name TEXT NOT NULL, position INTEGER NOT NULL, layout TEXT NOT NULL DEFAULT 'column', deleted_at INTEGER);
--> statement-breakpoint
CREATE INDEX pages_project ON pages(project_id,position);
--> statement-breakpoint
CREATE TABLE artboards(id TEXT PRIMARY KEY, page_id TEXT NOT NULL REFERENCES pages(id), name TEXT NOT NULL, key TEXT, color TEXT NOT NULL DEFAULT 'slate', description TEXT NOT NULL DEFAULT '', position INTEGER NOT NULL, deleted_at INTEGER, UNIQUE(page_id,key));
--> statement-breakpoint
CREATE TABLE components(id TEXT PRIMARY KEY, artboard_id TEXT NOT NULL REFERENCES artboards(id), name TEXT NOT NULL, key TEXT, type TEXT NOT NULL CHECK(type IN ('note','html','image')), description TEXT NOT NULL, width INTEGER NOT NULL, height INTEGER NOT NULL, position INTEGER NOT NULL, revision INTEGER NOT NULL, source TEXT NOT NULL, deleted_at INTEGER, UNIQUE(artboard_id,key));
--> statement-breakpoint
CREATE TABLE revisions(component_id TEXT NOT NULL REFERENCES components(id), revision INTEGER NOT NULL, source TEXT NOT NULL, note TEXT, actor_id TEXT NOT NULL REFERENCES users(id), created_at INTEGER NOT NULL, PRIMARY KEY(component_id,revision));
--> statement-breakpoint
CREATE TABLE events(id TEXT PRIMARY KEY, project_id TEXT NOT NULL REFERENCES projects(id), actor_id TEXT NOT NULL REFERENCES users(id), kind TEXT NOT NULL, item_id TEXT, note TEXT, created_at INTEGER NOT NULL);
--> statement-breakpoint
CREATE INDEX events_latest ON events(project_id,created_at DESC);
