# Rules of this app

Short rules, why they exist, and how the app keeps them. **(own)** = our own opinion, no source.

1. **One topic per lesson, said at the start.** Coaches focus on one stroke or area per session (Larcombe; Lodziak).
   Kept by: one title and one "Think of one thing" per lesson.
2. **Same shape every time: warm-up, easy rally, learn, drill, game, cool-down.** Common to the coach manuals and
   session plans we read (Australian Level 1 course, Letts' one-hour plan, PingSkills). Kept by: `src/coach/lesson.ts`.
3. **From known to unknown.** First a ball you expect, then a step harder, then you don't know what comes
   (Hodges; Australian course). Kept by: drills a, b, c.
4. **End with a game that uses the topic.** Kept by: every lesson has a game; the last lesson of a topic is mostly games.
5. **Beginner order follows Hodges' handbook:** forehand, backhand, footwork, serve, push, topspin, block, backhand
   attack, smash, return of serve.
6. **Three lessons per beginner topic, two per later topic, three kinds of day in turn. (own)** A player who can rally
   starts the course at the serve. A strong player starts with the ball they don't know. The second time a topic comes, it is harder. Kept by: tests that compare
   levels and rounds.
7. **Short words, short sentences, one meaning.** General plain-language advice; we read only summaries of the research.
   Kept by: a test (max 16 words per sentence, no unexplained jargon).
8. **Tell the player what the ball or bat should do, not which joint to move.** We read only summaries of this research.
   Kept by: "Think of one thing".
9. **Nothing to tap during training. (own, from the owner)** Kept by: the whole lesson is on one page, and the day's plan
   is one line that stays in view. No timer, no voice,
   no "did you finish?".
10. **The lesson waits for the player.** A day without opening the app changes nothing. No "behind", no streaks. (own)
11. **The coach only says what is true.** The answer to a note is worked out from the real next lessons. If no word is
    understood, it says so. It names the lesson and the day. Kept by: `coachReply` and its tests.
12. **Pain is not a training goal.** The answer to pain is: stop, rest, see a doctor if it stays. The next lesson asks first.
13. **No lesson needs what the player doesn't have or hasn't learned.** No partner when alone, no serve before the serve
    topic. Kept by: tests over every setup.
14. **The past never changes and nothing is lost.** Shown lessons are saved as they were. Data of the first version is kept,
    untouched, in the app and in every saved copy. Kept by: tests with a real old backup.
15. **Every colour has one job. (own)** Green: the table and what you can tap. Orange: your ball and where you are now.

## What we read
Ben Larcombe (experttabletennis.com: coaching beginners, planning a session), Tom Lodziak (tabletenniscoach.me.uk),
Greg Letts (one-hour plan), PingSkills Training 101 (PDF), Larry Hodges' coaches handbook, the Australian Level 1 coaching
course workbook, the USATT instructor guide, Yang Shen's training diary, a university class plan.
Not read: the original ITTF manual, PingSkills' paid lessons. All lesson texts are in our own words.
