# Volta

## Testing

Verify changes in the running game. Run only the checks relevant to the change. Use `npm test` for a quick check across systems. See [CONTRIBUTING.md](CONTRIBUTING.md) for targeted checks.

Do not add tests by default. Add one for critical behavior, complex logic or a recurring regression. Extend an existing check when possible. Do not lock in creative choices or duplicate the same scenario across suites.

The [portrait studio](docs/HEAD-MOTION.md#portrait-studio) runs separately from the game. With its local packed scene present, run `node tools/people/studio/serve.mjs` from the root and open http://127.0.0.1:4782/. Drag either head and check that both turn together. With **Neutral**, the mannequin must have no motion points and show 0.0 mm. Switch cut, color and rain. Check **Wink** at 50% and **Smile** before and after **Cycles** replaces the portrait preview. Zoom to 2.5×, wait for **Cycles · 2400 px**, pan to both temples and check that the saved PNG has a transparent background. Rebuild the local scene after a groom or palette change.

## Deploy after merging

After a merge into `jcllobet/volta`’s `main`, deploy the site and the `volta` Cloudflare Worker to https://tourbarcelona.live. Never deploy from a pull request, a fork or a local branch with unmerged changes.

1. Use a clean checkout of the latest upstream `main` and the Node version in `.nvmrc`. From the repository root, run:

   ```sh
   npm ci && SITE_URL=https://tourbarcelona.live PUBLIC=1 npm run build -- --outDir dist-public
   ```

2. If the build passed, confirm `HEAD` still matches the upstream `main` tip. If it moved, rebuild from the new tip. Run `bash deploy/put.sh dist-public` to check the public files, stamp the page and publish. Never publish the default build or bypass a failed check.
3. Verify with `curl -fsS https://tourbarcelona.live/ | cmp - dist-public/index.html`. Report the deployed commit and whether the live page matched.

Use an authorized local Wrangler login. If access is missing, stop and report the blocker. Never print, commit or paste credentials, `.env` contents or private check output into logs, issues, pull requests or chat.
