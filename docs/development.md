# Developing Botcade

[Botcade](../README.md) · [Player guide](playing.md) · [Hosting and releases](../hosting/README.md)

Follow the [local setup](../README.md#run-locally) first. Botcade uses Nuxt 4, Vue 3, TypeScript and plain CSS. It generates a static site, with all game logic running in the browser.

## Where to make a change

| Task                                           | Start here                                                                                                                                   |
| ---------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------- |
| Change a title, rule, category or undo setting | [Game catalog](../lib/catalog.ts)                                                                                                            |
| Update game rules or scoring                   | [Game modules](../lib/games/) and [unit tests](../tests/unit/)                                                                               |
| Change a board, card table or solo layout      | [Boards](../app/components/games/boards/) and [tables](../app/components/games/tables/)                                                      |
| Edit a turn prompt or score                    | [Match information](../lib/matchInfo.ts), [table information](../lib/tableInfo.ts) and [trick information](../lib/trickInfo.ts)              |
| Adjust match history, undo or storage          | [Match state](../app/composables/useMatch.ts), [player profile](../app/composables/usePlayerProfile.ts) and [save format](../lib/profile.ts) |
| Change navigation, the library or stats        | [App](../app/app.vue) and [screens](../app/components/screens/)                                                                              |
| Change dialogs or avatars                      | [Dialogs](../app/components/dialogs/) and [shared components](../app/components/shared/)                                                     |
| Adjust spacing or artwork                      | [Shared styles](../app/assets/) and [game illustrations](../public/art/)                                                                     |
| Change how the site ships                      | [CI](../.github/workflows/ci.yml), [hosting scripts](../hosting/) and [deployment tests](../tests/hosting/)                                  |

[MatchView](../app/components/screens/MatchView.vue) selects the component for each game. Several games share a board or table, so check the other games in the same row after a layout change.

| Component                                                         | Games                                                                                                        |
| ----------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------ |
| [PieceBoard](../app/components/games/boards/PieceBoard.vue)       | Chess and Checkers                                                                                           |
| [LineBoard](../app/components/games/boards/LineBoard.vue)         | Tic-Tac-Toe and Four in a Row                                                                                |
| [TrickTable](../app/components/games/tables/TrickTable.vue)       | Hearts, Euchre and Oh Hell. President also uses [TrickScore](../app/components/games/tables/TrickScore.vue). |
| [PatienceTable](../app/components/games/tables/PatienceTable.vue) | FreeCell and Solitaire share [move rules](../lib/games/patience.ts).                                         |

Keep game-specific controls beside their board or table. Nuxt auto-imports components by filename, so use unique names across folders. Import shared game logic with `~~/lib/`.

## How a bot takes a turn

[useBotTurn](../app/composables/useBotTurn.ts) schedules the next move. The [worker](../app/bot.worker.ts) sends the match to [botStep](../lib/games/bots.ts), which selects a strategy based on the game and opponent. [Bot profiles](../lib/games/types.ts) define the roster, skills and styles.

| Game                                 | How moves are chosen                                                                                                                                                                                                      |
| ------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Chess                                | `js-chess-engine` chooses a move. `chess.js` checks legality and tracks history.                                                                                                                                          |
| Checkers                             | `rapid-draughts` searches English draughts positions. The adapter maps its 32 playable squares to the board and applies jump sequences.                                                                                   |
| Tic-Tac-Toe and Four in a Row        | `minimaxer` searches for lines. Ace can search Tic-Tac-Toe to the end of the game.                                                                                                                                        |
| Reversi, Mancala and Dots & Boxes    | The [shared search adapter](../lib/games/search.ts) checks whose turn follows each move, including extra turns and forced passes. [Evaluation functions](../lib/games/strategies.ts) score territory, captures or chains. |
| Fleet Hunt                           | The [targeting strategy](../lib/games/fleet.ts) follows revealed hits, misses, sunk ships and the sonar report.                                                                                                           |
| Cards, dice, dominoes and hand signs | Each game module handles its own decisions, from [Blackjack doubles](../lib/games/blackjack.ts) to [which dice to hold](../lib/games/dice.ts).                                                                            |

## Run checks

Install the browsers once, then run the full local check.

```sh
npx playwright install chromium firefox webkit --only-shell
npm run check
```

For a smaller change, pick the relevant command.

| Command                           | What it checks                                                                                                 |
| --------------------------------- | -------------------------------------------------------------------------------------------------------------- |
| `npm run lint`                    | [ESLint](../eslint.config.mjs) with the Nuxt configuration. Warnings fail the check.                           |
| `npm run format:check`            | [Prettier](../prettier.config.mjs) formatting, with [generated files and assets excluded](../.prettierignore). |
| `npm run typecheck`               | Vue templates, app code and tests.                                                                             |
| `npm test` or `npm run test:unit` | Game rules, strategies, profiles and match simulations.                                                        |
| `npm run test:deploy`             | The production publisher against local Git repositories.                                                       |
| `npm run verify:release`          | The existing static build in `.output/public/`. Run `npm run build` first.                                     |
| `npm run test:e2e`                | Build and verify the static site, then exercise it in Chromium, Firefox and mobile WebKit.                     |

Use `npm run lint:fix` before `npm run format` to apply automatic fixes. Review the diff and rerun `npm run check`.

### Browser tests

[Playwright](../playwright.config.ts) serves the generated site on port 4385. Each scenario has isolated storage, so it leaves your normal preview saves alone.

```sh
npm run test:e2e -- --project=chromium
npm run test:e2e -- layout
npm run test:e2e -- guidance
npm run test:e2e -- -g "Hearts"
```

The [layout tests](../tests/e2e/layout.spec.ts) cover phone rotation, long player names, tap targets and crowded hands. The [guidance tests](../tests/e2e/guidance.spec.ts) check dealer rotation, trick review, pausing and move feedback. When changing styles, review the illustrations and text in the preview too.

Run `npx playwright show-report` to open the HTML report. Failed tests also save a screenshot and trace under `test-results/`.

## Continuous integration

[GitHub Actions](https://github.com/jaa134/Botcade/actions/workflows/ci.yml) runs on pull requests, manual runs and pushes to every branch except `production`. Deployment tests run separately from the Nuxt job.

CI builds once and sets `PLAYWRIGHT_SKIP_BUILD=1` so the browser tests use the verified directory. When upgrading Playwright, update the container version and digest in [ci.yml](../.github/workflows/ci.yml) to match the lockfile. See [hosting and releases](../hosting/README.md) for downloads and optional publishing.
