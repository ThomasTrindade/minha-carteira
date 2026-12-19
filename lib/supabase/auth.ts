import { io } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "./server";

export async function getAuthClaims() {
  // getClaims() valida o JWT com Date.now(). Com Partial Prefetching,
  // cookies() pode resolver no prerender, então o relógio precisa ficar
  // atrás de io() para não entrar no shell estático.
  await io();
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
