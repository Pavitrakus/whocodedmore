# whocodedmore

### Authentic lines of code. Real AI tokens. Derived water. One public board.

[![npm](https://img.shields.io/npm/v/whocodedmore?color=3dffb5&label=npm)](https://www.npmjs.com/package/whocodedmore)
[![site](https://img.shields.io/badge/site-whocodedmore.com-4da3ff)](https://whocodedmore.com)
[![license](https://img.shields.io/badge/license-MIT-111)](./LICENSE)

<p align="center">
  <a href="https://whocodedmore.com"><img src="docs/media/landing.png" alt="whocodedmore landing" width="900"/></a>
</p>

```bash
npx whocodedmore@latest
```

**One command.** Three bars. Numbers only leave your machine.

| Bar | Color | What it measures |
| --- | --- | --- |
| **water** | blue | Estimated cooling water from AI tokens (`0.01 ml/tok`, cache reads `0.1×`) |
| **tokens** | amber | Tokens + $ from local agent logs **and** the Cursor dashboard API |
| **code** | mint | Authentic lines of code inside **Git** projects only |

---

## Why this exists

Most “who coded more” tools either:

- count whatever is on disk (including `node_modules`), or  
- count AI tokens but ignore lines of code entirely.

**whocodedmore** ranks both — and refuses to invent numbers.

- Lines only count inside folders with a `.git` directory.
- Tokens come from real agent logs / Cursor’s own usage API — never invented filler.
- Water is derived from tokens with a published rate (llm-water-tracker community convention).
- The public board supports **Today · 7d · 30d · All time**, ranked by **lines, tokens, $, or water**.

---

## Screenshots

<p align="center">
  <img src="docs/media/board.png" alt="Global board with period filters" width="900"/>
</p>

<p align="center">
  <img src="docs/media/profile.png" alt="Public profile + usage breakdown" width="900"/>
</p>

<p align="center">
  <img src="docs/media/cli.png" alt="CLI three-bar bowl" width="720"/>
</p>

---

## Quick start

```bash
# Preview only — nothing uploaded
npx whocodedmore@latest --dry-run

# Count this Git repo, read AI usage, sign in, sync, open your profile
npx whocodedmore@latest

# Count specific folders (must contain .git, or a parent of git repos)
npx whocodedmore@latest --dir D:\code\app1 D:\code\app2

# Also estimate public GitHub repos (fast API, no clone)
npx whocodedmore@latest --github

# Lines only
npx whocodedmore@latest --skip-ai
```

After the local scan, the CLI asks:

```text
Step 2 · Count public GitHub repos too? [y/N]
```

That's a **fast language-byte estimate** via GitHub's API — not a clone, not a whole-PC walk.

---

## What leaves your machine

Only aggregates:

| Field | Contents |
| --- | --- |
| Lines | Totals per language (+ optional GitHub estimate) |
| Tokens / $ / water | Headline totals |
| `ai_sources` | Per-agent rollups (tool, tokens, cost, water, sessions, basis, top models, short notes) |
| `ai_daily` | Calendar-day rollups when logs expose dates (powers Today / 7d / 30d boards) |
| Scan meta | File count, skipped count, integrity fingerprint |

**Never** prompts, file paths, conversation titles, source code, or Cursor credentials.

Cursor auth stays on your machine: the CLI reads the local desktop JWT from `state.vscdb` and calls `cursor.com` the same way the Cursor app does. That cookie is **not** uploaded to whocodedmore.

Privacy policy: [whocodedmore.com/privacy](https://whocodedmore.com/privacy)

---

## How counting works

### Lines (code)

1. Discover directories that contain `.git` (depth/dir capped).
2. Walk source files; skip vendor, build output, minified blobs, and oversized files.
3. Strip comments / blank lines where language rules allow.
4. Cap per-file and total size so a broken scan can’t flood the board.
5. Integrity fingerprint goes with the sync so the server can audit spikes.

Pointing the CLI at your home folder or `C:\` does nothing useful — it refuse-closes without real git projects.

### Tokens + $ (amber bar)

| Source | How we count |
| --- | --- |
| **Claude Code** | Local `~/.claude/projects/**/*.jsonl` (deduped by message/request id) |
| **Codex** | Session JSONL — **max cumulative usage per file** (avoids double-counting running totals) |
| **Cursor** | Local JWT → paginated Cursor **dashboard usage events** (`input` / `output` / cache / billed cents) |
| **Cline / Roo** | `tasks/*/ui_messages.json` → finished `api_req_started` rows |
| **Gemini / Antigravity / Copilot / OpenCode / OpenClaw / Windsurf / Continue / Aider / …** | Local JSON / JSONL usage fields under each tool’s usual home paths |

Cost rules:

- If the agent logged USD, we use that (`logged-cost`).
- Otherwise we estimate from **published model list prices** (`list-price`).
- Free / local models price at `$0`.

### Water (blue bar)

```text
water_ml = (input + output + cache_write) × 0.01
         + cache_read × 0.01 × 0.1
```

Then ÷ 1000 → liters. Same rate everywhere so profiles stay comparable.

### Board periods

| Period | Source |
| --- | --- |
| **All time** | Lifetime `profiles.ai_*` columns |
| **Today / 7d / 30d** | Sum of `ai_daily` rows (dated Cursor / Claude / Cline / … events) |

Lines ranking is always lifetime (git LOC is a snapshot, not a daily burn ledger).

---

## Authenticity & anti-fraud

- Language sum must match `total_lines` (±1).
- Per-agent token sum must match headline `ai_tokens` (±2%) or the breakdown is dropped.
- Sudden overnight line explosions (50× and +500k) are blocked.
- Scan integrity + file/skipped counts travel with each sync.
- Public board only shows `is_public` profiles (toggle on Account).

---

## CLI reference

```text
npx whocodedmore@latest              scan → sign in → sync → open profile
npx whocodedmore@latest --dry-run    print local totals, upload nothing
npx whocodedmore@latest --local      same as dry-run (offline preview)
npx whocodedmore@latest --dir PATH…  limit the Git walk
npx whocodedmore@latest --github     always include public GitHub estimate
npx whocodedmore@latest --skip-github
npx whocodedmore@latest --skip-ai    lines only
npx whocodedmore@latest login|logout|whoami
```

Config lives in `~/.whocodedmore/`. Default API: `https://whocodedmore.com`.

---

## Website

- **Board** — filters for Today / 7d / 30d / All time · sort by Lines / Tokens / $ / Water · language chips  
- **Profile** — lines, tokens, spend, water, per-tool breakdown with models, token sparkline  
- **Account** — same metrics + privacy toggle + delete  
- **Friends** — follow + DMs  

Live site: [whocodedmore.com](https://whocodedmore.com)

---

## Monorepo

```text
web/                  Next.js App Router site (Vercel)
cli/                  npm package — npx whocodedmore@latest
supabase/migrations/  Schema (profiles, syncs, ai_daily, social, …)
docs/media/           Screenshots
```

### Develop

```bash
# CLI
cd cli && npm install && npm run build
node dist/index.js --dry-run

# Web
cd web && npm install && npm run dev
```

### Database

Apply migrations in `supabase/migrations/` (including `ai_daily` for period boards). Without `ai_daily`, Today/7d/30d gracefully fall back until the table exists and people re-sync.

---

## Compared to token-only tools

whocodedmore is intentionally **LOC + tokens + water**, not tokens alone:

| | Token-only leaderboards | whocodedmore |
| --- | --- | --- |
| Lines of code | ❌ | ✅ Git-only, anti-fraud |
| AI tokens | ✅ | ✅ Local logs + Cursor dashboard API |
| Cost | ✅ | ✅ Logged or list-priced |
| Water | rare | ✅ derived |
| Period boards | often | ✅ Today / 7d / 30d / All |
| Social | varies | Friends + DMs + public profiles |

We studied open clients in this space for counting correctness (especially Cursor’s dashboard cookie flow and Cline `ui_messages`) — then kept our own product: authentic code first, tokens that don’t invent.

---

## License

MIT — see [LICENSE](./LICENSE).

Issues & stars: [github.com/Pavitrakus/whocodedmore](https://github.com/Pavitrakus/whocodedmore)
