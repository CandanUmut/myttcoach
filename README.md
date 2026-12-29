# Third Ball — a table tennis coach in your pocket

A table tennis coach that gives you one clear lesson for every training day. Say how well you play, who you train with,
which days and how long. Then open the app and train. No AI, no server, no accounts: everything stays on your device.

![Screens](docs/screens.png)

Live: https://candanumut.github.io/myttcoach/ (works offline after the first visit and can be added to the home screen).

## What's inside
- **Today:** the whole lesson on one page: minutes, what to do, where the ball goes, and one thing to think of.
- **A real course:** 10 beginner topics, three lessons each. After that three kinds of day take turns: attack, serve and
  return, movement and matches. It never ends.
- **Tell your coach:** write "too easy" or "backhand was bad" and the next lessons change. Simple word matching, no AI.
- **Schedule:** the next two weeks and all past lessons. If you miss a day, the lesson waits.
- **25 moves** in 3D, serve practice, and bat angles for each spin.

## Develop
```
npm install
npm run dev      # local dev server
npm test         # unit tests
npm run build    # validate content + typecheck + build
npm run e2e      # Playwright flows (build first)
npm run a11y     # axe accessibility audit + sideways-scroll check (build first)
```
See `docs/CONTENT_GUIDE.md` for changing lessons and `docs/RULES.md` for why the app works like this.

License: MIT
