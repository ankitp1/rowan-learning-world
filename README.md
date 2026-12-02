# Rowan's Learning World

A private, offline-first learning adventure designed for a 5-year-old child: phonics and arithmetic at the core, high-interest exploration and gamification on top.

Runs seamlessly on **Android TV** (via remote control D-pad), **Tablets**, and **Desktop/Mobile browsers** from a single unified TypeScript codebase.

* **Live Hosted Web App:** [https://rowan-learning-world-ap1.web.app](https://rowan-learning-world-ap1.web.app)
* **Android TV APK:** Built in `android-tv/` with offline asset bundling.

---

## Visual Showcase

### 1. Hub Map & Daily Voyage Hero Card
The main command center displays the child's daily routine, active companion, star bank, real-world quest, and islands.
![Hub Map](docs/screenshots/hub-map.png)

### 2. Daily Voyage Selection (5×2 Curriculum Grid)
On weekend Free Choice days, the child can choose any of the 10 reading or math activities, or tap "Surprise Pick!".
![Daily Voyage](docs/screenshots/daily-voyage.png)

### 3. World Explorer & Geography Island
Interactive SVG maps, continent exploration, and country trivia.
![World Explorer](docs/screenshots/world-map.png)

### 4. Geography & Flag Trivia
Real-world flag identification with visual aids, facts, and hints.
![Flag Trivia](docs/screenshots/flag-trivia.png)

### 5. Number Maze Navigation
Spatial reasoning and number-order maze pathfinding designed for TV D-pad and touch.
![Number Maze](docs/screenshots/number-maze.png)

### 6. Rush Hour: Traffic Jam Sliding Puzzle (40 Cards & Custom SVG Cars)
Adaptive sliding vehicle puzzle with custom top-down SVG cars & trucks, 40 BFS-verified challenge cards across 4 difficulty tiers, Chromecast Grab & Drive mode, and kid-friendly "Why?" explanations.
![Rush Hour](docs/screenshots/rush-hour.png)

### 7. Battleship: Naval Explorer
Coordinate-based tactical naval fleet battle with 5×5, 6×6, and 7×7 grids, strategic hunt AI, and Sonar Ping radar reconnaissance.
![Battleship](docs/screenshots/battleship.png)

### 8. Robot Turtles: Code & Go
Early coding and debugging puzzle with 20 BFS-verified levels, custom SVG armored turtle, meltable ice walls, laser beam animation, and step-by-step bug highlighting.
![Robot Turtles](docs/screenshots/robot-turtles.png)

### 9. Connect Four (1P Adaptive & 2P Couch Mode)
3D royal-blue SVG slotted rack with embossed Red Star & Gold Crown discs, 6×5 Junior and 7×6 Classic boards, adaptive AI buddy (Gentle / Smart / Master), and 2-Player couch mode.
![Connect Four](docs/screenshots/connect-four.png)

### 10. Track Builder: Steam Train Logic Puzzle
24 verified rail-rotation puzzles across 4 tiers with top-down SVG meadows, bridges, live golden path tracing, and an animated SVG steam locomotive.
![Track Builder](docs/screenshots/track-builder.png)

### 11. Junior Sudoku (4×4 & 6×6 Animals, Shapes & Numbers)
24 verified logic puzzles with pastel color-coded sub-boxes, switchable custom SVG Animals/Shapes/Numbers tokens, deductive "Why?" hints, and 1-tap `▶ Fill 1 Spot` scaffolding.
![Junior Sudoku](docs/screenshots/junior-sudoku.png)

### 12. Offline & Flight Mode (Auto-Detect No-Wi-Fi Travel)
100% of games run locally offline with automatic Wi-Fi loss detection, HTML5 AppCache (`offline.appcache`) for older iPads (iOS 9.3.5), and full PWA precaching for modern tablets and phones.
![Offline Mode](docs/screenshots/offline-mode.png)

---

## Core Systems & Learning Architecture

### 1. Daily Voyage & The "Effort Over Perfection" Engine
Kids focus best in short 10–15 minute daily rounds. The Daily Voyage gates arcade games behind educational practice:
* **Structured Weekdays (Monday–Thursday)**:
  * **Monday**: Word Builder *(Reading)* & Coin Count *(Math)*
  * **Tuesday**: Rhyme Ropes *(Reading)* & Number Bonds Bridge *(Math)*
  * **Wednesday**: Blend the Plank *(Reading)* & Treasure Add *(Math)*
  * **Thursday**: Sight-Word Cannon *(Reading)* & Sneaky Thief *(Math)*
* **Unstructured Weekends (Friday, Saturday & Sunday)**:
  * Zero forced routine. Free choice across all 10 curriculum apps in a clean 5×2 grid.
  * **🎲 Surprise Pick!**: Generates a mystery challenge for the child.
* **Effort Over Perfection (Grit Stars)**:
  * Scoring 5/5 on the first attempt awards **+5 Bonus Stars** and confetti.
  * If a mistake is made, the child is never locked out. A single tap on **`🔁 Try Again (+2 Grit Stars! ⭐)`** gives fresh questions from the same skill—rewarding resilience and perseverance rather than penalizing mistakes. Completing the retry unlocks Games Island.
* **Track Nudging**: If a child repeatedly chooses the same subject, the companion gently nudges: *"💡 You've been a Math Master! Ready to show your super Reading powers today?"*
* **Parent Override**: Accessible from both the Voyage screen and locked island modals.

### 2. Physical Real-World Missions (71 Screen-Free Quests)
A dedicated `🏡 Real-World Mission` card on the Hub map prompts the child to explore their physical home:
* **Phonics**: Sound hunts for beginning sounds (/b/, /s/, /m/, /t/, /c/, /p/, /f/, etc.), digraphs (/sh/, /ch/, /th/, /wh/), and blends (/st/, /sp/, /cl/, /gr/, /fl/).
* **Rhymes & Endings**: Rhyme hunts (cat/hat, frog/dog, star/car) and ending consonants.
* **Real-World Math**: Counting pairs of socks by twos (2, 4, 6), counting hallway doors, spotting clock digits, dividing 10 crayons into 5 and 5, counting window panes.
* **Shapes & Textures**: Searching for triangle coat hangers, oval spoons, cylinders, rough vs. smooth textures, and cold vs. warm tactile exploration.
* **Family & World Connections**: Clapping family name syllables, kitchen spice safari (cinnamon & cardamom), airplane packing, asking parents about childhood games, and kindness high-fives.
* Complete with speech narration, celebratory confetti, and +2 real-world star rewards.

### 3. Curriculum Mini-Apps & Games
* **Reading & Phonics**:
  * **Word Builder**: Tap or drag letter tiles to spell target phonics patterns.
  * **Blend the Plank**: Sound out phonetic wooden planks.
  * **Sight-Word Cannon**: Visual targeting and reading of high-frequency words.
  * **Rhyme Ropes**: Swing across matching rhymes.
  * **Group Names**: Animal packs, collective nouns (pride of lions, pod of whales), and irregular plurals.
  * **Captain's Log**: Following multi-step written explorer directions.
  * **Mystery Story**: Read passages, uncover clues, and solve the riddle.
* **Math & Arithmetic**:
  * **Number Bonds Bridge**: Fix bridges by finding combinations that make 10 or 20.
  * **Coin Count**: Identify coins, tally values, and compare piles.
  * **Treasure Add**: Visual gem addition into the treasure chest.
  * **Sneaky Thief**: Subtraction with missing parts and visual counters.
* **World Explorer & Geography (Games Island)**:
  * **Interactive World Map**: Tap and learn all 7 continents.
  * **Complete the Flag**: Reconstruct national flags from color bars and emblems.
  * **Flag & Capital Trivia**: Country capitals, flags, and cultural facts.
  * **Geo Detective**: Clue-based country investigation.
  * **Wonder Trivia**: Historic world monuments and wonders.
  * **Passport Book**: Track and inspect collected national visas and stamps.
* **Brain Island (Island 4: Logic, Spatial Reasoning & Strategy)**:
  * **Rush Hour (Traffic Jam)**: Slide cars and delivery trucks along their lanes to clear an exit path for the red escape car on a 6×6 grid.
    * **40 Verified Challenge Cards & Difficulty Picker**: 10 BFS-verified cards in each of 4 progressive tiers — Junior (ages 4–6, 2–4 moves), Beginner (5–8 moves), Intermediate (9–14 moves), and Advanced (15–20 moves) — with 1-tap difficulty switching and filter tabs.
    * **Custom Top-Down SVG Vehicles**: Sports escape car with twin racing stripes, yellow taxis, police cruisers with lightbars, articulated semi trucks, school buses, tankers, pickups, and sedans.
    * **Intelligent Adaptive Difficulty**: Automatically analyzes player struggle metrics (moves vs. optimal BFS minimum, resets, and hint reliance). If the child struggles, the game gently keeps them in the same difficulty tier with peer reinforcement cards (`Practice Similar Card ▶`) to solidify spatial intuition; on clean mastery, it celebrates and promotes them to the next tier (`Next Challenge ▶`).
    * **BFS Optimal Solver & "Why?" Explanations**: Includes a 1-tap **`💡 Hint`** button, **`▶ Step`** execution, and a dedicated **`❓ Why?`** button that explains in kid-friendly terms *why* moving a car helps (e.g., *"Sliding Yellow Taxi up clears Row 2 so the Red Racer has an open exit path!"*).
    * **Chromecast "Grab & Drive" + iPad Touch**: Dedicated TV remote Grab & Drive mode with glowing open-lane tracks, blocking-car wiggle feedback, and Hint auto-focus, alongside fluid touch/drag for iPad (including iOS 9.3.5).
  * **Battleship (Naval Explorer)**: Seek and sink the companion armada with coordinate targeting (A1–E5). Features 5×5 (Quick), 6×6 (Explorer), and 7×7 (Grand Fleet) ocean radar grids, enlarged color-coded connected ship hulls, instant 1-tap fleet shuffle, strategic hunt AI, live sonar ping reconnaissance, and dual touch/TV remote targeting.
  * **Robot Turtles (Code & Go)**: Early coding & debugging puzzle with 20 BFS-verified levels, custom SVG armored turtle, gems, rocks, meltable ice walls, laser beam animation, visual bug-step highlighter, and `💡 Hint + ❓ Why?` coding guidance.
  * **Connect Four**: 3D royal-blue SVG slotted rack with embossed Red Star & Gold Crown discs, 1-Player vs. adaptive companion (Gentle / Smart / Master) and 2-Player Couch Mode, `6×5` Junior and `7×6` Classic boards, plus strategic `💡 Hint + ❓ Why?` explanations (wins, blocks, forks).
  * **Track Builder**: 24 verified rail-rotation puzzles across 4 difficulty tiers with top-down SVG meadows, rivers, bridges, wooden ties, real-time golden connected-rail tracer, and an animated SVG Steam Locomotive that drives Start → Finish upon completion.
  * **Junior Sudoku**: 24 verified `4×4` and `6×6` logic puzzles with pastel color-coded sub-boxes, switchable custom SVG **Animals / Numbers / Shapes** tokens, deductive `💡 Hint + ❓ Why?` explanations, and `▶ Fill 1 Spot` scaffolding.
  * **Code Breaker**: Mastermind color and pattern logic.
  * **Tower Puzzle**: Tower of Hanoi (3–7 disks) with 1-tap disk selector, numbered disks, Mini-Goal milestone progress, unlimited per-move guided hints with "Why?" explanations, **`▶ Do 1 Step`** buddy assist, stuck detector, and full **`↩ Undo`**.
  * **Memory Match**: Card matching across pictures, letters, and numbers.
  * **Echo Sequence**: Auditory and visual sequence imitation.
  * **What's Missing?**: Working visual memory challenge.
  * **Number Maze**: Procedurally generated mazes (12×12 up to 30×30) requiring sequential number pickup.
  * **Tic-Tac-Toe**: Adaptive difficulty tiers with strategic play.

### 4. Zero-Frustration Rule & Scaffolding
* No loud "wrong" buzzers, red crosses, or time-outs.
* **4-Tier Scaffolding**:
  1. *Nudge*: Encouraging audio hint.
  2. *Narrow*: Eliminates one incorrect option.
  3. *Show Me*: Highlights the target answer.
  4. *Explain*: Demonstrates the underlying rule.

### 5. Parent Mode & Analytics
Protected by a 3-second hold + times-table multiplication check + 4-digit PIN:
* **Captain's Report**: Spaced-repetition mastery charts (New, Practicing, Getting it, Mastered).
* **Activity & Subject Toggles**: Enable or disable specific apps or curriculum ladders.
* **Screen Time Guard**: Daily usage timers with gentle 5-minute advance warnings.
* **Bedtime Lockout**: Prevents late-night app usage.
* **Data Portability**: Full JSON export and device-to-device cloud sync.

### 6. Offline & Flight Travel Mode (100% Offline Gameplay)
Every single game's puzzles, word banks, math generators, flag SVGs, trivia, AI opponents, and solvers are bundled locally — **zero internet connection is required to play**:
* **Automatic Wi-Fi Detection**: Automatically switches into Offline Mode (`✈️ Offline` pill in the Hub header) whenever Wi-Fi drops or Airplane Mode turns on, pausing cloud sync & network TTS while saving all stars and progress locally. Automatically syncs everything back to the cloud when Wi-Fi reconnects.
* **iPad iOS 9.3.5 Offline Support (`offline.appcache`)**: Auto-generated HTML5 Application Cache manifest (`Content-Type: text/cache-manifest`) caches all 38 legacy JS chunks, CSS, and `index.html` natively in Safari 9 for full Airplane Mode play from the Home Screen.
* **Modern PWA Precache (`sw.js` + `offline-manifest.json`)**: 1-tap **`⬇️ Download All Games for Offline`** inside `⚙️ Menu → ✈️ Offline & Flight Mode` caches every game chunk with live progress.
* **Pre-Flight Checklist**: Open the app once on Wi-Fi in Safari → tap **`⚙️ Menu → ✈️ Offline & Flight Mode → ⬇️ Download All Games for Offline`** → tap **Share → Add to Home Screen**.

### 7. Legacy iPad (iOS 9.3.5 / Safari 9) Lite Mode & Synced Error Diagnostics
Older iPads are automatically detected (`isLegacyDevice()`, or previewable via `?legacy=1`) without affecting modern devices or Chromecast TV:
* **Strict ES5 Legacy Bundles**: Firebase/Firestore SDK is lazily imported only on modern browsers (avoiding ES2020 `BigInt` parse crashes on WebKit 601), while legacy devices use lightweight XHR REST sync and safe polyfills (`fetch`, `CustomEvent`, `replaceAll`, `structuredClone`, `closest`).
* **WebKit 601 Layout & Graphics**: Dedicated `public/legacy.css` provides block/inline-block `<button>` card layouts, static per-theme CSS gradients (replacing animated SVG scenery to save RAM/GPU), pure HTML/CSS toy-car fallback in Rush Hour, and 31 custom inline SVG illustrations (`WordPicture.tsx`) for every post-iOS-9 emoji across Word Builder, Blend the Plank, Rhyme Ropes, Group Names, Memory Match, and What's Missing.
* **Streamlined iPad Experience**: Skips Placement/Welcome Tour onboarding, hides the unused Mystery Manor island (4 islands in one crisp row), hides unsupported Voice & audio-only games, and moves secondary Mission/Quest cards into `⚙️ Menu`.
* **Auto-Synced Error Diagnostics (`⚙️ Menu → 🐛 Diagnostics & Bug Report`)**: Captures `window.onerror`, `unhandledrejection`, `console.error`, and React `AppErrorBoundary` crashes, syncing them to your family cloud code so iPad errors can be viewed and copied as a Markdown bug report straight from a laptop.

---

## Technical Stack

* **Frontend**: React 19, TypeScript, Vite (`@vitejs/plugin-legacy` targeting `ios >= 9`).
* **Styling**: Custom Claymorphism & TV-safe CSS design system + isolated `public/legacy.css` for Safari 9.
* **Testing**: Vitest + jsdom (**208 passing tests across 29 test suites**, including automated iOS 9 ES5 guardrails).
* **Audio & Speech**: HTML5 Audio preloaded sound bites + Android TV UtteranceProgressListener bridge + Web Speech API fallback.
* **Navigation**: Spatial D-Pad engine with 64px+ targets, focus rings, and autofocus management.
* **Hosting & Backend**: Firebase Hosting + Cloud Firestore (secure rules with client synchronization).
* **Android TV**: Custom WebView container in `android-tv/` supporting physical remote controls, back button capture, and local asset mirroring.

---

## Development & Deployment

### Prerequisites
* Node.js (v20+)
* npm (v10+)

### Commands

```bash
# Install dependencies
npm install

# Start local dev server (available on LAN for TV/tablet testing)
npm run dev

# Run Vitest test suite (208 tests)
npm test

# Production build (optimized bundle in dist/)
npm run build

# Synchronize web assets to Android TV project
rm -rf android-tv/app/src/main/assets/* && cp -r dist/* android-tv/app/src/main/assets/

# Deploy to Firebase Hosting & Firestore
npm run deploy
```

---

## Privacy & Safety

* **No Advertisements, In-App Purchases, or Tracking**.
* **Offline-First**: All gameplay, audio, and player progress work without an active internet connection.
* **Private Child Data**: No personal data is transmitted to third-party ad networks or analytics services.
