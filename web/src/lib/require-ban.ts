import { redirect } from "next/navigation";
import { getActiveBan } from "@/lib/bans";
import type { AppProfile } from "@/lib/profile";

export {
  boardBanLabel,
  getActiveBan,
  withBanOverlay,
  type BanInfo,
} from "@/lib/bans";

/** Call after ensureProfile for any signed-in /app route. */
export function redirectIfBanned(profile: AppProfile) {
  if (getActiveBan(profile)) redirect("/banned");
}
