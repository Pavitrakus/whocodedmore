import { NextResponse } from "next/server";
import type { User } from "@supabase/supabase-js";
import { getActiveBan, type BanInfo } from "@/lib/bans";

/** Resolve a durable handle from OAuth/user metadata (never trust client body). */
export function handleFromUser(user: User): string {
  const meta = user.user_metadata || {};
  return String(
    meta.user_name ||
      meta.preferred_username ||
      user.email?.split("@")[0] ||
      ""
  )
    .trim()
    .toLowerCase();
}

export function banFromUser(user: User): BanInfo | null {
  const handle = handleFromUser(user);
  if (!handle) return null;
  return getActiveBan({ handle });
}

export function banJson(ban: BanInfo, status = 403) {
  return NextResponse.json(
    {
      error: ban.reason,
      banned: true,
      banned_until: ban.until.toISOString(),
      handle: ban.handle,
    },
    { status }
  );
}

/** Hard stop for mutating APIs — checks JWT metadata first (cannot soft-fail). */
export function rejectIfBannedUser(user: User) {
  const ban = banFromUser(user);
  if (ban) return banJson(ban);
  return null;
}

export function scrubBannedStats<T extends Record<string, unknown>>(row: T): T {
  const handle = String(row.handle || "").toLowerCase();
  if (!handle || !getActiveBan({ handle })) return row;
  return {
    ...row,
    total_lines: 0,
    languages: {},
    top_language: null,
    top_language_share: 0,
    commit_count: 0,
    ai_tokens: 0,
    ai_estimated_cost: 0,
    water_liters: 0,
    ai_sources: [],
    streak_days: 0,
    streak_current: 0,
    streak_best: 0,
    scan_files: 0,
    scan_skipped: 0,
    scan_integrity: null,
    rank: 0,
  };
}

export function redactBannedProfile<T extends { handle: string }>(profile: T): T {
  return scrubBannedStats(profile as T & Record<string, unknown>) as T;
}
