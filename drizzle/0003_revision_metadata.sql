-- Capture the exact viewport and human-facing handoff with every saved source.
-- The previous schema retained historical source but not its geometry. Only the
-- current revision can be reconstructed with certainty on its next edit.
ALTER TABLE revisions ADD COLUMN name TEXT;
--> statement-breakpoint
ALTER TABLE revisions ADD COLUMN description TEXT;
--> statement-breakpoint
ALTER TABLE revisions ADD COLUMN width INTEGER;
--> statement-breakpoint
ALTER TABLE revisions ADD COLUMN height INTEGER;
--> statement-breakpoint
CREATE TRIGGER preserve_previous_revision_metadata AFTER UPDATE OF revision ON components
WHEN NEW.revision>OLD.revision
BEGIN
 UPDATE revisions SET name=OLD.name,description=OLD.description,width=OLD.width,height=OLD.height
 WHERE component_id=OLD.id AND revision=OLD.revision AND width IS NULL;
END;
--> statement-breakpoint
CREATE TRIGGER capture_revision_metadata AFTER INSERT ON revisions
BEGIN
 UPDATE revisions SET (name,description,width,height)=(
  SELECT name,description,width,height FROM components WHERE id=NEW.component_id AND revision=NEW.revision
 ) WHERE component_id=NEW.component_id AND revision=NEW.revision;
END;
