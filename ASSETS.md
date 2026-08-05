# Asset generation prompts

Generate these and drop into `web/public/assets/`. The UI works without them (CSS mark + SVG cards ship first).

## A. Mark / favicon — `mark.svg`

Square mark: minimal abstract “code pulse” — two short vertical white bars (like `||`) with a single mint `#3DFFB5` accent slash on the right. Flat, geometric, readable at 16px and 512px. No flame, no purple. Transparent background.

## B. OG default — `og-default.png` (1200×630)

Near-black `#070708` with faint technical grid. Left: wordmark “whocodedmore” and headline “Who coded more?” with “more” in mint `#3DFFB5`. Right: abstract leaderboard rows (soft/blurred handles, big monospace ranks). Clean, spare, Render-quality — no stickers, no clutter.

## C. Language tiles — `lang-{name}.png` (64×64)

Flat monochrome-on-dark tiles for: TypeScript, JavaScript, Python, Go, Rust, Java, C++, Ruby, PHP, Swift, Kotlin, C#. Dark tile background `#111`, simple white/muted glyph per language.

## D. Empty board — `empty-board.png` (800×500)

Dark, minimal: soft terminal window outline with a blinking mint caret and faint ghost ranked list. Conveys “run sync to appear.” No mascot, no characters.

## E. Share card blanks (optional) — `card-wide.png` / `card-square.png`

Wide 1200×630 and square 1080×1080 near-black blanks with logo top-left, room for big `{LINES}` and `{RANK}`, mint accent hairlines. (App also generates SVG cards dynamically at `/api/card`.)
