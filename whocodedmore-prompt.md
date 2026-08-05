# whocodedmore — Product Prompt

> A CLI tool + public leaderboard that counts how many lines of code you have ever written, syncs it to your profile, and lets you compete with developers worldwide.
> Inspired by whoburnedmore.com — but for code, not tokens.

---

## What We Are Building

A dead simple developer tool with two parts:

**1. A CLI (Command Line Interface)**
Developers install it once. Every time they run it, it scans their local machine and/or GitHub repos, counts all lines of code they have written, and syncs that number to their public profile on the website.

**2. A Public Leaderboard Website**
A clean, fast website that shows a global leaderboard of developers ranked by total lines of code written. Every developer has their own profile page showing their count, languages, and rank.

That is the entire product. Nothing more.

---

## How It Works — The Exact User Flow

**Step 1 — Install once**

npm install -g whocodedmore
or
pip install whocodedmore

One line. Done. Available on both npm and pip so any developer can install it regardless of their stack.

**Step 2 — Login once**

whocodedmore login

This opens the browser, the user signs in with GitHub OAuth, gets a token stored locally on their machine. Never needs to do this again.

**Step 3 — Sync anytime**

whocodedmore sync

This is the only command they ever run again. It:
- Scans their local directories for code files
- Optionally pulls their GitHub repos and counts those too
- Totals everything up by language
- POSTs only the numbers to their profile — never any actual code
- Prints their updated rank in the terminal right then and there

**Step 4 — Share**
After every sync, the terminal prints a card showing their total lines, rank, and top language. That card is the thing people screenshot and share.

---

## The Terminal Output — This Is The Viral Moment

Every sync should print something like this:

─────────────────────────────────────
  🔥 whocodedmore

  Total Lines Written : 1,247,839
  Global Rank         : #94 of 12,441
  Top Language        : TypeScript (48%)
  
  Just above you  →  @devraj      1,251,002
  Just below you  →  @nakul_dev   1,243,100

  whocodedmore.com/u/yourhandle
─────────────────────────────────────

This is the screenshot. This is what gets posted on X and LinkedIn. Design this output with extreme care — it is the entire marketing of the product.

---

## What Gets Counted

The CLI uses cloc (a well established open source line counting tool) under the hood. It counts:

- All code files on their local machine in directories they point it to
- All their public GitHub repos (via GitHub API)
- Optionally their private GitHub repos if they grant permission

What it counts as a "line of code":
- Actual code lines only
- Blank lines and comment lines are tracked separately but not added to the main score
- Only recognised programming language files (not markdown, not config, not lock files)

What NEVER leaves their machine:
- Their actual code
- File names
- Directory paths
- Any content whatsoever

Only numbers go to the server. Total lines per language. That is it. This is the trust contract and it must be stated clearly everywhere.

---

## The Website — whocodedmore.com

Three pages. Nothing else at launch.

**Page 1 — The Global Leaderboard (homepage)**
A ranked list of every developer who has synced. Shows their handle, total lines, top language, and when they last synced. Filterable by language (show me the top Python writers, show me the top JavaScript writers). Updates in near real time as people sync.

**Page 2 — Individual Profile Page**
whocodedmore.com/u/theirhandle

Shows:
- Their total line count (big, bold, hero number)
- Their global rank
- Language breakdown as a simple bar or donut
- When they last synced
- A shareable card they can download as an image

This page is public by default. Developers can set it to private if they want.

**Page 3 — How It Works + Install**
One page explaining what it does, why it is safe, and the install command. No fluff. Developers are the audience — they want facts not marketing.

---

## What Makes It Addictive

These are the specific mechanics that turn a utility into something people come back to:

**1. The Rank Number**
Seeing "#94 of 12,441" in your terminal after a sync is the hook. It is specific. It is competitive. It changes every time someone else syncs. You want to check it again.

**2. The Person Just Above You**
Showing the developer immediately above your rank is the most dangerous feature. It is not an abstract leaderboard — it is a specific person with a name and a number that is close to yours. Developers are competitive. This drives syncing behaviour obsessively.

**3. Language Filters On The Leaderboard**
"I am #94 globally but I am #7 in Go" — niche ranking gives people something to brag about even if they are not in the global top 10. This dramatically increases the number of people who feel like winners and therefore share.

**4. The Shareable Card**
After every sync, generate a card image the developer can download. Wide landscape version for Twitter. Square version for Instagram stories. This is the distribution engine. Every card posted is an ad.

**5. The Friends Leaderboard**
After launch — let developers create a private board with just their friends or teammates. "Who on our team has written the most code" is a Slack conversation waiting to happen. This drives team adoption which is stickier than individual adoption.

**6. Language Badges**
If someone is in the top 100 for a specific language, show a badge on their profile. "Top 50 Python" badge. Developers put these things in their GitHub README and Twitter bio. Free distribution.

---

## What We Are NOT Building At Launch

Do not build these at launch:

- No VS Code extension
- No real time tracking
- No monetisation layer
- No complex onboarding
- No mobile app
- No social feed or comments
- No verification system

Ship the leaderboard. Ship the CLI. Watch what people actually ask for next.

---

## The Anti-Cheat Reality

People will try to fake their count. Accept this upfront.

The product is explicitly a fun tool, not a credentialing system. The right response is:
- A secondary GitHub commit count shown alongside the line count
- A "last synced" timestamp so stale numbers are visible
- Community flagging if someone is clearly inflated

Do not over-engineer trust for a leaderboard.

---

## The Name

**whocodedmore.com**

Follows the exact same naming pattern as whoburnedmore.com. The name answers the question the product asks. No explanation needed.

---

## Tech Stack Recommendation

- CLI — Node.js (commander/yargs) published to npm, or Python (click)
- Backend API — FastAPI or Express
- Database — Postgres. One users table, one sync history table.
- Frontend — Next.js or plain HTML. Must load instantly.
- Hosting — Vercel (frontend), Railway or Render (API), Supabase (database)

---

## The One Thing That Matters At Launch

The terminal output after a sync must feel good to look at and even better to screenshot.

If the CLI output is ugly, people will not share it. If people do not share it, no one discovers the leaderboard. If no one discovers the leaderboard, there is nothing to compete with.

Every other decision is secondary to making that terminal card look sharp, feel satisfying, and be instantly shareable.

Build that first. Build the rest second.

---

*Build it in a weekend. Ship it. See who syncs.*
