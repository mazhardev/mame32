# Project Status

_Last updated: 2026-12-22_

## Summary

| Area | Status |
| --- | --- |
| Platform (Phase 1) | ✅ complete |
| Games playable | 357 of 357 catalogued |
| Current phase | Full catalog complete — polish, balance and bug fixes |

Games are only marked complete when they genuinely launch and play. Anything
not yet built would appear in the catalog as **Planned** and could not be
started; today every catalogued game is playable.

## Work split

Two agents are working on this repository. See `COORDINATION.md` for the full
agreement and the running handoff log.

- **ChatGPT** owns gameplay: `src/games/<game-id>/**` and `src/games/registry.ts`.
- **Claude** owns the platform: pages, navigation, search, catalog presentation,
  themes, accessibility, global CSS, storage and save data, statistics, coins,
  daily challenges, the shared game SDK, `src/games/_shared/**`, PWA/offline,
  build tooling, and this document.

---

## Platform features

| Feature | Status |
| --- | --- |
| Vite + React + TypeScript (strict) project | ✅ |
| Routing (real paths, prerendered static HTML per route) | ✅ |
| SEO: per-page meta, canonical, JSON-LD, sitemap, robots.txt, llms.txt, OG image | ✅ |
| SEO: keyword collection pages, visible FAQs matching FAQPage schema, git-based sitemap lastmod, IndexNow, llms-full.txt (see SEO.md) | ✅ |
| Custom domain gamesplayland.online (GitHub Pages) | ✅ |
| Design system (CSS variables, dark/light/system) | ✅ |
| Home page (featured, recent, continue, popular, categories) | ✅ |
| All Games page (filters + sorting) | ✅ |
| Categories + per-category pages | ✅ |
| Instant client-side search | ✅ |
| Favorites | ✅ |
| Game detail page (instructions, controls, stats, achievements, related) | ✅ |
| Achievements page | ✅ |
| Statistics page | ✅ |
| Settings page (audio, gameplay, appearance, data, resets) | ✅ |
| Privacy + About pages | ✅ |
| localStorage layer with in-memory fallback | ✅ |
| IndexedDB service with versioned migrations | ✅ |
| StorageService abstraction | ✅ |
| Statistics tracking (per game + global) | ✅ |
| Achievement system (24 global + per-game) | ✅ |
| Coin system + cosmetics unlocking | ✅ |
| Daily challenge (deterministic, local) | ✅ |
| Export / import save data with validation | ✅ |
| Game SDK: GameShell, loop, input manager, particles, collision | ✅ |
| Shared card, word, board and sports utilities | ✅ |
| Shared puzzle kit (save/resume, level packs, grid cursor, maze, match-three) | ✅ |
| Difficulty picker in the game toolbar | ✅ |
| Full-screen play on every device (iPhone included): controls always on screen, landscape handheld layout, scale-to-fit, in-game help | ✅ |
| Responsive canvas with devicePixelRatio handling | ✅ |
| PWA (manifest, service worker, generated icons) | ✅ |
| Error boundary per game | ✅ |
| Storage-failure handling | ✅ |
| Reset options with confirmation | ✅ |
| Production build verified | ✅ |

### Tests

2,315 passing across 270 files: storage, achievements, seeded randomness, the game loop, the game shell (including the difficulty picker and result actions), the shared puzzle and match-three engines, a mount-and-click smoke test for every registered game, and rule tests for the game engines. Generated level packs (Unblock, Sokoban) are re-verified against their solvers in the tests, and the simulation and strategy games include scripted-player balance tests that check every difficulty can be won. Pip Quest's 20 levels are proved finishable by a jump-reachability search, Snow Rollers and Bubble Buddies check every stage layout the same way and test that each boss can be beaten, and Candy Match's 120 saga levels are calibrated by a bot (`scripts/calibrate-candy.ts`) and a test replays a sample of them within their move limits. Carrom tests its disc physics, the queen and foul rules and the computer's shot choice; Blast Maze tests blasts, chain reactions, power-ups, stage generation and bosses, and plays bot matches to check bots rarely blow themselves up and every match finishes. Slingshot Siege replays a recorded winning set of shots for each of its 30 levels (`scripts/solve-slingshot.ts`) and checks every fort stands still when left alone; Dojo Duel tests hits, high/low blocking, throws, projectiles, combos and supers, and that computer fights always finish; Nebula Pinball keeps balls on the table through long random play and tests locks, multiball, ball save and tilt; Lane Rush has a track-reading bot run 3 km on every difficulty without crashing. Marble Chain has a bot clear all 15 levels on Normal while a careless one loses the later ones, and tests matching, combos, gap closing and power marbles; Garden Guard has a planning bot win every level on Easy (and on Normal at least some of the time) while an idle gardener loses, and tests each defender and pest; Neon Serpents tests growth, boosting, head-on and body collisions, and that computer snakes forage, dodge and respawn; Snip Snack replays a stored three-star solution for each of its 15 levels (`scripts/check-snip-snack.ts` reports the timing slack) and checks each step still works a frame early or late. Cricket Fielding tests boundaries, catches and dropped catches, run-outs and safe runs, and plays full innings with a fielding bot to check the rules hold and that a good fielder defends the target on Easy and Normal (`scripts/check-cricket-fielding.ts` reports win rates for a skilled, a beginner and an idle fielder). The ten newest games test their rules and generators: Crown Regions checks generated grids have exactly one solution and connected regions; Number Path checks its 90 stored levels and the uniqueness of the small ones; Arrow Escape checks boards can always be cleared and spots deadlocks; Alchemy Lab checks every element is reachable and that following hints finishes the book; Word Groups checks its 30 puzzles; Equation Guess checks evaluation, validity and repeated-symbol marking; Hexa Sort checks slides, clears and chains; Fruit Fusion checks resting, fusing, pushing apart and the overflow line; Turf Painter checks trails, claims, knockouts and the goal. `src/data/linking.test.ts` checks the internal linking: every game has at least four inbound related links, every topic hub is valid, and every link in page copy points to a real page.

---

## Games

<!-- games:start -->
**357 of 357 games playable.** Generated by `node scripts/update-status.mjs`; a game is ticked only when its folder registers a playable definition.

### Arcade (55/55)

- [x] Peg Pop
- [x] Brick Volley
- [x] Number Snake
- [x] Light Trails
- [x] Wall Trap
- [x] Beetle Barrage
- [x] Blob Feast
- [x] Stick Bridge
- [x] Rope Tug
- [x] Sumo Shove
- [x] Beat Tiles
- [x] Freeze Run
- [x] Snake
- [x] Block Drop
- [x] Pong
- [x] Brick Breaker
- [x] Alien Defender
- [x] Asteroid Blaster
- [x] Maze Muncher
- [x] Road Hopper
- [x] Sky Hopper
- [x] Cloud Jumper
- [x] Bubble Shooter
- [x] Fruit Slice
- [x] Whack-a-Mole
- [x] Stack Tower
- [x] Spiral Drop
- [x] Color Switch
- [x] Rhythm Runner
- [x] Endless Runner
- [x] Jetpack Runner
- [x] Dino Runner
- [x] Missile Defense
- [x] Lunar Lander
- [x] Space Shooter
- [x] Alien Shooter
- [x] Tank Battle
- [x] Cannon Shooter
- [x] Archery Challenge
- [x] Knife Throw
- [x] Falling Blocks
- [x] Ball Bounce
- [x] Pip Quest
- [x] Snow Rollers
- [x] Bubble Buddies
- [x] Blast Maze
- [x] Nebula Pinball
- [x] Fruit Fusion
- [x] Turf Painter
- [x] Hungry Hole
- [x] Trap Trek
- [x] Rope Rush
- [x] Crowd Surge
- [x] Lane Rush
- [x] Neon Serpents

### Puzzle (53/53)

- [x] Germ Buster
- [x] Roll the Block
- [x] Klotski
- [x] Color Flood
- [x] Five Lines
- [x] Puzzle Cube
- [x] Pair Link
- [x] Calcudoku
- [x] Line Logic
- [x] Knot Undo
- [x] Locked Room
- [x] Shield Sketch
- [x] Pin Drop Rescue
- [x] Shelf Sort
- [x] Trio Tiles
- [x] Bus Board
- [x] Sand Slide
- [x] Bolt Out
- [x] Pixel Pour
- [x] Sudoku
- [x] Number Merge 2048
- [x] Minesweeper
- [x] Sliding Puzzle
- [x] Jigsaw Puzzle
- [x] Match Three
- [x] Candy Match
- [x] Block Puzzle
- [x] Water Sort
- [x] Ball Sort
- [x] Pipe Connect
- [x] Flow Connect
- [x] Connect the Dots
- [x] Tangram
- [x] Tower of Hanoi
- [x] Lights Out
- [x] Nonogram
- [x] Kakuro
- [x] Maze
- [x] Escape Maze
- [x] Sokoban
- [x] Unblock Puzzle
- [x] Parking Puzzle
- [x] Chess Puzzle
- [x] Memory Match
- [x] Spot the Difference
- [x] Hidden Object
- [x] Pattern Puzzle
- [x] Marble Chain
- [x] Snip Snack
- [x] Crown Regions
- [x] Number Path
- [x] Hexa Sort
- [x] Arrow Escape

### Word (22/22)

- [x] Five Letter Word
- [x] Hangman
- [x] Crossword
- [x] Tile Word Builder
- [x] Word Search
- [x] Word Scramble
- [x] Anagram
- [x] Typing Challenge
- [x] Speed Typing
- [x] Letter Connect
- [x] Guess the Word
- [x] Vocabulary Quiz
- [x] Spelling Challenge
- [x] Word Ladder
- [x] Categories
- [x] Finish the Word
- [x] Missing Letters
- [x] Word Builder
- [x] Letter Grid
- [x] Guess the Phrase
- [x] Hive Words
- [x] Word Groups

### Board (30/30)

- [x] Royal Game of Ur
- [x] Tigers and Goats
- [x] Shut the Box
- [x] Xiangqi
- [x] Liar's Dice
- [x] Farkle
- [x] Yacht Dice
- [x] Ultimate Tic-Tac-Toe
- [x] Dots and Boxes
- [x] Chess
- [x] Checkers
- [x] Tic-Tac-Toe
- [x] Connect Four
- [x] Reversi
- [x] Ludo
- [x] Snakes and Ladders
- [x] Backgammon
- [x] Nine Men's Morris
- [x] Chinese Checkers
- [x] Gomoku
- [x] Mancala
- [x] Sea Battle
- [x] Hex
- [x] Mastermind
- [x] Peg Solitaire
- [x] Carrom
- [x] Dominoes
- [x] Tile Solitaire
- [x] Go
- [x] Draughts Variants

### Card (25/25)

- [x] Call Break
- [x] Court Piece
- [x] Durak
- [x] Cheat
- [x] Go Fish
- [x] Card Crawl
- [x] Hand Rush
- [x] Klondike Solitaire
- [x] Spider Solitaire
- [x] FreeCell
- [x] Pyramid Solitaire
- [x] TriPeaks
- [x] Blackjack
- [x] Poker vs Computer
- [x] Three Card Game
- [x] Rummy vs Computer
- [x] Color Match Card Game
- [x] War
- [x] Crazy Eights
- [x] Hearts vs AI
- [x] Spades vs AI
- [x] Memory Cards
- [x] Higher or Lower
- [x] Baccarat
- [x] Golf Solitaire

### Sports (28/28)

- [x] Ski Dash
- [x] Hand Cricket
- [x] Beach Volley
- [x] Shuttle Smash
- [x] Kabaddi Raid
- [x] Car Ball
- [x] Big Head Kick
- [x] Basketball Shot
- [x] Penalty Shootout
- [x] Soccer Free Kick
- [x] Cricket Batting
- [x] Cricket Bowling
- [x] Cricket Super Over
- [x] Cricket Fielding
- [x] Tennis
- [x] Table Tennis
- [x] Air Hockey
- [x] Golf
- [x] Mini Golf
- [x] Bowling
- [x] Baseball Batting
- [x] Pool
- [x] Darts
- [x] Archery
- [x] Boxing
- [x] Sprint Race
- [x] Bike Race
- [x] Horse Race Simulation

### Racing (17/17)

- [x] Crash Derby
- [x] Wobble Race
- [x] Top Down Car Racing
- [x] Formula Racing
- [x] Drift Challenge
- [x] Traffic Racer
- [x] Highway Racer
- [x] Motorcycle Racing
- [x] Hill Racer
- [x] Parking Challenge
- [x] Truck Driving
- [x] Boat Racing
- [x] Jet Ski Racing
- [x] Space Racing
- [x] Circuit Racing
- [x] Endless Traffic Driving
- [x] Police Chase

### Action (22/22)

- [x] Split Pop
- [x] Patang Fight
- [x] Charge Climb
- [x] Peak Grind
- [x] Dig and Build
- [x] Night Swarm
- [x] Flop Fighters
- [x] Zombie Survival
- [x] Space Combat
- [x] Tank Shooter
- [x] Target Shooting
- [x] Duck Target
- [x] Quick Draw
- [x] Precision Target
- [x] Cannon Battle
- [x] Robot Shooter
- [x] Alien Invasion
- [x] Asteroid Defense
- [x] Survival Arena
- [x] Boss Battle
- [x] Dungeon Shooter
- [x] Dojo Duel

### Strategy / Simulation (26/26)

- [x] Dice Domains
- [x] Land Baron
- [x] Manor Mystery
- [x] Critter Clash
- [x] Merge Legion
- [x] Tower Defense
- [x] Mini City Builder
- [x] Farm Simulator
- [x] Business Simulator
- [x] Restaurant Simulator
- [x] Shop Simulator
- [x] Idle Factory
- [x] Idle Miner
- [x] Clicker Empire
- [x] Cookie Factory
- [x] Mini Civilization
- [x] Kingdom Builder
- [x] Army Strategy
- [x] Castle Defense
- [x] Resource Manager
- [x] Stock Market Simulator
- [x] Trading Simulator
- [x] Airport Manager
- [x] Hotel Manager
- [x] Mini Tycoon
- [x] Garden Guard

### Educational (20/20)

- [x] Math Quiz
- [x] Math Racing
- [x] Multiplication Challenge
- [x] Geography Quiz
- [x] Country Guess
- [x] Flag Quiz
- [x] Capital City Quiz
- [x] Periodic Table Quiz
- [x] Science Quiz
- [x] History Quiz
- [x] Programming Quiz
- [x] Typing Tutor
- [x] Alphabet Game
- [x] Kids Counting
- [x] Memory Training
- [x] Mental Math
- [x] Language Vocabulary
- [x] Vocabulary Challenge
- [x] Shape Matching
- [x] Color Learning

### Casual (26/26)

- [x] Pocket Pet
- [x] Bingo
- [x] Deep Hook
- [x] Hue Hide
- [x] Smash Lab
- [x] Jumping Ball
- [x] Falling Ball
- [x] Stack Blocks
- [x] Bottle Flip
- [x] Coin Toss
- [x] Rock Paper Scissors
- [x] Spin the Wheel
- [x] Reaction Timer
- [x] Reflex Test
- [x] Click Speed Test
- [x] Aim Trainer
- [x] Perfect Timing
- [x] Balance Game
- [x] Keep the Ball Up
- [x] Catch Falling Objects
- [x] Avoid Obstacles
- [x] Endless Jumper
- [x] Circle Jump
- [x] Color Tap
- [x] Slingshot Siege
- [x] Alchemy Lab

### Creative (10/10)

- [x] Local Pictionary
- [x] Pixel Art
- [x] Coloring Game
- [x] Paint by Number
- [x] Drawing Guess
- [x] Logo-Style Quiz
- [x] Shape Drawing
- [x] Connect-the-Dots Drawing
- [x] Mandala Coloring
- [x] Character Dress-Up

### Brain / Logic (23/23)

- [x] Face Finder
- [x] Make 24
- [x] Brain Twist
- [x] Simon Memory
- [x] Memory Sequence
- [x] Pattern Recognition
- [x] Number Sequence
- [x] Logic Grid
- [x] Matchstick Puzzle
- [x] Balance Puzzle
- [x] Logic Deduction
- [x] Guess the Number
- [x] Bulls and Cows
- [x] Code Breaker
- [x] Binary Puzzle
- [x] Math Puzzle
- [x] Cryptogram
- [x] Chess Tactics
- [x] Reaction Test Pro
- [x] Memory Test
- [x] IQ Challenge
- [x] Brain Training Collection
- [x] Equation Guess
<!-- games:end -->

---

## Architecture decisions

1. **Real paths, prerendered.** `BrowserRouter` plus `scripts/prerender.ts`. Every public route gets its own static HTML with metadata, JSON-LD and readable content, so search engines and AI crawlers that do not run JavaScript still see each page. `404.html` is the SPA fallback. Legacy `/#/` links redirect on load.
2. **Served from the domain root.** `base: '/'` at https://gamesplayland.online. `siteUrl` in `src/config/site.ts` is the single source for canonical URLs and the sitemap.
3. **Registry supersedes planned entries.** `plannedGames.ts` lists the whole
   roadmap; `games/registry.ts` lists what is actually implemented. The catalog
   drops a planned entry as soon as a real game with that id is registered, so
   the two can never disagree.
4. **The shell owns lifecycle, games own gameplay.** `GameShell` handles pause,
   restart, fullscreen, session timing, statistics, achievements and the result
   screen. This keeps each game small and makes the behaviour consistent.
   Full-screen play is a fixed overlay (`useExpandMode`) rather than relying on
   the Fullscreen API alone, because iPhone Safari has no element fullscreen; the
   API is used on top where it exists. `FitToStage` measures each game's natural
   size and scales it down only when it is larger than the screen, so all 253
   games keep their controls visible without per-game layout code.
5. **No React state in game loops.** High-frequency values live in refs and
   engine objects; React renders menus, HUD and overlays only.
6. **Loops stop, not idle.** `GameLoop` cancels its animation frame when paused
   or when `visibilityState` is `hidden`, so nothing runs off-screen. A loop
   rebuilt by a resize inherits the current pause state.
7. **One funnel for played time.** `addPlayTime` is the only function that
   accumulates play time, for both the per-game record and the profile total.
   `recordGameComplete` stores its `durationMs` on the score-history entry only,
   so a shell that reports both cannot double-count.
8. **Serialised statistics writes.** Every read-modify-write on a statistics
   record goes through a per-game promise queue, so concurrent updates from a
   round ending and a play-time flush cannot discard each other.
9. **Storage degrades, never throws.** Every IndexedDB call resolves to `null`
   when storage is unavailable, and `localStorage` falls back to memory.
   Private-browsing users can still play.
10. **Audio is synthesised.** All effects are generated with the Web Audio API,
    so no audio files ship and there are no licensing questions.
11. **Icons are generated locally.** `scripts/generate-icons.mjs` writes real
    PNGs with a hand-rolled encoder, keeping every asset original and offline.
12. **Shared sports physics.** `_shared/sports/physics.ts` holds projectile
    integration, point/wall/floor bounces and an oscillating power meter.
    Basketball Shot and Penalty Shootout use it; later sports games should too.
13. **Difficulty lives in the shell.** Every game gets an Easy / Normal / Hard
    picker in the toolbar unless its definition sets `difficultyPicker: 'in-game'`
    (it draws its own) or `'none'` (difficulty has no effect). Changing difficulty
    mid-round asks first, then remounts the game so it starts clean.
14. **Puzzles are generated with proof.** Generators only emit puzzles a solver has
    verified: line-solvable nonograms, single-solution Kakuro (with a few givens
    where needed), solvable Lights Out (GF(2) elimination), spanning-tree pipe
    networks, Hamiltonian-path flows, and exact-minimum Unblock and Sokoban packs
    built by `scripts/gen-puzzle-levels.ts`.
15. **Level packs per difficulty.** Level-based games use `usePackLevels`
    (`_shared/puzzle/levels.ts`): each difficulty is its own pack, the next level
    unlocks when the previous one is solved, the best result per level lives in
    the game's progress record, and the result screen offers "Next level".

---

## Catalog notes

The brief listed 260 titles, seven of which were exact duplicates of another
entry under a different heading (Sky Hopper, Tower Defense, Number Merge,
Picross, Classic Solitaire, Twenty-One and Mastermind Challenge). Those are
catalogued once each, giving **252 distinct games**.

---

## Known issues

- **Browser QA of the newest puzzles is partial.** Every new game passes its rule
  tests and the mount smoke test, and most were checked in the browser. Escape
  Maze, Flow Connect drawing, Tangram, Jigsaw dragging, Spot the Difference, Hidden
  Object and Pattern Puzzle still need a hands-on play-through on a phone and a
  desktop.
- **Main bundle size.** Every game definition (with its instructions text) is
  bundled eagerly so the catalog and search work offline; the main chunk is about
  320 kB (99 kB gzipped). Consider moving long instruction text into the lazy game
  chunk as the catalog grows.
- **Thin tests on the newer games.** Aim Trainer, Memory Match, Hangman, Simon
  Memory, Water Sort, Word Search, Blackjack and Klondike have 2–4 engine tests
  each. They need rule tests on par with Snake or Minesweeper.
- **Code style.** Several of those game folders are written in a compressed,
  one-line-per-function style. Run `npm run format` and split the long lines
  before extending them.
- React Router v7 future-flag warnings in the console (harmless).
