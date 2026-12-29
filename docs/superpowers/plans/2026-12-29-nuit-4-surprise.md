# Nuit 4, La surprise : plan de construction

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task.

**Goal:** a fourth night with the roles turned: the player lies, Inès checks. Three questions, three excuses each, one that holds.

**Architecture:** a fourth `Episode` on the same engine, extended with one optional part, `ask`: questions a contact puts to the player, judged at once. Episodes without `ask` run through exactly the code of today.

**Tech Stack:** TypeScript, Vite, Vitest, inkjs, preinstalled Playwright. No new dependency.

**Spec:** `docs/superpowers/specs/2026-12-29-nuit-4-surprise-design.md`, over `2026-12-28-trois-nuits-design.md` and `2026-12-28-nuit-1-confronter-design.md`.

## Global Constraints

- Visible text French, code and comments English. Humour short and dry. Seven known voices, each as in its own night. The surprise is a kindness: Inès is never mocked, and is never really hurt.
- The player has no gender: no agreement on « tu » or « je » for the player.
- No text, drawing, order, price, delay, count or attribute may correlate with which excuse holds, except the reasoning intended.
- Every refused excuse is contradicted by a fact Inès knows, shown on screen, with no innocent explanation. An excuse that holds is contradicted by nothing on screen.
- For each question, the two facts are in two different sources.
- Nights 1, 2 and 3 play as today: texts, prices, odds, `?nuit=` codes, drawings. Nothing here says who lied in night 1.
- Under 8 minutes, Éco, untimed mode, contrast 4.5:1 (7:1 in high contrast), 320 px at 200 %, keyboard, screen reader, reduced motion, captions, offline, Safari 16.0: as today, for every new screen.
- No request to another origin. No person's real name, email or AI model name in project files. The project is GPL-3.0-or-later.

## Review Focus

- An excuse refused although the player can defend it: the one thing that would spoil the night.
- A player who answers before opening anything, twice: the end must show what each slip ran into, and make them want to try again.
- The plan opened before the first answer: the right line must stay findable later, and nothing may point to it.
- A slip on the last question, the battery almost empty, a double tap on an excuse: one tap is one answer, and no state is stuck.
- A sentence nobody sent taken for a fact: the screen must make plain what was sent and what was not.

### Task 1: Rules, measures, provisional texts

**Files:** `src/episodes/types.ts`, `src/game/*`, `src/story/story.ts` (extensions only), `src/episodes/surprise/*` (no drawings), `story/surprise.ink`, `tests/surprise/*`.

**The night**
- Threads: `ines`, and `salon`, a group whose messages each carry a speaker (leo, zoe, karim, malo, jeanne, idriss). Clock from 19:40.
- Questions, in order: `lieu` (piscine, supermarche, bibliotheque), `bruit` (tele, travaux, enfants), `retour` (bus, velo, pied). One excuse holds, one third each, independently.
- Sources: `photo` rules out one place; `capture` one place and one way back; `vocal` one noise; `plan`, one line per place, each ruling out one noise and one way back. The line that counts is the line of the place that holds. The other two lines are drawn separately.
- For each question, which source rules out which of the two wrong excuses: one time in two. 216 cases, 81 for the other lines.
- One sentence in the salon says what somebody nearly told Inès and did not send. It bears on an excuse, right or wrong, with odds that tell nothing.
- Answering: one tap, judged at once. It holds: Inès moves on. It does not: she sends back the phrase and the fact that contradicts it, the excuse is struck out, the same question stands. The second slip of the night ends it.
- The plan and the place: if a slip on the place has been made, the place that counts is still the one that holds.
- Once the three hold, `leave` to Inès (« Dis-lui de monter ») at the price of a departure. No departure before.
- Endings, on the five known ids: `rentre` no slip; `eteint` no slip, battery below the price; `hasard` one slip (below the price: `vu`); `arnaque` second slip; `vu` battery or time out.

**Engine**
- `Episode.ask?`: the questions, their excuses, and for a night the fact that rules out each wrong excuse. `GameState` gains the answers given and the slips. `answer(episode, state, excuse)` is pure, like `confront`.
- Which question is open follows from the state, never from a timer alone.
- A speaker per message, for the group thread.
- `accusations: 0` for this night; `confront` stays shut.

- [ ] Rules and provisional texts, then the measures on the real `Session`: random (3.7 % without a slip, 14.8 % at most one, exact); careful with 85, 70, 50 % of right readings; answers first, checks after a slip; opens only two sources, best pair; reads the plan without minding the place; takes the unsent sentence for a fact; average player. Prices and reserves, timed and untimed. Targets: careful 85 without a slip in 40 to 55 %, at most one slip in 70 % or more; answers first, 25 % at most without a slip; careful `vu` at most 15 %. If they do not hold together, stop and report.
- [ ] Tests over all cases: counts and odds above; for every night exactly one excuse holds per question; facts in two different sources; no single fact, unsent sentence, order or price correlates with what holds; every night can be won, timed and untimed; endings; nights 1 to 3 unchanged.
- [ ] Commit.

### Task 2: Final texts

**Files:** `story/surprise.ink`, `src/episodes/surprise/*`, `tests/surprise/*`.

- [ ] Final texts for the balance obtained, with several versions of the jokes. A clash table: every excuse against every fact, with « contradicts » or « does not », and the most hostile innocent explanation closed.
- [ ] Six nights for blind readers in `blind/n1.txt`, six others in `blind/n2.txt`, key apart.
- [ ] Commit.

### Task 3: Screens, drawings, endings

**Files:** `src/episodes/surprise/{art,look,map}.ts`, `src/ui/*`, `src/main.ts`, README, e2e.

- [ ] Answering Inès: the open question, what was already told her above it, three large buttons, struck-out excuses still readable. « Elle te croit » or « Elle doute » in words at the top of her conversation.
- [ ] The group thread with a face and a name per message. The plan with its three lines, none in front.
- [ ] Decor, the salon in the dark, cover, five endings, and at the end the three questions, what held, and what each slip ran into.
- [ ] Entry with four covers, two rows of two, locks in chain; former players of night 3 find night 4 open; the end of night 3 announces it.
- [ ] E2E: no slip by touch and by keyboard, one slip, two slips, silence, below the price, four covers and locks, plus layout, contrast, accessibility, offline on the new screens.
- [ ] README: rules, code format, measures, trial.
- [ ] Commit.

## Après les tâches

Blind readers after Task 2, whole-branch review after Task 3, one fix wave, then the one-file version with the four nights.
