# Nuit 1 : confronter, plan de construction

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task.

**Goal:** the player proves the lie by sending a contact one of their phrases and a fact that contradicts it.

**Architecture:** pure rules (night, facts, confrontation, battery) in `src/game/`, texts in `story/nuit.ink`, `Session` ties them to time, screens in `src/ui/`. The old clue system (`pointsTo`, `proof`, `wrong`, call, accusations) is removed, not kept beside the new one.

**Tech Stack:** TypeScript, Vite, Vitest, inkjs, preinstalled Playwright. No new dependency.

**Spec:** `docs/superpowers/specs/2026-12-28-nuit-1-confronter-design.md` (authority). What it does not change stays as in `2026-12-28-jai-plus-de-batterie-design.md`.

## Global Constraints

- Visible text French, code and comments English. Humour dry and short, voices as in the current `story/nuit.ink` (Léo: capitals and full stops, teasing; Inès: lowercase, no final stop).
- No text, drawing, order, price, delay or sound may correlate with the liar before the end, except the meeting of a phrase and its fact. The game never says that a proof was found.
- Prices: question 4, photo 12, vocal 12, hist 18, carte 20, confront 10, leave 15, Nuit+ and ad 2, leaving Éco 4. Drain 0.1/s, Éco 0.05/s. Reserve 100, untimed 75. Night 450 s, 23:47 to 00:12.
- Contrast 4.5:1 (7:1 in high contrast), 320 px at 200 %, keyboard, screen reader, reduced motion, captions, offline: as today, and tested for the new screens too.
- No request to another origin. No person's name, email or AI model name in project files.

## Review Focus

- Two facts on screen that clash by accident (time, place, bracelet) outside the intended pair: a player would call it unfair.
- A double tap or a repeated pair must never be paid twice.
- Running out of battery, or the night ending, while the confrontation screen is open.
- A contact who leaves after the second wrong confrontation while their screen is open.
- Stored endings and settings from the previous version still load.

### Task 1: Rules, night, story and session

**Files:** modify `src/game/{rules,night,session}.ts`, `src/story/story.ts`, `story/nuit.ink`, `tests/{rules,night,session,story,balance}.test.ts`. The screens may stop compiling: Task 2 follows at once. `npm test` must pass for these files.

**Produces:**
```ts
type PointId = 'L1' | 'L2' | 'L3' | 'I1' | 'I2' | 'I3'
type Source = 'hist' | 'photo' | 'vocal' | 'carte'
type PointState = 'ok' | 'odd' | 'lie'
type Ending = 'rentre' | 'eteint' | 'hasard' | 'arnaque' | 'vu'
interface Night { truth: Truth; lie: PointId; oddLiar: PointId; oddHonest: PointId; versions: Record<PointId, 1 | 2> }
function pointState(night: Night, point: PointId): PointState
function drawNight(rng: () => number): Night            // uniform over the 2 304 nights
function allNights(): Night[]                           // for the tests
interface Phrase { id: PointId; text: string }          // in the contact's words, short enough for a list
interface Fact { id: string; source: Source; text: string }
type Answer = 'dodge' | 'explain' | 'agree' | 'compare' | 'unrelated'
function answerTo(night: Night, phrase: PointId, factId: string): Answer
```
`GameState` gains `sources`, `heard: PointId[]`, `sent: string[]`, `proven: boolean`; loses `checks`, `lucky`. `View` gains `decor: Line[]` (date, music, bracelets), `phrases: Record<Contact, Phrase[]>`, `facts: Fact[]` in the order found, `confronting: { cost, enabled, reason? } per contact`. `Session.confront(to: Contact, phrase: PointId, factId: string): boolean`.

**Rules of `answerTo`:** `dodge` for the lie's phrase with the fact that contradicts it (sets `proven`); `explain` for an odd point's phrase with its odd fact; `agree` for a phrase with a fact of the same point that fits; `compare` for the lying fact with another phrase of the liar; `unrelated` otherwise, the only one that costs patience. L1 has two facts (closed level, position): the level clashes in `lie`, the position in `odd`. A pair already sent, or a phrase not heard, or a fact not found, is refused and free. At patience 1 the contact warns, at 0 leaves, as today.

- [ ] Failing tests first: all 2 304 nights have exactly one pair that dodges and two that explain; every phrase alone and every fact text alone comes from the liar in exactly half of the nights; free texts do not depend on `truth`; no fact text states a conclusion; draw is uniform; prices and drains; endings of spec section 6 in the listed order, `hasard` included, timed and untimed; a pair is paid once.
- [ ] Story: phrases, the facts of the 6 points × 3 states × 2 versions, one or two unrelated facts per source, 6 dodges and 6 explanations (each naming what was on screen, both versions), `agree`, `compare`, `unrelated` answers (two variants each per contact), decor, the four questions, one flavour reply per contact, live messages rewritten per spec section 3, end texts. Same reading length whatever the state.
- [ ] Clash table in the report: for every night family, list any two texts a reader sees that mention the same time, place, person or colour, and why they agree unless they are the intended pair.
- [ ] Balance test: simulated players on the real `Session`: random taps prove under 10 %, careful player 50 to 80 %, buying everything is impossible, the lie of every night can be proven in time by someone who knows where to look, timed and untimed.
- [ ] Commit.

### Task 2: Screens

**Files:** create `src/ui/confront.ts`; modify `src/main.ts`, `src/ui/{thread,lock,map,end,entry,history,art,style.css,settings,sound}.ts`, README, `tests/art.test.ts`, `tests/e2e/*.cjs`.

- [ ] « Ça ne colle pas » in each thread opens the confrontation screen (Back works as for the map, returning to that thread): the decor as a reminder, the contact's phrases, the facts found grouped by source, both as radio groups, then « Envoyer » with its price. Empty states say what to do (« Pose-lui des questions. », « Vérifie quelque chose. »). Pairs already sent are marked. Sending returns to the thread, scrolled to the exchange.
- [ ] Lock screen shows the decor. Map drawing follows its facts (closed level, Léo's position, stop behind the car park or the library, moved note), with the same text equivalent. Entry page gives the rule of spec section 2 and « Environ 7 minutes ».
- [ ] End screen per spec section 6: the two contradicting elements side by side when proven; `hasard` hides who lied and has its own panel; `arnaque` names the liar only. Stored endings of the former version load, count is over 5.
- [ ] `?nuit=B-L1-L3-I2-121212` (truth, lie, liar's odd point, other's odd point, versions in the order L1 L2 L3 I1 I2 I3) chooses the night for tests.
- [ ] E2E: a full proof by touch and by keyboard, a wrong confrontation, a contact leaving, the night ending on the confrontation screen, each ending, plus the existing accessibility, layout, offline and history suites extended to the new screen.
- [ ] Commit.

## Après les tâches

Blind readers judge each point without the solution, then a whole-branch review, then the one-file version for the author to play.
