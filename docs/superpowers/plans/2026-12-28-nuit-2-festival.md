# Nuit 2, Le festival : plan de construction

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task.

**Goal:** a second night, where three contacts talk about each other and only one is really there, next to night 1.

**Architecture:** night 1 becomes an `Episode`, a description that the engine, the session and the screens read; no proper name is left in the engine. Night 2 is a second `Episode` with its own Ink file, drawings and prices.

**Tech Stack:** TypeScript, Vite, Vitest, inkjs, preinstalled Playwright. No new dependency.

**Spec:** `docs/superpowers/specs/2026-12-28-trois-nuits-design.md` (sections 1, 2, 4, 5), over `2026-12-28-nuit-1-confronter-design.md`.

## Global Constraints

- Visible text French, code and comments English. Humour short and dry. Léo and Inès keep their voices; Zoé: lowercase, fast, warm; Karim: capitals, practical, a little tired; Info Festival: official tone that slips.
- No text, drawing, order, price, delay, count or attribute may correlate with who is there before the end, except the meeting of a phrase and its fact. The game never says that a proof was found. No fact ever confirms that someone is present.
- No lie can be found by matching a word or a number between a phrase and a fact.
- Night 1 plays as today: same prices, texts of phrases, facts and answers, same odds, same `?nuit=` format for tests.
- Under 8 minutes, `Éco`, untimed mode, contrast 4.5:1 (7:1 in high contrast), 320 px at 200 %, keyboard, screen reader, reduced motion, captions, offline: as today, for every new screen.
- Stored settings and endings of the current version are kept: `endings` seen today count for night 1.
- No request to another origin. No person's real name, email or AI model name in project files.

## Review Focus

- A player who reads agreement between two people as a proof.
- A second accusation while the first answer is on screen, or to the person already accused.
- Three conversations and a banner on a small phone: nothing hidden, the counts right.
- Leaving night 2 and starting night 1: no state, title, sound or history entry of the other night left.
- An update from the current version during a game, and a stored list of endings with unknown values.

### Task 1: One engine, described nights

**Files:** create `src/episodes/{types,index}.ts`, `src/episodes/bus/…`; modify `src/game/*`, `src/story/story.ts`, `story/` (one file per night), `tools/compile-ink.mjs`, `src/main.ts`, `src/ui/*`, tests.

**Produces** (names binding, details free):
```ts
interface Night { right: Contact; lies: PointId[]; odds: PointId[]; versions: Record<PointId, 1 | 2>; flavour: number }
interface Episode {
  id: EpisodeId; title: string; contacts: ContactInfo[]; sources: SourceInfo[]
  points: Record<PointId, PointInfo>      // speaker, lying fact, odd fact
  facts: Record<string, FactInfo>
  accusations: number                     // in all; one per person at most
  prices; batteries; clock; arrivals; rule: string[]; intro: string[]
  allNights(): Night[]; drawNight(rng): Night; parseNight(text): Night | undefined
  story: compiled Ink; look: drawings, map, ending panels, words for the end screen
}
```
`GameState.proven: PointId[]`; the night is won with proof when every id of `night.lies` is in it. `Session(episode, night, timed)`. Settings: endings per episode, migrated.

- [ ] Night 1 on the new engine: all current unit and e2e tests pass, changed only where a signature or an import changed. Say which.
- [ ] No contact, source or place name in `src/game/`, `src/story/story.ts`, `src/main.ts`, `src/ui/` outside the episode's own folder; a test checks it.
- [ ] Night 1 variety: three versions of each ambient message, of each unrelated fact, of the odd one-liners after questions, chosen by `flavour`, never by who lies. Tests: over all nights no version correlates with the liar; reading lengths alike; no version adds a clash.
- [ ] Commit.

### Task 2: Night 2, rules, measures, texts

**Files:** `src/episodes/festival/*` (no drawings yet), `story/festival.ink`, `tests/festival/*`.

- Contacts `zoe`, `karim`, `info`. Points: `TZ`, `TF` (tents: Zoé, Info), `VK`, `VZ` (car: Karim, Zoé), `NF`, `NK` (shuttle: Info, Karim), `PZ`, `PK`, `PF` (personal). The version of a shared phrase follows the true version of its subject, or the other one when it is the speaker's false phrase.
- Each contact: own offer on arrival (free), the two others by questions. Sources: plan (tents, ride where the shuttle leaves), car-sharing app (car, Karim's way out), back of the ticket (shuttle hours), concert video (when Zoé left). Each has one or two unrelated facts.
- Draw: right person (3), false phrase of each absent (9), versions (64), all equally likely; then each true personal phrase is odd one time in two. 9 600 nights.
- [ ] Rules and draft texts first, then the measures of spec section 5 on the real `Session`: random, matcher (each phrase with the fact of its subject, best order), dispute player (uses disputes, answers and elimination, never judges a fact), careful with 85, 70, 50 %. Choose prices, reserves and limits; report the tables. Targets: careful 35 to 50 % full proof; matcher and dispute player at most 25 % full proof and home. If they do not hold together, stop and report with what the levers give.
- [ ] Then final texts, with a clash table, as in night 1.
- [ ] Tests over all nights: exactly the pairs of `lies` dodge; every night provable in time, timed and untimed; no single text correlates with who is there; both false together possible and explained at the end; endings of the spec table.
- [ ] Commit.

### Task 3: Night 2, screens and drawings

**Files:** `src/episodes/festival/look*`, `src/ui/*`, `src/main.ts`, README, e2e.

- [ ] Entry: a cover per night (comic album), the locked one says what opens it, « Ouvrir toutes les nuits » in the settings, endings per night, the rule of the chosen night before « Jouer ».
- [ ] Night 2: decor, three neutral faces, plan of the site drawn from its facts, ending panels (two tents full of strangers' shoes, empty car park, shuttle seller…), one per right person for the good endings.
- [ ] Confrontation screen: phrases, facts, then « Ce que les autres en disent », to read and not to select; accusations left (« Il te reste deux accusations »).
- [ ] End screen: the contradictions found side by side; with one missing, say that one was missing, not which.
- [ ] E2E: full proof by touch and keyboard, one proof only, each wrong place, covers and locks, migration of stored endings, going from one night to the other, plus the layout, contrast, accessibility, offline suites on the new screens.
- [ ] Commit.

## Après les tâches

Blind readers after Task 2, whole-branch review after Task 3, then the one-file version for the author to play. Night 3 waits for that test.
