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

Every push to `main` starts [CI](https://github.com/jaa134/Botcade/actions/workflows/ci.yml). Pull requests and other source branches run checks only. Pushes to `production` skip CI.

1. The Nuxt job builds the site once, verifies the files and runs browser tests against that build. A separate job tests the publisher.
2. After both jobs pass, the [publisher](publish-production.sh) confirms the tested commit is still the tip of `main`. It pushes the verified files to [`production`](https://github.com/jaa134/Botcade/tree/production), keeping the source and generated files in separate Git histories.
3. Hostinger’s Git integration pulls `production` into the document root for [botcade.jacob-alspaw.com](https://botcade.jacob-alspaw.com/). Enable automatic deployment on that branch when connecting the site in hPanel. The first push creates the branch and skips the live check so the connection can be set up.
4. On subsequent pushes, CI waits up to three minutes for Hostinger to serve the new build ID. It compares the live script, stylesheet, bot worker, favicon, Apple icon, manifest and sharing image with the tested files.

If the live check fails after publication, compare Hostinger’s most recent deployment with the latest commit on `production`. Check the automatic deployment setting, subdomain root and cache. To roll back a change, revert the source commit on `main` and let CI deploy the result.

Run `npm run test:deploy` to test publishing against a temporary local Git repository without contacting GitHub or Hostinger.
