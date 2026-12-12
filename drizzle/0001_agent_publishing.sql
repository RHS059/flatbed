CREATE TABLE connections(id TEXT PRIMARY KEY,user_id TEXT NOT NULL REFERENCES users(id),project_id TEXT NOT NULL REFERENCES projects(id),name TEXT NOT NULL,scope TEXT NOT NULL CHECK(scope IN ('read','write')),digest TEXT NOT NULL UNIQUE,created_at INTEGER NOT NULL,expires_at INTEGER NOT NULL,revoked_at INTEGER);
--> statement-breakpoint
CREATE INDEX connections_owner ON connections(user_id,created_at DESC);
--> statement-breakpoint
CREATE TABLE connection_windows(connection_id TEXT PRIMARY KEY REFERENCES connections(id), minute INTEGER NOT NULL, calls INTEGER NOT NULL);
--> statement-breakpoint
ALTER TABLE components ADD COLUMN writer_id TEXT REFERENCES users(id);
--> statement-breakpoint
ALTER TABLE components ADD COLUMN write_event TEXT;
--> statement-breakpoint
ALTER TABLE components ADD COLUMN write_note TEXT;
--> statement-breakpoint
ALTER TABLE components ADD COLUMN written_at INTEGER;
--> statement-breakpoint
CREATE TRIGGER initial_component_revision AFTER INSERT ON components WHEN NEW.write_event IS NOT NULL
BEGIN
  INSERT INTO revisions(component_id,revision,source,note,actor_id,created_at) VALUES(NEW.id,NEW.revision,NEW.source,NEW.write_note,NEW.writer_id,NEW.written_at);
  INSERT INTO events(id,project_id,actor_id,kind,item_id,note,created_at) SELECT NEW.write_event,p.project_id,NEW.writer_id,'component_created',NEW.id,NEW.write_note,NEW.written_at FROM artboards a JOIN pages p ON p.id=a.page_id WHERE a.id=NEW.artboard_id;
  UPDATE projects SET revision=revision+1, updated_at=NEW.written_at WHERE id=(SELECT p.project_id FROM artboards a JOIN pages p ON p.id=a.page_id WHERE a.id=NEW.artboard_id);
END;
--> statement-breakpoint
CREATE TRIGGER updated_component_revision AFTER UPDATE OF revision ON components WHEN NEW.revision>OLD.revision AND NEW.write_event IS NOT NULL
BEGIN
  INSERT INTO revisions(component_id,revision,source,note,actor_id,created_at) VALUES(NEW.id,NEW.revision,NEW.source,NEW.write_note,NEW.writer_id,NEW.written_at);
  DELETE FROM revisions WHERE component_id=NEW.id AND revision<=NEW.revision-50;
  INSERT INTO events(id,project_id,actor_id,kind,item_id,note,created_at) SELECT NEW.write_event,p.project_id,NEW.writer_id,'component_revised',NEW.id,NEW.write_note,NEW.written_at FROM artboards a JOIN pages p ON p.id=a.page_id WHERE a.id=NEW.artboard_id;
  UPDATE projects SET revision=revision+1, updated_at=NEW.written_at WHERE id=(SELECT p.project_id FROM artboards a JOIN pages p ON p.id=a.page_id WHERE a.id=NEW.artboard_id);
END;
