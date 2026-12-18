import { createMiddleware } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

/** Fail closed, including a valid signed token whose session was removed at sign-out. */
export async function assertActiveEditorialSession(
  check: () => PromiseLike<{ data: unknown; error: unknown }>,
): Promise<void> {
  let result: { data: unknown; error: unknown };
  try {
    result = await check();
  } catch {
    throw new Error("Accès refusé");
  }
  if (result.error || result.data !== true) throw new Error("Accès refusé");
}

export const requireActiveEditorialSession = createMiddleware({ type: "function" })
  .middleware([requireSupabaseAuth])
  .server(async ({ next, context }) => {
    await assertActiveEditorialSession(() => context.supabase.rpc("editorial_session_is_active"));
    return next();
  });