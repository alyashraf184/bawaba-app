import { redirect } from "next/navigation";

import { getSession, landingPathFor } from "@/lib/auth/session";

/** The front door: sends everyone to sign-in or to their own area. */
export default async function Home() {
  redirect(landingPathFor(await getSession()));
}
