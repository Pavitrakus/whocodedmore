/** Shared persona avatar catalog (DiceBear personas — same look as board bots). */

export type AvatarOption = {
  id: string;
  label: string;
  seed: string;
};

/** Seven human faces people can pick in Account settings. */
export const AVATAR_OPTIONS: AvatarOption[] = [
  { id: "devraj", label: "Dev", seed: "devraj" },
  { id: "aria", label: "Aria", seed: "aria_codes" },
  { id: "maya", label: "Maya", seed: "maya_py" },
  { id: "kai", label: "Kai", seed: "kai_go" },
  { id: "sam", label: "Sam", seed: "samwright" },
  { id: "rina", label: "Rina", seed: "rina_rs" },
  { id: "leo", label: "Leo", seed: "leo_ts" },
];

export const AVATAR_GITHUB = "github" as const;

export function personaAvatarUrl(seed: string, size = 160) {
  return `https://api.dicebear.com/9.x/personas/png?seed=${encodeURIComponent(seed)}&size=${size}`;
}

export function avatarUrlForId(id: string, githubFallback?: string | null) {
  if (id === AVATAR_GITHUB) {
    return (
      githubFallback ||
      "https://avatars.githubusercontent.com/u/583231?v=4"
    );
  }
  const opt = AVATAR_OPTIONS.find((a) => a.id === id);
  return personaAvatarUrl(opt?.seed || id);
}

export function matchAvatarId(avatarUrl: string | null | undefined): string {
  if (!avatarUrl) return AVATAR_GITHUB;
  for (const opt of AVATAR_OPTIONS) {
    if (avatarUrl.includes(`seed=${encodeURIComponent(opt.seed)}`) ||
        avatarUrl.includes(`seed=${opt.seed}`)) {
      return opt.id;
    }
  }
  if (avatarUrl.includes("dicebear.com") && avatarUrl.includes("personas")) {
    // bot or custom seed still personas
    for (const opt of AVATAR_OPTIONS) {
      if (avatarUrl.includes(opt.seed)) return opt.id;
    }
  }
  return AVATAR_GITHUB;
}

export const VIBES = [
  { id: "ship", label: "Ship mode" },
  { id: "debug", label: "Debugging" },
  { id: "refactor", label: "Refactoring" },
  { id: "deep", label: "Deep work" },
  { id: "weekend", label: "Weekend warrior" },
] as const;

export type VibeId = (typeof VIBES)[number]["id"];

export function parseVibe(bio: string | null | undefined): VibeId | null {
  if (!bio) return null;
  const hit = VIBES.find((v) => bio === `vibe:${v.id}` || bio.startsWith(`vibe:${v.id}`));
  return hit?.id ?? null;
}

export function vibeLabel(id: VibeId | null) {
  if (!id) return null;
  return VIBES.find((v) => v.id === id)?.label ?? null;
}
