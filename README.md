# Botcade

Play 21 games in your browser. Challenge six bots across 18 games or open **Solo** for Minesweeper, FreeCell and Solitaire. **Quick play** picks a random competitive matchup. Tap the heart on a game to save it to **Favorites**.

Botcade is a static site built with Nuxt 4, Vue 3, TypeScript and plain CSS. Bots run locally in a Web Worker. The site needs no accounts, API keys or database.

[Run locally](#run-locally) · [Check a change](#check-a-change) · [Project layout](#project-layout) · [Games and bots](#games-and-bots) · [Deploy](#deploy)

## Run locally

Use Node.js 24 or newer and npm. If you use nvm, run `nvm install` from the project root to select the version used in CI. Then install the locked dependencies and start Nuxt.

```sh
npm ci
npm run dev
```

Open the local URL that Nuxt prints. Select **How to play** during a match to pause the bots and read the rules.

## Check a change

Install the Playwright browsers once on a new machine. Then run the complete check.

```sh
npx playwright install chromium firefox webkit --only-shell
npm run check
```

The check runs ESLint, Prettier, type checks, unit tests and deployment tests. Playwright then builds and verifies the static site before running browser tests against that build.

[GitHub Actions](https://github.com/jaa134/Botcade/actions/workflows/ci.yml) runs on pull requests, manual runs and pushes to every branch except `production`. It runs deployment tests separately and uses a pinned Playwright container for the Nuxt checks. Update the container version and digest in [CI](.github/workflows/ci.yml) when upgrading Playwright.

CI builds once, verifies the output, then runs Chromium, Firefox and mobile WebKit against that same directory. GitHub keeps the Playwright report for seven days. Successful checks on `main` also save the tested site as `botcade-<commit SHA>` for seven days.

| Command                           | What it does                                                                               |
| --------------------------------- | ------------------------------------------------------------------------------------------ |
| `npm run lint`                    | Check Vue, TypeScript and JavaScript. Any warning fails the check.                         |
| `npm run lint:fix`                | Apply automatic ESLint fixes.                                                              |
| `npm run format:check`            | Check formatting without changing files.                                                   |
| `npm run format`                  | Apply Prettier to source, styles, tests, configuration and documentation.                  |
| `npm run typecheck`               | Check Vue templates, application code and tests.                                           |
| `npm test` or `npm run test:unit` | Run [unit tests and game simulations](tests/unit/).                                        |
| `npm run test:deploy`             | Test the production branch publisher against a temporary local Git repository.             |
| `npm run verify:release`          | Verify the generated pages, Nuxt build ID, artwork, entry files and bot worker.            |
| `npm run test:e2e`                | Build the site and run [browser tests](tests/e2e/) in Chromium, Firefox and mobile WebKit. |

### ESLint and Prettier

Run `npm run lint:fix` before `npm run format` when applying fixes. Review the changes, then rerun `npm run check`.

- [ESLint](eslint.config.mjs) uses the Nuxt flat config, requires type-only imports, PascalCase type names and multi-word Vue component names, and leaves formatting to Prettier.
- [Prettier](prettier.config.mjs) uses a 120-column print width, double quotes, semicolons, one attribute per line and indented Vue scripts and styles.
- [Formatting exclusions](.prettierignore) cover generated files, dependencies, public assets, the npm lockfile and browser test reports.

### Browser tests

[Playwright](playwright.config.ts) starts a temporary site on port 4385. Each scenario has isolated storage, so tests leave the saves in your usual preview alone.

- Run `npm run test:e2e -- --project=chromium` for one browser.
- Run `npm run test:e2e -- layout` to check screen widths, long player names, multi-row card hands and crowded score displays.
- Run `npm run test:e2e -- guidance` for dealer rotation, trick review, pausing and move feedback.
- Run `npm run test:e2e -- -g "Hearts"` to select tests by name.

Run `npx playwright show-report` to open the HTML report. Failed tests save a screenshot and trace under `test-results/`. The failure log includes the command to open the trace. When changing styles, also review the artwork and text in the preview.

## Project layout

| Location                               | Responsibility                                                                      |
| -------------------------------------- | ----------------------------------------------------------------------------------- |
| `app/app.vue`                          | Main navigation and coordination between screens and dialogs                        |
| `app/components/screens/`              | Game library, bot roster, player stats and the match screen                         |
| `app/components/dialogs/`              | Game and opponent pickers, profile editor, settings, rules and restart confirmation |
| `app/components/shared/`               | The app header, avatar artwork and the reusable `BaseModal.vue` frame               |
| `app/components/games/boards/`         | Interactive boards, grids and chess pieces                                          |
| `app/components/games/tables/`         | Card, dice, domino and hand-sign games, including their tiles and score displays    |
| `app/composables/`                     | Match history and undo, profile storage, worker lifetime and audio                  |
| `lib/catalog.ts`                       | Game IDs, labels, rules, categories and whether to allow undo or save a new deal    |
| `lib/games/`                           | Game state, legal moves, scoring and bot strategies                                 |
| `lib/profile.ts`                       | Saved profile format, favorites and statistics                                      |
| `lib/matchInfo.ts`, `lib/tableInfo.ts` | Turn descriptions, prompts and score labels                                         |
| `hosting/`, `tests/hosting/`           | Release verification, optional publishing and isolated deployment tests             |
| `tests/unit/`, `tests/e2e/`            | Rules and session tests, then browser flows and layout checks                       |

### Finding a game component

The [match screen](app/components/screens/MatchView.vue) selects the component for each game. Chess and Checkers share `PieceBoard.vue`. Tic-Tac-Toe and Four in a Row share `LineBoard.vue`. Hearts, Euchre and Oh Hell share `TrickTable.vue`. President uses its own table and shares `TrickScore.vue` with the trick-taking games. FreeCell and Klondike share `PatienceTable.vue` and the move rules in `lib/games/patience.ts`.

Place game-specific artwork and controls beside the board or table that uses them. Use `shared/` for components used across the app. Nuxt auto-imports components by filename, so keep names unique across folders. Vue components use `~~/lib/` to reach the project’s game logic regardless of folder depth.

## Games and bots

| Game                | Rules and strategy                                                                                                                                                                                |
| ------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Checkers            | `rapid-draughts` searches English draughts positions. Human moves support individual jumps and forced continuations.                                                                              |
| Four in a Row       | `minimaxer` evaluates possible lines on a seven-column grid with gravity.                                                                                                                         |
| Tic-Tac-Toe         | `minimaxer` searches the 3×3 board. Ace can look through the end of the game.                                                                                                                     |
| Chess               | `js-chess-engine` chooses moves. `chess.js` checks legality and tracks the game history.                                                                                                          |
| Five Dice           | A custom strategy holds dice and chooses a category based on open rows and their scores.                                                                                                          |
| Reversi             | The bots weigh corners, available moves and disc count on an 8×8 board. Forced passes are automatic.                                                                                              |
| Mancala             | The bots search for bonus moves and captures in Kalah with six pits per side and four stones per pit.                                                                                             |
| Dots & Boxes        | The bots look for chains of boxes on a 5×5 grid of dots. Completing one or two boxes gives another turn.                                                                                          |
| Fleet Hunt          | The targeting bot follows damaged ships, checks adjacent squares and uses its sonar report. It only searches revealed information.                                                                |
| Hearts              | Three bots pass cards and weigh the risk of taking each trick. The lowest score wins when someone reaches 100.                                                                                    |
| Dominoes            | Bots balance the pip value they can shed against the moves they can keep open.                                                                                                                    |
| Crazy Eights        | Bots match cards, conserve wild eights and choose suits based on their own hand.                                                                                                                  |
| Rock Paper Scissors | Bots use completed rounds to anticipate repeated signs and sequences. The first player to three wins takes the match.                                                                             |
| Euchre              | One bot partners with you against two others. Bots assess trump strength and consider who currently leads the trick.                                                                              |
| Gin Rummy           | Play to 100. Bots compare deadwood and potential melds and choose when to knock. Gin and undercuts earn 25 bonus points.                                                                          |
| Blackjack           | Two players face one dealer over five hands. The dealer stands on soft 17. A win is worth one point, a natural two and a push zero. Doubling gives one more card and doubles the stake in points. |
| Oh Hell             | Three bots bid and play nine hands of one to five cards and back. Each trick earns one point. An exact bid adds 10.                                                                               |
| President           | Race three bots to empty your hand. Four deals award 3, 2, 1 and 0 points by finish order. The next deal starts with automatic card exchanges.                                                    |
| Minesweeper         | Reveal the 71 safe cells on a 9 × 9 field. The first reveal and its neighbors are safe.                                                                                                           |
| FreeCell            | Use four free cells and empty columns to move descending runs of alternating colors. Build four suit foundations from ace to king.                                                                |
| Solitaire           | Draw-one Klondike with unlimited passes, automatic flips and king-only starts for empty columns.                                                                                                  |

Five Dice uses an original 12-round scorecard. A single straight row pays 30 for four consecutive values or 40 for five. Five alike pays 50. Pick **How to play** in any match for its rules.

Reversi, Mancala and Dots & Boxes use the same npm search library as Four in a Row and Tic-Tac-Toe. The shared `minimaxer` adapter in `lib/games/search.ts` checks who plays next after every move. Game-specific strategies are in `lib/games/strategies.ts`.

The bot settings in `lib/games/types.ts` and the engine adapters in `lib/games/bots.ts` control difficulty. Stronger opponents look further ahead or make fewer random choices. The bots run in a Web Worker. The difficulty labels describe relative strength within Botcade.

### Opponent styles

The six bots have different preferences as well as difficulty levels. A table with several bots uses each seat’s own style.

| Opponent | Style      | Example                                                                       |
| -------- | ---------- | ----------------------------------------------------------------------------- |
| Pip      | Curious    | Tries unpredictable bids and discards.                                        |
| Sprout   | Cautious   | Bids conservatively and stands early at Blackjack.                            |
| Byte     | Balanced   | Aims for a hard 17 and doubles on 11 against a weaker upcard.                 |
| Dash     | Aggressive | Likes high leads in President and doubles on 9, 10 or 11.                     |
| Nova     | Tactical   | Avoids breaking pairs and saves high cards when a lower one will win a trick. |
| Ace      | Precise    | Adjusts to the dealer’s upcard and knocks more readily as the stock runs low. |

## Solo play

The three solo games open directly from the library. FreeCell and Solitaire also appear under **Cards**. Each has its own local save. Select **Solo** in Stats to see those results separately. The opponent picker and Quick play include competitive games only.

- **Minesweeper** supports right-click and a touch-friendly Flag mode. In Reveal mode, select an open number to clear surrounding cells when the adjacent flag count matches. Incorrect flags can expose a mine.
- **FreeCell and Solitaire** use two taps. Select the first card of a run, then its destination. Legal destinations glow green when hints are on. Undo restores the previous move. Finish appears when every remaining card can go directly to a foundation.

## Saved progress

Every pairing has an independent save in browser storage. Games resume from the last move, including a partially rolled hand. Restart starts a new match. Random starting hands, tile racks and fleet layouts are saved before the first move. Undo is available in Checkers, Chess, Four in a Row, Tic-Tac-Toe, Reversi, Mancala, Dots & Boxes, FreeCell and Solitaire. It covers up to 30 decisions since opening that match. Completed matches update Stats. Abandoned games have no effect on the record.

The player profile, favorites, settings and results stay in the same browser on the same site. Changing the host or port uses a different storage area. Clearing that site's data removes the saves. There is no account or cloud sync.

## Playing tips

- In Gin Rummy, select a discard to preview the remaining deadwood. Green outlines show groups of cards that score together. Knock with 10 or less, or go gin with zero. The game calculates layoffs automatically after a knock.
- In Blackjack, watch the dealer’s upcard when deciding whether to hit, stand or double. A natural beats any 21 made with more than two cards.
- In Reversi, choose a marked square. With hints enabled, hover or focus on a move to see which discs will flip.
- In Mancala, the bottom row is yours. Your store is at the right. Hover or focus to preview the final stone and select a pit to sow its stones. The number under each pit shows the exact count.
- In Dots & Boxes, tap the gap between neighboring dots. Stars mark your boxes and hearts mark the bot’s.
- In Fleet Hunt, place a three-ship fleet or shuffle it. A single sonar turn reports how many ship sections occupy a 3×3 region, including any hits. Scans at the edges cover fewer cells.
- In Dominoes, select a playable tile. When its ends fit two different destinations you can pick left or right. Draw until a legal tile appears. If both players pass, the lower pip total wins.
- In Crazy Eights, each player starts with seven cards. An eight lets you change the active suit. Draw one card if blocked. The draw pile is replenished from earlier discards.
- In Rock Paper Scissors, W, L and T show the last nine results from your perspective.

## Following a game

Open **How to play** in a match for its goal, the current decision and the rules. Opening a dialog pauses the bots. Under **Settings**, **Show legal moves** controls the extra markers and previews.

- In Chess and Checkers, select a piece to see how many destinations are legal. Read the note under the board for the last move or a required jump.
- In Five Dice, lock the dice you want to keep. Tapping a score fills that row for the rest of the game, even for zero. Gold marks the most recent score.
- In Fleet Hunt, each grid keeps its last shot and result visible through the other player's turn.
- In President, the table identifies the leading play and your trade after each new deal. Cards trade automatically according to the previous hand's titles.

## Four-player tables

The chosen bot is your first rival. Two other bots join automatically. On the Stats screen the opponent filter refers to the first rival. In Hearts all four players compete individually. Passes rotate left, right, across, then hold. Collecting all 26 penalty points gives 26 to each other player.

In Euchre your partner sits opposite you. **Dealer** identifies the dealer for the entire hand. A gold **D** appears on the bot dealing. If anyone orders up, the dealer takes the face-up card and discards one. After four passes, the card is turned down and the next bidding round lets players call a different suit. The jack of trump ranks first and the other jack of the same color ranks second. Both count as trump. Gold markers identify trump in your hand. The dealer must call if everyone else passes twice. A lone caller plays without a partner and scores four for taking all five tricks. The first team to 10 wins.

In Oh Hell, each seat shows tricks won and the bid for this hand. The dealer cannot make the sum of bids equal the number of tricks. Jacks keep their printed suits. In President, threes are low and twos are high. Passing ends your participation in the current pile. The last player to play leads when the pile clears, or the next active player leads if the last player went out.

In Euchre, Hearts and Oh Hell, gold outlines the card currently winning the trick. Use **View last trick** on your turn to check the previous lead, cards and winner. Return with **Back to current trick**. The score panel also lets you expand the final trick.

Tricks advance automatically by default. Enable **Settings → Pause after each trick** to keep the cards on the table, with the new tally, until you choose **Next trick** or **See hand scores**. The setting and paused trick survive a reload. Choose **Deal next hand** to continue after scoring.

## Deploy

Build the static site and preview it locally.

```sh
npm run build
npm run preview
```

Open [the local preview](http://127.0.0.1:4384). The `npm run generate` command produces the same build as `npm run build`.

Publish the **contents** of `.output/public/` at the root of a static host. Serve the site over HTTP or HTTPS so the browser can load the bot worker. Keep the [third-party notices](public/notices.txt) with the deployed files.

### Optional Hostinger publishing

The workflow defaults to **checks-only**. Publishing uses the verified site from the same run and pushes only its static files to a separate `production` branch. A newer commit on `main` blocks an outdated release.

1. To create the first release, open [CI](https://github.com/jaa134/Botcade/actions/workflows/ci.yml), select **Run workflow** on `main`, and choose **publish**. Both jobs must pass. This first release creates the branch and skips the live check.
2. Connect Hostinger's Git deployment to this repository's `production` branch. Enable automatic pulls there if you want Hostinger to pick up subsequent pushes.
3. Set the GitHub Actions repository variable `HOSTINGER_URL` to the site's HTTPS root. Subsequent publishes check the live homepage, JavaScript, stylesheet and bot worker against the tested build.
4. To publish automatically after successful pushes to `main`, also set `HOSTINGER_AUTO_DEPLOY` to `true`. Leave it unset for manual releases. Pull requests never publish.
