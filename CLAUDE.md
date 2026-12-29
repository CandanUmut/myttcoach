# Claude working rules for this repo

Read `BUILD_PROMPT.md` (the full spec) and `PROGRESS.md` (phase status + decisions log) before doing anything.
Decisions in `PROGRESS.md` override `BUILD_PROMPT.md` where they differ. Version 2 (top of `PROGRESS.md`) replaced most of the spec;
its rules are in `docs/RULES.md`.

## How to work with the owner
- Honesty first. Plain, simple words. Tell bad news too.
- Every message: short summary first, then details.
- Small fixes: just do them. Changes to how something works/feels, its design or defaults: ask first
  (exception: the owner approved autonomous phase-by-phase building with a critic review; see PROGRESS.md).
- Touch-first: nothing may depend on keyboard or mouse hover. Tap targets >= 48px.
- Headless browsers render WebGL in software: use them for screenshots/correctness only, never to judge 3D speed.
- Never copy coaching text from sources; write our own words. No Mixamo / GPL / unlicensed motion data.
- No `Math.random()` in program logic. No analytics, no runtime CDNs, no notifications, no AI.
- All UI text lives in `src/strings/en.ts`.

## Commands
- `npm test` — unit tests (lessons, notes, content, saved data, animations)
- `npm run build` — validate content, typecheck, build to `dist/`
- `npm run e2e` — Playwright flows + screenshots (uses /opt/pw-browsers chromium)
- `python3 scripts/anim-gen/gen_anims.py` — regenerate the 21 generated animations (4 are hand-tuned); `scripts/anim-gen/solve.py` solves arm poses from `targets.json`
- `scripts/anim-shots.sh <id> <dir> <t...>` — review renders; `npx vite-node scripts/probe-anim.ts <file> <t>` — measure a pose

## Layout
`content/course` lessons and moves · `src/coach` pure lesson logic (next lesson, notes) · `src/content` loaders ·
`src/design` tokens/icons/buttons · `src/ui` screens/components/state · `src/three` 3D player · `src/tools` serve scoring ·
`src/storage` persistence and migrations · `src/strings/en.ts` all UI text · `tests/` unit + e2e · `docs/`.

Update `PROGRESS.md` at the end of every phase.
