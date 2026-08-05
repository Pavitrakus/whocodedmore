import { createAdminClient } from "@/lib/supabase/admin";

/** Consecutive calendar days with at least one sync, ending today or yesterday */
export async function recomputeStreak(userId: string) {
  const admin = createAdminClient();
  const { data: rows } = await admin
    .from("syncs")
    .select("created_at")
    .eq("user_id", userId)
    .order("created_at", { ascending: false })
    .limit(120);

  const days = new Set(
    (rows || []).map((r) =>
      new Date(r.created_at).toISOString().slice(0, 10)
    )
  );

  let streak = 0;
  const cursor = new Date();
  // allow streak to continue if last sync was yesterday
  const today = cursor.toISOString().slice(0, 10);
  const y = new Date(cursor);
  y.setUTCDate(y.getUTCDate() - 1);
  const yesterday = y.toISOString().slice(0, 10);

  if (!days.has(today) && !days.has(yesterday)) {
    streak = 0;
  } else {
    if (!days.has(today)) cursor.setUTCDate(cursor.getUTCDate() - 1);
    while (true) {
      const key = cursor.toISOString().slice(0, 10);
      if (!days.has(key)) break;
      streak += 1;
      cursor.setUTCDate(cursor.getUTCDate() - 1);
    }
  }

  const { data: profile } = await admin
    .from("profiles")
    .select("streak_best")
    .eq("id", userId)
    .maybeSingle();

  const best = Math.max(streak, profile?.streak_best || 0);
  await admin
    .from("profiles")
    .update({ streak_current: streak, streak_best: best })
    .eq("id", userId);

  return { streak, best };
}
