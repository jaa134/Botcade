# Developing Botcade

[Botcade](../README.md) · [Player guide](playing.md) · [Hosting and releases](../hosting/README.md)

Follow the [local setup](../README.md#run-locally) first. Botcade uses Nuxt 4, Vue 3, TypeScript and plain CSS. It generates a static site, with all game logic running in the browser.

## Where to make a change

| Task                                           | Start here                                                                                                                                   |
| ---------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------- |
| Change a title, rule, category or undo setting | [Game catalog](../lib/catalog.ts)                                                                                                            |
| Update game rules or scoring                   | [Game folders](../app/games/) and [unit tests](../tests/unit/)                                                                               |
| Change a board, card table or solo layout      | [Game folders](../app/games/) and [shared components](../app/components/shared/)                                                             |
| Edit a turn prompt or score                    | [Match information](../lib/matchInfo.ts), [table information](../lib/tableInfo.ts) and [trick information](../app/games/tricks/match.ts)     |
| Adjust match history, undo or storage          | [Match state](../app/composables/useMatch.ts), [player profile](../app/composables/usePlayerProfile.ts) and [save format](../lib/profile.ts) |
| Change navigation, the library or stats        | [App](../app/app.vue) and [screens](../app/components/screens/)                                                                              |
| Change dialogs or avatars                      | [Dialogs](../app/components/dialogs/) and [shared components](../app/components/shared/)                                                     |
| Adjust spacing or artwork                      | [Shared styles](../app/assets/) and [game illustrations](../public/art/)                                                                     |
| Change how the site ships                      | [CI](../.github/workflows/ci.yml), [hosting scripts](../hosting/) and [deployment tests](../tests/hosting/)                                  |

The [game registry](../lib/games/index.ts) connects each catalog ID to a board or table, its inputs, the initial state and a bot strategy where applicable. [App](../app/app.vue) loads the selected game on demand. Its loader matches `*Board.vue` and `*Table.vue` in each game folder. [MatchView](../app/components/screens/MatchView.vue) supplies the shared match controls. Several games share a board or table, so check the other games in the same row after a layout change.

| Component                                                | Games                                                                                                  |
| -------------------------------------------------------- | ------------------------------------------------------------------------------------------------------ |
| [PieceBoard](../app/components/shared/PieceBoard.vue)    | Chess and Checkers                                                                                     |
| [LineBoard](../app/games/lines/LineBoard.vue)            | Tic-Tac-Toe and Four in a Row                                                                          |
| [TrickTable](../app/games/tricks/TrickTable.vue)         | Hearts, Euchre and Oh Hell. President also uses [TrickScore](../app/components/shared/TrickScore.vue). |
| [PatienceTable](../app/games/patience/PatienceTable.vue) | FreeCell and Solitaire share [move rules](../app/games/patience/rules.ts).                             |

Keep game-specific controls beside their board or table. Nuxt auto-imports components by filename, so use unique names across folders. The game’s `rules.ts` defines legal moves and scoring. Where present, `match.ts` supplies the instructions shown both during play and in the rules dialog. Keep engine adapters and search evaluation in the game’s `bot.ts`. Shared card, seat and search helpers live in [lib/games](../lib/games/).

## Startup

[LaunchIntro](../app/components/screens/LaunchIntro.vue) uses Nuxt’s `onPrehydrate` hook to start the animation while the application downloads. The intro plays on every page load or refresh, including direct game links. Switching screens within Botcade leaves it dismissed.

Bots wait for the intro to fade out before taking a turn. The intro stays hidden when reduced motion is enabled or JavaScript is disabled.

[LaunchArt](../app/components/shared/LaunchArt.vue) reuses the mascot, bolt, die and sparks from [hero.svg](../public/art/hero.svg) and the crowned piece from [checkers.svg](../public/art/checkers.svg). Keep the referenced SVG IDs and solid gradient fallbacks when editing those illustrations.

The [startup tests](../tests/e2e/intro.spec.ts) check the animation at phone, tablet, desktop and ultrawide sizes. They also cover keyboard and tap dismissal, slow downloads, reduced motion, reloading a saved game and navigating between screens.

## App icons and link previews

Run `npm run icons` with Playwright Chromium installed to regenerate the tab and home-screen icons. The [favicon](../public/favicon.svg) uses a simpler face for small tabs. The larger icons use the `mascot-head` group in the [library illustration](../public/art/hero.svg). Commit the generated files in `public/` along with changes to the artwork.

The [web manifest](../public/site.webmanifest) sets home-screen names, colors and icon choices. [Nuxt](../nuxt.config.ts) includes the public site URL and [sharing image](../public/social-preview.png) in the generated HTML. All games use this preview because their links differ only by the URL fragment.

## Save compatibility

The [profile store](../lib/storage/profileStore.ts) migrates the original `botcade.v1` profile into separate `botcade.v2` keys. Each game and opponent pairing has its own key. Migration can resume after an interrupted write. The [profile composable](../app/composables/usePlayerProfile.ts) listens for changes from other tabs and writes only the affected entries.

When changing a state type, update the corresponding [save validator](../lib/storage/validation.ts) and add a migration for existing positions if the format changes. Keep these checks lightweight. A game can run additional checks in `canResume` once its engine loads, as [Chess](../app/games/chess/rules.ts) does for move history. The [storage tests](../tests/e2e/storage.spec.ts) cover migration, damaged data, browser quotas and multiple tabs.

## How a bot takes a turn

The [match composable](../app/composables/useMatch.ts) snapshots player moves as plain save data. [useBotTurn](../app/composables/useBotTurn.ts) watches the active position and cancels pending work on pause, undo or navigation. The [turn scheduler](../app/bots/turn.ts) counts calculation time toward the selected [gameplay speed](../lib/gameplay.ts).

The [worker client](../app/bots/worker.ts) sends one position to a [Web Worker](../app/bot.worker.ts). It runs [botStep](../lib/games/bots.ts) with the chosen [opponent](../lib/games/types.ts) and terminates after the reply. A missing worker, a failed reply or a 15-second timeout triggers one attempt on the main thread. That attempt limits search to two plies and disables extra chess search extensions to keep controls responsive. If recovery fails, the game pauses and offers a retry.

Test a full turn without reloading between the player’s move and the reply. A reload can hide a worker error by converting reactive objects into plain JSON. The [browser tests](../tests/e2e/boards.spec.ts) observe real worker replies. The [scheduler tests](../tests/unit/bot-turn.test.ts) cover timing, late replies, cancellation and recovery.

| Game                                 | How moves are chosen                                                                                                                                                                                                                                                             |
| ------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Chess                                | `js-chess-engine` chooses a move. `chess.js` checks legality and tracks history.                                                                                                                                                                                                 |
| Checkers                             | `rapid-draughts` searches English draughts positions. The adapter maps its 32 playable squares to the board and applies jump sequences.                                                                                                                                          |
| Tic-Tac-Toe and Four in a Row        | `minimaxer` searches for lines. Ace can search Tic-Tac-Toe to the end of the game.                                                                                                                                                                                               |
| Reversi, Mancala and Dots & Boxes    | The [shared search adapter](../lib/games/search.ts) checks whose turn follows each move, including extra turns and forced passes. Each strategy scores [territory](../app/games/reversi/bot.ts), [captures](../app/games/mancala/bot.ts) or [chains](../app/games/boxes/bot.ts). |
| Fleet Hunt                           | The [targeting strategy](../app/games/fleet/rules.ts) follows revealed hits, misses, sunk ships and the sonar report.                                                                                                                                                            |
| Cards, dice, dominoes and hand signs | Each game module handles its own decisions, from [Blackjack doubles](../app/games/blackjack/rules.ts) to [which dice to hold](../app/games/dice/rules.ts).                                                                                                                       |

## Source formatting

Run `npm run format` to apply Prettier and ESLint’s spacing rules. Use `npm run lint:fix` for other automatic lint fixes.

- Keep related short declarations together. Start a new group when the purpose changes, such as moving from component inputs to local state or from state to computed values.
- Leave a blank line between functions and between distinct steps in a long function. Keep comments with the code they explain.
- Separate major sections of a Vue template, CSS rules and individual test cases. Keep a short action and its assertion together.

## Run checks

Install the browsers once, then run the full local check.

```sh
npx playwright install chromium firefox webkit
npm run check
```

Use `npm run check:code` for linting, formatting, type checks and unit tests.
Use `npm run check:site` to build, verify and test the generated site.
The [CI guide](ci.md) covers all three stages, including deployment tests.

| Command                           | What it checks                                                                                                 |
| --------------------------------- | -------------------------------------------------------------------------------------------------------------- |
| `npm run lint`                    | [ESLint](../eslint.config.mjs) with the Nuxt configuration. Warnings fail the check.                           |
| `npm run format:check`            | [Prettier](../prettier.config.mjs) formatting, with [generated files and assets excluded](../.prettierignore). |
| `npm run typecheck`               | Vue templates, app code and tests.                                                                             |
| `npm test` or `npm run test:unit` | Game rules, strategies, profiles and match simulations.                                                        |
| `npm run test:deploy`             | The publisher and live checks with local repositories and simulated responses.                                 |
| `npm run verify:release`          | The existing static build in `.output/public/`. Run `npm run build` first.                                     |
| `npm run test:e2e`                | Exercise the existing build in Chromium, Firefox and mobile WebKit.                                            |

Review the diff after formatting and rerun `npm run check`.

### Browser tests

Run `npm run build` after app changes. [Playwright](../playwright.config.ts) serves the generated site on port 4385. Each scenario has isolated storage, so it leaves your normal preview saves alone.

```sh
npm run test:e2e -- --project=chromium
npm run test:e2e -- layout
npm run test:e2e -- guidance
npm run test:e2e -- -g "Hearts"
```

The [layout tests](../tests/e2e/layout.spec.ts) cover phone rotation, long player names, tap targets and crowded hands. The [guidance tests](../tests/e2e/guidance.spec.ts) check dealer rotation, trick review, pausing and move feedback. When changing styles, review the illustrations and text in the preview too.

The [keyboard tests](../tests/e2e/keyboard.spec.ts) cover board navigation, bot replies and dialog focus across all three browsers. [Accessibility tests](../tests/e2e/accessibility.spec.ts) run axe in Chromium on the main screens and representative games. Use a keyboard and screen reader to review new interactions as well.

Run `npx playwright show-report` to open the HTML report. Failed tests also save a screenshot and trace under `test-results/`.

### Visual comparisons

CI compares [ten views](../tests/visual/screens.spec.ts) against [reviewed screenshots](../tests/visual/baselines/) at 390 × 844 and 1366 × 820. These cover the intro, library, Settings, Checkers, Euchre, Fleet Hunt, Five Dice, Solitaire, FreeCell and President. [Saved positions](../tests/visual/positions.ts) keep deals and rolls stable. The President comparison pauses on a bot turn.

Run these tests in the same Playwright image as CI to keep the fonts and browser consistent.

From the repository root with dependencies installed and Docker running, use the following commands.

```sh
npm run build
image=$(awk '/image: mcr.microsoft.com\/playwright/{print $2}' .github/workflows/ci.yml)
docker run --rm --shm-size=1g -v "$PWD:/work" -w /work \
  -e BOTCADE_VISUAL=1 "$image" \
  npm run test:e2e -- --project=visual
```

Inspect the expected, actual and difference images in the report. For an intentional change, append `--update-snapshots` to the last command and review each changed image before committing it.

## Continuous integration

[GitHub Actions](https://github.com/jaa134/Botcade/actions/workflows/ci.yml) runs on pull requests and pushes to every branch except `production`. Deployment tests run alongside the static build. A successful push to `main` publishes the tested site to `production` for Hostinger.

CI builds once and runs browser tests against the verified directory. When upgrading Playwright, update the container version and digest in [ci.yml](../.github/workflows/ci.yml) to match the lockfile. See [hosting and releases](../hosting/README.md) for build downloads and deployment details.
