ALTER TABLE "Event" ADD COLUMN "organizerId" TEXT;

CREATE INDEX "Event_organizerId_startsAt_idx" ON "Event"("organizerId", "startsAt");

ALTER TABLE "Event"
ADD CONSTRAINT "Event_organizerId_fkey"
FOREIGN KEY ("organizerId") REFERENCES "User"("id")
ON DELETE SET NULL ON UPDATE CASCADE;
