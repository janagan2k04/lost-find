-- Accounts are now created on the first sign-in with an emailed code: no registration,
-- no approval, and a single admin role.

-- Profile details are filled in later by the user, so they may be missing.
ALTER TABLE "users"
  ALTER COLUMN "gender" DROP NOT NULL,
  ALTER COLUMN "degree_programme" DROP NOT NULL,
  ALTER COLUMN "registration_no" DROP NOT NULL;

-- Approval is gone.
DROP INDEX "users_status_faculty_id_idx";
ALTER TABLE "users" DROP CONSTRAINT "users_approved_by_fkey";
ALTER TABLE "users"
  DROP COLUMN "status",
  DROP COLUMN "email_verified_at",
  DROP COLUMN "approved_by",
  DROP COLUMN "approved_at";
DROP TYPE "AccountStatus";
CREATE INDEX "users_faculty_id_idx" ON "users"("faculty_id");

-- The super admin becomes the admin; faculty admins become students.
CREATE TYPE "Role_new" AS ENUM ('STUDENT', 'ADMIN');
ALTER TABLE "users" ALTER COLUMN "role" DROP DEFAULT;
ALTER TABLE "users" ALTER COLUMN "role" TYPE "Role_new" USING (
  CASE "role"::text WHEN 'SUPER_ADMIN' THEN 'ADMIN' ELSE 'STUDENT' END::"Role_new"
);
ALTER TABLE "users" ALTER COLUMN "role" SET DEFAULT 'STUDENT';
DROP TYPE "Role";
ALTER TYPE "Role_new" RENAME TO "Role";

-- Old approval and promotion notifications are kept as general ones.
CREATE TYPE "NotificationType_new" AS ENUM ('GENERAL');
ALTER TABLE "notifications" ALTER COLUMN "type" TYPE "NotificationType_new"
  USING ('GENERAL'::"NotificationType_new");
DROP TYPE "NotificationType";
ALTER TYPE "NotificationType_new" RENAME TO "NotificationType";
