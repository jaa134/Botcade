# Hosting Botcade

[Botcade](../README.md) · [Development](../docs/development.md) · [CI workflow](../.github/workflows/ci.yml)

Botcade needs only a static host. There is no server-side game process, account service or database.

## Build and preview

From the repository root, install dependencies with `npm ci` and run the following commands.

```sh
npm run build
npm run verify:release
npm run preview
```

Open [the local preview](http://127.0.0.1:4384). Serve the site over HTTP or HTTPS so the browser can load the bot worker. The `generate` and `build` scripts both run `nuxt generate`.

Publish the **contents of `.output/public/`** at the root of your site. Include `_nuxt/`, the illustrations and [third-party notices](../public/notices.txt). A change of host or port gives the browser a separate set of saved games.

## Download a tested build

1. Open [CI](https://github.com/jaa134/Botcade/actions/workflows/ci.yml) and choose a successful run on `main`.
2. Under **Artifacts**, download `botcade-<commit SHA>`. The separate `playwright-report` contains browser test results.
3. Extract the site archive and serve the directory that contains `index.html`.

GitHub keeps these downloads for seven days. CI checks the Nuxt build ID, generated pages, artwork, entry files and bot worker, then runs browser tests against that same directory. See [release verification](verify-release.mjs).

## Automatic deployment

Every push to `main` starts [CI](https://github.com/jaa134/Botcade/actions/workflows/ci.yml).
Pull requests and other source branches run checks only. Pushes to `production` skip CI.

1. **Check and build** generates the static site once, verifies the files and runs Playwright on that build. **Deployment tests** runs alongside it.
2. Once both pass, the [publisher](publish-production.sh) checks that the tested commit is still current on `main`. It publishes the static files to [`production`](https://github.com/jaa134/Botcade/tree/production), which has its own Git history.
3. Hostinger pulls `production` into the document root for [botcade.jacob-alspaw.com](https://botcade.jacob-alspaw.com/). Keep automatic deployment enabled on that branch in hPanel.
4. CI [checks the live release](../docs/ci.md#strict-live-verification), including the game library and bot worker.

Use `npm run test:deploy` to exercise the publisher locally without contacting GitHub or Hostinger.

## Verification and recovery

Compare Hostinger’s latest deployment with the commit on `production`. Check the subdomain root, automatic deployment setting and cache.
After fixing the issue, [run `verify-only` on `main`](../docs/ci.md#run-a-workflow-manually).

To roll back, revert the source change on `main` and let CI publish the tested result.
