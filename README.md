# whocodedmore

### Count authentic lines of code. Track the AI water you burned. Climb the board.

[![npm](https://img.shields.io/npm/v/whocodedmore?color=3dffb5&label=npm)](https://www.npmjs.com/package/whocodedmore)
[![site](https://img.shields.io/badge/site-whocodedmore.com-4da3ff)](https://whocodedmore.com)
[![license](https://img.shields.io/badge/license-MIT-111)](./LICENSE)

<p align="center">
  <a href="https://whocodedmore.com"><img src="docs/media/landing.png" alt="whocodedmore landing" width="900"/></a>
</p>

**One command.** Three bars. Numbers only leave your machine.

```bash
npx whocodedmore@latest
```

| Bar | Color | What it measures |
| --- | --- | --- |
| **water** | blue | Estimated cooling water from AI tokens (0.01 ml/tok, cache 0.1×) |
| **fire** | amber | Tokens + money from local agent logs, model-aware pricing |
| **code** | mint | Authentic lines of code inside **Git** projects only |

---

## Why it's authentic

- **Lines** only count inside folders with a `.git` directory. Pointing the CLI at your home folder or `C:\` does nothing useful — it refuses.
- Dependencies, build output, minified and oversized files are skipped.
- **Tokens / $ / water** come from local logs: Claude Code, Codex, Gemini CLI, Cursor, Copilot, OpenCode, OpenClaw, Windsurf, Cline, Roo, Continue, Aider, Kiro, Goose, Pi, and more.
- When an agent logs its own cost we use that. Otherwise we price by **published model rates** (and $0 for free / local models).
- Cursor Pro often has **no local token ledger** (subscription billing) — we detect it and say so instead of inventing numbers.
- Server rejects forged language sums, overnight line explosions, and mismatches between per-agent totals and the headline token count.

---

## Screenshots

<p align="center">
  <img src="docs/media/board.png" alt="Global board" width="900"/>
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

# Count this Git repo, sign in, sync, open your profile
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

Only totals:

- lines per language  
- AI token / cost / water aggregates  
- per-agent breakdown (no prompts, no paths, no file names, no code)

See the [privacy policy](https://whocodedmore.com/privacy).

---

## Monorepo

```text
web/                 Next.js App Router site (Vercel)
cli/                 npm package — npx whocodedmore@latest
supabase/migrations/ Schema
docs/media/          README screenshots
```

### Develop locally

```bash
# web
cd web && npm i && npm run dev

# cli
cd cli && npm i && npm run build
node dist/index.js --dry-run --skip-github
```

Environment (see `web/.env.example`):

```bash
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
SUPABASE_SERVICE_ROLE_KEY=
NEXT_PUBLIC_SITE_URL=https://whocodedmore.com
NEXT_PUBLIC_GITHUB_URL=https://github.com/Pavitrakus/whocodedmore
```

---

## Star this repo

If this saved you from vibecoding in the dark, [★ Star on GitHub](https://github.com/Pavitrakus/whocodedmore) — the site links the same button everywhere.

---

## Links

- Site: [whocodedmore.com](https://whocodedmore.com)
- Docs: [whocodedmore.com/docs](https://whocodedmore.com/docs)
- npm: [whocodedmore](https://www.npmjs.com/package/whocodedmore)
- Board: [whocodedmore.com/app](https://whocodedmore.com/app)

MIT · built for developers who still care how much they wrote.
