import { RoleAreaPlaceholder } from "@/components/role-area-placeholder";
import { requireRole } from "@/lib/auth/session";

// Every page checks the role itself: a layout alone is not enough, because
// Next.js does not re-run layouts when moving between pages under them.
export default async function ResidentHome() {
  const profile = await requireRole("resident");
  return <RoleAreaPlaceholder profile={profile} />;
}
