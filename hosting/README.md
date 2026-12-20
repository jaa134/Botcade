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

## Optional Hostinger publishing

Manual runs default to **checks-only**. A publish run uses the verified site from the same run. The [publisher](publish-production.sh) puts only the generated site on a separate `production` branch. It stops if a newer commit has reached `main`.

### First release

1. Open [CI](https://github.com/jaa134/Botcade/actions/workflows/ci.yml). Select **Run workflow**, choose `main`, then select **publish**.
2. After both test jobs pass, the workflow creates `production`. This first run skips the live check so you can connect the branch.
3. Connect Hostinger’s Git deployment to the `production` branch. Enable automatic pulls there if you want Hostinger to pick up future releases.

### Subsequent releases

Set these repository variables under **Settings → Secrets and variables → Actions → Variables**.

| Variable                | Purpose                                                                                                                                                           |
| ----------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `HOSTINGER_URL`         | The HTTPS root of the deployed site. With this set, subsequent publishes check the live homepage, JavaScript, stylesheet and bot worker against the tested build. |
| `HOSTINGER_AUTO_DEPLOY` | Set to `true` to publish after successful pushes to `main`. This also requires `HOSTINGER_URL`. Leave it unset to publish manually.                               |

Pull requests run checks only. The workflow ignores pushes to `production`. To test the publishing logic without contacting GitHub or Hostinger, run `npm run test:deploy` against a temporary local Git repository.
