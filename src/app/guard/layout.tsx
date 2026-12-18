import { AppHeader } from "@/components/app-header";
import { requireRole } from "@/lib/auth/session";

export default async function GuardLayout({ children }: LayoutProps<"/guard">) {
  const profile = await requireRole("guard");
  return (
    <>
      <AppHeader profile={profile} />
      {children}
    </>
  );
}
