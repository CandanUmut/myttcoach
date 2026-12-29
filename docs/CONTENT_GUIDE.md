# Content guide

Everything the player learns is in `content/`. No code is needed to change a lesson.
Run `npm test` after every change: it checks that words are simple, sentences short and every part is there.

## Files
| File | What |
|---|---|
| `course/beginner.json` | 10 topics in order. Each is taught in 3 lessons. |
| `course/attack.json`, `serve.json`, `move.json` | Topics for the three kinds of day (level 2 and up). Each is taught in 2 lessons. |
| `course/parts.json` | Warm-ups, rallies, serves, games, cool-downs, and the extra parts for "backhand was bad". |
| `course/moves.json` | The 25 moves: what, when, how, and what to do if it goes wrong. |
| `course/words.json` | Table tennis words explained. |
| `spin-helper.json` | Bat angles for each spin. |
| `animations/*.json` | 3D moves. The file name is the move id. |
| `journal.json` | Names for matches saved by the first version. |

## A topic
- `think`: the one thing to think of. One short sentence.
- `thinkSolo`: the same for a player without a partner, when `think` needs the other player.
- `a`, `b`, `c`: the drills, from known to unknown. Course lessons use a+b, b+c, b+c. The others use a+b, b+c.
  Strong players (level 4 and 5) use b+c, then c and `up`: a drill like in a match.
  So **every drill must stand alone**: never write "same as before".
- `upGoal`: the goal of `up`, when the goal of `c` doesn't fit. When a topic comes back, `up` is replaced by a drill from
  `upShot` or `upMove` in `parts.json`.
- `goal`, `goal2`: the goal, and the higher goal when the same drill comes again a lesson later.
- `path`: where the ball goes, in order. `"B>bs"` = from my backhand corner to the partner's backhand side, short.
  Capitals are my side, small letters the partner's. F forehand, M middle, B backhand.
  `!` in front = a serve (drawn with the first bounce). `|` in front = instead of the ball before it (same number).
- `both: true`: both players do the same, so no "swap jobs" line.
- `ra`, `rb`: with a robot. `sa`, `sb`: without a partner. `wall`: added when the player has a table.
- "Do 3 rounds" is made longer by the app when the part is longer.
- `game`: the game at the end. `match`: used in the last lesson of the topic (else: best of 3, one kind of point counts 2).
- `levels`: `[min, max]`, 2 to 5.
- `fix`: what you see, what to do. At least two.

Write for a right-handed player. The app swaps left and right for left-handers (see `forHand` in `src/ui/format.ts`),
so don't use "right" to mean "correct".

## Animations

Animations are keyframes of joint angles (see `src/three/joints.ts` for the joint names, limits
and sign conventions). Easiest ways to change one:

1. `#/dev/poses` in the app: the pose editor, with live preview.
2. For the 21 generated ones, change the numbers in `scripts/anim-gen/gen_anims.py` and run it.
   To place the bat exactly, add a target to `scripts/anim-gen/targets.json` and run
   `python3 scripts/anim-gen/solve.py <id>`.
3. Check: `npx vitest run tests/unit/poses.test.ts tests/unit/animations.test.ts`, and look at
   renders with `scripts/anim-shots.sh <id> <dir> <t...>`.

No motion data from Mixamo, GPL sources or anything unlicensed.
