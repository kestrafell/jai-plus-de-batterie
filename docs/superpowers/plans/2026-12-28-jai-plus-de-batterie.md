# J'ai plus de batterie : plan de construction

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** une nuit jouable dans le navigateur d'un téléphone, où deux contacts se contredisent et où chaque vérification coûte de la batterie.

**Architecture:** les règles sont des fonctions pures, sans interface ni horloge. Ink fournit les textes, les choix et leurs prix. Une boucle de jeu relie les deux et une interface HTML sans framework affiche l'état.

**Tech Stack:** TypeScript, Vite, Vitest, inkjs 2.4, Playwright déjà installé sur la machine (ne pas l'ajouter au projet).

**Spec:** `docs/superpowers/specs/2026-12-28-jai-plus-de-batterie-design.md`

## Global Constraints

- Tout le texte visible est en français. Le code est en anglais.
- Les prix vivent dans Ink, étiquette dans les crochets : `* [Écouter #cost:10]`. Aucun prix en double dans le code, sauf la sortie du mode Éco (4).
- Aucune requête vers un autre site, aucune collecte de données, aucun compte.
- Aucune marque réelle, aucun vrai numéro. L'interface ne copie ni iOS ni Android.
- L'imposteur veut 4,90 €. Aucune menace d'agression.
- Aucune information ne passe par la couleur, le son ou la vibration seuls.
- Code sous MIT, textes sous CC BY-SA 4.0, sons produits par le code.

## Review Focus

1. **Double appui rapide** sur un bouton payant : l'action est payée une seule fois (tâche 4).
2. **Téléphone mis en veille puis rallumé** : la batterie n'a pas fondu pendant l'absence (tâche 4).
3. **Prix supérieur ou égal à la réserve** : le bouton est désactivé et dit pourquoi, sauf Partir (tâches 1 et 5).
4. **Léo et Inès partis tous les deux** : la nuit se termine par « Vu », même sans limite de temps (tâche 1).
5. **Stockage du navigateur bloqué** : le jeu fonctionne, sans mémoriser les réglages (tâche 5).

## Fichiers

| Fichier | Rôle |
|---|---|
| `src/game/rules.ts` | Types, constantes et règles pures |
| `src/game/night.ts` | Tirage de la vérité et de la piste fausse |
| `story/nuit.ink` | Tous les textes de la partie |
| `tools/compile-ink.mjs` | Produit `src/story/nuit.json` |
| `src/story/story.ts` | Lecture d'Ink |
| `src/game/session.ts` | Horloge, messages, actions |
| `src/ui/*.ts`, `src/ui/style.css` | Page d'entrée, quatre écrans, réglages, sons |
| `tests/*.test.ts`, `tests/e2e/*.cjs` | Règles et histoire ; navigateur |

---

### Task 1: Règles et tirage

**Files:** Create `package.json`, `tsconfig.json`, `vite.config.ts`, `.gitignore`, `src/game/rules.ts`, `src/game/night.ts`. Test: `tests/rules.test.ts`, `tests/night.test.ts`.

**Interfaces:**
- Consumes: rien.
- Produces:

```ts
type Truth = 'A' | 'B'                       // A : Léo est vrai ; B : Inès est vraie
type Contact = 'leo' | 'ines'
type CheckId = 'hist' | 'photo' | 'vocal' | 'carte' | 'appel'
type Ending = 'arnaque' | 'rentre' | 'eteint' | 'vu'
interface Night { truth: Truth; wrong: CheckId }
interface GameState {
  night: Night; timed: boolean; battery: number; elapsed: number; eco: boolean
  checks: CheckId[]; patience: Record<Contact, number>
  arrived: Record<Contact, boolean>; ending: Ending | null; lucky: boolean
}
const ECO_EXIT_COST = 4
function drawNight(rng: () => number): Night            // night.ts, deux appels à rng
function newGame(night: Night, timed: boolean): GameState
function pointsTo(night: Night, check: CheckId): Truth
function proof(s: GameState): Truth | null              // deux pistes concordantes
function canAfford(s: GameState, cost: number): boolean // cost < battery
function canCheck(s: GameState, id: CheckId, cost: number): boolean
function canLeave(s: GameState, to: Contact): boolean
function tick(s: GameState, seconds: number): GameState
function arrive(s: GameState, who: Contact): GameState
function spend(s: GameState, cost: number): GameState
function check(s: GameState, id: CheckId, cost: number): GameState
function accuse(s: GameState, who: Contact, cost: number): GameState
function toggleEco(s: GameState): GameState
function leave(s: GameState, to: Contact, cost: number): GameState
```

Toutes les fonctions rendent un nouvel état. Une action interdite, ou jouée après la fin, rend l'état reçu.

- [ ] **Step 1:** `git init`, puis installer `vite vitest typescript` en dev et `inkjs` en dépendance. Scripts : `dev`, `build`, `preview`, `test` (`vitest run`). Ignorer `node_modules`, `dist` et `src/story/nuit.json`.
- [ ] **Step 2: écrire les tests.** `A` désigne `{truth:'A', wrong:'hist'}` et `g` désigne `newGame(A, true)` avec les deux contacts arrivés.

```ts
// night.test.ts : le deuxième nombre choisit la piste, seuils 0,4 / 0,6 / 0,8 / 0,9
expect(drawNight(seq(0.49, 0.39))).toEqual({ truth: 'A', wrong: 'hist' })
expect(drawNight(seq(0.5, 0.4))).toEqual({ truth: 'B', wrong: 'photo' })
expect(drawNight(seq(0, 0.6)).wrong).toBe('vocal')
expect(drawNight(seq(0, 0.8)).wrong).toBe('carte')
expect(drawNight(seq(0, 0.9)).wrong).toBe('appel')

// rules.test.ts
expect(newGame(A, true).battery).toBe(100)
expect(newGame(A, false).battery).toBe(60)
expect(tick(g, 100).battery).toBeCloseTo(65)
expect(tick(toggleEco(g), 100).battery).toBeCloseTo(85)
expect(tick(g, 290).ending).toBe('vu')                    // batterie vide
expect(tick(toggleEco(g), 300).ending).toBe('vu')         // 00:12
expect(tick(newGame(A, false), 9999)).toEqual(newGame(A, false))
expect(pointsTo(A, 'hist')).toBe('B'); expect(pointsTo(A, 'photo')).toBe('A')
expect(proof(run(g, 'hist', 'photo'))).toBeNull()
expect(proof(run(g, 'hist', 'photo', 'vocal'))).toBe('A')
expect(canCheck(toggleEco(g), 'photo', 8)).toBe(false)    // Éco : historique seul
expect(canCheck(toggleEco(g), 'hist', 3)).toBe(true)
expect(toggleEco(toggleEco(g)).battery).toBe(96)
expect(check(check(g, 'hist', 3), 'hist', 3).battery).toBe(97) // une fois par partie
expect(canAfford({ ...g, battery: 10 }, 10)).toBe(false)
expect(canLeave(newGame(A, true), 'leo')).toBe(false)     // attendre les deux contacts
expect(leave(g, 'ines', 20).ending).toBe('arnaque')
expect(leave(g, 'leo', 20)).toMatchObject({ ending: 'rentre', lucky: true, battery: 80 })
expect(leave({ ...g, battery: 20 }, 'leo', 20).ending).toBe('rentre')
expect(leave({ ...g, battery: 19 }, 'leo', 20)).toMatchObject({ ending: 'vu', battery: 0 })
expect(leave({ ...run(g, 'photo', 'vocal'), battery: 19 }, 'leo', 20).ending).toBe('eteint')
const noLeo = accuse(accuse(g, 'leo', 5), 'leo', 5)
expect(canLeave(noLeo, 'leo')).toBe(false); expect(canCheck(noLeo, 'appel', 20)).toBe(false)
expect(accuse(accuse(noLeo, 'ines', 5), 'ines', 5).ending).toBe('vu')
```

  Ajouter le même test « deux contacts partis » avec `timed: false`, et un test où l'Éco sans limite de temps ne bloque aucune vérification et ne coûte rien à quitter.
- [ ] **Step 3:** `npm test`. Attendu : échec, modules absents.
- [ ] **Step 4:** écrire `night.ts` et `rules.ts`.
- [ ] **Step 5:** `npm test`. Attendu : tout passe.
- [ ] **Step 6:** commit « Règles de la nuit et tirage ».

### Task 2: Histoire Ink

**Files:** Create `story/nuit.ink`, `tools/compile-ink.mjs`, `src/story/story.ts`. Modify `package.json`. Test: `tests/story.test.ts`.

**Interfaces:**
- Consumes: `Night`, `CheckId`, `Contact`, `Ending`, `pointsTo`.
- Produces:

```ts
type Action = { kind: 'check'; id: CheckId } | { kind: 'reply'; to: Contact }
  | { kind: 'accuse'; to: Contact } | { kind: 'open'; id: string } | { kind: 'leave'; to: Contact }
interface Option { key: string; text: string; cost: number; action: Action }
interface Line { from: Contact | 'nuit' | 'pub' | 'recit'; text: string; caption?: string }
class Story {
  constructor(night: Night)
  play(knot: string): Line[]          // joue un nœud, par ex. 'leo_0', 'check_hist', 'fin_vu'
  options(thread: Contact | 'actions'): Option[]
  choose(thread: Contact | 'actions', key: string): Line[]
}
```

Chaque contact a son propre flux inkjs (`SwitchFlow`), un troisième porte les actions communes. Les étiquettes d'un choix sont `cost`, `do` (`check:hist`, `reply:leo`, `accuse:ines`, `open:nuit_0`, `leave:leo`) et `key`. Celles d'une ligne sont `from` et `caption`. Le constructeur renseigne les variables Ink `verite` et `p_hist`, `p_photo`, `p_vocal`, `p_carte`, `p_appel` (`"A"` ou `"B"`, valeur de `pointsTo`).

**Nœuds à écrire**
- `leo_0` à `leo_3`, `ines_0` à `ines_3`, `nuit_0`, `nuit_1`, `pub_0`, `dernier_appel`.
- `check_*` : les dix textes viennent du tableau des vérifications de la spec, colonnes « Pointe vers A » et « Pointe vers B ».
- `explique_*` : les dix raisons du tableau « Piste fausse ».
- `averti_leo`, `averti_ines`, `parti_leo`, `parti_ines`.
- `fin_arnaque`, `fin_rentre`, `fin_eteint`, `fin_vu`, `chance`.
- Trois réponses et deux accusations par contact.

**Textes fixés :** `leo_0` : « Je suis en bas du parking, bouge pas. » `ines_0` : « c'est inès, de la soirée » puis « viens à l'arrêt observatoire, le N4 passe encore ». `chance` : « Tu as eu de la chance. » Le ton est sec, drôle et un peu gênant. Aucune réponse ne donne d'indice : son texte est le même dans les deux vérités.

- [ ] **Step 1: écrire les tests.**

```ts
const COSTS = { hist: 3, photo: 8, vocal: 10, carte: 15, appel: 20 }
// dans les 10 nuits possibles :
//  - les coûts des vérifications égalent COSTS ; répondre et accuser 5 ; ouvrir 2 ; partir 20
//  - play('check_'+id) rend un texte différent selon pointsTo, et identique à pointsTo égal
//  - play('explique_'+wrong) est non vide et différent entre A et B
//  - tous les nœuds listés existent et rendent au moins une ligne non vide
//  - toute ligne de check_vocal et de check_appel porte une caption non vide
//  - les nœuds leo_*, ines_*, nuit_*, pub_0 et les réponses donnent le même texte en A et en B
//  - leo_* ne contient jamais « chef »
//  - choisir une réponse chez Léo ne change pas les options d'Inès
```

- [ ] **Step 2:** `npm test`. Attendu : échec, module `story` absent.
- [ ] **Step 3:** écrire `compile-ink.mjs` avec `Compiler` de `inkjs/full`. Tout avertissement arrête la commande avec un code d'erreur. L'exécuter avant `dev`, `build` et `test` (script `ink`).
- [ ] **Step 4:** écrire `nuit.ink` puis `story.ts`.
- [ ] **Step 5:** `npm test`. Attendu : tout passe.
- [ ] **Step 6:** commit « Histoire Ink et lecture des choix ».

### Task 3: Preuve d'équilibre

**Files:** Test: `tests/balance.test.ts`.

**Interfaces:** Consumes `rules.ts`, `Story`. Produces : rien.

Le test parcourt les 10 nuits avec leur probabilité exacte, sans hasard. Les prix sont lus dans `Story`. `win` est la probabilité de finir par `rentre` ou `eteint`.

- [ ] **Step 1: écrire les tests.**

```ts
expect(win(leaveBlind)).toBeCloseTo(0.5)
expect(win(follow('hist'))).toBeCloseTo(0.6)
for (const id of CHECKS) expect(win(follow(id))).toBeLessThanOrEqual(0.9 + 1e-9)
for (const trio of allTrios) expect(win(untilProof(trio), { timed: true, seconds: 60 })).toBeCloseTo(1)
expect(win(untilProof(['hist', 'photo', 'vocal']), { timed: true, seconds: 150 })).toBeCloseTo(1)
expect(win(untilProof(['hist', 'photo', 'vocal']), { timed: false })).toBeCloseTo(1)
// pour chaque vérité et chaque mode : une suite d'actions explicite atteint chacune des quatre fins
```

- [ ] **Step 2:** `npm test`. Attendu : tout passe. Un échec révèle un défaut des tâches 1 ou 2, à corriger là-bas, sans toucher aux valeurs attendues.
- [ ] **Step 3:** commit « Preuve d'équilibre ».

### Task 4: Déroulement d'une partie

**Files:** Create `src/game/session.ts`. Test: `tests/session.test.ts`.

**Interfaces:**
- Consumes: `rules.ts`, `Story`, `Option`, `Line`.
- Produces:

```ts
interface View {
  state: GameState; clock: string                      // '23:47' à '00:12'
  threads: Record<Contact | 'nuit' | 'pub', Line[]>
  options: (Option & { enabled: boolean; reason?: string })[]
  epilogue: Line[]                                      // vide avant la fin
}
class Session {
  constructor(night: Night, timed: boolean)
  view(): View
  advance(seconds: number): void
  act(key: string): void
  toggleEco(): void
  pause(): void
  resume(): void
  subscribe(fn: (v: View) => void): () => void
}
```

**Arrivée des messages** (secondes, ou nombre d'actions sans limite de temps) :

| Nœud | s | actions | Nœud | s | actions |
|---|---|---|---|---|---|
| `leo_0` | 0 | 0 | `ines_1` | 80 | 4 |
| `ines_0` | 10 | 0 | `leo_2` | 120 | 5 |
| `nuit_0` | 25 | 1 | `ines_2` | 150 | 6 |
| `leo_1` | 45 | 2 | `nuit_1` | 180 | 7 |
| `pub_0` | 60 | 3 | `leo_3` | 210 | 8 |
| | | | `ines_3` | 225 | 9 |
| | | | `dernier_appel` | 270 | jamais |

Un contact parti n'écrit plus. `nuit_*` et `pub_0` affichent un titre gratuit, et leur contenu coûte 2. `epilogue` contient la fin, puis `chance` si `lucky`, puis `explique_*`.

Raisons d'un bouton désactivé : « Pas assez de batterie », « Indisponible en Éco ».

- [ ] **Step 1: écrire les tests.**

```ts
// horloge : advance(180) → '00:02' ; advance(300) → '00:12' et fin 'vu' (en Éco)
// les deux destinations sont proposées après advance(10), jamais avant
// act(key) deux fois de suite avec la même clé : une seule dépense      (Review Focus 1)
// pause() ; advance(600) ; resume() : batterie inchangée                (Review Focus 2)
// advance(600) en un seul appel, sans pause : au plus 1 s est comptée   (Review Focus 2)
// deux accusations : averti_leo, puis parti_leo, puis plus aucun leo_*
// sans limite de temps : advance ne change rien, le tableau « actions » est suivi
// après la fin : act et advance ne changent plus rien
```

  Les tests avancent par pas de 1 s avec une fonction `run(session, seconds)`.
- [ ] **Step 2:** `npm test`. Attendu : échec, module absent.
- [ ] **Step 3:** écrire `session.ts`.
- [ ] **Step 4:** `npm test`. Attendu : tout passe.
- [ ] **Step 5:** commit « Déroulement d'une partie ».

### Task 5: Interface jouable

**Files:** Create `index.html`, `src/main.ts`, `src/ui/{entry,lock,thread,map,end,settings,sound}.ts`, `src/ui/style.css`. Test: `tests/e2e/play.cjs`.

**Interfaces:**
- Consumes: `Session`, `View`, `drawNight`.
- Produces: `loadSettings(): Settings`, `saveSettings(s: Settings): void`, avec `Settings { timed: boolean; contrast: boolean; reducedMotion: boolean; sound: boolean; endings: Ending[] }`.

**Décisions**
- Page d'entrée : titre, « Un jeu. Environ 3 minutes. », règle « Cinq vérifications. Une seule se trompe. Deux qui concordent font une preuve. », bouton Jouer, réglages.
- Les écrans suivent les croquis de la section 5 de la spec. Chaque bouton payant affiche son prix.
- La vue Carte est un dessin SVG accompagné du même contenu en texte.
- Les messages arrivent dans une zone `role="log"`. La batterie n'est annoncée qu'à 50, 25 et 10.
- L'écran de fin liste les cinq pistes : trouvée ou manquée, et laquelle était fausse. Bouton « Rejouer ».
- `visibilitychange` appelle `pause` et `resume`.
- Les sons (vibration, klaxon, souffle) sont produits par Web Audio, après l'appui sur Jouer.
- `?nuit=A-hist` impose une nuit, pour les tests.

- [ ] **Step 1: écrire `play.cjs`** avec `require('playwright')` et l'horloge simulée (`page.clock`), sur `vite preview`, écran de 360 × 740 :

```js
// 1. ?nuit=A-hist : Jouer, 10 s, photo, vocal, Aller au parking → « Rentré », sans « chance »
// 2. ?nuit=B-hist : partir au parking → « Arnaqué »
// 3. Éco : la photo est désactivée et sa raison est lisible
// 4. localStorage qui lève une erreur : une partie se termine quand même   (Review Focus 5)
// 5. réserve basse : « Pas assez de batterie » visible, Partir reste actif  (Review Focus 3)
// 6. aucune requête hors de l'origine, aucune erreur en console
```

- [ ] **Step 2:** `npm run build && npm run e2e`. Attendu : échec, page vide.
- [ ] **Step 3:** écrire l'interface.
- [ ] **Step 4:** `npm run build && npm run e2e`. Attendu : tout passe. Regarder une capture de chaque écran.
- [ ] **Step 5:** commit « Interface jouable ».

### Task 6: Accessibilité, hors connexion et publication

**Files:** Create `public/manifest.webmanifest`, `public/icon.svg`, `src/sw.js`, `README.md`, `LICENSE-CODE`, `LICENSE-CONTENT`, `tests/e2e/access.cjs`. Modify `vite.config.ts`, `src/ui/style.css`.

**Interfaces:** Consumes : tout. Produces : un dossier `dist/` à déposer sur n'importe quel hébergeur statique (`base: './'`).

Le service worker reçoit la liste exacte des fichiers produits, écrite par un petit plugin dans `vite.config.ts`, et les met tous en cache à l'installation.

- [ ] **Step 1: écrire `access.cjs`.**

```js
// 1. une partie complète au clavier seul (Tab, Entrée), avec un focus toujours visible
// 2. 320 px de large et texte à 200 % : aucun défilement horizontal, Partir atteignable
// 3. contraste d'au moins 4,5:1 en mode normal et Éco, 7:1 en contraste élevé (couleurs calculées)
// 4. mouvements réduits : aucune animation active
// 5. après un premier chargement, hors connexion : la page se recharge et une partie démarre
// 6. le vocal affiche son sous-titre avec le son coupé
```

- [ ] **Step 2:** `npm run e2e`. Attendu : échec sur le point 5 au moins.
- [ ] **Step 3:** compléter styles, service worker et manifeste.
- [ ] **Step 4:** écrire le README : le jeu, comment le lancer, comment le tester, licences, protocole d'essai à cinq personnes (section 9 de la spec).
- [ ] **Step 5:** `npm test && npm run build && npm run e2e`. Attendu : tout passe.
- [ ] **Step 6:** commit « Accessibilité, hors connexion et README ».

## Après le plan

La publication en ligne et l'essai avec cinq personnes demandent ton accord et tes contacts. Ils ne font pas partie des tâches.
