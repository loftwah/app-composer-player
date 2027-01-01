# Releasing Player

The [Cloudflare static asset billing page](https://developers.cloudflare.com/workers/static-assets/billing-and-limitations/) lists free unlimited static asset requests with no additional storage charge, checked 28 December 2026. Worker script requests have separate pricing. This package includes no script runtime, service bindings, database, login provider or custom domain. No plan change is needed.

The browser supplies [window messaging](https://developer.mozilla.org/en-US/docs/Web/API/Window/postMessage) and [dedicated ports](https://developer.mozilla.org/en-US/docs/Web/API/MessageChannel). Check the built commit against the consumer pin before opening a port. Check both source and origin. [Opening a window](https://developer.mozilla.org/en-US/docs/Web/API/Window/open) can fail or lose its opener. Treat either case as guest play.

Use Node 22.24.0 and pnpm 12.31.0. Run `pnpm install --frozen-lockfile`, `pnpm check`, `pnpm browser` with Chromium installed, and `pnpm package:check`. The last step uses a dummy account and a local dry run. The guards adapt [Questions at 70cb2db](https://github.com/loftwah/app-composer-questions/tree/70cb2dbd33ad0872a233e84fe18ae457b2ccc2d7) under MIT.
Run `pnpm lint` to check the browser modules for unused locals and parameters, missing returns and switch fallthrough. `pnpm format:check` checks those modules, the test files, the package and TypeScript settings with Prettier. `pnpm check` runs both checks before the tests.

For the first deployment, use the existing authorised release environment with the Cloudflare API token and matching account ID. Set `PLAYER_ACCOUNT_ID` to that same ID, `PLAYER_ORIGIN` to `https://app-composer-player.loftwah.workers.dev` and `PLAYER_COMMIT` to the reviewed main commit. Run `pnpm preflight`, then `pnpm release`. Each command checks GitHub main, the clean source tree, destination account, vacant Worker name, exact package and absence of bindings. The release retries verification during propagation. It uploads once.

Run `pnpm verify` against a clean checkout of the published revision to check every public byte and the security headers. If verification fails, check the existing deployment before any further action. The initial publisher refuses to replace an existing Worker. A subsequent release needs a reviewed update path pinned to the previous deployment and traffic allocation.

## Updating the same static site

Keep the original publication command for first use. For an authorised update, run the same local checks and set the same account, origin and new commit. Record the previous deployment for recovery. Set `PLAYER_PREVIOUS_VERSION` to the single version serving all traffic, `PLAYER_PREVIOUS_COMMIT` to the source in the live build record and `PLAYER_PREVIOUS_BUILD_SHA256` to the SHA-256 of the exact public `/build.json` bytes.

Run `node scripts/release.mjs --check-update` first. Confirm the prior version and commit, then use `node scripts/release.mjs --publish-update` and `pnpm verify`. Stop if the target changes. Coordinate any consumer pins with the release. The update guard and its tests follow the [Migration Map implementation](https://github.com/loftwah/app-composer-migration-map/tree/5e2d3db7a90e6df61dd4472fd1df30a034d769ef) under MIT.
