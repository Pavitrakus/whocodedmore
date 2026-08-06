/**
 * Account suspensions. Prefer DB columns (banned_until / ban_reason);
 * MANUAL_BANS is a hard failsafe so a named offender stays banned even before
 * (or without) the migration applying.
 */
import type { Profile } from "@/lib/types";

export type BanInfo = {
  until: Date;
  reason: string;
  handle: string;
};

/** Fixed window: 7 days from ban ship (2026-08-06 → 2026-08-13). */
export const MANUAL_BANS: Record<
  string,
  { untilIso: string; reason: string }
> = {};

export const DEFAULT_BAN_REASON =
  "You are temporarily suspended from whocodedmore due to suspicious activity.";

export function banDaysLeft(until: Date, now = new Date()): number {
  const ms = until.getTime() - now.getTime();
  if (ms <= 0) return 0;
  return Math.max(1, Math.ceil(ms / 86_400_000));
}

export function activeBanFromProfile(
  profile: Pick<Profile, "handle"> & {
    banned_until?: string | null;
    ban_reason?: string | null;
  },
  now = new Date()
): BanInfo | null {
  const handle = String(profile.handle || "").toLowerCase();
  if (!handle) return null;

  const manual = MANUAL_BANS[handle];
  if (manual) {
    const until = new Date(manual.untilIso);
    if (until.getTime() > now.getTime()) {
      return { until, reason: manual.reason, handle };
    }
  }

  if (profile.banned_until) {
    const until = new Date(profile.banned_until);
    if (!Number.isNaN(until.getTime()) && until.getTime() > now.getTime()) {
      return {
        until,
        reason: profile.ban_reason?.trim() || DEFAULT_BAN_REASON,
        handle,
      };
    }
  }

  return null;
}

export function isHandleManuallyBanned(handle: string, now = new Date()) {
  const key = handle.toLowerCase();
  const manual = MANUAL_BANS[key];
  if (!manual) return false;
  return new Date(manual.untilIso).getTime() > now.getTime();
}

export function withBanOverlay<T extends { handle: string }>(
  profile: T
): T & {
  banned_until?: string | null;
  ban_reason?: string | null;
} {
  const key = String(profile.handle || "").toLowerCase();
  const manual = MANUAL_BANS[key];
  if (!manual) return profile;
  return {
    ...profile,
    banned_until: manual.untilIso,
    ban_reason: manual.reason,
  };
}

export function getActiveBan(profile: {
  handle: string;
  banned_until?: string | null;
  ban_reason?: string | null;
}): BanInfo | null {
  return activeBanFromProfile(withBanOverlay(profile));
}

export function boardBanLabel(ban: BanInfo, now = new Date()): string {
  const days = banDaysLeft(ban.until, now);
  return `Banned for ${days} day${days === 1 ? "" : "s"} · suspicious activity`;
}
