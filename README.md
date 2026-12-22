# Botcade

[![CI](https://github.com/jaa134/Botcade/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/jaa134/Botcade/actions/workflows/ci.yml) [![Nuxt 4](docs/images/badges/nuxt.svg)](nuxt.config.ts) [![Vue 3](docs/images/badges/vue.svg)](app/app.vue) [![TypeScript](docs/images/badges/typescript.svg)](tsconfig.json) [![Playwright](docs/images/badges/playwright.svg)](playwright.config.ts)

**Play 21 games in your browser.** Pick one of six bots for Chess, team up for a hand of Euchre, or deal yourself a game of FreeCell. Botcade saves your progress and stats locally. No account required.

[Play Botcade](https://botcade.jacob-alspaw.com/) · [Run locally](#run-locally) · [Player guide](docs/playing.md) · [Development](docs/development.md) · [Deploy](#deploy)

![Botcade’s illustrated game library on desktop and a four-player Euchre hand on mobile](docs/images/botcade.webp)

## Pick a game

Choose a game and an opponent, or hit **Quick play** for a surprise matchup. Each pairing has its own save, so you can start a game against Pip without losing your place against Ace.

| Category                                     | Games                                                                                             |
| -------------------------------------------- | ------------------------------------------------------------------------------------------------- |
| [Board](docs/playing.md#board-games)         | Checkers, Four in a Row, Tic-Tac-Toe, Chess, Reversi, Mancala, Dots & Boxes, Fleet Hunt, Dominoes |
| [Cards](docs/playing.md#card-games)          | Hearts, Crazy Eights, Euchre, Gin Rummy, Blackjack, Oh Hell, President                            |
| [Dice & more](docs/playing.md#dice-and-more) | Five Dice, Rock Paper Scissors                                                                    |
| [Solo](docs/playing.md#solo)                 | Minesweeper, FreeCell, Solitaire                                                                  |

## Meet the bots

<picture>
  <source media="(max-width: 600px)" srcset="docs/images/lineup-small.webp">
  <img src="docs/images/lineup.webp" alt="Pip is curious, Sprout is cautious, Byte is balanced, Dash is aggressive, Nova is tactical and Ace is precise.">
</picture>

In Blackjack, **Sprout** stands on a ten and a six. **Dash** takes another card. Each bot plays in its own style, even when three of them join you for Hearts.

Open **How to play** to pause the bots and see your options. The [player guide](docs/playing.md) covers scoring, hints, [keyboard controls](docs/playing.md#keyboard-controls) and [saved games](docs/playing.md#saved-games).

## Run locally

Use **Node.js 24** and npm. If you use nvm, run `nvm install` from the project directory before installing dependencies.

```sh
git clone https://github.com/jaa134/Botcade.git
cd Botcade
npm ci
npm run dev
```

Open the address Nuxt prints in your terminal. The game rules and bot strategies run locally, with a [Web Worker](app/bot.worker.ts) handling the bots’ turns.

## Development

The deployment tests use Bash and Git.

```sh
npx playwright install chromium firefox webkit
npm run check
```

`npm run check` runs all three stages locally without publishing.
You can also run them separately.

| Command               | What it checks                                        |
| --------------------- | ----------------------------------------------------- |
| `npm run check:code`  | Lint, formatting, types and unit tests                |
| `npm run test:deploy` | Publishing and live verification with local test data |
| `npm run check:site`  | Static build, release files and browser tests         |

The [development guide](docs/development.md) maps the project files, explains the bot engines and lists individual test commands.

[Report a bug](https://github.com/jaa134/Botcade/issues/new?template=bug_report.yml) · [Suggest a game](https://github.com/jaa134/Botcade/issues/new?template=game_request.yml)

## Deploy

Run `npm run build` followed by `npm run preview` to inspect the static site locally.

After a push to `main` passes both CI jobs, GitHub Actions publishes the tested static files to [`production`](https://github.com/jaa134/Botcade/tree/production).
Hostinger pulls that branch through its Git integration. CI then verifies the [live site](https://botcade.jacob-alspaw.com/).

[CI commands and troubleshooting](docs/ci.md) · [Hosting guide](hosting/README.md) · [GitHub Actions](https://github.com/jaa134/Botcade/actions/workflows/ci.yml) · [Third-party notices](public/notices.txt)
