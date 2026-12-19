import { redirect } from "next/navigation";
import { createClient } from "./server";

export async function getAuthClaims() {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  return data?.claims ?? null;
}

export async function requireUser() {
  const claims = await getAuthClaims();

  if (!claims) {
    redirect("/login");
  }

  return claims;
}
