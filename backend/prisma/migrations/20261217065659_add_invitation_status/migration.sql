-- CreateEnum
CREATE TYPE "InvitationStatus" AS ENUM ('PENDING', 'ACCEPTED', 'REJECTED', 'EXPIRED');

-- AlterTable
ALTER TABLE "Invitation" ADD COLUMN     "rejectedAt" TIMESTAMP(3),
ADD COLUMN     "status" "InvitationStatus" NOT NULL DEFAULT 'PENDING';

-- Backfill: rows that were already accepted are no longer pending. Existing
-- data is preserved and simply re-labelled — nothing is deleted.
UPDATE "Invitation" SET "status" = 'ACCEPTED' WHERE "acceptedAt" IS NOT NULL;

-- Swap the "one active invitation per workspace + email" guard so that it keys
-- off the explicit status instead of `acceptedAt`. This lets a rejected or
-- expired invitation free the slot for a fresh invite, while still forbidding
-- duplicate *pending* invitations. The predicate is immutable, so it is a valid
-- partial unique index.
DROP INDEX IF EXISTS "Invitation_workspaceId_email_pending_key";
CREATE UNIQUE INDEX "Invitation_workspaceId_email_pending_key"
  ON "Invitation" ("workspaceId", "email")
  WHERE "status" = 'PENDING';

-- CreateIndex
CREATE INDEX "Invitation_workspaceId_status_idx" ON "Invitation"("workspaceId", "status");
