import { createAdminClient } from "@/lib/supabase/admin";
import { BOTS, snapshotBot, utcDayKey } from "@/lib/bots";

async function ensureAuthUser(
  admin: ReturnType<typeof createAdminClient>,
  bot: (typeof BOTS)[number],
  avatarUrl: string,
  displayName: string
) {
  const { data: byId } = await admin.auth.admin.getUserById(bot.id);
  if (byId?.user) {
    await admin.auth.admin.updateUserById(bot.id, {
      user_metadata: {
        user_name: bot.handle,
        preferred_username: bot.handle,
        avatar_url: avatarUrl,
        full_name: displayName,
        is_bot: true,
      },
    });
    return bot.id;
  }

  const { data: created, error } = await admin.auth.admin.createUser({
    id: bot.id,
    email: `${bot.handle.replace(/[^a-z0-9]/gi, "")}@bots.whocodedmore.local`,
    email_confirm: true,
    password: crypto.randomUUID(),
    user_metadata: {
      user_name: bot.handle,
      preferred_username: bot.handle,
      avatar_url: avatarUrl,
      full_name: displayName,
      is_bot: true,
    },
  });

  if (!error && created?.user?.id) return created.user.id;

  // Email collision from prior seed — look up and reuse
  const { data: listed } = await admin.auth.admin.listUsers({
    page: 1,
    perPage: 1000,
  });
  const found = listed?.users?.find(
    (u) =>
      u.id === bot.id ||
      u.email?.startsWith(`${bot.handle.replace(/[^a-z0-9]/gi, "")}@`)
  );
  if (found) return found.id;

  throw new Error(error?.message || "Could not ensure auth user");
}

/**
 * Ensure bot auth users + profiles exist and refresh today's stats.
 */
export async function syncBots(when = new Date()) {
  const admin = createAdminClient();
  const day = utcDayKey(when);
  const results: { handle: string; ok: boolean; error?: string }[] = [];

  for (const bot of BOTS) {
    const snap = snapshotBot(bot, when);
    try {
      const userId = await ensureAuthUser(
        admin,
        bot,
        snap.avatarUrl,
        snap.displayName
      );

      // Free handle if an old row owns it
      await admin
        .from("profiles")
        .update({ handle: `archived_${snap.handle}_${Date.now()}` })
        .eq("handle", snap.handle)
        .neq("id", userId);

      const row: Record<string, unknown> = {
        id: userId,
        handle: snap.handle,
        avatar_url: snap.avatarUrl,
        display_name: snap.displayName,
        total_lines: snap.totalLines,
        commit_count: snap.commitCount,
        languages: snap.languages,
        top_language: snap.topLanguage,
        ai_tokens: snap.aiTokens,
        ai_estimated_cost: snap.aiCost,
        water_liters: snap.waterLiters,
        ai_sources: snap.aiSources,
        streak_current: snap.streakCurrent,
        streak_best: snap.streakBest,
        last_synced_at: snap.lastSyncedAt,
        is_public: true,
        onboarded_at: snap.lastSyncedAt,
        updated_at: new Date().toISOString(),
        github_login: snap.githubLogin,
        is_bot: true,
      };

      let { error: upErr } = await admin
        .from("profiles")
        .upsert(row, { onConflict: "id" });

      // Older DBs before is_bot / github_login migration
      if (upErr && /github_login|is_bot|column/i.test(upErr.message)) {
        delete row.github_login;
        delete row.is_bot;
        ({ error: upErr } = await admin
          .from("profiles")
          .upsert(row, { onConflict: "id" }));
      }

      if (upErr) {
        results.push({ handle: bot.handle, ok: false, error: upErr.message });
        continue;
      }

      await admin.from("ai_daily").upsert(
        {
          profile_id: userId,
          day,
          tokens: snap.dayTokens,
          cost_usd: snap.dayCost,
          water_liters: snap.dayWater,
          updated_at: new Date().toISOString(),
        },
        { onConflict: "profile_id,day" }
      );

      // One sync row per day max (keeps history useful)
      const dayStart = `${day}T00:00:00.000Z`;
      const { count } = await admin
        .from("syncs")
        .select("*", { count: "exact", head: true })
        .eq("user_id", userId)
        .gte("created_at", dayStart);
      if (!count) {
        await admin.from("syncs").insert({
          user_id: userId,
          total_lines: snap.totalLines,
          languages: snap.languages,
        });
      }

      results.push({ handle: bot.handle, ok: true });
    } catch (e) {
      results.push({
        handle: bot.handle,
        ok: false,
        error: e instanceof Error ? e.message : "unknown",
      });
    }
  }

  // Hide older demo personas (devraj, etc.)
  // Hide company-brand bots from the earlier experiment
  const companyHandles = [
    "vercel",
    "supabase",
    "prisma",
    "neondatabase",
    "withastro",
    "nestjs",
    "remix-run",
    "drizzle-team",
  ];
  await admin
    .from("profiles")
    .update({ is_public: false })
    .in("handle", companyHandles);

  return { day, results };
}
